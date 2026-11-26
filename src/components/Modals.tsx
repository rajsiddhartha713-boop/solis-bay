import React from 'react';
import { Play, RotateCcw, Settings, ShieldAlert, Trophy, X } from 'lucide-react';
import type { Difficulty, GameSettings, GraphicsQuality, HUDSnapshot } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  inGame: boolean;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  inGame,
  onChange,
  onClose,
}) => {
  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#030407]/85">
      <div
        role="dialog"
        aria-label="Game Settings"
        className="w-full max-w-md bg-[#0d0f14] border border-[#3a3128] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
      >
        <div className="flex items-center justify-between border-b border-[#252830] pb-3 mb-5">
          <h2 className="font-display text-xl tracking-[0.14em] uppercase text-[#ebe4d5]">
            Settings
          </h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={onClose}
            className="p-1.5 text-[#9b9384] hover:text-[#ebe4d5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          {/* Graphics Quality */}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-[#9b9384] mb-1.5">
              Graphics Quality
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => update('graphics', q)}
                  className={`py-2 text-xs uppercase tracking-wider border cursor-pointer ${
                    settings.graphics === q
                      ? 'bg-[#7d1b1b] border-[#c43b3b] text-[#f5efe6]'
                      : 'bg-[#14171f] border-[#2b2f3a] text-[#9b9384]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty (editable on title) */}
          {!inGame && (
            <div>
              <label className="block text-[11px] uppercase tracking-[0.18em] text-[#9b9384] mb-1.5">
                Difficulty
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['easy', 'normal', 'hard', 'nightmare'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => update('difficulty', d)}
                    className={`py-2 text-[11px] uppercase tracking-wider border cursor-pointer ${
                      settings.difficulty === d
                        ? 'bg-[#7d1b1b] border-[#c43b3b] text-[#f5efe6]'
                        : 'bg-[#14171f] border-[#2b2f3a] text-[#9b9384]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Audio Sliders */}
          <div>
            <div className="flex justify-between text-[11px] uppercase tracking-[0.18em] text-[#9b9384] mb-1">
              <label htmlFor="master-vol">Master Volume</label>
              <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              id="master-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => update('masterVolume', Number(e.target.value))}
              className="w-full accent-[#b82525]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] uppercase tracking-[0.18em] text-[#9b9384] mb-1">
              <label htmlFor="sfx-vol">SFX Volume</label>
              <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              id="sfx-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => update('sfxVolume', Number(e.target.value))}
              className="w-full accent-[#b82525]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] uppercase tracking-[0.18em] text-[#9b9384] mb-1">
              <label htmlFor="amb-vol">Ambience Volume</label>
              <span className="font-mono-num">{Math.round(settings.ambienceVolume * 100)}%</span>
            </div>
            <input
              id="amb-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.ambienceVolume}
              onChange={(e) => update('ambienceVolume', Number(e.target.value))}
              className="w-full accent-[#b82525]"
            />
          </div>

          {/* Sensitivity */}
          <div>
            <div className="flex justify-between text-[11px] uppercase tracking-[0.18em] text-[#9b9384] mb-1">
              <label htmlFor="sens-slider">Look Sensitivity</label>
              <span className="font-mono-num">{settings.sensitivity.toFixed(1)}x</span>
            </div>
            <input
              id="sens-slider"
              type="range"
              min={0.4}
              max={2.4}
              step={0.1}
              value={settings.sensitivity}
              onChange={(e) => update('sensitivity', Number(e.target.value))}
              className="w-full accent-[#b82525]"
            />
          </div>

          {/* Touch Controls */}
          <div className="flex items-center justify-between pt-2 border-t border-[#252830]">
            <label htmlFor="touch-toggle" className="text-xs uppercase tracking-[0.16em] text-[#d6cfc2]">
              On-Screen Touch Controls
            </label>
            <input
              id="touch-toggle"
              type="checkbox"
              checked={settings.touchControls}
              onChange={(e) => update('touchControls', e.target.checked)}
              className="w-4 h-4 accent-[#b82525]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full mt-6 py-2.5 bg-[#8a1c1c] hover:bg-[#a62424] border border-[#c94141] text-xs uppercase tracking-[0.18em] font-semibold text-[#f5efe6] cursor-pointer"
        >
          Apply & Close
        </button>
      </div>
    </div>
  );
};

interface PauseModalProps {
  onResume: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onOpenSettings,
  onRestart,
  onTitle,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#030407]/82">
    <div
      role="dialog"
      aria-label="Game Paused"
      className="w-full max-w-sm bg-[#0d0f14] border border-[#3a3128] p-7 text-center shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
    >
      <div className="text-[11px] uppercase tracking-[0.26em] text-[#9b8e78] mb-1">Nightmare Halted</div>
      <h2 className="font-display text-2xl font-bold tracking-[0.16em] uppercase text-[#ebe4d5] mb-6">
        Paused
      </h2>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-3 bg-[#8a1c1c] hover:bg-[#a62424] border border-[#c94141] text-xs uppercase tracking-[0.18em] font-semibold text-[#f5efe6] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4" /> Resume
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full py-3 bg-[#14171f] hover:bg-[#1c202b] border border-[#2f3442] text-xs uppercase tracking-[0.18em] text-[#d6cfc2] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Settings className="w-4 h-4" /> Settings
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-3 bg-[#14171f] hover:bg-[#1c202b] border border-[#2f3442] text-xs uppercase tracking-[0.18em] text-[#d6cfc2] flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Restart Day 1
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="w-full py-2.5 text-xs uppercase tracking-[0.16em] text-[#8d8578] hover:text-[#e7e2d8] cursor-pointer"
        >
          Return to Title
        </button>
      </div>
    </div>
  </div>
);

export const DayIntroOverlay: React.FC<{ day: number; maxDays: number }> = ({ day, maxDays }) => (
  <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#020204]/94 pointer-events-none">
    <div className="text-xs uppercase tracking-[0.35em] text-[#8f8574] mb-2">
      {day === maxDays ? 'Final Chance' : 'You Awaken'}
    </div>
    <div className="font-display text-5xl sm:text-6xl font-black tracking-[0.22em] text-[#b82525]">
      DAY {day}
    </div>
  </div>
);

export const CaughtOverlay: React.FC<{ day: number }> = ({ day }) => (
  <div
    className="fixed inset-0 z-30 pointer-events-none flex items-end justify-center pb-14"
    style={{
      background: 'radial-gradient(circle at center, transparent 22%, rgba(125, 6, 6, 0.72) 100%)',
    }}
  >
    <div className="px-6 py-2 bg-[#0a0203]/90 border border-[#7d1414] font-display text-xl tracking-[0.22em] uppercase text-[#e6c7c7]">
      {day >= 5 ? 'Your Time Has Run Out' : 'She Found You...'}
    </div>
  </div>
);

interface EndModalProps {
  hud: HUDSnapshot;
  difficulty: Difficulty;
  onRetry: () => void;
  onTitle: () => void;
}

export const EndModal: React.FC<EndModalProps> = ({ hud, difficulty, onRetry, onTitle }) => {
  const isWin = hud.phase === 'victory';
  const routeName =
    hud.victoryRoute === 'main_door'
      ? 'Main Front Door'
      : hud.victoryRoute === 'garage'
        ? 'Garage Sedan'
        : 'Secret Basement Tunnel';
  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = hud.elapsedSeconds % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#030407]/88">
      <div
        role="dialog"
        aria-label={isWin ? 'Escaped the House' : 'Game Over'}
        className="w-full max-w-md bg-[#0c0e13] border border-[#3f2c27] p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.96)]"
      >
        <div className="inline-flex items-center justify-center w-12 h-12 mb-3 border border-[#4a2626] bg-[#190d0e] text-[#c89d46]">
          {isWin ? <Trophy className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6 text-[#b82525]" />}
        </div>

        <div className="text-[11px] uppercase tracking-[0.26em] text-[#9b8e78] mb-1">
          {isWin ? `Escaped via ${routeName}` : 'Five Days Elapsed'}
        </div>
        <h2
          className={`font-display text-3xl font-bold tracking-[0.16em] uppercase mb-6 ${
            isWin ? 'text-[#e8decb]' : 'text-[#b82525]'
          }`}
        >
          {isWin ? 'You Survived' : 'Game Over'}
        </h2>

        <div className="grid grid-cols-3 gap-2.5 mb-6 text-left">
          <div className="p-3 bg-[#12151c] border border-[#252832]">
            <div className="text-[10px] uppercase tracking-wider text-[#837d72]">Days</div>
            <div className="font-mono-num text-lg font-bold text-[#ebe4d5]">
              {hud.day}/{hud.maxDays}
            </div>
          </div>
          <div className="p-3 bg-[#12151c] border border-[#252832]">
            <div className="text-[10px] uppercase tracking-wider text-[#837d72]">Time</div>
            <div className="font-mono-num text-lg font-bold text-[#ebe4d5]">{timeStr}</div>
          </div>
          <div className="p-3 bg-[#12151c] border border-[#252832]">
            <div className="text-[10px] uppercase tracking-wider text-[#837d72]">Items</div>
            <div className="font-mono-num text-lg font-bold text-[#ebe4d5]">
              {hud.itemsFoundCount}
            </div>
          </div>
        </div>

        <div className="text-xs uppercase tracking-[0.16em] text-[#8d8578] mb-5">
          Difficulty: <span className="text-[#d6cfc2]">{difficulty}</span>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="w-full py-3 bg-[#8a1c1c] hover:bg-[#a62424] border border-[#c94141] text-xs uppercase tracking-[0.18em] font-semibold text-[#f5efe6] cursor-pointer"
          >
            {isWin ? 'Play Again' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 text-xs uppercase tracking-[0.16em] text-[#8d8578] hover:text-[#e7e2d8] cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};
