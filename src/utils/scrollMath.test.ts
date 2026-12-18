import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeZipperGeometry,
  computeRailScrollState,
  stepPendulum,
  computeStockTicks,
  computeRevealedWordCount,
  addCartItem,
  updateCartItemQty,
  calculateCartTotals,
  GARMENT_SPACING,
} from './scrollMath';
import { PRODUCTS } from '../data/products';

test('computeZipperGeometry opens from closed seam to fully slid off edges', () => {
  const closed = computeZipperGeometry(0);
  assert.equal(closed.leftTopXPercent, 50);
  assert.equal(closed.rightTopXPercent, 50);
  assert.equal(closed.isFullyOpen, false);

  const mid = computeZipperGeometry(0.45);
  assert.ok(mid.leftTopXPercent < 30, 'left flap should open leftwards');
  assert.ok(mid.rightTopXPercent > 70, 'right flap should open rightwards');
  assert.ok(mid.pullYPercent > 50, 'pull should travel down the seam');

  const open = computeZipperGeometry(1);
  assert.equal(open.isFullyOpen, true);
  assert.ok(open.leftBottomXPercent <= 0);
  assert.ok(open.rightBottomXPercent >= 100);
});

test('computeRailScrollState transitions from balloons to all 8 garments', () => {
  const start = computeRailScrollState(0);
  assert.equal(start.balloonSlide, 0);
  assert.equal(start.balloonWorldX, 0);
  assert.equal(start.centeredIndex, 0);

  const mid = computeRailScrollState(0.56);
  assert.equal(mid.balloonSlide, 1);
  assert.equal(mid.balloonWorldX, -18);
  assert.ok(mid.centeredIndex >= 2 && mid.centeredIndex <= 5);

  const end = computeRailScrollState(1);
  assert.equal(end.centeredIndex, 7);
  assert.ok(Math.abs(end.railWorldX - -7 * GARMENT_SPACING) < 0.01);
});

test('stepPendulum converges smoothly toward target angle without diverging', () => {
  let state = { angle: 0.4, velocity: 0 };
  for (let i = 0; i < 200; i++) {
    state = stepPendulum(state, 0, 28, 4.5, 0.016);
  }
  assert.ok(Math.abs(state.angle) < 0.01, `expected convergence near 0, got ${state.angle}`);
  assert.ok(Math.abs(state.velocity) < 0.05);
});

test('computeStockTicks scales filled ticks proportionally with revealProgress', () => {
  const empty = computeStockTicks(240, 300, 40, 0);
  assert.equal(empty.currentFilledTicks, 0);
  assert.equal(empty.targetSoldTicks, 32);
  assert.equal(empty.remainingUnits, 60);

  const full = computeStockTicks(240, 300, 40, 1);
  assert.equal(full.currentFilledTicks, 32);
});

test('computeRevealedWordCount maps progress 0..1 across total words', () => {
  assert.equal(computeRevealedWordCount(25, 0), 0);
  assert.equal(computeRevealedWordCount(25, 0.5), 13);
  assert.equal(computeRevealedWordCount(25, 1), 25);
});

test('cart helpers add, increment, decrement, and sum subtotals accurately', () => {
  const stripe = PRODUCTS.find((p) => p.id === 'stripe-jacket')!;
  const brolly = PRODUCTS.find((p) => p.id === 'yellow-brolly')!;

  let cart = addCartItem([], stripe, 'M');
  cart = addCartItem(cart, stripe, 'M');
  cart = addCartItem(cart, brolly, 'L');

  const totals = calculateCartTotals(cart);
  assert.equal(totals.count, 3);
  assert.equal(totals.subtotal, stripe.price * 2 + brolly.price);

  cart = updateCartItemQty(cart, stripe.id, 'M', -2);
  const afterRemove = calculateCartTotals(cart);
  assert.equal(afterRemove.count, 1);
  assert.equal(afterRemove.subtotal, brolly.price);
});
