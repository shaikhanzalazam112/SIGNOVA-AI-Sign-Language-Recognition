import { HistoryItem } from '../types';
import { getAslSignGuide, ASL_CURRICULUM_GUIDES } from './aslCurriculumData';
import {
  benchmarkDataset,
  EXACT_CONFUSION_MATRIX_26X26,
  REAL_KAGGLE_METRICS,
  TEMPORAL_EVALUATION_SUMMARY,
} from './benchmarkDataset';
import { projectInfoService } from './projectInfoService';
import { ASL_CLASSES, staticAnn } from './staticAnnModel';
import { temporalAnn } from './temporalAnnModel';
import { LANDMARK_NAMES } from './featureExtractor';

export interface AssistantQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: 'ASL Sign' | 'ANN Architecture' | 'Dataset & Metrics';
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  relatedLetter?: string;
  quiz?: AssistantQuizQuestion;
  sourceNote?: string;
}

export type LearningLevel = 'Beginner' | 'Intermediate' | 'Advanced';

const ASSISTANT_HISTORY_KEY = 'signova_ai_assistant_chat_v1';

const QUIZ_BANK: AssistantQuizQuestion[] = [
  {
    id: 'q-static-dim',
    topic: 'ANN Architecture',
    question: 'What is the exact input feature dimension fed into SIGNOVA AI Static ANN (signova_static_ann.keras)?',
    options: [
      '63 features (21 3D hand landmarks × x, y, z coordinates)',
      '126 features (both hands concatenated)',
      '1,890 features (30 temporal frames × 63)',
      '42 features (21 2D landmarks without depth)',
    ],
    correctIndex: 0,
    explanation:
      'MediaPipe Hand Landmarker outputs 21 3D coordinates per frame (21 × 3 = 63 features), standardized with scaler.joblib before entering the 63-256-128-64-26 Dense ANN.',
  },
  {
    id: 'q-temporal-letters',
    topic: 'ANN Architecture',
    question: 'Which two ASL alphabet letters require Temporal ANN (1890-128-64-32-2) because single-frame poses cannot capture their air-drawn strokes?',
    options: ['M and N', 'J and Z', 'U and V', 'K and P'],
    correctIndex: 1,
    explanation:
      'Letters J (curved pinky hook) and Z (index zigzag) are dynamic motion signs. On 103 recorded J/Z clips, the Temporal ANN improved accuracy from 26.21% (static) to 98.06% (clip-level) / 94.12% (test split).',
  },
  {
    id: 'q-confusion-mn',
    topic: 'Dataset & Metrics',
    question: 'According to the verified 26×26 confusion matrix (9,363 test samples), which pair has the highest mutual confusion?',
    options: ['A and L', 'C and O', 'M and N', 'F and W'],
    correctIndex: 2,
    explanation:
      'In the verified Kaggle test set, N (recall 93.21%, 1,476 extracted vectors) was predicted as M 13 times out of 221 samples because both drape fingers downward over a tucked thumb.',
  },
  {
    id: 'q-sign-a-vs-s',
    topic: 'ASL Sign',
    question: 'What key thumb placement separates ASL letter "A" from ASL letter "S"?',
    options: [
      'A folds all fingers downward over the palm; S extends the pinky',
      'A rests the thumb upright along the side of the index finger; S wraps the thumb across the front of curled fingers',
      'A crosses middle over index; S forms an O-ring',
      'A uses Temporal motion; S is static',
    ],
    correctIndex: 1,
    explanation:
      'In ASL, A keeps the thumb vertical against the outer edge of the curled index finger, whereas S wraps the thumb horizontally across the front of the closed fist.',
  },
  {
    id: 'q-dataset-counts',
    topic: 'Dataset & Metrics',
    question: 'Out of 78,000 raw Kaggle ASL Alphabet A–Z images (3,000/class), how many landmark feature vectors were successfully extracted by MediaPipe?',
    options: [
      '78,000 (100% yield)',
      '62,417 landmark vectors (~80.02% yield)',
      '30,000 landmark vectors',
      '9,363 landmark vectors',
    ],
    correctIndex: 1,
    explanation:
      'MediaPipe Hand Landmarker extracted 62,417 valid 63D vectors from the 78,000 A–Z images (15,583 failed due to lighting/occlusion), split 70/15/15 into 43,691 train, 9,363 val, and 9,363 test samples.',
  },
  {
    id: 'q-sign-u-v-r',
    topic: 'ASL Sign',
    question: 'How do ASL letters U, V, and R differ in index and middle finger configuration?',
    options: [
      'U spreads them wide, V crosses them, R presses them tight',
      'U presses index & middle together, V spreads them apart, R crosses middle in front of index',
      'All three keep the thumb extended outward at 90 degrees',
      'U and R bend the ring finger upward',
    ],
    correctIndex: 1,
    explanation:
      'U presses extended index & middle side-by-side, V separates them into a V, and R twists the middle finger over the index.',
  },
];

class AiAssistantService {
  private quizCounter = 0;

  public loadSavedMessages(): AssistantMessage[] {
    try {
      const raw = localStorage.getItem(ASSISTANT_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  }

  public saveMessages(messages: AssistantMessage[]) {
    try {
      localStorage.setItem(ASSISTANT_HISTORY_KEY, JSON.stringify(messages.slice(-50)));
    } catch {
      // ignore
    }
  }

  public clearSavedMessages() {
    try {
      localStorage.removeItem(ASSISTANT_HISTORY_KEY);
    } catch {
      // ignore
    }
  }

  public createQuizQuestion(preferredTopic?: AssistantQuizQuestion['topic']): AssistantQuizQuestion {
    const pool = preferredTopic
      ? QUIZ_BANK.filter((q) => q.topic === preferredTopic)
      : QUIZ_BANK;
    const item = pool[this.quizCounter % pool.length];
    this.quizCounter += 1;
    return { ...item, id: `${item.id}-${Date.now()}` };
  }

  public explainSavedHistoryItem(item: HistoryItem): AssistantMessage {
    const letter = item.label.trim().toUpperCase();
    const guide = getAslSignGuide(letter);
    const isDynamic = letter === 'J' || letter === 'Z' || item.mode === 'temporal';
    const confPct = (item.confidence * 100).toFixed(1);
    const modelName = isDynamic
      ? 'Temporal Dynamic ANN (`signova_temporal_ann.keras`, 1890-128-64-32-2)'
      : 'Static ASL Alphabet ANN (`signova_static_ann.keras`, 63-256-128-64-26)';

    const lines: string[] = [
      `### Recognition Result Breakdown: Letter '${letter}'`,
      '',
      `- **Recognized Class:** \`${letter}\` (${isDynamic ? 'Dynamic Motion Sign' : 'Static Posture Sign'})`,
      `- **Saved Confidence:** \`${confPct}%\` (recorded via **${item.mode}** mode at ${item.timestamp})`,
      `- **Model Executed:** ${modelName}`,
      item.durationHeldMs
        ? `- **Gesture / Hold Duration:** \`${item.durationHeldMs} ms\``
        : `- **Gesture Duration:** Not recorded for this entry`,
      item.note ? `- **Session Note:** ${item.note}` : '',
      '',
      '#### Relevant Landmark & Anatomical Geometry',
      guide
        ? `- **Palm Orientation:** ${guide.palmOrientation}\n- **Thumb:** ${guide.fingerPositions.thumb}\n- **Index:** ${guide.fingerPositions.index}\n- **Middle / Ring / Pinky:** ${guide.fingerPositions.middle} / ${guide.fingerPositions.ring} / ${guide.fingerPositions.pinky}`
        : `- Uses 21 MediaPipe 3D hand landmarks (63 normalized x/y/z coordinates centered & scaled via StandardScaler). Note: Raw per-landmark coordinates were not persisted in \`HistoryItem\`, only the classified output.`,
      '',
      '#### Grounded Uncertainty & Model Evaluation Context',
    ];

    if (guide) {
      const m = guide.metrics;
      lines.push(
        `- **Verified Test Set Performance for '${letter}':** Precision \`${(m.precision * 100).toFixed(2)}%\`, Recall \`${(m.recall * 100).toFixed(2)}%\`, F1 \`${(m.f1 * 100).toFixed(2)}%\` across ${m.support} held-out samples (${m.extractedCount.toLocaleString()} / 3,000 MediaPipe-extracted Kaggle vectors).`
      );
      if (guide.confusionNeighbors.length > 0) {
        const topConfusions = guide.confusionNeighbors
          .slice(0, 3)
          .map((c) => `'${c.predictedAs}' (${c.count} test errors)`)
          .join(', ');
        lines.push(
          `- **Confusion Risk:** In the 26×26 test confusion matrix, '${letter}' was occasionally misclassified as ${topConfusions}.`
        );
      } else {
        lines.push(
          `- **Confusion Risk:** '${letter}' achieved zero off-diagonal false negatives in the 9,363-sample Static ANN confusion matrix.`
        );
      }
    }

    if (item.confidence < 0.75) {
      lines.push(
        `- **Why Confidence Is Below Standard Threshold (75%):** \`${confPct}%\` indicates borderline separation in normalized 63D feature space—often caused by partial finger occlusion, angled wrist tilt, or overlap with nearby classes (${guide?.confusableWith.join(', ') || 'adjacent postures'}).`
      );
    } else if (isDynamic) {
      lines.push(
        `- **Temporal Buffering Note:** Movement letters \`J\` and \`Z\` depend on a clean 30-frame motion trajectory (motion > 0.005, >=70% hand presence). Interrupted sweeps can reduce softmax confidence.`
      );
    } else {
      lines.push(
        `- **Threshold Status:** \`${confPct}%\` clears SIGNOVA's default Static ANN stability threshold (75%).`
      );
    }

    return {
      id: `ast-${Date.now()}`,
      role: 'assistant',
      content: lines.filter(Boolean).join('\n'),
      timestamp: new Date().toLocaleTimeString(),
      relatedLetter: guide ? letter : undefined,
      sourceNote: 'Grounded in historyService + benchmarkDataset + aslCurriculumData',
    };
  }

  public getPracticeRecommendation(level: LearningLevel): AssistantMessage {
    const filtered = ASL_CURRICULUM_GUIDES.filter((g) => g.difficulty === level);
    const listText = filtered
      .map(
        (g) =>
          `- **${g.letter}** (${g.signType}) — F1 \`${(g.metrics.f1 * 100).toFixed(2)}%\`: ${g.learningTips}`
      )
      .join('\n');

    const workflowTip =
      level === 'Beginner'
        ? 'Start in **Flashcards** (In Order mode) to memorize finger silhouettes, then verify steady poses in **3D Learning Avatar** or **Practice Mode**.'
        : level === 'Intermediate'
        ? 'Focus on closely spaced finger pairs (G/H, K/V, U/R, P/Q) using **3D Learning Avatar** to compare joint angles from front and side views.'
        : 'Master high-confusion pairs (**M vs N**, 13 matrix errors) and practice 30-frame **J** and **Z** motion arcs in **Live Recognition** or **Practice Mode**.';

    return {
      id: `ast-${Date.now()}`,
      role: 'assistant',
      content: [
        `### Recommended Practice Plan — ${level} Level (${filtered.length} Letters)`,
        '',
        workflowTip,
        '',
        listText,
      ].join('\n'),
      timestamp: new Date().toLocaleTimeString(),
      sourceNote: 'Grounded in aslCurriculumData + verified F1 metrics',
    };
  }

  public answerQuestion(query: string): AssistantMessage {
    const q = query.trim();
    const lower = q.toLowerCase();
    const info = projectInfoService.getInfo();
    const staticStatus = staticAnn.getStatus();
    const temporalStatus = temporalAnn.getStatus();
    const dsInfo = benchmarkDataset.getDatasetInfo();

    // 1. Check for explicit single-letter ASL lookup e.g. "explain letter M", "how to sign Z", "sign A"
    const letterMatch =
      q.match(/(?:letter|sign|pose|alphabet|asl|show|make|form)\s+['"]?([a-zA-Z])['"]?(?:\b|$)/i) ||
      q.match(/^['"]?([a-zA-Z])['"]?\??$/);

    if (letterMatch) {
      const letter = letterMatch[1].toUpperCase();
      const guide = getAslSignGuide(letter);
      if (guide) {
        const confText =
          guide.confusionNeighbors.length > 0
            ? guide.confusionNeighbors
                .map((c) => `${c.predictedAs} (${c.count} errors)`)
                .join(', ')
            : 'None in 9,363 test samples';
        return {
          id: `ast-${Date.now()}`,
          role: 'assistant',
          relatedLetter: letter,
          content: [
            `### ASL Sign Guide: Letter '${letter}'`,
            '',
            `- **Classification:** ${guide.signType} · **Level:** ${guide.difficulty}`,
            `- **Recognition Model:** \`${guide.modelUsed}\``,
            `- **Palm Orientation:** ${guide.palmOrientation}`,
            `- **Thumb:** ${guide.fingerPositions.thumb}`,
            `- **Index:** ${guide.fingerPositions.index}`,
            `- **Middle:** ${guide.fingerPositions.middle}`,
            `- **Ring:** ${guide.fingerPositions.ring}`,
            `- **Pinky:** ${guide.fingerPositions.pinky}`,
            '',
            `**Tip:** ${guide.learningTips}`,
            '',
            `**Verified Dataset & Evaluation Metrics:**`,
            `- Extracted Training Vectors: \`${guide.metrics.extractedCount.toLocaleString()} / 3,000\` Kaggle images`,
            `- Precision: \`${(guide.metrics.precision * 100).toFixed(2)}%\` · Recall: \`${(guide.metrics.recall * 100).toFixed(2)}%\` · F1: \`${(guide.metrics.f1 * 100).toFixed(2)}%\` (Support: ${guide.metrics.support})`,
            `- Confusion Matrix Neighbors: ${confText}`,
          ].join('\n'),
          timestamp: new Date().toLocaleTimeString(),
          sourceNote: `Verified Kaggle Test Metrics & ASL Curriculum (${letter})`,
        };
      }
    }

    // 2. Confusion between two letters e.g. "compare M and N" or "why does M confuse with N"
    if (
      lower.includes('confus') ||
      lower.includes('mistak') ||
      lower.includes('compare') ||
      lower.includes('difference between')
    ) {
      const mInfo = REAL_KAGGLE_METRICS['M'];
      const nInfo = REAL_KAGGLE_METRICS['N'];
      const nToM = EXACT_CONFUSION_MATRIX_26X26[ASL_CLASSES.indexOf('N')][ASL_CLASSES.indexOf('M')];
      const mToN = EXACT_CONFUSION_MATRIX_26X26[ASL_CLASSES.indexOf('M')][ASL_CLASSES.indexOf('N')];
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: [
          `### Confusion Matrix Insights (Static ANN — 9,363 Test Samples)`,
          '',
          `In SIGNOVA AI's verified 26×26 confusion matrix (\`classification_report.csv\`):`,
          `- **Highest Confusion Pair (M vs N):** \`N\` was misclassified as \`M\` **${nToM} times** (out of ${nInfo.support}), and \`M\` as \`N\` **${mToN} times** (out of ${mInfo.support}).`,
          `  - *Why:* Both fold fingers forward over a tucked thumb, and MediaPipe yields fewer clean vectors for occluded fists (\`N\`: 1,476 extracted, \`M\`: 1,891 extracted out of 3,000 images).`,
          `- **Secondary Clusters:** \`R ↔ U ↔ X\` (2–2 crossing errors) and \`V ↔ U\` (2 errors due to finger spread angle).`,
          `- **Dynamic Motion Pair (J & Z):** Static ANN alone only achieves **26.21%** across 103 dynamic J/Z clips (1/51 J, 26/52 Z), which is why SIGNOVA runs \`signova_temporal_ann.keras\` (**98.06%** clip accuracy across 103 clips; **94.12%** split test accuracy).`,
        ].join('\n'),
        timestamp: new Date().toLocaleTimeString(),
        sourceNote: 'Grounded in EXACT_CONFUSION_MATRIX_26X26 & TEMPORAL_EVALUATION_SUMMARY',
      };
    }

    // 3. ANN Architecture / Static vs Temporal / Landmarks / Features
    if (
      lower.includes('ann') ||
      lower.includes('architecture') ||
      lower.includes('layer') ||
      lower.includes('static') ||
      lower.includes('temporal') ||
      lower.includes('model') ||
      lower.includes('landmark') ||
      lower.includes('feature') ||
      lower.includes('63') ||
      lower.includes('1890')
    ) {
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: [
          `### SIGNOVA AI Dual-ANN Architecture`,
          '',
          `#### 1. Static ASL Alphabet ANN (\`signova_static_ann.keras\`)`,
          `- **Purpose:** Classifies all 26 ASL letters (\`A–Z\`) from a single frame.`,
          `- **Input Features:** **63** floats = 21 MediaPipe 3D hand landmarks (\`${LANDMARK_NAMES[0]}\` to \`${LANDMARK_NAMES[20]}\`) × \`(x, y, z)\`, standardized via \`scaler.joblib\` (no wrist subtraction).`,
          `- **Topology:** \`${staticStatus.layers.join(' → ')}\` (**${staticStatus.paramCount.toLocaleString()}** trainable parameters).`,
          `- **Verified Test Performance:** **${(staticStatus.testAccuracy * 100).toFixed(2)}% accuracy**, test loss **${staticStatus.testLoss}** across **9,363** held-out test vectors.`,
          '',
          `#### 2. Temporal Dynamic ANN (\`signova_temporal_ann.keras\`)`,
          `- **Purpose:** Classifies motion-based letters **J** and **Z** using a sliding \`DynamicCollector\` state machine (\`WAITING → COLLECTING → COOLDOWN\`).`,
          `- **Input Features:** **1,890** floats = **30 frames × 63** landmark coordinates, standardized via \`temporal_scaler.joblib\`.`,
          `- **Topology:** \`1890 → Dense(128, ReLU)+BN → Dense(64, ReLU)+BN → Dense(32, ReLU) → Dense(2, Softmax)\` (**${temporalStatus.paramCount.toLocaleString()}** parameters).`,
          `- **Verified Performance:** **${(TEMPORAL_EVALUATION_SUMMARY.testAccuracy * 100).toFixed(2)}%** split test accuracy; **${(TEMPORAL_EVALUATION_SUMMARY.fullClipComparison.temporalAccuracy * 100).toFixed(2)}%** (101/103) across full J/Z motion clips.`,
        ].join('\n'),
        timestamp: new Date().toLocaleTimeString(),
        sourceNote: 'Grounded in staticAnnModel.ts + temporalAnnModel.ts + actual_training_data.json',
      };
    }

    // 4. Dataset / Metrics / Epochs
    if (
      lower.includes('dataset') ||
      lower.includes('kaggle') ||
      lower.includes('metric') ||
      lower.includes('accuracy') ||
      lower.includes('epoch') ||
      lower.includes('split')
    ) {
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: [
          `### Verified Dataset & Evaluation Summary`,
          '',
          `- **Dataset:** ${dsInfo.name}`,
          `- **Raw Dataset Size:** **${dsInfo.totalOriginalAlphabetImages.toLocaleString()}** images (26 A–Z classes × ${dsInfo.imagesPerClass.toLocaleString()} images/class, ${dsInfo.imageResolution}).`,
          `- **MediaPipe Extraction Yield:** **${dsInfo.totalExtractedVectors.toLocaleString()}** valid 63D vectors (**${dsInfo.failedLandmarkExtractions.toLocaleString()}** skipped due to low visibility/occlusion).`,
          `- **Dataset Split:** ${dsInfo.splitStrategy}.`,
          `- **Training Schedule:** 50 epochs (final test accuracy **${(dsInfo.testAccuracy * 100).toFixed(2)}%**, test loss **${dsInfo.testLoss}**).`,
          `- **Temporal Recordings:** ${dsInfo.temporalClipsCount} captured dynamic gesture clips (51 \`J\` + 52 \`Z\`).`,
        ].join('\n'),
        timestamp: new Date().toLocaleTimeString(),
        sourceNote: 'Grounded in benchmarkDataset.ts',
      };
    }

    // 5. Project Knowledge / Authors / University / LLM API status
    if (
      lower.includes('author') ||
      lower.includes('who') ||
      lower.includes('szabist') ||
      lower.includes('project') ||
      lower.includes('signova') ||
      lower.includes('api') ||
      lower.includes('llm') ||
      lower.includes('stack')
    ) {
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: [
          `### Project & Implementation Overview`,
          '',
          `- **Title:** ${info.title}`,
          `- **Researchers:** ${info.leadAuthor} & ${info.projectPartner}`,
          `- **Supervisor:** ${info.instructor}`,
          `- **Institution:** ${info.department}, ${info.university}`,
          `- **Active Browser Inference Stack:** React 19, TypeScript, Vite, Tailwind CSS, Three.js, MediaPipe Tasks HandLandmarker (\`hand_landmarker.task\`), plus exact Keras weight execution for \`signova_static_ann.keras\` and \`signova_temporal_ann.keras\`.`,
          `- **Python Training & FastAPI Reference Backend:** ${info.pythonTarget} with TensorFlow/Keras and Joblib scalers (\`backend/main.py\`).`,
          '',
          `**AI Assistant Architecture Note:** This assistant currently runs **100% locally** using verified SIGNOVA data services—it does not send data to an external LLM API unless you explicitly add a secure server-side proxy endpoint (e.g., \`/api/assistant\` reading \`GEMINI_API_KEY\` from server environment variables).`,
        ].join('\n'),
        timestamp: new Date().toLocaleTimeString(),
        sourceNote: 'Grounded in projectInfoService.ts',
      };
    }

    // 6. Interactive quiz trigger via text
    if (lower.includes('quiz') || lower.includes('question') || lower.includes('test me')) {
      const quiz = this.createQuizQuestion();
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: `Here is a verified SIGNOVA knowledge check (**${quiz.topic}**):`,
        quiz,
        timestamp: new Date().toLocaleTimeString(),
        sourceNote: 'Interactive Quiz Mode',
      };
    }

    // Fallback grounded overview response
    return {
      id: `ast-${Date.now()}`,
      role: 'assistant',
      content: [
        `I can answer grounded questions about **SIGNOVA AI** using verified project files and model telemetry. Try asking:`,
        `- **"Explain letter M"** (or any letter \`A–Z\`) for finger positions, learning tips, extracted counts, and F1 score.`,
        `- **"Why do M and N get confused?"** for real 26×26 confusion matrix findings.`,
        `- **"Explain Static vs Temporal ANN"** for exact layer dimensions (63→26 vs 1890→2), parameters, and StandardScaler preprocessing.`,
        `- **"Quiz me"** or use the **Explain Saved Result** and **Practice Plan** tools on the left.`,
      ].join('\n'),
      timestamp: new Date().toLocaleTimeString(),
      sourceNote: 'Local Grounded Engine (No Fabricated Claims)',
    };
  }
}

export const aiAssistantService = new AiAssistantService();
