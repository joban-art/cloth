import type { GarmentSize, Product } from '../data/products';

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function inverseLerp(a: number, b: number, value: number): number {
  if (a === b) return 0;
  return clamp((value - a) / (b - a), 0, 1);
}

export function easeOutCubic(t: number): number {
  const c = clamp(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutExpo(t: number): number {
  const c = clamp(t);
  if (c === 0) return 0;
  if (c === 1) return 1;
  if (c < 0.5) return Math.pow(2, 20 * c - 10) / 2;
  return (2 - Math.pow(2, -20 * c + 10)) / 2;
}

export interface ZipperGeometry {
  /** Normalized progress 0 (closed) to 1 (fully slid off sides) */
  progress: number;
  /** Y coordinate (0..100%) of the zipper pull slider */
  pullYPercent: number;
  /** X offset (0..100%) of the left flap top edge */
  leftTopXPercent: number;
  /** X offset (0..100%) of the right flap top edge */
  rightTopXPercent: number;
  /** X offset (0..100%) of the bottom split (widens after pull passes bottom) */
  leftBottomXPercent: number;
  rightBottomXPercent: number;
  /** CSS polygon string for left navy flap */
  leftPolygon: string;
  /** CSS polygon string for right navy flap */
  rightPolygon: string;
  /** Whether zipper intro is completely cleared */
  isFullyOpen: boolean;
}

/**
 * Computes the expanding V / triangle zipper reveal geometry.
 * Phase A (0 -> 0.72): Pull slides from top (12%) down to bottom (102%) while the top V widens from 50% out to 0% / 100%.
 * Phase B (0.72 -> 1.0): Both remaining navy corner triangles slide completely off left & right edges.
 */
export function computeZipperGeometry(rawProgress: number): ZipperGeometry {
  const p = clamp(rawProgress, 0, 1);
  const phaseA = clamp(p / 0.72, 0, 1);
  const phaseB = clamp((p - 0.72) / 0.28, 0, 1);

  const pullYPercent = lerp(14, 106, phaseA);
  // Top edges open rapidly into a crisp V, then slide past edges in Phase B
  const topSpread = lerp(0, 52, Math.pow(phaseA, 0.85)) + lerp(0, 14, phaseB);
  const bottomSpread = lerp(0, 56, easeOutCubic(phaseB));

  const leftTopXPercent = clamp(50 - topSpread, -15, 50);
  const rightTopXPercent = clamp(50 + topSpread, 50, 115);

  const leftBottomXPercent = clamp(50 - bottomSpread, -15, 50);
  const rightBottomXPercent = clamp(50 + bottomSpread, 50, 115);

  const pullYClamped = clamp(pullYPercent, 0, 100);

  // Left navy flap polygon: top-left -> top-opening -> zipper-pull -> bottom-center-left -> bottom-left
  const leftPolygon =
    phaseB <= 0.001
      ? `polygon(0% 0%, ${leftTopXPercent.toFixed(2)}% 0%, 50% ${pullYClamped.toFixed(2)}%, 50% 100%, 0% 100%)`
      : `polygon(0% 0%, ${leftTopXPercent.toFixed(2)}% 0%, ${leftBottomXPercent.toFixed(2)}% 100%, 0% 100%)`;

  const rightPolygon =
    phaseB <= 0.001
      ? `polygon(${rightTopXPercent.toFixed(2)}% 0%, 100% 0%, 100% 100%, 50% 100%, 50% ${pullYClamped.toFixed(2)}%)`
      : `polygon(${rightTopXPercent.toFixed(2)}% 0%, 100% 0%, 100% 100%, ${rightBottomXPercent.toFixed(2)}% 100%)`;

  return {
    progress: p,
    pullYPercent,
    leftTopXPercent,
    rightTopXPercent,
    leftBottomXPercent,
    rightBottomXPercent,
    leftPolygon,
    rightPolygon,
    isFullyOpen: p >= 0.995,
  };
}

export interface RailScrollState {
  /** 0 = balloon letters centered, 1 = balloon letters slid off left */
  balloonSlide: number;
  /** 0..1 progress scrolling across the 8 hanging jackets */
  railScroll: number;
  /** Index 0..7 currently nearest center of rail */
  centeredIndex: number;
  /** World X offset for the rail group in 3D space */
  railWorldX: number;
  /** World X offset for the balloon letters group */
  balloonWorldX: number;
}

export const GARMENT_SPACING = 2.65;
export const TOTAL_GARMENTS = 8;

/**
 * Maps normalized progress within the Hero/Rail section (0..1) into
 * balloon slide-out and 8-jacket horizontal rail travel.
 */
export function computeRailScrollState(
  sectionProgress: number,
  manualDragOffset = 0
): RailScrollState {
  const p = clamp(sectionProgress, 0, 1);
  // First 26% slides the giant inflatable PUDDLE letters off to the left as jackets roll in
  const balloonSlide = easeOutCubic(inverseLerp(0.0, 0.28, p));
  // Remaining 74% glides across all 8 hanging garments
  const railScroll = inverseLerp(0.16, 0.96, p);

  const balloonWorldX = lerp(0, -18, balloonSlide);
  const maxTravel = (TOTAL_GARMENTS - 1) * GARMENT_SPACING;
  // Garments start cleanly off-screen right (at x = +14.5 when balloonSlide=0) and roll in behind the E balloon
  const entryOffset = lerp(14.5, 0, balloonSlide);
  const rawRailX = entryOffset - railScroll * maxTravel + manualDragOffset;
  const minX = -maxTravel - 1.2;
  const maxX = 15.0;
  const railWorldX = clamp(rawRailX, minX, maxX);

  // Closest garment index (garment i sits at i * GARMENT_SPACING inside the rail group)
  const effectiveIndex = Math.round((-railWorldX) / GARMENT_SPACING);
  const centeredIndex = Math.max(0, Math.min(TOTAL_GARMENTS - 1, effectiveIndex));

  return {
    balloonSlide,
    railScroll,
    centeredIndex,
    railWorldX,
    balloonWorldX,
  };
}

export interface PendulumState {
  angle: number;
  velocity: number;
}

/**
 * Advances a damped harmonic pendulum by dt seconds with optional external impulse/torque.
 */
export function stepPendulum(
  state: PendulumState,
  targetAngle: number,
  stiffness: number,
  damping: number,
  dt: number
): PendulumState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const force = (targetAngle - state.angle) * stiffness;
  const nextVel = (state.velocity + force * clampedDt) * Math.exp(-damping * clampedDt);
  const nextAngle = state.angle + nextVel * clampedDt;
  return { angle: nextAngle, velocity: nextVel };
}

/**
 * Computes how many tick marks are filled in the stock gauge row given sold/total and scroll reveal progress.
 */
export function computeStockTicks(
  soldUnits: number,
  totalUnits: number,
  tickCount: number,
  revealProgress: number
): { targetSoldTicks: number; currentFilledTicks: number; remainingUnits: number } {
  const safeTotal = Math.max(1, totalUnits);
  const safeSold = clamp(soldUnits, 0, safeTotal);
  const targetSoldTicks = Math.round((safeSold / safeTotal) * tickCount);
  const currentFilledTicks = Math.round(targetSoldTicks * easeOutCubic(clamp(revealProgress, 0, 1)));
  return {
    targetSoldTicks,
    currentFilledTicks,
    remainingUnits: safeTotal - safeSold,
  };
}

/**
 * Computes how many words of the Quiet Manifesto are revealed at scroll progress 0..1.
 */
export function computeRevealedWordCount(totalWords: number, progress: number): number {
  if (totalWords <= 0) return 0;
  const p = clamp(progress, 0, 1);
  return Math.round(p * totalWords);
}

export interface CartItem {
  product: Product;
  size: GarmentSize;
  quantity: number;
}

export function addCartItem(
  items: CartItem[],
  product: Product,
  size: GarmentSize
): CartItem[] {
  const existing = items.find(
    (item) => item.product.id === product.id && item.size === size
  );
  if (existing) {
    return items.map((item) =>
      item.product.id === product.id && item.size === size
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );
  }
  return [...items, { product, size, quantity: 1 }];
}

export function updateCartItemQty(
  items: CartItem[],
  productId: string,
  size: GarmentSize,
  delta: number
): CartItem[] {
  return items
    .map((item) =>
      item.product.id === productId && item.size === size
        ? { ...item, quantity: item.quantity + delta }
        : item
    )
    .filter((item) => item.quantity > 0);
}

export function calculateCartTotals(items: CartItem[]): {
  count: number;
  subtotal: number;
} {
  return items.reduce(
    (acc, item) => ({
      count: acc.count + item.quantity,
      subtotal: acc.subtotal + item.product.price * item.quantity,
    }),
    { count: 0, subtotal: 0 }
  );
}
