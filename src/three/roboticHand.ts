import * as THREE from 'three';
import { createChamferedPlateShape, createOrganicLoft, LoftSection } from './geometryUtils';
import { HandMaterialLibrary } from './materials';

interface ExplodablePart {
  mesh: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface RoboticFingerRig {
  mcp: THREE.Group;
  pip: THREE.Group;
  dip: THREE.Group;
  baseCurl: [number, number, number];
  restSpread: number;
}

export interface RoboticHandRig {
  root: THREE.Group;
  wrist: THREE.Group;
  palm: THREE.Group;
  fingers: {
    thumb: RoboticFingerRig;
    index: RoboticFingerRig;
    middle: RoboticFingerRig;
    ring: RoboticFingerRig;
    pinky: RoboticFingerRig;
  };
  indexTipAnchor: THREE.Object3D;
  updatePose: (
    elapsed: number,
    reachProgress: number,
    contactIntensity: number,
    explodeAmount: number
  ) => void;
  dispose: () => void;
}

function createRoboticPhalanx(
  length: number,
  radius: number,
  mats: HandMaterialLibrary,
  geometries: THREE.BufferGeometry[],
  explodables: ExplodablePart[],
  isDistal: boolean,
  isIndexTip: boolean
): THREE.Group {
  const group = new THREE.Group();

  // Inner dark machined chassis link
  const coreGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.72, length * 0.92, 14);
  coreGeo.rotateZ(Math.PI / 2);
  coreGeo.translate(-length * 0.48, 0, 0);
  geometries.push(coreGeo);
  const coreMesh = new THREE.Mesh(coreGeo, mats.titaniumFrame);
  coreMesh.castShadow = true;
  group.add(coreMesh);

  // Dorsal white matte ceramic shell (ExtrudeGeometry with beveled edges)
  const plateLen = length * (isDistal ? 0.88 : 0.84);
  const plateWidth = radius * 1.85;
  const shape = createChamferedPlateShape(plateLen, plateWidth, isDistal ? 0.62 : 0.82);
  const shellGeo = new THREE.ExtrudeGeometry(shape, {
    depth: radius * 0.56,
    bevelEnabled: true,
    bevelThickness: radius * 0.16,
    bevelSize: radius * 0.14,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // Extrude builds along +Z and length along +X; rotate so length goes along -X (pointing left) and depth sits on +Y
  shellGeo.rotateX(-Math.PI / 2);
  shellGeo.rotateY(Math.PI);
  geometries.push(shellGeo);

  const shellMesh = new THREE.Mesh(shellGeo, mats.ceramicShell);
  const baseShellPos = new THREE.Vector3(-length * 0.06, radius * 0.24, 0);
  shellMesh.position.copy(baseShellPos);
  shellMesh.castShadow = true;
  shellMesh.receiveShadow = true;
  group.add(shellMesh);

  explodables.push({
    mesh: shellMesh,
    basePos: baseShellPos.clone(),
    explodeOffset: new THREE.Vector3(0, 0.22, 0),
  });

  // Palmar dark ribbed elastomer pad
  const padGeo = new THREE.BoxGeometry(length * 0.62, radius * 0.34, radius * 1.26);
  geometries.push(padGeo);
  const padMesh = new THREE.Mesh(padGeo, mats.siliconePad);
  padMesh.position.set(-length * 0.5, -radius * 0.52, 0);
  group.add(padMesh);

  // Side actuator linkage rod
  const rodGeo = new THREE.CylinderGeometry(radius * 0.12, radius * 0.12, length * 0.72, 8);
  rodGeo.rotateZ(Math.PI / 2);
  geometries.push(rodGeo);
  const rodMesh = new THREE.Mesh(rodGeo, mats.chromePin);
  rodMesh.position.set(-length * 0.5, -radius * 0.1, radius * 0.72);
  group.add(rodMesh);

  // Distal sculpted fingertip cap + optional glowing tactile sensor ring
  if (isDistal) {
    const tipCapGeo = new THREE.SphereGeometry(radius * 0.74, 16, 12);
    tipCapGeo.scale(1.35, 0.78, 0.94);
    geometries.push(tipCapGeo);
    const tipCap = new THREE.Mesh(tipCapGeo, isIndexTip ? mats.ceramicAccent : mats.ceramicShell);
    tipCap.position.set(-length * 0.86, -radius * 0.04, 0);
    tipCap.castShadow = true;
    group.add(tipCap);

    if (isIndexTip) {
      const ringGeo = new THREE.TorusGeometry(radius * 0.58, radius * 0.08, 10, 24);
      ringGeo.rotateY(Math.PI / 2);
      geometries.push(ringGeo);
      const sensorRing = new THREE.Mesh(ringGeo, mats.sensorGlow);
      sensorRing.position.set(-length * 0.78, 0, 0);
      group.add(sensorRing);
    }
  }

  return group;
}

function createJointClevis(
  radius: number,
  mats: HandMaterialLibrary,
  geometries: THREE.BufferGeometry[]
): THREE.Group {
  const clevis = new THREE.Group();

  // Outer gunmetal housing drum
  const drumGeo = new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, radius * 1.68, 16);
  drumGeo.rotateX(Math.PI / 2);
  geometries.push(drumGeo);
  const drum = new THREE.Mesh(drumGeo, mats.darkGraphite);
  drum.castShadow = true;
  clevis.add(drum);

  // Precision stainless bearing caps on both sides
  const pinGeo = new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, radius * 1.92, 14);
  pinGeo.rotateX(Math.PI / 2);
  geometries.push(pinGeo);
  const pin = new THREE.Mesh(pinGeo, mats.chromePin);
  clevis.add(pin);

  return clevis;
}

function buildRoboticFinger(
  lengths: [number, number, number],
  radii: [number, number, number],
  mats: HandMaterialLibrary,
  geometries: THREE.BufferGeometry[],
  explodables: ExplodablePart[],
  isIndex = false
): { rig: RoboticFingerRig; tipObject: THREE.Object3D } {
  const mcp = new THREE.Group();
  const pip = new THREE.Group();
  const dip = new THREE.Group();

  mcp.add(createJointClevis(radii[0], mats, geometries));
  mcp.add(createRoboticPhalanx(lengths[0], radii[0], mats, geometries, explodables, false, false));

  pip.position.set(-lengths[0], 0, 0);
  mcp.add(pip);
  pip.add(createJointClevis(radii[1], mats, geometries));
  pip.add(createRoboticPhalanx(lengths[1], radii[1], mats, geometries, explodables, false, false));

  dip.position.set(-lengths[1], 0, 0);
  pip.add(dip);
  dip.add(createJointClevis(radii[2], mats, geometries));
  dip.add(createRoboticPhalanx(lengths[2], radii[2], mats, geometries, explodables, true, isIndex));

  const tipObject = new THREE.Object3D();
  tipObject.position.set(-lengths[2] * 1.0, -radii[2] * 0.12, 0);
  dip.add(tipObject);

  return {
    rig: {
      mcp,
      pip,
      dip,
      baseCurl: [0, 0, 0],
      restSpread: 0,
    },
    tipObject,
  };
}

export function createRoboticHand(mats: HandMaterialLibrary): RoboticHandRig {
  const geometries: THREE.BufferGeometry[] = [];
  const explodables: ExplodablePart[] = [];

  const root = new THREE.Group();
  root.name = 'RoboticHandRoot';

  const wrist = new THREE.Group();
  root.add(wrist);

  // 1. Sculpted Forearm Shell extending right (+X)
  const forearmSections: LoftSection[] = [
    { center: new THREE.Vector3(4.2, -0.05, 0.02), rx: 0.45, ry: 0.36, arch: 0.03 },
    { center: new THREE.Vector3(2.8, -0.03, 0.01), rx: 0.42, ry: 0.33, arch: 0.03 },
    { center: new THREE.Vector3(1.5, -0.02, 0.0), rx: 0.39, ry: 0.29, arch: 0.025 },
    { center: new THREE.Vector3(0.55, 0.0, 0.0), rx: 0.36, ry: 0.26, arch: 0.02 },
  ];
  const forearmGeo = createOrganicLoft(forearmSections, 24, true);
  geometries.push(forearmGeo);
  const forearmMesh = new THREE.Mesh(forearmGeo, mats.ceramicShell);
  forearmMesh.castShadow = true;
  forearmMesh.receiveShadow = true;
  wrist.add(forearmMesh);

  // Dark titanium inner wrist cuff collar
  const cuffGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.36, 24);
  cuffGeo.rotateZ(Math.PI / 2);
  geometries.push(cuffGeo);
  const cuffMesh = new THREE.Mesh(cuffGeo, mats.titaniumFrame);
  cuffMesh.position.set(0.38, 0, 0);
  cuffMesh.castShadow = true;
  wrist.add(cuffMesh);

  // Gimbal servo ring at wrist joint
  const gimbalGeo = new THREE.TorusGeometry(0.28, 0.055, 14, 32);
  gimbalGeo.rotateY(Math.PI / 2);
  geometries.push(gimbalGeo);
  const gimbalMesh = new THREE.Mesh(gimbalGeo, mats.darkGraphite);
  gimbalMesh.position.set(0.16, 0, 0);
  wrist.add(gimbalMesh);

  // Circular rotary encoder disc on lateral wrist (echoing the reference image's mechanical detail)
  const encoderGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 24);
  encoderGeo.rotateX(Math.PI / 2);
  geometries.push(encoderGeo);
  const encoderMesh = new THREE.Mesh(encoderGeo, mats.ceramicAccent);
  encoderMesh.position.set(0.46, 0.02, 0.32);
  wrist.add(encoderMesh);

  const encoderRingGeo = new THREE.TorusGeometry(0.1, 0.018, 10, 24);
  geometries.push(encoderRingGeo);
  const encoderRing = new THREE.Mesh(encoderRingGeo, mats.darkGraphite);
  encoderRing.position.set(0.46, 0.02, 0.365);
  wrist.add(encoderRing);

  // Palm Group
  const palm = new THREE.Group();
  wrist.add(palm);

  // Inner machined titanium metacarpal chassis
  const chassisSections: LoftSection[] = [
    { center: new THREE.Vector3(0.1, 0.0, 0.0), rx: 0.33, ry: 0.19 },
    { center: new THREE.Vector3(-0.32, 0.0, 0.0), rx: 0.42, ry: 0.16 },
    { center: new THREE.Vector3(-0.78, -0.01, -0.02), rx: 0.45, ry: 0.14 },
    { center: new THREE.Vector3(-1.02, -0.02, -0.03), rx: 0.41, ry: 0.11 },
  ];
  const chassisGeo = createOrganicLoft(chassisSections, 20, true);
  geometries.push(chassisGeo);
  const chassisMesh = new THREE.Mesh(chassisGeo, mats.titaniumFrame);
  chassisMesh.castShadow = true;
  chassisMesh.receiveShadow = true;
  palm.add(chassisMesh);

  // Dorsal split ceramic armor plates (2 sculpted plates + 1 metacarpal bridge, explodable!)
  const mainDorsalShape = createChamferedPlateShape(0.88, 0.72, 1.15);
  const mainDorsalGeo = new THREE.ExtrudeGeometry(mainDorsalShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  mainDorsalGeo.rotateX(-Math.PI / 2);
  mainDorsalGeo.rotateY(Math.PI);
  geometries.push(mainDorsalGeo);
  const mainDorsalMesh = new THREE.Mesh(mainDorsalGeo, mats.ceramicShell);
  const mainDorsalBase = new THREE.Vector3(-0.08, 0.13, 0);
  mainDorsalMesh.position.copy(mainDorsalBase);
  mainDorsalMesh.castShadow = true;
  mainDorsalMesh.receiveShadow = true;
  palm.add(mainDorsalMesh);
  explodables.push({
    mesh: mainDorsalMesh,
    basePos: mainDorsalBase.clone(),
    explodeOffset: new THREE.Vector3(0, 0.45, 0),
  });

  // Secondary knuckle-bridge ceramic cowl
  const bridgeShape = createChamferedPlateShape(0.24, 0.88, 0.96);
  const bridgeGeo = new THREE.ExtrudeGeometry(bridgeShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  bridgeGeo.rotateX(-Math.PI / 2);
  bridgeGeo.rotateY(Math.PI);
  geometries.push(bridgeGeo);
  const bridgeMesh = new THREE.Mesh(bridgeGeo, mats.ceramicAccent);
  const bridgeBase = new THREE.Vector3(-0.84, 0.11, -0.02);
  bridgeMesh.position.copy(bridgeBase);
  bridgeMesh.castShadow = true;
  palm.add(bridgeMesh);
  explodables.push({
    mesh: bridgeMesh,
    basePos: bridgeBase.clone(),
    explodeOffset: new THREE.Vector3(-0.12, 0.34, 0),
  });

  // 4 visible machined actuator tendons & hydraulic conduits on dorsal chassis
  for (let i = 0; i < 4; i++) {
    const zOffset = 0.25 - i * 0.18;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 0.16, zOffset * 0.6),
      new THREE.Vector3(-0.45, 0.17, zOffset * 0.88),
      new THREE.Vector3(-0.98, 0.09, zOffset),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 14, 0.019, 8, false);
    geometries.push(tubeGeo);
    const tubeMesh = new THREE.Mesh(tubeGeo, mats.chromePin);
    palm.add(tubeMesh);
  }

  // Instanced micro-fasteners (24 precision hex screws across forearm & chassis)
  const screwGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.025, 6);
  geometries.push(screwGeo);
  const screwCount = 16;
  const screws = new THREE.InstancedMesh(screwGeo, mats.chromePin, screwCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < screwCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const row = Math.floor(i / 2);
    dummy.position.set(0.5 - row * 0.18, 0.14 + (row < 3 ? 0.06 : 0), side * (0.28 + (row > 3 ? 0.08 : 0)));
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    screws.setMatrixAt(i, dummy.matrix);
  }
  screws.instanceMatrix.needsUpdate = true;
  screws.computeBoundingSphere();
  palm.add(screws);

  // 5 Articulated Bionic Fingers (pointing -X toward human hand)
  const indexBuilt = buildRoboticFinger(
    [0.52, 0.34, 0.27],
    [0.096, 0.082, 0.068],
    mats,
    geometries,
    explodables,
    true
  );
  indexBuilt.rig.mcp.position.set(-1.05, 0.02, 0.3);
  indexBuilt.rig.restSpread = 0.04;
  indexBuilt.rig.baseCurl = [0.08, 0.13, 0.08];
  palm.add(indexBuilt.rig.mcp);

  const middleBuilt = buildRoboticFinger(
    [0.56, 0.37, 0.28],
    [0.098, 0.084, 0.07],
    mats,
    geometries,
    explodables
  );
  middleBuilt.rig.mcp.position.set(-1.1, 0.01, 0.08);
  middleBuilt.rig.restSpread = 0.01;
  middleBuilt.rig.baseCurl = [0.46, 0.62, 0.36];
  palm.add(middleBuilt.rig.mcp);

  const ringBuilt = buildRoboticFinger(
    [0.51, 0.33, 0.26],
    [0.092, 0.078, 0.064],
    mats,
    geometries,
    explodables
  );
  ringBuilt.rig.mcp.position.set(-1.05, -0.02, -0.14);
  ringBuilt.rig.restSpread = -0.04;
  ringBuilt.rig.baseCurl = [0.68, 0.82, 0.48];
  palm.add(ringBuilt.rig.mcp);

  const pinkyBuilt = buildRoboticFinger(
    [0.41, 0.27, 0.22],
    [0.082, 0.068, 0.056],
    mats,
    geometries,
    explodables
  );
  pinkyBuilt.rig.mcp.position.set(-0.97, -0.05, -0.34);
  pinkyBuilt.rig.restSpread = -0.09;
  pinkyBuilt.rig.baseCurl = [0.82, 0.94, 0.52];
  palm.add(pinkyBuilt.rig.mcp);

  const thumbBuilt = buildRoboticFinger(
    [0.35, 0.28, 0.24],
    [0.112, 0.094, 0.076],
    mats,
    geometries,
    explodables
  );
  thumbBuilt.rig.mcp.position.set(-0.38, -0.19, 0.38);
  thumbBuilt.rig.mcp.rotation.set(0.56, 0.45, 0.22);
  thumbBuilt.rig.baseCurl = [0.16, 0.28, 0.2];
  palm.add(thumbBuilt.rig.mcp);

  // Match the graceful three-quarter profile mirroring the human hand
  wrist.rotation.set(0.22, 0.06, -0.04);

  const fingers = {
    thumb: thumbBuilt.rig,
    index: indexBuilt.rig,
    middle: middleBuilt.rig,
    ring: ringBuilt.rig,
    pinky: pinkyBuilt.rig,
  };

  function applyFingerRig(f: RoboticFingerRig, servoOffset: number, reachLift: number) {
    f.mcp.rotation.z = f.baseCurl[0] + servoOffset + reachLift;
    f.mcp.rotation.y = f.restSpread;
    f.pip.rotation.z = f.baseCurl[1] + servoOffset * 1.15;
    f.dip.rotation.z = f.baseCurl[2] + servoOffset * 0.85;
  }

  function updatePose(
    elapsed: number,
    reachProgress: number,
    contactIntensity: number,
    explodeAmount: number
  ) {
    const baseX = THREE.MathUtils.lerp(3.35, 2.13, reachProgress);
    const gentleFloatY = Math.sin(elapsed * 1.15 + 0.6) * 0.025;
    const subtleRecoil = contactIntensity * 0.012 * Math.sin(elapsed * 12.0) * 0.15;

    root.position.set(baseX + subtleRecoil, -0.16 + gentleFloatY, 0.08);

    palm.rotation.z = THREE.MathUtils.lerp(0.06, -0.025, reachProgress) + Math.sin(elapsed * 0.85) * 0.012;
    palm.rotation.x = Math.cos(elapsed * 0.65) * 0.015;

    const servoPulse = Math.sin(elapsed * 1.45 + 0.5) * 0.022;
    const indexReach = THREE.MathUtils.lerp(0.1, -0.06, reachProgress);
    applyFingerRig(fingers.index, servoPulse * 0.35, indexReach);

    const relaxOpen = THREE.MathUtils.lerp(0.08, -0.06, reachProgress);
    applyFingerRig(fingers.middle, servoPulse * 0.6, relaxOpen * 0.75);
    applyFingerRig(fingers.ring, servoPulse * 0.75, relaxOpen * 0.6);
    applyFingerRig(fingers.pinky, servoPulse * 0.9, relaxOpen * 0.45);

    fingers.thumb.pip.rotation.z = fingers.thumb.baseCurl[1] + servoPulse * 0.5;
    fingers.thumb.dip.rotation.z = fingers.thumb.baseCurl[2] + servoPulse * 0.4;

    // Tactile sensor glow intensifies as fingertips approach contact
    mats.sensorGlow.emissiveIntensity = 0.35 + reachProgress * 1.1 + contactIntensity * 2.2;

    // Exploded ceramic shell separation
    for (let i = 0; i < explodables.length; i++) {
      const part = explodables[i];
      part.mesh.position.set(
        part.basePos.x + part.explodeOffset.x * explodeAmount,
        part.basePos.y + part.explodeOffset.y * explodeAmount,
        part.basePos.z + part.explodeOffset.z * explodeAmount
      );
    }
  }

  return {
    root,
    wrist,
    palm,
    fingers,
    indexTipAnchor: indexBuilt.tipObject,
    updatePose,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
