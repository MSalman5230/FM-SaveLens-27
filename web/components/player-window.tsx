'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Grip, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { adjustPlayerWindow, fitPlayerWindow, type PlayerWindowBounds, type PlayerWindowLayout } from '@/lib/player-window';

type Gesture = { mode: 'move' | 'resize'; pointerId: number; x: number; y: number; bounds: PlayerWindowBounds };

function viewportSize() {
  return { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
}

export function PlayerWindow({ title, onClose, children, footer, layout, onLayoutChange }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
  layout: PlayerWindowLayout; onLayoutChange: (layout: PlayerWindowLayout) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const [viewport, setViewport] = useState(viewportSize);
  const [preview, setPreview] = useState<PlayerWindowBounds | null>(null);
  const [resizeAnchor, setResizeAnchor] = useState<PlayerWindowLayout['position']>();
  const gesture = useRef<Gesture | null>(null);
  const bounds = preview ?? fitPlayerWindow({ ...layout, position: resizeAnchor ?? layout.position }, viewport);
  useEffect(() => {
    const returnFocus = document.activeElement;
    panel.current?.querySelector('button')?.focus({ preventScroll: true });
    return () => {
      if (returnFocus instanceof HTMLElement && returnFocus.isConnected && document.activeElement === document.body) {
        returnFocus.focus({ preventScroll: true });
      }
    };
  }, []);
  useEffect(() => {
    function updateViewport() {
      gesture.current = null;
      setPreview(null);
      setResizeAnchor(undefined);
      setViewport(viewportSize());
    }
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  function start(event: PointerEvent<HTMLElement>, mode: Gesture['mode']) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    if (mode === 'move') {
      if ((event.target as Element).closest('button')) return;
      event.preventDefault();
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { mode, pointerId: event.pointerId, x: event.clientX, y: event.clientY, bounds };
  }
  function atPointer(current: Gesture, event: PointerEvent<HTMLElement>) {
    return adjustPlayerWindow(current.bounds, viewport, current.mode, event.clientX - current.x, event.clientY - current.y);
  }
  function update(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (current?.pointerId === event.pointerId) setPreview(atPointer(current, event));
  }
  function saveBounds(mode: Gesture['mode'], original: PlayerWindowBounds, next: PlayerWindowBounds) {
    if (mode === 'move') {
      if (next.left === original.left && next.top === original.top) return;
      setResizeAnchor(undefined);
      onLayoutChange({ ...layout, position: { left: next.left, top: next.top } });
    } else {
      if (next.width === original.width && next.height === original.height) return;
      // Keep the corner resize anchored until the window closes. A window that
      // has never been moved should still open centered at its new size.
      setResizeAnchor({ left: next.left, top: next.top });
      onLayoutChange({
        ...layout,
        width: next.width === original.width ? layout.width : next.width,
        height: next.height === original.height ? layout.height : next.height,
      });
    }
  }
  function finish(event: PointerEvent<HTMLElement>) {
    const current = gesture.current;
    if (current?.pointerId !== event.pointerId) return;
    cancel(event);
    saveBounds(current.mode, current.bounds, atPointer(current, event));
  }
  function cancel(event: PointerEvent<HTMLElement>) {
    if (gesture.current?.pointerId !== event.pointerId) return;
    gesture.current = null;
    setPreview(null);
  }
  function resizeWithKeys(event: KeyboardEvent<HTMLButtonElement>) {
    const dx = event.key === 'ArrowLeft' ? -16 : event.key === 'ArrowRight' ? 16 : 0;
    const dy = event.key === 'ArrowUp' ? -16 : event.key === 'ArrowDown' ? 16 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    saveBounds('resize', bounds, adjustPlayerWindow(bounds, viewport, 'resize', dx, dy));
  }
  return <dialog open ref={panel} aria-modal="false" aria-labelledby="player-window-title"
    className="player-profile player-window" style={bounds}
    onPointerMove={update} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel}
    onKeyDown={event => { if (event.key === 'Escape' && !event.defaultPrevented) { event.stopPropagation(); onClose(); } }}>
    <div className="player-window-titlebar" onPointerDown={event => start(event, 'move')}>
      <h2 id="player-window-title">{title}</h2>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Close player details" onClick={onClose}><X size={17} /></Button>
    </div>
    <div className="profile-scroll">{children}</div>
    {footer && <div className="player-window-footer">{footer}</div>}
    <button type="button" className="player-window-resize" aria-label="Resize player details with the arrow keys"
      title="Drag to resize" onPointerDown={event => start(event, 'resize')} onKeyDown={resizeWithKeys}>
      <Grip size={15} aria-hidden="true" />
    </button>
  </dialog>;
}
