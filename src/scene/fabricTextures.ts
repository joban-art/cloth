import * as THREE from 'three';

export interface StudioSurfaceTextures {
  slatBump: THREE.CanvasTexture;
  foilBump: THREE.CanvasTexture;
  maxAnisotropy: number;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  return [canvas, ctx];
}

function makeSlatWoodBump(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 512);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 512);

  for (let x = 0; x < 128; x += 2) {
    const grain = 122 + Math.sin(x * 0.42) * 14 + ((x * 29) % 15);
    ctx.fillStyle = `rgb(${grain},${grain},${grain})`;
    ctx.fillRect(x, 0, 2, 512);
  }
  for (let i = 0; i < 42; i++) {
    const x = (i * 19) % 128;
    const y = (i * 53) % 512;
    ctx.fillStyle = 'rgba(70,70,70,0.16)';
    ctx.fillRect(x, y, 2, 70 + (i % 60));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeFoilSeamBump(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mylar foil micro-crinkles along balloon seams
  for (let y = 0; y < 256; y += 6) {
    const shade = 120 + Math.round(Math.sin(y * 0.25) * 16);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createFabricTextureLibrary(maxAnisotropy: number): StudioSurfaceTextures {
  const slatBump = makeSlatWoodBump();
  const foilBump = makeFoilSeamBump();
  const clampedAniso = Math.min(8, Math.max(1, maxAnisotropy));
  slatBump.anisotropy = clampedAniso;
  foilBump.anisotropy = clampedAniso;

  return {
    slatBump,
    foilBump,
    maxAnisotropy: clampedAniso,
    dispose: () => {
      slatBump.dispose();
      foilBump.dispose();
    },
  };
}
