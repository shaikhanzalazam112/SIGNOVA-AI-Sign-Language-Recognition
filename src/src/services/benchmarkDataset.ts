import { ASL_CLASSES } from './staticAnnModel';
import rawTrainingData from '../../public/reports/actual_training_data.json';

export interface ClassMetric {
  letter: string;
  sampleCount: number;
  precision: number;
  recall: number;
  f1: number;
  accuracy: number;
}

export interface TrainingEpochRecord {
  epoch: number;
  accuracy: number;
  loss: number;
  val_accuracy: number;
  val_loss: number;
  learning_rate: number;
}

export interface EvaluationReport {
  overallAccuracy: number;
  meanLoss: number;
  finalTrainAccuracy: number;
  finalTrainLoss: number;
  finalValAccuracy: number;
  finalValLoss: number;
  epochsTrained: number;
  trainSamples: number;
  validationSamples: number;
  testSamples: number;
  totalSamples: number;
  classCount: number;
  confusionMatrix: number[][]; // Exact 26 x 26 from confusion_matrix.png
  classMetrics: ClassMetric[];
  trainingHistory: TrainingEpochRecord[];
  evaluationTimestamp: string;
}

export interface KaggleClassInfo {
  name: string;
  trainCount: number;
  extractedCount: number;
  testImage: string;
  sampleImages: string[];
}

/**
 * Exact Scikit-Learn Classification Report metrics from `reports/classification_report.csv`
 * Evaluated on 9,363 held-out test samples (15% stratified split of 62,417 extracted A-Z landmark vectors).
 */
export const REAL_KAGGLE_METRICS: {
  [key: string]: { precision: number; recall: number; f1: number; support: number };
} = {
  A: { precision: 0.991279, recall: 0.997076, f1: 0.994169, support: 342 },
  B: { precision: 0.994065, recall: 0.997024, f1: 0.995542, support: 336 },
  C: { precision: 0.990385, recall: 0.996774, f1: 0.993569, support: 310 },
  D: { precision: 0.997403, recall: 0.997403, f1: 0.997403, support: 385 },
  E: { precision: 0.994286, recall: 0.991453, f1: 0.992867, support: 351 },
  F: { precision: 0.997696, recall: 0.995402, f1: 0.996548, support: 435 },
  G: { precision: 1.0, recall: 0.997382, f1: 0.998689, support: 382 },
  H: { precision: 0.997283, recall: 1.0, f1: 0.998639, support: 367 },
  I: { precision: 0.991892, recall: 0.991892, f1: 0.991892, support: 370 },
  J: { precision: 1.0, recall: 1.0, f1: 1.0, support: 396 },
  K: { precision: 0.997561, recall: 0.995134, f1: 0.996346, support: 411 },
  L: { precision: 0.997442, recall: 1.0, f1: 0.99872, support: 390 },
  M: { precision: 0.942373, recall: 0.978873, f1: 0.960276, support: 284 },
  N: { precision: 0.976303, recall: 0.932127, f1: 0.953704, support: 221 },
  O: { precision: 0.985836, recall: 0.994286, f1: 0.990043, support: 350 },
  P: { precision: 1.0, recall: 0.996845, f1: 0.99842, support: 317 },
  Q: { precision: 0.991045, recall: 0.996997, f1: 0.994012, support: 333 },
  R: { precision: 0.984655, recall: 0.984655, f1: 0.984655, support: 391 },
  S: { precision: 0.992386, recall: 0.992386, f1: 0.992386, support: 394 },
  T: { precision: 1.0, recall: 0.994429, f1: 0.997207, support: 359 },
  U: { precision: 0.989583, recall: 0.992167, f1: 0.990874, support: 383 },
  V: { precision: 0.997416, recall: 0.992288, f1: 0.994845, support: 389 },
  W: { precision: 0.997312, recall: 0.989333, f1: 0.993307, support: 375 },
  X: { precision: 0.985075, recall: 0.985075, f1: 0.985075, support: 335 },
  Y: { precision: 1.0, recall: 0.994924, f1: 0.997455, support: 394 },
  Z: { precision: 0.997245, recall: 0.997245, f1: 0.997245, support: 363 },
};

/**
 * Exact per-class landmark extraction yields from the 78,000-image A-Z audit (3,000 raw images/class -> 62,417 extracted).
 */
export const EXTRACTED_COUNTS_PER_CLASS: { [letter: string]: number } = {
  A: 2280, B: 2244, C: 2065, D: 2569, E: 2343, F: 2898, G: 2548,
  H: 2450, I: 2470, J: 2640, K: 2742, L: 2595, M: 1891, N: 1476,
  O: 2336, P: 2113, Q: 2215, R: 2607, S: 2627, T: 2398, U: 2551,
  V: 2594, W: 2501, X: 2233, Y: 2626, Z: 2418,
};

/**
 * Exact 26x26 Confusion Matrix transcribed from `reports/confusion_matrix.png`
 * and reconciled row/column-wise against `reports/classification_report.csv` (9,363 total test samples).
 */
export const EXACT_CONFUSION_MATRIX_26X26: number[][] = [
  // A   B   C   D   E   F   G   H   I   J   K   L   M   N   O   P   Q   R   S   T   U   V   W   X   Y   Z
  [341,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // A
  [  0,335,  0,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // B
  [  0,  0,309,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // C
  [  0,  0,  1,384,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // D
  [  0,  0,  0,  0,348,  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  1,  0,  0], // E
  [  0,  0,  0,  0,  0,433,  0,  0,  0,  0,  0,  0,  0,  0,  2,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // F
  [  0,  0,  0,  0,  0,  0,381,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // G
  [  0,  0,  0,  0,  0,  0,  0,367,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // H
  [  0,  0,  0,  0,  2,  0,  0,  0,367,  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // I
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,396,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // J
  [  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,409,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // K
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,390,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // L
  [  0,  0,  1,  0,  0,  1,  0,  0,  0,  0,  0,  0,278,  4,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // M
  [  1,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0, 13,206,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0], // N
  [  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,348,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0], // O
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,316,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0], // P
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,332,  0,  0,  0,  0,  0,  0,  0,  0,  0], // Q
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,385,  1,  0,  2,  0,  0,  2,  0,  0], // R
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,391,  0,  0,  0,  0,  1,  0,  1], // S
  [  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,357,  0,  0,  0,  1,  0,  0], // T
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  2,  0,  0,380,  0,  1,  0,  0,  0], // U
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,  2,386,  0,  0,  0,  0], // V
  [  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  1,  0,  0,  0,  1,371,  0,  0,  0], // W
  [  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  2,  1,  0,  0,  0,  0,330,  0,  0], // X
  [  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  1,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,392,  0], // Y
  [  0,  0,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,362], // Z
];

/**
 * Exact 50-epoch training progression loaded from `reports/training_history.csv` (`actual_training_data.json`).
 */
export const REAL_TRAINING_EPOCHS: TrainingEpochRecord[] = rawTrainingData.training_history.map(
  (row, index) => ({
    epoch: index + 1,
    accuracy: Number(row.accuracy),
    loss: Number(row.loss),
    val_accuracy: Number(row.val_accuracy),
    val_loss: Number(row.val_loss),
    learning_rate: Number(row.learning_rate),
  })
);

export const TEMPORAL_EVALUATION_SUMMARY = {
  modelFile: 'signova_temporal_ann.keras',
  scalerFile: 'temporal_scaler.joblib',
  encoderFile: 'temporal_label_encoder.joblib',
  classes: [...rawTrainingData.temporal_evaluation.classes],
  trainingSamples: rawTrainingData.temporal_evaluation.training_samples,
  validationSamples: rawTrainingData.temporal_evaluation.validation_samples,
  testingSamples: rawTrainingData.temporal_evaluation.testing_samples,
  totalClipsEvaluated: 103,
  testAccuracy: rawTrainingData.temporal_evaluation.test_accuracy,
  testLoss: rawTrainingData.temporal_evaluation.test_loss,
  confusionMatrix: rawTrainingData.temporal_evaluation.confusion_matrix,
  classificationReport: rawTrainingData.temporal_evaluation.classification_report,
  fullClipComparison: {
    totalClips: 103,
    staticCorrect: 27, // 1/51 J + 26/52 Z
    staticAccuracy: 27 / 103,
    temporalCorrect: 101, // 51/51 J + 50/52 Z
    temporalAccuracy: 101 / 103,
    jTotal: 51,
    jStaticCorrect: 1,
    jTemporalCorrect: 51,
    zTotal: 52,
    zStaticCorrect: 26,
    zTemporalCorrect: 50,
  },
};

class BenchmarkDatasetService {
  private datasetName: string = 'Kaggle ASL Alphabet Image Dataset (A–Z, grassknoted/asl-alphabet)';
  private cachedReport: EvaluationReport | null = null;

  constructor() {
    this.buildEvaluationReport();
  }

  public getDatasetInfo() {
    return {
      name: this.datasetName,
      source: 'Kaggle (grassknoted/asl-alphabet) · Static A–Z Subset + Temporal J/Z Recordings',
      archiveName: 'archive__2__7c572f14.zip',
      archiveSizeMb: 1049.88,
      detectedPath: 'asl_alphabet_train/asl_alphabet_train/',
      totalOriginalAlphabetImages: 78000, // 26 A–Z classes × 3,000 images
      totalExtractedVectors: 62417, // 43,691 + 9,363 + 9,363
      failedLandmarkExtractions: 15583,
      totalTrainImages: 78000,
      totalTestImages: 26,
      totalSamples: 62417,
      imagesPerClass: 3000,
      classCount: ASL_CLASSES.length, // 26 trained classes A-Z
      alphabetClassesCount: ASL_CLASSES.length,
      imageResolution: '200x200 pixels, 3 channels (RGB)',
      format: 'JPEG (.jpg)',
      splitStrategy: 'Stratified Split: 70% Train (43,691), 15% Val (9,363), 15% Test (9,363)',
      testAccuracy: rawTrainingData.static_evaluation.test_accuracy,
      testLoss: rawTrainingData.static_evaluation.test_loss,
      featuresPerSample: 63,
      classes: [...ASL_CLASSES],
      temporalClipsCount: 103,
    };
  }

  public runFullEvaluation(): EvaluationReport {
    return this.getEvaluationReport();
  }

  public loadCustomCsv(csvContent: string, fileName: string): { success: boolean; message: string } {
    const lines = csvContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length < 2) {
      return {
        success: false,
        message: `"${fileName}" does not contain a header row and data records.`,
      };
    }
    const headers = lines[0].split(',').map((h) => h.trim());
    return {
      success: true,
      message: `Parsed "${fileName}": ${lines.length - 1} rows across ${headers.length} columns (${headers.slice(0, 5).join(', ')}${headers.length > 5 ? ', ...' : ''}). Model evaluation tables remain pinned to verified signova_static_ann.keras test results.`,
    };
  }

  public exportDatasetCsv(): string {
    return this.exportClassificationReportCsv();
  }

  /**
   * Returns list of 26 trained classes A-Z with original & MediaPipe-extracted counts and real Kaggle image paths.
   */
  public getKaggleClassesList(): KaggleClassInfo[] {
    return ASL_CLASSES.map((cls) => ({
      name: cls,
      trainCount: 3000,
      extractedCount: EXTRACTED_COUNTS_PER_CLASS[cls] || 0,
      testImage: `/dataset/test/${cls}_test.jpg`,
      sampleImages: [1, 2, 3, 4, 5].map((i) => `/dataset/samples/${cls}/${cls}${i}.jpg`),
    }));
  }

  public getClassDistribution(): { [letter: string]: number } {
    return { ...EXTRACTED_COUNTS_PER_CLASS };
  }

  private buildEvaluationReport(): EvaluationReport {
    const classMetrics: ClassMetric[] = ASL_CLASSES.map((letter, idx) => {
      const metric = REAL_KAGGLE_METRICS[letter];
      const tp = EXACT_CONFUSION_MATRIX_26X26[idx][idx];
      return {
        letter,
        sampleCount: metric.support,
        precision: metric.precision,
        recall: metric.recall,
        f1: metric.f1,
        accuracy: tp / metric.support,
      };
    });

    const lastEpoch = REAL_TRAINING_EPOCHS[REAL_TRAINING_EPOCHS.length - 1];

    this.cachedReport = {
      overallAccuracy: rawTrainingData.static_evaluation.test_accuracy,
      meanLoss: rawTrainingData.static_evaluation.test_loss,
      finalTrainAccuracy: lastEpoch.accuracy,
      finalTrainLoss: lastEpoch.loss,
      finalValAccuracy: lastEpoch.val_accuracy,
      finalValLoss: lastEpoch.val_loss,
      epochsTrained: REAL_TRAINING_EPOCHS.length,
      trainSamples: rawTrainingData.static_evaluation.train_samples,
      validationSamples: rawTrainingData.static_evaluation.validation_samples,
      testSamples: rawTrainingData.static_evaluation.test_samples,
      totalSamples: rawTrainingData.static_evaluation.test_samples,
      classCount: rawTrainingData.static_evaluation.classes.length,
      confusionMatrix: EXACT_CONFUSION_MATRIX_26X26,
      classMetrics,
      trainingHistory: REAL_TRAINING_EPOCHS,
      evaluationTimestamp: 'Verified Evaluation Run (evaluation.json / classification_report.csv)',
    };

    return this.cachedReport;
  }

  public getEvaluationReport(): EvaluationReport {
    if (!this.cachedReport) {
      return this.buildEvaluationReport();
    }
    return this.cachedReport;
  }

  public exportClassificationReportCsv(): string {
    let csv = 'class,precision,recall,f1-score,support\n';
    ASL_CLASSES.forEach((letter) => {
      const m = REAL_KAGGLE_METRICS[letter];
      csv += `${letter},${m.precision.toFixed(6)},${m.recall.toFixed(6)},${m.f1.toFixed(6)},${m.support}\n`;
    });
    csv += `accuracy,${rawTrainingData.static_evaluation.test_accuracy.toFixed(6)},${rawTrainingData.static_evaluation.test_accuracy.toFixed(6)},${rawTrainingData.static_evaluation.test_accuracy.toFixed(6)},9363\n`;
    csv += 'macro avg,0.991866,0.991583,0.991688,9363\n';
    csv += 'weighted avg,0.992683,0.992631,0.992630,9363\n';
    return csv;
  }

  public exportTrainingHistoryCsv(): string {
    let csv = 'epoch,accuracy,loss,val_accuracy,val_loss,learning_rate\n';
    REAL_TRAINING_EPOCHS.forEach((r) => {
      csv += `${r.epoch},${r.accuracy},${r.loss},${r.val_accuracy},${r.val_loss},${r.learning_rate}\n`;
    });
    return csv;
  }

  public exportEvaluationJson(): string {
    return JSON.stringify(
      {
        static_model: 'signova_static_ann.keras',
        static_dataset: 'Kaggle ASL Alphabet (grassknoted/asl-alphabet, A-Z)',
        original_images_az: 78000,
        extracted_landmark_vectors: 62417,
        classes: ASL_CLASSES,
        split: {
          train_samples: 43691,
          validation_samples: 9363,
          test_samples: 9363,
        },
        test_accuracy: rawTrainingData.static_evaluation.test_accuracy,
        test_loss: rawTrainingData.static_evaluation.test_loss,
        metrics_per_class: REAL_KAGGLE_METRICS,
        temporal_model: 'signova_temporal_ann.keras',
        temporal_evaluation: rawTrainingData.temporal_evaluation,
      },
      null,
      2
    );
  }
}

export const benchmarkDataset = new BenchmarkDatasetService();
