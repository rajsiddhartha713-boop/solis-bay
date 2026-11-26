import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  headGroup: THREE.Group;
  jaw: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  updateAnimation: (
    time: number,
    dt: number,
    isMoving: boolean,
    isRunning: boolean,
    alertness: number,
  ) => void;
}

function sculptCraniumGeometry(): THREE.BufferGeometry {
  // Sculpt an anatomically proportioned elderly human cranium & gaunt jaw from a subdivided sphere
  const geo = new THREE.SphereGeometry(0.115, 28, 24);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Elongate vertically into realistic skull/face proportions
    v.y *= 1.24;
    // Slightly narrow temples, elongate front-to-back
    v.x *= 0.88;
    v.z *= 1.04;

    // Front of face is -Z (character faces -Z in Three.js)
    const isFront = v.z < 0;
    if (isFront) {
      // Narrow gaunt lower jaw & cheekbones
      if (v.y < -0.02) {
        const jawT = Math.min(1, (-0.02 - v.y) / 0.12);
        v.x *= 1 - jawT * 0.34;
        v.z -= jawT * 0.012; // Slight jutting chin
      }
      // Sunken eye socket depressions (around y = 0.02, x = ±0.036, z < -0.06)
      for (const ex of [-0.036, 0.036]) {
        const dEye = Math.hypot(v.x - ex, v.y - 0.022);
        if (dEye < 0.032) {
          const indent = (1 - dEye / 0.032) * 0.024;
          v.z += indent;
        }
      }
      // Prominent gaunt cheekbones
      for (const cx of [-0.055, 0.055]) {
        const dCheek = Math.hypot(v.x - cx, v.y + 0.015);
        if (dCheek < 0.032) {
          v.z -= (1 - dCheek / 0.032) * 0.012;
        }
      }
      // Hollowed cheeks below cheekbones
      for (const hx of [-0.048, 0.048]) {
        const dHollow = Math.hypot(v.x - hx, v.y + 0.05);
        if (dHollow < 0.03) {
          v.z += (1 - dHollow / 0.03) * 0.016;
        }
      }
      // Pronounced brow ridge
      if (v.y > 0.042 && v.y < 0.068 && Math.abs(v.x) < 0.068) {
        v.z -= 0.011;
      }
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function sculptNightgownLathe(): THREE.BufferGeometry {
  // Organic draped profile from shoulders down to tattered ankle hem
  const pts = [
    new THREE.Vector2(0.18, 0.0),   // Hem flare
    new THREE.Vector2(0.21, 0.25),
    new THREE.Vector2(0.19, 0.55),
    new THREE.Vector2(0.16, 0.85),  // Waist taper
    new THREE.Vector2(0.175, 1.05), // Ribcage
    new THREE.Vector2(0.19, 1.24),  // Bust/shoulders
    new THREE.Vector2(0.08, 1.32),  // Collarbone neckline
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.attributes.position;
  // Add subtle cloth folds and slight forward/back flattening for realistic human torso
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const fold = Math.sin(angle * 7 + y * 2.5) * 0.012 * (1 - y / 1.4);
    const rScale = 1 + fold * 4;
    pos.setXYZ(i, x * rScale * 1.08, y, z * rScale * 0.78);
  }
  geo.computeVertexNormals();
  return geo;
}

function createLimbSegment(rTop: number, rBot: number, len: number, radial = 12): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, radial, 4);
  // Shift pivot to top joint so rotation swings naturally from shoulder/elbow/hip/knee
  geo.translate(0, -len / 2, 0);
  return geo;
}

function createBonyHand(skinMat: THREE.Material): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), skinMat);
  palm.scale.set(0.85, 1.25, 0.45);
  palm.position.y = -0.04;
  hand.add(palm);

  const fingerGeo = new THREE.CylinderGeometry(0.006, 0.004, 0.072, 6);
  fingerGeo.translate(0, -0.036, 0);
  for (let f = 0; f < 4; f++) {
    const finger = new THREE.Mesh(fingerGeo, skinMat);
    finger.position.set(-0.021 + f * 0.014, -0.068, 0);
    finger.rotation.x = -0.35 - (f % 2) * 0.12;
    hand.add(finger);
  }
  const thumb = new THREE.Mesh(fingerGeo, skinMat);
  thumb.scale.set(1.1, 0.75, 1.1);
  thumb.position.set(0.028, -0.042, -0.01);
  thumb.rotation.set(-0.25, 0, -0.5);
  hand.add(thumb);
  return hand;
}

export function createHorrorCharacter(textures: ProceduralTextureSet): CharacterRig {
  const root = new THREE.Group();
  root.name = 'MotherCharacter';

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({
    map: textures.elderlySkinMap,
    bumpMap: textures.elderlySkinBump,
    bumpScale: 0.008,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.02,
  });

  const gownMat = new THREE.MeshStandardMaterial({
    map: textures.nightgownMap,
    bumpMap: textures.nightgownBump,
    bumpScale: 0.015,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x6b6c6e,
    roughness: 0.88,
    metalness: 0.05,
  });

  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8d2c5,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x2c3638,
    emissive: 0x161c1d,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050506 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0x9c9274, roughness: 0.45 });

  // Contact shadow disc
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 24),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  root.add(shadowPlane);

  // Pelvis / Skirt anchor
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.85;
  root.add(pelvis);

  // Gown skirt + torso draped over pelvis (bottom hem near y = 0.12)
  const gownMesh = new THREE.Mesh(sculptNightgownLathe(), gownMat);
  gownMesh.position.y = -0.73;
  gownMesh.castShadow = true;
  gownMesh.receiveShadow = true;
  pelvis.add(gownMesh);

  // Legs (visible beneath tattered hem)
  const thighGeo = createLimbSegment(0.062, 0.044, 0.39);
  const shinGeo = createLimbSegment(0.042, 0.03, 0.41);
  const footGeo = new THREE.CapsuleGeometry(0.032, 0.11, 6, 10);
  footGeo.rotateX(Math.PI / 2);

  const legL = new THREE.Group();
  legL.position.set(-0.09, -0.02, 0);
  pelvis.add(legL);
  legL.add(new THREE.Mesh(thighGeo, skinMat));
  const shinL = new THREE.Group();
  shinL.position.y = -0.39;
  legL.add(shinL);
  shinL.add(new THREE.Mesh(shinGeo, skinMat));
  const footL = new THREE.Mesh(footGeo, skinMat);
  footL.position.set(0, -0.41, -0.04);
  shinL.add(footL);

  const legR = new THREE.Group();
  legR.position.set(0.09, -0.02, 0);
  pelvis.add(legR);
  legR.add(new THREE.Mesh(thighGeo, skinMat));
  const shinR = new THREE.Group();
  shinR.position.y = -0.39;
  legR.add(shinR);
  shinR.add(new THREE.Mesh(shinGeo, skinMat));
  const footR = new THREE.Mesh(footGeo, skinMat);
  footR.position.set(0, -0.41, -0.04);
  shinR.add(footR);

  // Hunched Upper Spine
  const spine = new THREE.Group();
  spine.position.set(0, 0.2, 0);
  spine.rotation.x = 0.22; // Creepy hunched posture
  pelvis.add(spine);

  // Collarbone & Frail Neck
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.056, 0.14, 12),
    skinMat,
  );
  neckMesh.position.set(0, 0.42, -0.015);
  neckMesh.rotation.x = 0.25;
  spine.add(neckMesh);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.51, -0.035);
  headGroup.rotation.x = -0.15; // Eyes peer forward under brow despite hunch
  spine.add(headGroup);

  const cranium = new THREE.Mesh(sculptCraniumGeometry(), skinMat);
  cranium.castShadow = true;
  // Rotate cranium UV so U=0.5 (face details) aligns cleanly with -Z front
  cranium.rotation.y = Math.PI / 2;
  headGroup.add(cranium);

  // Sculpted Nose Bridge
  const noseGeo = new THREE.ConeGeometry(0.016, 0.055, 8);
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, 0.005, -0.122);
  nose.rotation.x = -Math.PI * 0.42;
  headGroup.add(nose);

  // Deep Sunken Eyes (Wet Sclera + Eerie Iris + Pinpoint Pupil)
  for (const side of [-1, 1]) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.036, 0.024, -0.094);
    headGroup.add(eyeSocket);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.016, 14, 12), eyeWhiteMat);
    eyeSocket.add(eyeball);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 10), irisMat);
    iris.position.z = -0.011;
    iris.scale.z = 0.45;
    eyeSocket.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), pupilMat);
    pupil.position.z = -0.0145;
    pupil.scale.z = 0.3;
    eyeSocket.add(pupil);
  }

  // Articulated Jaw & Unnatural Grinning Mouth with Uneven Stained Teeth
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.045, -0.02);
  headGroup.add(jaw);

  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x160606 }),
  );
  mouthCavity.scale.set(1.1, 0.42, 0.55);
  mouthCavity.position.set(0, -0.008, -0.075);
  jaw.add(mouthCavity);

  // Upper & lower teeth
  for (let t = -3; t <= 3; t++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.012, 0.006), teethMat);
    tooth.position.set(t * 0.0085, 0.002, -0.095 + Math.abs(t) * 0.003);
    tooth.rotation.z = (t % 2 === 0 ? 1 : -1) * 0.08;
    jaw.add(tooth);
  }

  // Messy Wispy Grey Hair (Layered Scalp + 22 Organic Tube Strands)
  const scalpCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.119, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  scalpCap.scale.set(0.92, 1.22, 1.06);
  scalpCap.position.set(0, 0.01, 0.012);
  scalpCap.rotation.x = 0.25;
  headGroup.add(scalpCap);

  for (let s = 0; s < 22; s++) {
    const angle = (s / 22) * Math.PI * 2;
    // Leave front face mostly clear except a few creepy forehead wisps
    const isFront = Math.sin(angle) < -0.55;
    const r = 0.105;
    const sx = Math.cos(angle) * r * 0.9;
    const sz = Math.sin(angle) * r * 1.0;
    const len = isFront ? 0.12 + (s % 3) * 0.03 : 0.24 + (s % 4) * 0.045;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.85, 0.11, sz * 0.85),
      new THREE.Vector3(sx * 1.12, 0.02, sz * 1.12),
      new THREE.Vector3(sx * 1.18 + Math.sin(s * 2.1) * 0.025, -len * 0.55, sz * 1.15),
      new THREE.Vector3(sx * 1.05 + Math.cos(s * 1.7) * 0.03, -len, sz * 1.1),
    ]);
    const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, isFront ? 0.007 : 0.013, 5, false), hairMat);
    headGroup.add(strand);
  }

  // Arms (Natural sloped frail shoulders -> Tapered sleeves -> Forearm -> Bony Clawed Hand)
  const shoulderGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const upperArmGeo = createLimbSegment(0.04, 0.031, 0.29);
  const sleeveGeo = createLimbSegment(0.048, 0.056, 0.23);
  const forearmGeo = createLimbSegment(0.029, 0.021, 0.27);

  const armL = new THREE.Group();
  armL.position.set(-0.155, 0.34, 0);
  armL.rotation.z = -0.11;
  spine.add(armL);
  armL.add(new THREE.Mesh(shoulderGeo, gownMat));
  armL.add(new THREE.Mesh(upperArmGeo, skinMat));
  armL.add(new THREE.Mesh(sleeveGeo, gownMat));
  const forearmL = new THREE.Group();
  forearmL.position.y = -0.29;
  armL.add(forearmL);
  forearmL.add(new THREE.Mesh(forearmGeo, skinMat));
  const handL = createBonyHand(skinMat);
  handL.position.y = -0.27;
  forearmL.add(handL);

  const armR = new THREE.Group();
  armR.position.set(0.155, 0.34, 0);
  armR.rotation.z = 0.11;
  spine.add(armR);
  armR.add(new THREE.Mesh(shoulderGeo, gownMat));
  armR.add(new THREE.Mesh(upperArmGeo, skinMat));
  armR.add(new THREE.Mesh(sleeveGeo, gownMat));
  const forearmR = new THREE.Group();
  forearmR.position.y = -0.29;
  armR.add(forearmR);
  forearmR.add(new THREE.Mesh(forearmGeo, skinMat));
  const handR = createBonyHand(skinMat);
  handR.position.y = -0.27;
  forearmR.add(handR);

  let gaitPhase = 0;

  const updateAnimation = (
    time: number,
    dt: number,
    isMoving: boolean,
    isRunning: boolean,
    alertness: number,
  ) => {
    const rate = isRunning ? 10.5 : isMoving ? 5.8 : 1.8;
    gaitPhase += dt * rate;

    if (isMoving) {
      const swing = isRunning ? 0.68 : 0.42;
      const limp = Math.sin(gaitPhase) * 0.06;
      legL.rotation.x = Math.sin(gaitPhase) * swing;
      shinL.rotation.x = Math.max(0, -Math.cos(gaitPhase) * 0.65);
      legR.rotation.x = -Math.sin(gaitPhase) * swing;
      shinR.rotation.x = Math.max(0, Math.cos(gaitPhase) * 0.65);

      pelvis.position.y = 0.85 + Math.abs(Math.sin(gaitPhase)) * (isRunning ? 0.055 : 0.025);
      pelvis.rotation.z = limp;

      if (isRunning) {
        // Reaching clawed lunge posture while chasing!
        spine.rotation.x = 0.38;
        armL.rotation.x = 1.05 + Math.sin(gaitPhase + 0.5) * 0.32;
        forearmL.rotation.x = 0.45;
        armR.rotation.x = 1.05 - Math.sin(gaitPhase + 0.5) * 0.32;
        forearmR.rotation.x = 0.45;
        jaw.rotation.x = 0.25 + Math.sin(time * 12) * 0.06; // Wide screaming grin
      } else {
        spine.rotation.x = 0.22 + Math.sin(gaitPhase * 2) * 0.03;
        armL.rotation.x = -Math.sin(gaitPhase) * 0.32 + 0.18;
        forearmL.rotation.x = 0.42;
        armR.rotation.x = Math.sin(gaitPhase) * 0.32 + 0.18;
        forearmR.rotation.x = 0.42;
        jaw.rotation.x = 0.04 + alertness * 0.12;
      }
    } else {
      // Creepy idle breathing + unsettling head twitch
      const breath = Math.sin(time * 1.9);
      pelvis.position.y = 0.85 + breath * 0.008;
      pelvis.rotation.z = 0;
      legL.rotation.x *= 0.85;
      legR.rotation.x *= 0.85;
      shinL.rotation.x *= 0.85;
      shinR.rotation.x *= 0.85;
      spine.rotation.x = 0.22 + breath * 0.025;
      armL.rotation.x = 0.18 + breath * 0.04;
      armR.rotation.x = 0.18 - breath * 0.04;
      forearmL.rotation.x = 0.42;
      forearmR.rotation.x = 0.42;
      jaw.rotation.x = 0.05 + Math.max(0, Math.sin(time * 0.7)) * 0.08;
    }

    // Subtle unnatural head tilt & occasional twitch
    const twitch = Math.sin(time * 17.3) > 0.96 ? (Math.sin(time * 53) * 0.22) : 0;
    headGroup.rotation.z = Math.sin(time * 0.85) * 0.11 + twitch;
    headGroup.rotation.y = Math.sin(time * 0.55) * 0.08;
  };

  return {
    root,
    pelvis,
    spine,
    headGroup,
    jaw,
    armL,
    forearmL,
    armR,
    forearmR,
    legL,
    shinL,
    legR,
    shinR,
    updateAnimation,
  };
}
