import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialSimulation,
  dropOrThrowHeldItem,
  emitNoise,
  findWaypointPath,
  hasLineOfSight,
  resolveSupportY,
  startNewRun,
  stepSimulation,
  triggerInteraction,
} from './simulation';

const NO_INPUT = {
  forward: 0,
  strafe: 0,
  sprint: false,
  crouch: false,
  yawDelta: 0,
  pitchDelta: 0,
};

test('all house waypoints are reachable from the ground foyer', () => {
  const sim = createInitialSimulation('normal');
  const wps = sim.blueprint.waypoints;
  for (const target of wps) {
    const path = findWaypointPath('wp_gnd_foyer', target.id, wps);
    assert.equal(path[0], 'wp_gnd_foyer', `Path should start at foyer for ${target.id}`);
    assert.equal(path[path.length - 1], target.id, `Should reach ${target.id}`);
  }
});

test('player spawns on open bedroom floor and stays stable with zero input', () => {
  const sim = createInitialSimulation('normal');
  startNewRun(sim, 'normal');
  // Skip day intro
  for (let i = 0; i < 60; i++) stepSimulation(sim, 0.05, NO_INPUT);
  assert.equal(sim.phase, 'playing');
  assert.ok(Math.abs(sim.player.y - 3.6) < 0.05, `Expected floor 3.6, got ${sim.player.y}`);
});

test('stair ramp resolves smooth elevation between ground and first floor', () => {
  const sim = createInitialSimulation('normal');
  const midY = resolveSupportY(-1.4, -4.5, 1.5, sim.blueprint);
  assert.ok(Math.abs(midY - 1.8) < 0.1, `Expected ~1.8m mid-stair height, got ${midY}`);
});

test('closed walls and closed doors block enemy line of sight', () => {
  const sim = createInitialSimulation('normal');
  // Enemy in Ground Hall (0, 0, 2) vs Player inside Dining Room (-6, 0, 3.5) with closed door
  const blocked = hasLineOfSight(0, 1.5, 2, -6, 1.5, 3.5, sim.blueprint);
  assert.equal(blocked, false);

  // Open corridor line of sight inside Foyer
  const clear = hasLineOfSight(0, 1.5, 4.5, 0, 1.5, 1.0, sim.blueprint);
  assert.equal(clear, true);
});

test('throwing decoy alerts and draws Matriarch AI to investigate', () => {
  const sim = createInitialSimulation('normal');
  sim.phase = 'playing';
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.z = 5.0;
  sim.player.heldItem = 'vase';
  sim.enemy.x = -1.2;
  sim.enemy.y = 0;
  sim.enemy.z = -1.0;

  dropOrThrowHeldItem(sim, 5.0);
  assert.equal(sim.player.heldItem, null);

  // Simulate throw flight & impact
  for (let i = 0; i < 40; i++) {
    stepSimulation(sim, 0.04, NO_INPUT);
  }
  assert.ok(
    sim.enemy.aiState === 'INVESTIGATE' || sim.enemy.aiState === 'CHASE',
    `Expected enemy to react to noise, got ${sim.enemy.aiState}`,
  );
});

test('noise emission scales by difficulty and day', () => {
  const sim = createInitialSimulation('nightmare');
  sim.phase = 'playing';
  sim.day = 5;
  sim.enemy.x = 6.0;
  sim.enemy.y = 0;
  sim.enemy.z = 0;
  emitNoise(sim, -6.0, 0, 0, 10.0, 0.8, 'object');
  assert.equal(sim.enemy.aiState, 'INVESTIGATE');
});

test('hiding protects player when unseen and exposes player when seen entering', () => {
  const sim = createInitialSimulation('normal');
  sim.phase = 'playing';
  // Position player in front of starting bedroom wardrobe (-8.8, 3.6, 1.1)
  sim.player.x = -7.4;
  sim.player.y = 3.6;
  sim.player.z = 1.1;
  sim.player.yaw = Math.PI / 2; // Facing West toward wardrobe

  triggerInteraction(sim);
  assert.equal(sim.player.hidingSpotId, 'hide_f1_start_wardrobe');

  // Even if enemy is nearby on same floor without seeing player enter, player stays safe
  sim.enemy.x = -7.8;
  sim.enemy.y = 3.6;
  sim.enemy.z = 1.1;
  sim.enemy.sawPlayerHideSpotId = null;
  stepSimulation(sim, 0.04, NO_INPUT);
  assert.equal(sim.phase, 'playing');

  // If enemy saw player hide, enemy catches player
  sim.enemy.sawPlayerHideSpotId = 'hide_f1_start_wardrobe';
  stepSimulation(sim, 0.04, NO_INPUT);
  assert.equal(sim.phase, 'caught');
});

test('5-day countdown reaches game over after 5th catch', () => {
  const sim = createInitialSimulation('normal');
  startNewRun(sim, 'normal');
  sim.day = 5;
  sim.phase = 'caught';
  sim.caughtTimer = 0.02;
  stepSimulation(sim, 0.05, NO_INPUT);
  assert.equal(sim.phase, 'gameover');
});

test('main door 4-part escape route triggers victory', () => {
  const sim = createInitialSimulation('normal');
  sim.phase = 'playing';
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.z = 5.8;
  sim.player.yaw = Math.PI; // Facing South toward Front Door (0,0,7)

  sim.player.heldItem = 'padlock_key';
  triggerInteraction(sim);
  assert.equal(sim.escapeProgress.mainDoor.padlockRemoved, true);

  sim.player.heldItem = 'bolt_cutters';
  triggerInteraction(sim);
  assert.equal(sim.escapeProgress.mainDoor.chainCut, true);

  // Move to breaker (1.8, 0, 6.8)
  sim.player.x = 1.8;
  sim.player.z = 5.7;
  sim.player.heldItem = 'fuse';
  triggerInteraction(sim);
  assert.equal(sim.escapeProgress.mainDoor.fuseInserted, true);

  // Back to front door with master key
  sim.player.x = 0;
  sim.player.z = 5.8;
  sim.player.heldItem = 'master_key';
  triggerInteraction(sim);
  assert.equal(sim.phase, 'victory');
  assert.equal(sim.victoryRoute, 'main_door');
});

test('garage escape route triggers victory once all 4 steps complete', () => {
  const sim = createInitialSimulation('normal');
  sim.phase = 'playing';
  // Open shutter at (18, 0, 0)
  sim.player.x = 16.8;
  sim.player.y = 0;
  sim.player.z = 0;
  sim.player.yaw = -Math.PI / 2; // Facing East
  sim.player.heldItem = 'garage_crank';
  triggerInteraction(sim);
  assert.equal(sim.escapeProgress.garage.shutterOpened, true);

  // Move to sedan (14.2, 0, 0)
  sim.player.x = 14.2;
  sim.player.z = 2.0;
  sim.player.yaw = 0; // Facing North toward car
  sim.player.heldItem = 'spark_plug';
  triggerInteraction(sim);
  sim.player.heldItem = 'gas_can';
  triggerInteraction(sim);
  sim.player.heldItem = 'car_key';
  triggerInteraction(sim);

  // Drive out!
  triggerInteraction(sim);
  assert.equal(sim.phase, 'victory');
  assert.equal(sim.victoryRoute, 'garage');
});

test('secret basement tunnel escape route triggers victory', () => {
  const sim = createInitialSimulation('normal');
  sim.phase = 'playing';
  sim.player.x = -6.8;
  sim.player.y = -3.4;
  sim.player.z = -1.2;
  sim.player.yaw = Math.PI; // Facing South toward barricaded wall at Z=0

  sim.player.heldItem = 'crowbar';
  triggerInteraction(sim);
  assert.equal(sim.escapeProgress.secretTunnel.boardsRemoved, true);

  // Move to tunnel gate at Z=7
  sim.player.z = 5.6;
  sim.player.heldItem = 'basement_key';
  triggerInteraction(sim);
  assert.equal(sim.phase, 'victory');
  assert.equal(sim.victoryRoute, 'secret_tunnel');
});
