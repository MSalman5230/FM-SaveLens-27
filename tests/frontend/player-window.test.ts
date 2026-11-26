import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adjustPlayerWindow, defaultPlayerWindowLayout, fitPlayerWindow } from '../../web/lib/player-window.ts';

const viewport = { width: 1240, height: 900 };

test('player details center with either the default size or a size-only preference', () => {
  assert.deepEqual(fitPlayerWindow(defaultPlayerWindowLayout, viewport), { left: 360, top: 180, width: 520, height: 540 });
  assert.deepEqual(fitPlayerWindow({ width: 640, height: 600 }, viewport), { left: 300, top: 150, width: 640, height: 600 });
});

test('saved bounds are restored when there is room and remain reachable in a smaller viewport', () => {
  const layout = { position: { left: 540, top: 200 }, width: 680, height: 620 };
  assert.deepEqual(fitPlayerWindow(layout, viewport), { left: 540, top: 200, width: 680, height: 620 });
  assert.deepEqual(fitPlayerWindow(layout, { width: 600, height: 400 }), { left: 8, top: 8, width: 584, height: 384 });
  assert.deepEqual(fitPlayerWindow(layout, viewport), { left: 540, top: 200, width: 680, height: 620 });
});

test('dragging stays in view and resizing stays anchored with practical limits', () => {
  const initial = fitPlayerWindow(defaultPlayerWindowLayout, viewport);
  assert.deepEqual(adjustPlayerWindow(initial, viewport, 'move', -999, 999), { left: 8, top: 352, width: 520, height: 540 });
  assert.deepEqual(adjustPlayerWindow(initial, viewport, 'resize', 60, 50), { left: 360, top: 180, width: 580, height: 590 });
  assert.deepEqual(adjustPlayerWindow(initial, viewport, 'resize', -999, -999), { left: 360, top: 180, width: 340, height: 280 });
  assert.deepEqual(adjustPlayerWindow(initial, viewport, 'resize', 999, 999), { left: 360, top: 180, width: 872, height: 712 });
});
