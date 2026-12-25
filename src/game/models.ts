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
    roughness: 0.42,
    metalness: 0.75,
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

  const isCoupe = vehicleId === 'rally-coupe';
  const isUnimog = vehicleId === 'summit-unimog';
  const isTitan = vehicleId === 'glacier-titan';

  // 1. Soft radial contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(isTitan ? 4.3 : 3.8, isTitan ? 6.4 : 5.4),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.03, 0.2);
  root.add(shadowPlane);

  // 2. Heavy chassis frame
  const frameLen = isTitan ? 4.6 : isCoupe ? 3.7 : 3.8;
  const frameY = isUnimog ? 0.72 : isCoupe ? 0.42 : isTitan ? 0.62 : 0.52;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.72 : 1.56, 0.32, frameLen), steelMat);
  frame.position.set(0, frameY, isTitan ? -0.18 : -0.05);
  frame.castShadow = true;
  chassisGroup.add(frame);

  // 3. Vehicle-specific body & cab silhouette
  let beaconY = 2.13;
  let beaconZ = 0.36;
  let bladeZ = 2.48;
  let baseBladeScale = 1.0;

  if (isCoupe) {
    // Sleek AWD Rally Fastback Coupe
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
    bodyMesh.receiveShadow = true;
    chassisGroup.add(bodyMesh);

    // Hood intake scoop
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.48), steelMat);
    scoop.position.set(0, 1.16, 1.12);
    chassisGroup.add(scoop);

    // Windshield & side glass
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.14), glassMat);
    ws.position.set(0, 1.38, 0.52);
    ws.rotation.x = -0.68;
    chassisGroup.add(ws);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.34, 0.92), glassMat);
    sideWin.position.set(0, 1.36, -0.22);
    chassisGroup.add(sideWin);

    // Rear rally wing spoiler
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

    // Rally roof spotlight pod
    const pod = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.26), steelMat);
    pod.position.set(0, 1.66, 0.22);
    chassisGroup.add(pod);
    for (const lx of [-0.36, -0.12, 0.12, 0.36]) {
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), headlightMat);
      spot.rotation.x = Math.PI / 2;
      spot.position.set(lx, 1.66, 0.36);
      chassisGroup.add(spot);
    }

    // Compact rear brine tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.05, 12), accentMat);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0, 0.85, -1.55);
    chassisGroup.add(tank);

    beaconY = 1.76;
    beaconZ = -0.15;
    bladeZ = 2.28;
    baseBladeScale = 1.02;
  } else if (isUnimog) {
    // Tall Cab-Over Summit Unimog Crawler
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
    cabMesh.receiveShadow = true;
    chassisGroup.add(cabMesh);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 0.14), glassMat);
    ws.position.set(0, 1.98, 1.76);
    ws.rotation.x = -0.25;
    chassisGroup.add(ws);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.52, 0.96), glassMat);
    sideWin.position.set(0, 1.96, 0.72);
    chassisGroup.add(sideWin);

    // Tall vertical off-road snorkel
    const snorkel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.65, 10), steelMat);
    snorkel.position.set(-0.92, 1.95, 0.45);
    chassisGroup.add(snorkel);

    // Expedition roof rack + spare tire
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.38), steelMat);
    rack.position.set(0, 2.52, 0.68);
    chassisGroup.add(rack);

    // Flatbed cylindrical heated brine tank
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.24, 1.95), steelMat);
    bed.position.set(0, 0.96, -1.08);
    chassisGroup.add(bed);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.56, 16), accentMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, 1.54, -1.08);
    drum.castShadow = true;
    chassisGroup.add(drum);

    beaconY = 2.66;
    beaconZ = 1.05;
    bladeZ = 2.62;
    baseBladeScale = 1.14;
  } else {
    // Classic Frostcrest 4x4 OR Heavy Glacier Titan 6x6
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
    cabMesh.receiveShadow = true;
    chassisGroup.add(cabMesh);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.56 : 1.42, 0.54, 0.14), glassMat);
    windshield.position.set(0, isTitan ? 1.88 : 1.7, 1.18);
    windshield.rotation.x = -0.34;
    chassisGroup.add(windshield);

    const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.84 : 1.68, 0.46, 0.92), glassMat);
    sideWindows.position.set(0, isTitan ? 1.86 : 1.69, 0.44);
    chassisGroup.add(sideWindows);

    // Twin chrome vertical exhaust stacks
    const pipeGeo = new THREE.CylinderGeometry(0.07, 0.08, isTitan ? 1.75 : 1.42, 10);
    const pipeL = new THREE.Mesh(pipeGeo, chromeMat);
    pipeL.position.set(isTitan ? -0.88 : -0.74, isTitan ? 1.75 : 1.55, -0.3);
    const pipeR = new THREE.Mesh(pipeGeo, chromeMat);
    pipeR.position.set(isTitan ? 0.88 : 0.74, isTitan ? 1.75 : 1.55, -0.3);
    chassisGroup.add(pipeL, pipeR);

    if (isTitan) {
      // Side armored fuel tanks
      const tankGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.35, 12);
      tankGeo.rotateX(Math.PI / 2);
      const tL = new THREE.Mesh(tankGeo, chromeMat);
      tL.position.set(-0.92, 0.58, 0.35);
      const tR = new THREE.Mesh(tankGeo, chromeMat);
      tR.position.set(0.92, 0.58, 0.35);
      chassisGroup.add(tL, tR);
    }

    beaconY = isTitan ? 2.34 : 2.13;
    beaconZ = 0.4;
    bladeZ = isTitan ? 2.86 : 2.48;
    baseBladeScale = isTitan ? 1.24 : 1.0;
  }

  // Grille & Headlights
  const grilleZ = isTitan ? 2.24 : isUnimog ? 2.02 : isCoupe ? 1.76 : 1.98;
  const grilleY = isUnimog ? 1.24 : isCoupe ? 0.82 : 1.02;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.38, 0.1), chromeMat);
  grille.position.set(0, grilleY, grilleZ);
  chassisGroup.add(grille);

  const hlGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.1, 14);
  hlGeo.rotateX(Math.PI / 2);
  const hlLeft = new THREE.Mesh(hlGeo, headlightMat);
  hlLeft.position.set(-0.6, grilleY, grilleZ);
  const hlRight = new THREE.Mesh(hlGeo, headlightMat);
  hlRight.position.set(0.6, grilleY, grilleZ);
  chassisGroup.add(hlLeft, hlRight);

  const headlightLeft = new THREE.SpotLight(0xffe7a8, 3.2, 18, Math.PI / 5, 0.65, 1.5);
  headlightLeft.position.set(-0.55, grilleY + 0.05, grilleZ + 0.05);
  headlightLeft.target.position.set(-0.7, 0.1, 10.0);
  chassisGroup.add(headlightLeft, headlightLeft.target);

  const headlightRight = new THREE.SpotLight(0xffe7a8, 3.2, 18, Math.PI / 5, 0.65, 1.5);
  headlightRight.position.set(0.55, grilleY + 0.05, grilleZ + 0.05);
  headlightRight.target.position.set(0.7, 0.1, 10.0);
  chassisGroup.add(headlightRight, headlightRight.target);

  // Rear Salt Spreader Hopper + Spinner (on standard & 6x6 Titan)
  if (!isCoupe && !isUnimog) {
    const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.54, 0.95, 4), accentMat);
    hopper.rotation.y = Math.PI / 4;
    hopper.scale.set(isTitan ? 1.38 : 1.22, 1.0, isTitan ? 1.85 : 1.48);
    hopper.position.set(0, isTitan ? 1.24 : 1.16, isTitan ? -1.45 : -1.18);
    hopper.castShadow = true;
    chassisGroup.add(hopper);

    const hopperRim = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.66 : 1.48, 0.14, isTitan ? 2.15 : 1.76), steelMat);
    hopperRim.position.set(0, isTitan ? 1.72 : 1.63, isTitan ? -1.45 : -1.18);
    chassisGroup.add(hopperRim);
  }

  const saltSpinner = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), chromeMat);
  saltSpinner.position.set(0, 0.48, isTitan ? -2.48 : -2.02);
  chassisGroup.add(saltSpinner);

  // Roof Amber Beacon Lightbar
  const beaconBase = new THREE.Mesh(new THREE.BoxGeometry(isTitan ? 1.25 : 0.95, 0.1, 0.28), steelMat);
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
  if (isTitan) {
    beaconGlow.position.x = -0.4;
    const secondBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 12), beaconMat);
    secondBeacon.position.x = 0.4;
    beaconPivot.add(secondBeacon);
  }
  beaconPivot.add(beaconGlow);

  // Wheels (4x4 or 6x6)
  const wheelMeshes: THREE.Object3D[] = [];
  const wheelRadius = isUnimog ? 0.56 : isTitan ? 0.52 : isCoupe ? 0.4 : 0.46;
  const wheelWidth = isUnimog || isTitan ? 0.42 : 0.36;

  const createWheel = (): THREE.Group => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.54, wheelRadius * 0.54, wheelWidth + 0.03, 12),
      isCoupe ? accentMat : chromeMat,
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    const lug = new THREE.Mesh(new THREE.BoxGeometry(wheelWidth + 0.05, 0.12, 0.12), steelMat);
    wg.add(lug);
    return wg;
  };

  const trackX = isTitan ? 1.02 : 0.92;
  const frontZ = isTitan ? 1.48 : 1.25;

  const frontLeftPivot = new THREE.Group();
  frontLeftPivot.position.set(-trackX, wheelRadius, frontZ);
  const flWheel = createWheel();
  frontLeftPivot.add(flWheel);
  chassisGroup.add(frontLeftPivot);
  wheelMeshes.push(flWheel);

  const frontRightPivot = new THREE.Group();
  frontRightPivot.position.set(trackX, wheelRadius, frontZ);
  const frWheel = createWheel();
  frontRightPivot.add(frWheel);
  chassisGroup.add(frontRightPivot);
  wheelMeshes.push(frWheel);

  const rearAxlesZ = isTitan ? [-0.72, -1.92] : [-1.12];
  for (const rz of rearAxlesZ) {
    const rl = createWheel();
    rl.position.set(-trackX - 0.02, wheelRadius, rz);
    chassisGroup.add(rl);
    wheelMeshes.push(rl);

    const rr = createWheel();
    rr.position.set(trackX + 0.02, wheelRadius, rz);
    chassisGroup.add(rr);
    wheelMeshes.push(rr);
  }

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
    const wingExt = (level - 1) * 0.24;
    wingLeft.visible = level > 1;
    wingRight.visible = level > 1;
    wingLeft.scale.x = 0.55 + (level - 1) * 0.24;
    wingRight.scale.x = 0.55 + (level - 1) * 0.24;
    wingLeft.position.set(-1.3 - wingExt * 0.85, 0.48, -0.14);
    wingRight.position.set(1.3 + wingExt * 0.85, 0.48, -0.14);
    bladeGroup.scale.x = baseBladeScale * (1 + (level - 1) * 0.07);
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

export function createSnowdriftMesh(): THREE.Group {
  const g = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.85,
    metalness: 0.02,
    flatShading: true,
  });
  const sparkleMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });

  // 3-lobe sculpted snowdrift pile
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 1), snowMat);
  main.scale.set(1.25, 0.62, 1.05);
  main.position.y = 0.45;
  main.castShadow = true;
  g.add(main);

  const side1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7, 1), snowMat);
  side1.scale.set(1.1, 0.55, 0.9);
  side1.position.set(0.72, 0.32, 0.25);
  side1.castShadow = true;
  g.add(side1);

  const side2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), snowMat);
  side2.scale.set(0.95, 0.52, 1.05);
  side2.position.set(-0.68, 0.28, -0.2);
  side2.castShadow = true;
  g.add(side2);

  // Subtle ice-crystal topper so bonus snowdrifts are unmistakable
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), sparkleMat);
  crystal.position.set(0, 1.32, 0);
  g.add(crystal);

  return g;
}
