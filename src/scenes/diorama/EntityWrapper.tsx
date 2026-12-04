import { useEffect, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Select } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { NodeId, PlatformId } from '../architectureGraph';
import { useSimulationStore } from '../../engine/useSimulationStore';

interface EntityWrapperProps {
  nodeId: NodeId;
  label: string;
  platform: PlatformId;
  position: [number, number, number];
  staggerIndex?: number;
  children: ReactNode;
  onCustomClick?: () => void;
}

export function EntityWrapper({
  nodeId,
  label,
  platform,
  position,
  staggerIndex = 0,
  children,
  onCustomClick,
}: EntityWrapperProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);
  const opacityRef = useRef(1);
  const clonedMatsRef = useRef<Map<THREE.Material, THREE.Material>>(new Map());

  const selectedNodeId = useSimulationStore((s) => s.selectedNodeId);
  const hoveredNodeId = useSimulationStore((s) => s.hoveredNodeId);
  const followPacket = useSimulationStore((s) => s.followPacket);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const activeDistrict = useSimulationStore((s) => s.activeDistrict);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const selectNode = useSimulationStore((s) => s.selectNode);
  const setHoverEntity = useSimulationStore((s) => s.setHoverEntity);

  const activeEvent = events[currentStep];
  const nextEvent = events[currentStep + 1];

  const isCurrentPacketPair = activeEvent?.from === nodeId || activeEvent?.to === nodeId;
  const isThreeWindow = isCurrentPacketPair || (followPacket && nextEvent?.to === nodeId);

  const isHovered = hoveredNodeId === nodeId;
  const isSelected = selectedNodeId === nodeId;
  const isFocusedMainEntity = isSelected || activeEvent?.to === nodeId;

  // Determine target opacity (1.0 vs 0.35)
  const shouldBeFullOpacity = followPacket
    ? isThreeWindow || isHovered || isSelected
    : activeDistrict === 'overview' && !isPlaying
      ? true
      : platform === activeDistrict || isCurrentPacketPair || isHovered || isSelected;

  const targetOpacity = shouldBeFullOpacity ? 1.0 : 0.35;

  // Clone child materials once per entity so dimming never bleeds across entities
  useEffect(() => {
    const grp = groupRef.current;
    if (!grp) return;
    const matMap = clonedMatsRef.current;
    grp.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material && !Array.isArray(obj.material)) {
        if (!matMap.has(obj.material)) {
          const clone = obj.material.clone();
          matMap.set(obj.material, clone);
          obj.material = clone;
        }
      }
    });
    return () => {
      matMap.forEach((m) => m.dispose());
      matMap.clear();
    };
  }, []);

  useFrame(({ clock }, rawDelta) => {
    const grp = groupRef.current;
    if (!grp) return;

    if (startRef.current === null) {
      startRef.current = clock.getElapsedTime();
    }
    const elapsed = clock.getElapsedTime() - startRef.current;
    const delay = 0.2 + staggerIndex * 0.06;
    const t = Math.max(0, Math.min(1, (elapsed - delay) / 0.5));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const pop = t === 1 ? 1 : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    grp.scale.setScalar(Math.max(0.001, pop));

    // Smooth 400ms opacity transition
    const delta = Math.min(0.05, rawDelta);
    const lerpFactor = 1 - Math.exp(-7.5 * delta);
    opacityRef.current = THREE.MathUtils.lerp(opacityRef.current, targetOpacity, lerpFactor);
    const op = opacityRef.current;
    const isDimmed = op < 0.985;

    clonedMatsRef.current.forEach((mat) => {
      if ('opacity' in mat) {
        mat.transparent = isDimmed || mat.userData.alwaysTransparent === true;
        mat.opacity = op;
        mat.depthWrite = !isDimmed;
      }
    });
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
    <Select enabled={isFocusedMainEntity}>
      <group
        ref={groupRef}
        position={position}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {children}

        {/* 1px bone hover ring when hovered and not already yellow-focused */}
        {isHovered && !isFocusedMainEntity && (
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.78, 0.84, 24]} />
            <meshBasicMaterial color="#EDE7DB" transparent opacity={0.7} depthWrite={false} />
          </mesh>
        )}
      </group>
    </Select>
  );
}
