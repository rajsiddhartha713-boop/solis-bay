export type Difficulty = 'easy' | 'normal' | 'hard' | 'nightmare';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type GamePhase = 'title' | 'day_intro' | 'playing' | 'paused' | 'caught' | 'gameover' | 'victory';
export type EscapeRouteId = 'main_door' | 'garage' | 'secret_tunnel';

export type ItemId =
  | 'padlock_key'
  | 'master_key'
  | 'bolt_cutters'
  | 'fuse'
  | 'car_key'
  | 'spark_plug'
  | 'gas_can'
  | 'garage_crank'
  | 'crowbar'
  | 'basement_key'
  | 'well_crank'
  | 'screwdriver'
  | 'vase'
  | 'bottle';

export interface ItemDefinition {
  id: ItemId;
  name: string;
  description: string;
  isDecoy: boolean;
  color: number;
  iconKind: 'key' | 'tool' | 'part' | 'decoy';
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksVision?: boolean;
  doorId?: string;
}

export interface FloorSlab {
  id: string;
  floorIndex: number; // -1 basement, 0 ground, 1 first, 2 second, 3 attic
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  material: 'wood' | 'tile' | 'concrete' | 'grass' | 'attic_wood';
}

export interface StairRamp {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startZ: number;
  endZ: number;
  startY: number;
  endY: number;
}

export interface DoorState {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  axis: 'x' | 'z'; // 'x' means doorway spans along X (wall runs along X), 'z' means wall runs along Z
  width: number;
  height: number;
  isOpen: boolean;
  openProgress: number; // 0..1
  lockedWith?: ItemId;
  isSecretBookcase?: boolean;
  isBoardedSecret?: boolean;
}

export interface ContainerState {
  id: string;
  label: string;
  kind: 'drawer' | 'cupboard' | 'chest';
  x: number;
  y: number;
  z: number;
  rotY: number;
  isOpen: boolean;
  openProgress: number;
  itemInside: ItemId | null;
}

export interface HidingSpot {
  id: string;
  kind: 'wardrobe' | 'bed';
  label: string;
  x: number;
  y: number;
  z: number;
  exitX: number;
  exitY: number;
  exitZ: number;
  lookYaw: number;
}

export interface BearTrapState {
  id: string;
  x: number;
  y: number;
  z: number;
  armed: boolean;
  triggered: boolean;
  disarmProgress: number;
}

export interface WorldItemState {
  uid: string;
  itemId: ItemId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  floorY: number;
  isThrown: boolean;
  collected: boolean;
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
  z: number;
  floor: number;
  room: string;
  neighbors: string[];
  doorId?: string;
}

export type EnemyAIState =
  | 'PATROL'
  | 'INVESTIGATE'
  | 'SEARCH_ROOM'
  | 'CHASE'
  | 'CHECK_HIDING'
  | 'STUNNED';

export interface EscapeProgress {
  mainDoor: {
    padlockRemoved: boolean;
    chainCut: boolean;
    fuseInserted: boolean;
    masterUnlocked: boolean;
  };
  garage: {
    sparkPlugInstalled: boolean;
    gasFilled: boolean;
    carKeyUsed: boolean;
    shutterOpened: boolean;
  };
  secretTunnel: {
    boardsRemoved: boolean;
    gateUnlocked: boolean;
    crankUsed: boolean;
  };
  wellRaised: boolean;
  ventOpened: boolean;
}

export interface GameSettings {
  difficulty: Difficulty;
  graphics: GraphicsQuality;
  masterVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  sensitivity: number;
  touchControls: boolean;
}

export interface NoiseEvent {
  x: number;
  y: number;
  z: number;
  radius: number;
  intensity: number;
  source: 'footstep' | 'sprint' | 'object' | 'door' | 'trap';
  timestamp: number;
}

export interface HUDSnapshot {
  phase: GamePhase;
  day: number;
  maxDays: number;
  stamina: number;
  isCrouching: boolean;
  isSprinting: boolean;
  isHiding: boolean;
  hidingLabel: string | null;
  flashlightOn: boolean;
  flashlightBattery: number;
  heldItem: ItemId | null;
  discoveredClues: string[];
  promptText: string | null;
  subPromptText: string | null;
  noiseLevel: number; // 0..1
  enemyDanger: number; // 0..1 proximity/chase intensity
  enemyState: EnemyAIState;
  trappedTimer: number; // >0 if caught in bear trap
  escapeProgress: EscapeProgress;
  elapsedSeconds: number;
  itemsFoundCount: number;
  victoryRoute: EscapeRouteId | null;
  statusBanner: string | null;
}
