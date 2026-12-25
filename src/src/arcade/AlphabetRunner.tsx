import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './AlphabetRunner.css';
import {
  ArcadeDifficulty,
  ArcadeGameMode,
  ArcadePersistentData,
  ArcadeScreen,
  LiveHudSnapshot,
  WorldId,
} from './types/gameTypes';
import { ARCADE_WORLDS, getWorldById } from './game/worlds';
import { ARCADE_MISSIONS, getDailyAlphabetMission } from './game/missions';
import { getSkinById, RUNNER_SKINS } from './game/skins';
import { loadArcadeData, recordRunResult, saveArcadeData } from './utils/storage';
import { arcadeSoundFx } from './utils/soundFx';
import { GameWelcomeScreen } from './components/GameWelcomeScreen';
import { ModeWorldSelectScreen } from './components/ModeWorldSelectScreen';
import { InstructionsScreen } from './components/InstructionsScreen';
import { GameplayView } from './components/GameplayView';

export const AlphabetRunner: React.FC = () => {
  const [data, setData] = useState<ArcadePersistentData>(() => loadArcadeData());
  const [screen, setScreen] = useState<ArcadeScreen>('welcome');

  const dailyMission = useMemo(() => getDailyAlphabetMission(), []);
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>('forest');
  const [selectedMode, setSelectedMode] = useState<ArcadeGameMode>('mission');
  const [selectedDifficulty, setSelectedDifficulty] = useState<ArcadeDifficulty>('normal');
  const [selectedMissionId, setSelectedMissionId] = useState<string>(ARCADE_MISSIONS[0].id);

  // Sync Web Audio mute state
  useEffect(() => {
    arcadeSoundFx.setMuted(data.muted);
  }, [data.muted]);

  // Clean up audio context on page unmount
  useEffect(() => {
    return () => {
      arcadeSoundFx.dispose();
    };
  }, []);

  const activeWorld = useMemo(() => getWorldById(selectedWorldId), [selectedWorldId]);
  const equippedSkin = useMemo(() => getSkinById(data.equippedSkinId), [data.equippedSkinId]);
  const activeMission = useMemo(() => {
    if (selectedMissionId === dailyMission.id) return dailyMission;
    return ARCADE_MISSIONS.find((m) => m.id === selectedMissionId) || ARCADE_MISSIONS[0];
  }, [selectedMissionId, dailyMission]);

  const handleUpdatePlayerName = useCallback((name: string) => {
    setData((prev) => {
      const next = { ...prev, playerName: name };
      saveArcadeData(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setData((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveArcadeData(next);
      return next;
    });
  }, []);

  const handleChangeCooldown = useCallback((ms: number) => {
    setData((prev) => {
      const next = { ...prev, gestureCooldownMs: ms };
      saveArcadeData(next);
      return next;
    });
  }, []);

  const handleBuyOrEquipSkin = useCallback((skinId: string) => {
    const skin = RUNNER_SKINS.find((s) => s.id === skinId);
    if (!skin) return;

    setData((prev) => {
      if (prev.unlockedSkins.includes(skinId)) {
        const next = { ...prev, equippedSkinId: skinId };
        saveArcadeData(next);
        return next;
      }
      if (prev.totalCoins < skin.cost) return prev;
      arcadeSoundFx.powerUp();
      const next: ArcadePersistentData = {
        ...prev,
        totalCoins: prev.totalCoins - skin.cost,
        unlockedSkins: [...prev.unlockedSkins, skinId],
        equippedSkinId: skinId,
      };
      saveArcadeData(next);
      return next;
    });
  }, []);

  const handleRunFinished = useCallback(
    (result: { outcome: 'game_over' | 'level_complete'; hud: LiveHudSnapshot }) => {
      setData((prev) => {
        const recorded = recordRunResult(
          prev,
          {
            playerName: prev.playerName.trim() || 'Player 1',
            score: result.hud.score,
            coins: result.hud.runCoins,
            distance: result.hud.distance,
            worldName: activeWorld.name,
            mode: selectedMode,
          },
          result.hud.collectedTokensThisRun
        );

        let completedMissionIds = recorded.completedMissionIds;
        let dailyMissionCompleted = recorded.dailyMissionCompleted;
        let dailyMissionProgress = recorded.dailyMissionProgress;

        if (activeMission.id === dailyMission.id) {
          dailyMissionProgress = Math.max(dailyMissionProgress, result.hud.missionProgress);
          if (result.hud.missionCompleted) {
            dailyMissionCompleted = true;
          }
        } else if (
          result.hud.missionCompleted &&
          !completedMissionIds.includes(activeMission.id)
        ) {
          completedMissionIds = [...completedMissionIds, activeMission.id];
        }

        const updated: ArcadePersistentData = {
          ...recorded,
          completedMissionIds,
          dailyMissionCompleted,
          dailyMissionProgress,
        };
        saveArcadeData(updated);
        return updated;
      });
    },
    [activeWorld.name, selectedMode, activeMission.id, dailyMission.id]
  );

  const worldIdx = ARCADE_WORLDS.findIndex((w) => w.id === selectedWorldId);
  const hasNextWorld = worldIdx >= 0 && worldIdx < ARCADE_WORLDS.length - 1;

  const handleNextWorld = useCallback(() => {
    if (!hasNextWorld) return;
    setSelectedWorldId(ARCADE_WORLDS[worldIdx + 1].id);
  }, [hasNextWorld, worldIdx]);

  return (
    <div className="signova-arcade-root w-full">
      {screen === 'welcome' && (
        <GameWelcomeScreen
          data={data}
          equippedSkin={equippedSkin}
          dailyMission={dailyMission}
          onUpdatePlayerName={handleUpdatePlayerName}
          onToggleMute={handleToggleMute}
          onQuickPlay={() => setScreen('playing')}
          onOpenSelect={() => setScreen('select')}
          onOpenInstructions={() => setScreen('instructions')}
        />
      )}

      {screen === 'select' && (
        <ModeWorldSelectScreen
          data={data}
          dailyMission={dailyMission}
          selectedWorldId={selectedWorldId}
          selectedMode={selectedMode}
          selectedDifficulty={selectedDifficulty}
          selectedMissionId={selectedMissionId}
          onSelectWorld={setSelectedWorldId}
          onSelectMode={setSelectedMode}
          onSelectDifficulty={setSelectedDifficulty}
          onSelectMissionId={setSelectedMissionId}
          onBuyOrEquipSkin={handleBuyOrEquipSkin}
          onStartGame={() => setScreen('playing')}
          onBack={() => setScreen('welcome')}
        />
      )}

      {screen === 'instructions' && (
        <InstructionsScreen
          gestureCooldownMs={data.gestureCooldownMs}
          onChangeCooldown={handleChangeCooldown}
          onBack={() => setScreen('welcome')}
          onPlayNow={() => setScreen('playing')}
        />
      )}

      {screen === 'playing' && (
        <GameplayView
          world={activeWorld}
          mode={selectedMode}
          difficulty={selectedDifficulty}
          mission={activeMission}
          skin={equippedSkin}
          highScore={data.highScore}
          muted={data.muted}
          gestureCooldownMs={data.gestureCooldownMs}
          hasNextWorld={hasNextWorld}
          onToggleMute={handleToggleMute}
          onRunFinished={handleRunFinished}
          onNextWorld={handleNextWorld}
          onExitToSelect={() => setScreen('select')}
        />
      )}
    </div>
  );
};

export default AlphabetRunner;
