import * as THREE from 'three';

export interface ProceduralTextureSet {
  skinColorMap: THREE.CanvasTexture;
  skinBumpMap: THREE.CanvasTexture;
  titaniumRoughnessMap: THREE.CanvasTexture;
  ceramicMicroBumpMap: THREE.CanvasTexture;
  sparkSpriteMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededNoise(x: number, y: number): number {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  // 1. Human skin warm tone + subtle subsurface variation & pores
  const skinCanvas = document.createElement('canvas');
  skinCanvas.width = 512;
  skinCanvas.height = 512;
  const sCtx = skinCanvas.getContext('2d')!;
  const grad = sCtx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#d8b099');
  grad.addColorStop(0.5, '#cfa089');
  grad.addColorStop(1, '#c48f77');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 512, 512);

  // Subtle organic mottling & micro-freckle variation
  for (let i = 0; i < 1600; i++) {
    const px = seededNoise(i, 1.3) * 512;
    const py = seededNoise(i, 7.9) * 512;
    const r = 1 + seededNoise(i, 3.7) * 6;
    const warm = seededNoise(i, 5.1) > 0.5;
    sCtx.fillStyle = warm ? 'rgba(186, 118, 96, 0.045)' : 'rgba(242, 212, 194, 0.045)';
    sCtx.beginPath();
    sCtx.arc(px, py, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  const skinColorMap = new THREE.CanvasTexture(skinCanvas);
  skinColorMap.colorSpace = THREE.SRGBColorSpace;
  skinColorMap.wrapS = THREE.RepeatWrapping;
  skinColorMap.wrapT = THREE.RepeatWrapping;
  skinColorMap.anisotropy = aniso;

  // 2. Skin fine pore & knuckle crease bump map (Linear / NoColorSpace)
  const skinBumpCanvas = document.createElement('canvas');
  skinBumpCanvas.width = 512;
  skinBumpCanvas.height = 512;
  const sbCtx = skinBumpCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 3200; i++) {
    const px = seededNoise(i, 2.1) * 512;
    const py = seededNoise(i, 9.4) * 512;
    const r = 0.6 + seededNoise(i, 4.3) * 1.4;
    sbCtx.fillStyle = seededNoise(i, 8.8) > 0.5 ? 'rgba(215,215,215,0.22)' : 'rgba(55,55,55,0.24)';
    sbCtx.beginPath();
    sbCtx.arc(px, py, r, 0, Math.PI * 2);
    sbCtx.fill();
  }
  // Fine horizontal skin crease lines
  sbCtx.strokeStyle = 'rgba(70,70,70,0.16)';
  sbCtx.lineWidth = 1;
  for (let y = 16; y < 512; y += 22) {
    sbCtx.beginPath();
    sbCtx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      sbCtx.lineTo(x, y + (seededNoise(x, y) - 0.5) * 3.5);
    }
    sbCtx.stroke();
  }

  const skinBumpMap = new THREE.CanvasTexture(skinBumpCanvas);
  skinBumpMap.colorSpace = THREE.NoColorSpace;
  skinBumpMap.wrapS = THREE.RepeatWrapping;
  skinBumpMap.wrapT = THREE.RepeatWrapping;
  skinBumpMap.repeat.set(2, 2);
  skinBumpMap.anisotropy = aniso;

  // 3. Brushed titanium directional roughness map
  const tiCanvas = document.createElement('canvas');
  tiCanvas.width = 256;
  tiCanvas.height = 256;
  const tCtx = tiCanvas.getContext('2d')!;
  tCtx.fillStyle = '#5a5a5a';
  tCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = Math.floor(68 + seededNoise(y, 11.7) * 60);
    tCtx.fillStyle = `rgb(${v},${v},${v})`;
    tCtx.fillRect(0, y, 256, 1);
  }
  const titaniumRoughnessMap = new THREE.CanvasTexture(tiCanvas);
  titaniumRoughnessMap.colorSpace = THREE.NoColorSpace;
  titaniumRoughnessMap.wrapS = THREE.RepeatWrapping;
  titaniumRoughnessMap.wrapT = THREE.RepeatWrapping;
  titaniumRoughnessMap.anisotropy = aniso;

  // 4. Micro-bead blasted ceramic bump map
  const cerCanvas = document.createElement('canvas');
  cerCanvas.width = 256;
  cerCanvas.height = 256;
  const cCtx = cerCanvas.getContext('2d')!;
  cCtx.fillStyle = '#808080';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const px = seededNoise(i, 13.1) * 256;
    const py = seededNoise(i, 19.3) * 256;
    const shade = seededNoise(i, 23.7) > 0.5 ? 148 : 108;
    cCtx.fillStyle = `rgba(${shade},${shade},${shade},0.25)`;
    cCtx.fillRect(px, py, 1.5, 1.5);
  }
  const ceramicMicroBumpMap = new THREE.CanvasTexture(cerCanvas);
  ceramicMicroBumpMap.colorSpace = THREE.NoColorSpace;
  ceramicMicroBumpMap.wrapS = THREE.RepeatWrapping;
  ceramicMicroBumpMap.wrapT = THREE.RepeatWrapping;
  ceramicMicroBumpMap.repeat.set(3, 3);
  ceramicMicroBumpMap.anisotropy = aniso;

  // 5. Soft radial glow sprite for synapse particles
  const spCanvas = document.createElement('canvas');
  spCanvas.width = 128;
  spCanvas.height = 128;
  const spCtx = spCanvas.getContext('2d')!;
  const rad = spCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  rad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  rad.addColorStop(0.25, 'rgba(210, 232, 255, 0.85)');
  rad.addColorStop(0.6, 'rgba(130, 180, 255, 0.25)');
  rad.addColorStop(1, 'rgba(130, 180, 255, 0.0)');
  spCtx.fillStyle = rad;
  spCtx.fillRect(0, 0, 128, 128);
  const sparkSpriteMap = new THREE.CanvasTexture(spCanvas);
  sparkSpriteMap.colorSpace = THREE.SRGBColorSpace;

  return {
    skinColorMap,
    skinBumpMap,
    titaniumRoughnessMap,
    ceramicMicroBumpMap,
    sparkSpriteMap,
    dispose: () => {
      skinColorMap.dispose();
      skinBumpMap.dispose();
      titaniumRoughnessMap.dispose();
      ceramicMicroBumpMap.dispose();
      sparkSpriteMap.dispose();
    },
  };
}
