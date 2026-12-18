import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPhotographicBackView,
  buildSoftShadowBuffer,
  extractStudioGarmentCutout,
} from './garmentMatting.ts';

function makeSyntheticStudioFrame(
  w: number,
  h: number,
  bg: [number, number, number],
  draw: (x: number, y: number) => [number, number, number] | null
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = draw(x, y) ?? bg;
      const i = (y * w + x) * 4;
      buf[i] = px[0];
      buf[i + 1] = px[1];
      buf[i + 2] = px[2];
      buf[i + 3] = 255;
    }
  }
  return buf;
}

test('extractStudioGarmentCutout removes grey studio backdrop while keeping off-white garment and hook anchor', () => {
  const w = 60;
  const h = 80;
  // Flat medium studio grey backdrop (#6E737B) with an off-white coat + thin top hook
  const frame = makeSyntheticStudioFrame(w, h, [110, 115, 123], (x, y) => {
    // Hook stem at x=30, y=6..14
    if (Math.abs(x - 30) <= 1 && y >= 6 && y <= 14) return [185, 190, 195];
    // Off-white coat body at x=16..44, y=15..70
    if (x >= 16 && x <= 44 && y >= 15 && y <= 70) return [244, 240, 228];
    return null;
  });

  const cutout = extractStudioGarmentCutout(frame, w, h, { mode: 'grey' });

  // Outer corners of trimmed result must be transparent (not grey)
  assert.equal(cutout.rgba[3], 0, 'top-left corner should be transparent');
  // Center of off-white coat must remain opaque
  const cx = Math.floor(cutout.width / 2);
  const cy = Math.floor(cutout.height / 2);
  assert.ok(
    cutout.rgba[(cy * cutout.width + cx) * 4 + 3] >= 245,
    'interior coat pixel should remain opaque'
  );
  // Hook anchor should sit near horizontal center
  assert.ok(cutout.hookU > 0.35 && cutout.hookU < 0.65, `expected centered hookU, got ${cutout.hookU}`);
});

test('extractStudioGarmentCutout strips soft shadow on white backdrop while preserving dark navy coat', () => {
  const w = 60;
  const h = 80;
  const frame = makeSyntheticStudioFrame(w, h, [254, 254, 254], (x, y) => {
    // Dark navy coat
    if (x >= 18 && x <= 42 && y >= 14 && y <= 68) return [16, 26, 78];
    // Soft grey shadow halo right outside the coat on white paper
    if (x >= 15 && x <= 45 && y >= 14 && y <= 71) return [225, 225, 227];
    return null;
  });

  const cutout = extractStudioGarmentCutout(frame, w, h, { mode: 'white-shadow' });
  // Trimmed width should closely match the 25px navy coat + 8px padding (not the wider shadow)
  assert.ok(cutout.width <= 35, `expected tight coat trim without shadow, got width=${cutout.width}`);
  const cx = Math.floor(cutout.width / 2);
  const cy = Math.floor(cutout.height / 2);
  assert.equal(cutout.rgba[(cy * cutout.width + cx) * 4 + 3], 255);
});

test('buildSoftShadowBuffer and buildPhotographicBackView preserve dimensions and valid RGBA values', () => {
  const w = 48;
  const h = 64;
  const front = new Uint8ClampedArray(w * h * 4);
  for (let y = 10; y < 58; y++) {
    for (let x = 10; x < 38; x++) {
      const i = (y * w + x) * 4;
      // Yellow coat with dark navy button strip down center
      const isButton = Math.abs(x - 24) <= 1 && y > 18 && y < 52;
      front[i] = isButton ? 15 : 245;
      front[i + 1] = isButton ? 20 : 208;
      front[i + 2] = isButton ? 68 : 24;
      front[i + 3] = 255;
    }
  }

  const shadow = buildSoftShadowBuffer(front, w, h, 4);
  assert.equal(shadow.length, front.length);
  const centerShadowAlpha = shadow[(32 * w + 24) * 4 + 3];
  assert.ok(centerShadowAlpha > 40 && centerShadowAlpha <= 120, 'shadow should have soft translucent density');

  const back = buildPhotographicBackView(front, w, h, false);
  assert.equal(back.length, front.length);
  // Center front navy button strip should be seamlessly replaced by yellow fabric on the back view
  const backCenterR = back[(36 * w + 24) * 4];
  assert.ok(backCenterR > 180, `expected yellow back fabric at center, got R=${backCenterR}`);
});

test('extractStudioGarmentCutout removes smooth dark-grey corner vignette while preserving striped jacket', () => {
  const w = 64;
  const h = 80;
  const frame = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const isJacket = x >= 18 && x <= 46 && y >= 14 && y <= 66;
      if (isJacket) {
        const isBlueStripe = Math.floor(y / 6) % 2 === 0;
        frame[i] = isBlueStripe ? 26 : 246;
        frame[i + 1] = isBlueStripe ? 143 : 246;
        frame[i + 2] = isBlueStripe ? 227 : 248;
      } else {
        // Vignetted neutral grey backdrop: 122 at top-left smoothly darkening to 82 at bottom-right
        const vig = Math.round(122 - ((x + y) / (w + h)) * 40);
        frame[i] = vig;
        frame[i + 1] = vig + 2;
        frame[i + 2] = vig + 5;
      }
      frame[i + 3] = 255;
    }
  }

  const cutout = extractStudioGarmentCutout(frame, w, h, { mode: 'grey' });
  // Tightly trimmed width should match the 29px jacket + 8px padding (no bottom-right grey corner left!)
  assert.ok(cutout.width <= 39, `expected tight trim without grey vignette corner, got width=${cutout.width}`);
  // Bottom-right corner of trimmed box must be transparent
  const brAlpha = cutout.rgba[((cutout.height - 1) * cutout.width + (cutout.width - 1)) * 4 + 3];
  assert.equal(brAlpha, 0, 'bottom-right vignetted corner must be transparent');
});
