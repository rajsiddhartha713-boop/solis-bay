import type { GameSettings } from './types';
import type { SimulationAudioEvent } from './simulation';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private chaseGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private heartbeatAccum = 0;
  private whisperTimer = 6;
  private chasePulseAccum = 0;
  private settings: GameSettings;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.ambGain = this.ctx.createGain();

    this.sfxGain.connect(this.masterGain);
    this.ambGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 2 seconds of white noise buffer for wind, scrapes, footsteps, and shatter
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.startAmbienceLayers();
    this.applySettings(this.settings, this.muted);
  }

  private startAmbienceLayers() {
    if (!this.ctx || !this.ambGain || !this.noiseBuffer) return;

    // 1. Howling Wind Outside
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 3.2;
    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.22;
    windSrc.connect(this.windFilter);
    this.windFilter.connect(windGain);
    windGain.connect(this.ambGain);
    windSrc.start();

    // 2. Sub-bass Dread Drone
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.value = 46;
    osc2.frequency.value = 47.4; // Slow eerie beating
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 140;
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.16;
    osc1.connect(droneFilter);
    osc2.connect(droneFilter);
    droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.ambGain);
    osc1.start();
    osc2.start();

    // 3. Chase Tension Layer (fades in when Mother spots player)
    const cOsc1 = this.ctx.createOscillator();
    const cOsc2 = this.ctx.createOscillator();
    cOsc1.type = 'sawtooth';
    cOsc2.type = 'sawtooth';
    cOsc1.frequency.value = 110;
    cOsc2.frequency.value = 116.5; // Dissonant minor second
    const cFilter = this.ctx.createBiquadFilter();
    cFilter.type = 'bandpass';
    cFilter.frequency.value = 480;
    cFilter.Q.value = 1.8;
    this.chaseGain = this.ctx.createGain();
    this.chaseGain.gain.value = 0;
    cOsc1.connect(cFilter);
    cOsc2.connect(cFilter);
    cFilter.connect(this.chaseGain);
    this.chaseGain.connect(this.ambGain);
    cOsc1.start();
    cOsc2.start();
  }

  public applySettings(settings: GameSettings, muted = this.muted) {
    this.settings = { ...settings };
    this.muted = muted;
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(muted ? 0 : settings.masterVolume, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.04);
    this.ambGain.gain.setTargetAtTime(settings.ambienceVolume, now, 0.04);
  }

  public setMuted(muted: boolean) {
    this.applySettings(this.settings, muted);
  }

  public updateListener(
    x: number,
    y: number,
    z: number,
    fwdX: number,
    fwdY: number,
    fwdZ: number,
  ) {
    if (!this.ctx) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      const now = this.ctx.currentTime;
      l.positionX.setValueAtTime(x, now);
      l.positionY.setValueAtTime(y, now);
      l.positionZ.setValueAtTime(z, now);
      l.forwardX.setValueAtTime(fwdX, now);
      l.forwardY.setValueAtTime(fwdY, now);
      l.forwardZ.setValueAtTime(fwdZ, now);
      l.upX.setValueAtTime(0, now);
      l.upY.setValueAtTime(1, now);
      l.upZ.setValueAtTime(0, now);
    }
  }

  private createPanner(x: number, y: number, z: number): PannerNode | null {
    if (!this.ctx || !this.sfxGain) return null;
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 1.5;
    p.maxDistance = 32;
    p.rolloffFactor = 1.4;
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = z;
    p.connect(this.sfxGain);
    return p;
  }

  public updateContinuous(dt: number, time: number, enemyDanger: number, isChasing: boolean, active: boolean) {
    if (!this.ctx) return;

    if (!active) {
      if (this.chaseGain) this.chaseGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      if (this.droneGain) this.droneGain.gain.setTargetAtTime(0.05, this.ctx.currentTime, 0.08);
      return;
    }

    if (this.windFilter) {
      this.windFilter.frequency.value = 280 + Math.sin(time * 0.4) * 140;
    }
    if (this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.14 + enemyDanger * 0.14, this.ctx.currentTime, 0.1);
    }
    if (this.chaseGain) {
      this.chaseGain.gain.setTargetAtTime(isChasing ? 0.24 : 0, this.ctx.currentTime, 0.15);
    }

    // Proximity Heartbeat Thump
    if (enemyDanger > 0.22) {
      const bpm = 65 + enemyDanger * 85;
      this.heartbeatAccum += dt;
      if (this.heartbeatAccum >= 60 / bpm) {
        this.heartbeatAccum = 0;
        this.playHeartbeat(0.18 + enemyDanger * 0.35);
      }
    }

    // Chase Percussion Pulse
    if (isChasing) {
      this.chasePulseAccum += dt;
      if (this.chasePulseAccum >= 0.32) {
        this.chasePulseAccum = 0;
        this.playChaseDrum();
      }
    }

    // Distant Eerie Whispers
    this.whisperTimer -= dt;
    if (this.whisperTimer <= 0) {
      this.whisperTimer = 11 + Math.random() * 14;
      this.playDistantWhisper();
    }
  }

  public handleEvents(events: SimulationAudioEvent[]) {
    if (!this.ctx) return;
    for (const ev of events) {
      switch (ev.type) {
        case 'player_step':
          this.playFootstep(ev.x, ev.y, ev.z, ev.sprint, false);
          break;
        case 'enemy_step':
          this.playFootstep(ev.x, ev.y, ev.z, ev.running, true);
          break;
        case 'door_creak':
          this.playDoorCreak(ev.x, ev.y, ev.z);
          break;
        case 'drawer_slide':
          this.playDrawerSlide(ev.x, ev.y, ev.z);
          break;
        case 'item_pickup':
          this.playPickup();
          break;
        case 'item_impact':
          this.playImpact(ev.x, ev.y, ev.z, ev.decoy);
          break;
        case 'trap_snap':
          this.playTrapSnap(ev.x, ev.y, ev.z);
          break;
        case 'unlock':
          this.playUnlock(ev.x, ev.y, ev.z);
          break;
        case 'enemy_alert':
          this.playEnemyAlert(ev.x, ev.y, ev.z);
          break;
        case 'jumpscare':
          this.playJumpscare();
          break;
        case 'flashlight_click':
          this.playClick();
          break;
        case 'victory':
          this.playVictoryChord();
          break;
      }
    }
  }

  private playFootstep(x: number, y: number, z: number, heavy: boolean, isEnemy: boolean) {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isEnemy ? 260 : heavy ? 420 : 320;
    const gain = this.ctx.createGain();
    const vol = isEnemy ? (heavy ? 0.55 : 0.38) : heavy ? 0.25 : 0.14;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    src.start(now);
    src.stop(now + 0.15);

    // Occasional floorboard creak
    if (Math.random() < 0.28) {
      const creak = this.ctx.createOscillator();
      creak.type = 'sawtooth';
      const base = 180 + Math.random() * 90;
      creak.frequency.setValueAtTime(base, now);
      creak.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.22);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.04, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      creak.connect(cg);
      cg.connect(panner);
      creak.start(now);
      creak.stop(now + 0.23);
    }
  }

  private playDoorCreak(x: number, y: number, z: number) {
    if (!this.ctx) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(220, now + 0.25);
    osc.frequency.linearRampToValueAtTime(115, now + 0.55);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 460;
    filter.Q.value = 5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  private playDrawerSlide(x: number, y: number, z: number) {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    src.start(now);
    src.stop(now + 0.25);
  }

  private playPickup() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  private playImpact(x: number, y: number, z: number, decoy: boolean) {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = decoy ? 'highpass' : 'lowpass';
    filter.frequency.value = decoy ? 1400 : 500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(decoy ? 0.55 : 0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (decoy ? 0.45 : 0.2));
    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    src.start(now);
    src.stop(now + 0.48);
  }

  private playTrapSnap(x: number, y: number, z: number) {
    if (!this.ctx || !this.noiseBuffer) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  private playUnlock(x: number, y: number, z: number) {
    if (!this.ctx) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;
    for (const [offset, freq] of [[0, 620], [0.09, 880]] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(g);
      g.connect(panner);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    }
  }

  private playEnemyAlert(x: number, y: number, z: number) {
    if (!this.ctx) return;
    const panner = this.createPanner(x, y, z);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(520, now + 0.35);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  private playHeartbeat(vol: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (const [offset, freq] of [[0, 58], [0.16, 48]] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    }
  }

  private playChaseDrum() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  private playDistantWhisper() {
    if (!this.ctx || !this.noiseBuffer) return;
    const angle = Math.random() * Math.PI * 2;
    const panner = this.createPanner(Math.cos(angle) * 14, 1.5, Math.sin(angle) * 14);
    if (!panner) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.linearRampToValueAtTime(750, now + 1.4);
    filter.Q.value = 6.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.5);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    src.start(now);
    src.stop(now + 1.55);
  }

  private playJumpscare() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    for (const freq of [190, 277, 466, 740]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 1.1);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.25);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    noise.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.95);
  }

  private playClick() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private playVictoryChord() {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    for (const freq of [261.6, 329.6, 392.0, 523.2]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.85);
    }
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
