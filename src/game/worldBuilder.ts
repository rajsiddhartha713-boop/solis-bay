import * as THREE from 'three';
import type { HouseBlueprint } from './houseLayout';
import type { ProceduralTextureSet } from './textures';
import type { ItemId } from './types';

export interface WorldVisualHandles {
  root: THREE.Group;
  doorMeshes: Map<string, { pivot: THREE.Group; axis: 'x' | 'z'; isShutter?: boolean; isBookcase?: boolean; isBoards?: boolean }>;
  containerMeshes: Map<string, { movingPart: THREE.Object3D; kind: 'drawer' | 'cupboard' | 'chest'; itemMesh?: THREE.Object3D }>;
  itemMeshes: Map<string, THREE.Group>;
  trapMeshes: Map<string, { leftJaw: THREE.Mesh; rightJaw: THREE.Mesh }>;
  wellBucketGroup: THREE.Group;
  carGroup: THREE.Group;
  flickerLights: { light: THREE.PointLight; baseIntensity: number; seed: number }[];
  dustParticles: THREE.Points;
  updateVisuals: (time: number) => void;
  dispose: () => void;
}

function createItemVisual(itemId: ItemId, textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89d46, metalness: 0.85, roughness: 0.26 });
  const steelMat = new THREE.MeshStandardMaterial({ map: textures.rustMetalMap, color: 0xb0b5ba, metalness: 0.78, roughness: 0.38 });
  const redPaintMat = new THREE.MeshStandardMaterial({ color: 0x8f2222, metalness: 0.25, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.darkWoodMap, color: 0xffffff, roughness: 0.75 });

  if (itemId.endsWith('_key')) {
    const mat = itemId === 'master_key' || itemId === 'padlock_key' ? brassMat : steelMat;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 16), mat);
    bow.rotation.x = Math.PI / 2;
    bow.position.z = 0.07;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 8), mat);
    shaft.rotation.x = Math.PI / 2;
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.035), mat);
    teeth.position.set(0.018, 0, -0.055);
    g.add(bow, shaft, teeth);
  } else if (itemId === 'bolt_cutters' || itemId === 'crowbar') {
    const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), redPaintMat);
    h1.rotation.z = Math.PI / 2;
    h1.position.y = 0.02;
    const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), redPaintMat);
    h2.rotation.z = Math.PI / 2;
    h2.position.set(0, 0.02, 0.045);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.08), steelMat);
    jaw.position.set(0.22, 0.02, 0.022);
    g.add(h1, h2, jaw);
  } else if (itemId === 'gas_can') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.16), redPaintMat);
    body.position.y = 0.15;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.04), redPaintMat);
    handle.position.set(-0.02, 0.32, 0);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.1, 8), brassMat);
    spout.position.set(0.09, 0.32, 0);
    spout.rotation.z = -0.45;
    g.add(body, handle, spout);
  } else if (itemId === 'vase') {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.06, 0.0),
      new THREE.Vector2(0.095, 0.12),
      new THREE.Vector2(0.045, 0.24),
      new THREE.Vector2(0.065, 0.29),
    ];
    const vaseGeo = new THREE.LatheGeometry(pts, 16);
    const vaseMat = new THREE.MeshPhysicalMaterial({ color: 0x7b8c94, roughness: 0.22, clearcoat: 0.7 });
    g.add(new THREE.Mesh(vaseGeo, vaseMat));
  } else if (itemId === 'bottle') {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.048, 0.0),
      new THREE.Vector2(0.048, 0.16),
      new THREE.Vector2(0.018, 0.22),
      new THREE.Vector2(0.018, 0.29),
    ];
    const bGeo = new THREE.LatheGeometry(pts, 14);
    const bMat = new THREE.MeshPhysicalMaterial({ color: 0x2d4a31, roughness: 0.12, clearcoat: 0.9 });
    g.add(new THREE.Mesh(bGeo, bMat));
  } else if (itemId === 'fuse' || itemId === 'spark_plug') {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.3 }));
    const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10), brassMat);
    cap1.position.y = 0.07;
    const cap2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10), steelMat);
    cap2.position.y = -0.07;
    g.add(cyl, cap1, cap2);
  } else {
    // Cranks & Screwdriver
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), steelMat);
    shaft.rotation.z = Math.PI / 2;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.12, 10), woodMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.x = -0.14;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), brassMat);
    arm.position.set(0.12, 0.05, 0);
    g.add(shaft, grip, arm);
  }

  // Subtle interactive rim glow ring beneath pickup
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.14, 16),
    new THREE.MeshBasicMaterial({ color: 0xd9b36c, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.015;
  g.add(glowRing);
  return g;
}

export function buildHorrorWorld(
  blueprint: HouseBlueprint,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): WorldVisualHandles {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // Shared PBR Materials
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.wallpaperMap,
      bumpMap: textures.wallpaperBump,
      bumpScale: 0.025,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  const stoneWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.concreteMap,
      bumpMap: textures.concreteBump,
      bumpScale: 0.035,
      color: 0xd0d4d8,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );
  const woodFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodFloorMap,
      bumpMap: textures.woodFloorBump,
      bumpScale: 0.022,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.05,
    }),
  );
  const concreteFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.concreteMap,
      bumpMap: textures.concreteBump,
      bumpScale: 0.03,
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.05,
    }),
  );
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassMap,
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.darkWoodMap,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.06,
    }),
  );
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e1b18,
      roughness: 0.95,
    }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29a48,
      metalness: 0.85,
      roughness: 0.28,
    }),
  );
  const rustMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rustMetalMap,
      color: 0xffffff,
      metalness: 0.65,
      roughness: 0.55,
    }),
  );
  const mattressMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.nightgownMap,
      color: 0x8f887d,
      roughness: 0.94,
    }),
  );

  // 1. Floor Slabs & Ceilings
  for (const s of blueprint.floorSlabs) {
    const w = s.maxX - s.minX;
    const d = s.maxZ - s.minZ;
    const geo = trackGeo(new THREE.BoxGeometry(w, 0.16, d));
    const mat =
      s.material === 'grass'
        ? grassMat
        : s.material === 'concrete'
          ? concreteFloorMat
          : woodFloorMat;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((s.minX + s.maxX) / 2, s.y - 0.08, (s.minZ + s.maxZ) / 2);
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Extended infinite moonlit forest ground outside the yard so outdoor world never ends in a void
  const outerGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(180, 180)), grassMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(0, -0.02, -10);
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Exterior House Facade Roof (Angled Victorian Gable over Attic)
  const roofLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.25, 17)), darkWoodMat);
  roofLeft.position.set(-4.3, 13.4, -1);
  roofLeft.rotation.z = 0.52;
  root.add(roofLeft);
  const roofRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.25, 17)), darkWoodMat);
  roofRight.position.set(4.3, 13.4, -1);
  roofRight.rotation.z = -0.52;
  root.add(roofRight);
  const garageRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.25, 10.6)), darkWoodMat);
  garageRoof.position.set(14, 3.55, 0);
  root.add(garageRoof);

  // 2. Staircases (Individual stepped treads + stringers + handrails)
  for (const r of blueprint.stairRamps) {
    const steps = 14;
    const dx = r.maxX - r.minX;
    const dz = (r.endZ - r.startZ) / steps;
    const dy = (r.endY - r.startY) / steps;
    const stepGeo = trackGeo(new THREE.BoxGeometry(dx - 0.06, Math.abs(dy) + 0.05, Math.abs(dz) + 0.04));
    for (let i = 0; i < steps; i++) {
      const tread = new THREE.Mesh(stepGeo, darkWoodMat);
      tread.position.set(
        (r.minX + r.maxX) / 2,
        r.startY + dy * (i + 0.5),
        r.startZ + dz * (i + 0.5),
      );
      tread.castShadow = true;
      tread.receiveShadow = true;
      root.add(tread);
    }
  }

  // 3. Structural Walls & Baseboards
  for (const b of blueprint.wallBoxes) {
    if (b.doorId) continue; // Handled by animated door meshes
    const w = b.maxX - b.minX;
    const h = b.maxY - b.minY;
    const d = b.maxZ - b.minZ;
    if (w <= 0.01 || h <= 0.01 || d <= 0.01) continue;

    const isBasement = b.minY < -1.0;
    const isFence = b.id.startsWith('yard_') || b.id.startsWith('shed_');
    const isFurn = b.id.startsWith('furn_');
    if (isFurn) continue; // Composite furniture built below

    const mat = isBasement ? stoneWallMat : isFence ? darkWoodMat : wallMat;
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, (b.minZ + b.maxZ) / 2);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Interior trim baseboard along bottom of house walls
    if (!isFence && h > 2.0 && !b.id.includes('_TOP')) {
      const trim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.03, 0.14, d + 0.03)),
        darkWoodMat,
      );
      trim.position.set((b.minX + b.maxX) / 2, b.minY + 0.07, (b.minZ + b.maxZ) / 2);
      root.add(trim);
    }
  }

  // 4. Composite Animated Doors, Secret Bookcase & Barricaded Boards
  const doorMeshes = new Map<string, { pivot: THREE.Group; axis: 'x' | 'z'; isShutter?: boolean; isBookcase?: boolean; isBoards?: boolean }>();
  for (const d of blueprint.doors) {
    const pivot = new THREE.Group();
    const halfW = d.width / 2;

    if (d.axis === 'x') {
      pivot.position.set(d.x - halfW, d.y, d.z);
    } else {
      pivot.position.set(d.x, d.y, d.z - halfW);
    }

    if (d.id === 'door_garage_shutter') {
      const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, d.height, d.width)), rustMat);
      panel.position.set(0, d.height / 2, halfW);
      pivot.add(panel);
      doorMeshes.set(d.id, { pivot, axis: d.axis, isShutter: true });
    } else if (d.isSecretBookcase) {
      const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, d.height - 0.08, d.width)), darkWoodMat);
      shelf.position.set(0, d.height / 2, halfW);
      pivot.add(shelf);
      // Colored book spines including odd red trigger book
      for (let b = 0; b < 8; b++) {
        const book = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.22, 0.24, 0.08)),
          trackMat(new THREE.MeshStandardMaterial({ color: b === 3 ? 0x8f1d1d : 0x3b2f26, roughness: 0.85 })),
        );
        book.position.set(0.1, 1.35, 0.2 + b * 0.12);
        pivot.add(book);
      }
      doorMeshes.set(d.id, { pivot, axis: d.axis, isBookcase: true });
    } else if (d.isBoardedSecret) {
      for (let p = 0; p < 4; p++) {
        const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(d.width + 0.1, 0.18, 0.08)), darkWoodMat);
        plank.position.set(halfW, 0.45 + p * 0.48, 0);
        plank.rotation.z = (p % 2 === 0 ? 1 : -1) * 0.06;
        pivot.add(plank);
      }
      doorMeshes.set(d.id, { pivot, axis: d.axis, isBoards: true });
    } else {
      // Realistic panelled wooden door + trim stiles + brass handle plate
      const leafW = d.axis === 'x' ? d.width : 0.07;
      const leafD = d.axis === 'x' ? 0.07 : d.width;
      const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(leafW, d.height - 0.04, leafD)), darkWoodMat);
      if (d.axis === 'x') leaf.position.set(halfW, d.height / 2, 0);
      else leaf.position.set(0, d.height / 2, halfW);
      leaf.castShadow = !isSoftwareGl;
      pivot.add(leaf);

      // Raised Victorian door panel trim
      for (const py of [0.62, 1.55]) {
        const panelW = d.axis === 'x' ? d.width * 0.68 : 0.095;
        const panelD = d.axis === 'x' ? 0.095 : d.width * 0.68;
        const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(panelW, 0.72, panelD)), darkWoodMat);
        if (d.axis === 'x') panel.position.set(halfW, py, 0);
        else panel.position.set(0, py, halfW);
        pivot.add(panel);
      }

      // Door handle on both sides
      const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 8)), brassMat);
      const knobBack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 8)), brassMat);
      if (d.axis === 'x') {
        knob.position.set(d.width - 0.18, 1.05, 0.055);
        knobBack.position.set(d.width - 0.18, 1.05, -0.055);
      } else {
        knob.position.set(0.055, 1.05, d.width - 0.18);
        knobBack.position.set(-0.055, 1.05, d.width - 0.18);
      }
      pivot.add(knob, knobBack);

      doorMeshes.set(d.id, { pivot, axis: d.axis });
    }
    root.add(pivot);
  }

  // 5. Containers (Dressers, Drawers, Attic Chest, Cupboards)
  const containerMeshes = new Map<string, { movingPart: THREE.Object3D; kind: 'drawer' | 'cupboard' | 'chest'; itemMesh?: THREE.Object3D }>();
  for (const c of blueprint.containers) {
    const group = new THREE.Group();
    group.position.set(c.x, c.y, c.z);
    group.rotation.y = c.rotY;

    if (c.kind === 'chest') {
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.55, 0.65)), darkWoodMat);
      box.position.y = 0.275;
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.55, -0.32);
      const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.12, 0.66)), darkWoodMat);
      lid.position.set(0, 0.06, 0.32);
      const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.04)), brassMat);
      clasp.position.set(0, 0.02, 0.65);
      lidPivot.add(lid, clasp);
      group.add(box, lidPivot);

      let itemMesh: THREE.Object3D | undefined;
      if (c.itemInside) {
        itemMesh = createItemVisual(c.itemInside, textures);
        itemMesh.position.set(0, 0.45, 0);
        group.add(itemMesh);
      }
      containerMeshes.set(c.id, { movingPart: lidPivot, kind: 'chest', itemMesh });
    } else {
      // Dresser / Nightstand / Cupboard body with sliding drawer
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.85, 0.58)), darkWoodMat);
      body.position.y = 0.425;
      const drawer = new THREE.Group();
      drawer.position.set(0, 0.65, 0.04);
      const front = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.22, 0.52)), darkWoodMat);
      const pull = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8)), brassMat);
      pull.rotation.z = Math.PI / 2;
      pull.position.set(0, 0, 0.28);
      drawer.add(front, pull);

      let itemMesh: THREE.Object3D | undefined;
      if (c.itemInside) {
        itemMesh = createItemVisual(c.itemInside, textures);
        itemMesh.position.set(0, 0.02, 0.1);
        drawer.add(itemMesh);
      }
      group.add(body, drawer);
      containerMeshes.set(c.id, { movingPart: drawer, kind: c.kind, itemMesh });
    }
    root.add(group);
  }

  // 6. Hiding Spots (Composite Wardrobes & Beds)
  for (const h of blueprint.hidingSpots) {
    const g = new THREE.Group();
    g.position.set(h.x, h.y, h.z);
    if (h.kind === 'wardrobe') {
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 2.15, 1.15)), darkWoodMat);
      back.position.y = 1.075;
      const trimTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.12, 1.25)), darkWoodMat);
      trimTop.position.y = 2.15;
      const handle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 8, 8)), brassMat);
      handle.position.set(h.x < 0 ? 0.44 : -0.44, 1.05, 0.15);
      g.add(back, trimTop, handle);
    } else {
      // Composite Bed (4 corner posts, headboard, raised frame so you can hide underneath, mattress, pillow)
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.14, 2.05)), darkWoodMat);
      frame.position.y = 0.48;
      const mattress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.22, 1.96)), mattressMat);
      mattress.position.y = 0.66;
      const headboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.15, 0.12)), darkWoodMat);
      headboard.position.set(0, 0.575, -0.98);
      g.add(frame, mattress, headboard);
      for (const lx of [-0.65, 0.65]) {
        for (const lz of [-0.95, 0.95]) {
          const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.035, 0.48, 8)), darkWoodMat);
          leg.position.set(lx, 0.24, lz);
          g.add(leg);
        }
      }
    }
    root.add(g);
  }

  // 7. Key Environmental Hero Props & Furniture
  // Dining Table + Chairs (Ground Dining Room)
  const diningGroup = new THREE.Group();
  diningGroup.position.set(-6.7, 0, 3.5);
  const tableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.1, 2.8)), darkWoodMat);
  tableTop.position.y = 0.82;
  diningGroup.add(tableTop);
  for (const lx of [-0.75, 0.75]) {
    for (const lz of [-1.2, 1.2]) {
      const tLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.04, 0.82, 8)), darkWoodMat);
      tLeg.position.set(lx, 0.41, lz);
      diningGroup.add(tLeg);
    }
  }
  root.add(diningGroup);

  // Foyer Red Tattered Runner Rug (offset Y >= 0.02 so zero Z-fighting)
  const rugMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x471515, roughness: 0.95 }));
  const foyerRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.02, 7.5)), rugMat);
  foyerRug.position.set(-0.2, 0.025, 2.8);
  root.add(foyerRug);

  // Foyer Security Breaker Panel (X: 1.8, Y: 1.4, Z: 6.8)
  const breaker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.62, 0.14)), rustMat);
  breaker.position.set(1.8, 1.4, 6.82);
  root.add(breaker);

  // Garage Composite 1980s Sedan (3-12 parts, varied roughness/metalness)
  const carGroup = new THREE.Group();
  carGroup.position.set(14.2, 0, 0);
  const carPaintMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x3b444b, metalness: 0.65, roughness: 0.35, clearcoat: 0.6 }));
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.9 }));
  const glassMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x202b33, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.72 }));

  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.65, 1.85)), carPaintMat);
  chassis.position.y = 0.62;
  const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 0.58, 1.55)), carPaintMat);
  cabin.position.set(-0.25, 1.2, 0);
  const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.44, 1.58)), glassMat);
  windshield.position.set(-0.25, 1.2, 0);
  const bumperF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.2, 1.9)), rustMat);
  bumperF.position.set(1.92, 0.4, 0);
  carGroup.add(chassis, cabin, windshield, bumperF);
  for (const wx of [-1.2, 1.2]) {
    for (const wz of [-0.9, 0.9]) {
      const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.22, 16)), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.35, wz);
      carGroup.add(wheel);
    }
  }
  root.add(carGroup);

  // Backyard Stone Well + Raising Bucket
  const wellGroup = new THREE.Group();
  wellGroup.position.set(5.0, 0, -16.0);
  const wellBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 0.95, 1.0, 14, 1, true)), stoneWallMat);
  wellBase.position.y = 0.5;
  const wellRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.85, 0.1, 8, 16)), stoneWallMat);
  wellRim.rotation.x = Math.PI / 2;
  wellRim.position.y = 1.0;
  for (const px of [-0.82, 0.82]) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8)), darkWoodMat);
    post.position.set(px, 1.65, 0);
    wellGroup.add(post);
  }
  const roofBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.12, 0.25)), darkWoodMat);
  roofBeam.position.y = 2.35;
  wellGroup.add(wellBase, wellRim, roofBeam);
  const wellBucketGroup = new THREE.Group();
  wellBucketGroup.position.set(0, -0.5, 0);
  const bucket = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10)), darkWoodMat);
  wellBucketGroup.add(bucket);
  wellGroup.add(wellBucketGroup);
  root.add(wellGroup);

  // Instanced Backyard Forest Trees surrounding the perimeter fence
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 6.5, 7));
  const treeCount = 46;
  const trees = new THREE.InstancedMesh(trunkGeo, darkWoodMat, treeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const dist = 20 + (i % 5) * 4.5;
    dummy.position.set(Math.cos(angle) * dist, 3.25, -6 + Math.sin(angle) * dist);
    const sc = 0.85 + (i % 4) * 0.16;
    dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.18), sc);
    dummy.rotation.z = ((i % 5) - 2) * 0.04;
    dummy.updateMatrix();
    trees.setMatrixAt(i, dummy.matrix);
  }
  trees.computeBoundingSphere();
  root.add(trees);

  // 8. Bear Traps
  const trapMeshes = new Map<string, { leftJaw: THREE.Mesh; rightJaw: THREE.Mesh }>();
  for (const t of blueprint.bearTraps) {
    const tg = new THREE.Group();
    tg.position.set(t.x, t.y + 0.02, t.z);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 0.03, 12)), rustMat);
    const leftJaw = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.02, 6, 12, Math.PI)), rustMat);
    leftJaw.rotation.x = Math.PI / 2;
    const rightJaw = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.02, 6, 12, Math.PI)), rustMat);
    rightJaw.rotation.x = Math.PI / 2;
    rightJaw.rotation.z = Math.PI;
    tg.add(base, leftJaw, rightJaw);
    root.add(tg);
    trapMeshes.set(t.id, { leftJaw, rightJaw });
  }

  // 9. World Pickups
  const itemMeshes = new Map<string, THREE.Group>();
  for (const w of blueprint.worldItems) {
    const mesh = createItemVisual(w.itemId, textures);
    mesh.position.set(w.x, w.y, w.z);
    root.add(mesh);
    itemMeshes.set(w.uid, mesh);
  }

  // 10. Atmospheric Lighting Rig (Warm/Cool contrast + Flickering Tungsten Lamps)
  const hemiLight = new THREE.HemisphereLight(0x3a4d6b, 0x16120e, 0.55);
  root.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0x7c9bc4, 0.85);
  moonLight.position.set(-18, 26, -24);
  moonLight.castShadow = !isSoftwareGl;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 65;
  moonLight.shadow.camera.left = -22;
  moonLight.shadow.camera.right = 22;
  moonLight.shadow.camera.top = 22;
  moonLight.shadow.camera.bottom = -22;
  moonLight.shadow.bias = -0.0005;
  root.add(moonLight);

  const lampLocations: [number, number, number, number][] = [
    [0, 3.05, 4.2, 6.2],      // Ground Foyer chandelier
    [-6.2, 3.05, 3.0, 4.2],   // Ground Dining Room
    [-6.2, 3.05, -4.5, 4.2],  // Ground Kitchen dim bulb
    [6.5, 3.05, 2.0, 4.0],    // Ground Sitting Room
    [0, 6.65, 1.5, 5.4],      // 1st Floor Corridor
    [-6.5, 6.65, 3.5, 4.5],   // 1st Floor Starting Bedroom
    [6.5, 6.65, 3.0, 4.0],    // 1st Floor Master Bedroom
    [0, 10.15, 1.5, 4.8],     // 2nd Floor Corridor
    [-6.2, 10.15, 2.5, 3.8],  // 2nd Floor Guest Bedroom
    [0, -0.45, -4.5, 4.4],    // Basement bare bulb
    [14.0, 3.05, 0, 5.0],     // Garage work lamp
  ];

  const flickerLights: { light: THREE.PointLight; baseIntensity: number; seed: number }[] = [];
  const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd296 }));
  lampLocations.forEach(([lx, ly, lz, intensity], idx) => {
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), bulbMat);
    bulb.position.set(lx, ly, lz);
    root.add(bulb);

    const pt = new THREE.PointLight(0xffb469, intensity, 15.5, 1.25);
    pt.position.set(lx, ly - 0.12, lz);
    root.add(pt);
    flickerLights.push({ light: pt, baseIntensity: intensity, seed: idx * 3.7 + 1.1 });
  });

  // Moonlit Bedroom Window (Starting Room South Wall) + Foyer Framed Portrait
  const moonWindowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x3b587a }));
  const bedWindow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.6, 1.5)), moonWindowMat);
  bedWindow.position.set(-6.5, 5.35, 6.84);
  bedWindow.rotation.y = Math.PI;
  root.add(bedWindow);

  const winFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.76, 1.66, 0.08)), darkWoodMat);
  winFrame.position.set(-6.5, 5.35, 6.86);
  root.add(winFrame);

  // Floating Dust Motes in Air (Zero-GC single Points buffer)
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 20;
    dustPos[i * 3 + 1] = -3 + Math.random() * 15;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xc2bcb0,
      size: 0.045,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  const dustParticles = new THREE.Points(dustGeo, dustMat);
  root.add(dustParticles);

  // Dark aged plaster ceilings placed cleanly below upper floor slabs (avoiding stairwell bays)
  for (const cy of [-0.18, 3.42, 7.02, 10.42]) {
    const ceilW = trackGeo(new THREE.PlaneGeometry(7.6, 16));
    const leftC = new THREE.Mesh(ceilW, ceilingMat);
    leftC.rotation.x = Math.PI / 2;
    leftC.position.set(-6.2, cy, -1);
    root.add(leftC);

    const rightC = new THREE.Mesh(ceilW, ceilingMat);
    rightC.rotation.x = Math.PI / 2;
    rightC.position.set(6.2, cy, -1);
    root.add(rightC);
  }
  // Foyer south ceiling (safe from stairwells)
  for (const cy of [3.42, 7.02]) {
    const foyerCeil = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.8, 8.4)), ceilingMat);
    foyerCeil.rotation.x = Math.PI / 2;
    foyerCeil.position.set(0, cy, 2.8);
    root.add(foyerCeil);
  }

  const updateVisuals = (time: number) => {
    for (const fl of flickerLights) {
      const wave = Math.sin(time * 7.3 + fl.seed) * Math.sin(time * 19.1 + fl.seed * 2);
      const dip = wave > 0.78 ? 0.38 : 1.0;
      fl.light.intensity = fl.baseIntensity * dip;
    }
    dustParticles.rotation.y = time * 0.015;
  };

  return {
    root,
    doorMeshes,
    containerMeshes,
    itemMeshes,
    trapMeshes,
    wellBucketGroup,
    carGroup,
    flickerLights,
    dustParticles,
    updateVisuals,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
