import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HorrorAudioEngine } from './audioEngine';
import { createHorrorCharacter, type CharacterRig } from './characterModel';
import {
  buildHUDSnapshot,
  createInitialSimulation,
  dropOrThrowHeldItem,
  startNewRun,
  stepSimulation,
  toggleFlashlight,
  triggerInteraction,
  type SimulationState,
} from './simulation';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type { Difficulty, GameSettings, HUDSnapshot } from './types';
import { buildHorrorWorld, type WorldVisualHandles } from './worldBuilder';

const _fwdVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HorrorGameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private isSoftwareGl: boolean;

  private textures: ProceduralTextureSet;
  private world: WorldVisualHandles;
  private motherRig: CharacterRig;
  private audio: HorrorAudioEngine;

  public sim: SimulationState;
  private settings: GameSettings;
  private muted = false;
  private onHudUpdate: (snap: HUDSnapshot) => void;

  private keysHeld = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchSprint = false;
  private touchCrouch = false;
  private pendingYawDelta = 0;
  private pendingPitchDelta = 0;

  private camY = 3.6 + 1.58;
  private headBobPhase = 0;
  private lastHudPush = 0;
  private lastPhase = '';
  private frameId = 0;
  private lastTime = performance.now();
  private disposed = false;

  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (snap: HUDSnapshot) => void,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialSettings.graphics !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.applyGraphicsQuality(initialSettings.graphics);

    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070c);
    this.scene.fog = new THREE.FogExp2(0x05070c, 0.048);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      72,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.08,
      90,
    );
    this.scene.add(this.camera);

    // High-CRI Player Flashlight
    this.flashlight = new THREE.SpotLight(0xfff1d6, 16.0, 28, Math.PI / 4.2, 0.55, 1.0);
    this.flashlight.castShadow = !this.isSoftwareGl && initialSettings.graphics === 'high';
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.bias = -0.0005;
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, 0, -5);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.position.set(0.14, -0.1, -0.05);
    this.flashlight.target = this.flashlightTarget;

    // Build Procedural Textures, World & Character
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.sim = createInitialSimulation(initialSettings.difficulty);
    this.world = buildHorrorWorld(this.sim.blueprint, this.textures, this.isSoftwareGl);
    this.scene.add(this.world.root);

    this.motherRig = createHorrorCharacter(this.textures);
    this.scene.add(this.motherRig.root);

    this.audio = new HorrorAudioEngine(initialSettings);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.syncBodyState();
    this.pushHud(true);
    this.tick();
  }

  private applyGraphicsQuality(quality: GameSettings['graphics']) {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const maxDpr = quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  public updateSettings(next: GameSettings) {
    this.settings = { ...next };
    this.sim.difficulty = next.difficulty;
    this.applyGraphicsQuality(next.graphics);
    this.audio.applySettings(next, this.muted);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.audio.setMuted(muted);
  }

  public startNewGame(difficulty: Difficulty, skipIntro = false) {
    if (!skipIntro) {
      this.audio.init();
    }
    this.settings.difficulty = difficulty;
    startNewRun(this.sim, difficulty, skipIntro);
    this.keysHeld.clear();
    this.camY = this.sim.player.y + 1.58;
    this.syncBodyState();
    this.pushHud(true);
    if (!skipIntro) {
      this.requestPointerLockSafe();
    }
  }

  public resumeGame() {
    if (this.sim.phase === 'paused') {
      this.sim.phase = 'playing';
      this.keysHeld.clear();
      this.syncBodyState();
      this.pushHud(true);
      this.requestPointerLockSafe();
    }
  }

  public pauseGame() {
    if (this.sim.phase === 'playing' || this.sim.phase === 'day_intro') {
      this.sim.phase = 'paused';
      this.keysHeld.clear();
      this.exitPointerLockSafe();
      this.syncBodyState();
      this.pushHud(true);
    }
  }

  public returnToTitle() {
    this.sim = createInitialSimulation(this.settings.difficulty);
    this.keysHeld.clear();
    this.exitPointerLockSafe();
    this.syncBodyState();
    this.pushHud(true);
  }

  public triggerInteract() {
    this.audio.init();
    triggerInteraction(this.sim);
    this.syncBodyState();
    this.pushHud(true);
  }

  public triggerFlashlight() {
    this.audio.init();
    toggleFlashlight(this.sim);
    this.pushHud(true);
  }

  public triggerDrop() {
    this.audio.init();
    dropOrThrowHeldItem(this.sim);
    this.pushHud(true);
  }

  public setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  public toggleTouchCrouch() {
    this.touchCrouch = !this.touchCrouch;
  }

  public addTouchLookDelta(dx: number, dy: number) {
    const sens = 0.0038 * this.settings.sensitivity;
    this.pendingYawDelta -= dx * sens;
    this.pendingPitchDelta -= dy * sens;
  }

  private requestPointerLockSafe() {
    try {
      const el = this.renderer.domElement;
      if (document.pointerLockElement !== el && el.requestPointerLock) {
        const res = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Headless or touch devices ignore PointerLock gracefully
    }
  }

  private exitPointerLockSafe() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  private syncBodyState() {
    const p = this.sim.phase;
    const mapped =
      p === 'title'
        ? 'title'
        : p === 'paused'
          ? 'paused'
          : p === 'gameover' || p === 'victory'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = mapped;
    if (p === 'gameover' || p === 'victory' || p === 'paused') {
      this.exitPointerLockSafe();
    }
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keysHeld.add(e.code);
    if (this.sim.phase === 'playing' || this.sim.phase === 'day_intro') {
      this.audio.init();
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.sim.phase === 'playing' || this.sim.phase === 'day_intro') {
        this.pauseGame();
      } else if (this.sim.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.sim.phase === 'day_intro' && (e.code === 'Space' || e.code === 'Enter')) {
      this.sim.phase = 'playing';
      this.syncBodyState();
      this.pushHud(true);
      return;
    }

    if (this.sim.phase !== 'playing') return;

    if (e.code === 'KeyE') {
      this.triggerInteract();
    } else if (e.code === 'KeyF') {
      this.triggerFlashlight();
    } else if (e.code === 'KeyG') {
      this.triggerDrop();
    } else if (e.code === 'KeyM') {
      this.setMuted(!this.muted);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.sim.phase !== 'playing') return;
    const sens = 0.0022 * this.settings.sensitivity;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.pendingYawDelta -= e.movementX * sens;
      this.pendingPitchDelta -= e.movementY * sens;
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pendingYawDelta -= dx * sens * 1.4;
      this.pendingPitchDelta -= dy * sens * 1.4;
    }
  };

  private onCanvasMouseDown = (e: MouseEvent) => {
    if (this.sim.phase !== 'playing') return;
    this.audio.init();
    this.isDraggingLook = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.requestPointerLockSafe();
  };

  private onMouseUp = () => {
    this.isDraggingLook = false;
  };

  private onBlur = () => {
    this.keysHeld.clear();
    this.isDraggingLook = false;
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('mousedown', this.onCanvasMouseDown);
  }

  private pushHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 100 && this.sim.phase === this.lastPhase) return;
    this.lastHudPush = now;
    this.lastPhase = this.sim.phase;
    this.onHudUpdate(buildHUDSnapshot(this.sim));
  }

  private syncWorldMeshes(time: number, dt: number) {
    // Doors
    for (const d of this.sim.blueprint.doors) {
      const handle = this.world.doorMeshes.get(d.id);
      if (!handle) continue;
      if (handle.isShutter) {
        handle.pivot.position.y = d.y + d.openProgress * 2.25;
      } else if (handle.isBoards) {
        handle.pivot.visible = !d.isOpen;
      } else if (handle.isBookcase) {
        handle.pivot.rotation.y = -d.openProgress * (Math.PI * 0.48);
      } else {
        handle.pivot.rotation.y = d.openProgress * (Math.PI * 0.52);
      }
    }

    // Containers (drawers/chests)
    for (const c of this.sim.blueprint.containers) {
      const handle = this.world.containerMeshes.get(c.id);
      if (!handle) continue;
      if (handle.kind === 'chest') {
        handle.movingPart.rotation.x = -c.openProgress * 1.35;
      } else {
        handle.movingPart.position.z = 0.04 + c.openProgress * 0.36;
      }
      if (handle.itemMesh) {
        handle.itemMesh.visible = c.itemInside !== null;
      }
    }

    // World items
    for (const w of this.sim.blueprint.worldItems) {
      const mesh = this.world.itemMeshes.get(w.uid);
      if (!mesh) continue;
      mesh.visible = !w.collected;
      if (!w.collected) {
        mesh.position.set(w.x, w.y, w.z);
        mesh.rotation.y = time * 0.6;
      }
    }

    // Bear Traps
    for (const t of this.sim.blueprint.bearTraps) {
      const tm = this.world.trapMeshes.get(t.id);
      if (!tm) continue;
      const snapAngle = t.armed ? 0.1 : 1.15;
      tm.leftJaw.rotation.z = snapAngle;
      tm.rightJaw.rotation.z = Math.PI - snapAngle;
    }

    // Well bucket height
    this.world.wellBucketGroup.position.y = this.sim.escapeProgress.wellRaised ? 0.95 : -0.45;

    // Enemy character rig
    const e = this.sim.enemy;
    this.motherRig.root.position.set(e.x, e.y, e.z);
    this.motherRig.root.rotation.y = e.yaw;
    this.motherRig.updateAnimation(time, dt, e.isMoving, e.isRunning, e.alertness);

    this.world.updateVisuals(time);
  }

  private updateCamera(time: number, dt: number) {
    const p = this.sim.player;

    if (this.sim.phase === 'title') {
      // Atmospheric Grand Foyer & Staircase slow pan with Mother lurking in the dim distance
      const pan = Math.sin(time * 0.22);
      this.camera.position.set(pan * 1.15, 1.85 + Math.sin(time * 0.35) * 0.08, 5.4);
      this.camera.lookAt(pan * 0.35, 1.35, -3.5);
      this.flashlight.intensity = 7.5;
      this.motherRig.root.position.set(0.2, 0, -2.5);
      this.motherRig.root.rotation.y = Math.PI;
      this.motherRig.updateAnimation(time, dt, false, false, 0.2);
      return;
    }

    if (this.sim.phase === 'caught') {
      // Close-up Jumpscare Camera facing Mother's terrifying face
      const e = this.sim.enemy;
      const fx = -Math.sin(e.yaw);
      const fz = -Math.cos(e.yaw);
      this.camera.position.set(e.x + fx * 0.62, e.y + 1.54, e.z + fz * 0.62);
      const shakeX = (Math.random() - 0.5) * 0.05;
      const shakeY = (Math.random() - 0.5) * 0.05;
      this.camera.lookAt(e.x + shakeX, e.y + 1.56 + shakeY, e.z);
      this.flashlight.intensity = 22.0;
      this.motherRig.updateAnimation(time * 2.2, dt, false, true, 1.0);
      return;
    }

    // First-person Gameplay Camera
    const targetOffsetY = p.hidingSpotId
      ? p.hidingSpotId.includes('bed')
        ? 0.42
        : 1.48
      : p.isCrouching
        ? 0.96
        : 1.58;
    const targetEyeY = p.y + targetOffsetY;
    this.camY += (targetEyeY - this.camY) * Math.min(1, dt * 12);

    const speed = Math.hypot(p.vx, p.vz);
    if (speed > 0.3 && !p.hidingSpotId) {
      this.headBobPhase += speed * dt * 2.4;
    }
    const bobY = speed > 0.3 && !p.hidingSpotId ? Math.sin(this.headBobPhase) * 0.032 : 0;
    const bobX = speed > 0.3 && !p.hidingSpotId ? Math.cos(this.headBobPhase * 0.5) * 0.018 : 0;

    this.camera.position.set(p.x + bobX, this.camY + bobY, p.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = p.yaw;
    this.camera.rotation.x = p.pitch;
    this.camera.rotation.z = 0;

    this.flashlight.intensity = p.flashlightOn ? 16.0 * (0.45 + 0.55 * (p.flashlightBattery / 100)) : 0;

    // Update 3D spatial audio listener
    this.camera.getWorldDirection(_fwdVec);
    this.audio.updateListener(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      _fwdVec.x,
      _fwdVec.y,
      _fwdVec.z,
    );
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const time = now / 1000;

    // Sample continuous input
    const forward =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0) +
      this.touchMove.y;
    const strafe =
      (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0) -
      (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0) +
      this.touchMove.x;

    const input = {
      forward: Math.max(-1, Math.min(1, forward)),
      strafe: Math.max(-1, Math.min(1, strafe)),
      sprint: this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.touchSprint,
      crouch: this.keysHeld.has('ControlLeft') || this.keysHeld.has('ControlRight') || this.keysHeld.has('KeyC') || this.touchCrouch,
      yawDelta: this.pendingYawDelta,
      pitchDelta: this.pendingPitchDelta,
    };
    this.pendingYawDelta = 0;
    this.pendingPitchDelta = 0;

    const prevPhase = this.sim.phase;
    stepSimulation(this.sim, dt, input);
    if (this.sim.phase !== prevPhase) {
      this.syncBodyState();
      this.pushHud(true);
    }

    // Audio events & continuous loops
    this.audio.handleEvents(this.sim.events);
    const snap = buildHUDSnapshot(this.sim);
    this.audio.updateContinuous(
      dt,
      time,
      snap.enemyDanger,
      this.sim.enemy.aiState === 'CHASE',
      this.sim.phase === 'playing',
    );

    this.syncWorldMeshes(time, dt);
    this.updateCamera(time, dt);
    this.renderer.render(this.scene, this.camera);
    this.pushHud(false);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('mousedown', this.onCanvasMouseDown);
    this.exitPointerLockSafe();
    this.audio.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
  }
}

export { _targetCamPos };
