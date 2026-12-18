import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PRODUCTS, type Product } from '../data/products';
import {
  clamp,
  computeRailScrollState,
  GARMENT_SPACING,
  lerp,
  stepPendulum,
} from '../utils/scrollMath';
import {
  createFabricTextureLibrary,
  type StudioSurfaceTextures,
} from './fabricTextures';
import { createBalloonLetters, type BalloonLetterRig } from './balloons';
import { createGarmentRigs, type GarmentRig } from './garments';

export interface HoverPayload {
  product: Product;
  screenX: number;
  screenY: number;
}

export interface PuddleSceneCallbacks {
  onHoverChange: (hover: HoverPayload | null) => void;
  onSelectProduct: (product: Product) => void;
  onCenteredIndexChange: (index: number) => void;
}

export interface PuddleSceneState {
  /** 0..1 scroll progress inside the Hero/Rail stage */
  heroProgress: number;
  /** Currently inspected product id (null when on the rail) */
  selectedProductId: string | null;
  /** Target rotation Y for inspected garment (Front=0, Back=Math.PI, plus drag) */
  detailYaw: number;
  /** Whether the 3D scene is visible on screen (hidden behind solid manifesto/lookbook when past rail) */
  visible: boolean;
}

const WALL_BLUE = new THREE.Color(0x1a8fe3);
const WALL_BABY_BLUE = new THREE.Color(0xcfe9f8);
const RAIL_Y = 1.92;

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(0, 0.35, 0);
const _pointerNdc = new THREE.Vector2();
const _wallColorScratch = new THREE.Color();

export class PuddleScene {
  private container: HTMLElement;
  private callbacks: PuddleSceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: StudioSurfaceTextures;
  private isSoftwareGl: boolean;

  private wallMaterial: THREE.MeshStandardMaterial;
  private wallInstanced: THREE.InstancedMesh;
  private balloonRoot: THREE.Group;
  private balloonRigs: BalloonLetterRig[];
  private garmentRoot: THREE.Group;
  private garmentRigs: GarmentRig[];
  private hitProxies: THREE.Mesh[];
  private raycaster: THREE.Raycaster;

  private state: PuddleSceneState = {
    heroProgress: 0,
    selectedProductId: null,
    detailYaw: 0,
    visible: true,
  };

  private detailFocusMix = 0;
  private manualRailDrag = 0;
  private targetRailDrag = 0;
  private prevRailX = 0;
  private hoveredIndex = -1;
  private lastReportedCentered = -1;

  // Pointer & drag interaction
  private isDragging = false;
  private dragStartX = 0;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastRaycastMs = 0;
  private pointerClientX = 0;
  private pointerClientY = 0;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;

  constructor(container: HTMLElement, callbacks: PuddleSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = PuddleScene.detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = WALL_BLUE.clone();
    this.scene.fog = new THREE.Fog(WALL_BLUE.getHex(), 16, 36);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    this.camera.position.set(0, 0.55, 8.8);
    this.camera.lookAt(_currentLookAt);
    this.renderer.setSize(width, height, false);

    // Mandatory studio environment map for glossy foil balloons, chrome rail, and shiny vinyl slickers
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xd9efff, 0x0b1f5c, 0.55);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff6e8, 1.55);
    keyLight.position.set(4.5, 6.5, 7.5);
    keyLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8bc9ff, 0.75);
    rimLight.position.set(-6, 3.5, -3.5);
    this.scene.add(rimLight);

    // Subtle cool-white studio softbox fill from front-left to reveal fabric weave, folds & stitching
    const studioFill = new THREE.DirectionalLight(0xf6f9ff, 0.52);
    studioFill.position.set(-3.8, 1.8, 6.2);
    this.scene.add(studioFill);

    // Procedural PBR textile & surface texture library
    this.textures = createFabricTextureLibrary(this.renderer.capabilities.getMaxAnisotropy());

    // Vertical slatted wooden wall (InstancedMesh)
    const slatCount = 74;
    const slatW = 0.46;
    const slatGap = 0.045;
    const slatGeo = new THREE.BoxGeometry(slatW, 13, 0.24);
    this.wallMaterial = new THREE.MeshStandardMaterial({
      color: WALL_BLUE.clone(),
      bumpMap: this.textures.slatBump,
      bumpScale: 0.024,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    this.wallInstanced = new THREE.InstancedMesh(slatGeo, this.wallMaterial, slatCount);
    this.wallInstanced.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const totalSpan = slatCount * (slatW + slatGap);
    for (let i = 0; i < slatCount; i++) {
      const sx = -totalSpan * 0.5 + i * (slatW + slatGap);
      // Subtle depth relief between slats for tactile wooden shadows
      const zJitter = (i % 3 === 0 ? 0.015 : i % 2 === 0 ? -0.01 : 0);
      dummy.position.set(sx, 0.2, -2.15 + zJitter);
      dummy.updateMatrix();
      this.wallInstanced.setMatrixAt(i, dummy.matrix);
    }
    this.wallInstanced.instanceMatrix.needsUpdate = true;
    this.wallInstanced.computeBoundingSphere();
    this.scene.add(this.wallInstanced);

    // Dark recessed backing plane behind slat gaps so deep crisp vertical grooves read clearly
    const backing = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 14),
      new THREE.MeshBasicMaterial({ color: 0x0b4c8a })
    );
    backing.position.set(0, 0.2, -2.32);
    this.scene.add(backing);

    // Brushed chrome horizontal clothing rail + wall brackets
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f6,
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 0.7,
      envMapIntensity: 1.5,
    });

    const railRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 36, 20),
      chromeMat
    );
    railRod.rotation.z = Math.PI * 0.5;
    railRod.position.set(0, RAIL_Y, 0);
    railRod.castShadow = true;
    this.scene.add(railRod);

    // Wall mounting brackets along the rail
    [-11, -5.5, 0, 5.5, 11].forEach((bx) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.2, 12), chromeMat);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(bx, RAIL_Y, -1.1);
      this.scene.add(arm);

      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.06, 18), chromeMat);
      flange.rotation.x = Math.PI * 0.5;
      flange.position.set(bx, RAIL_Y, -2.02);
      this.scene.add(flange);
    });

    // Giant 3D inflatable foil balloon letters "PUDDLE"
    const balloons = createBalloonLetters(this.textures.foilBump, chromeMat, RAIL_Y);
    this.balloonRoot = balloons.root;
    this.balloonRigs = balloons.rigs;
    this.scene.add(this.balloonRoot);

    // 8 hanging 3D rainwear garments on beechwood hangers (spawn off-screen right until balloons slide away)
    const garments = createGarmentRigs(
      PRODUCTS,
      this.textures,
      chromeMat,
      RAIL_Y,
      this.isSoftwareGl
    );
    this.garmentRoot = garments.root;
    this.garmentRoot.position.x = 14.5;
    this.prevRailX = 14.5;
    this.garmentRigs = garments.rigs;
    this.hitProxies = garments.hitProxies;
    this.scene.add(this.garmentRoot);

    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.set(1);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.clock.start();
    this.tick();
  }

  private static detectSoftwareGl(): boolean {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  public updateState(partial: Partial<PuddleSceneState>): void {
    const prevSelected = this.state.selectedProductId;
    Object.assign(this.state, partial);
    if (prevSelected !== this.state.selectedProductId && this.state.selectedProductId) {
      // Clear rail hover label when entering Product Detail
      if (this.hoveredIndex !== -1) {
        this.hoveredIndex = -1;
        this.callbacks.onHoverChange(null);
      }
      // Give the newly selected jacket a lively pendulum kick
      const idx = PRODUCTS.findIndex((p) => p.id === this.state.selectedProductId);
      if (idx >= 0) {
        this.garmentRigs[idx].swayZ.velocity += 0.9;
      }
    }
  }

  public nudgeRail(deltaWorldX: number): void {
    const maxTravel = (PRODUCTS.length - 1) * GARMENT_SPACING;
    this.targetRailDrag = clamp(this.targetRailDrag + deltaWorldX, -maxTravel, maxTravel);
  }

  public resetManualDrag(): void {
    this.targetRailDrag = 0;
  }

  public kickGarment(productId: string): void {
    const rig = this.garmentRigs.find((r) => r.product.id === productId);
    if (rig) {
      rig.swayZ.velocity += 1.4;
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.state.visible) return;
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStartX = e.clientX;
    this.lastPointerX = e.clientX;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.state.visible) return;
    this.pointerClientX = e.clientX;
    this.pointerClientY = e.clientY;

    if (this.isDragging) {
      const dx = e.clientX - this.lastPointerX;
      this.lastPointerX = e.clientX;
      if (Math.abs(e.clientX - this.dragStartX) > 6) {
        this.dragMoved = true;
      }

      if (this.state.selectedProductId) {
        // Drag to rotate inspected garment 360°
        this.state.detailYaw += dx * 0.012;
      } else {
        // Carousel drag along the clothing rail
        const maxTravel = (PRODUCTS.length - 1) * GARMENT_SPACING;
        this.targetRailDrag = clamp(this.targetRailDrag + dx * 0.018, -maxTravel, maxTravel);
      }
      return;
    }

    // Throttled hover raycast on rail
    const now = performance.now();
    if (!this.state.selectedProductId && now - this.lastRaycastMs > 40) {
      this.lastRaycastMs = now;
      this.performHoverRaycast(e.clientX, e.clientY);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.isDragging) return;
    const wasClick = !this.dragMoved;
    this.isDragging = false;

    if (wasClick && this.state.visible && !this.state.selectedProductId) {
      const hitIdx = this.raycastGarmentIndex(e.clientX, e.clientY);
      if (hitIdx >= 0) {
        this.callbacks.onSelectProduct(PRODUCTS[hitIdx]);
      }
    }
  };

  private raycastGarmentIndex(clientX: number, clientY: number): number {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return -1;
    }
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitProxies, false);
    if (hits.length > 0) {
      const idx = hits[0].object.userData.productIndex;
      return typeof idx === 'number' ? idx : -1;
    }
    return -1;
  }

  private performHoverRaycast(clientX: number, clientY: number): void {
    const hitIdx = this.raycastGarmentIndex(clientX, clientY);
    if (hitIdx !== this.hoveredIndex) {
      if (hitIdx >= 0) {
        // Gentle pendulum kick when cursor brushes across jacket
        this.garmentRigs[hitIdx].swayZ.velocity += 0.55;
      }
      this.hoveredIndex = hitIdx;
      if (hitIdx >= 0) {
        this.callbacks.onHoverChange({
          product: PRODUCTS[hitIdx],
          screenX: clientX,
          screenY: clientY,
        });
      } else {
        this.callbacks.onHoverChange(null);
      }
    } else if (hitIdx >= 0) {
      this.callbacks.onHoverChange({
        product: PRODUCTS[hitIdx],
        screenX: clientX,
        screenY: clientY,
      });
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    if (this.state.visible) {
      this.updateScene(dt);
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      if (this.state.visible) {
        this.afterDraw(this.tick);
      } else {
        this.frameId = window.setTimeout(this.tick, 120);
      }
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateScene(dt: number): void {
    const dampFast = 1 - Math.exp(-7.5 * dt);
    const dampMed = 1 - Math.exp(-5.0 * dt);

    // Smooth manual drag
    this.manualRailDrag = lerp(this.manualRailDrag, this.targetRailDrag, dampFast);

    // Compute scroll-scrubbed balloon & rail positions
    const rail = computeRailScrollState(this.state.heroProgress, this.manualRailDrag);
    if (rail.centeredIndex !== this.lastReportedCentered) {
      this.lastReportedCentered = rail.centeredIndex;
      this.callbacks.onCenteredIndexChange(rail.centeredIndex);
    }

    // Velocity of rail movement excites realistic garment pendulum sway!
    const railVel = dt > 0.001 ? (rail.railWorldX - this.prevRailX) / dt : 0;
    this.prevRailX = rail.railWorldX;

    this.balloonRoot.position.x = lerp(this.balloonRoot.position.x, rail.balloonWorldX, dampFast);
    this.garmentRoot.position.x = lerp(this.garmentRoot.position.x, rail.railWorldX, dampFast);

    // Animate glossy foil balloons swaying gently on chrome figure-8 hooks
    for (let i = 0; i < this.balloonRigs.length; i++) {
      const b = this.balloonRigs[i];
      b.swayPivot.rotation.z =
        Math.sin(this.elapsed * 1.45 + b.phase) * 0.045 - clamp(railVel * 0.012, -0.18, 0.18);
      b.swayPivot.rotation.y = Math.cos(this.elapsed * 1.1 + b.phase) * 0.06;
    }

    // Detail focus cross-fade (0 = Rail view, 1 = Product Detail dolly)
    const selectedIdx = this.state.selectedProductId
      ? PRODUCTS.findIndex((p) => p.id === this.state.selectedProductId)
      : -1;
    const isDetail = selectedIdx >= 0;
    this.detailFocusMix = lerp(this.detailFocusMix, isDetail ? 1 : 0, dampMed);

    // Cross-fade wooden slat wall color from saturated sky blue (#1a8fe3) to pale baby blue (#cfe9f8)
    _wallColorScratch.copy(WALL_BLUE).lerp(WALL_BABY_BLUE, this.detailFocusMix);
    this.wallMaterial.color.copy(_wallColorScratch);
    (this.scene.background as THREE.Color).copy(_wallColorScratch);
    if (this.scene.fog) {
      this.scene.fog.color.copy(_wallColorScratch);
    }

    // Animate all 8 garments with idle spring/pendulum physics + hover lift + detail turntable
    for (let i = 0; i < this.garmentRigs.length; i++) {
      const rig = this.garmentRigs[i];
      const isHovered = !isDetail && i === this.hoveredIndex;
      const isSelected = i === selectedIdx;

      rig.hoverMix = lerp(rig.hoverMix, isHovered ? 1 : 0, dampFast);

      // Gentle ambient pendulum breath + inertia from horizontal rail movement
      const idleTarget = Math.sin(this.elapsed * 1.25 + i * 0.85) * 0.028;
      const inertiaTarget = clamp(-railVel * 0.018, -0.22, 0.22);
      const hoverSwing = isHovered ? 0.055 * Math.sin(this.elapsed * 3.4) : 0;

      rig.swayZ = stepPendulum(
        rig.swayZ,
        idleTarget + inertiaTarget + hoverSwing,
        24,
        3.6,
        dt
      );
      rig.swingPivot.rotation.z = rig.swayZ.angle;

      // Hover lift toward camera + scale up + slight 3/4 turn
      const targetZ = isSelected ? 0.85 : rig.hoverMix * 0.72;
      const targetScale = isSelected ? 1.08 : 1 + rig.hoverMix * 0.095;
      const targetY = isSelected ? RAIL_Y + 0.06 : RAIL_Y + rig.hoverMix * 0.1;

      // Dim/push non-selected neighbors slightly aside when dollying in so inspected coat has clean stage
      let xSpread = rig.baseX;
      if (isDetail && !isSelected) {
        xSpread += i < selectedIdx ? -1.4 * this.detailFocusMix : 1.4 * this.detailFocusMix;
      }

      rig.carriage.position.x = lerp(rig.carriage.position.x, xSpread, dampMed);
      rig.carriage.position.y = lerp(rig.carriage.position.y, targetY, dampFast);
      rig.carriage.position.z = lerp(rig.carriage.position.z, targetZ, dampFast);
      rig.turntable.scale.setScalar(lerp(rig.turntable.scale.x, targetScale, dampFast));

      // Yaw rotation: slight showcase turn on hover, full user-controlled rotation in detail
      const targetYaw = isSelected
        ? this.state.detailYaw
        : isHovered
          ? 0.28
          : Math.sin(this.elapsed * 0.65 + i) * 0.05;
      rig.currentYaw = lerp(rig.currentYaw, targetYaw, dampFast);
      rig.turntable.rotation.y = rig.currentYaw;
    }

    // Camera choreography: wide rail view vs dolly-in Product Detail framing
    const isNarrow = this.container.clientWidth < 768;
    if (isDetail) {
      const rig = this.garmentRigs[selectedIdx];
      const worldX = this.garmentRoot.position.x + rig.carriage.position.x;
      // Offset camera slightly right on desktop so the jacket sits centered-left beside the right-hand spec panel
      const xBias = isNarrow ? 0 : 1.15;
      _targetCamPos.set(worldX + xBias, isNarrow ? 0.55 : 0.42, isNarrow ? 6.6 : 5.45);
      _targetLookAt.set(worldX + xBias * 0.85, isNarrow ? 0.48 : 0.32, 0.55);
    } else {
      const baseZ = isNarrow ? 10.6 : 8.55;
      _targetCamPos.set(0, 0.42, baseZ);
      _targetLookAt.set(0, 0.25, 0);
    }

    this.camera.position.lerp(_targetCamPos, dampMed);
    _currentLookAt.lerp(_targetLookAt, dampMed);
    this.camera.lookAt(_currentLookAt);

    // Keep hover tooltip anchored if pointer sits still over a jacket
    if (!isDetail && this.hoveredIndex >= 0 && !this.isDragging) {
      const rig = this.garmentRigs[this.hoveredIndex];
      _vec3.set(
        this.garmentRoot.position.x + rig.carriage.position.x,
        rig.carriage.position.y - 0.8,
        rig.carriage.position.z + 0.5
      );
      _vec3.project(this.camera);
      // Use pointer position if inside bounds for crisp tracking
      if (this.pointerClientX > 0 && this.pointerClientY > 0) {
        this.callbacks.onHoverChange({
          product: rig.product,
          screenX: this.pointerClientX,
          screenY: this.pointerClientY,
        });
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);

    this.textures.dispose();
    const disposeMat = (m: THREE.Material) => {
      const std = m as THREE.MeshStandardMaterial;
      if (std.map) std.map.dispose();
      if (std.emissiveMap && std.emissiveMap !== std.map) std.emissiveMap.dispose();
      m.dispose();
    };
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach(disposeMat);
        } else {
          disposeMat(obj.material);
        }
      }
    });
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
