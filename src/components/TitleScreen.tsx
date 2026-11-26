import React, { useEffect } from 'react';
import { Settings, Skull } from 'lucide-react';
import type { Difficulty } from '../game/types';

interface TitleScreenProps {
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  onOpenSettings: () => void;
}

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'normal', label: 'Normal' },
  { id: 'hard', label: 'Hard' },
  { id: 'nightmare', label: 'Nightmare' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  onSelectDifficulty,
  onStart,
  onOpenSettings,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none">
      {/* Subtle dark vignette gradient for legible negative space */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 65% 45%, rgba(5,7,12,0.18) 0%, rgba(5,7,12,0.78) 65%, rgba(3,4,7,0.95) 100%)',
        }}
      />

      {/* Top Left Bespoke SVG Horror Emblem & Title Lockup */}
      <div className="max-w-xl pt-4 md:pt-8 pointer-events-auto">
        <svg
          viewBox="0 0 560 175"
          className="w-full max-w-[520px] h-auto mb-5 drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)]"
          aria-label="The House of Nightmares"
        >
          {/* Architectural Keyhole & Gable Crest */}
          <g transform="translate(8, 12)">
            <path
              d="M28 6 L52 28 L52 68 L4 68 L4 28 Z"
              fill="rgba(16,12,11,0.85)"
              stroke="#8c2626"
              strokeWidth="2"
            />
            <circle cx="28" cy="34" r="7" fill="#c9a86a" />
            <path d="M24 38 L32 38 L35 56 L21 56 Z" fill="#c9a86a" />
          </g>
          <text
            x="78"
            y="42"
            fill="#9e8e74"
            fontSize="13"
            fontFamily="Inter, sans-serif"
            letterSpacing="6"
            fontWeight="600"
          >
            FIVE DAYS TO ESCAPE
          </text>
          <text
            x="76"
            y="92"
            fill="#ebe4d5"
            fontSize="44"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="700"
            letterSpacing="2.5"
          >
            THE HOUSE OF
          </text>
          <text
            x="76"
            y="144"
            fill="#b82525"
            fontSize="50"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="900"
            letterSpacing="3"
          >
            NIGHTMARES
          </text>
          <line x1="78" y1="160" x2="490" y2="160" stroke="#4a2020" strokeWidth="1.5" />
        </svg>

        {/* Difficulty Selector */}
        <div className="mb-6">
          <div className="text-[11px] uppercase tracking-[0.22em] text-[#9b9384] mb-2">
            Difficulty
          </div>
          <div className="inline-flex flex-wrap gap-2">
            {DIFFICULTIES.map((d) => {
              const active = difficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDifficulty(d.id)}
                  className={`px-3.5 py-1.5 text-xs uppercase tracking-[0.14em] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7d1b1b] border-[#c43b3b] text-[#f5efe6]'
                      : 'bg-[#0e1015]/85 border-[#2c2f38] text-[#9b9384] hover:text-[#e7e2d8] hover:border-[#4b4f5c]'
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#8a1c1c] hover:bg-[#a62424] active:bg-[#6e1515] border border-[#c94141] text-[#f7f2ea] font-display text-base font-bold tracking-[0.16em] uppercase shadow-[0_8px_28px_rgba(138,28,28,0.45)] transition-colors cursor-pointer"
          >
            <Skull className="w-4 h-4" />
            Enter Nightmare
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="inline-flex items-center gap-2 px-5 py-3.5 bg-[#111319]/90 hover:bg-[#1a1d26] border border-[#343844] text-[#d6cfc2] text-sm font-medium tracking-[0.12em] uppercase transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>

      {/* Single flat borderless control hint line */}
      <div className="text-center text-[11px] sm:text-xs tracking-[0.14em] text-[#8d8679] uppercase">
        WASD Move · Mouse Look · Shift Sprint · Ctrl Crouch · E Interact · F Flashlight · G Drop · Esc Pause
      </div>
    </div>
  );
};
