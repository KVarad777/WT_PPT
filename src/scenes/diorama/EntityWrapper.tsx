import { useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Select } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { NodeId } from '../architectureGraph';
import { useSimulationStore } from '../../engine/useSimulationStore';

interface EntityWrapperProps {
  nodeId: NodeId;
  label: string;
  position: [number, number, number];
  staggerIndex?: number;
  children: ReactNode;
  onCustomClick?: () => void;
}

export function EntityWrapper({
  nodeId,
  label,
  position,
  staggerIndex = 0,
  children,
  onCustomClick,
}: EntityWrapperProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);

  const selectedNodeId = useSimulationStore((s) => s.selectedNodeId);
  const hoveredNodeId = useSimulationStore((s) => s.hoveredNodeId);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const selectNode = useSimulationStore((s) => s.selectNode);
  const setHoverEntity = useSimulationStore((s) => s.setHoverEntity);

  const activeEvent = events[currentStep];
  const isActive = activeEvent?.to === nodeId || activeEvent?.from === nodeId;
  const isHighlighted = selectedNodeId === nodeId || hoveredNodeId === nodeId || isActive;

  useFrame(({ clock }) => {
    const grp = groupRef.current;
    if (!grp) return;
    if (startRef.current === null) {
      startRef.current = clock.getElapsedTime();
    }
    const elapsed = clock.getElapsedTime() - startRef.current;
    const delay = 0.25 + staggerIndex * 0.08;
    const t = Math.max(0, Math.min(1, (elapsed - delay) / 0.55));
    // Slight spring overshoot on pop-in
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const pop = t === 1 ? 1 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    grp.scale.setScalar(Math.max(0.001, pop));
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoverEntity(nodeId, label);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoverEntity(null, null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectNode(nodeId);
    onCustomClick?.();
  };

  return (
    <Select enabled={isHighlighted}>
      <group
        ref={groupRef}
        position={position}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {children}
      </group>
    </Select>
  );
}
