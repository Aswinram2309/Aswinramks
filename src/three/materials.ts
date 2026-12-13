import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface HandMaterialLibrary {
  skin: THREE.MeshPhysicalMaterial;
  skinKnuckle: THREE.MeshPhysicalMaterial;
  fingernail: THREE.MeshPhysicalMaterial;
  ceramicShell: THREE.MeshPhysicalMaterial;
  ceramicAccent: THREE.MeshPhysicalMaterial;
  titaniumFrame: THREE.MeshPhysicalMaterial;
  darkGraphite: THREE.MeshStandardMaterial;
  chromePin: THREE.MeshPhysicalMaterial;
  siliconePad: THREE.MeshStandardMaterial;
  sensorGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createHandMaterials(textures: ProceduralTextureSet): HandMaterialLibrary {
  const skin = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e3b8a2'),
    map: textures.skinColorMap,
    bumpMap: textures.skinBumpMap,
    bumpScale: 0.008,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#f5c9b8'),
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
    ior: 1.4,
  });

  const skinKnuckle = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d7a48c'),
    map: textures.skinColorMap,
    bumpMap: textures.skinBumpMap,
    bumpScale: 0.011,
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.6,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#f4bfae'),
  });

  const fingernail = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#efd4c6'),
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    sheen: 0.2,
  });

  // Pearl-white matte engineered ceramic armor plates
  const ceramicShell = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f3f5f8'),
    bumpMap: textures.ceramicMicroBumpMap,
    bumpScale: 0.003,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
  });

  // Subtle cool platinum-silver secondary armor plates
  const ceramicAccent = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dce1e8'),
    bumpMap: textures.ceramicMicroBumpMap,
    bumpScale: 0.003,
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.3,
    clearcoatRoughness: 0.25,
    envMapIntensity: 1.2,
  });

  // Brushed gunmetal titanium inner skeleton & joint housings
  const titaniumFrame = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5a606c'),
    roughnessMap: textures.titaniumRoughnessMap,
    roughness: 0.32,
    metalness: 0.88,
    anisotropy: 0.75,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: 1.35,
  });

  // Deep anodized carbon-graphite mechanical struts & inner palm
  const darkGraphite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#252931'),
    roughness: 0.46,
    metalness: 0.58,
    envMapIntensity: 1.1,
  });

  // High-polish stainless pivot pins & micro-bearings
  const chromePin = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e6ebf2'),
    roughness: 0.14,
    metalness: 0.96,
    clearcoat: 0.3,
    envMapIntensity: 1.5,
  });

  // Tactile dark elastomer grip pads on robotic finger undersides
  const siliconePad = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#30343d'),
    roughness: 0.78,
    metalness: 0.05,
  });

  // Index fingertip optical/neural sensor ring
  const sensorGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7dd3fc'),
    emissive: new THREE.Color('#38bdf8'),
    emissiveIntensity: 0.6,
    roughness: 0.2,
    metalness: 0.2,
  });

  const allMaterials = [
    skin,
    skinKnuckle,
    fingernail,
    ceramicShell,
    ceramicAccent,
    titaniumFrame,
    darkGraphite,
    chromePin,
    siliconePad,
    sensorGlow,
  ];

  return {
    skin,
    skinKnuckle,
    fingernail,
    ceramicShell,
    ceramicAccent,
    titaniumFrame,
    darkGraphite,
    chromePin,
    siliconePad,
    sensorGlow,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
