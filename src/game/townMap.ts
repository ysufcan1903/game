import { MapId } from './types';

export interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
  kind: 'building' | 'tree' | 'monument' | 'lamp';
}

export interface BuildingSpec {
  id: string;
  kind: 'garage' | 'bakery' | 'lodge' | 'store' | 'chalet' | 'cabin' | 'depot' | 'silo' | 'saloon';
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

export interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  tint: number;
}

export const WORLD_PLAY_BOUND = 44.5;
export const SNOW_GRID_SIZE = 160;
export const SNOW_WORLD_SPAN = 96; // covers [-48, 48] on X and Z

export function getMapGaragePad(mapId: MapId): { x: number; z: number; radius: number } {
  if (mapId === 'desert') return { x: 0, z: -24, radius: 4.8 };
  if (mapId === 'mud') return { x: -24, z: -20, radius: 4.8 };
  if (mapId === 'flood') return { x: -25, z: -20, radius: 4.8 };
  if (mapId === 'quarry') return { x: -24, z: -18, radius: 4.8 };
  if (mapId === 'volcano') return { x: -22, z: -20, radius: 4.8 };
  return { x: -23, z: -15, radius: 4.6 };
}

export function getMapMonument(mapId: MapId): { x: number; z: number; radius: number } {
  if (mapId === 'desert') return { x: 2, z: 2, radius: 2.8 };
  if (mapId === 'mud') return { x: -2, z: 2, radius: 2.7 };
  if (mapId === 'flood') return { x: -8, z: 0, radius: 2.7 };
  if (mapId === 'quarry') return { x: -4, z: 0, radius: 2.7 };
  if (mapId === 'volcano') return { x: 0, z: 0, radius: 2.8 };
  return { x: -12, z: 0, radius: 2.55 };
}

// Backward-compatible defaults for alpine references if needed
export const GARAGE_PAD = { x: -23, z: -15, radius: 4.6 };
export const TOWN_MONUMENT = { x: -12, z: 0, radius: 2.55 };

export function creekCenterX(z: number, mapId: MapId = 'alpine'): number {
  if (mapId === 'desert') {
    return -18.5 + Math.cos(z * 0.08) * 3.8;
  }
  if (mapId === 'mud') {
    return 15.5 + Math.sin(z * 0.075) * 4.2;
  }
  if (mapId === 'flood') {
    return 16.5 + Math.sin(z * 0.04) * 1.6;
  }
  if (mapId === 'quarry') {
    return 18.0 + Math.sin(z * 0.055) * 2.0;
  }
  if (mapId === 'volcano') {
    return 17.5 + Math.cos(z * 0.09) * 3.4;
  }
  return 14.5 + Math.sin(z * 0.085) * 3.1;
}

export function isCreekAt(x: number, z: number, mapId: MapId = 'alpine'): boolean {
  const cx = creekCenterX(z, mapId);
  const halfW = mapId === 'flood' ? 4.3 : mapId === 'quarry' ? 3.1 : 3.4;
  return Math.abs(x - cx) < halfW;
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
export function distanceToRoad(x: number, z: number, mapId: MapId = 'alpine'): number {
  let minD = 999;

  if (mapId === 'desert') {
    // Desert Dunes: Sweeping desert highway loop, diagonal shortcut, and oasis trading plaza
    minD = Math.min(minD, distToSegment(x, z, -33, -29, 33, -29) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, 29, 33, 29) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, -29, -33, 29) - 4.4);
    minD = Math.min(minD, distToSegment(x, z, 33, -29, 33, 29) - 4.4);
    minD = Math.min(minD, distToSegment(x, z, -33, 2, -10, -4) - 4.8);
    minD = Math.min(minD, distToSegment(x, z, -10, -4, 12, 5) - 4.8);
    minD = Math.min(minD, distToSegment(x, z, 12, 5, 33, -2) - 4.8);
    minD = Math.min(minD, distToSegment(x, z, 2, -29, 2, 29) - 4.3);
    minD = Math.min(minD, distToSegment(x, z, 14, -29, 33, -10) - 3.9);
    const plazaDist = Math.hypot(x - 2, z - 2) - 11.2;
    minD = Math.min(minD, plazaDist);
    return minD;
  }

  if (mapId === 'mud') {
    // Arid Mud Flats: Winding badland trails + twin ranch loops
    minD = Math.min(minD, distToSegment(x, z, -33, -30, 33, -30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, 30, 33, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, -30, -33, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, 33, -30, 33, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, -10, -4, 2) - 4.8);
    minD = Math.min(minD, distToSegment(x, z, -4, 2, 33, 0) - 4.9);
    minD = Math.min(minD, distToSegment(x, z, -8, -30, -8, 30) - 4.4);
    minD = Math.min(minD, distToSegment(x, z, -33, -20, -20, -20) - 3.8);
    const plazaDist = Math.hypot(x + 2, z - 2) - 11.5;
    minD = Math.min(minD, plazaDist);
    return minD;
  }

  if (mapId === 'flood') {
    // Flood Harbor: Crisp coastal promenade & twin harbor bridges
    minD = Math.min(minD, distToSegment(x, z, -33, -30, 33, -30) - 4.6);
    minD = Math.min(minD, distToSegment(x, z, -33, 30, 33, 30) - 4.6);
    minD = Math.min(minD, distToSegment(x, z, -33, -30, -33, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, 33, -30, 33, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, 0, 33, 0) - 5.1);
    minD = Math.min(minD, distToSegment(x, z, -10, -30, -10, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -33, -20, -20, -20) - 3.8);
    minD = Math.min(minD, distToSegment(x, z, 33, -15, 22, -15) - 3.8);
    const plazaDist = Math.hypot(x + 8, z - 0) - 11.8;
    minD = Math.min(minD, plazaDist);
    return minD;
  }

  if (mapId === 'quarry') {
    // Ashford Industrial Quarry: Heavy haul perimeter, twin freight yards, and diagonal ramp
    minD = Math.min(minD, distToSegment(x, z, -34, -31, 34, -31) - 4.6);
    minD = Math.min(minD, distToSegment(x, z, -34, 31, 34, 31) - 4.6);
    minD = Math.min(minD, distToSegment(x, z, -34, -31, -34, 31) - 4.6);
    minD = Math.min(minD, distToSegment(x, z, 34, -31, 34, 31) - 4.6);
    minD = Math.min(minD, distToSegment(x, z, -34, 0, 34, 0) - 5.0);
    minD = Math.min(minD, distToSegment(x, z, -6, -31, -6, 31) - 4.8);
    minD = Math.min(minD, distToSegment(x, z, -34, -18, -18, -18) - 4.0);
    minD = Math.min(minD, distToSegment(x, z, -6, -18, 10, -31) - 3.8);
    const yardDist = Math.hypot(x + 4, z - 0) - 11.5;
    minD = Math.min(minD, yardDist);
    return minD;
  }

  if (mapId === 'volcano') {
    // Volcanic Ridge: Basalt switchbacks & caldera loop around glowing magma gorge
    minD = Math.min(minD, distToSegment(x, z, -32, -30, 32, -30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -32, 30, 32, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -32, -30, -32, 30) - 4.4);
    minD = Math.min(minD, distToSegment(x, z, 32, -30, 32, 30) - 4.4);
    minD = Math.min(minD, distToSegment(x, z, -32, 0, 32, 0) - 4.9);
    minD = Math.min(minD, distToSegment(x, z, 0, -30, 0, 30) - 4.5);
    minD = Math.min(minD, distToSegment(x, z, -32, -20, -18, -20) - 3.8);
    minD = Math.min(minD, distToSegment(x, z, -32, 16, -14, 30) - 3.8);
    const plazaDist = Math.hypot(x - 0, z - 0) - 11.4;
    minD = Math.min(minD, plazaDist);
    return minD;
  }

  // Alpine (Frostcrest Village)
  minD = Math.min(minD, distToSegment(x, z, -32, -30, -32, 30) - 4.3);
  minD = Math.min(minD, distToSegment(x, z, 32, -30, 32, 30) - 4.3);
  minD = Math.min(minD, distToSegment(x, z, -32, -30, 32, -30) - 4.3);
  minD = Math.min(minD, distToSegment(x, z, -32, 30, 32, 30) - 4.3);
  minD = Math.min(minD, distToSegment(x, z, -32, 0, 32, 0) - 4.8);
  minD = Math.min(minD, distToSegment(x, z, -12, -30, -12, 30) - 4.2);
  minD = Math.min(minD, distToSegment(x, z, -32, -15, -21, -15) - 3.6);

  const plazaDist = Math.hypot(x - TOWN_MONUMENT.x, z - TOWN_MONUMENT.z) - 12.2;
  minD = Math.min(minD, plazaDist);

  return minD;
}

export function isTownSquareCobble(x: number, z: number, mapId: MapId = 'alpine'): boolean {
  const mon = getMapMonument(mapId);
  const r = mapId === 'alpine' ? 12.2 : 11.4;
  return Math.hypot(x - mon.x, z - mon.z) <= r;
}

export function isOnBridge(x: number, z: number, mapId: MapId = 'alpine'): boolean {
  const cx = creekCenterX(z, mapId);
  const nearCreek = Math.abs(x - cx) <= 4.7;
  if (!nearCreek) return false;
  if (mapId === 'desert') {
    return Math.abs(z) <= 5.2 || Math.abs(z + 29) <= 4.6 || Math.abs(z - 29) <= 4.6;
  }
  if (mapId === 'quarry') {
    return Math.abs(z) <= 5.2 || Math.abs(z + 31) <= 4.8 || Math.abs(z - 31) <= 4.8;
  }
  return Math.abs(z) <= 5.1 || Math.abs(z + 30) <= 4.7 || Math.abs(z - 30) <= 4.7;
}

export function getMapBridges(mapId: MapId): BridgeSpec[] {
  if (mapId === 'desert') {
    return [
      { x: creekCenterX(-29, 'desert'), z: -29, length: 9.6, width: 9.4 },
      { x: creekCenterX(-1, 'desert'), z: -1, length: 9.8, width: 10.2 },
      { x: creekCenterX(29, 'desert'), z: 29, length: 9.6, width: 9.4 },
    ];
  }
  if (mapId === 'mud') {
    return [
      { x: creekCenterX(-30, 'mud'), z: -30, length: 9.6, width: 9.4 },
      { x: creekCenterX(0, 'mud'), z: 0, length: 9.8, width: 10.2 },
      { x: creekCenterX(30, 'mud'), z: 30, length: 9.6, width: 9.4 },
    ];
  }
  if (mapId === 'flood') {
    return [
      { x: creekCenterX(-30, 'flood'), z: -30, length: 11.2, width: 9.8 },
      { x: creekCenterX(0, 'flood'), z: 0, length: 11.4, width: 10.6 },
      { x: creekCenterX(30, 'flood'), z: 30, length: 11.2, width: 9.8 },
    ];
  }
  if (mapId === 'quarry') {
    return [
      { x: creekCenterX(-31, 'quarry'), z: -31, length: 9.2, width: 9.6 },
      { x: creekCenterX(0, 'quarry'), z: 0, length: 9.4, width: 10.4 },
      { x: creekCenterX(31, 'quarry'), z: 31, length: 9.2, width: 9.6 },
    ];
  }
  if (mapId === 'volcano') {
    return [
      { x: creekCenterX(-30, 'volcano'), z: -30, length: 9.4, width: 9.4 },
      { x: creekCenterX(0, 'volcano'), z: 0, length: 9.8, width: 10.2 },
      { x: creekCenterX(30, 'volcano'), z: 30, length: 9.4, width: 9.4 },
    ];
  }
  return [
    { x: creekCenterX(-30, 'alpine'), z: -30, length: 9.2, width: 9.2 },
    { x: creekCenterX(0, 'alpine'), z: 0, length: 9.6, width: 10.0 },
    { x: creekCenterX(30, 'alpine'), z: 30, length: 9.2, width: 9.2 },
  ];
}

export function getMapBuildings(mapId: MapId): BuildingSpec[] {
  if (mapId === 'desert') {
    return [
      { id: 'desert-garage', kind: 'garage', x: 0, z: -38.5, width: 9.0, depth: 6.0, height: 4.3, rotationY: 0, wallColor: '#c2704a', roofColor: '#5c3424', trimColor: '#fbbf24' },
      { id: 'desert-saloon', kind: 'saloon', x: -10, z: -16, width: 8.6, depth: 6.2, height: 5.0, rotationY: 0, wallColor: '#b86843', roofColor: '#4e2d20', trimColor: '#fde68a' },
      { id: 'desert-motel', kind: 'store', x: 18, z: -14, width: 9.4, depth: 5.4, height: 4.2, rotationY: -Math.PI * 0.25, wallColor: '#d48b5c', roofColor: '#693c28', trimColor: '#fef3c7' },
      { id: 'desert-diner', kind: 'bakery', x: -10, z: 17, width: 7.4, depth: 5.6, height: 4.4, rotationY: Math.PI, wallColor: '#c8754b', roofColor: '#3f2e28', trimColor: '#f59e0b' },
      { id: 'desert-post', kind: 'cabin', x: 20, z: 17, width: 6.4, depth: 5.2, height: 4.0, rotationY: Math.PI, wallColor: '#b56744', roofColor: '#553224', trimColor: '#fde68a' },
      { id: 'desert-west-shack', kind: 'cabin', x: -41.5, z: -14, width: 5.8, depth: 5.0, height: 3.9, rotationY: Math.PI * 0.5, wallColor: '#aa5f3e', roofColor: '#4b2d22', trimColor: '#f5deb3' },
      { id: 'desert-east-shack', kind: 'cabin', x: 41.5, z: 12, width: 5.8, depth: 5.0, height: 4.1, rotationY: -Math.PI * 0.5, wallColor: '#c27952', roofColor: '#573324', trimColor: '#fef3c7' },
    ];
  }

  if (mapId === 'mud') {
    return [
      { id: 'mud-garage', kind: 'garage', x: -24, z: -26.5, width: 8.8, depth: 6.0, height: 4.2, rotationY: 0, wallColor: '#8f6240', roofColor: '#422c1d', trimColor: '#f59e0b' },
      { id: 'mud-barn', kind: 'lodge', x: 2, z: -17, width: 9.2, depth: 6.4, height: 5.3, rotationY: 0, wallColor: '#9c4932', roofColor: '#382a23', trimColor: '#fde68a' },
      { id: 'mud-silo', kind: 'silo', x: -21, z: 17, width: 6.2, depth: 6.2, height: 6.5, rotationY: 0, wallColor: '#8c7a6b', roofColor: '#4a3d33', trimColor: '#f59e0b' },
      { id: 'mud-outpost', kind: 'saloon', x: 5, z: 18, width: 8.0, depth: 5.6, height: 4.6, rotationY: Math.PI, wallColor: '#7a5841', roofColor: '#3b281c', trimColor: '#fbbf24' },
      { id: 'mud-depot-east', kind: 'depot', x: 26, z: -15, width: 6.4, depth: 5.4, height: 4.4, rotationY: -Math.PI * 0.5, wallColor: '#695243', roofColor: '#2d221c', trimColor: '#fb923c' },
      { id: 'mud-shack-west', kind: 'cabin', x: -41.5, z: 8, width: 5.8, depth: 5.0, height: 4.0, rotationY: Math.PI * 0.5, wallColor: '#876047', roofColor: '#3d2a1f', trimColor: '#fde68a' },
    ];
  }

  if (mapId === 'flood') {
    return [
      { id: 'flood-garage', kind: 'garage', x: -25, z: -26.5, width: 8.8, depth: 6.0, height: 4.3, rotationY: 0, wallColor: '#3f769c', roofColor: '#1e3a5f', trimColor: '#38bdf8' },
      { id: 'flood-marina', kind: 'lodge', x: 2, z: -16.5, width: 9.0, depth: 6.0, height: 5.1, rotationY: 0, wallColor: '#e2e8f0', roofColor: '#2563eb', trimColor: '#fbbf24' },
      { id: 'flood-cafe', kind: 'bakery', x: -22, z: 17.5, width: 7.4, depth: 5.6, height: 4.4, rotationY: Math.PI, wallColor: '#569ec4', roofColor: '#1e40af', trimColor: '#fef3c7' },
      { id: 'flood-market', kind: 'store', x: 2, z: 16.5, width: 8.2, depth: 5.6, height: 4.5, rotationY: Math.PI, wallColor: '#f1f5f9', roofColor: '#0284c7', trimColor: '#f59e0b' },
      { id: 'flood-boathouse', kind: 'chalet', x: 26, z: -21.5, width: 6.4, depth: 5.2, height: 4.3, rotationY: 0, wallColor: '#60a5fa', roofColor: '#1e3a8a', trimColor: '#fde68a' },
      { id: 'flood-dock-east', kind: 'depot', x: 42, z: 14, width: 6.0, depth: 5.4, height: 4.4, rotationY: -Math.PI * 0.5, wallColor: '#475569', roofColor: '#0f172a', trimColor: '#38bdf8' },
      { id: 'flood-west-villa', kind: 'chalet', x: -41.5, z: 12, width: 5.8, depth: 5.0, height: 4.2, rotationY: Math.PI * 0.5, wallColor: '#cbd5e1', roofColor: '#1d4ed8', trimColor: '#fbbf24' },
    ];
  }

  if (mapId === 'quarry') {
    return [
      { id: 'quarry-garage', kind: 'garage', x: -24, z: -24.5, width: 9.2, depth: 6.2, height: 4.6, rotationY: 0, wallColor: '#475569', roofColor: '#1e293b', trimColor: '#f59e0b' },
      { id: 'quarry-depot-north', kind: 'depot', x: 4, z: -14, width: 10.2, depth: 6.4, height: 5.2, rotationY: 0, wallColor: '#3b495e', roofColor: '#1e293b', trimColor: '#fbbf24' },
      { id: 'quarry-silo-1', kind: 'silo', x: -21, z: 16, width: 6.4, depth: 6.4, height: 6.8, rotationY: 0, wallColor: '#64748b', roofColor: '#334155', trimColor: '#f59e0b' },
      { id: 'quarry-depot-south', kind: 'depot', x: 6, z: 17, width: 8.8, depth: 5.8, height: 4.8, rotationY: Math.PI, wallColor: '#4b5563', roofColor: '#1f2937', trimColor: '#fb7185' },
      { id: 'quarry-crusher-east', kind: 'silo', x: 26, z: -15, width: 6.2, depth: 6.2, height: 6.4, rotationY: 0, wallColor: '#526071', roofColor: '#1e293b', trimColor: '#f59e0b' },
      { id: 'quarry-west-office', kind: 'depot', x: -42, z: 12, width: 6.2, depth: 5.4, height: 4.3, rotationY: Math.PI * 0.5, wallColor: '#334155', roofColor: '#0f172a', trimColor: '#38bdf8' },
      { id: 'quarry-east-bay', kind: 'depot', x: 42, z: 14, width: 6.2, depth: 5.6, height: 4.5, rotationY: -Math.PI * 0.5, wallColor: '#475569', roofColor: '#1e293b', trimColor: '#f59e0b' },
    ];
  }

  if (mapId === 'volcano') {
    return [
      { id: 'volcano-garage', kind: 'garage', x: -22, z: -26.5, width: 9.0, depth: 6.0, height: 4.5, rotationY: 0, wallColor: '#3f3636', roofColor: '#1c1717', trimColor: '#f97316' },
      { id: 'volcano-obs-north', kind: 'depot', x: 10, z: -16, width: 9.2, depth: 6.0, height: 5.1, rotationY: 0, wallColor: '#4a3d3d', roofColor: '#1f1818', trimColor: '#fb923c' },
      { id: 'volcano-silo', kind: 'silo', x: -19, z: 16, width: 6.2, depth: 6.2, height: 6.5, rotationY: 0, wallColor: '#524747', roofColor: '#261e1e', trimColor: '#ef4444' },
      { id: 'volcano-bunker-south', kind: 'depot', x: 8, z: 17, width: 8.6, depth: 5.8, height: 4.7, rotationY: Math.PI, wallColor: '#383030', roofColor: '#181313', trimColor: '#f59e0b' },
      { id: 'volcano-east-rig', kind: 'silo', x: 26, z: -15, width: 6.0, depth: 6.0, height: 6.2, rotationY: 0, wallColor: '#453b3b', roofColor: '#1c1717', trimColor: '#fb7185' },
      { id: 'volcano-west-station', kind: 'cabin', x: -41.5, z: 6, width: 5.8, depth: 5.2, height: 4.1, rotationY: Math.PI * 0.5, wallColor: '#403535', roofColor: '#1a1414', trimColor: '#fb923c' },
    ];
  }

  return [
    { id: 'plow-garage', kind: 'garage', x: -23, z: -22.5, width: 8.4, depth: 5.8, height: 4.1, rotationY: 0, wallColor: '#8d5b3c', roofColor: '#364152', trimColor: '#f59e0b' },
    { id: 'timber-lodge', kind: 'lodge', x: 0.5, z: -16.5, width: 8.8, depth: 6.4, height: 5.4, rotationY: 0, wallColor: '#6f4730', roofColor: '#2c3e50', trimColor: '#e5c185' },
    { id: 'alpine-bakery', kind: 'bakery', x: -22, z: 18.5, width: 7.2, depth: 5.6, height: 4.4, rotationY: Math.PI, wallColor: '#c97a5b', roofColor: '#3c4a5c', trimColor: '#fef3c7' },
    { id: 'general-store', kind: 'store', x: -0.5, z: 14.5, width: 7.4, depth: 5.4, height: 4.5, rotationY: Math.PI, wallColor: '#5c7267', roofColor: '#35404d', trimColor: '#f4d9a6' },
    { id: 'pine-cabin-mid', kind: 'cabin', x: 1.5, z: 22.8, width: 5.2, depth: 4.6, height: 3.8, rotationY: -Math.PI * 0.5, wallColor: '#7b5239', roofColor: '#2d3748', trimColor: '#e8cfa4' },
    { id: 'east-chalet-north', kind: 'chalet', x: 23.8, z: -15, width: 5.6, depth: 5.0, height: 4.2, rotationY: Math.PI * 0.5, wallColor: '#9c6644', roofColor: '#334155', trimColor: '#f7e1b5' },
    { id: 'east-chalet-south', kind: 'chalet', x: 23.8, z: 15, width: 5.8, depth: 5.2, height: 4.3, rotationY: -Math.PI * 0.5, wallColor: '#697a89', roofColor: '#2a3545', trimColor: '#fde68a' },
    { id: 'west-cottage-1', kind: 'cabin', x: -41.5, z: -16, width: 5.6, depth: 5.0, height: 4.0, rotationY: Math.PI * 0.5, wallColor: '#87573c', roofColor: '#303b4a', trimColor: '#f5deb3' },
    { id: 'west-cottage-2', kind: 'cabin', x: -41.5, z: 15, width: 5.4, depth: 4.8, height: 3.9, rotationY: Math.PI * 0.5, wallColor: '#6b4c3b', roofColor: '#344152', trimColor: '#fde68a' },
    { id: 'east-cottage-outer', kind: 'cabin', x: 41.5, z: 4, width: 5.8, depth: 5.2, height: 4.2, rotationY: -Math.PI * 0.5, wallColor: '#9a5f42', roofColor: '#2e3a4b', trimColor: '#fef3c7' },
  ];
}

export function getMapLamps(mapId: MapId): LampSpec[] {
  if (mapId === 'desert') {
    return [
      { x: -27, z: -23 }, { x: -6, z: -23 }, { x: 9, z: -23 }, { x: 27, z: -23 },
      { x: -27, z: 23 }, { x: -6, z: 23 }, { x: 9, z: 23 }, { x: 27, z: 23 },
      { x: -6, z: -6 }, { x: 11, z: -6 }, { x: -6, z: 10 }, { x: 11, z: 10 },
    ];
  }
  if (mapId === 'quarry') {
    return [
      { x: -28, z: -6 }, { x: -28, z: 6 }, { x: -12, z: -6 }, { x: -12, z: 6 },
      { x: 2, z: -6 }, { x: 2, z: 6 }, { x: 28, z: -6 }, { x: 28, z: 6 },
      { x: -12, z: -25 }, { x: 28, z: -25 }, { x: -12, z: 25 }, { x: 28, z: 25 },
    ];
  }
  if (mapId === 'volcano' || mapId === 'mud' || mapId === 'flood') {
    return [
      { x: -27, z: -6 }, { x: -27, z: 6 }, { x: -12, z: -6 }, { x: -12, z: 6 },
      { x: 6, z: -6 }, { x: 6, z: 6 }, { x: 27, z: -6 }, { x: 27, z: 6 },
      { x: -12, z: -24 }, { x: 27, z: -24 }, { x: -12, z: 24 }, { x: 27, z: 24 },
    ];
  }
  return [
    { x: -26.5, z: -5.5 }, { x: -26.5, z: 5.5 }, { x: -1.5, z: -5.5 }, { x: -1.5, z: 5.5 },
    { x: -17.5, z: -24.5 }, { x: -6.5, z: -24.5 }, { x: -17.5, z: 24.5 }, { x: -6.5, z: 24.5 },
    { x: 26.5, z: -5.5 }, { x: 26.5, z: 5.5 }, { x: 26.5, z: -24.5 }, { x: 26.5, z: 24.5 },
  ];
}

// Deterministic pseudo-random generator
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

export function generateTownLayout(mapId: MapId = 'alpine'): {
  trees: TreePlacement[];
  colliders: ObstacleCollider[];
} {
  const seedMap: Record<MapId, number> = {
    alpine: 20261225,
    desert: 40499,
    mud: 55117,
    flood: 66231,
    quarry: 77123,
    volcano: 88941,
  };
  const rand = mulberry32(seedMap[mapId]);
  const trees: TreePlacement[] = [];
  const colliders: ObstacleCollider[] = [];

  const monument = getMapMonument(mapId);
  const garagePad = getMapGaragePad(mapId);
  const buildings = getMapBuildings(mapId);
  const lamps = getMapLamps(mapId);

  colliders.push({
    x: monument.x,
    z: monument.z,
    radius: monument.radius,
    kind: 'monument',
  });

  for (const b of buildings) {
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

  for (const lamp of lamps) {
    colliders.push({ x: lamp.x, z: lamp.z, radius: 0.42, kind: 'lamp' });
  }

  const tintPalette: Record<MapId, number[]> = {
    alpine: [0x1f4d3a, 0x265c45, 0x1b4332, 0x2b634b, 0x204e3b],
    desert: [0x3d7a47, 0x4b8b52, 0x568d4c, 0xa86442, 0x94553a],
    mud: [0x6b4e35, 0x5c4632, 0x7a5c3c, 0x595138, 0x4d3a2a],
    flood: [0x1d6f4e, 0x278059, 0x155e44, 0x2e8b57, 0x0f766e],
    quarry: [0x475569, 0x525d6d, 0x64748b, 0x3f4c5c, 0x57534e],
    volcano: [0x2e2525, 0x3d2e2a, 0x4a2923, 0x262020, 0x52322b],
  };
  const tints = tintPalette[mapId];

  const targetProps = mapId === 'alpine' ? 150 : 125;
  let attempts = 0;
  while (trees.length < targetProps && attempts < 2400) {
    attempts++;
    const x = (rand() - 0.5) * 150;
    const z = (rand() - 0.5) * 150;

    if (distanceToRoad(x, z, mapId) < 2.4) continue;
    if (Math.abs(x - creekCenterX(z, mapId)) < 5.2) continue;
    if (Math.hypot(x - garagePad.x, z - garagePad.z) < 6.4) continue;

    let blocked = false;
    for (const b of buildings) {
      if (Math.hypot(x - b.x, z - b.z) < Math.max(b.width, b.depth) * 0.75 + 2.2) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    for (const t of trees) {
      if (Math.hypot(x - t.x, z - t.z) < 3.6) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    const scale = 0.85 + rand() * 0.5;
    const tint = tints[Math.floor(rand() * tints.length)];
    trees.push({ x, z, scale, tint });

    if (Math.abs(x) < WORLD_PLAY_BOUND + 2 && Math.abs(z) < WORLD_PLAY_BOUND + 2) {
      colliders.push({ x, z, radius: 0.8 * scale, kind: 'tree' });
    }
  }

  return { trees, colliders };
}

export function generateDriftPositions(
  count: number,
  seedOffset: number,
  mapId: MapId = 'alpine',
): Array<{ x: number; z: number }> {
  const saltMap: Record<MapId, number> = {
    alpine: 0,
    desert: 3000,
    mud: 4500,
    flood: 5200,
    quarry: 6000,
    volcano: 7500,
  };
  const rand = mulberry32(9001 + saltMap[mapId] + seedOffset * 137);
  const candidates: Array<{ x: number; z: number }> = [];
  const mon = getMapMonument(mapId);
  const pad = getMapGaragePad(mapId);

  let attempts = 0;
  while (candidates.length < count && attempts < 1200) {
    attempts++;
    const x = (rand() - 0.5) * 68;
    const z = (rand() - 0.5) * 64;
    if (distanceToRoad(x, z, mapId) > -1.3) continue;
    if (Math.hypot(x - mon.x, z - mon.z) < 4.8) continue;
    if (Math.hypot(x - pad.x, z - pad.z) < 6.4) continue;
    if (isOnBridge(x, z, mapId)) continue;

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
