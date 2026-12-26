import * as THREE from 'three';
import { LevelConfig, ModeMapSpec, createSeededRng } from './types';

export interface ObstacleBox {
  type: 'box' | 'circle';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  radius: number;
}

export interface RoadRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Generates a soft radial light-pool texture for streetlamps on pavement.
 */
function createLightPoolTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
  grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.14)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a pitched triangular gable roof geometry with overhanging eaves.
 */
function createGableRoofGeometry(width: number, depth: number, height: number): THREE.ExtrudeGeometry {
  const halfW = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(0, height);
  shape.lineTo(halfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

interface HousePalette {
  wallHex: string;
  trimHex: string;
  roofHex: string;
  doorHex: string;
  wScale: number;
  hScale: number;
  dScale: number;
  facingY: number;
}

function buildRealisticHouse(
  x: number,
  z: number,
  style: HousePalette,
  shared: {
    stoneMat: THREE.MeshStandardMaterial;
    frameMat: THREE.MeshStandardMaterial;
    windowMat: THREE.MeshStandardMaterial;
    roofCapMat: THREE.MeshStandardMaterial | null;
    brickMat: THREE.MeshStandardMaterial;
  }
): { group: THREE.Group; halfW: number; halfD: number } {
  const house = new THREE.Group();
  house.position.set(x, 0, z);
  house.rotation.y = style.facingY;

  const w = 5.2 * style.wScale;
  const h = 3.0 * style.hScale;
  const d = 4.4 * style.dScale;

  const wallMat = new THREE.MeshStandardMaterial({ color: style.wallHex, roughness: 0.86, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: style.trimHex, roughness: 0.65, metalness: 0.12 });
  const roofMat = new THREE.MeshStandardMaterial({ color: style.roofHex, roughness: 0.72, metalness: 0.08 });
  const doorMat = new THREE.MeshStandardMaterial({ color: style.doorHex, roughness: 0.55, metalness: 0.1 });

  // 1. Stone Foundation Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.46, d + 0.42), shared.stoneMat);
  plinth.position.y = 0.23;
  plinth.receiveShadow = true;
  house.add(plinth);

  // 2. Front Entrance Porch & Steps (+Z face)
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.8), shared.stoneMat);
  step1.position.set(0, 0.1, d * 0.5 + 0.4);
  step1.receiveShadow = true;
  house.add(step1);

  const step2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 0.44), shared.stoneMat);
  step2.position.set(0, 0.3, d * 0.5 + 0.24);
  step2.receiveShadow = true;
  house.add(step2);

  // 3. Main Walls + Corner Pilasters
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.46 + h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.04, 0.24), trimMat);
      post.position.set(sx * (w * 0.5 - 0.06), 0.46 + h * 0.5, sz * (d * 0.5 - 0.06));
      house.add(post);
    }
  }

  // 4. Recessed Door + Porch Canopy
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.92, 0.14), shared.frameMat);
  doorFrame.position.set(0, 0.46 + 0.96, d * 0.5 + 0.03);
  house.add(doorFrame);

  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.78, 0.16), doorMat);
  doorPanel.position.set(0, 0.46 + 0.89, d * 0.5 + 0.04);
  house.add(doorPanel);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.68), roofMat);
  awning.position.set(0, 0.46 + 2.1, d * 0.5 + 0.32);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  house.add(awning);

  // 5. Framed Windows with Warm Interior Glow & Mullions
  const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, wy, wz);
    winGroup.rotation.y = rotY;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.02, 0.12), shared.frameMat);
    winGroup.add(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.8, 0.14), shared.windowMat);
    winGroup.add(glass);

    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.84, 0.16), shared.frameMat);
    winGroup.add(mullionV);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.16), shared.frameMat);
    winGroup.add(mullionH);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 0.2), shared.stoneMat);
    sill.position.set(0, -0.52, 0.06);
    winGroup.add(sill);

    house.add(winGroup);
  };

  const winY = 0.46 + h * 0.54;
  addWindow(-w * 0.3, winY, d * 0.5 + 0.04, 0);
  addWindow(w * 0.3, winY, d * 0.5 + 0.04, 0);
  addWindow(-w * 0.24, winY, -d * 0.5 - 0.04, Math.PI);
  addWindow(w * 0.24, winY, -d * 0.5 - 0.04, Math.PI);
  addWindow(-w * 0.5 - 0.04, winY, 0, -Math.PI / 2);
  addWindow(w * 0.5 + 0.04, winY, 0, Math.PI / 2);

  // 6. Pitched Overhanging Roof + Snow/Sand Cap
  const roofH = 1.85 * style.hScale;
  const roofOverhangW = w + 0.85;
  const roofOverhangD = d + 0.75;
  const roofBaseY = 0.46 + h;

  const roofGeo = createGableRoofGeometry(roofOverhangW, roofOverhangD, roofH);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.set(0, roofBaseY, 0);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  house.add(roofMesh);

  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, roofOverhangD + 0.1), trimMat);
  ridgeCap.position.set(0, roofBaseY + roofH + 0.02, 0);
  house.add(ridgeCap);

  if (shared.roofCapMat) {
    const capGeo = createGableRoofGeometry(roofOverhangW * 0.92, roofOverhangD * 0.96, roofH * 0.92);
    const capMesh = new THREE.Mesh(capGeo, shared.roofCapMat);
    capMesh.position.set(0, roofBaseY + 0.14, 0);
    house.add(capMesh);
  }

  // 7. Brick Chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.15, 0.74), shared.brickMat);
  chim.position.set(w * 0.28, roofBaseY + roofH * 0.68, -d * 0.22);
  chim.castShadow = true;
  house.add(chim);

  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.15, 0.88), shared.stoneMat);
  chimCap.position.set(w * 0.28, roofBaseY + roofH * 0.68 + 1.1, -d * 0.22);
  house.add(chimCap);

  const rotated90 = Math.abs(Math.sin(style.facingY)) > 0.7;
  const effW = (rotated90 ? d : w) * 0.5 + 0.45;
  const effD = (rotated90 ? w : d) * 0.5 + 0.45;
  return { group: house, halfW: effW, halfD: effD };
}

/**
 * Lightweight 3D Parked Car obstacle along road shoulders.
 */
function buildParkedCar(
  x: number,
  z: number,
  rotY: number,
  bodyMat: THREE.MeshStandardMaterial,
  shared: {
    tireMat: THREE.MeshStandardMaterial;
    rimMat: THREE.MeshStandardMaterial;
    glassMat: THREE.MeshStandardMaterial;
    headMat: THREE.MeshStandardMaterial;
    tailMat: THREE.MeshStandardMaterial;
    roofCapMat: THREE.MeshStandardMaterial | null;
  }
): { group: THREE.Group; halfW: number; halfD: number } {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = rotY;

  const w = 1.95;
  const l = 4.15;

  // Lower chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, l), bodyMat);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Cabin + Glass
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.64, l * 0.54), shared.glassMat);
  cabin.position.set(0, 1.24, -0.15);
  cabin.castShadow = true;
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.1, l * 0.52), bodyMat);
  roof.position.set(0, 1.58, -0.15);
  car.add(roof);

  if (shared.roofCapMat) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.08, l * 0.46), shared.roofCapMat);
    cap.position.set(0, 1.66, -0.15);
    car.add(cap);
  }

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 8);
  rimGeo.rotateZ(Math.PI / 2);
  for (const wx of [-w * 0.48, w * 0.48]) {
    for (const wz of [-l * 0.32, l * 0.32]) {
      const tire = new THREE.Mesh(wheelGeo, shared.tireMat);
      tire.position.set(wx, 0.36, wz);
      car.add(tire);
      const rim = new THREE.Mesh(rimGeo, shared.rimMat);
      rim.position.set(wx, 0.36, wz);
      car.add(rim);
    }
  }

  // Headlights & Taillights
  for (const lx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), shared.headMat);
    hl.position.set(lx, 0.68, l * 0.5 + 0.02);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), shared.tailMat);
    tl.position.set(lx, 0.68, -l * 0.5 - 0.02);
    car.add(tl);
  }

  const rotated90 = Math.abs(Math.sin(rotY)) > 0.7;
  return {
    group: car,
    halfW: (rotated90 ? l : w) * 0.5 + 0.18,
    halfD: (rotated90 ? w : l) * 0.5 + 0.18,
  };
}

function overlapsExisting(x: number, z: number, pad: number, obstacles: ObstacleBox[]): boolean {
  for (const obs of obstacles) {
    if (obs.type === 'box') {
      if (Math.abs(x - obs.x) < obs.halfW + pad && Math.abs(z - obs.z) < obs.halfD + pad) return true;
    } else {
      if (Math.hypot(x - obs.x, z - obs.z) < obs.radius + pad) return true;
    }
  }
  return false;
}

export function buildWorldEnvironment(
  mode: ModeMapSpec,
  levelCfg: LevelConfig,
  roadTex: THREE.CanvasTexture,
  groundTex: THREE.CanvasTexture,
  worldGroup: THREE.Group,
  obstacles: ObstacleBox[]
): { roadRects: RoadRect[] } {
  const rng = createSeededRng(levelCfg.seed);
  const { arenaHalf, roadHalfWidth, hasRingRoad, ringOffset, ringHalfWidth, plazaHalf, spawnZ } = levelCfg;
  const roadRects: RoadRect[] = [];

  // 1. Wide surrounding natural terrain scaled smoothly past arena edges
  const terrainSize = Math.max(260, arenaHalf * 6.5);
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize);
  const terrainMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: mode.id === 'water' || mode.id === 'ice' ? 0.36 : 0.9,
    metalness: mode.id === 'water' ? 0.22 : 0.04,
  });
  const groundMesh = new THREE.Mesh(terrainGeo, terrainMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.05;
  groundMesh.receiveShadow = true;
  worldGroup.add(groundMesh);

  // 2. Paved asphalt plaza, cross avenues & optional outer ring roads (exact match to RoadRect[])
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: mode.id === 'water' ? 0.34 : 0.82,
    metalness: mode.id === 'water' ? 0.24 : 0.06,
  });

  const roadReach = arenaHalf + 1.5;

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(plazaHalf * 2, 0.04, plazaHalf * 2), roadMat);
  plaza.receiveShadow = true;
  worldGroup.add(plaza);
  roadRects.push({ minX: -plazaHalf, maxX: plazaHalf, minZ: -plazaHalf, maxZ: plazaHalf });

  const roadNS = new THREE.Mesh(new THREE.BoxGeometry(roadHalfWidth * 2, 0.036, roadReach * 2), roadMat);
  roadNS.receiveShadow = true;
  worldGroup.add(roadNS);
  roadRects.push({ minX: -roadHalfWidth, maxX: roadHalfWidth, minZ: -arenaHalf + 0.5, maxZ: arenaHalf - 0.5 });

  const roadEW = new THREE.Mesh(new THREE.BoxGeometry(roadReach * 2, 0.036, roadHalfWidth * 2), roadMat);
  roadEW.receiveShadow = true;
  worldGroup.add(roadEW);
  roadRects.push({ minX: -arenaHalf + 0.5, maxX: arenaHalf - 0.5, minZ: -roadHalfWidth, maxZ: roadHalfWidth });

  if (hasRingRoad) {
    const ringSpan = ringOffset + ringHalfWidth;
    for (const zSide of [-ringOffset, ringOffset]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ringSpan * 2, 0.032, ringHalfWidth * 2), roadMat);
      strip.position.set(0, 0, zSide);
      strip.receiveShadow = true;
      worldGroup.add(strip);
      roadRects.push({
        minX: -ringSpan,
        maxX: ringSpan,
        minZ: zSide - ringHalfWidth,
        maxZ: zSide + ringHalfWidth,
      });
    }
    for (const xSide of [-ringOffset, ringOffset]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ringHalfWidth * 2, 0.032, ringSpan * 2), roadMat);
      strip.position.set(xSide, 0, 0);
      strip.receiveShadow = true;
      worldGroup.add(strip);
      roadRects.push({
        minX: xSide - ringHalfWidth,
        maxX: xSide + ringHalfWidth,
        minZ: -ringSpan,
        maxZ: ringSpan,
      });
    }
  }

  // 3. Crisp Asphalt Lane Dashes
  const stripeMat = new THREE.MeshStandardMaterial({
    color: mode.id === 'snow' || mode.id === 'ice' ? '#fbbf24' : '#f1f5f9',
    roughness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (let z = -(arenaHalf - 2); z <= arenaHalf - 2; z += 4.8) {
    if (Math.abs(z) < plazaHalf + 0.8) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 2.0), stripeMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(0, 0.025, z);
    worldGroup.add(d);
  }
  for (let x = -(arenaHalf - 2); x <= arenaHalf - 2; x += 4.8) {
    if (Math.abs(x) < plazaHalf + 0.8) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.28), stripeMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, 0.025, 0);
    worldGroup.add(d);
  }

  // 4. Town Quadrant Blocks (Houses + Sidewalk Pads + Fences + Benches) scaled cleanly per level
  const curbMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85, metalness: 0.06 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, metalness: 0.04 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.9 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.18 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.88 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#f59e0b',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const roofCapColor =
    mode.id === 'snow' || mode.id === 'ice'
      ? '#f5f8ff'
      : mode.id === 'sand'
        ? '#e6c27a'
        : mode.id === 'dust'
          ? '#c56b45'
          : null;
  const roofCapMat = roofCapColor ? new THREE.MeshStandardMaterial({ color: roofCapColor, roughness: 0.8 }) : null;
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: '#78553a', roughness: 0.85 });
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.75 });

  // Inner block placement between cross-road/plaza and ring-road/arena border
  const blockInnerEdge = Math.max(plazaHalf, roadHalfWidth) + 0.6;
  const blockOuterEdge = hasRingRoad ? ringOffset - ringHalfWidth - 0.6 : arenaHalf - 1.2;
  const blockSpan = blockOuterEdge - blockInnerEdge;
  const houseStyles: HousePalette[] = [
    { wallHex: '#8b5e3c', trimHex: '#3f2e21', roofHex: mode.id === 'sand' ? '#b45309' : '#334155', doorHex: '#7c2d12', wScale: 1.0, hScale: 1.0, dScale: 1.0, facingY: Math.PI / 4 },
    { wallHex: '#cbd5e1', trimHex: '#475569', roofHex: '#991b1b', doorHex: '#1e3a8a', wScale: 0.94, hScale: 1.06, dScale: 0.94, facingY: -Math.PI / 4 },
    { wallHex: '#d6b88d', trimHex: '#5c4033', roofHex: '#1e3a8a', doorHex: '#14532d', wScale: 1.04, hScale: 0.96, dScale: 1.0, facingY: (3 * Math.PI) / 4 },
    { wallHex: '#9a3412', trimHex: '#f1f5f9', roofHex: '#0f172a', doorHex: '#b45309', wScale: 0.96, hScale: 1.02, dScale: 1.02, facingY: -(3 * Math.PI) / 4 },
  ];

  const quadCoords: [number, number, number][] = [
    [-1, -1, 0],
    [1, -1, 1],
    [-1, 1, 2],
    [1, 1, 3],
  ];

  if (blockSpan >= 6.4) {
    const qCenter = (blockInnerEdge + blockOuterEdge) * 0.5;
    const padSize = Math.min(11.6, blockSpan - 0.4);
    const houseScale = Math.min(1.0, padSize / 9.2);

    for (const [sx, sz, idx] of quadCoords) {
      const qx = sx * qCenter;
      const qz = sz * qCenter;

      const pad = new THREE.Mesh(new THREE.BoxGeometry(padSize, 0.14, padSize), sidewalkMat);
      pad.position.set(qx, 0.05, qz);
      pad.receiveShadow = true;
      worldGroup.add(pad);

      const curbN = new THREE.Mesh(new THREE.BoxGeometry(padSize + 0.3, 0.2, 0.36), curbMat);
      curbN.position.set(qx, 0.09, qz - sz * (padSize * 0.5));
      curbN.receiveShadow = true;
      worldGroup.add(curbN);

      const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, padSize + 0.3), curbMat);
      curbW.position.set(qx - sx * (padSize * 0.5), 0.09, qz);
      curbW.receiveShadow = true;
      worldGroup.add(curbW);

      const basePal = houseStyles[idx];
      const pal: HousePalette = {
        ...basePal,
        wScale: basePal.wScale * houseScale,
        hScale: basePal.hScale * houseScale,
        dScale: basePal.dScale * houseScale,
      };
      const built = buildRealisticHouse(qx, qz, pal, {
        stoneMat,
        frameMat,
        windowMat,
        roofCapMat,
        brickMat,
      });
      worldGroup.add(built.group);
      obstacles.push({
        type: 'box',
        x: qx,
        z: qz,
        halfW: built.halfW,
        halfD: built.halfD,
        radius: Math.max(built.halfW, built.halfD),
      });

      if (padSize >= 9.2) {
        const fenceGroup = new THREE.Group();
        fenceGroup.position.set(qx + sx * (padSize * 0.35), 0.12, qz + sz * (padSize * 0.35));
        for (let i = -1; i <= 1; i++) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.14), fenceWoodMat);
          post.position.set(i * 0.95, 0.42, 0);
          fenceGroup.add(post);
        }
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.08), fenceWoodMat);
        railTop.position.set(0, 0.7, 0);
        fenceGroup.add(railTop);
        worldGroup.add(fenceGroup);

        const bench = new THREE.Group();
        bench.position.set(qx - sx * (padSize * 0.34), 0.12, qz - sz * (padSize * 0.34));
        bench.rotation.y = pal.facingY;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.5), benchWoodMat);
        seat.position.y = 0.42;
        bench.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 0.08), benchWoodMat);
        back.position.set(0, 0.66, -0.2);
        back.rotation.x = -0.15;
        bench.add(back);
        worldGroup.add(bench);
      }
    }
  }

  // Extra outer cottages outside the ring road on higher levels (Lv 55+)
  if (hasRingRoad && arenaHalf - (ringOffset + ringHalfWidth) >= 5.2) {
    const outerDist = ringOffset + ringHalfWidth + 3.8;
    for (const [sx, sz, idx] of quadCoords) {
      const ox = sx * outerDist;
      const oz = sz * (outerDist * 0.68);
      if (Math.abs(ox) > arenaHalf - 2.5 || Math.abs(oz) > arenaHalf - 2.5) continue;
      const pal = houseStyles[(idx + 2) % 4];
      const built = buildRealisticHouse(ox, oz, { ...pal, wScale: 0.88, hScale: 0.92, dScale: 0.88 }, {
        stoneMat,
        frameMat,
        windowMat,
        roofCapMat,
        brickMat,
      });
      worldGroup.add(built.group);
      obstacles.push({
        type: 'box',
        x: ox,
        z: oz,
        halfW: built.halfW,
        halfD: built.halfD,
        radius: Math.max(built.halfW, built.halfD),
      });
    }
  }

  // 5. Parked Cars Along Road Shoulders (Levels 2 -> 100 scale)
  if (levelCfg.parkedCarCount > 0) {
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.75 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.45, transparent: true, opacity: 0.8 });
    const headMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 0.8 });
    const tailMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.9 });
    const carBodyMats = ['#dc2626', '#2563eb', '#eab308', '#f8fafc', '#059669', '#475569'].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.45 })
    );

    const candidateSpots: [number, number, number][] = [];
    const shoulderOffset = roadHalfWidth - 1.45;
    const minDistAlongRoad = plazaHalf + 4.0;
    const maxDistAlongRoad = arenaHalf - 4.5;

    for (let d = minDistAlongRoad; d <= maxDistAlongRoad; d += 7.5) {
      if (hasRingRoad && Math.abs(d - ringOffset) < ringHalfWidth + 2.8) continue;
      candidateSpots.push([shoulderOffset, d, 0]);
      candidateSpots.push([-shoulderOffset, -d, Math.PI]);
      candidateSpots.push([d, -shoulderOffset, -Math.PI / 2]);
      candidateSpots.push([-d, shoulderOffset, Math.PI / 2]);
    }
    if (hasRingRoad) {
      const rShoulder = ringOffset + ringHalfWidth - 1.35;
      for (let d = Math.round(ringOffset * 0.42); d <= ringOffset - 5; d += 9) {
        candidateSpots.push([d, rShoulder, Math.PI / 2]);
        candidateSpots.push([-d, -rShoulder, -Math.PI / 2]);
        candidateSpots.push([rShoulder, -d, 0]);
        candidateSpots.push([-rShoulder, d, Math.PI]);
      }
    }

    // Shuffle deterministically with seeded rng
    for (let i = candidateSpots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = candidateSpots[i];
      candidateSpots[i] = candidateSpots[j];
      candidateSpots[j] = tmp;
    }

    let placedCars = 0;
    for (const [cx, cz, rot] of candidateSpots) {
      if (placedCars >= levelCfg.parkedCarCount) break;
      if (Math.hypot(cx, cz - spawnZ) < 6.2) continue;
      if (overlapsExisting(cx, cz, 2.8, obstacles)) continue;

      const mat = carBodyMats[placedCars % carBodyMats.length];
      const builtCar = buildParkedCar(cx, cz, rot, mat, {
        tireMat,
        rimMat,
        glassMat,
        headMat,
        tailMat,
        roofCapMat,
      });
      worldGroup.add(builtCar.group);
      obstacles.push({
        type: 'box',
        x: cx,
        z: cz,
        halfW: builtCar.halfW,
        halfD: builtCar.halfD,
        radius: Math.max(builtCar.halfW, builtCar.halfD),
      });
      placedCars++;
    }
  }

  // 6. Concrete Road Barriers & Traffic Cones (scaled by level)
  const barrierMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
  const hazardStripMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 });
  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.45 });
  const coneWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });

  const barrierCandidates: [number, number, number][] = [
    [-plazaHalf + 0.6, -plazaHalf + 0.6, 0.78],
    [plazaHalf - 0.6, -plazaHalf + 0.6, -0.78],
    [-plazaHalf + 0.6, plazaHalf - 0.6, -0.78],
    [plazaHalf - 0.6, plazaHalf - 0.6, 0.78],
  ];
  for (let i = 0; i < 14; i++) {
    const dist = plazaHalf + 4.5 + rng() * Math.max(3, arenaHalf - plazaHalf - 7.5);
    const axis = i % 2 === 0;
    const sign = rng() < 0.5 ? -1 : 1;
    const side = (rng() < 0.5 ? -1 : 1) * (roadHalfWidth - 1.4);
    const bx = axis ? side : sign * dist;
    const bz = axis ? sign * dist : side;
    barrierCandidates.push([bx, bz, axis ? 0 : Math.PI / 2]);
  }

  let placedBarriers = 0;
  for (const [bx, bz, rot] of barrierCandidates) {
    if (placedBarriers >= levelCfg.barrierCount) break;
    if (Math.hypot(bx, bz - spawnZ) < 5.5) continue;
    if (overlapsExisting(bx, bz, 2.1, obstacles)) continue;

    const barrier = new THREE.Group();
    barrier.position.set(bx, 0, bz);
    barrier.rotation.y = rot;
    const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.68), barrierMat);
    block.position.y = 0.42;
    block.castShadow = true;
    block.receiveShadow = true;
    barrier.add(block);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.72), hazardStripMat);
    top.position.y = 0.82;
    barrier.add(top);

    const cone = new THREE.Group();
    cone.position.set(1.5, 0, 0);
    const coneBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.44), ironMat);
    coneBase.position.y = 0.03;
    cone.add(coneBase);
    const coneBody = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.6, 10), coneOrangeMat);
    coneBody.position.y = 0.33;
    cone.add(coneBody);
    const coneBand = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.15, 10), coneWhiteMat);
    coneBand.position.y = 0.37;
    cone.add(coneBand);
    barrier.add(cone);

    worldGroup.add(barrier);
    obstacles.push({
      type: 'circle',
      x: bx,
      z: bz,
      halfW: 1.15,
      halfD: 1.15,
      radius: 1.2,
    });
    placedBarriers++;
  }

  // 7. Streetlights with Warm Lantern Glow & Ground Light Pools
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: '#fbbf24',
    emissiveIntensity: 1.8,
  });
  const poolTex = createLightPoolTexture();
  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.7,
  });

  const lampEdge = roadHalfWidth + 1.05;
  const lampDist = Math.min(arenaHalf - 3.5, plazaHalf + 6.0);
  const lampCoords: [number, number][] = [
    [-lampEdge, -lampDist],
    [lampEdge, -lampDist],
    [-lampEdge, lampDist],
    [lampEdge, lampDist],
    [-lampDist, -lampEdge],
    [lampDist, -lampEdge],
    [-lampDist, lampEdge],
    [lampDist, lampEdge],
  ];
  for (const [lx, lz] of lampCoords) {
    if (overlapsExisting(lx, lz, 0.9, obstacles)) continue;
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, lz);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.36, 8), ironMat);
    plinth.position.y = 0.18;
    lamp.add(plinth);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 4.4, 8), ironMat);
    pole.position.y = 2.2;
    pole.castShadow = true;
    lamp.add(pole);
    const armX = lx > 0 ? -0.32 : 0.32;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.14), ironMat);
    arm.position.set(armX * 0.5, 4.35, 0);
    lamp.add(arm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.32), lampGlowMat);
    bulb.position.set(armX, 4.26, 0);
    lamp.add(bulb);

    const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(armX * 1.4, 0.03, 0);
    lamp.add(pool);

    worldGroup.add(lamp);
    obstacles.push({ type: 'circle', x: lx, z: lz, halfW: 0.35, halfD: 0.35, radius: 0.42 });
  }

  // 8. Foliage, Roadside Obstacle Trees (higher levels) & Horizon Ridges
  const propColor =
    mode.id === 'sand' || mode.id === 'dust' ? '#65a30d' : mode.id === 'mud' ? '#3f6212' : '#1e4620';
  const propMat = new THREE.MeshStandardMaterial({ color: propColor, roughness: 0.88 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
  const mountainMat = new THREE.MeshStandardMaterial({
    color: mode.id === 'snow' || mode.id === 'ice' ? '#cbd5e1' : mode.surfaceDeepHex,
    roughness: 0.9,
  });
  const capColor =
    mode.id === 'snow' || mode.id === 'ice'
      ? '#f5f8ff'
      : mode.id === 'sand'
        ? '#e6c27a'
        : mode.id === 'dust'
          ? '#c56b45'
          : null;
  const foliageCapMat = capColor ? new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.8 }) : null;

  // Roadside obstacle trees on medium/high levels (placed strictly on road median edges without blocking flow)
  let placedChokeTrees = 0;
  for (let i = 0; i < levelCfg.chokeTreeCount * 3 && placedChokeTrees < levelCfg.chokeTreeCount; i++) {
    const dist = plazaHalf + 5 + rng() * Math.max(4, arenaHalf - plazaHalf - 8);
    const axis = i % 2 === 0;
    const sign = rng() < 0.5 ? -1 : 1;
    const side = (rng() < 0.5 ? -1 : 1) * (roadHalfWidth - 0.65);
    const tx = axis ? side : sign * dist;
    const tz = axis ? sign * dist : side;
    if (Math.hypot(tx, tz - spawnZ) < 6.5) continue;
    if (overlapsExisting(tx, tz, 2.5, obstacles)) continue;

    if (mode.id === 'sand' || mode.id === 'dust') {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mountainMat);
      boulder.position.set(tx, 0.55, tz);
      boulder.castShadow = true;
      worldGroup.add(boulder);
    } else {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.1, 7), trunkMat);
      trunk.position.y = 0.55;
      tree.add(trunk);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 7), propMat);
      cone.position.y = 1.85;
      cone.castShadow = true;
      tree.add(cone);
      if (foliageCapMat) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.9, 7), foliageCapMat);
        cap.position.y = 2.6;
        tree.add(cap);
      }
      worldGroup.add(tree);
    }

    obstacles.push({ type: 'circle', x: tx, z: tz, halfW: 0.75, halfD: 0.75, radius: 0.85 });
    placedChokeTrees++;
  }

  // Perimeter tree/boulder ring scaled outward with arenaHalf
  const perimeterCount = 36 + Math.round((arenaHalf - 20) * 0.6);
  for (let i = 0; i < perimeterCount; i++) {
    const ang = (i / perimeterCount) * Math.PI * 2;
    const dist = arenaHalf + 5.5 + (i % 4) * 4.5;
    const px = Math.cos(ang) * dist;
    const pz = Math.sin(ang) * dist;
    const scale = 0.85 + ((i * 19) % 10) * 0.04;

    if (mode.id === 'sand' || mode.id === 'dust') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0 * scale, 0), mountainMat);
      rock.position.set(px, 1.0 * scale, pz);
      rock.rotation.set(i * 0.3, i * 0.7, 0);
      rock.castShadow = true;
      worldGroup.add(rock);
    } else {
      const tree = new THREE.Group();
      tree.position.set(px, 0, pz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.38 * scale, 1.6 * scale, 7), trunkMat);
      trunk.position.y = 0.8 * scale;
      tree.add(trunk);

      const lower = new THREE.Mesh(new THREE.ConeGeometry(1.75 * scale, 2.5 * scale, 7), propMat);
      lower.position.y = 2.35 * scale;
      lower.castShadow = true;
      tree.add(lower);

      const upper = new THREE.Mesh(new THREE.ConeGeometry(1.3 * scale, 2.2 * scale, 7), propMat);
      upper.position.y = 3.65 * scale;
      upper.castShadow = true;
      tree.add(upper);

      if (foliageCapMat) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.12 * scale, 1.15 * scale, 7), foliageCapMat);
        cap.position.y = 4.25 * scale;
        tree.add(cap);
      }

      worldGroup.add(tree);
    }
  }

  // Distant Horizon Mountain Ridges outside arena
  const mtnDist = arenaHalf + 54;
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(15 + (i % 3) * 5, 24 + (i % 4) * 6, 6), mountainMat);
    mtn.position.set(Math.cos(ang) * mtnDist, 10, Math.sin(ang) * mtnDist);
    worldGroup.add(mtn);
  }

  return { roadRects };
}
