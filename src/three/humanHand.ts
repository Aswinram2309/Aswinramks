import * as THREE from 'three';
import { createOrganicLoft, LoftSection } from './geometryUtils';
import { HandMaterialLibrary } from './materials';

export interface FingerRig {
  mcp: THREE.Group;
  pip: THREE.Group;
  dip: THREE.Group;
  baseCurl: [number, number, number];
  restSpread: number;
}

export interface HumanHandRig {
  root: THREE.Group;
  wrist: THREE.Group;
  palm: THREE.Group;
  fingers: {
    thumb: FingerRig;
    index: FingerRig;
    middle: FingerRig;
    ring: FingerRig;
    pinky: FingerRig;
  };
  indexTipAnchor: THREE.Object3D;
  updatePose: (elapsed: number, reachProgress: number, contactIntensity: number) => void;
  dispose: () => void;
}

function createPhalanxGeometry(
  length: number,
  baseRx: number,
  baseRy: number,
  tipRx: number,
  tipRy: number,
  isDistal: boolean
): THREE.BufferGeometry {
  const sections: LoftSection[] = [];
  const steps = isDistal ? 9 : 7;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = t * length;
    // Slight anatomical swell at proximal joint, gentle waist in mid-shaft, swell at distal condyle
    let swell = 1.0;
    if (t < 0.2) swell = 1.04 - t * 0.25;
    else if (t < 0.72) swell = 0.96 + Math.sin(((t - 0.2) / 0.52) * Math.PI) * -0.04;
    else if (!isDistal) swell = 0.98 + ((t - 0.72) / 0.28) * 0.06;

    // Distal phalanx tapers organically into a rounded fingertip pad
    const tipTaper = isDistal && t > 0.55 ? Math.cos(((t - 0.55) / 0.45) * (Math.PI * 0.46)) : 1.0;
    const rx = THREE.MathUtils.lerp(baseRx, tipRx, t) * swell * tipTaper;
    const ry = THREE.MathUtils.lerp(baseRy, tipRy, t) * swell * tipTaper;
    // Fingertip pad drops slightly downward at the tip
    const yOffset = isDistal && t > 0.6 ? -0.012 * ((t - 0.6) / 0.4) : 0;

    sections.push({
      center: new THREE.Vector3(x, yOffset, 0),
      rx: Math.max(0.012, rx),
      ry: Math.max(0.01, ry),
      arch: isDistal ? 0.004 : 0.008,
    });
  }
  return createOrganicLoft(sections, 20, true);
}

function buildHumanFinger(
  lengths: [number, number, number],
  radii: [number, number, number, number],
  mats: HandMaterialLibrary,
  geometriesToDispose: THREE.BufferGeometry[],
  hasNail = true
): { rig: FingerRig; tipObject: THREE.Object3D } {
  const mcp = new THREE.Group();
  const pip = new THREE.Group();
  const dip = new THREE.Group();

  // Knuckle capsule at MCP
  const knuckleGeo = new THREE.SphereGeometry(radii[0] * 1.04, 18, 14);
  knuckleGeo.scale(1.1, 0.9, 1.02);
  geometriesToDispose.push(knuckleGeo);
  const knuckleMesh = new THREE.Mesh(knuckleGeo, mats.skinKnuckle);
  knuckleMesh.castShadow = true;
  knuckleMesh.receiveShadow = true;
  mcp.add(knuckleMesh);

  // Proximal phalanx
  const p1Geo = createPhalanxGeometry(lengths[0], radii[0], radii[0] * 0.88, radii[1], radii[1] * 0.86, false);
  geometriesToDispose.push(p1Geo);
  const p1Mesh = new THREE.Mesh(p1Geo, mats.skin);
  p1Mesh.castShadow = true;
  p1Mesh.receiveShadow = true;
  mcp.add(p1Mesh);

  // PIP joint
  pip.position.set(lengths[0], 0, 0);
  mcp.add(pip);

  const pipJointGeo = new THREE.SphereGeometry(radii[1] * 0.98, 16, 12);
  pipJointGeo.scale(1.05, 0.9, 1.0);
  geometriesToDispose.push(pipJointGeo);
  const pipJointMesh = new THREE.Mesh(pipJointGeo, mats.skinKnuckle);
  pipJointMesh.castShadow = true;
  pip.add(pipJointMesh);

  // Middle phalanx
  const p2Geo = createPhalanxGeometry(lengths[1], radii[1], radii[1] * 0.86, radii[2], radii[2] * 0.84, false);
  geometriesToDispose.push(p2Geo);
  const p2Mesh = new THREE.Mesh(p2Geo, mats.skin);
  p2Mesh.castShadow = true;
  p2Mesh.receiveShadow = true;
  pip.add(p2Mesh);

  // DIP joint
  dip.position.set(lengths[1], 0, 0);
  pip.add(dip);

  const dipJointGeo = new THREE.SphereGeometry(radii[2] * 0.96, 14, 12);
  dipJointGeo.scale(1.05, 0.88, 0.98);
  geometriesToDispose.push(dipJointGeo);
  const dipJointMesh = new THREE.Mesh(dipJointGeo, mats.skinKnuckle);
  dip.add(dipJointMesh);

  // Distal phalanx
  const p3Geo = createPhalanxGeometry(lengths[2], radii[2], radii[2] * 0.84, radii[3], radii[3] * 0.78, true);
  geometriesToDispose.push(p3Geo);
  const p3Mesh = new THREE.Mesh(p3Geo, mats.skin);
  p3Mesh.castShadow = true;
  p3Mesh.receiveShadow = true;
  dip.add(p3Mesh);

  // Sculpted fingernail on dorsal surface of distal phalanx
  if (hasNail) {
    const nailGeo = new THREE.SphereGeometry(radii[2] * 0.74, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    nailGeo.scale(1.38, 0.28, 0.9);
    geometriesToDispose.push(nailGeo);
    const nailMesh = new THREE.Mesh(nailGeo, mats.fingernail);
    nailMesh.position.set(lengths[2] * 0.56, radii[2] * 0.58, 0);
    nailMesh.rotation.z = -0.14;
    dip.add(nailMesh);
  }

  const tipObject = new THREE.Object3D();
  tipObject.position.set(lengths[2] * 0.97, -radii[3] * 0.15, 0);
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

export function createHumanHand(mats: HandMaterialLibrary): HumanHandRig {
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const root = new THREE.Group();
  root.name = 'HumanHandRoot';

  const wrist = new THREE.Group();
  root.add(wrist);

  // Sculpted Forearm + Wrist loft extending left (-X)
  const forearmSections: LoftSection[] = [
    { center: new THREE.Vector3(-4.2, -0.08, 0.05), rx: 0.44, ry: 0.36, arch: 0.03 },
    { center: new THREE.Vector3(-3.0, -0.05, 0.04), rx: 0.41, ry: 0.33, arch: 0.03 },
    { center: new THREE.Vector3(-1.8, -0.03, 0.02), rx: 0.38, ry: 0.3, arch: 0.02 },
    { center: new THREE.Vector3(-0.7, -0.02, 0.01), rx: 0.36, ry: 0.27, arch: 0.02 },
    { center: new THREE.Vector3(-0.08, 0.0, 0.0), rx: 0.37, ry: 0.24, arch: 0.02 },
  ];
  const forearmGeo = createOrganicLoft(forearmSections, 26, true);
  geometriesToDispose.push(forearmGeo);
  const forearmMesh = new THREE.Mesh(forearmGeo, mats.skin);
  forearmMesh.castShadow = true;
  forearmMesh.receiveShadow = true;
  wrist.add(forearmMesh);

  // Ulnar styloid subtle wrist bone bump
  const ulnarGeo = new THREE.SphereGeometry(0.11, 14, 12);
  ulnarGeo.scale(1.4, 0.75, 0.9);
  geometriesToDispose.push(ulnarGeo);
  const ulnarMesh = new THREE.Mesh(ulnarGeo, mats.skinKnuckle);
  ulnarMesh.position.set(-0.18, 0.14, -0.26);
  wrist.add(ulnarMesh);

  // Palm Group
  const palm = new THREE.Group();
  wrist.add(palm);

  const palmSections: LoftSection[] = [
    { center: new THREE.Vector3(-0.08, 0.0, 0.0), rx: 0.37, ry: 0.24, arch: 0.02 },
    { center: new THREE.Vector3(0.28, 0.02, 0.02), rx: 0.47, ry: 0.22, arch: 0.04, twist: 0.04 },
    { center: new THREE.Vector3(0.66, 0.02, 0.01), rx: 0.52, ry: 0.2, arch: 0.045, twist: 0.06 },
    { center: new THREE.Vector3(0.96, 0.0, -0.02), rx: 0.49, ry: 0.17, arch: 0.035, twist: 0.08 },
    { center: new THREE.Vector3(1.12, -0.02, -0.04), rx: 0.43, ry: 0.13, arch: 0.02, twist: 0.08 },
  ];
  const palmGeo = createOrganicLoft(palmSections, 28, true);
  geometriesToDispose.push(palmGeo);
  const palmMesh = new THREE.Mesh(palmGeo, mats.skin);
  palmMesh.castShadow = true;
  palmMesh.receiveShadow = true;
  palm.add(palmMesh);

  // Thenar eminence (sculpted thumb muscle pad on palmar-radial side)
  const thenarSections: LoftSection[] = [
    { center: new THREE.Vector3(0.02, -0.08, 0.22), rx: 0.16, ry: 0.15 },
    { center: new THREE.Vector3(0.26, -0.15, 0.36), rx: 0.2, ry: 0.18 },
    { center: new THREE.Vector3(0.46, -0.21, 0.43), rx: 0.15, ry: 0.14 },
  ];
  const thenarGeo = createOrganicLoft(thenarSections, 18, true);
  geometriesToDispose.push(thenarGeo);
  const thenarMesh = new THREE.Mesh(thenarGeo, mats.skin);
  thenarMesh.castShadow = true;
  thenarMesh.receiveShadow = true;
  palm.add(thenarMesh);

  // Subtle extensor tendons along dorsal hand
  for (let i = 0; i < 4; i++) {
    const zPos = 0.26 - i * 0.19;
    const tendonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, 0.17, zPos * 0.55),
      new THREE.Vector3(0.55, 0.19, zPos * 0.85),
      new THREE.Vector3(0.98, 0.14, zPos),
    ]);
    const tendonGeo = new THREE.TubeGeometry(tendonCurve, 12, 0.022, 8, false);
    geometriesToDispose.push(tendonGeo);
    const tendonMesh = new THREE.Mesh(tendonGeo, mats.skinKnuckle);
    palm.add(tendonMesh);
  }

  // 1. Index Finger (extended gracefully toward robotic index finger)
  const indexBuilt = buildHumanFinger(
    [0.52, 0.34, 0.27],
    [0.102, 0.086, 0.072, 0.056],
    mats,
    geometriesToDispose
  );
  indexBuilt.rig.mcp.position.set(1.06, 0.02, 0.31);
  indexBuilt.rig.restSpread = -0.04;
  indexBuilt.rig.baseCurl = [-0.08, -0.14, -0.09];
  palm.add(indexBuilt.rig.mcp);

  // 2. Middle Finger (slightly curled below index)
  const middleBuilt = buildHumanFinger(
    [0.57, 0.38, 0.29],
    [0.106, 0.089, 0.074, 0.058],
    mats,
    geometriesToDispose
  );
  middleBuilt.rig.mcp.position.set(1.11, 0.01, 0.09);
  middleBuilt.rig.restSpread = -0.01;
  middleBuilt.rig.baseCurl = [-0.34, -0.46, -0.26];
  palm.add(middleBuilt.rig.mcp);

  // 3. Ring Finger (cascading natural curl)
  const ringBuilt = buildHumanFinger(
    [0.52, 0.34, 0.27],
    [0.098, 0.082, 0.068, 0.053],
    mats,
    geometriesToDispose
  );
  ringBuilt.rig.mcp.position.set(1.06, -0.02, -0.13);
  ringBuilt.rig.restSpread = 0.04;
  ringBuilt.rig.baseCurl = [-0.54, -0.68, -0.36];
  palm.add(ringBuilt.rig.mcp);

  // 4. Pinky Finger (deepest graceful curl)
  const pinkyBuilt = buildHumanFinger(
    [0.42, 0.27, 0.23],
    [0.086, 0.072, 0.06, 0.046],
    mats,
    geometriesToDispose
  );
  pinkyBuilt.rig.mcp.position.set(0.98, -0.06, -0.34);
  pinkyBuilt.rig.restSpread = 0.1;
  pinkyBuilt.rig.baseCurl = [-0.72, -0.82, -0.44];
  palm.add(pinkyBuilt.rig.mcp);

  // 5. Thumb (positioned from thenar pad, angled forward/downward)
  const thumbBuilt = buildHumanFinger(
    [0.36, 0.29, 0.25],
    [0.125, 0.105, 0.088, 0.068],
    mats,
    geometriesToDispose
  );
  thumbBuilt.rig.mcp.position.set(0.42, -0.21, 0.41);
  thumbBuilt.rig.mcp.rotation.set(0.58, -0.46, -0.24);
  thumbBuilt.rig.baseCurl = [-0.14, -0.26, -0.18];
  palm.add(thumbBuilt.rig.mcp);

  // Orient human hand into the iconic three-quarter profile seen in the reference
  wrist.rotation.set(0.24, -0.06, 0.04);

  const fingers = {
    thumb: thumbBuilt.rig,
    index: indexBuilt.rig,
    middle: middleBuilt.rig,
    ring: ringBuilt.rig,
    pinky: pinkyBuilt.rig,
  };

  function applyFingerRig(f: FingerRig, breatheOffset: number, reachLift: number) {
    f.mcp.rotation.z = f.baseCurl[0] + breatheOffset + reachLift;
    f.mcp.rotation.y = f.restSpread;
    f.pip.rotation.z = f.baseCurl[1] + breatheOffset * 1.25;
    f.dip.rotation.z = f.baseCurl[2] + breatheOffset * 0.9;
  }

  function updatePose(elapsed: number, reachProgress: number, contactIntensity: number) {
    // Smooth horizontal translation toward center spark point
    const baseX = THREE.MathUtils.lerp(-3.35, -2.14, reachProgress);
    const gentleFloatY = Math.sin(elapsed * 1.15) * 0.028;
    const subtleRecoil = contactIntensity * 0.014 * Math.sin(elapsed * 12.0) * 0.15;

    root.position.set(baseX - subtleRecoil, -0.16 + gentleFloatY, 0.08);

    // Subtle organic wrist poise as hand reaches
    palm.rotation.z = THREE.MathUtils.lerp(-0.06, 0.025, reachProgress) + Math.sin(elapsed * 0.9) * 0.015;
    palm.rotation.x = Math.cos(elapsed * 0.7) * 0.018;

    const breathe = Math.sin(elapsed * 1.45) * 0.032;

    // Index finger extends slightly straighter as it reaches to touch
    const indexReach = THREE.MathUtils.lerp(-0.1, 0.06, reachProgress);
    applyFingerRig(fingers.index, breathe * 0.45, indexReach);

    // Other fingers gracefully relax and slightly open on approach
    const relaxOpen = THREE.MathUtils.lerp(-0.08, 0.06, reachProgress);
    applyFingerRig(fingers.middle, breathe * 0.75, relaxOpen * 0.8);
    applyFingerRig(fingers.ring, breathe * 0.95, relaxOpen * 0.65);
    applyFingerRig(fingers.pinky, breathe * 1.15, relaxOpen * 0.5);

    // Thumb gently breathes around its anatomical base
    fingers.thumb.pip.rotation.z = fingers.thumb.baseCurl[1] + breathe * 0.6;
    fingers.thumb.dip.rotation.z = fingers.thumb.baseCurl[2] + breathe * 0.5;
  }

  return {
    root,
    wrist,
    palm,
    fingers,
    indexTipAnchor: indexBuilt.tipObject,
    updatePose,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
    },
  };
}
