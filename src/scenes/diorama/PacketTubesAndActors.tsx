import { useMemo, useRef, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { ARCH_EDGES, getNodeById, type NodeId } from '../architectureGraph';
import { NODE_WORLD_POS } from './worldLayout';
import { clayBone, clayCoral, clayMint, clayYellow } from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

function buildCurveBetween(fromId: NodeId, toId: NodeId): THREE.CatmullRomCurve3 {
  const a = new THREE.Vector3(...NODE_WORLD_POS[fromId]);
  const b = new THREE.Vector3(...NODE_WORLD_POS[toId]);
  const samePlatform = getNodeById(fromId).platform === getNodeById(toId).platform;
  const dist = a.distanceTo(b);

  const mid = a.clone().lerp(b, 0.5);
  mid.y += samePlatform ? 0.36 : Math.min(2.3, 0.72 + dist * 0.14);

  const p1 = a.clone().lerp(b, 0.25);
  p1.y += samePlatform ? 0.24 : mid.y * 0.6;
  const p3 = a.clone().lerp(b, 0.75);
  p3.y += samePlatform ? 0.24 : mid.y * 0.6;

  return new THREE.CatmullRomCurve3([a.clone().setY(0.48), p1, mid, p3, b.clone().setY(0.48)]);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const TRAIL_OFFSETS = [0.035, 0.07, 0.105, 0.14, 0.175, 0.21, 0.245, 0.28];

function PacketActor({
  from,
  to,
  progress,
  status,
  label,
  locked,
  bounce409 = false,
}: {
  from: NodeId;
  to: NodeId;
  progress: number;
  status: 'flight' | 'ok' | 'err' | 'aborted';
  label: string;
  locked: boolean;
  bounce409?: boolean;
}) {
  const curve = useMemo(() => buildCurveBetween(from, to), [from, to]);

  const effectiveT = useMemo(() => {
    const clamped = Math.max(0, Math.min(1, progress));
    const eased = easeInOutCubic(clamped);
    if (!bounce409) return eased;
    return eased < 0.55 ? eased / 0.55 : 1 - (eased - 0.55) / 0.45;
  }, [progress, bounce409]);

  const isBouncingNow = bounce409 && progress >= 0.55;
  const mat =
    status === 'ok'
      ? clayMint
      : status === 'err' || status === 'aborted' || isBouncingNow
        ? clayCoral
        : clayYellow;

  const trailColor =
    status === 'ok'
      ? '#6EE7B7'
      : status === 'err' || status === 'aborted' || isBouncingNow
        ? '#FF6B4A'
        : '#F5C542';

  const headPos = curve.getPointAt(effectiveT);

  return (
    <group>
      {/* 8-point trail rendered with depthTest=false so it never clips behind terrain */}
      {TRAIL_OFFSETS.map((offset, idx) => {
        const t = Math.max(0, effectiveT - offset);
        if (t <= 0.008) return null;
        const pt = curve.getPointAt(t);
        const radius = 0.14 - idx * 0.013;
        const opacity = Math.max(0.08, 0.62 - idx * 0.07);
        return (
          <mesh key={offset} position={[pt.x, pt.y, pt.z]} renderOrder={48}>
            <sphereGeometry args={[radius, 8, 8]} />
            <meshBasicMaterial
              color={trailColor}
              transparent
              opacity={opacity}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {/* 1.5x larger bright capsule/envelope rendered on top */}
      <group position={[headPos.x, headPos.y, headPos.z]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mat} renderOrder={50}>
          <capsuleGeometry args={[0.19, 0.36, 6, 10]} />
        </mesh>
        {locked && (
          <mesh position={[0, 0.24, 0]} material={clayBone} renderOrder={51}>
            <torusGeometry args={[0.085, 0.025, 6, 12]} />
          </mesh>
        )}

        {/* Payload tag floating above packet */}
        <Html
          position={[0, 0.58, 0]}
          center
          zIndexRange={[10, 15]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="scene-pill-tag" style={{ color: trailColor }}>
            {isBouncingNow ? '409 BOUNCE' : label}
          </div>
        </Html>
      </group>
    </group>
  );
}

function ActivePathLine({
  pts,
  isCurrent,
}: {
  pts: Array<[number, number, number]>;
  isCurrent: boolean;
}) {
  const lineRef = useRef<ComponentRef<typeof Line> | null>(null);

  useFrame((_, rawDelta) => {
    if (!isCurrent || !lineRef.current?.material) return;
    lineRef.current.material.dashOffset -= Math.min(0.05, rawDelta) * 1.8;
  });

  return (
    <Line
      ref={lineRef}
      points={pts}
      color={isCurrent ? '#F5C542' : '#EDE7DB'}
      lineWidth={isCurrent ? 1.5 : 1.0}
      dashed
      dashScale={2.4}
      dashSize={0.4}
      gapSize={0.28}
      transparent
      opacity={isCurrent ? 0.6 : 0.15}
    />
  );
}

export function PacketTubesAndActors() {
  const scenarioId = useSimulationStore((s) => s.scenarioId);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const packetProgress = useSimulationStore((s) => s.packetProgress);

  const activeEvent = events[currentStep];

  const edgeLines = useMemo(() => {
    return ARCH_EDGES.map((edge) => {
      const curve = buildCurveBetween(edge.from, edge.to);
      const pts = curve.getPoints(18).map((p) => [p.x, p.y, p.z] as [number, number, number]);
      return { id: edge.id, from: edge.from, to: edge.to, pts };
    });
  }, []);

  const isLocked =
    currentStep >= 1 && (scenarioId === 'S1' || scenarioId === 'S3' || scenarioId === 'S4');

  return (
    <group>
      {edgeLines.map((line) => {
        const isCurrent = Boolean(
          activeEvent &&
          ((line.from === activeEvent.from && line.to === activeEvent.to) ||
            (line.from === activeEvent.to && line.to === activeEvent.from)),
        );
        return <ActivePathLine key={line.id} pts={line.pts} isCurrent={isCurrent} />;
      })}

      {activeEvent && (
        <PacketActor
          from={activeEvent.from}
          to={activeEvent.to}
          progress={packetProgress}
          status={activeEvent.status}
          label={activeEvent.label}
          locked={isLocked}
          bounce409={scenarioId === 'S4' && activeEvent.httpStatus === 409}
        />
      )}

      {activeEvent?.parallelPacket && (
        <PacketActor
          from={activeEvent.parallelPacket.from}
          to={activeEvent.parallelPacket.to}
          progress={packetProgress}
          status={activeEvent.parallelPacket.status}
          label={activeEvent.parallelPacket.label}
          locked={isLocked}
          bounce409={activeEvent.parallelPacket.status === 'err'}
        />
      )}
    </group>
  );
}
