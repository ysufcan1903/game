import * as THREE from 'three';
import { MOD_CATALOG, PaintFinish, VehicleSpec } from './types';

export interface BuiltRig {
  group: THREE.Group;
  frontWheels: THREE.Object3D[];
  spinWheels: THREE.Object3D[];
  frontSpinner: THREE.Object3D | null;
  beaconLights: THREE.Mesh[];
  beaconMaterial: THREE.MeshStandardMaterial;
  taillightMaterial: THREE.MeshStandardMaterial;
  exhaustParticlesOrigin: THREE.Vector3;
  bladeMesh: THREE.Group;
  bladeRestY: number;
}

function getModColor(modId: string, fallback: string): string {
  return MOD_CATALOG.find((m) => m.id === modId)?.colorHex ?? fallback;
}

/**
 * Creates a sculpted, beveled cab/body profile using ExtrudeGeometry along X-width.
 */
function makeBeveledCabGeometry(points: [number, number][], width: number, bevel = 0.06): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  // Rotate so X is width, Y is up, Z is forward(-)/back(+)
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

export function buildVehicleModel(
  spec: VehicleSpec,
  paint: PaintFinish,
  mods: { blade: string; beacon: string; rimTrim: string; exhaust: string },
  bladeWidthScale: number
): BuiltRig {
  const group = new THREE.Group();
  const frontWheels: THREE.Object3D[] = [];
  const spinWheels: THREE.Object3D[] = [];
  const beaconLights: THREE.Mesh[] = [];
  let frontSpinner: THREE.Object3D | null = null;

  const paintColor = paint.id === 'primer_slate' ? spec.bodyHex : paint.hex;
  const trimColor = paint.id === 'primer_slate' ? spec.accentHex : paint.trimHex;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    roughness: Math.min(0.65, paint.roughness),
    metalness: Math.max(0.22, paint.metalness),
    clearcoat: Math.max(0.35, paint.clearcoat),
    clearcoatRoughness: 0.1,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.34,
    metalness: 0.55,
  });

  const chassisMat = new THREE.MeshStandardMaterial({
    color: '#18202c',
    roughness: 0.72,
    metalness: 0.42,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.16,
    metalness: 0.9,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#10141a',
    roughness: 0.92,
    metalness: 0.05,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: getModColor(mods.rimTrim, '#64748b'),
    roughness: 0.24,
    metalness: 0.85,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#7dd3fc',
    roughness: 0.06,
    metalness: 0.15,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
  });

  const bladeMat = new THREE.MeshStandardMaterial({
    color: getModColor(mods.blade, '#94a3b8'),
    roughness: 0.28,
    metalness: 0.78,
  });

  const exhaustMat = new THREE.MeshStandardMaterial({
    color: getModColor(mods.exhaust, '#94a3b8'),
    roughness: 0.2,
    metalness: 0.9,
  });

  const beaconHex = getModColor(mods.beacon, '#f59e0b');
  const beaconMaterial = new THREE.MeshStandardMaterial({
    color: beaconHex,
    emissive: beaconHex,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.2,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 1.4,
    roughness: 0.18,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });

  const headGlowMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });

  const makeWheel = (radius: number, width: number, x: number, z: number, isFront: boolean, dually = false) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, radius, z);
    const spin = new THREE.Group();

    const offsets = dually ? [-width * 0.56, width * 0.56] : [0];
    for (const dx of offsets) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 14), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.x = dx;
      spin.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width + 0.03, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.x = dx;
      spin.add(rim);

      // Cross spoke bar so wheel rotation is immediately visible at speed
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, radius * 0.92, radius * 0.18), trimMat);
      spoke.position.x = dx;
      spin.add(spoke);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.07, 8), trimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = dx;
      spin.add(hub);
    }

    pivot.add(spin);
    group.add(pivot);
    spinWheels.push(spin);
    if (isFront) frontWheels.push(pivot);
  };

  const makeTrackPod = (x: number, y: number, z: number, len: number, height: number, width: number) => {
    const pod = new THREE.Group();
    pod.position.set(x, y, z);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, height * 0.78, len * 0.94), chassisMat);
    frame.castShadow = true;
    pod.add(frame);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(width, height, len * 0.84), rubberMat);
    belt.castShadow = true;
    pod.add(belt);

    // Front & rear sprockets
    for (const sz of [-len * 0.42, len * 0.42]) {
      const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.48, height * 0.48, width * 0.98, 12), rimMat);
      sprocket.rotation.z = Math.PI / 2;
      sprocket.position.z = sz;
      pod.add(sprocket);
    }

    // Road bogie wheels
    for (const bz of [-len * 0.16, 0, len * 0.16]) {
      const bogie = new THREE.Mesh(new THREE.CylinderGeometry(height * 0.34, height * 0.34, width * 1.02, 10), trimMat);
      bogie.rotation.z = Math.PI / 2;
      bogie.position.set(0, -height * 0.08, bz);
      pod.add(bogie);
    }

    group.add(pod);
  };

  const makeBeaconBar = (y: number, z: number, span = 1.15) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(span, 0.08, 0.24), chassisMat);
    base.position.set(0, y, z);
    group.add(base);

    for (const sx of [-span * 0.36, span * 0.36]) {
      const dome = new THREE.Mesh(new THREE.BoxGeometry(span * 0.24, 0.15, 0.2), beaconMaterial);
      dome.position.set(sx, y + 0.11, z);
      group.add(dome);
      beaconLights.push(dome);
    }
  };

  const makeLightsAndMirrors = (width: number, hlY: number, hlZ: number, tlZ: number, mirrorY: number, mirrorZ: number) => {
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(width * 0.19, 0.15, 0.09), headlightMat);
      hl.position.set(sx * width * 0.35, hlY, hlZ);
      group.add(hl);

      // Lightweight ground beam cone ahead of headlight (zero shadow cost)
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.6, 8, 1, true), headGlowMat);
      beam.rotation.x = Math.PI / 2;
      beam.position.set(sx * width * 0.35, Math.max(0.2, hlY * 0.35), hlZ - 1.9);
      group.add(beam);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(width * 0.18, 0.15, 0.09), taillightMat);
      tl.position.set(sx * width * 0.36, hlY, tlZ);
      group.add(tl);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.05), chassisMat);
      arm.position.set(sx * (width * 0.54), mirrorY, mirrorZ);
      group.add(arm);

      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), chromeMat);
      mirror.position.set(sx * (width * 0.62), mirrorY, mirrorZ);
      group.add(mirror);
    }
  };

  const makePlowBlade = (
    width: number,
    zPos: number,
    height: number,
    mode: 'v' | 'straight' | 'roller' | 'vac' | 'blower' | 'triwing'
  ) => {
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(0, 0.48, zPos);

    // Hydraulic A-frame push arms + cylinders
    for (const sx of [-0.36, 0.36]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.85), chassisMat);
      arm.position.set(sx * width * 0.38, 0.02, 0.4);
      bladeGroup.add(arm);

      const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.68, 8), chromeMat);
      ram.rotation.x = Math.PI / 2.2;
      ram.position.set(sx * width * 0.25, 0.2, 0.35);
      bladeGroup.add(ram);
    }

    if (mode === 'v') {
      const halfW = width * 0.54;
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(halfW, height, 0.16), bladeMat);
        wing.position.set(side * (halfW * 0.46), 0.04, -0.08);
        wing.rotation.y = side * -0.28;
        wing.castShadow = true;
        bladeGroup.add(wing);
      }
      const edge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.1, 0.18), trimMat);
      edge.position.set(0, -height * 0.42, -0.02);
      bladeGroup.add(edge);
    } else if (mode === 'triwing') {
      const center = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, height, 0.24), bladeMat);
      center.rotation.x = -0.15;
      center.castShadow = true;
      bladeGroup.add(center);

      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(width * 0.26, height * 0.95, 0.2), trimMat);
        wing.position.set(side * (width * 0.4), 0, -0.16);
        wing.rotation.y = side * -0.34;
        wing.castShadow = true;
        bladeGroup.add(wing);
      }
    } else if (mode === 'roller') {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.52, 0.58), bodyMat);
      housing.position.set(0, 0.28, 0.02);
      housing.castShadow = true;
      bladeGroup.add(housing);

      const rollerGroup = new THREE.Group();
      rollerGroup.position.set(0, -0.06, -0.06);
      const rollerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, width * 0.94, 14), trimMat);
      rollerCore.rotation.z = Math.PI / 2;
      rollerGroup.add(rollerCore);
      for (let i = 0; i < 6; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.9, 0.1, 0.7), bladeMat);
        bar.rotation.x = (i * Math.PI) / 6;
        rollerGroup.add(bar);
      }
      bladeGroup.add(rollerGroup);
      frontSpinner = rollerGroup;
    } else if (mode === 'vac') {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.62, 0.48), bladeMat);
      boom.castShadow = true;
      bladeGroup.add(boom);
      for (const sx of [-width * 0.28, width * 0.28]) {
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.48, 14), trimMat);
        nozzle.position.set(sx, 0.28, 0.08);
        bladeGroup.add(nozzle);
      }
      const squeegee = new THREE.Mesh(new THREE.BoxGeometry(width * 1.02, 0.14, 0.18), rubberMat);
      squeegee.position.set(0, -height * 0.32, -0.18);
      bladeGroup.add(squeegee);
    } else if (mode === 'blower') {
      const cowl = new THREE.Mesh(new THREE.BoxGeometry(width, height * 1.12, 0.68), bodyMat);
      cowl.position.set(0, 0.18, 0);
      cowl.castShadow = true;
      bladeGroup.add(cowl);

      const augerGroup = new THREE.Group();
      augerGroup.position.set(0, 0.06, -0.26);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, width * 0.94, 12), exhaustMat);
      shaft.rotation.z = Math.PI / 2;
      augerGroup.add(shaft);
      for (let i = -3; i <= 3; i++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 10), bladeMat);
        fin.rotation.z = Math.PI / 2;
        fin.rotation.x = i * 0.6;
        fin.position.x = (i / 3.4) * (width * 0.45);
        augerGroup.add(fin);
      }
      bladeGroup.add(augerGroup);
      frontSpinner = augerGroup;

      const chute = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.95, 0.44), trimMat);
      chute.position.set(0, 0.95, 0.12);
      bladeGroup.add(chute);
    } else {
      const curveBlade = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.24), bladeMat);
      curveBlade.rotation.x = -0.16;
      curveBlade.castShadow = true;
      bladeGroup.add(curveBlade);

      const topLip = new THREE.Mesh(new THREE.BoxGeometry(width * 1.01, 0.12, 0.26), trimMat);
      topLip.position.set(0, height * 0.46, 0.04);
      bladeGroup.add(topLip);

      for (const sx of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, height, 0.44), trimMat);
        cheek.position.set(sx * width * 0.5, 0, -0.12);
        bladeGroup.add(cheek);
      }
    }

    group.add(bladeGroup);
    return bladeGroup;
  };

  let exhaustOrigin = new THREE.Vector3(0.55, 1.4, 1.2);
  let bladeMesh: THREE.Group;
  const effWidth = spec.bladeWidth * bladeWidthScale;
  const arch = spec.archetype;

  if (arch === 'quad') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 2.05), chassisMat);
    frame.position.set(0, 0.46, 0);
    frame.castShadow = true;
    group.add(frame);

    const bodyGeo = makeBeveledCabGeometry(
      [[-0.95, 0], [0.9, 0], [0.82, 0.48], [-0.45, 0.52], [-0.95, 0.28]],
      1.06,
      0.05
    );
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 0.78, 0);
    body.castShadow = true;
    group.add(body);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.85), rubberMat);
    seat.position.set(0, 1.08, 0.32);
    group.add(seat);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 14), trimMat);
    helmet.position.set(0, 1.54, 0.2);
    helmet.castShadow = true;
    group.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), glassMat);
    visor.position.set(0, 1.54, 0.04);
    group.add(visor);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.65, 10), exhaustMat);
    exhaust.rotation.x = Math.PI / 2.2;
    exhaust.position.set(0.34, 0.65, 0.94);
    group.add(exhaust);

    makeWheel(0.36, 0.28, -0.68, -0.68, true);
    makeWheel(0.36, 0.28, 0.68, -0.68, true);
    makeWheel(0.38, 0.32, -0.7, 0.68, false);
    makeWheel(0.38, 0.32, 0.7, 0.68, false);
    makeLightsAndMirrors(1.05, 0.82, -0.92, 0.92, 1.15, -0.3);
    makeBeaconBar(1.76, 0.25, 0.45);
    bladeMesh = makePlowBlade(effWidth, -1.38, 0.66, 'v');
    exhaustOrigin = new THREE.Vector3(0.34, 0.78, 1.25);
  } else if (arch === 'kei') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.28, 3.1), chassisMat);
    chassis.position.set(0, 0.46, 0.05);
    group.add(chassis);

    const cabGeo = makeBeveledCabGeometry(
      [[-0.65, 0], [0.55, 0], [0.55, 1.08], [-0.25, 1.08], [-0.65, 0.48]],
      1.42,
      0.06
    );
    const cab = new THREE.Mesh(cabGeo, bodyMat);
    cab.position.set(0, 1.05, -0.82);
    cab.castShadow = true;
    group.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.46, 0.08), glassMat);
    windshield.position.set(0, 1.22, -1.26);
    windshield.rotation.x = 0.56;
    group.add(windshield);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.48, 1.65), trimMat);
    bed.position.set(0, 0.82, 0.72);
    bed.castShadow = true;
    group.add(bed);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.95, 10), exhaustMat);
    exhaust.position.set(0.68, 1.2, -0.1);
    group.add(exhaust);

    makeWheel(0.36, 0.24, -0.72, -0.95, true);
    makeWheel(0.36, 0.24, 0.72, -0.95, true);
    makeWheel(0.36, 0.24, -0.72, 0.95, false);
    makeWheel(0.36, 0.24, 0.72, 0.95, false);
    makeLightsAndMirrors(1.4, 0.75, -1.46, 1.56, 1.18, -0.98);
    makeBeaconBar(1.62, -0.72, 0.92);
    bladeMesh = makePlowBlade(effWidth, -1.88, 0.74, 'straight');
    exhaustOrigin = new THREE.Vector3(0.68, 1.72, -0.1);
  } else if (arch === 'suv') {
    const bodyGeo = makeBeveledCabGeometry(
      [[-1.8, 0], [1.7, 0], [1.62, 0.65], [1.25, 1.22], [-0.45, 1.24], [-1.05, 0.68], [-1.8, 0.55]],
      1.78,
      0.08
    );
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 0.98, 0.05);
    body.castShadow = true;
    group.add(body);

    const glassBelt = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 2.2), glassMat);
    glassBelt.position.set(0, 1.32, 0.28);
    group.add(glassBelt);

    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.75), chassisMat);
    roofRack.position.set(0, 1.66, 0.36);
    group.add(roofRack);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.34, 0.12), chromeMat);
    grille.position.set(0, 0.74, -1.75);
    group.add(grille);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.6, 10), exhaustMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.58, 0.48, 1.68);
    group.add(exhaust);

    makeWheel(0.42, 0.3, -0.88, -1.06, true);
    makeWheel(0.42, 0.3, 0.88, -1.06, true);
    makeWheel(0.42, 0.3, -0.88, 1.06, false);
    makeWheel(0.42, 0.3, 0.88, 1.06, false);
    makeLightsAndMirrors(1.76, 0.78, -1.76, 1.74, 1.24, -0.78);
    makeBeaconBar(1.74, -0.35, 1.15);
    bladeMesh = makePlowBlade(effWidth, -2.18, 0.78, 'v');
    exhaustOrigin = new THREE.Vector3(0.58, 0.52, 1.98);
  } else if (arch === 'pickup' || arch === 'dually') {
    const isDually = arch === 'dually';
    const w = isDually ? 1.96 : 1.78;
    const bodyGeo = makeBeveledCabGeometry(
      [[-1.9, 0], [1.9, 0], [1.9, 0.62], [0.42, 0.62], [0.22, 1.25], [-0.88, 1.25], [-1.25, 0.68], [-1.9, 0.58]],
      w,
      0.07
    );
    const truck = new THREE.Mesh(bodyGeo, bodyMat);
    truck.position.set(0, 1.0, 0.1);
    truck.castShadow = true;
    group.add(truck);

    const glassCab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.46, 1.25), glassMat);
    glassCab.position.set(0, 1.35, -0.25);
    group.add(glassCab);

    const hopper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.54, 1.28), trimMat);
    hopper.position.set(0, 1.24, 1.18);
    hopper.castShadow = true;
    group.add(hopper);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.36, 0.12), chromeMat);
    grille.position.set(0, 0.76, -1.78);
    group.add(grille);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.25, 10), exhaustMat);
    stack.position.set(w * 0.42, 1.48, 0.56);
    group.add(stack);

    makeWheel(0.45, 0.32, -(w * 0.52), -1.08, true);
    makeWheel(0.45, 0.32, w * 0.52, -1.08, true);
    makeWheel(0.45, 0.3, -(w * 0.54), 1.15, false, isDually);
    makeWheel(0.45, 0.3, w * 0.54, 1.15, false, isDually);
    makeLightsAndMirrors(w, 0.82, -1.8, 1.98, 1.32, -0.75);
    makeBeaconBar(1.72, -0.2, 1.2);
    bladeMesh = makePlowBlade(effWidth, -2.25, isDually ? 0.9 : 0.82, isDually ? 'straight' : 'v');
    exhaustOrigin = new THREE.Vector3(w * 0.42, 2.15, 0.56);
  } else if (arch === 'tractor') {
    const engineHood = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.86, 1.85), bodyMat);
    engineHood.position.set(0, 1.05, -0.65);
    engineHood.castShadow = true;
    group.add(engineHood);

    const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.15, 1.28), glassMat);
    cabFrame.position.set(0, 1.68, 0.65);
    group.add(cabFrame);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 1.45), bodyMat);
    roof.position.set(0, 2.32, 0.65);
    roof.castShadow = true;
    group.add(roof);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.35, 10), exhaustMat);
    stack.position.set(0.55, 1.95, -0.32);
    group.add(stack);

    makeWheel(0.46, 0.32, -0.78, -1.05, true);
    makeWheel(0.46, 0.32, 0.78, -1.05, true);
    makeWheel(0.76, 0.48, -0.94, 0.78, false);
    makeWheel(0.76, 0.48, 0.94, 0.78, false);
    makeLightsAndMirrors(1.38, 1.15, -1.58, 1.32, 1.72, -0.05);
    makeBeaconBar(2.44, 0.65, 1.05);
    bladeMesh = makePlowBlade(effWidth, -2.05, 0.95, 'straight');
    exhaustOrigin = new THREE.Vector3(0.55, 2.65, -0.32);
  } else if (arch === 'skidsteer') {
    makeTrackPod(-0.82, 0.36, 0.05, 2.35, 0.68, 0.44);
    makeTrackPod(0.82, 0.36, 0.05, 2.35, 0.68, 0.44);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.85, 2.1), bodyMat);
    hull.position.set(0, 0.85, 0.2);
    hull.castShadow = true;
    group.add(hull);

    const cage = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.9, 1.2), glassMat);
    cage.position.set(0, 1.68, -0.05);
    group.add(cage);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.28), trimMat);
    roof.position.set(0, 2.18, -0.05);
    group.add(roof);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.7, 10), exhaustMat);
    stack.position.set(0.45, 1.55, 0.95);
    group.add(stack);

    makeBeaconBar(2.29, -0.05, 0.9);
    bladeMesh = makePlowBlade(effWidth, -1.55, 0.92, 'straight');
    exhaustOrigin = new THREE.Vector3(0.45, 1.92, 0.95);
  } else if (arch === 'dozer' || arch === 'snowcat') {
    const isQuadCat = arch === 'snowcat';
    if (isQuadCat) {
      makeTrackPod(-1.05, 0.38, -1.1, 1.85, 0.72, 0.54);
      makeTrackPod(1.05, 0.38, -1.1, 1.85, 0.72, 0.54);
      makeTrackPod(-1.05, 0.38, 1.2, 1.85, 0.72, 0.54);
      makeTrackPod(1.05, 0.38, 1.2, 1.85, 0.72, 0.54);
    } else {
      makeTrackPod(-0.98, 0.38, 0.1, 3.1, 0.74, 0.62);
      makeTrackPod(0.98, 0.38, 0.1, 3.1, 0.74, 0.62);
    }

    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.92, isQuadCat ? 3.8 : 2.75), bodyMat);
    hull.position.set(0, 0.95, 0.1);
    hull.castShadow = true;
    group.add(hull);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.94, 1.38), glassMat);
    cab.position.set(0, 1.82, isQuadCat ? -0.65 : 0.4);
    group.add(cab);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.52), bodyMat);
    roof.position.set(0, 2.34, isQuadCat ? -0.65 : 0.4);
    roof.castShadow = true;
    group.add(roof);

    if (isQuadCat) {
      const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.76, 1.75), trimMat);
      rearDeck.position.set(0, 1.68, 1.05);
      rearDeck.castShadow = true;
      group.add(rearDeck);
    }

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.15, 10), exhaustMat);
    stack.position.set(0.55, 1.9, -0.58);
    group.add(stack);

    makeLightsAndMirrors(1.68, 1.35, -1.25, 1.5, 1.88, -0.05);
    makeBeaconBar(2.46, isQuadCat ? -0.65 : 0.4, 1.15);
    bladeMesh = makePlowBlade(effWidth, isQuadCat ? -2.28 : -1.95, 1.1, isQuadCat ? 'triwing' : 'straight');
    exhaustOrigin = new THREE.Vector3(0.55, 2.5, -0.58);
  } else if (arch === 'sweeper') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.52, 4.0), chassisMat);
    chassis.position.set(0, 0.6, 0.2);
    group.add(chassis);

    const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 2.25, 18), bodyMat);
    tankBody.rotation.x = Math.PI / 2;
    tankBody.position.set(0, 1.38, 0.95);
    tankBody.castShadow = true;
    group.add(tankBody);

    const forwardCab = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.2, 1.32), bodyMat);
    forwardCab.position.set(0, 1.44, -0.95);
    forwardCab.castShadow = true;
    group.add(forwardCab);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.52, 0.14), glassMat);
    visor.position.set(0, 1.58, -1.58);
    group.add(visor);

    for (const sx of [-0.74, 0.74]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.4, 10), exhaustMat);
      pipe.position.set(sx, 1.78, -0.15);
      group.add(pipe);
    }

    makeWheel(0.46, 0.34, -0.98, -1.05, true);
    makeWheel(0.46, 0.34, 0.98, -1.05, true);
    makeWheel(0.46, 0.34, -0.98, 0.35, false);
    makeWheel(0.46, 0.34, 0.98, 0.35, false);
    makeWheel(0.46, 0.34, -0.98, 1.58, false);
    makeWheel(0.46, 0.34, 0.98, 1.58, false);
    makeLightsAndMirrors(1.86, 0.95, -1.62, 2.15, 1.52, -1.15);
    makeBeaconBar(2.08, -0.95, 1.3);
    bladeMesh = makePlowBlade(effWidth, -2.25, 0.95, 'roller');
    exhaustOrigin = new THREE.Vector3(0.74, 2.5, -0.15);
  } else if (arch === 'grader') {
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 4.6), bodyMat);
    spine.position.set(0, 1.25, 0);
    spine.castShadow = true;
    group.add(spine);

    const engineBay = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 1.75), bodyMat);
    engineBay.position.set(0, 1.15, 1.45);
    engineBay.castShadow = true;
    group.add(engineBay);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.05, 1.25), glassMat);
    cab.position.set(0, 1.98, 0.25);
    group.add(cab);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.38), trimMat);
    roof.position.set(0, 2.56, 0.25);
    group.add(roof);

    // Mid-belly turntable grader blade
    const midBlade = new THREE.Mesh(new THREE.BoxGeometry(effWidth * 0.85, 0.52, 0.18), trimMat);
    midBlade.position.set(0, 0.36, -0.6);
    midBlade.rotation.y = 0.28;
    group.add(midBlade);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 1.2, 10), exhaustMat);
    stack.position.set(0.56, 1.92, 1.65);
    group.add(stack);

    makeWheel(0.52, 0.36, -0.92, -1.85, true);
    makeWheel(0.52, 0.36, 0.92, -1.85, true);
    makeWheel(0.56, 0.4, -0.98, 0.88, false);
    makeWheel(0.56, 0.4, 0.98, 0.88, false);
    makeWheel(0.56, 0.4, -0.98, 2.02, false);
    makeWheel(0.56, 0.4, 0.98, 2.02, false);
    makeBeaconBar(2.68, 0.25, 1.15);
    bladeMesh = makePlowBlade(effWidth, -2.6, 0.88, 'straight');
    exhaustOrigin = new THREE.Vector3(0.56, 2.55, 1.65);
  } else if (arch === 'loader' || arch === 'unimog' || arch === 'dump') {
    const isLoader = arch === 'loader';
    const isDump = arch === 'dump';
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.15), chassisMat);
    chassis.position.set(0, 0.72, 0.15);
    group.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.18, 1.38), bodyMat);
    cab.position.set(0, 1.54, isLoader ? -0.35 : -1.05);
    cab.castShadow = true;
    group.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.54, 1.24), glassMat);
    glass.position.set(0, 1.68, isLoader ? -0.38 : -1.08);
    group.add(glass);

    const rearBox = new THREE.Mesh(
      new THREE.BoxGeometry(isDump ? 2.08 : 1.82, isDump ? 1.05 : 0.88, isDump ? 2.45 : 2.05),
      isLoader ? bodyMat : trimMat
    );
    rearBox.position.set(0, 1.44, 0.95);
    rearBox.castShadow = true;
    group.add(rearBox);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.45, 10), exhaustMat);
    stack.position.set(0.84, 1.92, -0.2);
    group.add(stack);

    const r = isLoader ? 0.64 : 0.5;
    makeWheel(r, 0.42, -1.04, -1.15, true);
    makeWheel(r, 0.42, 1.04, -1.15, true);
    if (isDump) {
      makeWheel(r, 0.36, -1.04, 0.45, false);
      makeWheel(r, 0.36, 1.04, 0.45, false);
      makeWheel(r, 0.36, -1.04, 1.65, false);
      makeWheel(r, 0.36, 1.04, 1.65, false);
    } else {
      makeWheel(r, 0.42, -1.04, 1.2, false);
      makeWheel(r, 0.42, 1.04, 1.2, false);
    }
    makeLightsAndMirrors(1.88, 1.1, -1.85, 2.2, 1.64, isLoader ? -0.55 : -1.25);
    makeBeaconBar(2.18, isLoader ? -0.35 : -1.05, 1.35);
    bladeMesh = makePlowBlade(effWidth, -2.35, 1.0, isDump ? 'triwing' : 'straight');
    exhaustOrigin = new THREE.Vector3(0.84, 2.65, -0.2);
  } else if (arch === 'hydrovac') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.72, 4.25), bodyMat);
    hull.position.set(0, 0.78, 0.2);
    hull.castShadow = true;
    group.add(hull);

    const glassDome = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.96, 1.4), glassMat);
    glassDome.position.set(0, 1.58, -0.95);
    group.add(glassDome);

    for (const sx of [-0.62, 0.62]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 2.2, 16), trimMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, 1.52, 1.05);
      pod.castShadow = true;
      group.add(pod);
    }

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.2, 12), exhaustMat);
    stack.position.set(0, 2.1, 0.4);
    group.add(stack);

    makeWheel(0.52, 0.4, -1.08, -1.18, true);
    makeWheel(0.52, 0.4, 1.08, -1.18, true);
    makeWheel(0.52, 0.4, -1.08, 0.45, false);
    makeWheel(0.52, 0.4, 1.08, 0.45, false);
    makeWheel(0.52, 0.4, -1.08, 1.68, false);
    makeWheel(0.52, 0.4, 1.08, 1.68, false);
    makeLightsAndMirrors(2.06, 0.98, -1.92, 2.32, 1.58, -1.05);
    makeBeaconBar(2.14, -0.95, 1.35);
    bladeMesh = makePlowBlade(effWidth, -2.4, 0.95, 'vac');
    exhaustOrigin = new THREE.Vector3(0, 2.72, 0.4);
  } else if (arch === 'crash') {
    const aeroGeo = makeBeveledCabGeometry(
      [[-2.25, 0], [2.25, 0], [2.2, 1.35], [-1.15, 1.35], [-2.25, 0.65]],
      2.18,
      0.09
    );
    const body = new THREE.Mesh(aeroGeo, bodyMat);
    body.position.set(0, 1.25, 0.15);
    body.castShadow = true;
    group.add(body);

    const slopeGlass = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.56, 1.15), glassMat);
    slopeGlass.position.set(0, 1.55, -1.42);
    slopeGlass.rotation.x = 0.52;
    group.add(slopeGlass);

    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 12), trimMat);
    turret.position.set(0, 2.08, -0.45);
    group.add(turret);

    for (const sx of [-0.75, 0.75]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 10), exhaustMat);
      pipe.position.set(sx, 2.15, 1.55);
      group.add(pipe);
    }

    makeWheel(0.54, 0.42, -1.12, -1.25, true);
    makeWheel(0.54, 0.42, 1.12, -1.25, true);
    makeWheel(0.54, 0.42, -1.12, 0.45, false);
    makeWheel(0.54, 0.42, 1.12, 0.45, false);
    makeWheel(0.54, 0.42, -1.12, 1.68, false);
    makeWheel(0.54, 0.42, 1.12, 1.68, false);
    makeLightsAndMirrors(2.16, 0.92, -2.12, 2.38, 1.48, -1.2);
    makeBeaconBar(2.04, -0.95, 1.5);
    bladeMesh = makePlowBlade(effWidth, -2.55, 1.0, 'triwing');
    exhaustOrigin = new THREE.Vector3(0.75, 2.75, 1.55);
  } else if (arch === 'halftrack') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.56, 4.35), chassisMat);
    chassis.position.set(0, 0.74, 0.15);
    group.add(chassis);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.24, 1.52), bodyMat);
    cab.position.set(0, 1.56, -0.98);
    cab.castShadow = true;
    group.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.52, 0.2), glassMat);
    glass.position.set(0, 1.72, -1.68);
    group.add(glass);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.02, 1.08, 2.25), trimMat);
    deck.position.set(0, 1.46, 0.98);
    deck.castShadow = true;
    group.add(deck);

    for (const sx of [-0.8, 0.8]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 10), exhaustMat);
      stack.position.set(sx, 2.15, -0.05);
      group.add(stack);
    }

    makeWheel(0.54, 0.42, -1.06, -1.32, true);
    makeWheel(0.54, 0.42, 1.06, -1.32, true);
    makeTrackPod(-1.04, 0.45, 1.05, 2.45, 0.86, 0.62);
    makeTrackPod(1.04, 0.45, 1.05, 2.45, 0.86, 0.62);
    makeLightsAndMirrors(1.94, 1.04, -1.78, 2.15, 1.62, -1.15);
    makeBeaconBar(2.26, -0.98, 1.4);
    bladeMesh = makePlowBlade(effWidth, -2.45, 1.05, 'v');
    exhaustOrigin = new THREE.Vector3(0.8, 2.84, -0.05);
  } else if (arch === 'mining') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.85, 4.6), chassisMat);
    chassis.position.set(0, 0.92, 0.2);
    group.add(chassis);

    const dumpTray = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.25, 3.65), bodyMat);
    dumpTray.position.set(0, 1.92, 0.45);
    dumpTray.castShadow = true;
    group.add(dumpTray);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.24, 1.45), trimMat);
    visor.position.set(0, 2.66, -0.82);
    visor.castShadow = true;
    group.add(visor);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.96, 1.15), glassMat);
    cab.position.set(-0.48, 2.04, -1.35);
    group.add(cab);

    for (const sx of [-0.95, 0.95]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.4, 10), exhaustMat);
      stack.position.set(sx, 2.38, -0.5);
      group.add(stack);
    }

    makeWheel(0.76, 0.56, -1.24, -1.15, true);
    makeWheel(0.76, 0.56, 1.24, -1.15, true);
    makeWheel(0.76, 0.56, -1.24, 1.35, false, true);
    makeWheel(0.76, 0.56, 1.24, 1.35, false, true);
    makeLightsAndMirrors(2.48, 1.2, -2.08, 2.45, 2.08, -1.35);
    makeBeaconBar(2.84, -0.82, 1.7);
    bladeMesh = makePlowBlade(effWidth, -2.65, 1.25, 'v');
    exhaustOrigin = new THREE.Vector3(0.95, 3.1, -0.5);
  } else {
    // 'blower' & flagship 'titan' (8x8 mega chassis)
    const isTitan = arch === 'titan';
    const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 4.75), chassisMat);
    lowerFrame.position.set(0, 0.74, 0.25);
    lowerFrame.castShadow = true;
    group.add(lowerFrame);

    const rearPowerhouse = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.4, 2.65), bodyMat);
    rearPowerhouse.position.set(0, 1.68, 1.15);
    rearPowerhouse.castShadow = true;
    group.add(rearPowerhouse);

    const wideCab = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.34, 1.62), bodyMat);
    wideCab.position.set(0, 1.64, -1.08);
    wideCab.castShadow = true;
    group.add(wideCab);

    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.56, 0.24), glassMat);
    cabGlass.position.set(0, 1.82, -1.86);
    group.add(cabGlass);

    if (isTitan) {
      for (const sx of [-0.65, 0.65]) {
        const turbinePod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.85, 14), trimMat);
        turbinePod.rotation.x = Math.PI / 2;
        turbinePod.position.set(sx, 2.52, 0.95);
        turbinePod.castShadow = true;
        group.add(turbinePod);
      }
    }

    for (const sx of [-0.92, 0.92]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.65, 10), exhaustMat);
      stack.position.set(sx, 2.28, 0.05);
      group.add(stack);
    }

    for (const zWheel of [-1.45, -0.35, 0.85, 1.95]) {
      const isFront = zWheel < 0;
      makeWheel(0.52, 0.4, -1.16, zWheel, isFront);
      makeWheel(0.52, 0.4, 1.16, zWheel, isFront);
    }
    makeLightsAndMirrors(2.26, 1.1, -1.9, 2.55, 1.75, -1.2);
    makeBeaconBar(2.42, -1.08, 1.65);
    bladeMesh = makePlowBlade(effWidth, -2.65, 1.2, isTitan ? 'triwing' : 'blower');
    exhaustOrigin = new THREE.Vector3(0.92, 3.12, 0.05);
  }

  return {
    group,
    frontWheels,
    spinWheels,
    frontSpinner,
    beaconLights,
    beaconMaterial,
    taillightMaterial: taillightMat,
    exhaustParticlesOrigin: exhaustOrigin,
    bladeMesh,
    bladeRestY: bladeMesh.position.y,
  };
}
