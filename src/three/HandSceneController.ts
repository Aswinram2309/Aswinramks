import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createAuraOrb } from './auraOrb';
import { createHumanHand } from './humanHand';
import { createHandMaterials } from './materials';
import { createRoboticHand } from './roboticHand';
import { createProceduralTextures } from './textures';

export type CameraPreset = 'hero' | 'synapse' | 'bionic' | 'orbit';

export interface SceneMetrics {
  proximity: number;
  tipDistanceMm: number;
  synapseCount: number;
  isTouching: boolean;
}

export interface SceneControllerOptions {
  container: HTMLElement;
  onMetricsUpdate?: (metrics: SceneMetrics) => void;
  onContextLost?: (lost: boolean) => void;
  reducedMotion?: boolean;
  transparent?: boolean;
  theme?: 'dark' | 'light';
  robotOnLeft?: boolean;
}

// Module-scope reusable math helpers (zero GC inside animation loop)
const _humanTipWorld = new THREE.Vector3();
const _robotTipWorld = new THREE.Vector3();
const _contactMid = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, -0.05, 0);

const CAMERA_PRESETS: Record<Exclude<CameraPreset, 'orbit'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [0, 0.14, 7.6], target: [0, -0.06, 0] },
  synapse: { pos: [0.05, 0.28, 3.35], target: [0, -0.02, 0.24] },
  bionic: { pos: [2.65, 0.72, 3.9], target: [1.35, -0.1, 0.08] },
};

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HandSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private reducedMotion: boolean;
  private transparent: boolean;
  private theme: 'dark' | 'light';
  private robotOnLeft: boolean;
  private handsGroup!: THREE.Group;

  private textures: ReturnType<typeof createProceduralTextures>;
  private materials: ReturnType<typeof createHandMaterials>;
  private humanHand: ReturnType<typeof createHumanHand>;
  private roboticHand: ReturnType<typeof createRoboticHand>;
  private auraOrb: ReturnType<typeof createAuraOrb>;
  private envRT: THREE.WebGLRenderTarget;
  private synapseLight: THREE.PointLight;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Interactive & animation states
  private autoCycle = true;
  private manualReach = 0.62;
  private currentReach = 0.62;
  private targetExplode = 0;
  private currentExplode = 0;
  private preset: CameraPreset = 'hero';
  private userOrbiting = false;
  private pointerNDC = new THREE.Vector2(0, 0);
  private dampedPointer = new THREE.Vector2(0, 0);
  private pulseWave = 0;
  private touchCooldown = 0;
  private synapseCount = 0;
  private wasTouching = false;
  private lastMetricsEmit = 0;
  private touchBurstTimer = 0;

  private onMetricsUpdate?: (metrics: SceneMetrics) => void;
  private onContextLost?: (lost: boolean) => void;

  private resizeObserver: ResizeObserver;

  constructor(options: SceneControllerOptions) {
    this.container = options.container;
    this.onMetricsUpdate = options.onMetricsUpdate;
    this.onContextLost = options.onContextLost;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.transparent = options.transparent !== false;
    this.theme = options.theme || 'light';
    this.robotOnLeft = options.robotOnLeft === true;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: this.transparent,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.theme === 'dark' ? 1.25 : 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    if (!this.transparent) {
      const bgHex = this.theme === 'dark' ? '#07080a' : '#f4f5f7';
      this.scene.background = new THREE.Color(bgHex);
      this.scene.fog = new THREE.Fog(bgHex, 11, 24);
    }

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    this.camera.position.set(0, 0.14, 7.6);
    this.handleResize();

    // Studio Environment Reflection (mandatory on all devices)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    // Balanced 3-Point Studio Lighting + Warm/Cool Contrast
    const hemiLight = new THREE.HemisphereLight('#eef4ff', '#d6cfc7', 0.95);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5eb', 1.65);
    keyLight.position.set(3.5, 6.0, 5.5);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    const d = 5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#dbeafe', 0.9);
    rimLight.position.set(-4.0, 3.2, -4.5);
    this.scene.add(rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#ffffff', 2.4, 5.0, 2.5);
      softbox.position.set(0, 3.8, 3.2);
      softbox.lookAt(0, 0, 0);
      this.scene.add(softbox);
    }

    // Subtle local light at the fingertip synapse point
    this.synapseLight = new THREE.PointLight('#60a5fa', 0, 2.8, 2);
    this.scene.add(this.synapseLight);

    // Procedural Textures, PBR Materials & Articulated 3D Rigs
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.materials = createHandMaterials(this.textures);

    this.humanHand = createHumanHand(this.materials);
    this.roboticHand = createRoboticHand(this.materials);
    this.auraOrb = createAuraOrb(this.textures.sparkSpriteMap);

    this.scene.add(this.auraOrb.group);
    this.handsGroup = new THREE.Group();
    this.handsGroup.add(this.humanHand.root);
    this.handsGroup.add(this.roboticHand.root);
    if (this.robotOnLeft) {
      this.handsGroup.rotation.y = Math.PI;
    }
    this.scene.add(this.handsGroup);

    // OrbitControls (active during 'orbit' preset, smoothly disabled otherwise)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 12.0;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.72;
    this.controls.enabled = false;
    this.controls.target.set(0, -0.06, 0);

    this.controls.addEventListener('start', this.handleControlStart);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Pre-warm shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private handleControlStart = () => {
    if (this.preset === 'orbit') {
      this.userOrbiting = true;
    }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.onContextLost?.(false);
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerNDC.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
  };

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    // Widen FOV on narrow/portrait viewports so both hands stay gracefully framed
    const baseFov = width < 768 ? 50 : width < 1024 ? 41 : 36;
    const portraitBoost = aspect < 0.9 ? Math.min(22, (0.9 / Math.max(aspect, 0.42) - 1) * 28) : 0;
    this.camera.fov = Math.min(72, baseFov + portraitBoost);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public setAutoCycle(enabled: boolean) {
    this.autoCycle = enabled;
  }

  public setManualReach(value: number) {
    this.autoCycle = false;
    this.manualReach = THREE.MathUtils.clamp(value, 0, 1);
  }

  public triggerSynapseTouch() {
    this.touchBurstTimer = 2.6;
    this.pulseWave = Math.max(this.pulseWave, 0.02);
  }

  public setExplode(exploded: boolean) {
    this.targetExplode = exploded ? 1 : 0;
  }

  public setCameraPreset(preset: CameraPreset) {
    this.preset = preset;
    this.userOrbiting = false;
    this.controls.enabled = preset === 'orbit';
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.reducedMotion ? 0 : this.clock.getElapsedTime();

    // 1. Compute target reach progress (0 = poised wide, 1 = fingertips touching)
    let targetReach = this.manualReach;
    if (this.touchBurstTimer > 0) {
      this.touchBurstTimer = Math.max(0, this.touchBurstTimer - delta);
      targetReach = 1.0;
    } else if (this.autoCycle && !this.reducedMotion) {
      // Smooth poetic cycle: pauses gently at poised framing (~0.56), reaches into touch (1.0)
      const wave = Math.sin(elapsed * 0.65 - 0.5);
      const shaped = THREE.MathUtils.smoothstep(wave, -0.35, 0.92);
      targetReach = THREE.MathUtils.lerp(0.56, 1.0, shaped);
    }

    this.currentReach = THREE.MathUtils.damp(this.currentReach, targetReach, 4.2, delta);
    this.currentExplode = THREE.MathUtils.damp(this.currentExplode, this.targetExplode, 5.5, delta);
    this.dampedPointer.x = THREE.MathUtils.damp(this.dampedPointer.x, this.pointerNDC.x, 4.0, delta);
    this.dampedPointer.y = THREE.MathUtils.damp(this.dampedPointer.y, this.pointerNDC.y, 4.0, delta);

    // 2. Contact / pulse wave tracking
    const isTouching = this.currentReach >= 0.965;
    if (isTouching && !this.wasTouching && this.touchCooldown <= 0) {
      this.pulseWave = 0.01;
      this.touchCooldown = 1.2;
      this.synapseCount += 1;
    }
    this.wasTouching = isTouching;
    this.touchCooldown = Math.max(0, this.touchCooldown - delta);

    if (this.pulseWave > 0) {
      this.pulseWave += delta * 0.85;
      if (this.pulseWave >= 1.0) {
        this.pulseWave = 0;
      }
    }

    const contactIntensity = Math.pow(Math.max(0, (this.currentReach - 0.82) / 0.18), 1.6);

    // 3. Update articulated human & robotic hands
    this.humanHand.updatePose(elapsed, this.currentReach, contactIntensity);
    this.roboticHand.updatePose(elapsed, this.currentReach, contactIntensity, this.currentExplode);

    // Update world matrices to read exact fingertip positions
    this.humanHand.root.updateMatrixWorld(true);
    this.roboticHand.root.updateMatrixWorld(true);
    this.humanHand.indexTipAnchor.getWorldPosition(_humanTipWorld);
    this.roboticHand.indexTipAnchor.getWorldPosition(_robotTipWorld);

    _contactMid.addVectors(_humanTipWorld, _robotTipWorld).multiplyScalar(0.5);
    const tipDist = _humanTipWorld.distanceTo(_robotTipWorld);

    // 4. Update aura orb & synapse light
    this.auraOrb.update(elapsed, _contactMid, this.currentReach, this.pulseWave, this.dampedPointer);
    this.synapseLight.position.copy(_contactMid);
    this.synapseLight.intensity = contactIntensity * 2.6 + (this.pulseWave > 0 ? (1 - this.pulseWave) * 2.8 : 0);

    // 5. Camera choreography (smooth damping between presets or pointer parallax)
    if (this.preset !== 'orbit' || !this.userOrbiting) {
      const cfg = this.preset === 'orbit' ? CAMERA_PRESETS.hero : CAMERA_PRESETS[this.preset];
      const parallaxScale = this.preset === 'hero' && !this.reducedMotion ? 0.24 : 0.08;
      const mobileZOffset = this.preset === 'hero' && this.camera.aspect < 0.85 ? 1.8 : 0;
      _targetCamPos.set(
        cfg.pos[0] + this.dampedPointer.x * parallaxScale,
        cfg.pos[1] + this.dampedPointer.y * parallaxScale * 0.65,
        cfg.pos[2] + mobileZOffset
      );
      _targetLookAt.set(cfg.target[0], cfg.target[1], cfg.target[2]);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetCamPos.x, 4.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetCamPos.y, 4.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetCamPos.z, 4.5, delta);

      _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _targetLookAt.x, 5.0, delta);
      _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _targetLookAt.y, 5.0, delta);
      _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _targetLookAt.z, 5.0, delta);
      this.camera.lookAt(_currentLookAt);
      this.controls.target.copy(_currentLookAt);
    } else {
      this.controls.update();
    }

    // 6. Emit UI metrics at ~15Hz to avoid unnecessary React re-renders
    if (this.onMetricsUpdate && elapsed - this.lastMetricsEmit > 0.065) {
      this.lastMetricsEmit = elapsed;
      this.onMetricsUpdate({
        proximity: this.currentReach,
        tipDistanceMm: Math.max(0, Math.round(tipDist * 145) / 10),
        synapseCount: this.synapseCount,
        isTouching,
      });
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public setFlipSides(robotOnLeft: boolean) {
    this.robotOnLeft = robotOnLeft;
    if (this.handsGroup) {
      this.handsGroup.rotation.y = robotOnLeft ? Math.PI : 0;
    }
  }

  public getFlipSides(): boolean {
    return this.robotOnLeft;
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.removeEventListener('start', this.handleControlStart);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.controls.dispose();
    this.humanHand.dispose();
    this.roboticHand.dispose();
    this.auraOrb.dispose();
    this.materials.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
