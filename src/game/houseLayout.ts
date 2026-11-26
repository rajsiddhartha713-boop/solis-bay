import type {
  AABB,
  BearTrapState,
  ContainerState,
  DoorState,
  FloorSlab,
  HidingSpot,
  ItemDefinition,
  ItemId,
  StairRamp,
  Waypoint,
  WorldItemState,
} from './types';

export const ITEM_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  padlock_key: {
    id: 'padlock_key',
    name: 'Padlock Key',
    description: 'Heavy brass key for the front door padlock.',
    isDecoy: false,
    color: 0xc89d46,
    iconKind: 'key',
  },
  master_key: {
    id: 'master_key',
    name: 'Master Front Key',
    description: 'Ornate iron key that unlocks the main front deadbolt.',
    isDecoy: false,
    color: 0xd9b86c,
    iconKind: 'key',
  },
  bolt_cutters: {
    id: 'bolt_cutters',
    name: 'Bolt Cutters',
    description: 'Cuts heavy steel chains and disarms bear traps.',
    isDecoy: false,
    color: 0x992b2b,
    iconKind: 'tool',
  },
  fuse: {
    id: 'fuse',
    name: 'Security Fuse',
    description: 'Powers the foyer breaker panel to release the front door lock.',
    isDecoy: false,
    color: 0x4ca6a8,
    iconKind: 'part',
  },
  car_key: {
    id: 'car_key',
    name: 'Car Key',
    description: 'Old ignition key for the sedan in the garage.',
    isDecoy: false,
    color: 0x9ea7b0,
    iconKind: 'key',
  },
  spark_plug: {
    id: 'spark_plug',
    name: 'Spark Plug',
    description: 'Replacement engine part needed for the garage car.',
    isDecoy: false,
    color: 0xd9d4c7,
    iconKind: 'part',
  },
  gas_can: {
    id: 'gas_can',
    name: 'Gasoline Can',
    description: 'Red fuel canister to refuel the garage sedan.',
    isDecoy: false,
    color: 0xa82424,
    iconKind: 'part',
  },
  garage_crank: {
    id: 'garage_crank',
    name: 'Shutter Crank',
    description: 'Hand crank to hoist the heavy garage shutter.',
    isDecoy: false,
    color: 0x737982,
    iconKind: 'tool',
  },
  crowbar: {
    id: 'crowbar',
    name: 'Crowbar',
    description: 'Pries off nailed wooden barricades in the basement.',
    isDecoy: false,
    color: 0x8c3027,
    iconKind: 'tool',
  },
  basement_key: {
    id: 'basement_key',
    name: 'Tunnel Gate Key',
    description: 'Rusted skeleton key for the secret basement tunnel gate.',
    isDecoy: false,
    color: 0x6b705c,
    iconKind: 'key',
  },
  well_crank: {
    id: 'well_crank',
    name: 'Well Crank',
    description: 'Wooden handle used to raise the bucket in the backyard well.',
    isDecoy: false,
    color: 0x8b6239,
    iconKind: 'tool',
  },
  screwdriver: {
    id: 'screwdriver',
    name: 'Screwdriver',
    description: 'Unscrews the sealed ventilation grate on the second floor.',
    isDecoy: false,
    color: 0xc27c2b,
    iconKind: 'tool',
  },
  vase: {
    id: 'vase',
    name: 'Porcelain Vase',
    description: 'Throw with [G] to create a loud distraction.',
    isDecoy: true,
    color: 0x8ea0a8,
    iconKind: 'decoy',
  },
  bottle: {
    id: 'bottle',
    name: 'Glass Bottle',
    description: 'Throw with [G] to lure the stalker away.',
    isDecoy: true,
    color: 0x456b49,
    iconKind: 'decoy',
  },
};

export interface HouseBlueprint {
  floorSlabs: FloorSlab[];
  stairRamps: StairRamp[];
  wallBoxes: AABB[];
  doors: DoorState[];
  containers: ContainerState[];
  hidingSpots: HidingSpot[];
  bearTraps: BearTrapState[];
  worldItems: WorldItemState[];
  waypoints: Waypoint[];
}

function makeWallWithDoorway(
  idPrefix: string,
  axis: 'x' | 'z',
  fixedCoord: number,
  spanMin: number,
  spanMax: number,
  doorCenter: number,
  doorWidth: number,
  floorY: number,
  ceilingY: number,
  doorHeight = 2.35,
  thickness = 0.28,
): AABB[] {
  const halfT = thickness / 2;
  const doorMin = doorCenter - doorWidth / 2;
  const doorMax = doorCenter + doorWidth / 2;
  const boxes: AABB[] = [];

  if (axis === 'x') {
    if (doorMin > spanMin + 0.05) {
      boxes.push({
        id: `${idPrefix}_L`,
        minX: spanMin,
        maxX: doorMin,
        minY: floorY,
        maxY: ceilingY,
        minZ: fixedCoord - halfT,
        maxZ: fixedCoord + halfT,
        blocksVision: true,
      });
    }
    if (spanMax > doorMax + 0.05) {
      boxes.push({
        id: `${idPrefix}_R`,
        minX: doorMax,
        maxX: spanMax,
        minY: floorY,
        maxY: ceilingY,
        minZ: fixedCoord - halfT,
        maxZ: fixedCoord + halfT,
        blocksVision: true,
      });
    }
    if (ceilingY > floorY + doorHeight + 0.05) {
      boxes.push({
        id: `${idPrefix}_TOP`,
        minX: doorMin,
        maxX: doorMax,
        minY: floorY + doorHeight,
        maxY: ceilingY,
        minZ: fixedCoord - halfT,
        maxZ: fixedCoord + halfT,
        blocksVision: true,
      });
    }
  } else {
    if (doorMin > spanMin + 0.05) {
      boxes.push({
        id: `${idPrefix}_L`,
        minX: fixedCoord - halfT,
        maxX: fixedCoord + halfT,
        minY: floorY,
        maxY: ceilingY,
        minZ: spanMin,
        maxZ: doorMin,
        blocksVision: true,
      });
    }
    if (spanMax > doorMax + 0.05) {
      boxes.push({
        id: `${idPrefix}_R`,
        minX: fixedCoord - halfT,
        maxX: fixedCoord + halfT,
        minY: floorY,
        maxY: ceilingY,
        minZ: doorMax,
        maxZ: spanMax,
        blocksVision: true,
      });
    }
    if (ceilingY > floorY + doorHeight + 0.05) {
      boxes.push({
        id: `${idPrefix}_TOP`,
        minX: fixedCoord - halfT,
        maxX: fixedCoord + halfT,
        minY: floorY + doorHeight,
        maxY: ceilingY,
        minZ: doorMin,
        maxZ: doorMax,
        blocksVision: true,
      });
    }
  }
  return boxes;
}

function solidWall(
  id: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): AABB {
  return { id, minX, maxX, minY, maxY, minZ, maxZ, blocksVision: true };
}

export function createHouseBlueprint(): HouseBlueprint {
  const C = 3.8; // Corridor half-width

  const floorSlabs: FloorSlab[] = [
    // Basement (Y = -3.4)
    { id: 'bsm_main', floorIndex: -1, minX: -10, maxX: 10, minZ: -9, maxZ: 7, y: -3.4, material: 'concrete' },

    // Ground Floor (Y = 0.0) - leaves stairwell cutout at X: [0.4, 2.4], Z: [-7.5, -1.5]
    { id: 'gnd_west', floorIndex: 0, minX: -10, maxX: 0.4, minZ: -9, maxZ: 7, y: 0, material: 'wood' },
    { id: 'gnd_east', floorIndex: 0, minX: 2.4, maxX: 10, minZ: -9, maxZ: 7, y: 0, material: 'wood' },
    { id: 'gnd_north_land', floorIndex: 0, minX: 0.4, maxX: 2.4, minZ: -9, maxZ: -7.5, y: 0, material: 'wood' },
    { id: 'gnd_south_hall', floorIndex: 0, minX: 0.4, maxX: 2.4, minZ: -1.5, maxZ: 7, y: 0, material: 'wood' },
    { id: 'gnd_garage', floorIndex: 0, minX: 10, maxX: 18, minZ: -5, maxZ: 5, y: 0, material: 'concrete' },
    { id: 'gnd_backyard', floorIndex: 0, minX: -16, maxX: 18, minZ: -24, maxZ: -9, y: 0, material: 'grass' },
    { id: 'gnd_front_porch', floorIndex: 0, minX: -4, maxX: 4, minZ: 7, maxZ: 13, y: 0, material: 'wood' },

    // First Floor (Y = 3.6) - cutout at Ground->1st stairs X: [-2.4, -0.4], Z: [-7.5, -1.5]
    { id: 'f1_west', floorIndex: 1, minX: -10, maxX: -2.4, minZ: -9, maxZ: 7, y: 3.6, material: 'wood' },
    { id: 'f1_east', floorIndex: 1, minX: -0.4, maxX: 10, minZ: -9, maxZ: 7, y: 3.6, material: 'wood' },
    { id: 'f1_north', floorIndex: 1, minX: -2.4, maxX: -0.4, minZ: -9, maxZ: -7.5, y: 3.6, material: 'wood' },
    { id: 'f1_south', floorIndex: 1, minX: -2.4, maxX: -0.4, minZ: -1.5, maxZ: 7, y: 3.6, material: 'wood' },

    // Second Floor (Y = 7.2) - cutout at 1st->2nd stairs X: [0.4, 2.4], Z: [-1.5, 4.5]
    { id: 'f2_west', floorIndex: 2, minX: -10, maxX: 0.4, minZ: -9, maxZ: 7, y: 7.2, material: 'wood' },
    { id: 'f2_east', floorIndex: 2, minX: 2.4, maxX: 10, minZ: -9, maxZ: 7, y: 7.2, material: 'wood' },
    { id: 'f2_north', floorIndex: 2, minX: 0.4, maxX: 2.4, minZ: -9, maxZ: -1.5, y: 7.2, material: 'wood' },
    { id: 'f2_south', floorIndex: 2, minX: 0.4, maxX: 2.4, minZ: 4.5, maxZ: 7, y: 7.2, material: 'wood' },

    // Attic (Y = 10.6) - footprint X: [-6.5, 6.5], Z: [-9, 5], cutout at 2nd->Attic stairs X: [-2.4, -0.4], Z: [-7.5, -1.5]
    { id: 'attic_west', floorIndex: 3, minX: -6.5, maxX: -2.4, minZ: -9, maxZ: 5, y: 10.6, material: 'attic_wood' },
    { id: 'attic_east', floorIndex: 3, minX: -0.4, maxX: 6.5, minZ: -9, maxZ: 5, y: 10.6, material: 'attic_wood' },
    { id: 'attic_north', floorIndex: 3, minX: -2.4, maxX: -0.4, minZ: -9, maxZ: -7.5, y: 10.6, material: 'attic_wood' },
    { id: 'attic_south', floorIndex: 3, minX: -2.4, maxX: -0.4, minZ: -1.5, maxZ: 5, y: 10.6, material: 'attic_wood' },
  ];

  const stairRamps: StairRamp[] = [
    {
      id: 'stair_bsm',
      minX: 0.4,
      maxX: 2.4,
      minZ: -7.5,
      maxZ: -1.5,
      startZ: -1.5,
      endZ: -7.5,
      startY: 0.0,
      endY: -3.4,
    },
    {
      id: 'stair_f1',
      minX: -2.4,
      maxX: -0.4,
      minZ: -7.5,
      maxZ: -1.5,
      startZ: -1.5,
      endZ: -7.5,
      startY: 0.0,
      endY: 3.6,
    },
    {
      id: 'stair_f2',
      minX: 0.4,
      maxX: 2.4,
      minZ: -1.5,
      maxZ: 4.5,
      startZ: -1.5,
      endZ: 4.5,
      startY: 3.6,
      endY: 7.2,
    },
    {
      id: 'stair_attic',
      minX: -2.4,
      maxX: -0.4,
      minZ: -7.5,
      maxZ: -1.5,
      startZ: -1.5,
      endZ: -7.5,
      startY: 7.2,
      endY: 10.6,
    },
  ];

  const doors: DoorState[] = [
    // Ground Floor Doors
    { id: 'door_front_main', label: 'Main Front Door', x: 0, y: 0, z: 7, axis: 'x', width: 1.6, height: 2.4, isOpen: false, openProgress: 0, lockedWith: 'master_key' },
    { id: 'door_gnd_dining', label: 'Dining Room Door', x: -C, y: 0, z: 3.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_gnd_kitchen', label: 'Kitchen Door', x: -C, y: 0, z: -4.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_backyard', label: 'Backyard Door', x: -6.8, y: 0, z: -9, axis: 'x', width: 1.4, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_gnd_sitting', label: 'Sitting Room Door', x: C, y: 0, z: 2.0, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_gnd_bath', label: 'Ground Bathroom Door', x: C, y: 0, z: -6.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_garage_entry', label: 'Garage Door', x: 10, y: 0, z: 0, axis: 'z', width: 1.4, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_garage_shutter', label: 'Garage Shutter', x: 18, y: 0, z: 0, axis: 'z', width: 3.6, height: 2.5, isOpen: false, openProgress: 0, lockedWith: 'garage_crank' },
    { id: 'door_shed', label: 'Backyard Shed Door', x: -7, y: 0, z: -17, axis: 'z', width: 1.3, height: 2.2, isOpen: false, openProgress: 0 },

    // Basement Doors
    { id: 'door_bsm_boiler', label: 'Boiler Room Door', x: -C, y: -3.4, z: -4.5, axis: 'z', width: 1.35, height: 2.3, isOpen: false, openProgress: 0 },
    { id: 'door_bsm_secret_boards', label: 'Barricaded Secret Wall', x: -6.8, y: -3.4, z: 0, axis: 'x', width: 1.5, height: 2.3, isOpen: false, openProgress: 0, lockedWith: 'crowbar', isBoardedSecret: true },
    { id: 'door_bsm_tunnel_gate', label: 'Secret Tunnel Gate', x: -6.8, y: -3.4, z: 7, axis: 'x', width: 1.5, height: 2.3, isOpen: false, openProgress: 0, lockedWith: 'basement_key' },
    { id: 'door_bsm_storage', label: 'Cellar Storage Door', x: C, y: -3.4, z: -4.5, axis: 'z', width: 1.35, height: 2.3, isOpen: false, openProgress: 0 },

    // First Floor Doors
    { id: 'door_f1_start', label: 'Bedroom Door', x: -C, y: 3.6, z: 2.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_f1_study', label: 'Study Door', x: -C, y: 3.6, z: -4.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_f1_secret_bookcase', label: 'Suspicious Bookcase', x: -6.8, y: 3.6, z: -4.5, axis: 'z', width: 1.4, height: 2.35, isOpen: false, openProgress: 0, isSecretBookcase: true },
    { id: 'door_f1_master', label: 'Master Bedroom Door', x: C, y: 3.6, z: 2.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },
    { id: 'door_f1_bath', label: 'Upstairs Bathroom Door', x: C, y: 3.6, z: -6.5, axis: 'z', width: 1.35, height: 2.35, isOpen: false, openProgress: 0 },

    // Second Floor Doors
    { id: 'door_f2_guest', label: 'Guest Bedroom Door', x: -C, y: 7.2, z: 2.5, axis: 'z', width: 1.35, height: 2.3, isOpen: false, openProgress: 0 },
    { id: 'door_f2_storage', label: 'Storage Room Door', x: -C, y: 7.2, z: -4.5, axis: 'z', width: 1.35, height: 2.3, isOpen: false, openProgress: 0 },
    { id: 'door_f2_nursery', label: 'Nursery Door', x: C, y: 7.2, z: -4.5, axis: 'z', width: 1.35, height: 2.3, isOpen: false, openProgress: 0 },
    { id: 'door_f2_bath', label: 'Linen & Vent Room Door', x: C, y: 7.2, z: 2.5, axis: 'z', width: 1.35, height: 2.3, isOpen: false, openProgress: 0 },
  ];

  const wallBoxes: AABB[] = [
    // ================= BASEMENT (Y: -3.4 to -0.1) =================
    ...makeWallWithDoorway('bsm_S_tunnel', 'x', 7, -10, 10, -6.8, 1.5, -3.4, -0.1, 2.3),
    solidWall('bsm_N', -10, 10, -3.4, -0.1, -9.14, -8.86),
    solidWall('bsm_W', -10.14, -9.86, -3.4, -0.1, -9, 7),
    solidWall('bsm_E', 9.86, 10.14, -3.4, -0.1, -9, 7),
    ...makeWallWithDoorway('bsm_hall_W', 'z', -C, -9, 7, -4.5, 1.35, -3.4, -0.1, 2.3),
    ...makeWallWithDoorway('bsm_hall_E', 'z', C, -9, 7, -4.5, 1.35, -3.4, -0.1, 2.3),
    ...makeWallWithDoorway('bsm_part_W', 'x', 0, -10, -C, -6.8, 1.5, -3.4, -0.1, 2.3),
    ...makeWallWithDoorway('bsm_part_E', 'x', 0, C, 10, 6.8, 1.5, -3.4, -0.1, 2.3),

    // ================= GROUND FLOOR (Y: 0 to 3.4) =================
    ...makeWallWithDoorway('gnd_S', 'x', 7, -10, 10, 0, 1.6, 0, 3.4, 2.4),
    ...makeWallWithDoorway('gnd_N', 'x', -9, -10, 10, -6.8, 1.4, 0, 3.4, 2.35),
    solidWall('gnd_W', -10.14, -9.86, 0, 3.4, -9, 7),
    solidWall('gnd_E_N', 9.86, 10.14, 0, 3.4, -9, -5),
    solidWall('gnd_E_S', 9.86, 10.14, 0, 3.4, 5, 7),
    ...makeWallWithDoorway('gnd_E_gar', 'z', 10, -5, 5, 0, 1.4, 0, 3.4, 2.35),
    ...makeWallWithDoorway('gnd_corr_W1', 'z', -C, -1, 7, 3.5, 1.35, 0, 3.4, 2.35),
    ...makeWallWithDoorway('gnd_corr_W2', 'z', -C, -9, -1, -4.5, 1.35, 0, 3.4, 2.35),
    ...makeWallWithDoorway('gnd_part_W', 'x', -1, -10, -C, -6.8, 2.0, 0, 3.4, 2.5),
    ...makeWallWithDoorway('gnd_corr_E1', 'z', C, -4, 7, 2.0, 1.35, 0, 3.4, 2.35),
    ...makeWallWithDoorway('gnd_corr_E2', 'z', C, -9, -4, -6.5, 1.35, 0, 3.4, 2.35),
    solidWall('gnd_part_E', C, 10, 0, 3.4, -4.14, -3.86),
    // Basement stair guardrails on Ground Floor (around X: 0.4..2.4, Z: -7.5..-1.5)
    solidWall('gnd_bsm_rail_L', 0.25, 0.4, 0, 1.0, -7.6, -1.5),
    solidWall('gnd_bsm_rail_R', 2.4, 2.55, 0, 1.0, -7.6, -1.5),
    solidWall('gnd_bsm_rail_N', 0.25, 2.55, 0, 1.0, -7.65, -7.45),

    // Garage Walls (X: 10..18, Z: -5..5)
    solidWall('gar_N', 10, 18, 0, 3.4, -5.14, -4.86),
    solidWall('gar_S', 10, 18, 0, 3.4, 4.86, 5.14),
    ...makeWallWithDoorway('gar_E', 'z', 18, -5, 5, 0, 3.6, 0, 3.4, 2.5),

    // Backyard Perimeter Fence & Shed
    solidWall('yard_W', -16.2, -15.8, 0, 2.4, -24, -9),
    solidWall('yard_N', -16, 18, 0, 2.4, -24.2, -23.8),
    solidWall('yard_E', 17.8, 18.2, 0, 2.4, -24, -5),
    solidWall('yard_W_link', -16, -10, 0, 2.4, -9.2, -8.8),
    solidWall('yard_E_link', 10, 18, 0, 2.4, -9.2, -8.8),
    solidWall('shed_W', -11.15, -10.85, 0, 2.6, -19, -15),
    solidWall('shed_N', -11, -7, 0, 2.6, -19.15, -18.85),
    solidWall('shed_S', -11, -7, 0, 2.6, -15.15, -14.85),
    ...makeWallWithDoorway('shed_E', 'z', -7, -19, -15, -17, 1.3, 0, 2.6, 2.2),

    // ================= FIRST FLOOR (Y: 3.6 to 7.0) =================
    solidWall('f1_S', -10, 10, 3.6, 7.0, 6.86, 7.14),
    solidWall('f1_N', -10, 10, 3.6, 7.0, -9.14, -8.86),
    solidWall('f1_W', -10.14, -9.86, 3.6, 7.0, -9, 7),
    solidWall('f1_E', 9.86, 10.14, 3.6, 7.0, -9, 7),
    ...makeWallWithDoorway('f1_corr_W1', 'z', -C, 0, 7, 2.5, 1.35, 3.6, 7.0, 2.35),
    ...makeWallWithDoorway('f1_corr_W2', 'z', -C, -9, 0, -4.5, 1.35, 3.6, 7.0, 2.35),
    solidWall('f1_part_W', -10, -C, 3.6, 7.0, -0.14, 0.14),
    ...makeWallWithDoorway('f1_secret_part', 'z', -6.8, -9, 0, -4.5, 1.4, 3.6, 7.0, 2.35),
    ...makeWallWithDoorway('f1_corr_E1', 'z', C, 0, 7, 2.5, 1.35, 3.6, 7.0, 2.35),
    ...makeWallWithDoorway('f1_corr_E2', 'z', C, -9, -4, -6.5, 1.35, 3.6, 7.0, 2.35),
    ...makeWallWithDoorway('f1_corr_E3', 'z', C, -4, 0, -2.0, 1.6, 3.6, 7.0, 2.4),
    solidWall('f1_part_E1', C, 10, 3.6, 7.0, -0.14, 0.14),
    solidWall('f1_part_E2', C, 10, 3.6, 7.0, -4.14, -3.86),
    // 1st floor stairwell guardrails around Ground->1st cutout X: [-2.4, -0.4], Z: [-7.5, -1.5]
    solidWall('f1_rail_L', -2.55, -2.4, 3.6, 4.6, -7.5, -1.4),
    solidWall('f1_rail_R', -0.4, -0.25, 3.6, 4.6, -7.5, -1.4),
    solidWall('f1_rail_S', -2.55, -0.25, 3.6, 4.6, -1.55, -1.35),

    // ================= SECOND FLOOR (Y: 7.2 to 10.4) =================
    solidWall('f2_S', -10, 10, 7.2, 10.4, 6.86, 7.14),
    solidWall('f2_N', -10, 10, 7.2, 10.4, -9.14, -8.86),
    solidWall('f2_W', -10.14, -9.86, 7.2, 10.4, -9, 7),
    solidWall('f2_E', 9.86, 10.14, 7.2, 10.4, -9, 7),
    ...makeWallWithDoorway('f2_corr_W1', 'z', -C, 0, 7, 2.5, 1.35, 7.2, 10.4, 2.3),
    ...makeWallWithDoorway('f2_corr_W2', 'z', -C, -9, 0, -4.5, 1.35, 7.2, 10.4, 2.3),
    solidWall('f2_part_W', -10, -C, 7.2, 10.4, -0.14, 0.14),
    ...makeWallWithDoorway('f2_corr_E1', 'z', C, 0, 7, 2.5, 1.35, 7.2, 10.4, 2.3),
    ...makeWallWithDoorway('f2_corr_E2', 'z', C, -9, 0, -4.5, 1.35, 7.2, 10.4, 2.3),
    solidWall('f2_part_E', C, 10, 7.2, 10.4, -0.14, 0.14),
    // 2nd floor stairwell guardrails around 1st->2nd cutout X: [0.4, 2.4], Z: [-1.5, 4.5]
    solidWall('f2_rail_L', 0.25, 0.4, 7.2, 8.2, -1.6, 4.5),
    solidWall('f2_rail_R', 2.4, 2.55, 7.2, 8.2, -1.6, 4.5),
    solidWall('f2_rail_N', 0.25, 2.55, 7.2, 8.2, -1.65, -1.45),

    // ================= ATTIC (Y: 10.6 to 13.6) =================
    solidWall('attic_S', -6.5, 6.5, 10.6, 13.6, 4.86, 5.14),
    solidWall('attic_N', -6.5, 6.5, 10.6, 13.6, -9.14, -8.86),
    solidWall('attic_W', -6.64, -6.36, 10.6, 13.6, -9, 5),
    solidWall('attic_E', 6.36, 6.64, 10.6, 13.6, -9, 5),
    solidWall('attic_rail_L', -2.55, -2.4, 10.6, 11.6, -7.5, -1.4),
    solidWall('attic_rail_R', -0.4, -0.25, 10.6, 11.6, -7.5, -1.4),
    solidWall('attic_rail_S', -2.55, -0.25, 10.6, 11.6, -1.55, -1.35),

    // ================= MAJOR FURNITURE COLLISION BOXES =================
    solidWall('furn_dining_table', -7.8, -5.6, 0, 1.1, 2.0, 5.0),
    solidWall('furn_kitchen_counter', -9.8, -8.8, 0, 1.1, -8.8, -2.5),
    solidWall('furn_car', 12.1, 16.3, 0, 1.6, -1.15, 1.15),
    solidWall('furn_well', 4.1, 5.9, 0, 1.3, -16.9, -15.1),
  ];

  for (const d of doors) {
    const halfW = d.width / 2;
    if (d.axis === 'x') {
      wallBoxes.push({
        id: `door_col_${d.id}`,
        doorId: d.id,
        minX: d.x - halfW,
        maxX: d.x + halfW,
        minY: d.y,
        maxY: d.y + d.height,
        minZ: d.z - 0.14,
        maxZ: d.z + 0.14,
        blocksVision: true,
      });
    } else {
      wallBoxes.push({
        id: `door_col_${d.id}`,
        doorId: d.id,
        minX: d.x - 0.14,
        maxX: d.x + 0.14,
        minY: d.y,
        maxY: d.y + d.height,
        minZ: d.z - halfW,
        maxZ: d.z + halfW,
        blocksVision: true,
      });
    }
  }

  const containers: ContainerState[] = [
    { id: 'cont_kitchen_drawer', label: 'Kitchen Pantry Drawer', kind: 'drawer', x: -8.9, y: 0, z: -5.5, rotY: Math.PI / 2, isOpen: false, openProgress: 0, itemInside: 'fuse' },
    { id: 'cont_f1_start_nightstand', label: 'Nightstand Drawer', kind: 'drawer', x: -8.6, y: 3.6, z: 2.8, rotY: Math.PI / 2, isOpen: false, openProgress: 0, itemInside: null },
    { id: 'cont_f1_master_drawer', label: 'Master Vanity Drawer', kind: 'drawer', x: 8.6, y: 3.6, z: 5.8, rotY: -Math.PI / 2, isOpen: false, openProgress: 0, itemInside: 'car_key' },
    { id: 'cont_f2_guest_dresser', label: 'Guest Dresser Drawer', kind: 'drawer', x: -8.6, y: 7.2, z: 5.6, rotY: Math.PI / 2, isOpen: false, openProgress: 0, itemInside: 'spark_plug' },
    { id: 'cont_garage_bench', label: 'Workbench Drawer', kind: 'drawer', x: 11.8, y: 0, z: 4.1, rotY: Math.PI, isOpen: false, openProgress: 0, itemInside: 'crowbar' },
    { id: 'cont_attic_chest', label: 'Dusty Attic Trunk', kind: 'chest', x: 3.8, y: 10.6, z: 2.2, rotY: -Math.PI / 2, isOpen: false, openProgress: 0, itemInside: 'padlock_key' },
    { id: 'cont_bsm_crate', label: 'Cellar Supply Cupboard', kind: 'cupboard', x: 8.4, y: -3.4, z: -6.8, rotY: -Math.PI / 2, isOpen: false, openProgress: 0, itemInside: 'screwdriver' },
    { id: 'cont_gnd_bath_cabinet', label: 'Bathroom Cabinet', kind: 'cupboard', x: 8.6, y: 0, z: -7.5, rotY: -Math.PI / 2, isOpen: false, openProgress: 0, itemInside: null },
  ];

  const hidingSpots: HidingSpot[] = [
    { id: 'hide_f1_start_bed', kind: 'bed', label: 'Bed (Starting Room)', x: -8.2, y: 3.6, z: 5.0, exitX: -6.2, exitY: 3.6, exitZ: 5.0, lookYaw: -Math.PI / 2 },
    { id: 'hide_f1_start_wardrobe', kind: 'wardrobe', label: 'Wardrobe (Starting Room)', x: -8.8, y: 3.6, z: 1.1, exitX: -7.2, exitY: 3.6, exitZ: 1.1, lookYaw: -Math.PI / 2 },
    { id: 'hide_f1_master_wardrobe', kind: 'wardrobe', label: 'Wardrobe (Master Bedroom)', x: 8.8, y: 3.6, z: 1.2, exitX: 7.2, exitY: 3.6, exitZ: 1.2, lookYaw: Math.PI / 2 },
    { id: 'hide_f1_master_bed', kind: 'bed', label: 'Master Bed', x: 8.1, y: 3.6, z: 4.0, exitX: 6.0, exitY: 3.6, exitZ: 4.0, lookYaw: Math.PI / 2 },
    { id: 'hide_f2_guest_bed', kind: 'bed', label: 'Guest Bed', x: -8.1, y: 7.2, z: 2.2, exitX: -6.1, exitY: 7.2, exitZ: 2.2, lookYaw: -Math.PI / 2 },
    { id: 'hide_f2_storage_wardrobe', kind: 'wardrobe', label: 'Storage Wardrobe', x: -8.8, y: 7.2, z: -7.2, exitX: -7.1, exitY: 7.2, exitZ: -7.2, lookYaw: -Math.PI / 2 },
    { id: 'hide_gnd_sitting_wardrobe', kind: 'wardrobe', label: 'Hall Closet', x: 8.8, y: 0, z: 5.4, exitX: 7.1, exitY: 0, exitZ: 5.4, lookYaw: Math.PI / 2 },
  ];

  const bearTraps: BearTrapState[] = [
    { id: 'trap_f1_hall', x: -1.5, y: 3.6, z: 0.8, armed: true, triggered: false, disarmProgress: 0 },
    { id: 'trap_gnd_dining', x: -4.8, y: 0, z: 0.4, armed: true, triggered: false, disarmProgress: 0 },
    { id: 'trap_yard_path', x: -2.0, y: 0, z: -13.5, armed: true, triggered: false, disarmProgress: 0 },
    { id: 'trap_bsm_hall', x: -1.2, y: -3.4, z: -2.5, armed: true, triggered: false, disarmProgress: 0 },
  ];

  const worldItems: WorldItemState[] = [
    { uid: 'item_bolt_cutters', itemId: 'bolt_cutters', x: -8.4, y: 4.45, z: -6.8, vx: 0, vy: 0, vz: 0, floorY: 3.6, isThrown: false, collected: false },
    { uid: 'item_well_crank', itemId: 'well_crank', x: -6.2, y: 8.05, z: -6.5, vx: 0, vy: 0, vz: 0, floorY: 7.2, isThrown: false, collected: false },
    { uid: 'item_gas_can', itemId: 'gas_can', x: -9.2, y: 0.05, z: -17.2, vx: 0, vy: 0, vz: 0, floorY: 0, isThrown: false, collected: false },
    { uid: 'item_garage_crank', itemId: 'garage_crank', x: -7.5, y: -2.55, z: -6.2, vx: 0, vy: 0, vz: 0, floorY: -3.4, isThrown: false, collected: false },
    { uid: 'decoy_vase_start', itemId: 'vase', x: -8.5, y: 4.42, z: 2.8, vx: 0, vy: 0, vz: 0, floorY: 3.6, isThrown: false, collected: false },
    { uid: 'decoy_bottle_dining', itemId: 'bottle', x: -6.5, y: 0.88, z: 3.5, vx: 0, vy: 0, vz: 0, floorY: 0, isThrown: false, collected: false },
    { uid: 'decoy_vase_f2', itemId: 'vase', x: -1.2, y: 7.25, z: 5.5, vx: 0, vy: 0, vz: 0, floorY: 7.2, isThrown: false, collected: false },
    { uid: 'decoy_bottle_bsm', itemId: 'bottle', x: 6.5, y: -3.35, z: 3.5, vx: 0, vy: 0, vz: 0, floorY: -3.4, isThrown: false, collected: false },
  ];

  // Unobstructed 3D Waypoint Graph around every stairwell and through every doorway
  const waypoints: Waypoint[] = [
    // Ground Floor (Y=0)
    { id: 'wp_gnd_foyer', x: 0, y: 0, z: 4.8, floor: 0, room: 'Grand Foyer', neighbors: ['wp_gnd_hall_s', 'wp_gnd_dining_door', 'wp_gnd_sitting_door'] },
    { id: 'wp_gnd_hall_s', x: -1.2, y: 0, z: 1.5, floor: 0, room: 'Ground Hall', neighbors: ['wp_gnd_foyer', 'wp_gnd_hall_mid', 'wp_gnd_dining_door', 'wp_gnd_sitting_door', 'wp_gnd_hall_se'] },
    { id: 'wp_gnd_hall_mid', x: -1.4, y: 0, z: -0.5, floor: 0, room: 'Ground Hall', neighbors: ['wp_gnd_hall_s', 'wp_stair_f1_bot', 'wp_stair_bsm_top', 'wp_gnd_hall_w', 'wp_gnd_hall_se'] },
    { id: 'wp_gnd_hall_w', x: -3.0, y: 0, z: -4.5, floor: 0, room: 'Ground Hall West', neighbors: ['wp_gnd_hall_mid', 'wp_gnd_kitchen'], doorId: 'door_gnd_kitchen' },
    { id: 'wp_gnd_hall_se', x: 3.1, y: 0, z: -0.5, floor: 0, room: 'Ground Hall East', neighbors: ['wp_gnd_hall_s', 'wp_gnd_hall_mid', 'wp_gnd_hall_ne', 'wp_gnd_sitting_door'] },
    { id: 'wp_gnd_hall_ne', x: 3.1, y: 0, z: -6.5, floor: 0, room: 'Ground Hall NE', neighbors: ['wp_gnd_hall_se', 'wp_gnd_bath_door'] },
    { id: 'wp_gnd_dining_door', x: -3.0, y: 0, z: 3.5, floor: 0, room: 'Ground Hall', neighbors: ['wp_gnd_foyer', 'wp_gnd_hall_s', 'wp_gnd_dining'], doorId: 'door_gnd_dining' },
    { id: 'wp_gnd_dining', x: -4.8, y: 0, z: 3.5, floor: 0, room: 'Dining Room', neighbors: ['wp_gnd_dining_door', 'wp_gnd_dining_arch'] },
    { id: 'wp_gnd_dining_arch', x: -6.8, y: 0, z: -1.0, floor: 0, room: 'Dining Arch', neighbors: ['wp_gnd_dining', 'wp_gnd_kitchen'] },
    { id: 'wp_gnd_kitchen', x: -6.8, y: 0, z: -4.5, floor: 0, room: 'Kitchen', neighbors: ['wp_gnd_dining_arch', 'wp_gnd_hall_w', 'wp_gnd_backyard_door'] },
    { id: 'wp_gnd_backyard_door', x: -6.8, y: 0, z: -10.2, floor: 0, room: 'Backyard', neighbors: ['wp_gnd_kitchen', 'wp_yard_center', 'wp_yard_well'], doorId: 'door_backyard' },
    { id: 'wp_yard_center', x: -3.5, y: 0, z: -15.5, floor: 0, room: 'Backyard', neighbors: ['wp_gnd_backyard_door', 'wp_yard_shed', 'wp_yard_well'] },
    { id: 'wp_yard_shed', x: -8.5, y: 0, z: -17.0, floor: 0, room: 'Backyard Shed', neighbors: ['wp_yard_center'], doorId: 'door_shed' },
    { id: 'wp_yard_well', x: 2.5, y: 0, z: -15.5, floor: 0, room: 'Backyard Well', neighbors: ['wp_gnd_backyard_door', 'wp_yard_center'] },
    { id: 'wp_gnd_sitting_door', x: 4.5, y: 0, z: 2.0, floor: 0, room: 'Sitting Room', neighbors: ['wp_gnd_foyer', 'wp_gnd_hall_s', 'wp_gnd_hall_se', 'wp_gnd_sitting'], doorId: 'door_gnd_sitting' },
    { id: 'wp_gnd_sitting', x: 7.0, y: 0, z: 0.2, floor: 0, room: 'Sitting Room', neighbors: ['wp_gnd_sitting_door', 'wp_gnd_garage'] },
    { id: 'wp_gnd_bath_door', x: 5.8, y: 0, z: -6.5, floor: 0, room: 'Ground Bathroom', neighbors: ['wp_gnd_hall_ne'], doorId: 'door_gnd_bath' },
    { id: 'wp_gnd_garage', x: 11.2, y: 0, z: 0, floor: 0, room: 'Garage', neighbors: ['wp_gnd_sitting'], doorId: 'door_garage_entry' },

    // Stairs: Ground <-> Basement
    { id: 'wp_stair_bsm_top', x: 1.4, y: 0, z: -0.9, floor: 0, room: 'Basement Stairs Top', neighbors: ['wp_gnd_hall_mid', 'wp_stair_bsm_bot'] },
    { id: 'wp_stair_bsm_bot', x: 1.4, y: -3.4, z: -8.1, floor: -1, room: 'Basement Landing', neighbors: ['wp_stair_bsm_top', 'wp_bsm_hall_n'] },

    // Basement (Y=-3.4)
    { id: 'wp_bsm_hall_n', x: -1.0, y: -3.4, z: -8.1, floor: -1, room: 'Basement Hall', neighbors: ['wp_stair_bsm_bot', 'wp_bsm_hall_mid'] },
    { id: 'wp_bsm_hall_mid', x: -1.4, y: -3.4, z: -4.5, floor: -1, room: 'Basement Hall', neighbors: ['wp_bsm_hall_n', 'wp_bsm_boiler', 'wp_bsm_storage'] },
    { id: 'wp_bsm_boiler', x: -6.2, y: -3.4, z: -4.5, floor: -1, room: 'Boiler Room', neighbors: ['wp_bsm_hall_mid'], doorId: 'door_bsm_boiler' },
    { id: 'wp_bsm_storage', x: 6.5, y: -3.4, z: -4.5, floor: -1, room: 'Cellar Storage', neighbors: ['wp_bsm_hall_mid', 'wp_bsm_cage'], doorId: 'door_bsm_storage' },
    { id: 'wp_bsm_cage', x: 6.8, y: -3.4, z: 3.0, floor: -1, room: 'Cellar Alcove', neighbors: ['wp_bsm_storage'] },

    // Stairs: Ground <-> First
    { id: 'wp_stair_f1_bot', x: -1.4, y: 0, z: -0.9, floor: 0, room: 'Main Stairs Bot', neighbors: ['wp_gnd_hall_mid', 'wp_stair_f1_top'] },
    { id: 'wp_stair_f1_top', x: -1.4, y: 3.6, z: -8.1, floor: 1, room: '1F Landing', neighbors: ['wp_stair_f1_bot', 'wp_f1_hall_n'] },

    // First Floor (Y=3.6)
    { id: 'wp_f1_hall_n', x: 1.4, y: 3.6, z: -8.1, floor: 1, room: '1F Hall North', neighbors: ['wp_stair_f1_top', 'wp_f1_hall_ne', 'wp_f1_bath'] },
    { id: 'wp_f1_hall_ne', x: 3.0, y: 3.6, z: -3.5, floor: 1, room: '1F Hall East', neighbors: ['wp_f1_hall_n', 'wp_f1_hall_mid', 'wp_f1_hall_se'] },
    { id: 'wp_f1_hall_se', x: 3.0, y: 3.6, z: 5.5, floor: 1, room: '1F Hall SE', neighbors: ['wp_f1_hall_ne', 'wp_f1_hall_s', 'wp_f1_master'] },
    { id: 'wp_f1_hall_mid', x: -1.0, y: 3.6, z: -4.5, floor: 1, room: '1F Hall Mid', neighbors: ['wp_f1_hall_ne', 'wp_f1_hall_s', 'wp_f1_study', 'wp_stair_f2_bot'] },
    { id: 'wp_f1_hall_s', x: -1.4, y: 3.6, z: 2.5, floor: 1, room: '1F Hall South', neighbors: ['wp_f1_hall_mid', 'wp_f1_hall_se', 'wp_f1_start'] },
    { id: 'wp_f1_start', x: -5.8, y: 3.6, z: 2.5, floor: 1, room: 'Bedroom 1', neighbors: ['wp_f1_hall_s'], doorId: 'door_f1_start' },
    { id: 'wp_f1_study', x: -5.2, y: 3.6, z: -4.5, floor: 1, room: 'Study', neighbors: ['wp_f1_hall_mid'], doorId: 'door_f1_study' },
    { id: 'wp_f1_master', x: 6.2, y: 3.6, z: 2.5, floor: 1, room: 'Master Bedroom', neighbors: ['wp_f1_hall_se'], doorId: 'door_f1_master' },
    { id: 'wp_f1_bath', x: 6.0, y: 3.6, z: -6.5, floor: 1, room: '1F Bathroom', neighbors: ['wp_f1_hall_n'], doorId: 'door_f1_bath' },

    // Stairs: First <-> Second
    { id: 'wp_stair_f2_bot', x: 1.4, y: 3.6, z: -2.2, floor: 1, room: '2F Stairs Bot', neighbors: ['wp_f1_hall_mid', 'wp_stair_f2_top'] },
    { id: 'wp_stair_f2_top', x: 1.4, y: 7.2, z: 5.5, floor: 2, room: '2F Landing', neighbors: ['wp_stair_f2_bot', 'wp_f2_hall_s', 'wp_f2_hall_se'] },

    // Second Floor (Y=7.2)
    { id: 'wp_f2_hall_s', x: -1.2, y: 7.2, z: 5.5, floor: 2, room: '2F Hall South', neighbors: ['wp_stair_f2_top', 'wp_f2_hall_mid', 'wp_f2_guest'] },
    { id: 'wp_f2_hall_se', x: 3.1, y: 7.2, z: 5.5, floor: 2, room: '2F Hall SE', neighbors: ['wp_stair_f2_top', 'wp_f2_hall_ne', 'wp_f2_bath'] },
    { id: 'wp_f2_hall_ne', x: 3.1, y: 7.2, z: -4.5, floor: 2, room: '2F Hall NE', neighbors: ['wp_f2_hall_se', 'wp_f2_hall_n', 'wp_f2_nursery'] },
    { id: 'wp_f2_hall_mid', x: -1.2, y: 7.2, z: -0.5, floor: 2, room: '2F Hall Mid', neighbors: ['wp_f2_hall_s', 'wp_f2_hall_n', 'wp_stair_attic_bot'] },
    { id: 'wp_f2_hall_n', x: -1.0, y: 7.2, z: -4.5, floor: 2, room: '2F Hall North', neighbors: ['wp_f2_hall_mid', 'wp_f2_hall_ne', 'wp_f2_storage'] },
    { id: 'wp_f2_guest', x: -5.8, y: 7.2, z: 2.5, floor: 2, room: 'Guest Bedroom', neighbors: ['wp_f2_hall_s'], doorId: 'door_f2_guest' },
    { id: 'wp_f2_storage', x: -5.8, y: 7.2, z: -4.5, floor: 2, room: 'Storage Room', neighbors: ['wp_f2_hall_n'], doorId: 'door_f2_storage' },
    { id: 'wp_f2_nursery', x: 6.0, y: 7.2, z: -4.5, floor: 2, room: 'Nursery', neighbors: ['wp_f2_hall_ne'], doorId: 'door_f2_nursery' },
    { id: 'wp_f2_bath', x: 6.0, y: 7.2, z: 2.5, floor: 2, room: 'Linen Room', neighbors: ['wp_f2_hall_se'], doorId: 'door_f2_bath' },

    // Stairs: Second <-> Attic
    { id: 'wp_stair_attic_bot', x: -1.4, y: 7.2, z: -0.9, floor: 2, room: 'Attic Stairs Bot', neighbors: ['wp_f2_hall_mid', 'wp_stair_attic_top'] },
    { id: 'wp_stair_attic_top', x: -1.4, y: 10.6, z: -8.1, floor: 3, room: 'Attic Landing', neighbors: ['wp_stair_attic_bot', 'wp_attic_mid'] },

    // Attic (Y=10.6)
    { id: 'wp_attic_mid', x: 2.2, y: 10.6, z: -4.5, floor: 3, room: 'Attic', neighbors: ['wp_stair_attic_top', 'wp_attic_s'] },
    { id: 'wp_attic_s', x: 1.5, y: 10.6, z: 2.0, floor: 3, room: 'Attic South', neighbors: ['wp_attic_mid'] },
  ];

  return {
    floorSlabs,
    stairRamps,
    wallBoxes,
    doors,
    containers,
    hidingSpots,
    bearTraps,
    worldItems,
    waypoints,
  };
}
