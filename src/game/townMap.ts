export interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
  kind: 'building' | 'tree' | 'monument' | 'lamp';
}

export interface BuildingSpec {
  id: string;
  kind: 'garage' | 'bakery' | 'lodge' | 'store' | 'chalet' | 'cabin';
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY: number;
  wallColor: string;
  roofColor: string;
  trimColor: string;
}

export interface BridgeSpec {
  x: number;
  z: number;
  length: number;
  width: number;
}

export interface LampSpec {
  x: number;
  z: number;
}

export const WORLD_PLAY_BOUND = 44.5;
export const SNOW_GRID_SIZE = 160;
export const SNOW_WORLD_SPAN = 96; // covers [-48, 48] on X and Z
export const GARAGE_PAD = { x: -23, z: -15, radius: 4.6 };
export const TOWN_MONUMENT = { x: -12, z: 0, radius: 2.55 };

export function creekCenterX(z: number): number {
  return 14.5 + Math.sin(z * 0.085) * 3.1;
}

export function isCreekAt(x: number, z: number): boolean {
  const cx = creekCenterX(z);
  return Math.abs(x - cx) < 3.4;
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 0.00001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const cx = ax + t * vx;
  const cz = az + t * vz;
  return Math.hypot(px - cx, pz - cz);
}

/**
 * Signed-like distance to the nearest drivable road/plaza surface.
 * Values <= 0 mean on the road/plaza.
 */
export function distanceToRoad(x: number, z: number): number {
  let minD = 999;

  // Outer loop roads
  minD = Math.min(minD, distToSegment(x, z, -32, -30, -32, 30) - 4.3); // West Ave
  minD = Math.min(minD, distToSegment(x, z, 32, -30, 32, 30) - 4.3);   // East Lane
  minD = Math.min(minD, distToSegment(x, z, -32, -30, 32, -30) - 4.3); // North Ridge Rd
  minD = Math.min(minD, distToSegment(x, z, -32, 30, 32, 30) - 4.3);   // South Pine Rd

  // Main Street (East-West)
  minD = Math.min(minD, distToSegment(x, z, -32, 0, 32, 0) - 4.8);

  // Center North-South Avenue
  minD = Math.min(minD, distToSegment(x, z, -12, -30, -12, 30) - 4.2);

  // Garage driveway spur
  minD = Math.min(minD, distToSegment(x, z, -32, -15, -21, -15) - 3.6);

  // Town Square circular plaza (minus central monument plinth)
  const plazaDist = Math.hypot(x - TOWN_MONUMENT.x, z - TOWN_MONUMENT.z) - 12.2;
  minD = Math.min(minD, plazaDist);

  return minD;
}

export function isTownSquareCobble(x: number, z: number): boolean {
  return Math.hypot(x - TOWN_MONUMENT.x, z - TOWN_MONUMENT.z) <= 12.2;
}

export function isOnBridge(x: number, z: number): boolean {
  const cx = creekCenterX(z);
  const nearCreek = Math.abs(x - cx) <= 4.3;
  if (!nearCreek) return false;
  return Math.abs(z) <= 4.8 || Math.abs(z + 30) <= 4.4 || Math.abs(z - 30) <= 4.4;
}

export const TOWN_BRIDGES: BridgeSpec[] = [
  { x: creekCenterX(-30), z: -30, length: 9.2, width: 9.2 },
  { x: creekCenterX(0), z: 0, length: 9.6, width: 10.0 },
  { x: creekCenterX(30), z: 30, length: 9.2, width: 9.2 },
];

export const TOWN_BUILDINGS: BuildingSpec[] = [
  {
    id: 'plow-garage',
    kind: 'garage',
    x: -23,
    z: -22.5,
    width: 8.4,
    depth: 5.8,
    height: 4.1,
    rotationY: 0,
    wallColor: '#8d5b3c',
    roofColor: '#364152',
    trimColor: '#f59e0b',
  },
  {
    id: 'timber-lodge',
    kind: 'lodge',
    x: 0.5,
    z: -16.5,
    width: 8.8,
    depth: 6.4,
    height: 5.4,
    rotationY: 0,
    wallColor: '#6f4730',
    roofColor: '#2c3e50',
    trimColor: '#e5c185',
  },
  {
    id: 'alpine-bakery',
    kind: 'bakery',
    x: -22,
    z: 18.5,
    width: 7.2,
    depth: 5.6,
    height: 4.4,
    rotationY: Math.PI,
    wallColor: '#c97a5b',
    roofColor: '#3c4a5c',
    trimColor: '#fef3c7',
  },
  {
    id: 'general-store',
    kind: 'store',
    x: -0.5,
    z: 14.5,
    width: 7.4,
    depth: 5.4,
    height: 4.5,
    rotationY: Math.PI,
    wallColor: '#5c7267',
    roofColor: '#35404d',
    trimColor: '#f4d9a6',
  },
  {
    id: 'pine-cabin-mid',
    kind: 'cabin',
    x: 1.5,
    z: 22.8,
    width: 5.2,
    depth: 4.6,
    height: 3.8,
    rotationY: -Math.PI * 0.5,
    wallColor: '#7b5239',
    roofColor: '#2d3748',
    trimColor: '#e8cfa4',
  },
  {
    id: 'east-chalet-north',
    kind: 'chalet',
    x: 23.8,
    z: -15,
    width: 5.6,
    depth: 5.0,
    height: 4.2,
    rotationY: Math.PI * 0.5,
    wallColor: '#9c6644',
    roofColor: '#334155',
    trimColor: '#f7e1b5',
  },
  {
    id: 'east-chalet-south',
    kind: 'chalet',
    x: 23.8,
    z: 15,
    width: 5.8,
    depth: 5.2,
    height: 4.3,
    rotationY: -Math.PI * 0.5,
    wallColor: '#697a89',
    roofColor: '#2a3545',
    trimColor: '#fde68a',
  },
  {
    id: 'west-cottage-1',
    kind: 'cabin',
    x: -41.5,
    z: -16,
    width: 5.6,
    depth: 5.0,
    height: 4.0,
    rotationY: Math.PI * 0.5,
    wallColor: '#87573c',
    roofColor: '#303b4a',
    trimColor: '#f5deb3',
  },
  {
    id: 'west-cottage-2',
    kind: 'cabin',
    x: -41.5,
    z: 15,
    width: 5.4,
    depth: 4.8,
    height: 3.9,
    rotationY: Math.PI * 0.5,
    wallColor: '#6b4c3b',
    roofColor: '#344152',
    trimColor: '#fde68a',
  },
  {
    id: 'east-cottage-outer',
    kind: 'cabin',
    x: 41.5,
    z: 4,
    width: 5.8,
    depth: 5.2,
    height: 4.2,
    rotationY: -Math.PI * 0.5,
    wallColor: '#9a5f42',
    roofColor: '#2e3a4b',
    trimColor: '#fef3c7',
  },
];

export const TOWN_LAMPS: LampSpec[] = [
  { x: -26.5, z: -5.5 },
  { x: -26.5, z: 5.5 },
  { x: -1.5, z: -5.5 },
  { x: -1.5, z: 5.5 },
  { x: -17.5, z: -24.5 },
  { x: -6.5, z: -24.5 },
  { x: -17.5, z: 24.5 },
  { x: -6.5, z: 24.5 },
  { x: 26.5, z: -5.5 },
  { x: 26.5, z: 5.5 },
  { x: 26.5, z: -24.5 },
  { x: 26.5, z: 24.5 },
];

export interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  tint: number;
}

// Deterministic pseudo-random generator for stable tree placement
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateTownLayout(): {
  trees: TreePlacement[];
  colliders: ObstacleCollider[];
} {
  const rand = mulberry32(20261225);
  const trees: TreePlacement[] = [];
  const colliders: ObstacleCollider[] = [];

  // Monument collider
  colliders.push({
    x: TOWN_MONUMENT.x,
    z: TOWN_MONUMENT.z,
    radius: TOWN_MONUMENT.radius,
    kind: 'monument',
  });

  // Building colliders (approximated by overlapping circles for smooth sliding collision)
  for (const b of TOWN_BUILDINGS) {
    const r = Math.max(b.width, b.depth) * 0.45;
    colliders.push({ x: b.x, z: b.z, radius: r, kind: 'building' });
    if (b.width > b.depth + 1.4) {
      const offset = (b.width - b.depth) * 0.34;
      const cos = Math.cos(b.rotationY);
      const sin = Math.sin(b.rotationY);
      colliders.push({ x: b.x + cos * offset, z: b.z - sin * offset, radius: b.depth * 0.46, kind: 'building' });
      colliders.push({ x: b.x - cos * offset, z: b.z + sin * offset, radius: b.depth * 0.46, kind: 'building' });
    }
  }

  // Lamp colliders
  for (const lamp of TOWN_LAMPS) {
    colliders.push({ x: lamp.x, z: lamp.z, radius: 0.42, kind: 'lamp' });
  }

  // Scatter cozy village & alpine forest pines safely away from roads, creek, and buildings
  const tints = [0x1f4d3a, 0x265c45, 0x1b4332, 0x2b634b, 0x204e3b];
  let attempts = 0;
  while (trees.length < 150 && attempts < 2400) {
    attempts++;
    const x = (rand() - 0.5) * 150;
    const z = (rand() - 0.5) * 150;

    // Keep out of inner roads/plaza
    if (distanceToRoad(x, z) < 2.2) continue;
    // Keep out of creek
    if (Math.abs(x - creekCenterX(z)) < 4.5) continue;
    // Keep out of garage pad
    if (Math.hypot(x - GARAGE_PAD.x, z - GARAGE_PAD.z) < 6.0) continue;

    // Keep away from buildings
    let blocked = false;
    for (const b of TOWN_BUILDINGS) {
      if (Math.hypot(x - b.x, z - b.z) < Math.max(b.width, b.depth) * 0.72 + 2.1) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    // Keep spacing from other trees
    for (const t of trees) {
      if (Math.hypot(x - t.x, z - t.z) < 3.4) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    const scale = 0.85 + rand() * 0.45;
    const tint = tints[Math.floor(rand() * tints.length)];
    trees.push({ x, z, scale, tint });

    // Only trees inside/near playable bounds need collision circles
    if (Math.abs(x) < WORLD_PLAY_BOUND + 2 && Math.abs(z) < WORLD_PLAY_BOUND + 2) {
      colliders.push({ x, z, radius: 0.75 * scale, kind: 'tree' });
    }
  }

  return { trees, colliders };
}

export function generateDriftPositions(count: number, seedOffset: number): Array<{ x: number; z: number }> {
  const rand = mulberry32(9001 + seedOffset * 137);
  const candidates: Array<{ x: number; z: number }> = [];
  let attempts = 0;
  while (candidates.length < count && attempts < 1000) {
    attempts++;
    const x = (rand() - 0.5) * 68;
    const z = (rand() - 0.5) * 64;
    // Must sit squarely on a road or plaza, away from monument and garage pad
    if (distanceToRoad(x, z) > -1.3) continue;
    if (Math.hypot(x - TOWN_MONUMENT.x, z - TOWN_MONUMENT.z) < 4.5) continue;
    if (Math.hypot(x - GARAGE_PAD.x, z - GARAGE_PAD.z) < 6.0) continue;
    if (isOnBridge(x, z)) continue;

    let tooClose = false;
    for (const c of candidates) {
      if (Math.hypot(x - c.x, z - c.z) < 6.2) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    candidates.push({ x, z });
  }
  return candidates;
}
