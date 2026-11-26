type Size = { width: number; height: number };
type Position = { left: number; top: number };

export type PlayerWindowLayout = Size & { position?: Position };
export type PlayerWindowBounds = Size & Position;

export const defaultPlayerWindowLayout: PlayerWindowLayout = { width: 520, height: 540 };
const minimumSize: Size = { width: 340, height: 280 };
const gutter = 8;

function safeGutter(length: number) {
  return length > 2 * gutter ? gutter : 0;
}

function clamp(value: number, min: number, max: number) {
  return Math.round(Math.min(max, Math.max(min, value)));
}

export function fitPlayerWindow(layout: PlayerWindowLayout, viewport: Size): PlayerWindowBounds {
  const x = safeGutter(viewport.width), y = safeGutter(viewport.height);
  const width = clamp(layout.width, minimumSize.width, viewport.width - 2 * x);
  const height = clamp(layout.height, minimumSize.height, viewport.height - 2 * y);
  const left = clamp(layout.position?.left ?? (viewport.width - width) / 2, x, viewport.width - x - width);
  const top = clamp(layout.position?.top ?? (viewport.height - height) / 2, y, viewport.height - y - height);
  return { left, top, width, height };
}

export function adjustPlayerWindow(bounds: PlayerWindowBounds, viewport: Size, mode: 'move' | 'resize', dx: number, dy: number) {
  if (mode === 'move') return fitPlayerWindow({ ...bounds, position: { left: bounds.left + dx, top: bounds.top + dy } }, viewport);
  return {
    ...bounds,
    width: clamp(bounds.width + dx, minimumSize.width, viewport.width - safeGutter(viewport.width) - bounds.left),
    height: clamp(bounds.height + dy, minimumSize.height, viewport.height - safeGutter(viewport.height) - bounds.top),
  };
}
