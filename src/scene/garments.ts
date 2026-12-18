import * as THREE from 'three';
import type { GarmentKind, Product } from '../data/products';
import { GARMENT_SPACING } from '../utils/scrollMath';
import type { StudioSurfaceTextures } from './fabricTextures';
import {
  buildPhotographicBackView,
  buildSoftShadowBuffer,
  extractStudioGarmentCutout,
  type MattingOptions,
} from './garmentMatting';

export interface GarmentRig {
  product: Product;
  index: number;
  baseX: number;
  carriage: THREE.Group;
  swingPivot: THREE.Group;
  turntable: THREE.Group;
  hitProxy: THREE.Mesh;
  swayZ: { angle: number; velocity: number };
  swayX: { angle: number; velocity: number };
  hoverMix: number;
  currentYaw: number;
}

interface GarmentPhotoSpec {
  url: string;
  /** Normalized crop region inside source studio photograph */
  crop: { x: number; y: number; w: number; h: number };
  matting: MattingOptions;
  /** Target world-space hanging height on the rail (preserves real relative coat lengths) */
  targetHeight: number;
  /** Subtle convex 3D drape arch depth so hanging studio photography catches soft 3D parallax */
  archDepth: number;
  /** Whether the chrome rail ring should wrap the top hook (false for umbrella J-handle hooked directly on rail) */
  showRailRing: boolean;
  /** Vertical fine-tune offset so hanger hook sits dead-center on the horizontal chrome rod */
  hookOffsetY: number;
  isAccessory?: boolean;
}

const GARMENT_PHOTO_SPECS: Record<GarmentKind, GarmentPhotoSpec> = {
  'yellow-slicker': {
    url: '/src/assets/images/garment_yellow_slicker_1797581365897.jpg',
    crop: { x: 0, y: 0, w: 1, h: 1 },
    matting: { mode: 'white', feather: 18, clearUpperHookHoles: true },
    targetHeight: 2.86,
    archDepth: 0.13,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'navy-long-slicker': {
    url: '/src/assets/images/garment_navy_long_slicker_1797581368650.jpg',
    crop: { x: 0, y: 0, w: 1, h: 1 },
    matting: { mode: 'white-shadow', feather: 18, clearUpperHookHoles: true },
    targetHeight: 3.18,
    archDepth: 0.14,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'cloud-poncho': {
    url: '/src/assets/images/garment_cloud_poncho_1797581370047.jpg',
    crop: { x: 0, y: 0, w: 1, h: 1 },
    matting: { mode: 'grey', feather: 20, clearUpperHookHoles: true },
    targetHeight: 2.84,
    archDepth: 0.15,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'stripe-jacket': {
    url: '/src/assets/images/garment_stripe_jacket_1797581370624.jpg',
    crop: { x: 0, y: 0, w: 1, h: 1 },
    matting: { mode: 'grey', feather: 20, clearUpperHookHoles: true },
    targetHeight: 2.88,
    archDepth: 0.13,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'butter-cape': {
    url: '/src/assets/images/garment_cape_and_vest_1797581371120.jpg',
    crop: { x: 0.0, y: 0.0, w: 0.5, h: 1.0 },
    matting: { mode: 'grey', feather: 20, clearUpperHookHoles: true },
    targetHeight: 2.74,
    archDepth: 0.14,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'quilted-vest': {
    url: '/src/assets/images/garment_cape_and_vest_1797581371120.jpg',
    crop: { x: 0.5, y: 0.0, w: 0.5, h: 1.0 },
    matting: { mode: 'grey', feather: 20, clearUpperHookHoles: true },
    targetHeight: 2.52,
    archDepth: 0.13,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'frosted-trench': {
    url: '/src/assets/images/garment_trench_and_brolly_1797581373138.jpg',
    crop: { x: 0.0, y: 0.0, w: 0.5, h: 1.0 },
    matting: {
      mode: 'grey-frosted',
      feather: 18,
      clearUpperHookHoles: false,
      frostedMaxAlpha: 0.91,
    },
    targetHeight: 3.12,
    archDepth: 0.14,
    showRailRing: true,
    hookOffsetY: 0.05,
  },
  'yellow-brolly': {
    url: '/src/assets/images/garment_trench_and_brolly_1797581373138.jpg',
    crop: { x: 0.5, y: 0.0, w: 0.5, h: 1.0 },
    matting: { mode: 'grey', feather: 18, clearUpperHookHoles: false },
    targetHeight: 3.04,
    archDepth: 0.07,
    showRailRing: false,
    hookOffsetY: 0.09,
    isAccessory: true,
  },
};

const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();

function loadStudioImage(url: string): Promise<HTMLImageElement> {
  const existing = imagePromiseCache.get(url);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });

  imagePromiseCache.set(url, promise);
  return promise;
}

/**
 * Builds a gently sculpted 3D hanging fabric sheet whose top edge stays pinned flat at Z=0
 * on the rail while the chest/torso gently arches forward for realistic depth and parallax.
 */
function createDrapedGarmentPlane(
  width: number,
  height: number,
  archDepth: number
): THREE.BufferGeometry {
  const segX = 20;
  const segY = 28;
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // u in -1..1 across width, v in 0..1 from top (0) to hem (1)
    const u = width > 0 ? x / (width * 0.5) : 0;
    const v = height > 0 ? (height * 0.5 - y) / height : 0;

    // Keep the top hanger/hook zone (v < 0.14) flat on Z=0 so it sits cleanly on the chrome bar
    const bodyWeight = Math.max(0, Math.min(1, (v - 0.11) / 0.22));
    // Smooth natural cloth arch across torso + subtle hem drape wave
    const torsoArch = Math.cos(u * Math.PI * 0.5) * archDepth * bodyWeight;
    const hemWave =
      Math.sin(u * Math.PI * 2.2) * archDepth * 0.14 * Math.pow(Math.max(0, v - 0.3), 1.4);

    pos.setZ(i, torsoArch + hemWave);
  }

  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function rgbaToCanvasTexture(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  anisotropy: number,
  isColor: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const imgData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createStudioGarmentTextures(
  img: HTMLImageElement,
  spec: GarmentPhotoSpec,
  anisotropy: number
): {
  frontTex: THREE.CanvasTexture;
  backTex: THREE.CanvasTexture;
  shadowTex: THREE.CanvasTexture;
  aspect: number;
  hookU: number;
  hookV: number;
} {
  const srcX = Math.round(img.naturalWidth * spec.crop.x);
  const srcY = Math.round(img.naturalHeight * spec.crop.y);
  const srcW = Math.max(1, Math.round(img.naturalWidth * spec.crop.w));
  const srcH = Math.max(1, Math.round(img.naturalHeight * spec.crop.h));

  // Scale working buffer to sharp 768px max dimension for crisp retina quality & instant matting
  const maxDim = 768;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const workW = Math.max(32, Math.round(srcW * scale));
  const workH = Math.max(32, Math.round(srcH * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = workW;
  workCanvas.height = workH;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, workW, workH);

  const raw = ctx.getImageData(0, 0, workW, workH).data;
  const cutout = extractStudioGarmentCutout(raw, workW, workH, spec.matting);

  const backRgba = buildPhotographicBackView(
    cutout.rgba,
    cutout.width,
    cutout.height,
    Boolean(spec.isAccessory)
  );
  const shadowRgba = buildSoftShadowBuffer(cutout.rgba, cutout.width, cutout.height, 9);

  return {
    frontTex: rgbaToCanvasTexture(cutout.rgba, cutout.width, cutout.height, anisotropy, true),
    backTex: rgbaToCanvasTexture(backRgba, cutout.width, cutout.height, anisotropy, true),
    shadowTex: rgbaToCanvasTexture(shadowRgba, cutout.width, cutout.height, anisotropy, false),
    aspect: cutout.aspect,
    hookU: cutout.hookU,
    hookV: cutout.hookV,
  };
}

export function createGarmentRigs(
  products: Product[],
  textures: StudioSurfaceTextures,
  chromeMat: THREE.Material,
  railY: number,
  _isSoftwareGl: boolean
): {
  root: THREE.Group;
  rigs: GarmentRig[];
  hitProxies: THREE.Mesh[];
} {
  const root = new THREE.Group();
  const rigs: GarmentRig[] = [];
  const hitProxies: THREE.Mesh[] = [];

  products.forEach((product, index) => {
    const spec = GARMENT_PHOTO_SPECS[product.kind];
    const baseX = index * GARMENT_SPACING;

    const carriage = new THREE.Group();
    carriage.position.set(baseX, railY, 0);

    const swingPivot = new THREE.Group();
    carriage.add(swingPivot);

    const turntable = new THREE.Group();
    swingPivot.add(turntable);

    // Sleek 3D chrome rail ring seated right around the horizontal clothing bar
    if (spec.showRailRing) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.015, 12, 24), chromeMat);
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(0, 0.0, 0);
      turntable.add(ring);
    }

    // Container populated cleanly once the high-res studio photograph is matted
    const photoGroup = new THREE.Group();
    turntable.add(photoGroup);

    // Raycast hit proxy on layer 1 for hover lift, tooltip & click-to-inspect
    const proxyHeight = spec.targetHeight * 0.94;
    const proxyWidth = spec.isAccessory ? 0.95 : 1.78;
    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(proxyWidth, proxyHeight, 0.65),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, -proxyHeight * 0.52, 0);
    hitProxy.layers.set(1);
    hitProxy.userData = { productIndex: index, productId: product.id };
    turntable.add(hitProxy);
    hitProxies.push(hitProxy);

    // Load studio fashion photograph, strip backdrop with zero halo, and mount with soft shadow
    loadStudioImage(spec.url)
      .then((img) => {
        const processed = createStudioGarmentTextures(img, spec, textures.maxAnisotropy);
        const h = spec.targetHeight;
        const w = h * processed.aspect;

        // Align the detected hook apex (hookU, hookV) right onto (0, spec.hookOffsetY, 0) on the chrome rail
        const centerX = (0.5 - processed.hookU) * w;
        const centerY = -h * (0.5 - processed.hookV) + spec.hookOffsetY;

        const drapedGeo = createDrapedGarmentPlane(w, h, spec.archDepth);

        // Calibrated studio photo material: preserves 100% authentic Hasselblad color & detail
        // while responding subtly to 3D studio key/fill lighting as the coat sways or rotates
        const frontMat = new THREE.MeshStandardMaterial({
          map: processed.frontTex,
          emissiveMap: processed.frontTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.72,
          color: new THREE.Color(0x525252),
          roughness: 0.9,
          metalness: 0.0,
          envMapIntensity: 0.14,
          transparent: true,
          alphaTest: 0.04,
          side: THREE.FrontSide,
        });

        const frontMesh = new THREE.Mesh(drapedGeo, frontMat);
        frontMesh.position.set(centerX, centerY, 0.012);
        photoGroup.add(frontMesh);

        // Matching photographic back view on the reverse side for smooth Front/Back inspection & 360° drag
        const backMat = new THREE.MeshStandardMaterial({
          map: processed.backTex,
          emissiveMap: processed.backTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.68,
          color: new THREE.Color(0x4e4e4e),
          roughness: 0.92,
          metalness: 0.0,
          envMapIntensity: 0.12,
          transparent: true,
          alphaTest: 0.04,
          side: THREE.FrontSide,
        });

        const backMesh = new THREE.Mesh(drapedGeo, backMat);
        backMesh.rotation.y = Math.PI;
        backMesh.position.set(-centerX, centerY, -0.012);
        photoGroup.add(backMesh);

        // Soft silhouette-matched cast shadow behind the hanging coat onto the blue slatted wall
        const shadowGeo = new THREE.PlaneGeometry(w * 1.04, h * 1.03);
        const shadowMat = new THREE.MeshBasicMaterial({
          map: processed.shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.85,
          side: THREE.DoubleSide,
        });
        const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
        shadowMesh.position.set(centerX + 0.09, centerY - 0.08, -0.34);
        photoGroup.add(shadowMesh);
      })
      .catch((err) => {
        console.error(`Failed to load studio garment photograph for ${product.id}:`, err);
      });

    root.add(carriage);
    rigs.push({
      product,
      index,
      baseX,
      carriage,
      swingPivot,
      turntable,
      hitProxy,
      swayZ: { angle: 0, velocity: 0 },
      swayX: { angle: 0, velocity: 0 },
      hoverMix: 0,
      currentYaw: 0,
    });
  });

  return { root, rigs, hitProxies };
}
