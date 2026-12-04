import { useEffect, useState } from 'react';
import { useSimulationStore } from '../engine/useSimulationStore';

export function CustomCursor() {
  const hoveredEntityLabel = useSimulationStore((s) => s.hoveredEntityLabel);
  const [pos, setPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100,
    y: -100,
    visible: false,
  });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setPos({ x: e.clientX, y: e.clientY, visible: true });
    };
    const onLeave = () => setPos((p) => ({ ...p, visible: false }));

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!pos.visible) return null;

  const isHovering = Boolean(hoveredEntityLabel);
  const offset = isHovering ? 17 : 5;

  return (
    <div
      className={`custom-cursor ${isHovering ? 'custom-cursor--hover' : ''}`}
      style={{
        transform: `translate3d(${pos.x - offset}px, ${pos.y - offset}px, 0)`,
      }}
      aria-hidden="true"
    >
      <div className="custom-cursor__shape" />
      {hoveredEntityLabel && <span className="custom-cursor__label">{hoveredEntityLabel}</span>}
    </div>
  );
}
