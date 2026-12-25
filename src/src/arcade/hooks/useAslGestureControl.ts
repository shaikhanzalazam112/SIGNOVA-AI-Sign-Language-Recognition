import { useCallback, useEffect, useRef, useState } from 'react';
import { staticAnn } from '../../services/staticAnnModel';
import { temporalAnn } from '../../services/temporalAnnModel';
import { HandDetectionResult } from '../../types';

export type GestureCommand = 'jump' | 'slide' | 'pause' | 'resume';

interface UseAslGestureControlOptions {
  enabled: boolean;
  cooldownMs: number;
  challengeTargetLetter: string | null;
  onCommand: (cmd: GestureCommand) => void;
  onChallengeVerified: (letter: string, confidence: number, modelName: string) => void;
}

export function useAslGestureControl({
  enabled,
  cooldownMs,
  challengeTargetLetter,
  onCommand,
  onChallengeVerified,
}: UseAslGestureControlOptions) {
  const [staticReady, setStaticReady] = useState<boolean>(staticAnn.isReady());
  const [temporalReady, setTemporalReady] = useState<boolean>(temporalAnn.isReady());
  const [lastLabel, setLastLabel] = useState<string | null>(null);
  const [lastConfidence, setLastConfidence] = useState<number>(0);
  const [lastTriggeredAction, setLastTriggeredAction] = useState<string | null>(null);

  const lastCmdTimestampRef = useRef<number>(0);
  const challengeHoldRef = useRef<number>(0);

  useEffect(() => {
    const sync = () => {
      setStaticReady(staticAnn.isReady());
      setTemporalReady(temporalAnn.isReady());
    };
    sync();
    const u1 = staticAnn.subscribe(sync);
    const u2 = temporalAnn.subscribe(sync);
    return () => {
      u1();
      u2();
    };
  }, []);

  useEffect(() => {
    challengeHoldRef.current = 0;
  }, [challengeTargetLetter]);

  const handleDetection = useCallback(
    (result: HandDetectionResult | null) => {
      if (!result) {
        setLastLabel(null);
        setLastConfidence(0);
        challengeHoldRef.current = Math.max(0, challengeHoldRef.current - 1);
        temporalAnn.pushFrame([]);
        return;
      }

      const opts = {
        sourceType: result.sourceType,
        aspectRatio: result.aspectRatio,
        mirrorX: result.mirrorX,
      };

      // Mode 1: Paused ASL Bonus Challenge verification
      if (challengeTargetLetter) {
        const isDynamic = challengeTargetLetter === 'J' || challengeTargetLetter === 'Z';

        if (isDynamic) {
          if (!temporalAnn.isReady()) return;
          const tempPred = temporalAnn.pushFrame(result.landmarks, false, opts);
          if (tempPred) {
            if (tempPred.label === challengeTargetLetter && tempPred.confidence >= 0.65) {
              setLastLabel(tempPred.label);
              setLastConfidence(tempPred.confidence);
              temporalAnn.resetCollector();
              onChallengeVerified(
                challengeTargetLetter,
                tempPred.confidence,
                'Temporal Dynamic ANN (signova_temporal_ann.keras)'
              );
            } else if (tempPred.label === 'J' || tempPred.label === 'Z') {
              setLastLabel(tempPred.label);
              setLastConfidence(tempPred.confidence);
            }
          }
          return;
        }

        if (!staticAnn.isReady()) return;
        const pred = staticAnn.predict(result.landmarks, opts);
        if (pred) {
          setLastLabel(pred.label);
          setLastConfidence(pred.confidence);
          if (pred.label === challengeTargetLetter && pred.confidence >= 0.72) {
            challengeHoldRef.current += 1;
            if (challengeHoldRef.current >= 6) {
              challengeHoldRef.current = 0;
              onChallengeVerified(
                challengeTargetLetter,
                pred.confidence,
                'Static ASL Alphabet ANN (signova_static_ann.keras)'
              );
            }
          } else {
            challengeHoldRef.current = Math.max(0, challengeHoldRef.current - 1);
          }
        }
        return;
      }

      // Mode 2: Live Gameplay Gesture Controls (A=Jump, B=Slide, C=Pause, D=Resume)
      if (!enabled || !staticAnn.isReady()) return;

      const pred = staticAnn.predict(result.landmarks, opts);
      if (!pred) return;

      setLastLabel(pred.label);
      setLastConfidence(pred.confidence);

      if (pred.confidence < 0.76) return;

      const now = performance.now();
      if (now - lastCmdTimestampRef.current < cooldownMs) return;

      let cmd: GestureCommand | null = null;
      if (pred.label === 'A') cmd = 'jump';
      else if (pred.label === 'B') cmd = 'slide';
      else if (pred.label === 'C') cmd = 'pause';
      else if (pred.label === 'D') cmd = 'resume';

      if (cmd) {
        lastCmdTimestampRef.current = now;
        setLastTriggeredAction(`ASL '${pred.label}' -> ${cmd.toUpperCase()}`);
        onCommand(cmd);
      }
    },
    [enabled, cooldownMs, challengeTargetLetter, onCommand, onChallengeVerified]
  );

  return {
    staticReady,
    temporalReady,
    modelsAvailable: staticReady,
    lastLabel,
    lastConfidence,
    lastTriggeredAction,
    handleDetection,
  };
}
