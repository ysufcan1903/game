import * as THREE from 'three';
import {
  SNOW_WORLD_SPAN,
  TOWN_MONUMENT,
  GARAGE_PAD,
  creekCenterX,
  distanceToRoad,
  isCreekAt,
  isOnBridge,
  isTownSquareCobble,
  BuildingSpec,
  BridgeSpec,
  LampSpec,
  TreePlacement,
} from './townMap';
import { VehicleId } from './types';

export interface TruckRig {
  root: THREE.Group;
  chassisGroup: THREE.Group;
  cabMaterial: THREE.MeshPhysicalMaterial;
  bladeGroup: THREE.Group;
  wingLeft: THREE.Mesh;
  wingRight: THREE.Mesh;
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  wheelMeshes: THREE.Object3D[];
  beaconPivot: THREE.Group;
  beaconGlow: THREE.Mesh;
  saltSpinner: THREE.Mesh;
  headlightLeft: THREE.SpotLight;
  headlightRight: THREE.SpotLight;
  setBladeLevel: (level: number) => void;
  setPaint: (hex: string, accentHex: string) => void;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(12, 18, 28, 0.58)');
  grad.addColorStop(0.55, 'rgba(12, 18, 28, 0.25)');
  grad.addColorStop(1, 'rgba(12, 18, 28, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTownBaseTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base frozen alpine turf under the outer snow
  ctx.fillStyle = '#526554';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;

  for (let py = 0; py < size; py++) {
    const wz = ((py + 0.5) / size - 0.5) * SNOW_WORLD_SPAN;
    for (let px = 0; px < size; px++) {
      const wx = ((px + 0.5) / size - 0.5) * SNOW_WORLD_SPAN;
      const idx = (py * size + px) * 4;

      const grain = (Math.sin(wx * 4.7) * Math.cos(wz * 5.3) + Math.sin((wx + wz) * 9.1)) * 5;
      const dRoad = distanceToRoad(wx, wz);
      const onCreek = isCreekAt(wx, wz) && !isOnBridge(wx, wz);

      if (onCreek) {
        // Frozen blue creek ice
        const cx = creekCenterX(wz);
        const edge = Math.min(1, Math.abs(wx - cx) / 3.4);
        const ripple = Math.sin(wz * 1.2 + wx * 0.9) * 8;
        data[idx] = Math.round(78 + edge * 35 + ripple);
        data[idx + 1] = Math.round(145 + edge * 35 + ripple);
        data[idx + 2] = Math.round(195 + edge * 28 + ripple);
        data[idx + 3] = 255;
      } else if (dRoad <= 0.2) {
        const cobble = isTownSquareCobble(wx, wz);
        if (cobble) {
          // Warm alpine cobblestone plaza
          const tileX = Math.floor(wx * 1.6);
          const tileZ = Math.floor(wz * 1.6);
          const hash = Math.abs(Math.sin(tileX * 12.9898 + tileZ * 78.233) * 43758.5453) % 1;
          const mortar = Math.abs((wx * 1.6) % 1) < 0.1 || Math.abs((wz * 1.6) % 1) < 0.1 ? -14 : 0;
          const tone = 82 + hash * 24 + mortar;
          data[idx] = Math.round(tone + 12);
          data[idx + 1] = Math.round(tone + 6);
          data[idx + 2] = Math.round(tone);
          data[idx + 3] = 255;
        } else {
          // Cleared mountain asphalt road with subtle curb & center dashes
          const edgeCurb = dRoad > -0.45;
          const onMainNS = Math.abs(wx + 12) < 0.22 && Math.abs(wz) > 12.4 && Math.abs(wz) < 30;
          const onMainEW = Math.abs(wz) < 0.22 && wx > -32 && wx < 32 && Math.abs(wx + 12) > 12.4;
          const onWest = Math.abs(wx + 32) < 0.2 && Math.abs(wz) < 30;
          const onEast = Math.abs(wx - 32) < 0.2 && Math.abs(wz) < 30;
          const onNorth = Math.abs(wz + 30) < 0.2 && Math.abs(wx) < 32;
          const onSouth = Math.abs(wz - 30) < 0.2 && Math.abs(wx) < 32;

          const dashPattern =
            (onMainNS && Math.sin(wz * 1.4) > 0.15) ||
            (onMainEW && Math.sin(wx * 1.4) > 0.15) ||
            (onWest && Math.sin(wz * 1.4) > 0.15) ||
            (onEast && Math.sin(wz * 1.4) > 0.15) ||
            (onNorth && Math.sin(wx * 1.4) > 0.15) ||
            (onSouth && Math.sin(wx * 1.4) > 0.15);

          if (edgeCurb) {
            data[idx] = 104;
            data[idx + 1] = 112;
            data[idx + 2] = 124;
          } else if (dashPattern) {
            data[idx] = 212;
            data[idx + 1] = 172;
            data[idx + 2] = 74;
          } else {
            data[idx] = Math.max(0, Math.min(255, 52 + grain));
            data[idx + 1] = Math.max(0, Math.min(255, 58 + grain));
            data[idx + 2] = Math.max(0, Math.min(255, 68 + grain));
          }
          data[idx + 3] = 255;
        }
      } else {
        // Soft winter meadow / gravel shoulder
        data[idx] = Math.max(0, Math.min(255, 72 + grain));
        data[idx + 1] = Math.max(0, Math.min(255, 84 + grain));
        data[idx + 2] = Math.max(0, Math.min(255, 74 + grain));
        data[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  // Draw crisp garage safety chevrons on the Garage Pad
  const gx = ((GARAGE_PAD.x / SNOW_WORLD_SPAN) + 0.5) * size;
  const gz = ((GARAGE_PAD.z / SNOW_WORLD_SPAN) + 0.5) * size;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(gx, gz, (3.8 / SNOW_WORLD_SPAN) * size, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTownTerrainMesh(
  baseTexture: THREE.CanvasTexture,
  snowTexture: THREE.DataTexture,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(SNOW_WORLD_SPAN, SNOW_WORLD_SPAN, 160, 160);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    map: baseTexture,
    roughness: 0.78,
    metalness: 0.04,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSnowTex = { value: snowTexture };
    shader.uniforms.uTexel = { value: 1.0 / 160.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uSnowTex;
        uniform float uTexel;
        varying vec2 vSnowUv;
        varying vec4 vSnowSample;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec2 snowUv = vec2(uv.x, 1.0 - uv.y);
        vSnowUv = snowUv;
        vec4 sC = texture2D(uSnowTex, snowUv);
        vSnowSample = sC;
        float hL = texture2D(uSnowTex, snowUv - vec2(uTexel, 0.0)).r * 0.34 + texture2D(uSnowTex, snowUv - vec2(uTexel, 0.0)).g * 0.44;
        float hR = texture2D(uSnowTex, snowUv + vec2(uTexel, 0.0)).r * 0.34 + texture2D(uSnowTex, snowUv + vec2(uTexel, 0.0)).g * 0.44;
        float hN = texture2D(uSnowTex, snowUv - vec2(0.0, uTexel)).r * 0.34 + texture2D(uSnowTex, snowUv - vec2(0.0, uTexel)).g * 0.44;
        float hS = texture2D(uSnowTex, snowUv + vec2(0.0, uTexel)).r * 0.34 + texture2D(uSnowTex, snowUv + vec2(0.0, uTexel)).g * 0.44;
        objectNormal = normalize(vec3(hL - hR, 0.55, hN - hS));`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float snowLift = sC.r * 0.34 + sC.g * 0.44;
        transformed.y += snowLift;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uSnowTex;
        varying vec2 vSnowUv;
        varying vec4 vSnowSample;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec4 sd = texture2D(uSnowTex, vSnowUv);
        float snowAmt = clamp(sd.r * 1.15 + sd.g * 1.25, 0.0, 1.0);
        float snowCover = smoothstep(0.03, 0.24, snowAmt);

        // Crisp sunlit powder snow + cool alpine shadow tint
        float sparkle = fract(sin(dot(floor(vSnowUv * 680.0), vec2(12.9898, 78.233))) * 43758.5453);
        vec3 freshSnow = mix(vec3(0.84, 0.91, 0.98), vec3(0.97, 0.99, 1.0), smoothstep(0.15, 0.9, sd.r + sd.g));
        freshSnow += vec3(0.07) * step(0.965, sparkle) * snowCover;

        // Warm salt melt shimmer on recently salted cleared road
        vec3 clearedColor = mix(diffuseColor.rgb, diffuseColor.rgb * 0.72 + vec3(0.11, 0.07, 0.02), sd.a * 0.5);
        diffuseColor.rgb = mix(clearedColor, freshSnow, snowCover);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float rSnow = smoothstep(0.03, 0.24, texture2D(uSnowTex, vSnowUv).r + texture2D(uSnowTex, vSnowUv).g);
        float rSalt = texture2D(uSnowTex, vSnowUv).a;
        roughnessFactor = mix(mix(0.68, 0.24, rSalt), 0.88, rSnow);`,
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function createOuterValleyBackdrop(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();

  // Continuous outer snowy alpine ground ring extending far into the horizon fog
  const outerGeo = new THREE.RingGeometry(46, 185, 64, 1);
  outerGeo.rotateX(-Math.PI / 2);
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xe6eff8,
    roughness: 0.9,
    metalness: 0.02,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.position.y = 0.22;
  outerMesh.receiveShadow = true;
  group.add(outerMesh);

  // Sculpted perimeter snow peaks around the mountain basin
  const peakMat = new THREE.MeshStandardMaterial({
    color: 0xdbe7f4,
    roughness: 0.88,
    metalness: 0.03,
    flatShading: true,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c6d82,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
  });

  const peakCount = 28;
  for (let i = 0; i < peakCount; i++) {
    const angle = (i / peakCount) * Math.PI * 2;
    const dist = 74 + (i % 3) * 14;
    const height = 16 + ((i * 7) % 15);
    const radius = 12 + ((i * 5) % 8);

    const peakGroup = new THREE.Group();
    const baseGeo = new THREE.ConeGeometry(radius, height, 6);
    const baseMesh = new THREE.Mesh(baseGeo, rockMat);
    baseMesh.position.y = height * 0.5 - 1.5;
    baseMesh.rotation.y = i * 0.8;
    peakGroup.add(baseMesh);

    const capGeo = new THREE.ConeGeometry(radius * 0.72, height * 0.62, 6);
    const capMesh = new THREE.Mesh(capGeo, peakMat);
    capMesh.position.y = height * 0.68 - 1.2;
    capMesh.rotation.y = i * 0.8;
    peakGroup.add(capMesh);

    peakGroup.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
    group.add(peakGroup);
  }

  // Subtle decorative snow skirt under the outer ring edge
  const skirtCanvas = document.createElement('canvas');
  skirtCanvas.width = 64;
  skirtCanvas.height = 64;
  const sctx = skirtCanvas.getContext('2d')!;
  sctx.fillStyle = '#e6eff8';
  sctx.fillRect(0, 0, 64, 64);
  const stex = new THREE.CanvasTexture(skirtCanvas);
  stex.colorSpace = THREE.SRGBColorSpace;
  stex.anisotropy = maxAnisotropy;
  outerMat.map = stex;

  return group;
}

export function createSnowplowTruck(
  vehicleId: VehicleId,
  initialPaintHex: string,
  initialAccentHex: string,
  contactShadowTex: THREE.CanvasTexture,
): TruckRig {
  const root = new THREE.Group();
  const chassisGroup = new THREE.Group();
  root.add(chassisGroup);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x262b34,
    roughness: 0.44,
    metalness: 0.74,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.56,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ef,
    roughness: 0.18,
    metalness: 0.92,
  });
  const cabMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPaintHex),
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialAccentHex),
    roughness: 0.36,
    metalness: 0.3,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162233,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 0.9,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    roughness: 0.86,
    metalness: 0.05,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd269,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const cryoGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });

  // 1. Soft radial contact shadow
  const isWideHeavy =
    vehicleId === 'glacier-titan' ||
    vehicleId === 'snowcat-groomer' ||
    vehicleId === 'mammoth-dump' ||
    vehicleId === 'cryo-hover';
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(isWideHeavy ? 4.5 : 3.8, isWideHeavy ? 6.5 : 5.4),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.03, 0.15);
  root.add(shadowPlane);

  const wheelMeshes: THREE.Object3D[] = [];
  const frontLeftPivot = new THREE.Group();
  const frontRightPivot = new THREE.Group();
  chassisGroup.add(frontLeftPivot, frontRightPivot);

  let beaconY = 2.13;
  let beaconZ = 0.36;
  let bladeZ = 2.48;
  let baseBladeScale = 1.0;
  let grilleZ = 1.98;
  let grilleY = 1.02;
  let doubleBeacon = false;
  let hasSaltHopper = false;
  let hopperScale: [number, number, number] = [1.22, 1.0, 1.48];
  let hopperPos: [number, number, number] = [0, 1.16, -1.18];
  let spinnerPos: [number, number, number] = [0, 0.48, -2.02];

  // Wheel & track helpers
  const makeWheel = (radius: number, width: number, hubMat: THREE.Material = chromeMat): THREE.Group => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width + 0.03, 12),
      hubMat,
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    const lug = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, radius * 0.25, radius * 0.25), steelMat);
    wg.add(lug);
    return wg;
  };

  const makeTrackPod = (len: number, height: number, width: number): THREE.Group => {
    const tg = new THREE.Group();
    const beltShape = new THREE.Shape();
    const r = height * 0.5;
    const halfL = len * 0.5 - r;
    beltShape.absarc(-halfL, 0, r, Math.PI * 0.5, Math.PI * 1.5, false);
    beltShape.absarc(halfL, 0, r, -Math.PI * 0.5, Math.PI * 0.5, false);
    beltShape.closePath();

    const beltGeo = new THREE.ExtrudeGeometry(beltShape, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    beltGeo.rotateY(-Math.PI / 2);
    beltGeo.translate(width * 0.5, 0, 0);
    const belt = new THREE.Mesh(beltGeo, tireMat);
    belt.castShadow = true;
    tg.add(belt);

    const core = new THREE.Mesh(new THREE.BoxGeometry(width * 0.82, height * 0.52, len * 0.68), steelMat);
    tg.add(core);

    for (const rz of [-halfL, 0, halfL]) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.68, width + 0.05, 12), accentMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.z = rz;
      tg.add(roller);
    }
    return tg;
  };

  const mountWheels = (
    frontR: number,
    frontW: number,
    rearR: number,
    rearW: number,
    trackX: number,
    frontZ: number,
    rearZs: number[],
    hubMat: THREE.Material = chromeMat,
  ) => {
    frontLeftPivot.position.set(-trackX, frontR, frontZ);
    const fl = makeWheel(frontR, frontW, hubMat);
    frontLeftPivot.add(fl);
    wheelMeshes.push(fl);

    frontRightPivot.position.set(trackX, frontR, frontZ);
    const fr = makeWheel(frontR, frontW, hubMat);
    frontRightPivot.add(fr);
    wheelMeshes.push(fr);

    for (const rz of rearZs) {
      const rl = makeWheel(rearR, rearW, hubMat);
      rl.position.set(-trackX - 0.02, rearR, rz);
      chassisGroup.add(rl);
      wheelMeshes.push(rl);

      const rr = makeWheel(rearR, rearW, hubMat);
      rr.position.set(trackX + 0.02, rearR, rz);
      chassisGroup.add(rr);
      wheelMeshes.push(rr);
    }
  };

  // Helper for frame bar
  const addFrame = (w: number, y: number, len: number, z = -0.05) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, len), steelMat);
    f.position.set(0, y, z);
    f.castShadow = true;
    chassisGroup.add(f);
  };

  if (vehicleId === 'mini-keivan') {
    addFrame(1.36, 0.38, 3.1, 0);
    const keiShape = new THREE.Shape();
    keiShape.moveTo(-0.35, 0);
    keiShape.lineTo(1.22, 0);
    keiShape.lineTo(1.25, 0.65);
    keiShape.lineTo(0.92, 1.38);
    keiShape.lineTo(-0.35, 1.38);
    keiShape.closePath();
    const keiGeo = new THREE.ExtrudeGeometry(keiShape, {
      depth: 1.42,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    keiGeo.rotateY(-Math.PI / 2);
    keiGeo.translate(0.71, 0.48, 0.35);
    const cab = new THREE.Mesh(keiGeo, cabMaterial);
    cab.castShadow = true;
    chassisGroup.add(cab);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.56, 0.12), glassMat);
    ws.position.set(0, 1.48, 1.44);
    ws.rotation.x = -0.3;
    chassisGroup.add(ws);

    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.72), glassMat);
    sw.position.set(0, 1.48, 0.62);
    chassisGroup.add(sw);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.35, 1.45), accentMat);
    bed.position.set(0, 0.7, -0.78);
    bed.castShadow = true;
    chassisGroup.add(bed);

    mountWheels(0.35, 0.28, 0.35, 0.28, 0.78, 1.02, [-0.95]);
    beaconY = 1.92;
    beaconZ = 0.65;
    bladeZ = 2.08;
    baseBladeScale = 0.96;
    grilleZ = 1.62;
    grilleY = 0.8;
    spinnerPos = [0, 0.4, -1.58];
  } else if (vehicleId === 'snow-buggy') {
    addFrame(1.48, 0.42, 3.55, -0.05);
    const podShape = new THREE.Shape();
    podShape.moveTo(-1.45, 0);
    podShape.lineTo(1.52, 0);
    podShape.lineTo(1.45, 0.42);
    podShape.lineTo(0.45, 0.54);
    podShape.lineTo(-1.45, 0.64);
    podShape.closePath();
    const podGeo = new THREE.ExtrudeGeometry(podShape, {
      depth: 1.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    podGeo.rotateY(-Math.PI / 2);
    podGeo.translate(0.62, 0.48, 0);
    const hull = new THREE.Mesh(podGeo, cabMaterial);
    hull.castShadow = true;
    chassisGroup.add(hull);

    // Open tubular roll cage
    const barMat = accentMat;
    for (const sx of [-0.52, 0.52]) {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 8), barMat);
      hoop.position.set(sx, 1.28, 0.42);
      hoop.rotation.x = -0.35;
      chassisGroup.add(hoop);

      const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.38, 8), barMat);
      backBar.position.set(sx, 1.34, -0.58);
      backBar.rotation.x = 0.62;
      chassisGroup.add(backBar);
    }
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.85), steelMat);
    roofPlate.position.set(0, 1.66, -0.02);
    chassisGroup.add(roofPlate);

    // Exposed twin rear turbo pipes + wing
    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.45, 0.72), chromeMat);
    engineBlock.position.set(0, 1.06, -1.18);
    chassisGroup.add(engineBlock);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 0.36), accentMat);
    wing.position.set(0, 1.62, -1.52);
    wing.rotation.x = 0.18;
    chassisGroup.add(wing);

    mountWheels(0.46, 0.36, 0.5, 0.42, 0.96, 1.22, [-1.12], accentMat);
    beaconY = 1.74;
    beaconZ = 0.15;
    bladeZ = 2.25;
    baseBladeScale = 1.0;
    grilleZ = 1.56;
    grilleY = 0.74;
    spinnerPos = [0, 0.45, -1.8];
  } else if (vehicleId === 'rally-coupe') {
    addFrame(1.54, 0.42, 3.7, -0.05);
    const coupeShape = new THREE.Shape();
    coupeShape.moveTo(-1.82, 0);
    coupeShape.lineTo(1.75, 0);
    coupeShape.lineTo(1.72, 0.46);
    coupeShape.lineTo(0.75, 0.64);
    coupeShape.lineTo(0.28, 1.12);
    coupeShape.lineTo(-0.78, 1.12);
    coupeShape.lineTo(-1.45, 0.66);
    coupeShape.lineTo(-1.82, 0.62);
    coupeShape.closePath();

    const coupeGeo = new THREE.ExtrudeGeometry(coupeShape, {
      depth: 1.58,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    coupeGeo.rotateY(-Math.PI / 2);
    coupeGeo.translate(0.79, 0.48, 0.0);
    const bodyMesh = new THREE.Mesh(coupeGeo, cabMaterial);
    bodyMesh.castShadow = true;
    chassisGroup.add(bodyMesh);

    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.48), steelMat);
    scoop.position.set(0, 1.16, 1.12);
    chassisGroup.add(scoop);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.14), glassMat);
    ws.position.set(0, 1.38, 0.52);
    ws.rotation.x = -0.68;
    chassisGroup.add(ws);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.34, 0.92), glassMat);
    sideWin.position.set(0, 1.36, -0.22);
    chassisGroup.add(sideWin);

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.36), accentMat);
    wingBlade.position.set(0, 1.58, -1.62);
    wingBlade.rotation.x = 0.14;
    wingBlade.castShadow = true;
    chassisGroup.add(wingBlade);

    for (const sx of [-0.56, 0.56]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.2), steelMat);
      strut.position.set(sx, 1.34, -1.6);
      chassisGroup.add(strut);
    }

    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.26), steelMat);
    pod.position.set(0, 1.66, 0.22);
    chassisGroup.add(pod);
    for (const lx of [-0.36, -0.12, 0.12, 0.36]) {
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), headlightMat);
      spot.rotation.x = Math.PI / 2;
      spot.position.set(lx, 1.66, 0.36);
      chassisGroup.add(spot);
    }

    mountWheels(0.4, 0.34, 0.4, 0.36, 0.92, 1.24, [-1.12], accentMat);
    beaconY = 1.76;
    beaconZ = -0.15;
    bladeZ = 2.28;
    baseBladeScale = 1.04;
    grilleZ = 1.76;
    grilleY = 0.82;
  } else if (vehicleId === 'ranger-suv') {
    addFrame(1.62, 0.52, 4.0, -0.05);
    const suvShape = new THREE.Shape();
    suvShape.moveTo(-1.95, 0);
    suvShape.lineTo(1.85, 0);
    suvShape.lineTo(1.85, 0.68);
    suvShape.lineTo(1.02, 0.78);
    suvShape.lineTo(0.68, 1.44);
    suvShape.lineTo(-1.72, 1.44);
    suvShape.lineTo(-1.95, 0.76);
    suvShape.closePath();

    const suvGeo = new THREE.ExtrudeGeometry(suvShape, {
      depth: 1.62,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    suvGeo.rotateY(-Math.PI / 2);
    suvGeo.translate(0.81, 0.62, 0);
    const body = new THREE.Mesh(suvGeo, cabMaterial);
    body.castShadow = true;
    chassisGroup.add(body);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.52, 0.14), glassMat);
    ws.position.set(0, 1.72, 0.92);
    ws.rotation.x = -0.45;
    chassisGroup.add(ws);

    const sideW = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.44, 1.95), glassMat);
    sideW.position.set(0, 1.72, -0.45);
    chassisGroup.add(sideW);

    // Roof cargo rack + rear spare tire
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.85), steelMat);
    rack.position.set(0, 2.16, -0.45);
    chassisGroup.add(rack);

    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.24, 14), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 1.25, -2.02);
    chassisGroup.add(spare);

    mountWheels(0.48, 0.36, 0.48, 0.36, 0.94, 1.32, [-1.18]);
    beaconY = 2.26;
    beaconZ = 0.52;
    bladeZ = 2.52;
    baseBladeScale = 1.1;
    grilleZ = 1.94;
    grilleY = 1.02;
  } else if (vehicleId === 'vintage-tractor') {
    addFrame(1.24, 0.64, 3.3, 0.05);
    // Narrow classic tractor nose
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 1.75), cabMaterial);
    hood.position.set(0, 1.22, 0.85);
    hood.castShadow = true;
    chassisGroup.add(hood);

    // Tall glazed tractor cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.35, 1.22), cabMaterial);
    cab.position.set(0, 1.65, -0.62);
    cab.castShadow = true;
    chassisGroup.add(cab);

    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.68, 1.28), glassMat);
    cabGlass.position.set(0, 1.82, -0.62);
    chassisGroup.add(cabGlass);

    // Vertical tractor smokestack with cap
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 10), darkMetalMat);
    stack.position.set(0.32, 1.95, 1.15);
    chassisGroup.add(stack);

    // Small front wheels + GIANT rear lug wheels
    mountWheels(0.38, 0.3, 0.72, 0.52, 0.92, 1.35, [-0.88], accentMat);
    beaconY = 2.38;
    beaconZ = -0.55;
    bladeZ = 2.56;
    baseBladeScale = 1.14;
    grilleZ = 1.76;
    grilleY = 1.18;
    spinnerPos = [0, 0.56, -1.78];
  } else if (vehicleId === 'summit-unimog') {
    addFrame(1.58, 0.72, 3.9, -0.05);
    const mogShape = new THREE.Shape();
    mogShape.moveTo(-0.4, 0);
    mogShape.lineTo(1.58, 0);
    mogShape.lineTo(1.58, 0.72);
    mogShape.lineTo(1.22, 1.56);
    mogShape.lineTo(-0.35, 1.56);
    mogShape.closePath();

    const mogGeo = new THREE.ExtrudeGeometry(mogShape, {
      depth: 1.68,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    mogGeo.rotateY(-Math.PI / 2);
    mogGeo.translate(0.84, 0.84, 0.38);
    const cabMesh = new THREE.Mesh(mogGeo, cabMaterial);
    cabMesh.castShadow = true;
    chassisGroup.add(cabMesh);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 0.14), glassMat);
    ws.position.set(0, 1.98, 1.76);
    ws.rotation.x = -0.25;
    chassisGroup.add(ws);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 0.96), glassMat);
    sideWin.position.set(0, 1.96, 0.72);
    chassisGroup.add(sideWin);

    const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.65, 10), steelMat);
    snorkel.position.set(-0.92, 1.95, 0.45);
    chassisGroup.add(snorkel);

    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.38), steelMat);
    rack.position.set(0, 2.52, 0.68);
    chassisGroup.add(rack);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.24, 1.95), steelMat);
    bed.position.set(0, 0.96, -1.08);
    chassisGroup.add(bed);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.56, 16), accentMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, 1.54, -1.08);
    drum.castShadow = true;
    chassisGroup.add(drum);

    mountWheels(0.56, 0.42, 0.56, 0.42, 0.94, 1.28, [-1.12]);
    beaconY = 2.66;
    beaconZ = 1.05;
    bladeZ = 2.62;
    baseBladeScale = 1.15;
    grilleZ = 2.02;
    grilleY = 1.24;
  } else if (vehicleId === 'arctic-van') {
    addFrame(1.64, 0.48, 4.1, -0.05);
    const vanShape = new THREE.Shape();
    vanShape.moveTo(-1.98, 0);
    vanShape.lineTo(1.88, 0);
    vanShape.lineTo(1.88, 0.62);
    vanShape.lineTo(1.42, 1.58);
    vanShape.lineTo(-1.94, 1.58);
    vanShape.closePath();

    const vanGeo = new THREE.ExtrudeGeometry(vanShape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 2,
    });
    vanGeo.rotateY(-Math.PI / 2);
    vanGeo.translate(0.86, 0.56, 0);
    const body = new THREE.Mesh(vanGeo, cabMaterial);
    body.castShadow = true;
    chassisGroup.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 3.4), accentMat);
    stripe.position.set(0, 1.12, -0.15);
    chassisGroup.add(stripe);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 0.14), glassMat);
    ws.position.set(0, 1.72, 1.62);
    ws.rotation.x = -0.35;
    chassisGroup.add(ws);

    const sw = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.46, 1.1), glassMat);
    sw.position.set(0, 1.72, 0.88);
    chassisGroup.add(sw);

    mountWheels(0.46, 0.36, 0.46, 0.38, 0.96, 1.35, [-1.22]);
    beaconY = 2.24;
    beaconZ = 0.82;
    doubleBeacon = true;
    bladeZ = 2.58;
    baseBladeScale = 1.14;
    grilleZ = 1.96;
    grilleY = 0.92;
  } else if (vehicleId === 'half-track') {
    addFrame(1.62, 0.62, 4.15, -0.1);
    const htShape = new THREE.Shape();
    htShape.moveTo(-0.55, 0);
    htShape.lineTo(1.62, 0);
    htShape.lineTo(1.62, 0.72);
    htShape.lineTo(0.88, 0.82);
    htShape.lineTo(0.55, 1.5);
    htShape.lineTo(-0.55, 1.5);
    htShape.closePath();

    const htGeo = new THREE.ExtrudeGeometry(htShape, {
      depth: 1.64,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    htGeo.rotateY(-Math.PI / 2);
    htGeo.translate(0.82, 0.66, 0.45);
    const cab = new THREE.Mesh(htGeo, cabMaterial);
    cab.castShadow = true;
    chassisGroup.add(cab);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 0.14), glassMat);
    ws.position.set(0, 1.76, 1.24);
    ws.rotation.x = -0.3;
    chassisGroup.add(ws);

    // Front steered tires + rear caterpillar track pods!
    frontLeftPivot.position.set(-0.96, 0.48, 1.48);
    const fl = makeWheel(0.48, 0.38, accentMat);
    frontLeftPivot.add(fl);
    wheelMeshes.push(fl);

    frontRightPivot.position.set(0.96, 0.48, 1.48);
    const fr = makeWheel(0.48, 0.38, accentMat);
    frontRightPivot.add(fr);
    wheelMeshes.push(fr);

    const trackL = makeTrackPod(1.95, 0.86, 0.52);
    trackL.position.set(-1.02, 0.44, -1.05);
    const trackR = makeTrackPod(1.95, 0.86, 0.52);
    trackR.position.set(1.02, 0.44, -1.05);
    chassisGroup.add(trackL, trackR);

    hasSaltHopper = true;
    hopperScale = [1.28, 0.95, 1.58];
    hopperPos = [0, 1.22, -1.18];
    beaconY = 2.24;
    beaconZ = 0.45;
    bladeZ = 2.68;
    baseBladeScale = 1.2;
    grilleZ = 2.12;
    grilleY = 1.04;
  } else if (vehicleId === 'snowcat-groomer') {
    addFrame(1.92, 0.62, 4.1, -0.1);
    const catShape = new THREE.Shape();
    catShape.moveTo(-0.7, 0);
    catShape.lineTo(1.45, 0);
    catShape.lineTo(1.45, 0.72);
    catShape.lineTo(1.02, 1.65);
    catShape.lineTo(-0.65, 1.65);
    catShape.closePath();

    const catGeo = new THREE.ExtrudeGeometry(catShape, {
      depth: 1.9,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    catGeo.rotateY(-Math.PI / 2);
    catGeo.translate(0.95, 0.74, 0.45);
    const cab = new THREE.Mesh(catGeo, cabMaterial);
    cab.castShadow = true;
    chassisGroup.add(cab);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.72, 0.14), glassMat);
    ws.position.set(0, 1.96, 1.68);
    ws.rotation.x = -0.25;
    chassisGroup.add(ws);

    // Twin wide ski-groomer caterpillar tracks
    const trackL = makeTrackPod(3.85, 0.92, 0.68);
    trackL.position.set(-1.18, 0.47, -0.15);
    const trackR = makeTrackPod(3.85, 0.92, 0.68);
    trackR.position.set(1.18, 0.47, -0.15);
    chassisGroup.add(trackL, trackR);

    // Rear snow tiller fin
    const tiller = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.28, 0.55), accentMat);
    tiller.position.set(0, 0.34, -2.28);
    chassisGroup.add(tiller);

    // Hidden steering dummy wheels for visual rotation sync
    const d1 = makeWheel(0.2, 0.1);
    d1.visible = false;
    frontLeftPivot.add(d1);
    const d2 = makeWheel(0.2, 0.1);
    d2.visible = false;
    frontRightPivot.add(d2);

    beaconY = 2.48;
    beaconZ = 0.65;
    doubleBeacon = true;
    bladeZ = 2.86;
    baseBladeScale = 1.35;
    grilleZ = 1.95;
    grilleY = 1.15;
    spinnerPos = [0, 0.55, -2.4];
  } else if (vehicleId === 'aurora-supercar') {
    addFrame(1.72, 0.34, 4.05, -0.05);
    const scShape = new THREE.Shape();
    scShape.moveTo(-1.95, 0);
    scShape.lineTo(1.92, 0);
    scShape.lineTo(1.88, 0.32);
    scShape.lineTo(0.88, 0.58);
    scShape.lineTo(0.15, 1.0);
    scShape.lineTo(-0.92, 1.0);
    scShape.lineTo(-1.75, 0.64);
    scShape.lineTo(-1.95, 0.46);
    scShape.closePath();

    const scGeo = new THREE.ExtrudeGeometry(scShape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    scGeo.rotateY(-Math.PI / 2);
    scGeo.translate(0.88, 0.36, 0);
    const body = new THREE.Mesh(scGeo, cabMaterial);
    body.castShadow = true;
    chassisGroup.add(body);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.36, 1.48), glassMat);
    canopy.position.set(0, 1.18, -0.2);
    chassisGroup.add(canopy);

    const gtWing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.42), accentMat);
    gtWing.position.set(0, 1.36, -1.78);
    gtWing.rotation.x = 0.12;
    chassisGroup.add(gtWing);

    mountWheels(0.4, 0.38, 0.43, 0.44, 0.98, 1.32, [-1.24], accentMat);
    beaconY = 1.42;
    beaconZ = -0.35;
    bladeZ = 2.48;
    baseBladeScale = 1.18;
    grilleZ = 1.94;
    grilleY = 0.58;
  } else if (vehicleId === 'mammoth-dump') {
    addFrame(2.05, 0.78, 4.7, -0.15);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.45, 1.55), cabMaterial);
    cab.position.set(0, 1.65, 1.25);
    cab.castShadow = true;
    chassisGroup.add(cab);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 0.14), glassMat);
    ws.position.set(0, 1.88, 2.04);
    chassisGroup.add(ws);

    // Massive quarry dump hopper body with angled visor
    const dumpBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.25, 2.55), accentMat);
    dumpBody.position.set(0, 1.55, -0.98);
    dumpBody.castShadow = true;
    chassisGroup.add(dumpBody);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 0.95), accentMat);
    visor.position.set(0, 2.38, 0.78);
    visor.rotation.x = 0.15;
    chassisGroup.add(visor);

    mountWheels(0.64, 0.54, 0.64, 0.54, 1.16, 1.52, [-0.55, -1.78], steelMat);
    beaconY = 2.55;
    beaconZ = 1.05;
    doubleBeacon = true;
    bladeZ = 2.98;
    baseBladeScale = 1.42;
    grilleZ = 2.28;
    grilleY = 1.06;
    spinnerPos = [0, 0.64, -2.55];
  } else if (vehicleId === 'cryo-hover') {
    // Futuristic Cryo-Jet Hover Rig
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.34, 4.35), darkMetalMat);
    skirt.position.set(0, 0.38, 0);
    skirt.castShadow = true;
    chassisGroup.add(skirt);

    const glowRim = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.1, 4.4), cryoGlowMat);
    glowRim.position.set(0, 0.28, 0);
    chassisGroup.add(glowRim);

    const hullShape = new THREE.Shape();
    hullShape.moveTo(-1.95, 0);
    hullShape.lineTo(1.98, 0);
    hullShape.lineTo(1.85, 0.44);
    hullShape.lineTo(0.55, 0.95);
    hullShape.lineTo(-1.15, 0.95);
    hullShape.lineTo(-1.95, 0.52);
    hullShape.closePath();

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 3,
    });
    hullGeo.rotateY(-Math.PI / 2);
    hullGeo.translate(0.86, 0.54, 0);
    const hull = new THREE.Mesh(hullGeo, cabMaterial);
    hull.castShadow = true;
    chassisGroup.add(hull);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 1.55), glassMat);
    canopy.position.set(0, 1.38, 0.12);
    chassisGroup.add(canopy);

    // Twin glowing rear cryo-jet turbines
    for (const tx of [-0.62, 0.62]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.25, 14), steelMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(tx, 0.92, -1.58);
      pod.castShadow = true;
      chassisGroup.add(pod);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.2, 12), cryoGlowMat);
      core.rotation.x = Math.PI / 2;
      core.position.set(tx, 0.92, -2.22);
      chassisGroup.add(core);
      wheelMeshes.push(core);
    }

    const fin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.45), accentMat);
    fin.position.set(0, 1.56, -1.65);
    chassisGroup.add(fin);

    beaconY = 1.66;
    beaconZ = -0.35;
    doubleBeacon = true;
    bladeZ = 2.68;
    baseBladeScale = 1.38;
    grilleZ = 2.04;
    grilleY = 0.72;
    spinnerPos = [0, 0.48, -2.28];
  } else {
    // Classic Frostcrest 4x4 OR Heavy Glacier Titan 6x6
    const isTitan = vehicleId === 'glacier-titan';
    addFrame(isTitan ? 1.72 : 1.56, isTitan ? 0.62 : 0.52, isTitan ? 4.6 : 3.8, isTitan ? -0.18 : -0.05);

    const cabShape = new THREE.Shape();
    cabShape.moveTo(-0.75, 0);
    cabShape.lineTo(isTitan ? 1.72 : 1.5, 0);
    cabShape.lineTo(isTitan ? 1.72 : 1.5, 0.68);
    cabShape.lineTo(0.88, 0.76);
    cabShape.lineTo(0.55, isTitan ? 1.52 : 1.38);
    cabShape.lineTo(-0.68, isTitan ? 1.52 : 1.38);
    cabShape.lineTo(-0.75, 0.75);
    cabShape.closePath();

    const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
      depth: isTitan ? 1.74 : 1.56,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 3,
    });
    cabGeo.rotateY(-Math.PI / 2);
    cabGeo.translate(isTitan ? 0.87 : 0.78, isTitan ? 0.74 : 0.66, 0.48);
    const cabMesh = new THREE.Mesh(cabGeo, cabMaterial);
    cabMesh.castShadow = true;
    chassisGroup.add(cabMesh);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.56 : 1.42, 0.54, 0.14), glassMat);
    windshield.position.set(0, isTitan ? 1.88 : 1.7, 1.18);
    windshield.rotation.x = -0.34;
    chassisGroup.add(windshield);

    const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.84 : 1.68, 0.46, 0.92), glassMat);
    sideWindows.position.set(0, isTitan ? 1.86 : 1.69, 0.44);
    chassisGroup.add(sideWindows);

    const pipeGeo = new THREE.CylinderGeometry(0.07, 0.08, isTitan ? 1.75 : 1.42, 10);
    const pipeL = new THREE.Mesh(pipeGeo, chromeMat);
    pipeL.position.set(isTitan ? -0.88 : -0.74, isTitan ? 1.75 : 1.55, -0.3);
    const pipeR = new THREE.Mesh(pipeGeo, chromeMat);
    pipeR.position.set(isTitan ? 0.88 : 0.74, isTitan ? 1.75 : 1.55, -0.3);
    chassisGroup.add(pipeL, pipeR);

    if (isTitan) {
      const tankGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.35, 12);
      tankGeo.rotateX(Math.PI / 2);
      const tL = new THREE.Mesh(tankGeo, chromeMat);
      tL.position.set(-0.92, 0.58, 0.35);
      const tR = new THREE.Mesh(tankGeo, chromeMat);
      tR.position.set(0.92, 0.58, 0.35);
      chassisGroup.add(tL, tR);
    }

    const r = isTitan ? 0.52 : 0.46;
    const w = isTitan ? 0.42 : 0.36;
    mountWheels(r, w, r, w, isTitan ? 1.02 : 0.92, isTitan ? 1.48 : 1.25, isTitan ? [-0.72, -1.92] : [-1.12]);

    hasSaltHopper = true;
    hopperScale = isTitan ? [1.38, 1.0, 1.85] : [1.22, 1.0, 1.48];
    hopperPos = [0, isTitan ? 1.24 : 1.16, isTitan ? -1.45 : -1.18];
    spinnerPos = [0, 0.48, isTitan ? -2.48 : -2.02];
    beaconY = isTitan ? 2.34 : 2.13;
    beaconZ = 0.4;
    doubleBeacon = isTitan;
    bladeZ = isTitan ? 2.86 : 2.48;
    baseBladeScale = isTitan ? 1.26 : 1.0;
    grilleZ = isTitan ? 2.24 : 1.98;
    grilleY = 1.02;
  }

  // Grille & Headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.1), chromeMat);
  grille.position.set(0, grilleY, grilleZ);
  chassisGroup.add(grille);

  const hlGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.1, 14);
  hlGeo.rotateX(Math.PI / 2);
  const hlLeft = new THREE.Mesh(hlGeo, headlightMat);
  hlLeft.position.set(-0.58, grilleY, grilleZ);
  const hlRight = new THREE.Mesh(hlGeo, headlightMat);
  hlRight.position.set(0.58, grilleY, grilleZ);
  chassisGroup.add(hlLeft, hlRight);

  const headlightLeft = new THREE.SpotLight(0xffe7a8, 3.2, 18, Math.PI / 5, 0.65, 1.5);
  headlightLeft.position.set(-0.55, grilleY + 0.05, grilleZ + 0.05);
  headlightLeft.target.position.set(-0.7, 0.1, 10.0);
  chassisGroup.add(headlightLeft, headlightLeft.target);

  const headlightRight = new THREE.SpotLight(0xffe7a8, 3.2, 18, Math.PI / 5, 0.65, 1.5);
  headlightRight.position.set(0.55, grilleY + 0.05, grilleZ + 0.05);
  headlightRight.target.position.set(0.7, 0.1, 10.0);
  chassisGroup.add(headlightRight, headlightRight.target);

  if (hasSaltHopper) {
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.54, 0.95, 4), accentMat);
    hopper.rotation.y = Math.PI / 4;
    hopper.scale.set(...hopperScale);
    hopper.position.set(...hopperPos);
    hopper.castShadow = true;
    chassisGroup.add(hopper);

    const hopperRim = new THREE.Mesh(
      new THREE.BoxGeometry(1.22 * hopperScale[0], 0.14, 1.18 * hopperScale[2]),
      steelMat,
    );
    hopperRim.position.set(hopperPos[0], hopperPos[1] + 0.48, hopperPos[2]);
    chassisGroup.add(hopperRim);
  }

  const saltSpinner = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), chromeMat);
  saltSpinner.position.set(...spinnerPos);
  chassisGroup.add(saltSpinner);

  // Roof Amber Beacon Lightbar
  const beaconBase = new THREE.Mesh(new THREE.BoxGeometry(doubleBeacon ? 1.25 : 0.95, 0.1, 0.28), steelMat);
  beaconBase.position.set(0, beaconY, beaconZ);
  chassisGroup.add(beaconBase);

  const beaconPivot = new THREE.Group();
  beaconPivot.position.set(0, beaconY + 0.11, beaconZ);
  chassisGroup.add(beaconPivot);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffb020,
    emissive: 0xff9500,
    emissiveIntensity: 2.8,
    roughness: 0.15,
  });
  const beaconGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12), beaconMat);
  if (doubleBeacon) {
    beaconGlow.position.x = -0.4;
    const secondBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12), beaconMat);
    secondBeacon.position.x = 0.4;
    beaconPivot.add(secondBeacon);
  }
  beaconPivot.add(beaconGlow);

  // Articulated Curved V-Plow Blade & Expandable Wings
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.08, bladeZ);
  chassisGroup.add(bladeGroup);

  const bladeArcShape = new THREE.Shape();
  bladeArcShape.moveTo(0, 0);
  bladeArcShape.quadraticCurveTo(0.32, 0.45, 0.08, 0.92);
  bladeArcShape.lineTo(-0.08, 0.92);
  bladeArcShape.quadraticCurveTo(0.14, 0.45, -0.14, 0);
  bladeArcShape.closePath();

  const moldGeo = new THREE.ExtrudeGeometry(bladeArcShape, {
    depth: 2.55,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  moldGeo.rotateY(-Math.PI / 2);
  moldGeo.translate(1.275, 0.04, 0);
  const moldMesh = new THREE.Mesh(moldGeo, accentMat);
  moldMesh.castShadow = true;
  bladeGroup.add(moldMesh);

  const scraperEdge = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.14, 0.14), chromeMat);
  scraperEdge.position.set(0, 0.08, 0.04);
  bladeGroup.add(scraperEdge);

  const armGeo = new THREE.BoxGeometry(0.14, 0.16, 0.72);
  const armL = new THREE.Mesh(armGeo, steelMat);
  armL.position.set(-0.55, 0.42, -0.35);
  const armR = new THREE.Mesh(armGeo, steelMat);
  armR.position.set(0.55, 0.42, -0.35);
  bladeGroup.add(armL, armR);

  const wingGeo = new THREE.BoxGeometry(0.75, 0.86, 0.14);
  const wingLeft = new THREE.Mesh(wingGeo, accentMat);
  wingLeft.castShadow = true;
  wingLeft.rotation.y = 0.28;
  bladeGroup.add(wingLeft);

  const wingRight = new THREE.Mesh(wingGeo, accentMat);
  wingRight.castShadow = true;
  wingRight.rotation.y = -0.28;
  bladeGroup.add(wingRight);

  const setBladeLevel = (level: number) => {
    const wingExt = (level - 1) * 0.22;
    wingLeft.visible = level > 1;
    wingRight.visible = level > 1;
    wingLeft.scale.x = 0.55 + (level - 1) * 0.22;
    wingRight.scale.x = 0.55 + (level - 1) * 0.22;
    wingLeft.position.set(-1.3 - wingExt * 0.85, 0.48, -0.14);
    wingRight.position.set(1.3 + wingExt * 0.85, 0.48, -0.14);
    bladeGroup.scale.x = baseBladeScale * (1 + (level - 1) * 0.065);
  };
  setBladeLevel(1);

  const setPaint = (hex: string, accHex: string) => {
    cabMaterial.color.set(hex);
    accentMat.color.set(accHex);
  };

  return {
    root,
    chassisGroup,
    cabMaterial,
    bladeGroup,
    wingLeft,
    wingRight,
    frontLeftPivot,
    frontRightPivot,
    wheelMeshes,
    beaconPivot,
    beaconGlow,
    saltSpinner,
    headlightLeft,
    headlightRight,
    setBladeLevel,
    setPaint,
  };
}

export function createAlpineBuilding(spec: BuildingSpec): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.rotationY;

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c6470, roughness: 0.92, metalness: 0.04 });
  const wallMat = new THREE.MeshStandardMaterial({ color: spec.wallColor, roughness: 0.76, metalness: 0.03 });
  const roofMat = new THREE.MeshStandardMaterial({ color: spec.roofColor, roughness: 0.7, metalness: 0.08 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf1f6fc, roughness: 0.88, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: spec.trimColor, roughness: 0.55, metalness: 0.05 });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd796,
    emissive: 0xff9b38,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // 1. Stone foundation plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(spec.width + 0.35, 0.55, spec.depth + 0.35),
    stoneMat,
  );
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 2. Main timber walls
  const wallH = spec.height * 0.58;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(spec.width, wallH, spec.depth), wallMat);
  walls.position.y = 0.55 + wallH * 0.5;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // 3. Steep gabled roof (extruded prism) + snow cap
  const roofH = spec.height * 0.5;
  const overhang = 0.45;
  const halfD = spec.depth * 0.5 + overhang;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-halfD, 0);
  roofShape.lineTo(0, roofH);
  roofShape.lineTo(halfD, 0);
  roofShape.lineTo(halfD - 0.18, -0.18);
  roofShape.lineTo(0, roofH - 0.22);
  roofShape.lineTo(-halfD + 0.18, -0.18);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: spec.width + overhang * 2,
    bevelEnabled: false,
  });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(spec.width * 0.5 + overhang), 0.55 + wallH - 0.05, 0);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  group.add(roofMesh);

  // Thick snow layer on roof
  const snowShape = new THREE.Shape();
  snowShape.moveTo(-halfD - 0.06, 0.04);
  snowShape.lineTo(0, roofH + 0.05);
  snowShape.lineTo(halfD + 0.06, 0.04);
  snowShape.lineTo(halfD, 0.22);
  snowShape.lineTo(0, roofH + 0.26);
  snowShape.lineTo(-halfD, 0.22);
  snowShape.closePath();

  const snowGeo = new THREE.ExtrudeGeometry(snowShape, {
    depth: spec.width + overhang * 2 + 0.08,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  snowGeo.rotateY(Math.PI / 2);
  snowGeo.translate(-(spec.width * 0.5 + overhang + 0.04), 0.55 + wallH - 0.05, 0);
  const snowRoof = new THREE.Mesh(snowGeo, snowRoofMat);
  snowRoof.castShadow = true;
  snowRoof.receiveShadow = true;
  group.add(snowRoof);

  // 4. Brick chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), stoneMat);
  chimney.position.set(spec.width * 0.28, 0.55 + wallH + roofH * 0.55, -spec.depth * 0.18);
  chimney.castShadow = true;
  group.add(chimney);

  // 5. Glowing cozy windows & front door/garage bay
  const frontZ = spec.depth * 0.5 + 0.03;
  if (spec.kind === 'garage') {
    // Wide amber-framed plow bay door
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.25, 0.16), trimMat);
    bayFrame.position.set(0, 1.68, frontZ);
    group.add(bayFrame);

    const bayDoor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.98, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.5, metalness: 0.4 }),
    );
    bayDoor.position.set(0, 1.56, frontZ + 0.02);
    group.add(bayDoor);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.52, 0.14), windowMat);
    signBoard.position.set(0, 3.1, frontZ + 0.04);
    group.add(signBoard);
  } else {
    // Cozy front door + glowing windows on front and sides
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.12), trimMat);
    door.position.set(0, 1.38, frontZ);
    group.add(door);

    const winGeo = new THREE.BoxGeometry(0.85, 0.85, 0.12);
    const winL = new THREE.Mesh(winGeo, windowMat);
    winL.position.set(-spec.width * 0.29, 1.85, frontZ);
    const winR = new THREE.Mesh(winGeo, windowMat);
    winR.position.set(spec.width * 0.29, 1.85, frontZ);
    group.add(winL, winR);

    // Side windows
    const sideWinGeo = new THREE.BoxGeometry(0.12, 0.85, 0.95);
    const sideL = new THREE.Mesh(sideWinGeo, windowMat);
    sideL.position.set(-spec.width * 0.5 - 0.02, 1.85, 0);
    const sideR = new THREE.Mesh(sideWinGeo, windowMat);
    sideR.position.set(spec.width * 0.5 + 0.02, 1.85, 0);
    group.add(sideL, sideR);
  }

  return group;
}

export function createTownMonument(): THREE.Group {
  const group = new THREE.Group();
  group.position.set(TOWN_MONUMENT.x, 0, TOWN_MONUMENT.z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7480, roughness: 0.9, metalness: 0.04 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf0f6fc, roughness: 0.86 });
  const clockGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb347,
    emissiveIntensity: 1.7,
    roughness: 0.25,
  });

  // Octagonal stone base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.75, 8), stoneMat);
  base.position.y = 0.375;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const snowRim = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.45, 0.16, 8), snowMat);
  snowRim.position.y = 0.8;
  group.add(snowRim);

  // Clocktower column
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.2, 1.5), timberMat);
  tower.position.y = 2.9;
  tower.castShadow = true;
  group.add(tower);

  // Glowing clock faces on all 4 sides
  const clockFace = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.9, 0.9), clockGlow);
  clockFace.position.y = 4.25;
  const clockFace2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.58), clockGlow);
  clockFace2.position.y = 4.25;
  group.add(clockFace, clockFace2);

  // Steep alpine spire + snow cap
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.3, 4), stoneMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 6.1;
  spire.castShadow = true;
  group.add(spire);

  const spireSnow = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.75, 4), snowMat);
  spireSnow.rotation.y = Math.PI / 4;
  spireSnow.position.y = 6.38;
  group.add(spireSnow);

  return group;
}

export function createWoodenBridge(spec: BridgeSpec): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0.04, spec.z);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.84, metalness: 0.04 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b3221, roughness: 0.88 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f6fc, roughness: 0.88 });

  // Deck base
  const deck = new THREE.Mesh(new THREE.BoxGeometry(spec.length, 0.24, spec.width), woodMat);
  deck.position.y = 0.02;
  deck.receiveShadow = true;
  group.add(deck);

  // Timber guardrails on north & south edges of the bridge
  const railZ = spec.width * 0.5 - 0.22;
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(spec.length, 0.16, 0.2), darkWoodMat);
    rail.position.set(0, 0.85, side * railZ);
    rail.castShadow = true;
    group.add(rail);

    const railSnow = new THREE.Mesh(new THREE.BoxGeometry(spec.length - 0.2, 0.09, 0.24), snowMat);
    railSnow.position.set(0, 0.96, side * railZ);
    group.add(railSnow);

    for (let px = -spec.length * 0.42; px <= spec.length * 0.42 + 0.01; px += spec.length * 0.28) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), darkWoodMat);
      post.position.set(px, 0.48, side * railZ);
      post.castShadow = true;
      group.add(post);
    }
  }

  return group;
}

export function createStreetLamps(lamps: LampSpec[]): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.45, metalness: 0.65 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffebb5,
    emissive: 0xffaa3b,
    emissiveIntensity: 2.6,
    roughness: 0.2,
  });

  const postGeo = new THREE.CylinderGeometry(0.09, 0.14, 3.6, 8);
  const armGeo = new THREE.BoxGeometry(0.55, 0.1, 0.1);
  const capGeo = new THREE.ConeGeometry(0.32, 0.25, 6);
  const bulbGeo = new THREE.SphereGeometry(0.2, 10, 8);

  for (const l of lamps) {
    const lg = new THREE.Group();
    lg.position.set(l.x, 0, l.z);

    const post = new THREE.Mesh(postGeo, postMat);
    post.position.y = 1.8;
    post.castShadow = true;
    lg.add(post);

    const arm = new THREE.Mesh(armGeo, postMat);
    arm.position.set(0.22, 3.55, 0);
    lg.add(arm);

    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(0.45, 3.35, 0);
    lg.add(bulb);

    const cap = new THREE.Mesh(capGeo, postMat);
    cap.position.set(0.45, 3.55, 0);
    lg.add(cap);

    group.add(lg);
  }
  return group;
}

export function createPineTreesInstanced(trees: TreePlacement[]): THREE.Group {
  const group = new THREE.Group();
  const count = trees.length;
  if (count === 0) return group;

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.5, 7);
  trunkGeo.translate(0, 0.75, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x563925, roughness: 0.9 });

  const boughGeo1 = new THREE.ConeGeometry(1.55, 2.3, 7);
  boughGeo1.translate(0, 2.2, 0);
  const boughGeo2 = new THREE.ConeGeometry(1.22, 2.0, 7);
  boughGeo2.translate(0, 3.4, 0);
  const boughGeo3 = new THREE.ConeGeometry(0.85, 1.7, 7);
  boughGeo3.translate(0, 4.5, 0);

  const boughMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
    flatShading: true,
  });

  const snowCapGeo = new THREE.ConeGeometry(0.88, 1.15, 7);
  snowCapGeo.translate(0, 4.82, 0);
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf1f7fe,
    roughness: 0.88,
    flatShading: true,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const b1 = new THREE.InstancedMesh(boughGeo1, boughMat, count);
  const b2 = new THREE.InstancedMesh(boughGeo2, boughMat, count);
  const b3 = new THREE.InstancedMesh(boughGeo3, boughMat, count);
  const caps = new THREE.InstancedMesh(snowCapGeo, snowMat, count);

  trunks.castShadow = true;
  b1.castShadow = true;
  b2.castShadow = true;
  b3.castShadow = true;
  caps.castShadow = true;
  b1.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const t = trees[i];
    dummy.position.set(t.x, 0.15, t.z);
    dummy.rotation.set(0, (i * 1.37) % (Math.PI * 2), 0);
    dummy.scale.set(t.scale, t.scale * (0.95 + (i % 3) * 0.06), t.scale);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);
    b1.setMatrixAt(i, dummy.matrix);
    b2.setMatrixAt(i, dummy.matrix);
    b3.setMatrixAt(i, dummy.matrix);
    caps.setMatrixAt(i, dummy.matrix);

    color.setHex(t.tint);
    b1.setColorAt(i, color);
    b2.setColorAt(i, color);
    b3.setColorAt(i, color);
  }

  [trunks, b1, b2, b3, caps].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  });
  if (b1.instanceColor) b1.instanceColor.needsUpdate = true;
  if (b2.instanceColor) b2.instanceColor.needsUpdate = true;
  if (b3.instanceColor) b3.instanceColor.needsUpdate = true;

  group.add(trunks, b1, b2, b3, caps);
  return group;
}

export function createSnowdriftMesh(isGolden = false): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: isGolden ? 0xfff3d6 : 0xf4f9ff,
    roughness: 0.82,
    metalness: isGolden ? 0.12 : 0.02,
    flatShading: true,
  });
  const sparkleMat = new THREE.MeshStandardMaterial({
    color: isGolden ? 0xfef08a : 0xbae6fd,
    emissive: isGolden ? 0xf59e0b : 0x38bdf8,
    emissiveIntensity: isGolden ? 1.15 : 0.55,
    roughness: 0.25,
  });

  // 3-lobe sculpted snowdrift pile
  const scaleMul = isGolden ? 1.18 : 1.0;
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * scaleMul, 1), snowMat);
  main.scale.set(1.25, 0.62, 1.05);
  main.position.y = 0.45;
  main.castShadow = true;
  g.add(main);

  const side1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 * scaleMul, 1), snowMat);
  side1.scale.set(1.1, 0.55, 0.9);
  side1.position.set(0.72, 0.32, 0.25);
  side1.castShadow = true;
  g.add(side1);

  const side2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62 * scaleMul, 1), snowMat);
  side2.scale.set(0.95, 0.52, 1.05);
  side2.position.set(-0.68, 0.28, -0.2);
  side2.castShadow = true;
  g.add(side2);

  // Ice-crystal or Golden star-gem topper
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(isGolden ? 0.42 : 0.28, 0), sparkleMat);
  crystal.position.set(0, isGolden ? 1.48 : 1.32, 0);
  g.add(crystal);

  return g;
}

export function createOverdriveCrateMesh(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.72,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.15), baseMat);
  crate.position.y = 0.42;
  crate.castShadow = true;
  g.add(crate);

  const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.05, 12), coreMat);
  canister.position.y = 0.75;
  g.add(canister);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.08, 8, 20), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.28;
  g.add(ring);

  return g;
}
