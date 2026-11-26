import * as THREE from 'three';

export interface ProceduralTextureSet {
  wallpaperMap: THREE.CanvasTexture;
  wallpaperBump: THREE.CanvasTexture;
  woodFloorMap: THREE.CanvasTexture;
  woodFloorBump: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  tileMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  darkWoodMap: THREE.CanvasTexture;
  rustMetalMap: THREE.CanvasTexture;
  nightgownMap: THREE.CanvasTexture;
  nightgownBump: THREE.CanvasTexture;
  elderlySkinMap: THREE.CanvasTexture;
  elderlySkinBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTex(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Aged Victorian Damask Wallpaper + Peeling Plaster Bump
  const [wpC, wpCtx] = makeCanvas(512, 512);
  const [wpBC, wpBCtx] = makeCanvas(512, 512);
  const rand1 = seededRand(101);
  wpCtx.fillStyle = '#39332b';
  wpCtx.fillRect(0, 0, 512, 512);
  wpBCtx.fillStyle = '#808080';
  wpBCtx.fillRect(0, 0, 512, 512);

  // Vertical faded stripes + subtle damask diamond motifs
  for (let x = 0; x < 512; x += 64) {
    wpCtx.fillStyle = 'rgba(22, 18, 15, 0.25)';
    wpCtx.fillRect(x, 0, 26, 512);
    for (let y = 0; y < 512; y += 64) {
      wpCtx.strokeStyle = 'rgba(84, 72, 56, 0.26)';
      wpCtx.lineWidth = 2;
      wpCtx.beginPath();
      wpCtx.moveTo(x + 32, y + 8);
      wpCtx.lineTo(x + 52, y + 32);
      wpCtx.lineTo(x + 32, y + 56);
      wpCtx.lineTo(x + 12, y + 32);
      wpCtx.closePath();
      wpCtx.stroke();
    }
  }
  // Soft realistic damp stains & aged plaster mottling
  for (let i = 0; i < 160; i++) {
    const x = rand1() * 512;
    const y = rand1() * 512;
    const r = 18 + rand1() * 54;
    const dark = rand1() > 0.35;
    const grad = wpCtx.createRadialGradient(x, y, 2, x, y, r);
    const alpha = 0.06 + rand1() * 0.14;
    grad.addColorStop(0, dark ? `rgba(14, 12, 10, ${alpha})` : `rgba(96, 86, 72, ${alpha * 0.65})`);
    grad.addColorStop(1, 'rgba(30, 26, 22, 0)');
    wpCtx.fillStyle = grad;
    wpCtx.beginPath();
    wpCtx.arc(x, y, r, 0, Math.PI * 2);
    wpCtx.fill();

    wpBCtx.fillStyle = dark ? 'rgba(55,55,55,0.12)' : 'rgba(185,185,185,0.1)';
    wpBCtx.beginPath();
    wpBCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    wpBCtx.fill();
  }
  // Peeling cracks
  for (let i = 0; i < 24; i++) {
    let cx = rand1() * 512;
    let cy = rand1() * 512;
    wpCtx.strokeStyle = 'rgba(15, 13, 10, 0.55)';
    wpCtx.lineWidth = 1.5;
    wpBCtx.strokeStyle = '#202020';
    wpBCtx.lineWidth = 2;
    wpCtx.beginPath();
    wpBCtx.beginPath();
    wpCtx.moveTo(cx, cy);
    wpBCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rand1() - 0.5) * 32;
      cy += rand1() * 28;
      wpCtx.lineTo(cx, cy);
      wpBCtx.lineTo(cx, cy);
    }
    wpCtx.stroke();
    wpBCtx.stroke();
  }
  const wallpaperMap = track(configureTex(new THREE.CanvasTexture(wpC), true, 2, 1, maxAnisotropy));
  const wallpaperBump = track(configureTex(new THREE.CanvasTexture(wpBC), false, 2, 1, maxAnisotropy));

  // 2. Weathered Dark Oak Floorboards
  const [wfC, wfCtx] = makeCanvas(512, 512);
  const [wfBC, wfBCtx] = makeCanvas(512, 512);
  const rand2 = seededRand(202);
  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const tone = 38 + Math.floor(rand2() * 24);
      wfCtx.fillStyle = `rgb(${tone + 18}, ${tone + 6}, ${tone - 6})`;
      wfCtx.fillRect(x, y, 256, plankH);

      wfBCtx.fillStyle = `rgb(${120 + Math.floor(rand2() * 35)}, ${120 + Math.floor(rand2() * 35)}, ${120 + Math.floor(rand2() * 35)})`;
      wfBCtx.fillRect(x, y, 256, plankH);

      // Wood grain streaks
      for (let g = 0; g < 22; g++) {
        const gy = y + rand2() * plankH;
        wfCtx.strokeStyle = `rgba(18, 11, 6, ${0.12 + rand2() * 0.22})`;
        wfCtx.lineWidth = 1 + rand2() * 1.6;
        wfCtx.beginPath();
        wfCtx.moveTo(x, gy);
        wfCtx.bezierCurveTo(x + 85, gy + (rand2() - 0.5) * 6, x + 170, gy + (rand2() - 0.5) * 6, x + 256, gy);
        wfCtx.stroke();

        wfBCtx.strokeStyle = 'rgba(65,65,65,0.25)';
        wfBCtx.beginPath();
        wfBCtx.moveTo(x, gy);
        wfBCtx.lineTo(x + 256, gy);
        wfBCtx.stroke();
      }
      // Dark plank borders
      wfCtx.strokeStyle = '#120b06';
      wfCtx.lineWidth = 3;
      wfCtx.strokeRect(x + 1, y + 1, 254, plankH - 2);
      wfBCtx.strokeStyle = '#151515';
      wfBCtx.lineWidth = 4;
      wfBCtx.strokeRect(x + 1, y + 1, 254, plankH - 2);
    }
  }
  const woodFloorMap = track(configureTex(new THREE.CanvasTexture(wfC), true, 4, 4, maxAnisotropy));
  const woodFloorBump = track(configureTex(new THREE.CanvasTexture(wfBC), false, 4, 4, maxAnisotropy));

  // 3. Damp Cellar Concrete / Stone
  const [ccC, ccCtx] = makeCanvas(512, 512);
  const [ccBC, ccBCtx] = makeCanvas(512, 512);
  const rand3 = seededRand(303);
  ccCtx.fillStyle = '#343638';
  ccCtx.fillRect(0, 0, 512, 512);
  ccBCtx.fillStyle = '#808080';
  ccBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = rand3() * 512;
    const y = rand3() * 512;
    const r = 2 + rand3() * 16;
    const v = 30 + Math.floor(rand3() * 45);
    ccCtx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 3}, 0.22)`;
    ccCtx.beginPath();
    ccCtx.arc(x, y, r, 0, Math.PI * 2);
    ccCtx.fill();
    const bv = 60 + Math.floor(rand3() * 130);
    ccBCtx.fillStyle = `rgba(${bv},${bv},${bv},0.24)`;
    ccBCtx.beginPath();
    ccBCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    ccBCtx.fill();
  }
  const concreteMap = track(configureTex(new THREE.CanvasTexture(ccC), true, 3, 3, maxAnisotropy));
  const concreteBump = track(configureTex(new THREE.CanvasTexture(ccBC), false, 3, 3, maxAnisotropy));

  // 4. Grimy Bathroom Tile
  const [tlC, tlCtx] = makeCanvas(512, 512);
  const rand4 = seededRand(404);
  tlCtx.fillStyle = '#252826';
  tlCtx.fillRect(0, 0, 512, 512);
  for (let gx = 0; gx < 8; gx++) {
    for (let gy = 0; gy < 8; gy++) {
      const shade = 128 + Math.floor(rand4() * 30);
      tlCtx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade - 4})`;
      tlCtx.fillRect(gx * 64 + 3, gy * 64 + 3, 58, 58);
      if (rand4() > 0.7) {
        tlCtx.fillStyle = 'rgba(35, 42, 30, 0.35)';
        tlCtx.fillRect(gx * 64 + 3, gy * 64 + 3, 58, 58);
      }
    }
  }
  const tileMap = track(configureTex(new THREE.CanvasTexture(tlC), true, 3, 3, maxAnisotropy));

  // 5. Moonlit Dead Grass & Soil
  const [grC, grCtx] = makeCanvas(512, 512);
  const rand5 = seededRand(505);
  grCtx.fillStyle = '#182117';
  grCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const x = rand5() * 512;
    const y = rand5() * 512;
    grCtx.strokeStyle = rand5() > 0.4 ? 'rgba(38, 52, 32, 0.6)' : 'rgba(24, 20, 14, 0.5)';
    grCtx.lineWidth = 1.5;
    grCtx.beginPath();
    grCtx.moveTo(x, y);
    grCtx.lineTo(x + (rand5() - 0.5) * 6, y - 4 - rand5() * 8);
    grCtx.stroke();
  }
  const grassMap = track(configureTex(new THREE.CanvasTexture(grC), true, 8, 8, maxAnisotropy));

  // 6. Dark Furniture Wood
  const [dwC, dwCtx] = makeCanvas(256, 256);
  const rand6 = seededRand(606);
  dwCtx.fillStyle = '#2d1c12';
  dwCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    const y = rand6() * 256;
    dwCtx.strokeStyle = `rgba(14, 8, 4, ${0.15 + rand6() * 0.25})`;
    dwCtx.lineWidth = 1 + rand6() * 2;
    dwCtx.beginPath();
    dwCtx.moveTo(0, y);
    dwCtx.lineTo(256, y + (rand6() - 0.5) * 8);
    dwCtx.stroke();
  }
  const darkWoodMap = track(configureTex(new THREE.CanvasTexture(dwC), true, 1, 1, maxAnisotropy));

  // 7. Rusted Iron
  const [rmC, rmCtx] = makeCanvas(256, 256);
  const rand7 = seededRand(707);
  rmCtx.fillStyle = '#3a3430';
  rmCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 450; i++) {
    rmCtx.fillStyle = rand7() > 0.5 ? 'rgba(110, 48, 22, 0.28)' : 'rgba(25, 25, 28, 0.35)';
    rmCtx.beginPath();
    rmCtx.arc(rand7() * 256, rand7() * 256, 2 + rand7() * 10, 0, Math.PI * 2);
    rmCtx.fill();
  }
  const rustMetalMap = track(configureTex(new THREE.CanvasTexture(rmC), true, 1, 1, maxAnisotropy));

  // 8. Dirty Tattered Nightgown Fabric
  const [ngC, ngCtx] = makeCanvas(512, 512);
  const [ngBC, ngBCtx] = makeCanvas(512, 512);
  const rand8 = seededRand(808);
  const ngGrad = ngCtx.createLinearGradient(0, 0, 0, 512);
  ngGrad.addColorStop(0, '#c8c2b4');
  ngGrad.addColorStop(0.65, '#a69d8b');
  ngGrad.addColorStop(1, '#584b3d');
  ngCtx.fillStyle = ngGrad;
  ngCtx.fillRect(0, 0, 512, 512);
  ngBCtx.fillStyle = '#808080';
  ngBCtx.fillRect(0, 0, 512, 512);
  // Fabric weave + vertical folds + blood/dirt splatter near hem
  for (let x = 0; x < 512; x += 4) {
    ngCtx.strokeStyle = 'rgba(70,60,48,0.12)';
    ngCtx.beginPath();
    ngCtx.moveTo(x, 0);
    ngCtx.lineTo(x, 512);
    ngCtx.stroke();
    ngBCtx.strokeStyle = x % 16 === 0 ? '#505050' : '#a0a0a0';
    ngBCtx.beginPath();
    ngBCtx.moveTo(x, 0);
    ngBCtx.lineTo(x, 512);
    ngBCtx.stroke();
  }
  for (let i = 0; i < 240; i++) {
    const x = rand8() * 512;
    const y = 200 + rand8() * 312;
    ngCtx.fillStyle = rand8() > 0.72 ? 'rgba(85, 16, 16, 0.28)' : 'rgba(42, 34, 24, 0.22)';
    ngCtx.beginPath();
    ngCtx.arc(x, y, 3 + rand8() * 16, 0, Math.PI * 2);
    ngCtx.fill();
  }
  const nightgownMap = track(configureTex(new THREE.CanvasTexture(ngC), true, 1, 1, maxAnisotropy));
  const nightgownBump = track(configureTex(new THREE.CanvasTexture(ngBC), false, 1, 1, maxAnisotropy));

  // 9. Realistic Elderly Skin & Creepy Facial Detail Map (UV aligned: center U=0.5 is front of face!)
  const [skC, skCtx] = makeCanvas(512, 512);
  const [skBC, skBCtx] = makeCanvas(512, 512);
  const rand9 = seededRand(909);
  skCtx.fillStyle = '#b9afa2';
  skCtx.fillRect(0, 0, 512, 512);
  skBCtx.fillStyle = '#808080';
  skBCtx.fillRect(0, 0, 512, 512);

  // Subtle pale mottling, liver spots, veins
  for (let i = 0; i < 500; i++) {
    const x = rand9() * 512;
    const y = rand9() * 512;
    skCtx.fillStyle = rand9() > 0.5 ? 'rgba(130, 114, 98, 0.14)' : 'rgba(215, 208, 198, 0.14)';
    skCtx.beginPath();
    skCtx.arc(x, y, 2 + rand9() * 10, 0, Math.PI * 2);
    skCtx.fill();
  }
  // Forehead wrinkles (front face around U=0.5 => X=256, V=0.35 => Y=175)
  for (let w = 0; w < 5; w++) {
    const wy = 165 + w * 10;
    skCtx.strokeStyle = 'rgba(65, 52, 44, 0.45)';
    skCtx.lineWidth = 2;
    skCtx.beginPath();
    skCtx.moveTo(210, wy);
    skCtx.quadraticCurveTo(256, wy - 4, 302, wy);
    skCtx.stroke();

    skBCtx.strokeStyle = '#303030';
    skBCtx.lineWidth = 3;
    skBCtx.beginPath();
    skBCtx.moveTo(210, wy);
    skBCtx.quadraticCurveTo(256, wy - 4, 302, wy);
    skBCtx.stroke();
  }
  // Deep bruised dark eye sockets (left/right of X=256 around Y=240)
  for (const ex of [224, 288]) {
    const grad = skCtx.createRadialGradient(ex, 240, 4, ex, 240, 26);
    grad.addColorStop(0, 'rgba(18, 12, 14, 0.88)');
    grad.addColorStop(0.55, 'rgba(48, 34, 36, 0.65)');
    grad.addColorStop(1, 'rgba(185, 175, 162, 0)');
    skCtx.fillStyle = grad;
    skCtx.beginPath();
    skCtx.arc(ex, 240, 26, 0, Math.PI * 2);
    skCtx.fill();
  }
  // Nasolabial deep creases & gaunt cheek shadows
  for (const dir of [-1, 1]) {
    skCtx.strokeStyle = 'rgba(55, 42, 36, 0.6)';
    skCtx.lineWidth = 3;
    skCtx.beginPath();
    skCtx.moveTo(256 + dir * 14, 265);
    skCtx.quadraticCurveTo(256 + dir * 32, 292, 256 + dir * 28, 328);
    skCtx.stroke();
  }
  // Unnatural cracked dark smile line
  skCtx.strokeStyle = 'rgba(42, 14, 14, 0.85)';
  skCtx.lineWidth = 4;
  skCtx.beginPath();
  skCtx.moveTo(220, 318);
  skCtx.quadraticCurveTo(256, 338, 292, 318);
  skCtx.stroke();

  const elderlySkinMap = track(configureTex(new THREE.CanvasTexture(skC), true, 1, 1, maxAnisotropy));
  const elderlySkinBump = track(configureTex(new THREE.CanvasTexture(skBC), false, 1, 1, maxAnisotropy));

  // 10. Soft radial contact shadow
  const [csC, csCtx] = makeCanvas(128, 128);
  const csGrad = csCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  csGrad.addColorStop(0.6, 'rgba(0,0,0,0.28)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  csCtx.fillStyle = csGrad;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(csC);
  created.push(contactShadowMap);

  return {
    wallpaperMap,
    wallpaperBump,
    woodFloorMap,
    woodFloorBump,
    concreteMap,
    concreteBump,
    tileMap,
    grassMap,
    darkWoodMap,
    rustMetalMap,
    nightgownMap,
    nightgownBump,
    elderlySkinMap,
    elderlySkinBump,
    contactShadowMap,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
