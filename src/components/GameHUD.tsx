import React, { useRef, useState } from 'react';
import {
  ClipboardList,
  EyeOff,
  Flashlight,
  Footprints,
  Hand,
  KeyRound,
  Pause,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
} from 'lucide-react';
import { ITEM_DEFINITIONS } from '../game/houseLayout';
import type { HUDSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HUDSnapshot;
  muted: boolean;
  touchControls: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onInteract: () => void;
  onFlashlight: () => void;
  onDrop: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchLookDelta: (dx: number, dy: number) => void;
  onTouchSprint: (active: boolean) => void;
  onToggleCrouch: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  touchControls,
  onToggleMute,
  onPause,
  onInteract,
  onFlashlight,
  onDrop,
  onTouchMove,
  onTouchLookDelta,
  onTouchSprint,
  onToggleCrouch,
}) => {
  const [showRoutes, setShowRoutes] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef<{ x: number; y: number } | null>(null);
  const lookPrev = useRef<{ x: number; y: number } | null>(null);

  const heldDef = hud.heldItem ? ITEM_DEFINITIONS[hud.heldItem] : null;
  const dangerAlpha = Math.min(0.68, hud.enemyDanger * 0.72);

  const mainDone = [
    hud.escapeProgress.mainDoor.padlockRemoved,
    hud.escapeProgress.mainDoor.chainCut,
    hud.escapeProgress.mainDoor.fuseInserted,
    hud.escapeProgress.mainDoor.masterUnlocked,
  ].filter(Boolean).length;

  const garageDone = [
    hud.escapeProgress.garage.sparkPlugInstalled,
    hud.escapeProgress.garage.gasFilled,
    hud.escapeProgress.garage.carKeyUsed,
    hud.escapeProgress.garage.shutterOpened,
  ].filter(Boolean).length;

  const tunnelDone = [
    hud.escapeProgress.secretTunnel.boardsRemoved,
    hud.escapeProgress.secretTunnel.gateUnlocked,
  ].filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Proximity Terror Vignette */}
      {dangerAlpha > 0.05 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at center, transparent 48%, rgba(115, 8, 8, ${dangerAlpha.toFixed(
              2,
            )}) 100%)`,
          }}
        />
      )}

      {/* Trapped in Bear Trap Vignette */}
      {hud.trappedTimer > 0 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 35%, rgba(145, 14, 14, 0.75) 100%)',
          }}
        />
      )}

      {/* Top-Left Cluster: Day Counter & Stealth/Noise */}
      <div className="fixed top-4 left-4 flex flex-col gap-2">
        <div className="flex items-baseline gap-3 px-3.5 py-2 bg-[#0a0b0e]/85 border border-[#3a2a24] shadow-[0_4px_16px_rgba(0,0,0,0.75)]">
          <span className="text-[10px] uppercase tracking-[0.24em] text-[#9b8e78]">Day</span>
          <span className="font-display text-2xl font-bold text-[#e6dccb] font-mono-num">
            {hud.day}
            <span className="text-sm text-[#7e7464]"> / {hud.maxDays}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0a0b0e]/80 border border-[#252830]">
          <span className="text-[10px] uppercase tracking-[0.18em] text-[#8d8578]">Noise</span>
          <div className="w-20 h-1.5 bg-[#1b1e24] overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(hud.noiseLevel * 100)}%`,
                backgroundColor: hud.noiseLevel > 0.65 ? '#c43131' : '#c89d46',
              }}
            />
          </div>
          {hud.isCrouching && (
            <span className="ml-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[#9db49a]">
              <EyeOff className="w-3 h-3" /> Stealth
            </span>
          )}
        </div>
      </div>

      {/* Top-Right Cluster: Routes Checklist + Utility Buttons */}
      <div className="fixed top-4 right-4 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Escape Routes Checklist"
          onClick={(e) => {
            e.currentTarget.blur();
            setShowRoutes((v) => !v);
          }}
          className="h-10 px-3 flex items-center gap-2 bg-[#0a0b0e]/85 hover:bg-[#161920] border border-[#2f333d] text-xs uppercase tracking-[0.14em] text-[#d4cbb9] cursor-pointer"
        >
          <ClipboardList className="w-4 h-4 text-[#c89d46]" />
          <span className="hidden sm:inline">Escape</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#0a0b0e]/85 hover:bg-[#161920] border border-[#2f333d] text-[#d4cbb9] cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#b84040]" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Pause Game"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="w-10 h-10 flex items-center justify-center bg-[#0a0b0e]/85 hover:bg-[#161920] border border-[#2f333d] text-[#d4cbb9] cursor-pointer"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Escape Routes Checklist Popover */}
      {showRoutes && (
        <div className="fixed top-16 right-4 w-72 p-4 bg-[#0b0c10]/95 border border-[#3a3128] shadow-[0_12px_32px_rgba(0,0,0,0.9)] pointer-events-auto text-xs space-y-3">
          <div className="font-display text-sm tracking-[0.14em] uppercase text-[#e6dccb] border-b border-[#252830] pb-1.5">
            Escape Routes
          </div>
          <div>
            <div className="flex justify-between text-[#c89d46] font-medium mb-1">
              <span>1. Main Front Door</span>
              <span className="font-mono-num">{mainDone}/4</span>
            </div>
            <p className="text-[11px] text-[#8f897d]">
              Padlock Key, Bolt Cutters, Security Fuse (Foyer Breaker), Master Key (Backyard Well).
            </p>
          </div>
          <div>
            <div className="flex justify-between text-[#c89d46] font-medium mb-1">
              <span>2. Garage Sedan</span>
              <span className="font-mono-num">{garageDone}/4</span>
            </div>
            <p className="text-[11px] text-[#8f897d]">
              Spark Plug, Gas Can, Car Key, Shutter Crank.
            </p>
          </div>
          <div>
            <div className="flex justify-between text-[#c89d46] font-medium mb-1">
              <span>3. Secret Basement Tunnel</span>
              <span className="font-mono-num">{tunnelDone}/2</span>
            </div>
            <p className="text-[11px] text-[#8f897d]">
              Crowbar (barricade), Screwdriver (2F vent) for Tunnel Key.
            </p>
          </div>
        </div>
      )}

      {/* Status Event Banner */}
      {hud.statusBanner && (
        <div className="fixed top-28 sm:top-20 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#090a0d]/90 border border-[#592323] text-xs sm:text-sm tracking-[0.08em] text-[#ede3d2] text-center max-w-[90vw]">
          {hud.statusBanner}
        </div>
      )}

      {/* Center Reticle & Contextual [E] Interaction Prompt */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <div
          className={`rounded-full transition-all duration-100 ${
            hud.promptText
              ? 'w-2.5 h-2.5 bg-[#e0b86c] shadow-[0_0_8px_rgba(224,184,108,0.85)]'
              : 'w-1.5 h-1.5 bg-[#e7e2d8]/70'
          }`}
        />
        {hud.promptText && (
          <div className="mt-5 px-3.5 py-1.5 bg-[#0a0b0e]/90 border border-[#4a3b2b] text-center whitespace-nowrap">
            <div className="text-xs font-semibold tracking-[0.08em] text-[#f0e6d5]">
              {hud.promptText}
            </div>
            {hud.subPromptText && (
              <div className="text-[10px] tracking-[0.1em] text-[#b49c73] uppercase mt-0.5">
                {hud.subPromptText}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hiding Banner */}
      {hud.isHiding && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#0a0b0e]/90 border border-[#3a4239] text-xs uppercase tracking-[0.16em] text-[#b9cbb6]">
          Concealed in {hud.hidingLabel} · Press [E] to exit
        </div>
      )}

      {/* Bottom-Center Cluster: Held Item, Flashlight, Stamina */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 bg-[#0a0b0e]/85 border border-[#2b2e37]">
        {/* Held Item */}
        <div className="flex items-center gap-2.5 pr-3 border-r border-[#252830]">
          <div className="w-8 h-8 flex items-center justify-center bg-[#14171d] border border-[#323642] text-[#c89d46]">
            {heldDef?.iconKind === 'key' ? (
              <KeyRound className="w-4 h-4" />
            ) : heldDef?.iconKind === 'tool' ? (
              <Wrench className="w-4 h-4" />
            ) : (
              <Hand className="w-4 h-4 text-[#6d727e]" />
            )}
          </div>
          <div className="min-w-[100px]">
            <div className="text-[9px] uppercase tracking-[0.2em] text-[#837d72]">
              {heldDef ? '[G] Throw/Drop' : 'Hands Empty'}
            </div>
            <div className="text-xs font-medium text-[#e6dccb] truncate max-w-[140px]">
              {heldDef ? heldDef.name : '—'}
            </div>
          </div>
        </div>

        {/* Flashlight */}
        <div className="flex items-center gap-2 pr-3 border-r border-[#252830]">
          <Flashlight
            className={`w-4 h-4 ${hud.flashlightOn ? 'text-[#f2cf88]' : 'text-[#5b606b]'}`}
          />
          <div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-[#837d72]">[F] Light</div>
            <div className="text-xs font-mono-num text-[#d8d0c2]">{hud.flashlightBattery}%</div>
          </div>
        </div>

        {/* Stamina */}
        <div className="w-24">
          <div className="flex justify-between text-[9px] uppercase tracking-[0.18em] text-[#837d72] mb-1">
            <span>Stamina</span>
            <span className="font-mono-num">{hud.stamina}</span>
          </div>
          <div className="w-full h-1.5 bg-[#191c22]">
            <div
              className="h-full bg-[#c9a86a] transition-all duration-75"
              style={{ width: `${hud.stamina}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mobile Touch Controls */}
      {touchControls && (
        <>
          {/* Right-side drag-to-look zone */}
          <div
            className="fixed top-16 right-0 bottom-0 left-1/2 pointer-events-auto"
            onTouchStart={(e) => {
              const t = e.changedTouches[0];
              lookPrev.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchMove={(e) => {
              if (!lookPrev.current) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - lookPrev.current.x;
              const dy = t.clientY - lookPrev.current.y;
              lookPrev.current = { x: t.clientX, y: t.clientY };
              onTouchLookDelta(dx, dy);
            }}
            onTouchEnd={() => {
              lookPrev.current = null;
            }}
          />

          {/* Left Virtual Joystick */}
          <div
            className="fixed bottom-16 left-6 w-28 h-28 rounded-full bg-[#0c0e13]/70 border border-[#3d424f] flex items-center justify-center pointer-events-auto"
            onTouchStart={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            }}
            onTouchMove={(e) => {
              if (!joyOrigin.current) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - joyOrigin.current.x;
              const dy = t.clientY - joyOrigin.current.y;
              const maxR = 42;
              const dist = Math.hypot(dx, dy) || 1;
              const clamped = Math.min(dist, maxR);
              const nx = (dx / dist) * clamped;
              const ny = (dy / dist) * clamped;
              setJoyKnob({ x: nx, y: ny });
              onTouchMove(nx / maxR, -ny / maxR);
            }}
            onTouchEnd={() => {
              joyOrigin.current = null;
              setJoyKnob({ x: 0, y: 0 });
              onTouchMove(0, 0);
            }}
          >
            <div
              className="w-11 h-11 rounded-full bg-[#c89d46]/80 border border-[#f0d399]"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Mobile Action Buttons */}
          <div className="fixed bottom-16 right-5 grid grid-cols-2 gap-2.5 pointer-events-auto">
            <button
              type="button"
              aria-label="Interact"
              onClick={onInteract}
              className="w-14 h-14 rounded-full bg-[#8a1c1c]/90 border border-[#c94141] flex flex-col items-center justify-center text-[10px] font-semibold text-[#f5efe6]"
            >
              <Hand className="w-4 h-4 mb-0.5" />
              Use
            </button>
            <button
              type="button"
              aria-label="Sprint"
              onTouchStart={() => onTouchSprint(true)}
              onTouchEnd={() => onTouchSprint(false)}
              className="w-14 h-14 rounded-full bg-[#12151c]/90 border border-[#3d424f] flex flex-col items-center justify-center text-[10px] font-semibold text-[#d6cfc2]"
            >
              <Wind className="w-4 h-4 mb-0.5" />
              Run
            </button>
            <button
              type="button"
              aria-label="Crouch"
              onClick={onToggleCrouch}
              className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center text-[10px] font-semibold ${
                hud.isCrouching
                  ? 'bg-[#2a3b2e]/90 border-[#699170] text-[#e7f3e8]'
                  : 'bg-[#12151c]/90 border-[#3d424f] text-[#d6cfc2]'
              }`}
            >
              <Footprints className="w-4 h-4 mb-0.5" />
              Crouch
            </button>
            <button
              type="button"
              aria-label="Flashlight"
              onClick={onFlashlight}
              className="w-14 h-14 rounded-full bg-[#12151c]/90 border border-[#3d424f] flex flex-col items-center justify-center text-[10px] font-semibold text-[#d6cfc2]"
            >
              <Flashlight className="w-4 h-4 mb-0.5" />
              Light
            </button>
            {hud.heldItem && (
              <button
                type="button"
                aria-label="Drop Item"
                onClick={onDrop}
                className="col-span-2 py-2 px-3 rounded-full bg-[#1a1816]/90 border border-[#5a4a35] text-[10px] font-semibold uppercase tracking-wider text-[#e6dccb]"
              >
                Drop / Throw Item
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
