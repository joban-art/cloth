import * as THREE from 'three';

export interface BalloonLetterRig {
  group: THREE.Group;
  swayPivot: THREE.Group;
  phase: number;
  baseX: number;
}

/**
 * Inflates an ExtrudeGeometry outward along vertex normals to create a puffy
 * mylar / foil balloon silhouette with authentic rounded volume.
 */
function inflateGeometry(geo: THREE.BufferGeometry, puffAmount: number): THREE.BufferGeometry {
  geo.computeBoundingBox();
  geo.center();
  geo.computeVertexNormals();

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const bb = geo.boundingBox!;
  const halfZ = Math.max(0.01, (bb.max.z - bb.min.z) * 0.5);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm.getX(i);
    const ny = norm.getY(i);
    const nz = norm.getZ(i);

    // Smooth glossy pillow inflation without sharp triangulation creases
    const zFactor = Math.min(1, Math.abs(z) / halfZ);
    const smoothPuff = Math.sin(zFactor * Math.PI * 0.5) * puffAmount;
    const ripple = Math.sin(x * 5.2 + y * 4.4) * 0.006;

    pos.setXYZ(
      i,
      x + nx * (smoothPuff * 0.18 + ripple),
      y + ny * (smoothPuff * 0.18 + ripple),
      z + Math.sign(z || 1) * (smoothPuff * 0.42) + nz * ripple
    );
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildLetterShape(char: 'P' | 'U' | 'D' | 'L' | 'E'): THREE.Shape {
  const s = new THREE.Shape();

  if (char === 'P') {
    s.moveTo(-0.56, -0.95);
    s.lineTo(-0.08, -0.95);
    s.lineTo(-0.08, -0.22);
    s.lineTo(0.18, -0.22);
    s.absarc(0.18, 0.36, 0.58, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-0.56, 0.94);
    s.closePath();

    const hole = new THREE.Path();
    hole.absellipse(0.14, 0.36, 0.22, 0.23, 0, Math.PI * 2, true, 0);
    s.holes.push(hole);
  } else if (char === 'U') {
    s.moveTo(-0.62, 0.92);
    s.lineTo(-0.16, 0.92);
    s.lineTo(-0.16, -0.26);
    s.absarc(0, -0.26, 0.16, Math.PI, 0, false);
    s.lineTo(0.16, 0.92);
    s.lineTo(0.62, 0.92);
    s.lineTo(0.62, -0.28);
    s.absarc(0, -0.28, 0.62, 0, Math.PI, true);
    s.closePath();
  } else if (char === 'D') {
    s.moveTo(-0.6, -0.94);
    s.lineTo(0.05, -0.94);
    s.absarc(0.05, 0, 0.94, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-0.6, 0.94);
    s.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.14, -0.44);
    hole.lineTo(0.02, -0.44);
    hole.absarc(0.02, 0, 0.44, -Math.PI / 2, Math.PI / 2, false);
    hole.lineTo(-0.14, 0.44);
    hole.closePath();
    s.holes.push(hole);
  } else if (char === 'L') {
    s.moveTo(-0.54, -0.94);
    s.lineTo(0.56, -0.94);
    s.lineTo(0.56, -0.46);
    s.lineTo(-0.04, -0.46);
    s.lineTo(-0.04, 0.94);
    s.lineTo(-0.54, 0.94);
    s.closePath();
  } else {
    // E
    s.moveTo(-0.56, -0.94);
    s.lineTo(0.56, -0.94);
    s.lineTo(0.56, -0.48);
    s.lineTo(-0.06, -0.48);
    s.lineTo(-0.06, -0.2);
    s.lineTo(0.46, -0.2);
    s.lineTo(0.46, 0.22);
    s.lineTo(-0.06, 0.22);
    s.lineTo(-0.06, 0.48);
    s.lineTo(0.56, 0.48);
    s.lineTo(0.56, 0.94);
    s.lineTo(-0.56, 0.94);
    s.closePath();
  }

  return s;
}

/**
 * Builds a realistic chrome figure-8 S-hook that clips onto the horizontal chrome clothing rail
 * and holds each inflatable foil balloon letter by its top grommet tab.
 */
function buildFigureEightHook(chromeMat: THREE.Material): THREE.Group {
  const hookGroup = new THREE.Group();

  // Upper loop wrapping around rail
  const topLoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 12, 24, Math.PI * 1.78),
    chromeMat
  );
  topLoop.position.set(0, 0.0, 0);
  topLoop.rotation.y = Math.PI * 0.5;
  topLoop.rotation.z = -Math.PI * 0.22;
  hookGroup.add(topLoop);

  // Pinch neck connecting top and bottom loops of the figure-8
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10),
    chromeMat
  );
  neck.position.set(0, -0.19, 0);
  hookGroup.add(neck);

  // Lower loop holding the balloon foil tab
  const bottomLoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.022, 12, 24),
    chromeMat
  );
  bottomLoop.position.set(0, -0.36, 0);
  hookGroup.add(bottomLoop);

  return hookGroup;
}

export function createBalloonLetters(
  foilBump: THREE.Texture,
  chromeMat: THREE.Material,
  railY: number
): { root: THREE.Group; rigs: BalloonLetterRig[] } {
  const root = new THREE.Group();
  const rigs: BalloonLetterRig[] = [];

  // P (yellow), U (white), D (navy), D (yellow), L (white), E (navy) — framed to clear top-left headline
  const specs: Array<{
    char: 'P' | 'U' | 'D' | 'L' | 'E';
    color: number;
    roughness: number;
    metalness: number;
    x: number;
    tiltZ: number;
    tiltY: number;
  }> = [
    { char: 'P', color: 0xffd90f, roughness: 0.16, metalness: 0.36, x: -2.45, tiltZ: 0.05, tiltY: 0.08 },
    { char: 'U', color: 0xf9fafc, roughness: 0.15, metalness: 0.32, x: -1.18, tiltZ: -0.04, tiltY: -0.06 },
    { char: 'D', color: 0x07104a, roughness: 0.16, metalness: 0.42, x: 0.12, tiltZ: 0.03, tiltY: 0.05 },
    { char: 'D', color: 0xffd90f, roughness: 0.16, metalness: 0.36, x: 1.42, tiltZ: -0.05, tiltY: -0.07 },
    { char: 'L', color: 0xf4f8fc, roughness: 0.15, metalness: 0.32, x: 2.62, tiltZ: 0.04, tiltY: 0.04 },
    { char: 'E', color: 0x07104a, roughness: 0.16, metalness: 0.42, x: 3.78, tiltZ: -0.03, tiltY: -0.08 },
  ];

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.12,
    bevelSegments: 10,
    curveSegments: 18,
  };

  specs.forEach((spec, idx) => {
    const container = new THREE.Group();
    container.position.set(spec.x, railY, 0);

    // Chrome figure-8 hook anchored to the rail
    const hook = buildFigureEightHook(chromeMat);
    container.add(hook);

    const swayPivot = new THREE.Group();
    swayPivot.position.set(0, -0.36, 0);
    container.add(swayPivot);

    // Foil balloon hanging tab with eyelet hole
    const mat = new THREE.MeshPhysicalMaterial({
      color: spec.color,
      roughness: spec.roughness,
      metalness: spec.metalness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      bumpMap: foilBump,
      bumpScale: 0.01,
      envMapIntensity: 1.25,
    });

    const tabGeo = new THREE.BoxGeometry(0.22, 0.2, 0.035);
    const tabMesh = new THREE.Mesh(tabGeo, mat);
    tabMesh.position.set(0, -0.09, 0);
    swayPivot.add(tabMesh);

    // Sculpted inflated letter mesh
    const shape = buildLetterShape(spec.char);
    const letterGeo = inflateGeometry(new THREE.ExtrudeGeometry(shape, extrudeSettings), 0.12);
    const letterMesh = new THREE.Mesh(letterGeo, mat);
    letterMesh.position.set(0, -1.24, 0);
    letterMesh.scale.setScalar(0.76);
    letterMesh.rotation.set(0, spec.tiltY, spec.tiltZ);
    letterMesh.castShadow = true;
    letterMesh.receiveShadow = true;
    swayPivot.add(letterMesh);

    root.add(container);
    rigs.push({
      group: container,
      swayPivot,
      phase: idx * 0.95,
      baseX: spec.x,
    });
  });

  return { root, rigs };
}
