import * as THREE from 'three';

export interface AuraOrbEffect {
  group: THREE.Group;
  update: (
    elapsed: number,
    contactCenter: THREE.Vector3,
    proximity: number,
    pulseWave: number,
    pointerNDC: THREE.Vector2
  ) => void;
  dispose: () => void;
}

export function createAuraOrb(sparkTexture: THREE.Texture): AuraOrbEffect {
  const group = new THREE.Group();

  // 1. Central soft iridescent glass-aura halo backdrop (matching reference image)
  const orbGeo = new THREE.PlaneGeometry(7.2, 7.2, 1, 1);
  const orbMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uProximity: { value: 0.7 },
      uPulse: { value: 0.0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uProximity;
      uniform float uPulse;
      uniform vec2 uPointer;

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        // Subtle organic breathing & pointer parallax warp
        centered += uPointer * 0.04;
        float dist = length(centered);

        // Soft diffused sphere boundary
        float outerMask = 1.0 - smoothstep(0.45, 0.92, dist);
        // Ring highlight near radius ~0.62
        float ringBand = exp(-pow((dist - 0.61) * 4.5, 2.0));

        float angle = atan(centered.y, centered.x) + uTime * 0.14;

        // Warm coral-peach top crest (matching reference image)
        float topWarm = smoothstep(0.15, 0.95, sin(angle + 0.15)) * ringBand;
        // Cool periwinkle-ice blue right/center wash
        float rightBlue = smoothstep(-0.3, 0.85, cos(angle - 0.25)) * (ringBand * 0.9 + outerMask * 0.32);
        // Mint-seafoam lower arc
        float bottomMint = smoothstep(0.1, 0.95, -sin(angle - 0.15)) * ringBand;

        vec3 coralCol = vec3(0.95, 0.67, 0.56);
        vec3 skyBlueCol = vec3(0.68, 0.79, 0.96);
        vec3 mintCol = vec3(0.66, 0.87, 0.82);
        vec3 pearlCore = vec3(0.96, 0.97, 0.99);

        vec3 color = pearlCore;
        color = mix(color, skyBlueCol, clamp(rightBlue * 0.55, 0.0, 0.65));
        color = mix(color, coralCol, clamp(topWarm * 0.62, 0.0, 0.65));
        color = mix(color, mintCol, clamp(bottomMint * 0.48, 0.0, 0.55));

        // Synapse touch shockwave ripple expanding from center
        if (uPulse > 0.001) {
          float rippleRadius = uPulse * 0.95;
          float ripple = exp(-pow((dist - rippleRadius) * 14.0, 2.0)) * (1.0 - uPulse);
          vec3 rippleCol = mix(vec3(0.42, 0.72, 1.0), vec3(0.98, 0.76, 0.66), 0.5 + 0.5 * sin(angle * 2.0));
          color = mix(color, rippleCol, ripple * 0.85);
          outerMask = max(outerMask, ripple * 0.55);
        }

        float alpha = (outerMask * 0.34 + ringBand * 0.42) * (0.85 + 0.15 * uProximity);
        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.82));
      }
    `,
  });
  const orbMesh = new THREE.Mesh(orbGeo, orbMat);
  orbMesh.position.set(0, 0.02, -1.55);
  group.add(orbMesh);

  // 2. Synapse Contact Core Glow Sprite (sits precisely between the two index fingertips)
  const sparkMat = new THREE.SpriteMaterial({
    map: sparkTexture,
    color: new THREE.Color('#8ec5ff'),
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparkSprite = new THREE.Sprite(sparkMat);
  sparkSprite.scale.set(0.35, 0.35, 1);
  group.add(sparkSprite);

  // 3. Expanding 3D Synapse Ring around the fingertip contact point
  const ringGeo = new THREE.RingGeometry(0.06, 0.085, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#60a5fa'),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const contactRing = new THREE.Mesh(ringGeo, ringMat);
  group.add(contactRing);

  // 4. Micro neural-mote particles gently orbiting the gap between fingertips
  const moteCount = 36;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    moteSeeds[i * 3] = Math.random() * Math.PI * 2;
    moteSeeds[i * 3 + 1] = 0.15 + Math.random() * 0.55;
    moteSeeds[i * 3 + 2] = 0.4 + Math.random() * 1.1;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    map: sparkTexture,
    size: 0.055,
    transparent: true,
    opacity: 0.45,
    color: new THREE.Color('#5a9cf8'),
    depthWrite: false,
    sizeAttenuation: true,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  function update(
    elapsed: number,
    contactCenter: THREE.Vector3,
    proximity: number,
    pulseWave: number,
    pointerNDC: THREE.Vector2
  ) {
    orbMat.uniforms.uTime.value = elapsed;
    orbMat.uniforms.uProximity.value = proximity;
    orbMat.uniforms.uPulse.value = pulseWave;
    orbMat.uniforms.uPointer.value.copy(pointerNDC);

    // Position synapse sprite & ring at the exact midpoint between index fingertips
    sparkSprite.position.copy(contactCenter);
    const contactBoost = Math.pow(Math.max(0, (proximity - 0.65) / 0.35), 2);
    const waveBoost = pulseWave > 0.01 ? (1 - pulseWave) * 0.85 : 0;
    sparkMat.opacity = Math.min(0.95, contactBoost * 0.8 + waveBoost * 0.5);
    const sScale = 0.25 + contactBoost * 0.42 + waveBoost * 0.5;
    sparkSprite.scale.set(sScale, sScale, 1);

    contactRing.position.copy(contactCenter);
    if (pulseWave > 0.005) {
      contactRing.visible = true;
      const rScale = 0.5 + pulseWave * 7.5;
      contactRing.scale.set(rScale, rScale, 1);
      ringMat.opacity = (1.0 - pulseWave) * 0.55;
    } else {
      contactRing.visible = false;
    }

    // Animate neural motes around contact center
    const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    const spreadCompression = THREE.MathUtils.lerp(1.4, 0.45, proximity);
    for (let i = 0; i < moteCount; i++) {
      const a0 = moteSeeds[i * 3];
      const rad = moteSeeds[i * 3 + 1] * spreadCompression;
      const spd = moteSeeds[i * 3 + 2];
      const angle = a0 + elapsed * spd * 0.7;
      posAttr.setXYZ(
        i,
        contactCenter.x + Math.cos(angle) * rad * 0.9,
        contactCenter.y + Math.sin(angle * 1.3) * rad * 0.65,
        contactCenter.z + Math.sin(angle) * rad * 0.55
      );
    }
    posAttr.needsUpdate = true;
    moteMat.opacity = 0.22 + proximity * 0.48;
  }

  return {
    group,
    update,
    dispose: () => {
      orbGeo.dispose();
      orbMat.dispose();
      sparkMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
    },
  };
}
