import { useMemo } from 'react';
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
  // Lift into an arc when crossing districts; keep low along conveyor/ground inside same district
  mid.y += samePlatform ? 0.32 : Math.min(2.2, 0.65 + dist * 0.14);

  const p1 = a.clone().lerp(b, 0.25);
  p1.y += samePlatform ? 0.22 : mid.y * 0.6;
  const p3 = a.clone().lerp(b, 0.75);
  p3.y += samePlatform ? 0.22 : mid.y * 0.6;

  return new THREE.CatmullRomCurve3([a.clone().setY(0.42), p1, mid, p3, b.clone().setY(0.42)]);
}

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
    const p = Math.max(0, Math.min(1, progress));
    if (!bounce409) return p;
    // Travel into target, collide at 0.55, bounce back as 409 coral
    return p < 0.55 ? p / 0.55 : 1 - (p - 0.55) / 0.45;
  }, [progress, bounce409]);

  const isBouncingNow = bounce409 && progress >= 0.55;
  const mat =
    status === 'ok'
      ? clayMint
      : status === 'err' || status === 'aborted' || isBouncingNow
        ? clayCoral
        : clayYellow;

  const headPos = curve.getPointAt(effectiveT);
  const trailSteps = [0.06, 0.12, 0.18];

  return (
    <group>
      {/* Fading trail beads along the exact curve */}
      {trailSteps.map((offset, idx) => {
        const t = Math.max(0, effectiveT - offset);
        if (t <= 0.01) return null;
        const pt = curve.getPointAt(t);
        const radius = 0.09 - idx * 0.02;
        return (
          <mesh key={offset} position={[pt.x, pt.y, pt.z]}>
            <sphereGeometry args={[radius, 8, 8]} />
            <meshBasicMaterial
              color={status === 'ok' ? '#6EE7B7' : status === 'err' ? '#FF6B4A' : '#F5C542'}
              transparent
              opacity={0.48 - idx * 0.13}
            />
          </mesh>
        );
      })}

      {/* Capsule / envelope actor */}
      <group position={[headPos.x, headPos.y, headPos.z]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mat}>
          <capsuleGeometry args={[0.13, 0.24, 4, 8]} />
        </mesh>
        {locked && (
          <mesh position={[0, 0.16, 0]} material={clayBone}>
            <torusGeometry args={[0.06, 0.02, 6, 10]} />
          </mesh>
        )}

        {/* Floating mono label above the packet */}
        <Html position={[0, 0.42, 0]} center distanceFactor={14} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              padding: '2px 8px',
              borderRadius: '999px',
              background: 'rgba(10, 10, 10, 0.86)',
              color:
                status === 'ok'
                  ? '#6EE7B7'
                  : status === 'err' || status === 'aborted' || isBouncingNow
                    ? '#FF6B4A'
                    : '#F5C542',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}
          >
            {isBouncingNow ? '409 BOUNCE' : label}
          </div>
        </Html>
      </group>
    </group>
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
      {/* Thin dashed curved paths between entities */}
      {edgeLines.map((line) => {
        const isCurrent =
          activeEvent &&
          ((line.from === activeEvent.from && line.to === activeEvent.to) ||
            (line.from === activeEvent.to && line.to === activeEvent.from));
        return (
          <Line
            key={line.id}
            points={line.pts}
            color={isCurrent ? '#F5C542' : '#EDE7DB'}
            lineWidth={isCurrent ? 1.8 : 0.85}
            dashed
            dashScale={3}
            dashSize={0.35}
            gapSize={0.25}
            transparent
            opacity={isCurrent ? 0.92 : 0.16}
          />
        );
      })}

      {/* Primary packet */}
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

      {/* Parallel packet for S4 double-booking race */}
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
