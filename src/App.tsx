import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import {
  CaughtOverlay,
  DayIntroOverlay,
  EndModal,
  PauseModal,
  SettingsModal,
} from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { HorrorGameEngine } from './game/HorrorGameEngine';
import type { Difficulty, GameSettings, HUDSnapshot } from './game/types';

const INITIAL_SETTINGS: GameSettings = {
  difficulty: 'normal',
  graphics: 'high',
  masterVolume: 0.8,
  sfxVolume: 0.9,
  ambienceVolume: 0.75,
  sensitivity: 1.0,
  touchControls:
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)')?.matches,
};

const EMPTY_HUD: HUDSnapshot = {
  phase: 'title',
  day: 1,
  maxDays: 5,
  stamina: 100,
  isCrouching: false,
  isSprinting: false,
  isHiding: false,
  hidingLabel: null,
  flashlightOn: true,
  flashlightBattery: 100,
  heldItem: null,
  discoveredClues: [],
  promptText: null,
  subPromptText: null,
  noiseLevel: 0,
  enemyDanger: 0,
  enemyState: 'PATROL',
  trappedTimer: 0,
  escapeProgress: {
    mainDoor: {
      padlockRemoved: false,
      chainCut: false,
      fuseInserted: false,
      masterUnlocked: false,
    },
    garage: {
      sparkPlugInstalled: false,
      gasFilled: false,
      carKeyUsed: false,
      shutterOpened: false,
    },
    secretTunnel: {
      boardsRemoved: false,
      gateUnlocked: false,
      crankUsed: false,
    },
    wellRaised: false,
    ventOpened: false,
  },
  elapsedSeconds: 0,
  itemsFoundCount: 0,
  victoryRoute: null,
  statusBanner: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HorrorGameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(INITIAL_SETTINGS);
  const [hud, setHud] = useState<HUDSnapshot>(EMPTY_HUD);
  const [showSettings, setShowSettings] = useState(false);
  const [muted, setMuted] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new HorrorGameEngine(container, settingsRef.current, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame(settingsRef.current.difficulty, true);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleSelectDifficulty = useCallback((difficulty: Difficulty) => {
    setSettings((prev) => {
      const next = { ...prev, difficulty };
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    setShowSettings(false);
    engineRef.current?.startNewGame(settingsRef.current.difficulty);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    setShowSettings(false);
    engineRef.current?.resumeGame();
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setShowSettings(false);
    engineRef.current?.returnToTitle();
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#05070c]">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={mountRef}
        data-testid="horror-canvas-container"
        className="fixed inset-0 w-full h-full"
      />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen
          difficulty={settings.difficulty}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={handleStart}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {/* Active Gameplay HUD */}
      {(hud.phase === 'playing' || hud.phase === 'day_intro') && (
        <GameHUD
          hud={hud}
          muted={muted}
          touchControls={settings.touchControls}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onInteract={() => engineRef.current?.triggerInteract()}
          onFlashlight={() => engineRef.current?.triggerFlashlight()}
          onDrop={() => engineRef.current?.triggerDrop()}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchLookDelta={(dx, dy) => engineRef.current?.addTouchLookDelta(dx, dy)}
          onTouchSprint={(active) => engineRef.current?.setTouchSprint(active)}
          onToggleCrouch={() => engineRef.current?.toggleTouchCrouch()}
        />
      )}

      {/* Day Intro Screen */}
      {hud.phase === 'day_intro' && (
        <DayIntroOverlay day={hud.day} maxDays={hud.maxDays} />
      )}

      {/* Caught Jumpscare Overlay */}
      {hud.phase === 'caught' && <CaughtOverlay day={hud.day} />}

      {/* Pause Modal */}
      {hud.phase === 'paused' && !showSettings && (
        <PauseModal
          onResume={handleResume}
          onOpenSettings={() => setShowSettings(true)}
          onRestart={handleStart}
          onTitle={handleReturnToTitle}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          inGame={hud.phase !== 'title'}
          onChange={handleSettingsChange}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Victory or Game Over Modal */}
      {(hud.phase === 'gameover' || hud.phase === 'victory') && (
        <EndModal
          hud={hud}
          difficulty={settings.difficulty}
          onRetry={handleStart}
          onTitle={handleReturnToTitle}
        />
      )}
    </div>
  );
}
