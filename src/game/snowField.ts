import * as THREE from 'three';
import {
  SNOW_GRID_SIZE,
  SNOW_WORLD_SPAN,
  distanceToRoad,
  isCreekAt,
  isOnBridge,
} from './townMap';
import { MapId } from './types';

export interface ClearResult {
  cellsCleared: number;
  snowVolumeCleared: number;
  coinsEarned: number;
}

export class SnowField {
  public readonly size = SNOW_GRID_SIZE;
  public readonly span = SNOW_WORLD_SPAN;
  public readonly cellSize = SNOW_WORLD_SPAN / SNOW_GRID_SIZE;

  // R: debris depth (0..255), G: pushed berm (0..255), B: road mask (255=road, 0=ground), A: spray/wash warmth (0..255)
  public readonly data: Uint8Array;
  public readonly texture: THREE.DataTexture;

  private readonly snow: Float32Array;
  private readonly initialSnow: Float32Array;
  private readonly berm: Float32Array;
  private readonly salt: Float32Array;
  private readonly roadMask: Uint8Array;

  private mapId: MapId = 'alpine';
  private totalRoadSnowTarget = 0;
  private currentRoadSnowSum = 0;
  private dirty = true;

  constructor(initialMap: MapId = 'alpine') {
    const count = this.size * this.size;
    this.data = new Uint8Array(count * 4);
    this.snow = new Float32Array(count);
    this.initialSnow = new Float32Array(count);
    this.berm = new Float32Array(count);
    this.salt = new Float32Array(count);
    this.roadMask = new Uint8Array(count);

    this.texture = new THREE.DataTexture(this.data, this.size, this.size, THREE.RGBAFormat);
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;

    this.setMap(initialMap);
  }

  public setMap(mapId: MapId): void {
    this.mapId = mapId;
    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        const idx = gz * this.size + gx;
        const wx = this.gridToWorld(gx);
        const wz = this.gridToWorld(gz);
        const dRoad = distanceToRoad(wx, wz, mapId);
        const onCreek = isCreekAt(wx, wz, mapId) && !isOnBridge(wx, wz, mapId);
        const isRoad = dRoad <= 0.15 && !onCreek;
        this.roadMask[idx] = isRoad ? 1 : 0;
      }
    }
    this.dirty = true;
    this.syncTextureIfNeeded();
  }

  public gridToWorld(g: number): number {
    return ((g + 0.5) / this.size - 0.5) * this.span;
  }

  public worldToGrid(w: number): number {
    return Math.floor((w / this.span + 0.5) * this.size);
  }

  public resetForShift(baseDepth: number): void {
    this.totalRoadSnowTarget = 0;
    this.currentRoadSnowSum = 0;

    for (let gz = 0; gz < this.size; gz++) {
      for (let gx = 0; gx < this.size; gx++) {
        const idx = gz * this.size + gx;
        const wx = this.gridToWorld(gx);
        const wz = this.gridToWorld(gz);
        const onCreek = isCreekAt(wx, wz, this.mapId) && !isOnBridge(wx, wz, this.mapId);

        this.berm[idx] = 0;
        this.salt[idx] = 0;

        if (onCreek) {
          this.snow[idx] = 0;
          this.initialSnow[idx] = 0;
          continue;
        }

        const wave =
          Math.sin(wx * 0.19 + wz * 0.11) * 0.08 +
          Math.cos(wx * 0.07 - wz * 0.23) * 0.07;

        const isRoad = this.roadMask[idx] === 1;
        const depth = isRoad
          ? Math.max(0.45, Math.min(1.0, baseDepth + wave))
          : Math.max(0.55, Math.min(1.0, 0.78 + wave));

        this.snow[idx] = depth;
        this.initialSnow[idx] = depth;

        if (isRoad) {
          this.totalRoadSnowTarget += depth;
          this.currentRoadSnowSum += depth;
        }
      }
    }

    this.dirty = true;
    this.syncTextureIfNeeded();
  }

  public getClearedPercent(): number {
    if (this.totalRoadSnowTarget <= 0.001) return 100;
    const pct = (1 - this.currentRoadSnowSum / this.totalRoadSnowTarget) * 100;
    return Math.max(0, Math.min(100, pct));
  }

  public getSnowAtWorld(wx: number, wz: number): number {
    const gx = this.worldToGrid(wx);
    const gz = this.worldToGrid(wz);
    if (gx < 0 || gx >= this.size || gz < 0 || gz >= this.size) return 0;
    return this.snow[gz * this.size + gx];
  }

  /**
   * Carves snow/dust/mud along the plow blade line and pushes small berms to the sides.
   */
  public plowBlade(
    bladeCenterX: number,
    bladeCenterZ: number,
    rightX: number,
    rightZ: number,
    forwardX: number,
    forwardZ: number,
    halfWidth: number,
    saltLevel: number,
    saltCenterX: number,
    saltCenterZ: number,
    thermalLevel = 1,
  ): ClearResult {
    const reach = halfWidth + 1.1;
    const minGx = Math.max(0, this.worldToGrid(bladeCenterX - reach));
    const maxGx = Math.min(this.size - 1, this.worldToGrid(bladeCenterX + reach));
    const minGz = Math.max(0, this.worldToGrid(bladeCenterZ - reach));
    const maxGz = Math.min(this.size - 1, this.worldToGrid(bladeCenterZ + reach));

    let cellsCleared = 0;
    let snowVolumeCleared = 0;
    let roadSnowCleared = 0;

    for (let gz = minGz; gz <= maxGz; gz++) {
      const wz = this.gridToWorld(gz);
      for (let gx = minGx; gx <= maxGx; gx++) {
        const wx = this.gridToWorld(gx);
        const dx = wx - bladeCenterX;
        const dz = wz - bladeCenterZ;

        const alongRight = dx * rightX + dz * rightZ;
        const alongForward = dx * forwardX + dz * forwardZ;

        const absRight = Math.abs(alongRight);

        if (absRight <= halfWidth && alongForward >= -0.95 && alongForward <= 0.95) {
          const idx = gz * this.size + gx;
          const prev = this.snow[idx];
          const prevBerm = this.berm[idx];

          if (prev > 0.015 || prevBerm > 0.015) {
            const removed = prev;
            this.snow[idx] = 0;
            this.berm[idx] = 0;
            this.dirty = true;

            if (removed > 0.04) {
              cellsCleared++;
              snowVolumeCleared += removed;
              if (this.roadMask[idx] === 1) {
                roadSnowCleared += removed;
                this.currentRoadSnowSum = Math.max(0, this.currentRoadSnowSum - removed);
              }
            }
          }
        } else if (
          absRight > halfWidth &&
          absRight <= halfWidth + 0.85 &&
          alongForward >= -0.7 &&
          alongForward <= 0.55
        ) {
          const idx = gz * this.size + gx;
          if (this.roadMask[idx] === 0 && this.berm[idx] < 0.72) {
            this.berm[idx] = Math.min(0.75, this.berm[idx] + 0.12);
            this.dirty = true;
          }
        }
      }
    }

    if (saltLevel > 1) {
      const saltRadius = 1.0 + (saltLevel - 1) * 0.45;
      const sMinGx = Math.max(0, this.worldToGrid(saltCenterX - saltRadius));
      const sMaxGx = Math.min(this.size - 1, this.worldToGrid(saltCenterX + saltRadius));
      const sMinGz = Math.max(0, this.worldToGrid(saltCenterZ - saltRadius));
      const sMaxGz = Math.min(this.size - 1, this.worldToGrid(saltCenterZ + saltRadius));
      const rSq = saltRadius * saltRadius;

      for (let gz = sMinGz; gz <= sMaxGz; gz++) {
        const wz = this.gridToWorld(gz);
        for (let gx = sMinGx; gx <= sMaxGx; gx++) {
          const wx = this.gridToWorld(gx);
          const dSq = (wx - saltCenterX) ** 2 + (wz - saltCenterZ) ** 2;
          if (dSq <= rSq) {
            const idx = gz * this.size + gx;
            this.salt[idx] = 1.0;
            if (this.snow[idx] > 0.02) {
              const melt = Math.min(this.snow[idx], 0.35 + saltLevel * 0.11);
              this.snow[idx] -= melt;
              if (this.roadMask[idx] === 1) {
                roadSnowCleared += melt;
                this.currentRoadSnowSum = Math.max(0, this.currentRoadSnowSum - melt);
              }
              snowVolumeCleared += melt;
              if (melt > 0.15) cellsCleared++;
            }
            this.dirty = true;
          }
        }
      }
    }

    if (thermalLevel > 1) {
      const heatRadius = halfWidth + 0.5 + (thermalLevel - 1) * 0.25;
      const hMinGx = Math.max(0, this.worldToGrid(bladeCenterX - heatRadius));
      const hMaxGx = Math.min(this.size - 1, this.worldToGrid(bladeCenterX + heatRadius));
      const hMinGz = Math.max(0, this.worldToGrid(bladeCenterZ - heatRadius));
      const hMaxGz = Math.min(this.size - 1, this.worldToGrid(bladeCenterZ + heatRadius));
      const hrSq = heatRadius * heatRadius;
      const meltPower = 0.07 + (thermalLevel - 1) * 0.045;

      for (let gz = hMinGz; gz <= hMaxGz; gz++) {
        const wz = this.gridToWorld(gz);
        for (let gx = hMinGx; gx <= hMaxGx; gx++) {
          const wx = this.gridToWorld(gx);
          const dSq = (wx - bladeCenterX) ** 2 + (wz - bladeCenterZ) ** 2;
          if (dSq <= hrSq) {
            const idx = gz * this.size + gx;
            if (this.snow[idx] > 0.02) {
              const melt = Math.min(this.snow[idx], meltPower);
              this.snow[idx] -= melt;
              if (this.roadMask[idx] === 1) {
                roadSnowCleared += melt;
                this.currentRoadSnowSum = Math.max(0, this.currentRoadSnowSum - melt);
              }
              snowVolumeCleared += melt;
              this.dirty = true;
            }
          }
        }
      }
    }

    // Tight economy: players earn ~$75-$140 in Shift 1 and must grind for expensive rigs & upgrades
    const coinsEarned = roadSnowCleared * 0.45 + (snowVolumeCleared - roadSnowCleared) * 0.1;
    return { cellsCleared, snowVolumeCleared, coinsEarned };
  }

  public stampTireTrack(wx: number, wz: number, radius = 0.38): void {
    const gx = this.worldToGrid(wx);
    const gz = this.worldToGrid(wz);
    const rCells = Math.max(1, Math.ceil(radius / this.cellSize));
    for (let dz = -rCells; dz <= rCells; dz++) {
      for (let dx = -rCells; dx <= rCells; dx++) {
        const nx = gx + dx;
        const nz = gz + dz;
        if (nx < 0 || nx >= this.size || nz < 0 || nz >= this.size) continue;
        const idx = nz * this.size + nx;
        if (this.snow[idx] > 0.25) {
          this.snow[idx] = Math.max(0.22, this.snow[idx] - 0.12);
          if (this.roadMask[idx] === 1) {
            this.currentRoadSnowSum = Math.max(0, this.currentRoadSnowSum - 0.12);
          }
          this.dirty = true;
        }
      }
    }
  }

  public decaySalt(dt: number): void {
    let changed = false;
    const step = dt * 0.32;
    for (let i = 0; i < this.salt.length; i++) {
      if (this.salt[i] > 0) {
        this.salt[i] = Math.max(0, this.salt[i] - step);
        changed = true;
      }
    }
    if (changed) this.dirty = true;
  }

  public syncTextureIfNeeded(): void {
    if (!this.dirty) return;
    this.dirty = false;

    const len = this.size * this.size;
    for (let i = 0; i < len; i++) {
      const o = i * 4;
      this.data[o] = Math.min(255, Math.round(this.snow[i] * 255));
      this.data[o + 1] = Math.min(255, Math.round(this.berm[i] * 255));
      this.data[o + 2] = this.roadMask[i] ? 255 : 0;
      this.data[o + 3] = Math.min(255, Math.round(this.salt[i] * 255));
    }
    this.texture.needsUpdate = true;
  }

  public fillRadarPixels(pixels: Uint8ClampedArray, outSize: number): void {
    const step = this.size / outSize;
    for (let y = 0; y < outSize; y++) {
      const gz = Math.min(this.size - 1, Math.floor(y * step));
      for (let x = 0; x < outSize; x++) {
        const gx = Math.min(this.size - 1, Math.floor(x * step));
        const idx = gz * this.size + gx;
        const p = (y * outSize + x) * 4;
        const isRoad = this.roadMask[idx] === 1;
        const snowVal = this.snow[idx];

        if (isRoad) {
          if (snowVal > 0.14) {
            if (this.mapId === 'desert') {
              pixels[p] = 242;
              pixels[p + 1] = 202;
              pixels[p + 2] = 148;
            } else if (this.mapId === 'mud') {
              pixels[p] = 138;
              pixels[p + 1] = 96;
              pixels[p + 2] = 64;
            } else if (this.mapId === 'flood') {
              pixels[p] = 96;
              pixels[p + 1] = 186;
              pixels[p + 2] = 238;
            } else if (this.mapId === 'quarry') {
              pixels[p] = 176;
              pixels[p + 1] = 158;
              pixels[p + 2] = 138;
            } else if (this.mapId === 'volcano') {
              pixels[p] = 112;
              pixels[p + 1] = 104;
              pixels[p + 2] = 104;
            } else {
              pixels[p] = 226;
              pixels[p + 1] = 240;
              pixels[p + 2] = 254;
            }
            pixels[p + 3] = 255;
          } else {
            if (this.mapId === 'desert') {
              pixels[p] = 84; pixels[p + 1] = 62; pixels[p + 2] = 52;
            } else if (this.mapId === 'mud') {
              pixels[p] = 74; pixels[p + 1] = 56; pixels[p + 2] = 44;
            } else if (this.mapId === 'flood') {
              pixels[p] = 52; pixels[p + 1] = 64; pixels[p + 2] = 78;
            } else if (this.mapId === 'volcano') {
              pixels[p] = 42; pixels[p + 1] = 36; pixels[p + 2] = 38;
            } else {
              pixels[p] = 44; pixels[p + 1] = 57; pixels[p + 2] = 74;
            }
            pixels[p + 3] = 255;
          }
        } else {
          const wx = this.gridToWorld(gx);
          const wz = this.gridToWorld(gz);
          if (isCreekAt(wx, wz, this.mapId)) {
            if (this.mapId === 'desert') {
              pixels[p] = 160; pixels[p + 1] = 92; pixels[p + 2] = 62;
            } else if (this.mapId === 'mud') {
              pixels[p] = 92; pixels[p + 1] = 64; pixels[p + 2] = 42;
            } else if (this.mapId === 'flood') {
              pixels[p] = 30; pixels[p + 1] = 136; pixels[p + 2] = 200;
            } else if (this.mapId === 'quarry') {
              pixels[p] = 52; pixels[p + 1] = 74; pixels[p + 2] = 96;
            } else if (this.mapId === 'volcano') {
              pixels[p] = 235; pixels[p + 1] = 92; pixels[p + 2] = 28;
            } else {
              pixels[p] = 56; pixels[p + 1] = 128; pixels[p + 2] = 184;
            }
          } else {
            if (this.mapId === 'desert') {
              pixels[p] = 66; pixels[p + 1] = 40; pixels[p + 2] = 28;
            } else if (this.mapId === 'mud') {
              pixels[p] = 54; pixels[p + 1] = 38; pixels[p + 2] = 26;
            } else if (this.mapId === 'flood') {
              pixels[p] = 28; pixels[p + 1] = 52; pixels[p + 2] = 64;
            } else if (this.mapId === 'volcano') {
              pixels[p] = 30; pixels[p + 1] = 22; pixels[p + 2] = 24;
            } else {
              pixels[p] = 22; pixels[p + 1] = 34; pixels[p + 2] = 50;
            }
          }
          pixels[p + 3] = 220;
        }
      }
    }
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
