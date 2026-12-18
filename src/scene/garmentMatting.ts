/**
 * Pure, framework-independent pixel matting, edge decontamination, anchor detection,
 * shadow silhouette generation, and photographic back-view synthesis for studio
 * fashion garment photography.
 */

export type BackdropMode = 'white' | 'white-shadow' | 'grey' | 'grey-frosted';

export interface MattingOptions {
  mode: BackdropMode;
  /** Softness ramp width in color-distance units (default 18) */
  feather?: number;
  /** Whether to also clear small enclosed background pockets in the upper hanger/hook zone */
  clearUpperHookHoles?: boolean;
  /** Optional subtle translucent opacity floor for frosted TPU garments (0..1, default 1.0) */
  frostedMaxAlpha?: number;
}

export interface MattingResult {
  /** Tightly trimmed RGBA pixels of the isolated garment (zero background halo) */
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  /** Normalized X coordinate (0..1) of the top hook/handle apex inside the trimmed cutout */
  hookU: number;
  /** Normalized Y coordinate (0..1 from top) where the hook rests on the chrome rail */
  hookV: number;
  /** Original full-crop aspect ratio of the trimmed cutout (width / height) */
  aspect: number;
}

interface RgbSample {
  r: number;
  g: number;
  b: number;
}

/**
 * Samples the seamless backdrop reference color from the four perimeter edges
 * using a median-robust trimmed average of border pixels.
 */
function sampleBackdropColor(data: Uint8ClampedArray, w: number, h: number): RgbSample {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];

  const sample = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    rs.push(data[idx]);
    gs.push(data[idx + 1]);
    bs.push(data[idx + 2]);
  };

  const stepX = Math.max(1, Math.floor(w / 40));
  const stepY = Math.max(1, Math.floor(h / 40));

  for (let x = 0; x < w; x += stepX) {
    sample(x, 1);
    sample(x, Math.max(0, h - 2));
  }
  for (let y = 0; y < h; y += stepY) {
    sample(1, y);
    sample(Math.max(0, w - 2), y);
  }

  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length / 2);
  return { r: rs[mid] ?? 255, g: gs[mid] ?? 255, b: bs[mid] ?? 255 };
}

/**
 * Evaluates how strongly a pixel (r,g,b) differs from the seamless studio backdrop.
 * Returns a scalar distance where 0 = exact background and higher = foreground garment.
 */
export function computeBackdropDistance(
  r: number,
  g: number,
  b: number,
  bg: RgbSample,
  mode: BackdropMode
): number {
  const dr = r - bg.r;
  const dg = g - bg.g;
  const db = b - bg.b;
  const euclid = Math.sqrt(dr * dr + dg * dg + db * db);

  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  if (mode === 'white') {
    // Pure white seamless backdrop: protect warm beechwood hanger and vivid yellow/navy/chrome
    if (lum > 240 && chroma < 14) return euclid * 0.65;
    return euclid + chroma * 0.45;
  }

  if (mode === 'white-shadow') {
    // Pure white backdrop with soft neutral studio cast shadow behind dark garments:
    // Any bright, near-achromatic exterior pixel is background/shadow; dark navy coat & warm wood pop strongly.
    if (lum > 152 && chroma < 20) {
      return Math.max(0, (242 - lum) * 0.14 + chroma * 0.55);
    }
    return euclid + chroma * 0.55;
  }

  if (mode === 'grey-frosted') {
    // Frosted pale baby-blue TPU on neutral mid-grey backdrop:
    // Weight blue-vs-red chromatic tint heavily so translucent pale blue stays 100% solid.
    const bgTint = bg.b - bg.r;
    const pxTint = b - r;
    const tintDelta = Math.abs(pxTint - bgTint);
    const greenTint = Math.abs((g - r) - (bg.g - bg.r));
    return euclid * 0.85 + tintDelta * 1.45 + greenTint * 0.65;
  }

  // Standard flat medium studio grey (#6E737B):
  // Cleanly separates off-white, yellow, sky-blue, navy, and pale beechwood.
  const bgChroma = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
  const chromaExcess = Math.max(0, chroma - bgChroma - 5);
  return euclid + chromaExcess * 0.85;
}

/**
 * Checks if a pixel belongs to a smoothly vignetted neutral studio grey backdrop
 * (catches darker corner vignette falloff without ever touching white, blue, yellow, navy, or wood).
 */
function isSmoothGreyVignette(
  r: number,
  g: number,
  b: number,
  pr: number,
  pg: number,
  pb: number,
  bg: RgbSample
): boolean {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  if (chroma > 18) return false;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const bgLum = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;
  // Studio grey paper vignette stays neutral and within ±55 luminance of sampled border grey
  if (lum < Math.max(58, bgLum - 55) || lum > Math.min(182, bgLum + 42)) return false;
  const stepDist = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
  return stepDist <= 28;
}

/**
 * Isolates a studio-photographed garment from its seamless backdrop using border BFS flood-fill,
 * optional upper-hook hole clearing, smooth anti-aliased feathering, edge color decontamination,
 * and automatic tight cropping + top hook anchor detection.
 */
export function extractStudioGarmentCutout(
  srcRgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  opts: MattingOptions
): MattingResult {
  const n = srcW * srcH;
  const bg = sampleBackdropColor(srcRgba, srcW, srcH);

  const bgThreshold =
    opts.mode === 'white'
      ? 24
      : opts.mode === 'white-shadow'
        ? 24
        : opts.mode === 'grey-frosted'
          ? 24
          : 28;
  const feather = opts.feather ?? 18;

  // 1. Exterior 4-connected BFS flood fill from all border pixels matching backdrop
  const visited = new Uint8Array(n);
  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let qHead = 0;
  let qTail = 0;

  const trySeed = (x: number, y: number) => {
    const p = y * srcW + x;
    if (visited[p]) return;
    const i = p * 4;
    const r = srcRgba[i];
    const g = srcRgba[i + 1];
    const b = srcRgba[i + 2];
    const dist = computeBackdropDistance(r, g, b, bg, opts.mode);
    const greyCornerOk =
      opts.mode === 'grey' && isSmoothGreyVignette(r, g, b, r, g, b, bg);
    if (dist < bgThreshold + feather * 0.75 || greyCornerOk) {
      visited[p] = 1;
      isBg[p] = 1;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < srcW; x++) {
    trySeed(x, 0);
    trySeed(x, srcH - 1);
  }
  for (let y = 0; y < srcH; y++) {
    trySeed(0, y);
    trySeed(srcW - 1, y);
  }

  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % srcW;
    const y = (p - x) / srcW;
    const pi = p * 4;
    const pr = srcRgba[pi];
    const pg = srcRgba[pi + 1];
    const pb = srcRgba[pi + 2];

    const neighbors = [
      x > 0 ? p - 1 : -1,
      x + 1 < srcW ? p + 1 : -1,
      y > 0 ? p - srcW : -1,
      y + 1 < srcH ? p + srcW : -1,
    ];

    for (let k = 0; k < 4; k++) {
      const np = neighbors[k];
      if (np < 0 || visited[np]) continue;
      const ni = np * 4;
      const nr = srcRgba[ni];
      const ng = srcRgba[ni + 1];
      const nb = srcRgba[ni + 2];
      const dist = computeBackdropDistance(nr, ng, nb, bg, opts.mode);
      const isGreyGrad =
        opts.mode === 'grey' && isSmoothGreyVignette(nr, ng, nb, pr, pg, pb, bg);

      if (dist < bgThreshold || isGreyGrad) {
        visited[np] = 1;
        isBg[np] = 1;
        queue[qTail++] = np;
      }
    }
  }

  // 2. Optional clear of enclosed backdrop islands in upper hanger/hook zone (top 22% of frame)
  // This makes open chrome hook loops and tiny wood-arch gaps cleanly transparent without touching the garment!
  if (opts.clearUpperHookHoles) {
    const upperLimitY = Math.floor(srcH * 0.22);
    const holeDistCut = bgThreshold * 0.72;
    for (let y = 1; y < upperLimitY; y++) {
      for (let x = 1; x < srcW - 1; x++) {
        const p = y * srcW + x;
        if (isBg[p]) continue;
        const i = p * 4;
        const dist = computeBackdropDistance(srcRgba[i], srcRgba[i + 1], srcRgba[i + 2], bg, opts.mode);
        if (dist < holeDistCut) {
          isBg[p] = 1;
        }
      }
    }
  }

  // 3. Build crisp alpha channel with smooth 1-2px silhouette anti-aliasing
  const alpha = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    if (isBg[p]) {
      alpha[p] = 0;
    } else {
      const i = p * 4;
      const dist = computeBackdropDistance(srcRgba[i], srcRgba[i + 1], srcRgba[i + 2], bg, opts.mode);
      // Soft ramp only on pixels directly adjacent to background
      const x = p % srcW;
      const y = (p - x) / srcW;
      const touchesBg =
        (x > 0 && isBg[p - 1]) ||
        (x + 1 < srcW && isBg[p + 1]) ||
        (y > 0 && isBg[p - srcW]) ||
        (y + 1 < srcH && isBg[p + srcW]);

      if (touchesBg) {
        const t = Math.max(0, Math.min(1, (dist - bgThreshold * 0.75) / Math.max(1, feather)));
        alpha[p] = t;
      } else {
        alpha[p] = 1;
      }
    }
  }

  // Gentle 1-pass silhouette feather on boundary pixels to eliminate jagged stair-stepping
  const smoothAlpha = new Float32Array(alpha);
  for (let y = 1; y < srcH - 1; y++) {
    for (let x = 1; x < srcW - 1; x++) {
      const p = y * srcW + x;
      const a0 = alpha[p];
      if (a0 === 0) continue;
      const nbMin = Math.min(alpha[p - 1], alpha[p + 1], alpha[p - srcW], alpha[p + srcW]);
      if (nbMin === 0) {
        const avg =
          (a0 * 2 + alpha[p - 1] + alpha[p + 1] + alpha[p - srcW] + alpha[p + srcW]) / 6;
        smoothAlpha[p] = Math.min(a0, avg * 1.18);
      }
    }
  }

  // 4. Edge color decontamination: replace semi-transparent fringe RGB with nearest solid interior RGB
  // so zero white or grey studio halo shows against the bright blue slatted wall.
  const outFull = new Uint8ClampedArray(srcRgba.length);
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      const p = y * srcW + x;
      const a = smoothAlpha[p];
      const i = p * 4;

      if (a <= 0.01) {
        outFull[i] = 0;
        outFull[i + 1] = 0;
        outFull[i + 2] = 0;
        outFull[i + 3] = 0;
        continue;
      }

      let r = srcRgba[i];
      let g = srcRgba[i + 1];
      let b = srcRgba[i + 2];

      // If this is a fringe pixel (partially transparent or touching bg), borrow clean interior garment color
      if (a < 0.96) {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let count = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= srcH) continue;
          for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= srcW) continue;
            const np = ny * srcW + nx;
            if (smoothAlpha[np] > 0.97) {
              const ni = np * 4;
              sumR += srcRgba[ni];
              sumG += srcRgba[ni + 1];
              sumB += srcRgba[ni + 2];
              count++;
            }
          }
        }
        if (count > 0) {
          const blend = 1 - a;
          r = Math.round(r * a + (sumR / count) * blend);
          g = Math.round(g * a + (sumG / count) * blend);
          b = Math.round(b * a + (sumB / count) * blend);
        }
      }

      let finalAlpha = a;
      // Optional authentic milky translucency on frosted TPU trench (keep wooden hanger & buttons opaque)
      if (opts.frostedMaxAlpha !== undefined && opts.frostedMaxAlpha < 1 && y > srcH * 0.22) {
        const pxLum = 0.299 * r + 0.587 * g + 0.114 * b;
        const isPaleFrosted = pxLum > 140 && b > r + 14;
        if (isPaleFrosted) {
          finalAlpha *= opts.frostedMaxAlpha;
        }
      }

      outFull[i] = r;
      outFull[i + 1] = g;
      outFull[i + 2] = b;
      outFull[i + 3] = Math.round(Math.max(0, Math.min(255, finalAlpha * 255)));
    }
  }

  // 5. Compute tight bounding box of the isolated garment with small 4px safety padding
  let minX = srcW;
  let maxX = 0;
  let minY = srcH;
  let maxY = 0;
  for (let y = 0; y < srcH; y++) {
    for (let x = 0; x < srcW; x++) {
      if (outFull[(y * srcW + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    // Defensive fallback if input was empty
    return {
      rgba: outFull,
      width: srcW,
      height: srcH,
      hookU: 0.5,
      hookV: 0.03,
      aspect: srcW / Math.max(1, srcH),
    };
  }

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(srcW - 1, maxX + pad);
  maxY = Math.min(srcH - 1, maxY + pad);

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;
  const trimmed = new Uint8ClampedArray(trimW * trimH * 4);

  for (let y = 0; y < trimH; y++) {
    const srcRowStart = ((minY + y) * srcW + minX) * 4;
    const dstRowStart = y * trimW * 4;
    trimmed.set(outFull.subarray(srcRowStart, srcRowStart + trimW * 4), dstRowStart);
  }

  // 6. Detect top hook / handle apex X inside the top 6% band of the trimmed cutout
  let hookSumX = 0;
  let hookCount = 0;
  const apexBand = Math.max(4, Math.floor(trimH * 0.06));
  for (let y = 0; y < apexBand; y++) {
    for (let x = 0; x < trimW; x++) {
      if (trimmed[(y * trimW + x) * 4 + 3] > 60) {
        hookSumX += x;
        hookCount++;
      }
    }
  }
  const hookU = hookCount > 0 ? hookSumX / hookCount / trimW : 0.5;
  const hookV = 0.025;

  return {
    rgba: trimmed,
    width: trimW,
    height: trimH,
    hookU,
    hookV,
    aspect: trimW / Math.max(1, trimH),
  };
}

/**
 * Generates a soft studio cast-shadow RGBA silhouette from a garment's extracted alpha mask,
 * tinted deep marine navy so it blends naturally onto the blue slatted wooden wall.
 */
export function buildSoftShadowBuffer(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  radius = 8
): Uint8ClampedArray {
  const n = width * height;
  const alphaA = new Float32Array(n);
  const alphaB = new Float32Array(n);

  for (let p = 0; p < n; p++) {
    alphaA[p] = rgba[p * 4 + 3] / 255;
  }

  const r = Math.max(1, Math.min(radius, Math.floor(Math.min(width, height) / 8)));
  const invSpan = 1 / (2 * r + 1);

  // 2-pass separable box blur (fast smooth Gaussian approximation)
  for (let pass = 0; pass < 2; pass++) {
    // Horizontal
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let sum = 0;
      for (let k = -r; k <= r; k++) {
        sum += alphaA[row + Math.max(0, Math.min(width - 1, k))];
      }
      for (let x = 0; x < width; x++) {
        alphaB[row + x] = sum * invSpan;
        const leftIdx = Math.max(0, x - r);
        const rightIdx = Math.min(width - 1, x + r + 1);
        sum += alphaA[row + rightIdx] - alphaA[row + leftIdx];
      }
    }
    // Vertical
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) {
        sum += alphaB[Math.max(0, Math.min(height - 1, k)) * width + x];
      }
      for (let y = 0; y < height; y++) {
        alphaA[y * width + x] = sum * invSpan;
        const topIdx = Math.max(0, y - r);
        const botIdx = Math.min(height - 1, y + r + 1);
        sum += alphaB[botIdx * width + x] - alphaB[topIdx * width + x];
      }
    }
  }

  const out = new Uint8ClampedArray(n * 4);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    out[i] = 4;
    out[i + 1] = 18;
    out[i + 2] = 52;
    out[i + 3] = Math.round(Math.min(255, alphaA[p] * 115));
  }
  return out;
}

/**
 * Synthesizes a clean photographic back-view RGBA texture from the front studio garment cutout.
 * Preserves 100% real photographic fabric folds, silhouette, sleeves, hem, and wooden hanger
 * while cleanly blending out the center front placket/buttons and adding a subtle tailored
 * back center-seam and upper back storm yoke shadow.
 */
export function buildPhotographicBackView(
  frontRgba: Uint8ClampedArray,
  width: number,
  height: number,
  isAccessory = false
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(frontRgba.length);

  // Mirror horizontally first so left/right sleeve asymmetry matches a true 180° rotation
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcX = width - 1 - x;
      const srcIdx = (y * width + srcX) * 4;
      const dstIdx = (y * width + x) * 4;
      out[dstIdx] = frontRgba[srcIdx];
      out[dstIdx + 1] = frontRgba[srcIdx + 1];
      out[dstIdx + 2] = frontRgba[srcIdx + 2];
      out[dstIdx + 3] = frontRgba[srcIdx + 3];
    }
  }

  if (isAccessory) {
    // Umbrella looks authentic from behind when simply mirrored with slight shade modulation
    return out;
  }

  // Smoothly replace the central front button/zipper/toggle placket column (below collar)
  // by cross-blending from the authentic adjacent photographic fabric columns on either side.
  const center = Math.floor(width * 0.5);
  const halfPlacket = Math.max(4, Math.floor(width * 0.085));
  const collarY = Math.floor(height * 0.24);
  const hemY = Math.floor(height * 0.96);

  for (let y = collarY; y < hemY; y++) {
    const leftSampleX = Math.max(0, center - halfPlacket - 8);
    const rightSampleX = Math.min(width - 1, center + halfPlacket + 8);
    const li = (y * width + leftSampleX) * 4;
    const ri = (y * width + rightSampleX) * 4;

    // Only inpaint where both flanking fabric columns are opaque garment fabric
    if (out[li + 3] < 200 || out[ri + 3] < 200) continue;

    for (let dx = -halfPlacket; dx <= halfPlacket; dx++) {
      const x = center + dx;
      if (x < 0 || x >= width) continue;
      const idx = (y * width + x) * 4;
      if (out[idx + 3] < 120) continue;

      const u = (dx + halfPlacket) / (halfPlacket * 2); // 0..1 across placket
      // Smooth bell blend weight (1 in exact middle, tapering to 0 at edges)
      const edgeFade = Math.sin(u * Math.PI);
      const wBlend = Math.pow(edgeFade, 0.45);

      const synthR = out[li] * (1 - u) + out[ri] * u;
      const synthG = out[li + 1] * (1 - u) + out[ri + 1] * u;
      const synthB = out[li + 2] * (1 - u) + out[ri + 2] * u;

      // Subtle tailored vertical back center-seam shadow at exact middle
      const seamDip = Math.abs(dx) <= 1 ? 0.91 : Math.abs(dx) === 2 ? 0.96 : 1.0;

      out[idx] = Math.round((out[idx] * (1 - wBlend) + synthR * wBlend) * seamDip);
      out[idx + 1] = Math.round((out[idx + 1] * (1 - wBlend) + synthG * wBlend) * seamDip);
      out[idx + 2] = Math.round((out[idx + 2] * (1 - wBlend) + synthB * wBlend) * seamDip);
    }
  }

  // Subtle horizontal back storm-yoke seam crease across the upper back (~34% down)
  const yokeY = Math.floor(height * 0.35);
  for (let dy = -2; dy <= 2; dy++) {
    const y = yokeY + dy;
    if (y < 0 || y >= height) continue;
    const factor = dy === 0 ? 0.87 : Math.abs(dy) === 1 ? 0.93 : 1.03;
    for (let x = Math.floor(width * 0.24); x < Math.floor(width * 0.76); x++) {
      const idx = (y * width + x) * 4;
      if (out[idx + 3] < 220) continue;
      out[idx] = Math.min(255, Math.round(out[idx] * factor));
      out[idx + 1] = Math.min(255, Math.round(out[idx + 1] * factor));
      out[idx + 2] = Math.min(255, Math.round(out[idx + 2] * factor));
    }
  }

  return out;
}
