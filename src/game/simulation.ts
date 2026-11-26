import { createHouseBlueprint, type HouseBlueprint } from './houseLayout';
import type {
  AABB,
  Difficulty,
  DoorState,
  EnemyAIState,
  EscapeProgress,
  EscapeRouteId,
  GamePhase,
  HUDSnapshot,
  ItemId,
  NoiseEvent,
  Waypoint,
} from './types';

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  vx: number;
  vz: number;
  stamina: number;
  isCrouching: boolean;
  isSprinting: boolean;
  flashlightOn: boolean;
  flashlightBattery: number;
  heldItem: ItemId | null;
  hidingSpotId: string | null;
  trappedTimer: number;
  stepAccum: number;
  itemsFoundCount: number;
}

export interface EnemyState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  aiState: EnemyAIState;
  stateTimer: number;
  path: string[];
  patrolIndex: number;
  targetPos: { x: number; y: number; z: number } | null;
  lastKnownPlayerPos: { x: number; y: number; z: number } | null;
  sawPlayerHideSpotId: string | null;
  alertness: number; // 0..1
  stepAccum: number;
  isMoving: boolean;
  isRunning: boolean;
  doorOpenCooldown: number;
}

export interface SimulationState {
  phase: GamePhase;
  difficulty: Difficulty;
  day: number;
  maxDays: number;
  elapsedSeconds: number;
  dayIntroTimer: number;
  caughtTimer: number;
  victoryRoute: EscapeRouteId | null;
  statusBanner: string | null;
  statusBannerTimer: number;
  blueprint: HouseBlueprint;
  player: PlayerState;
  enemy: EnemyState;
  escapeProgress: EscapeProgress;
  discoveredClues: string[];
  recentNoise: NoiseEvent | null;
  noiseMeter: number;
  events: SimulationAudioEvent[];
}

export type SimulationAudioEvent =
  | { type: 'player_step'; sprint: boolean; x: number; y: number; z: number }
  | { type: 'enemy_step'; running: boolean; x: number; y: number; z: number }
  | { type: 'door_creak'; open: boolean; x: number; y: number; z: number }
  | { type: 'drawer_slide'; x: number; y: number; z: number }
  | { type: 'item_pickup'; x: number; y: number; z: number }
  | { type: 'item_impact'; decoy: boolean; x: number; y: number; z: number }
  | { type: 'trap_snap'; x: number; y: number; z: number }
  | { type: 'unlock'; x: number; y: number; z: number }
  | { type: 'enemy_alert'; x: number; y: number; z: number }
  | { type: 'jumpscare' }
  | { type: 'victory' }
  | { type: 'flashlight_click' };

export interface PlayerInput {
  forward: number; // -1..1
  strafe: number; // -1..1
  sprint: boolean;
  crouch: boolean;
  yawDelta: number;
  pitchDelta: number;
}

const PLAYER_RADIUS = 0.34;
const PLAYER_STAND_HEIGHT = 1.72;
const PLAYER_CROUCH_HEIGHT = 1.05;

export function getDifficultyConfig(difficulty: Difficulty, day: number) {
  const dayFactor = 1 + (day - 1) * 0.08;
  switch (difficulty) {
    case 'easy':
      return {
        patrolSpeed: 1.85 * dayFactor,
        chaseSpeed: 3.15 * dayFactor,
        hearingMult: 0.8 * dayFactor,
        visionRange: 13.5,
        visionCos: Math.cos((55 * Math.PI) / 180),
        memoryTime: 4.5,
      };
    case 'normal':
      return {
        patrolSpeed: 2.15 * dayFactor,
        chaseSpeed: 3.65 * dayFactor,
        hearingMult: 1.0 * dayFactor,
        visionRange: 16.5,
        visionCos: Math.cos((65 * Math.PI) / 180),
        memoryTime: 6.5,
      };
    case 'hard':
      return {
        patrolSpeed: 2.45 * dayFactor,
        chaseSpeed: 4.1 * dayFactor,
        hearingMult: 1.2 * dayFactor,
        visionRange: 19.5,
        visionCos: Math.cos((75 * Math.PI) / 180),
        memoryTime: 8.5,
      };
    case 'nightmare':
      return {
        patrolSpeed: 2.8 * dayFactor,
        chaseSpeed: 4.5 * dayFactor,
        hearingMult: 1.45 * dayFactor,
        visionRange: 23.0,
        visionCos: Math.cos((85 * Math.PI) / 180),
        memoryTime: 11.0,
      };
  }
}

export function createInitialSimulation(difficulty: Difficulty = 'normal'): SimulationState {
  const blueprint = createHouseBlueprint();
  return {
    phase: 'title',
    difficulty,
    day: 1,
    maxDays: 5,
    elapsedSeconds: 0,
    dayIntroTimer: 0,
    caughtTimer: 0,
    victoryRoute: null,
    statusBanner: null,
    statusBannerTimer: 0,
    blueprint,
    player: {
      x: -6.4,
      y: 3.6,
      z: 2.5,
      yaw: -Math.PI / 2, // Facing East directly toward bedroom door & nightstand
      pitch: 0,
      vx: 0,
      vz: 0,
      stamina: 100,
      isCrouching: false,
      isSprinting: false,
      flashlightOn: true,
      flashlightBattery: 100,
      heldItem: null,
      hidingSpotId: null,
      trappedTimer: 0,
      stepAccum: 0,
      itemsFoundCount: 0,
    },
    enemy: {
      x: 0,
      y: 0,
      z: 2.0,
      yaw: Math.PI,
      aiState: 'PATROL',
      stateTimer: 2.0,
      path: [],
      patrolIndex: 0,
      targetPos: null,
      lastKnownPlayerPos: null,
      sawPlayerHideSpotId: null,
      alertness: 0,
      stepAccum: 0,
      isMoving: false,
      isRunning: false,
      doorOpenCooldown: 0,
    },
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
    discoveredClues: [],
    recentNoise: null,
    noiseMeter: 0,
    events: [],
  };
}

export function startNewRun(sim: SimulationState, difficulty: Difficulty, skipIntro = false) {
  const fresh = createInitialSimulation(difficulty);
  Object.assign(sim, fresh);
  sim.phase = skipIntro ? 'playing' : 'day_intro';
  sim.dayIntroTimer = skipIntro ? 0 : 1.25;
  sim.statusBanner = 'Wake up. Find a way out before Day 5 ends.';
  sim.statusBannerTimer = 4.5;
}

export function resetForNextDay(sim: SimulationState) {
  sim.day += 1;
  if (sim.day > sim.maxDays) {
    sim.phase = 'gameover';
    return;
  }
  sim.phase = 'day_intro';
  sim.dayIntroTimer = 2.0;
  sim.player.x = -7.0;
  sim.player.y = 3.6;
  sim.player.z = 4.5;
  sim.player.yaw = -Math.PI / 2;
  sim.player.pitch = 0;
  sim.player.stamina = 100;
  sim.player.hidingSpotId = null;
  sim.player.trappedTimer = 0;
  sim.player.isCrouching = false;

  // Reset Mother to Ground Floor Foyer
  sim.enemy.x = 0;
  sim.enemy.y = 0;
  sim.enemy.z = 2.0;
  sim.enemy.aiState = 'PATROL';
  sim.enemy.path = [];
  sim.enemy.lastKnownPlayerPos = null;
  sim.enemy.sawPlayerHideSpotId = null;
  sim.enemy.alertness = 0.25 * (sim.day - 1);
  sim.statusBanner = `Day ${sim.day} — She hears better now.`;
  sim.statusBannerTimer = 4.0;
}

export function resolveSupportY(
  x: number,
  z: number,
  currentY: number,
  blueprint: HouseBlueprint,
): number {
  // Check stair ramps first if player is horizontally inside and vertically close
  for (const r of blueprint.stairRamps) {
    if (x >= r.minX - 0.15 && x <= r.maxX + 0.15 && z >= r.minZ - 0.15 && z <= r.maxZ + 0.15) {
      const tRaw = (z - r.startZ) / (r.endZ - r.startZ);
      const t = Math.max(0, Math.min(1, tRaw));
      const rampY = r.startY + t * (r.endY - r.startY);
      if (Math.abs(rampY - currentY) < 1.85) {
        return rampY;
      }
    }
  }

  // Otherwise choose the highest floor slab at or below currentY + 1.05
  let bestY: number | null = null;
  for (const s of blueprint.floorSlabs) {
    if (x >= s.minX - 0.2 && x <= s.maxX + 0.2 && z >= s.minZ - 0.2 && z <= s.maxZ + 0.2) {
      if (s.y <= currentY + 1.05) {
        if (bestY === null || s.y > bestY) {
          bestY = s.y;
        }
      }
    }
  }
  return bestY !== null ? bestY : currentY;
}

function getDoorOpenMap(doors: DoorState[]): Map<string, boolean> {
  const map = new Map<string, boolean>();
  for (const d of doors) {
    map.set(d.id, d.isOpen);
  }
  return map;
}

export function resolveCircleCollisions(
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  wallBoxes: AABB[],
  doorOpenMap: Map<string, boolean>,
): { x: number; z: number } {
  let nx = x;
  let nz = z;
  const minY = y + 0.18;
  const maxY = y + height - 0.1;

  for (let pass = 0; pass < 2; pass++) {
    for (const b of wallBoxes) {
      if (b.doorId && doorOpenMap.get(b.doorId)) continue;
      if (maxY <= b.minY || minY >= b.maxY) continue;

      const closestX = Math.max(b.minX, Math.min(nx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(nz, b.maxZ));
      const dx = nx - closestX;
      const dz = nz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          nx += (dx / dist) * push;
          nz += (dz / dist) * push;
        } else {
          // Center inside AABB — push along shallowest axis
          const leftPen = Math.abs(nx - b.minX);
          const rightPen = Math.abs(b.maxX - nx);
          const topPen = Math.abs(nz - b.minZ);
          const botPen = Math.abs(b.maxZ - nz);
          const minPen = Math.min(leftPen, rightPen, topPen, botPen);
          if (minPen === leftPen) nx = b.minX - radius;
          else if (minPen === rightPen) nx = b.maxX + radius;
          else if (minPen === topPen) nz = b.minZ - radius;
          else nz = b.maxZ + radius;
        }
      }
    }
  }
  return { x: nx, z: nz };
}

export function segmentIntersectsAABB(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  box: AABB,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  const slabs: [number, number, number, number][] = [
    [ax, dx, box.minX, box.maxX],
    [ay, dy, box.minY, box.maxY],
    [az, dz, box.minZ, box.maxZ],
  ];

  for (const [origin, dir, minB, maxB] of slabs) {
    if (Math.abs(dir) < 1e-8) {
      if (origin < minB || origin > maxB) return false;
    } else {
      let t1 = (minB - origin) / dir;
      let t2 = (maxB - origin) / dir;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

export function hasLineOfSight(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  blueprint: HouseBlueprint,
): boolean {
  const doorOpenMap = getDoorOpenMap(blueprint.doors);
  for (const b of blueprint.wallBoxes) {
    if (!b.blocksVision) continue;
    if (b.doorId && doorOpenMap.get(b.doorId)) continue;
    if (segmentIntersectsAABB(ax, ay, az, bx, by, bz, b)) {
      return false;
    }
  }
  return true;
}

export function findNearestWaypoint(
  x: number,
  y: number,
  z: number,
  waypoints: Waypoint[],
): Waypoint {
  let best = waypoints[0];
  let bestScore = Infinity;
  for (const wp of waypoints) {
    const dy = Math.abs(wp.y - y);
    const dx = wp.x - x;
    const dz = wp.z - z;
    // Strongly prefer same-floor waypoints
    const score = dx * dx + dz * dz + dy * dy * 12;
    if (score < bestScore) {
      bestScore = score;
      best = wp;
    }
  }
  return best;
}

export function findWaypointPath(
  startId: string,
  goalId: string,
  waypoints: Waypoint[],
): string[] {
  if (startId === goalId) return [goalId];
  const wpMap = new Map<string, Waypoint>();
  for (const w of waypoints) wpMap.set(w.id, w);

  const queue: string[] = [startId];
  const cameFrom = new Map<string, string | null>();
  cameFrom.set(startId, null);

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === goalId) {
      const path: string[] = [];
      let trace: string | null = goalId;
      while (trace !== null) {
        path.push(trace);
        trace = cameFrom.get(trace) ?? null;
      }
      path.reverse();
      return path;
    }
    const node = wpMap.get(curr);
    if (!node) continue;
    for (const next of node.neighbors) {
      if (!cameFrom.has(next)) {
        cameFrom.set(next, curr);
        queue.push(next);
      }
    }
  }
  return [goalId];
}

export function emitNoise(
  sim: SimulationState,
  x: number,
  y: number,
  z: number,
  radius: number,
  intensity: number,
  source: NoiseEvent['source'],
) {
  sim.recentNoise = {
    x,
    y,
    z,
    radius,
    intensity,
    source,
    timestamp: sim.elapsedSeconds,
  };
  sim.noiseMeter = Math.min(1, Math.max(sim.noiseMeter, intensity));

  // Check if Mother hears it
  const cfg = getDifficultyConfig(sim.difficulty, sim.day);
  const dx = sim.enemy.x - x;
  const dy = sim.enemy.y - y;
  const dz = sim.enemy.z - z;
  const dist = Math.sqrt(dx * dx + dy * dy * 1.4 + dz * dz);
  const effectiveRadius = radius * cfg.hearingMult;

  if (dist <= effectiveRadius && sim.enemy.aiState !== 'CHASE' && sim.enemy.aiState !== 'STUNNED') {
    const startWp = findNearestWaypoint(sim.enemy.x, sim.enemy.y, sim.enemy.z, sim.blueprint.waypoints);
    const targetWp = findNearestWaypoint(x, y, z, sim.blueprint.waypoints);
    sim.enemy.aiState = 'INVESTIGATE';
    sim.enemy.stateTimer = 8.0;
    sim.enemy.targetPos = { x, y, z };
    sim.enemy.path = findWaypointPath(startWp.id, targetWp.id, sim.blueprint.waypoints);
    sim.enemy.alertness = Math.min(1, sim.enemy.alertness + 0.35);
    sim.events.push({ type: 'enemy_alert', x: sim.enemy.x, y: sim.enemy.y + 1.5, z: sim.enemy.z });
  }
}

export function setBanner(sim: SimulationState, text: string, duration = 3.2) {
  sim.statusBanner = text;
  sim.statusBannerTimer = duration;
}

export function toggleFlashlight(sim: SimulationState) {
  if (sim.phase !== 'playing') return;
  sim.player.flashlightOn = !sim.player.flashlightOn;
  sim.events.push({ type: 'flashlight_click' });
}

export function dropOrThrowHeldItem(sim: SimulationState, throwStrength = 6.5) {
  if (sim.phase !== 'playing' || !sim.player.heldItem) return;
  const itemId = sim.player.heldItem;
  sim.player.heldItem = null;
  const dirX = -Math.sin(sim.player.yaw);
  const dirZ = -Math.cos(sim.player.yaw);
  const eyeY = sim.player.y + (sim.player.isCrouching ? 0.9 : 1.45);
  sim.blueprint.worldItems.push({
    uid: `dropped_${itemId}_${Math.floor(sim.elapsedSeconds * 1000)}`,
    itemId,
    x: sim.player.x + dirX * 0.45,
    y: eyeY - 0.1,
    z: sim.player.z + dirZ * 0.45,
    vx: dirX * throwStrength,
    vy: 1.8,
    vz: dirZ * throwStrength,
    floorY: sim.player.y,
    isThrown: true,
    collected: false,
  });
}

export interface InteractionCandidate {
  kind: 'door' | 'container' | 'item' | 'hiding' | 'trap' | 'well' | 'car' | 'breaker' | 'vent' | 'exit_escape';
  id: string;
  label: string;
  subLabel?: string;
  distance: number;
}

export function findNearestInteractable(sim: SimulationState): InteractionCandidate | null {
  const p = sim.player;
  if (p.hidingSpotId) {
    return {
      kind: 'hiding',
      id: p.hidingSpotId,
      label: 'Exit Hiding Spot',
      subLabel: 'Press [E] to step out',
      distance: 0,
    };
  }

  const eyeX = p.x;
  const eyeY = p.y + (p.isCrouching ? 0.95 : 1.55);
  const eyeZ = p.z;
  const lookX = -Math.sin(p.yaw) * Math.cos(p.pitch);
  const lookY = Math.sin(p.pitch);
  const lookZ = -Math.cos(p.yaw) * Math.cos(p.pitch);

  let best: InteractionCandidate | null = null;
  let bestScore = Infinity;

  const consider = (
    tx: number,
    ty: number,
    tz: number,
    maxDist: number,
    candidate: Omit<InteractionCandidate, 'distance'>,
  ) => {
    const dx = tx - eyeX;
    const dy = ty - eyeY;
    const dz = tz - eyeZ;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist > maxDist) return;
    const dot = dist > 0.01 ? (dx * lookX + dy * lookY + dz * lookZ) / dist : 1;
    if (dot < 0.25 && dist > 1.0) return;
    const score = dist - dot * 0.85;
    if (score < bestScore) {
      bestScore = score;
      best = { ...candidate, distance: dist };
    }
  };

  // World items
  for (const item of sim.blueprint.worldItems) {
    if (item.collected) continue;
    consider(item.x, item.y + 0.15, item.z, 2.35, {
      kind: 'item',
      id: item.uid,
      label: `Pick up ${item.itemId.replace(/_/g, ' ').toUpperCase()}`,
      subLabel: p.heldItem ? 'Will swap with held item' : 'Press [E]',
    });
  }

  // Doors
  for (const d of sim.blueprint.doors) {
    let sub = d.isOpen ? 'Close' : 'Open';
    if (d.id === 'door_front_main') {
      const m = sim.escapeProgress.mainDoor;
      const done = [m.padlockRemoved, m.chainCut, m.fuseInserted, m.masterUnlocked].filter(Boolean).length;
      if (!m.padlockRemoved) sub = 'Padlocked (Needs Padlock Key)';
      else if (!m.chainCut) sub = 'Chained Shut (Needs Bolt Cutters)';
      else if (!m.fuseInserted) sub = 'Security Locked (Insert Fuse in Foyer Breaker)';
      else if (!m.masterUnlocked) sub = 'Deadbolted (Needs Master Front Key)';
      else sub = 'ESCAPE THROUGH FRONT DOOR!';
      consider(d.x, d.y + 1.2, d.z, 2.4, {
        kind: m.padlockRemoved && m.chainCut && m.fuseInserted && m.masterUnlocked ? 'exit_escape' : 'door',
        id: d.id,
        label: `Main Front Door (${done}/4)`,
        subLabel: sub,
      });
      continue;
    }
    if (d.id === 'door_bsm_tunnel_gate') {
      sub = d.lockedWith ? 'Locked Gate (Needs Tunnel Gate Key)' : 'ESCAPE VIA SECRET TUNNEL!';
      consider(d.x, d.y + 1.2, d.z, 2.4, {
        kind: d.lockedWith ? 'door' : 'exit_escape',
        id: d.id,
        label: d.label,
        subLabel: sub,
      });
      continue;
    }
    if (d.id === 'door_garage_shutter') {
      sub = d.lockedWith ? 'Needs Shutter Crank' : 'Open Garage Shutter';
    } else if (d.isBoardedSecret && d.lockedWith) {
      sub = 'Nailed Boards (Needs Crowbar)';
    } else if (d.isSecretBookcase) {
      sub = d.isOpen ? 'Close Secret Bookcase' : 'Pull Odd Red Book';
    }
    consider(d.x, d.y + 1.2, d.z, 2.3, {
      kind: 'door',
      id: d.id,
      label: d.label,
      subLabel: sub,
    });
  }

  // Containers (drawers/cupboards/chest)
  for (const c of sim.blueprint.containers) {
    const label = c.isOpen && c.itemInside
      ? `Take ${c.itemInside.replace(/_/g, ' ').toUpperCase()}`
      : `${c.isOpen ? 'Close' : 'Search'} ${c.label}`;
    consider(c.x, c.y + 0.8, c.z, 2.2, {
      kind: 'container',
      id: c.id,
      label,
      subLabel: 'Press [E]',
    });
  }

  // Hiding spots
  for (const h of sim.blueprint.hidingSpots) {
    consider(h.x, h.y + 0.9, h.z, 2.35, {
      kind: 'hiding',
      id: h.id,
      label: `Hide in ${h.label}`,
      subLabel: 'Press [E] to conceal yourself',
    });
  }

  // Bear traps
  for (const t of sim.blueprint.bearTraps) {
    if (!t.armed) continue;
    consider(t.x, t.y + 0.1, t.z, 2.0, {
      kind: 'trap',
      id: t.id,
      label: p.heldItem === 'bolt_cutters' ? 'Disarm Bear Trap' : 'Bear Trap (Needs Bolt Cutters)',
      subLabel: 'Do not step on it!',
    });
  }

  // Foyer Breaker Box (X: 1.8, Y: 1.4, Z: 6.8)
  consider(1.8, 1.4, 6.8, 2.1, {
    kind: 'breaker',
    id: 'foyer_breaker',
    label: sim.escapeProgress.mainDoor.fuseInserted ? 'Foyer Breaker (Powered)' : 'Foyer Breaker Box',
    subLabel: sim.escapeProgress.mainDoor.fuseInserted ? 'Front shutter released' : 'Requires Security Fuse',
  });

  // Backyard Stone Well (X: 5.0, Y: 1.0, Z: -16.0)
  consider(5.0, 1.0, -16.0, 2.4, {
    kind: 'well',
    id: 'backyard_well',
    label: sim.escapeProgress.wellRaised ? 'Well Bucket (Empty)' : 'Stone Well',
    subLabel: sim.escapeProgress.wellRaised ? 'Master Key retrieved' : 'Requires Well Crank',
  });

  // Garage Sedan (X: 14.2, Y: 0.9, Z: 0)
  const g = sim.escapeProgress.garage;
  const carParts = [g.sparkPlugInstalled, g.gasFilled, g.carKeyUsed, g.shutterOpened].filter(Boolean).length;
  consider(14.2, 0.9, 0, 2.9, {
    kind: carParts === 4 ? 'exit_escape' : 'car',
    id: 'garage_sedan',
    label: `Escape Sedan (${carParts}/4)`,
    subLabel:
      carParts === 4
        ? 'DRIVE OUT OF THE GARAGE!'
        : !g.sparkPlugInstalled
          ? 'Missing Spark Plug'
          : !g.gasFilled
            ? 'Out of Gas (Needs Gas Can)'
            : !g.carKeyUsed
              ? 'Needs Car Key'
              : 'Open Garage Shutter first (Needs Shutter Crank)',
  });

  // 2nd Floor Bathroom Vent (X: 8.8, Y: 8.6, Z: 5.8)
  consider(8.8, 8.6, 5.8, 2.3, {
    kind: 'vent',
    id: 'f2_vent',
    label: sim.escapeProgress.ventOpened ? 'Open Ventilation Shaft' : 'Sealed Vent Grate',
    subLabel: sim.escapeProgress.ventOpened ? 'Empty' : 'Needs Screwdriver',
  });

  return best;
}

export function triggerInteraction(sim: SimulationState) {
  if (sim.phase !== 'playing') return;
  const target = findNearestInteractable(sim);
  if (!target) return;

  const p = sim.player;

  if (target.kind === 'hiding') {
    if (p.hidingSpotId) {
      const spot = sim.blueprint.hidingSpots.find((h) => h.id === p.hidingSpotId);
      p.hidingSpotId = null;
      if (spot) {
        p.x = spot.exitX;
        p.y = spot.exitY;
        p.z = spot.exitZ;
      }
      setBanner(sim, 'Stepped out of hiding.', 1.5);
      return;
    }
    const spot = sim.blueprint.hidingSpots.find((h) => h.id === target.id);
    if (!spot) return;
    p.hidingSpotId = spot.id;
    p.x = spot.x;
    p.y = spot.y;
    p.z = spot.z;
    p.yaw = spot.lookYaw;
    p.isCrouching = true;
    // Check if Mother currently has LOS on player
    if (sim.enemy.aiState === 'CHASE') {
      sim.enemy.sawPlayerHideSpotId = spot.id;
      setBanner(sim, 'She saw you hide!', 2.5);
    } else {
      sim.enemy.sawPlayerHideSpotId = null;
      setBanner(sim, `Hiding inside ${spot.label}. Stay quiet.`, 2.2);
    }
    return;
  }

  if (target.kind === 'item') {
    const worldItem = sim.blueprint.worldItems.find((w) => w.uid === target.id && !w.collected);
    if (!worldItem) return;
    if (p.heldItem) {
      // Swap with held item
      const prev = p.heldItem;
      p.heldItem = worldItem.itemId;
      worldItem.itemId = prev;
      worldItem.x = p.x;
      worldItem.y = p.y + 0.15;
      worldItem.z = p.z;
    } else {
      p.heldItem = worldItem.itemId;
      worldItem.collected = true;
    }
    p.itemsFoundCount += 1;
    sim.events.push({ type: 'item_pickup', x: worldItem.x, y: worldItem.y, z: worldItem.z });
    setBanner(sim, `Picked up ${p.heldItem.replace(/_/g, ' ')}.`, 2.2);
    return;
  }

  if (target.kind === 'container') {
    const cont = sim.blueprint.containers.find((c) => c.id === target.id);
    if (!cont) return;
    if (!cont.isOpen) {
      cont.isOpen = true;
      sim.events.push({ type: 'drawer_slide', x: cont.x, y: cont.y + 0.7, z: cont.z });
      emitNoise(sim, cont.x, cont.y, cont.z, 5.5, 0.25, 'door');
      if (cont.itemInside) {
        setBanner(sim, `Found ${cont.itemInside.replace(/_/g, ' ')} inside!`, 2.6);
      }
      return;
    }
    if (cont.itemInside) {
      if (p.heldItem) {
        const swap = p.heldItem;
        p.heldItem = cont.itemInside;
        cont.itemInside = swap;
      } else {
        p.heldItem = cont.itemInside;
        cont.itemInside = null;
      }
      p.itemsFoundCount += 1;
      sim.events.push({ type: 'item_pickup', x: cont.x, y: cont.y + 0.7, z: cont.z });
      setBanner(sim, `Took ${p.heldItem.replace(/_/g, ' ')}.`, 2.2);
    } else {
      cont.isOpen = false;
      sim.events.push({ type: 'drawer_slide', x: cont.x, y: cont.y + 0.7, z: cont.z });
    }
    return;
  }

  if (target.kind === 'trap') {
    const trap = sim.blueprint.bearTraps.find((t) => t.id === target.id);
    if (!trap || !trap.armed) return;
    if (p.heldItem === 'bolt_cutters') {
      trap.armed = false;
      sim.events.push({ type: 'unlock', x: trap.x, y: trap.y, z: trap.z });
      setBanner(sim, 'Bear trap disarmed.', 2.2);
    } else {
      setBanner(sim, 'Need Bolt Cutters to safely disarm this trap.', 2.4);
    }
    return;
  }

  if (target.kind === 'breaker') {
    if (sim.escapeProgress.mainDoor.fuseInserted) {
      setBanner(sim, 'Breaker already powered.', 2.0);
      return;
    }
    if (p.heldItem === 'fuse') {
      p.heldItem = null;
      sim.escapeProgress.mainDoor.fuseInserted = true;
      sim.events.push({ type: 'unlock', x: 1.8, y: 1.4, z: 6.8 });
      setBanner(sim, 'Security Fuse installed! Front shutter unlocked.', 3.0);
    } else {
      setBanner(sim, 'Requires the Security Fuse (check kitchen drawers).', 2.5);
    }
    return;
  }

  if (target.kind === 'well') {
    if (sim.escapeProgress.wellRaised) return;
    if (p.heldItem === 'well_crank') {
      p.heldItem = 'master_key';
      sim.escapeProgress.wellRaised = true;
      p.itemsFoundCount += 1;
      sim.events.push({ type: 'unlock', x: 5.0, y: 1.0, z: -16.0 });
      emitNoise(sim, 5.0, 0, -16.0, 9.0, 0.45, 'door');
      setBanner(sim, 'Raised the bucket and retrieved the Master Front Key!', 3.2);
    } else {
      setBanner(sim, 'The bucket is deep down. You need a Well Crank.', 2.5);
    }
    return;
  }

  if (target.kind === 'vent') {
    if (sim.escapeProgress.ventOpened) return;
    if (p.heldItem === 'screwdriver') {
      p.heldItem = 'basement_key';
      sim.escapeProgress.ventOpened = true;
      p.itemsFoundCount += 1;
      sim.events.push({ type: 'unlock', x: 8.8, y: 8.6, z: 5.8 });
      setBanner(sim, 'Unscrewed the vent and found the Tunnel Gate Key!', 3.2);
    } else {
      setBanner(sim, 'Sealed with rusted screws. Need a Screwdriver.', 2.5);
    }
    return;
  }

  if (target.kind === 'car') {
    const g = sim.escapeProgress.garage;
    if (p.heldItem === 'spark_plug' && !g.sparkPlugInstalled) {
      p.heldItem = null;
      g.sparkPlugInstalled = true;
      sim.events.push({ type: 'unlock', x: 14.2, y: 0.9, z: 0 });
      setBanner(sim, 'Spark Plug installed in the engine.', 2.6);
    } else if (p.heldItem === 'gas_can' && !g.gasFilled) {
      p.heldItem = null;
      g.gasFilled = true;
      sim.events.push({ type: 'unlock', x: 14.2, y: 0.9, z: 0 });
      setBanner(sim, 'Fuel tank filled with gasoline.', 2.6);
    } else if (p.heldItem === 'car_key' && !g.carKeyUsed) {
      p.heldItem = null;
      g.carKeyUsed = true;
      sim.events.push({ type: 'unlock', x: 14.2, y: 0.9, z: 0 });
      emitNoise(sim, 14.2, 0, 0, 14.0, 0.7, 'object');
      setBanner(sim, 'Engine roars to life! Open the garage shutter to escape!', 3.2);
    } else {
      setBanner(sim, 'Car needs: Spark Plug, Gas Can, Car Key, and open Garage Shutter.', 3.0);
    }
    return;
  }

  if (target.kind === 'exit_escape') {
    if (target.id === 'door_front_main') {
      sim.victoryRoute = 'main_door';
    } else if (target.id === 'garage_sedan') {
      sim.victoryRoute = 'garage';
    } else {
      sim.victoryRoute = 'secret_tunnel';
    }
    sim.phase = 'victory';
    sim.events.push({ type: 'victory' });
    return;
  }

  if (target.kind === 'door') {
    const door = sim.blueprint.doors.find((d) => d.id === target.id);
    if (!door) return;

    if (door.id === 'door_front_main') {
      const m = sim.escapeProgress.mainDoor;
      if (!m.padlockRemoved && p.heldItem === 'padlock_key') {
        p.heldItem = null;
        m.padlockRemoved = true;
        sim.events.push({ type: 'unlock', x: door.x, y: door.y + 1.2, z: door.z });
        setBanner(sim, 'Padlock unlocked!', 2.2);
        return;
      }
      if (!m.chainCut && p.heldItem === 'bolt_cutters') {
        m.chainCut = true;
        sim.events.push({ type: 'unlock', x: door.x, y: door.y + 1.2, z: door.z });
        emitNoise(sim, door.x, door.y, door.z, 10, 0.5, 'door');
        setBanner(sim, 'Heavy steel chain cut!', 2.2);
        return;
      }
      if (!m.masterUnlocked && p.heldItem === 'master_key') {
        p.heldItem = null;
        m.masterUnlocked = true;
        door.lockedWith = undefined;
        sim.events.push({ type: 'unlock', x: door.x, y: door.y + 1.2, z: door.z });
        setBanner(sim, 'Master deadbolt unlocked!', 2.5);
        if (m.padlockRemoved && m.chainCut && m.fuseInserted) {
          door.isOpen = true;
          sim.victoryRoute = 'main_door';
          sim.phase = 'victory';
          sim.events.push({ type: 'victory' });
        }
        return;
      }
      setBanner(sim, target.subLabel || 'The front door is heavily locked.', 2.6);
      return;
    }

    if (door.lockedWith) {
      if (p.heldItem === door.lockedWith) {
        const used = door.lockedWith;
        door.lockedWith = undefined;
        if (used !== 'crowbar') {
          p.heldItem = null;
        }
        door.isOpen = true;
        if (door.id === 'door_garage_shutter') {
          sim.escapeProgress.garage.shutterOpened = true;
        }
        if (door.id === 'door_bsm_secret_boards') {
          sim.escapeProgress.secretTunnel.boardsRemoved = true;
        }
        if (door.id === 'door_bsm_tunnel_gate') {
          sim.escapeProgress.secretTunnel.gateUnlocked = true;
          sim.victoryRoute = 'secret_tunnel';
          sim.phase = 'victory';
          sim.events.push({ type: 'victory' });
          return;
        }
        sim.events.push({ type: 'unlock', x: door.x, y: door.y + 1.2, z: door.z });
        emitNoise(sim, door.x, door.y, door.z, 11.0, 0.55, 'door');
        setBanner(sim, `${door.label} opened!`, 2.4);
      } else {
        setBanner(sim, target.subLabel || 'Locked.', 2.2);
      }
      return;
    }

    door.isOpen = !door.isOpen;
    sim.events.push({ type: 'door_creak', open: door.isOpen, x: door.x, y: door.y + 1.2, z: door.z });
    emitNoise(sim, door.x, door.y, door.z, 7.5, 0.3, 'door');
  }
}

export function stepSimulation(sim: SimulationState, dtRaw: number, input: PlayerInput) {
  const dt = Math.min(Math.max(dtRaw, 0), 0.05);
  sim.events = [];

  if (sim.statusBannerTimer > 0) {
    sim.statusBannerTimer = Math.max(0, sim.statusBannerTimer - dt);
    if (sim.statusBannerTimer === 0) sim.statusBanner = null;
  }

  if (sim.phase === 'day_intro') {
    sim.dayIntroTimer -= Math.min(Math.max(dtRaw, 0), 0.2);
    if (sim.dayIntroTimer <= 0) {
      sim.phase = 'playing';
    }
    return;
  }

  if (sim.phase === 'caught') {
    sim.caughtTimer -= dt;
    if (sim.caughtTimer <= 0) {
      resetForNextDay(sim);
    }
    return;
  }

  if (sim.phase !== 'playing') return;

  sim.elapsedSeconds += dt;
  sim.noiseMeter = Math.max(0, sim.noiseMeter - dt * 0.55);

  const p = sim.player;
  const doorOpenMap = getDoorOpenMap(sim.blueprint.doors);

  // Smooth door & container animations
  for (const d of sim.blueprint.doors) {
    const target = d.isOpen ? 1 : 0;
    d.openProgress += (target - d.openProgress) * Math.min(1, dt * 7);
  }
  for (const c of sim.blueprint.containers) {
    const target = c.isOpen ? 1 : 0;
    c.openProgress += (target - c.openProgress) * Math.min(1, dt * 8);
  }

  // Camera look
  p.yaw += input.yawDelta;
  p.pitch = Math.max(-1.35, Math.min(1.35, p.pitch + input.pitchDelta));

  // Flashlight battery gentle drain
  if (p.flashlightOn) {
    p.flashlightBattery = Math.max(15, p.flashlightBattery - dt * 0.12);
  } else {
    p.flashlightBattery = Math.min(100, p.flashlightBattery + dt * 0.3);
  }

  // Player movement
  if (p.trappedTimer > 0) {
    p.trappedTimer = Math.max(0, p.trappedTimer - dt);
    p.vx = 0;
    p.vz = 0;
  } else if (!p.hidingSpotId) {
    p.isCrouching = input.crouch;
    const wantsSprint = input.sprint && !p.isCrouching && p.stamina > 5 && (Math.abs(input.forward) > 0.1 || Math.abs(input.strafe) > 0.1);
    p.isSprinting = wantsSprint;

    if (p.isSprinting) {
      p.stamina = Math.max(0, p.stamina - dt * 22);
    } else {
      p.stamina = Math.min(100, p.stamina + dt * 15);
    }

    const moveSpeed = p.isCrouching ? 2.15 : p.isSprinting ? 5.1 : 3.45;
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    let dirX = fwdX * input.forward + rightX * input.strafe;
    let dirZ = fwdZ * input.forward + rightZ * input.strafe;
    const mag = Math.hypot(dirX, dirZ);
    if (mag > 1) {
      dirX /= mag;
      dirZ /= mag;
    }

    const targetVx = dirX * moveSpeed;
    const targetVz = dirZ * moveSpeed;
    const accel = Math.min(1, dt * 14);
    p.vx += (targetVx - p.vx) * accel;
    p.vz += (targetVz - p.vz) * accel;

    const nextX = p.x + p.vx * dt;
    const nextZ = p.z + p.vz * dt;
    const height = p.isCrouching ? PLAYER_CROUCH_HEIGHT : PLAYER_STAND_HEIGHT;
    const resolved = resolveCircleCollisions(
      nextX,
      p.y,
      nextZ,
      PLAYER_RADIUS,
      height,
      sim.blueprint.wallBoxes,
      doorOpenMap,
    );
    p.x = resolved.x;
    p.z = resolved.z;

    const supportY = resolveSupportY(p.x, p.z, p.y, sim.blueprint);
    p.y += (supportY - p.y) * Math.min(1, dt * 16);
    if (Math.abs(supportY - p.y) < 0.02) p.y = supportY;

    const speed = Math.hypot(p.vx, p.vz);
    if (speed > 0.35) {
      p.stepAccum += speed * dt;
      const stepStride = p.isSprinting ? 1.35 : p.isCrouching ? 1.5 : 1.3;
      if (p.stepAccum >= stepStride) {
        p.stepAccum = 0;
        sim.events.push({ type: 'player_step', sprint: p.isSprinting, x: p.x, y: p.y, z: p.z });
        if (p.isSprinting) {
          emitNoise(sim, p.x, p.y, p.z, 13.0, 0.75, 'sprint');
        } else if (!p.isCrouching) {
          emitNoise(sim, p.x, p.y, p.z, 5.5, 0.25, 'footstep');
        }
      }
    }

    // Bear trap collision
    for (const trap of sim.blueprint.bearTraps) {
      if (!trap.armed) continue;
      if (Math.abs(trap.y - p.y) < 0.8 && Math.hypot(trap.x - p.x, trap.z - p.z) < 0.55) {
        trap.armed = false;
        trap.triggered = true;
        p.trappedTimer = 3.0;
        sim.events.push({ type: 'trap_snap', x: trap.x, y: trap.y, z: trap.z });
        emitNoise(sim, trap.x, trap.y, trap.z, 22.0, 1.0, 'trap');
        setBanner(sim, 'TRAPPED! Struggling to break free...', 3.0);
      }
    }
  }

  // Update thrown world items (gravity + ground impact noise)
  for (const item of sim.blueprint.worldItems) {
    if (item.collected || !item.isThrown) continue;
    item.vy -= 14.0 * dt;
    const nx = item.x + item.vx * dt;
    const nz = item.z + item.vz * dt;
    const col = resolveCircleCollisions(nx, item.y, nz, 0.14, 0.2, sim.blueprint.wallBoxes, doorOpenMap);
    if (Math.abs(col.x - nx) > 0.01) item.vx *= -0.35;
    if (Math.abs(col.z - nz) > 0.01) item.vz *= -0.35;
    item.x = col.x;
    item.z = col.z;
    item.y += item.vy * dt;

    const floorY = resolveSupportY(item.x, item.z, item.y + 0.3, sim.blueprint);
    if (item.y <= floorY + 0.06) {
      item.y = floorY + 0.06;
      item.vx = 0;
      item.vy = 0;
      item.vz = 0;
      item.isThrown = false;
      const isDecoy = item.itemId === 'vase' || item.itemId === 'bottle';
      sim.events.push({ type: 'item_impact', decoy: isDecoy, x: item.x, y: item.y, z: item.z });
      emitNoise(sim, item.x, item.y, item.z, isDecoy ? 21.0 : 12.0, isDecoy ? 1.0 : 0.65, 'object');
    }
  }

  // Update Matriarch AI
  stepEnemyAI(sim, dt, doorOpenMap);
}

function stepEnemyAI(sim: SimulationState, dt: number, doorOpenMap: Map<string, boolean>) {
  const e = sim.enemy;
  const p = sim.player;
  const cfg = getDifficultyConfig(sim.difficulty, sim.day);

  e.doorOpenCooldown = Math.max(0, e.doorOpenCooldown - dt);

  // Check Line of Sight to player
  const enemyEyeY = e.y + 1.55;
  const playerEyeY = p.y + (p.isCrouching ? 0.9 : 1.55);
  const dx = p.x - e.x;
  const dy = playerEyeY - enemyEyeY;
  const dz = p.z - e.z;
  const distToPlayer = Math.sqrt(dx * dx + dy * dy + dz * dz);

  const forwardX = -Math.sin(e.yaw);
  const forwardZ = -Math.cos(e.yaw);
  const horizDist = Math.hypot(dx, dz) || 0.001;
  const dot = (dx / horizDist) * forwardX + (dz / horizDist) * forwardZ;
  const effectiveVisionRange = p.flashlightOn ? cfg.visionRange * 1.25 : cfg.visionRange;

  const playerVisible =
    !p.hidingSpotId &&
    distToPlayer <= effectiveVisionRange &&
    (dot >= cfg.visionCos || distToPlayer < 2.6) &&
    hasLineOfSight(e.x, enemyEyeY, e.z, p.x, playerEyeY, p.z, sim.blueprint);

  if (playerVisible) {
    if (e.aiState !== 'CHASE') {
      sim.events.push({ type: 'enemy_alert', x: e.x, y: enemyEyeY, z: e.z });
    }
    e.aiState = 'CHASE';
    e.stateTimer = cfg.memoryTime;
    e.lastKnownPlayerPos = { x: p.x, y: p.y, z: p.z };
    e.alertness = 1;
  } else if (e.aiState === 'CHASE') {
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) {
      e.aiState = e.sawPlayerHideSpotId ? 'CHECK_HIDING' : 'SEARCH_ROOM';
      e.stateTimer = 4.5;
    }
  } else if (e.aiState === 'INVESTIGATE' || e.aiState === 'SEARCH_ROOM' || e.aiState === 'CHECK_HIDING') {
    e.stateTimer -= dt;
    if (e.stateTimer <= 0) {
      e.aiState = 'PATROL';
      e.sawPlayerHideSpotId = null;
      e.path = [];
      e.stateTimer = 3.0;
    }
  }

  e.alertness = Math.max(0, e.alertness - dt * 0.06);

  // Catch player check
  const horizPlayerDist = Math.hypot(p.x - e.x, p.z - e.z);
  const vertPlayerDiff = Math.abs(p.y - e.y);
  const canCatchHidden =
    p.hidingSpotId !== null &&
    e.sawPlayerHideSpotId === p.hidingSpotId &&
    horizPlayerDist < 1.8 &&
    vertPlayerDiff < 1.3;

  if ((p.hidingSpotId === null && horizPlayerDist < 1.1 && vertPlayerDiff < 1.3) || canCatchHidden) {
    sim.phase = 'caught';
    sim.caughtTimer = 1.65;
    sim.events.push({ type: 'jumpscare' });
    return;
  }

  // Determine navigation target
  let moveTarget: { x: number; y: number; z: number } | null = null;

  if (e.aiState === 'CHASE') {
    if (playerVisible && Math.abs(p.y - e.y) < 1.5 && hasLineOfSight(e.x, e.y + 1.0, e.z, p.x, p.y + 1.0, p.z, sim.blueprint)) {
      moveTarget = { x: p.x, y: p.y, z: p.z };
    } else if (e.lastKnownPlayerPos) {
      if (e.path.length === 0) {
        const startWp = findNearestWaypoint(e.x, e.y, e.z, sim.blueprint.waypoints);
        const goalWp = findNearestWaypoint(
          e.lastKnownPlayerPos.x,
          e.lastKnownPlayerPos.y,
          e.lastKnownPlayerPos.z,
          sim.blueprint.waypoints,
        );
        e.path = findWaypointPath(startWp.id, goalWp.id, sim.blueprint.waypoints);
      }
    }
  } else if (e.aiState === 'CHECK_HIDING' && e.sawPlayerHideSpotId) {
    const spot = sim.blueprint.hidingSpots.find((h) => h.id === e.sawPlayerHideSpotId);
    if (spot) moveTarget = { x: spot.x, y: spot.y, z: spot.z };
  } else if (e.aiState === 'INVESTIGATE' && e.path.length === 0 && e.targetPos) {
    moveTarget = e.targetPos;
  } else if (e.aiState === 'PATROL' && e.path.length === 0) {
    const wps = sim.blueprint.waypoints;
    e.patrolIndex = (e.patrolIndex + 7) % wps.length;
    const startWp = findNearestWaypoint(e.x, e.y, e.z, wps);
    const goalWp = wps[e.patrolIndex];
    e.path = findWaypointPath(startWp.id, goalWp.id, wps);
  }

  if (!moveTarget && e.path.length > 0) {
    const wp = sim.blueprint.waypoints.find((w) => w.id === e.path[0]);
    if (wp) {
      if (Math.hypot(wp.x - e.x, wp.z - e.z) < 0.55 && Math.abs(wp.y - e.y) < 1.2) {
        e.path.shift();
      }
      if (e.path.length > 0) {
        const nextWp = sim.blueprint.waypoints.find((w) => w.id === e.path[0]);
        if (nextWp) {
          // Open unlocked door along waypoint if Mother reaches it
          if (nextWp.doorId && e.doorOpenCooldown <= 0) {
            const door = sim.blueprint.doors.find((d) => d.id === nextWp.doorId);
            if (door && !door.isOpen && !door.lockedWith && !door.isSecretBookcase) {
              if (Math.hypot(door.x - e.x, door.z - e.z) < 2.2) {
                door.isOpen = true;
                e.doorOpenCooldown = 1.0;
                sim.events.push({ type: 'door_creak', open: true, x: door.x, y: door.y + 1.2, z: door.z });
              }
            }
          }
          moveTarget = { x: nextWp.x, y: nextWp.y, z: nextWp.z };
        }
      }
    } else {
      e.path = [];
    }
  }

  // Open any unlocked closed door directly in front of Mother
  if (e.doorOpenCooldown <= 0) {
    for (const door of sim.blueprint.doors) {
      if (!door.isOpen && !door.lockedWith && !door.isSecretBookcase && Math.abs(door.y - e.y) < 1.2) {
        if (Math.hypot(door.x - e.x, door.z - e.z) < 1.55) {
          door.isOpen = true;
          e.doorOpenCooldown = 1.0;
          sim.events.push({ type: 'door_creak', open: true, x: door.x, y: door.y + 1.2, z: door.z });
          break;
        }
      }
    }
  }

  if (moveTarget) {
    const tx = moveTarget.x - e.x;
    const tz = moveTarget.z - e.z;
    const dist = Math.hypot(tx, tz);
    if (dist > 0.12) {
      const isChase = e.aiState === 'CHASE';
      const speed = isChase ? cfg.chaseSpeed : e.aiState === 'INVESTIGATE' ? cfg.patrolSpeed * 1.25 : cfg.patrolSpeed;
      const desiredYaw = Math.atan2(-tx, -tz);
      let yawDiff = desiredYaw - e.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      e.yaw += yawDiff * Math.min(1, dt * 8);

      const stepX = (tx / dist) * speed * dt;
      const stepZ = (tz / dist) * speed * dt;
      const res = resolveCircleCollisions(
        e.x + stepX,
        e.y,
        e.z + stepZ,
        0.34,
        1.68,
        sim.blueprint.wallBoxes,
        doorOpenMap,
      );
      e.x = res.x;
      e.z = res.z;
      const supY = resolveSupportY(e.x, e.z, e.y, sim.blueprint);
      e.y += (supY - e.y) * Math.min(1, dt * 14);
      e.isMoving = true;
      e.isRunning = isChase;

      e.stepAccum += speed * dt;
      if (e.stepAccum >= 1.2) {
        e.stepAccum = 0;
        sim.events.push({ type: 'enemy_step', running: isChase, x: e.x, y: e.y, z: e.z });
      }
    } else {
      e.isMoving = false;
      e.isRunning = false;
    }
  } else {
    e.isMoving = false;
    e.isRunning = false;
    // Creepy head scan while searching
    e.yaw += Math.sin(sim.elapsedSeconds * 1.7) * dt * 1.2;
  }
}

export function buildHUDSnapshot(sim: SimulationState): HUDSnapshot {
  const nearest = sim.phase === 'playing' ? findNearestInteractable(sim) : null;
  const hidingSpot = sim.player.hidingSpotId
    ? sim.blueprint.hidingSpots.find((h) => h.id === sim.player.hidingSpotId)
    : null;

  const dx = sim.player.x - sim.enemy.x;
  const dy = sim.player.y - sim.enemy.y;
  const dz = sim.player.z - sim.enemy.z;
  const enemyDist = Math.sqrt(dx * dx + dy * dy * 1.5 + dz * dz);
  const proximityDanger = Math.max(0, Math.min(1, 1 - (enemyDist - 2.0) / 14.0));
  const enemyDanger = sim.enemy.aiState === 'CHASE' ? Math.max(0.65, proximityDanger) : proximityDanger * 0.75;

  return {
    phase: sim.phase,
    day: sim.day,
    maxDays: sim.maxDays,
    stamina: Math.round(sim.player.stamina),
    isCrouching: sim.player.isCrouching,
    isSprinting: sim.player.isSprinting,
    isHiding: sim.player.hidingSpotId !== null,
    hidingLabel: hidingSpot ? hidingSpot.label : null,
    flashlightOn: sim.player.flashlightOn,
    flashlightBattery: Math.round(sim.player.flashlightBattery),
    heldItem: sim.player.heldItem,
    discoveredClues: sim.discoveredClues,
    promptText: nearest ? nearest.label : null,
    subPromptText: nearest?.subLabel ?? null,
    noiseLevel: sim.noiseMeter,
    enemyDanger,
    enemyState: sim.enemy.aiState,
    trappedTimer: sim.player.trappedTimer,
    escapeProgress: sim.escapeProgress,
    elapsedSeconds: Math.floor(sim.elapsedSeconds),
    itemsFoundCount: sim.player.itemsFoundCount,
    victoryRoute: sim.victoryRoute,
    statusBanner: sim.statusBanner,
  };
}
