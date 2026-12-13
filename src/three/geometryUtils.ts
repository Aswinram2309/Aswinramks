import * as THREE from 'three';

export interface LoftSection {
  /** Center point along the limb axis */
  center: THREE.Vector3;
  /** Half-width along local Z (lateral / finger spread) */
  rx: number;
  /** Half-height along local Y (dorsal-palmar thickness) */
  ry: number;
  /** Optional dorsal arch bias */
  arch?: number;
  /** Rotation around X axis in radians */
  twist?: number;
}

/**
 * Generates a smooth, watertight, anatomically contoured lofted BufferGeometry
 * across cross-sectional rings with elliptical shaping and end-caps.
 */
export function createOrganicLoft(
  sections: LoftSection[],
  radialSegments = 24,
  capEnds = true
): THREE.BufferGeometry {
  const ringCount = sections.length;
  const cols = radialSegments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < ringCount; i++) {
    const sec = sections[i];
    const v = i / Math.max(1, ringCount - 1);
    const arch = sec.arch ?? 0;
    const twist = sec.twist ?? 0;
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cosA = Math.cos(theta);
      const sinA = Math.sin(theta);

      // Slight squaring/organic flattening on palmar bottom (sinA < 0)
      const palmFlatten = sinA < 0 ? 0.86 : 1.0;
      const localZ = cosA * sec.rx;
      let localY = sinA * sec.ry * palmFlatten;
      // Dorsal arch along top
      if (sinA > 0) {
        localY += arch * Math.sin(theta);
      }

      const ryRot = localY * cosT - localZ * sinT;
      const rzRot = localY * sinT + localZ * cosT;

      positions.push(sec.center.x, sec.center.y + ryRot, sec.center.z + rzRot);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < ringCount - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capEnds && ringCount >= 2) {
    // Start cap
    const startCenterIdx = positions.length / 3;
    const first = sections[0];
    positions.push(first.center.x, first.center.y, first.center.z);
    uvs.push(0.5, 0);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(startCenterIdx, j + 1, j);
    }

    // End cap
    const endCenterIdx = positions.length / 3;
    const last = sections[ringCount - 1];
    const base = (ringCount - 1) * cols;
    positions.push(last.center.x, last.center.y, last.center.z);
    uvs.push(0.5, 1);
    for (let j = 0; j < radialSegments; j++) {
      indices.push(endCenterIdx, base + j, base + j + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Creates a rounded chamfered armor plate Shape for ExtrudeGeometry
 */
export function createChamferedPlateShape(length: number, width: number, taper = 0.8): THREE.Shape {
  const hw = width * 0.5;
  const hwt = hw * taper;
  const r = Math.min(length, width) * 0.14;
  const shape = new THREE.Shape();
  shape.moveTo(r, -hw);
  shape.lineTo(length - r, -hwt);
  shape.quadraticCurveTo(length, -hwt, length, -hwt + r);
  shape.lineTo(length, hwt - r);
  shape.quadraticCurveTo(length, hwt, length - r, hwt);
  shape.lineTo(r, hw);
  shape.quadraticCurveTo(0, hw, 0, hw - r);
  shape.lineTo(0, -hw + r);
  shape.quadraticCurveTo(0, -hw, r, -hw);
  return shape;
}
