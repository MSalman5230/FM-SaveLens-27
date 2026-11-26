'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PlayerWindow({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number }>();
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  useEffect(() => {
    const returnFocus = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => {
      if (returnFocus instanceof HTMLElement && returnFocus.isConnected && document.activeElement === document.body) {
        returnFocus.focus({ preventScroll: true });
      }
    };
  }, []);
  useEffect(() => {
    function fitWindow() { setPosition(undefined); }
    window.addEventListener('resize', fitWindow);
    return () => window.removeEventListener('resize', fitWindow);
  }, []);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    const rect = panel.current?.getBoundingClientRect();
    if (!rect) return;
    drag.current = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !panel.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const rect = panel.current.getBoundingClientRect();
    setPosition({
      left: Math.max(0, Math.min(window.innerWidth - rect.width, event.clientX - drag.current.dx)),
      top: Math.max(0, Math.min(window.innerHeight - rect.height, event.clientY - drag.current.dy)),
    });
  }
  return <dialog open ref={panel} aria-modal="false" aria-labelledby="player-window-title"
    className="player-profile player-window" style={position && { ...position, right: 'auto', bottom: 'auto' }}
    onKeyDown={event => { if (event.key === 'Escape' && !event.defaultPrevented) { event.stopPropagation(); onClose(); } }}>
    <div className="player-window-titlebar" onPointerDown={startDrag} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
      <h2 id="player-window-title">{title}</h2>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Close player details" onClick={onClose}><X size={17} /></Button>
    </div>
    <div className="profile-scroll">{children}</div>
    {footer && <div className="player-window-footer">{footer}</div>}
  </dialog>;
}
