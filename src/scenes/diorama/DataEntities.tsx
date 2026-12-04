import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { EntityWrapper } from './EntityWrapper';
import { NODE_WORLD_POS } from './worldLayout';
import {
  clayBone,
  clayCharcoal,
  clayCoral,
  clayMint,
  clayYellow,
  ghostBackupMat,
} from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

interface TableStackDef {
  name: string;
  offset: [number, number, number];
  rings: number;
}

const ER_STACKS: TableStackDef[] = [
  { name: 'Patient', offset: [-1.45, 0, -1.15], rings: 3 },
  { name: 'Doctor', offset: [-0.15, 0, -1.35], rings: 4 },
  { name: 'Specialization', offset: [1.15, 0, -1.15], rings: 3 },
  { name: 'Availability(slot)', offset: [0.05, 0, 0.05], rings: 5 },
  { name: 'Appointment', offset: [-1.25, 0, 0.25], rings: 4 },
  { name: 'Payment', offset: [-1.1, 0, 1.45], rings: 3 },
  { name: 'Review', offset: [1.2, 0, 0.65], rings: 3 },
];

const ER_LINKS: Array<{ from: string; to: string }> = [
  { from: 'Specialization', to: 'Doctor' },
  { from: 'Doctor', to: 'Availability(slot)' },
  { from: 'Patient', to: 'Appointment' },
  { from: 'Availability(slot)', to: 'Appointment' },
  { from: 'Appointment', to: 'Payment' },
  { from: 'Doctor', to: 'Review' },
];

export function DataEntities() {
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const activeTableFocus = useSimulationStore((s) => s.activeTableFocus);
  const setActiveTableFocus = useSimulationStore((s) => s.setActiveTableFocus);
  const setInspectorTab = useSimulationStore((s) => s.setInspectorTab);
  const selectNode = useSimulationStore((s) => s.selectNode);
  const setHoverEntity = useSimulationStore((s) => s.setHoverEntity);

  const activeEvent = events[currentStep];
  const backupRef = useRef<THREE.Group | null>(null);

  // Determine slot #42 ring status from live simulation dbSnapshot
  const slot42 = activeEvent?.dbSnapshot.availability.find((s) => s.id === 42);
  const isClaimingNow =
    activeEvent?.label.includes('HOLD') ||
    activeEvent?.label.includes('TX') ||
    activeEvent?.label.includes('ROW=1');
  const isRollback =
    activeEvent?.label.includes('ROLLBACK') || activeEvent?.label.includes('ROW=0');

  const slotRingMat = isRollback
    ? clayCoral
    : isClaimingNow
      ? clayYellow
      : slot42?.status === 'booked'
        ? clayMint
        : clayBone;

  useFrame(({ clock }) => {
    if (backupRef.current) {
      backupRef.current.position.y = Math.sin(clock.getElapsedTime() * 1.4) * 0.08;
    }
  });

  const linkPoints = useMemo(() => {
    return ER_LINKS.map((link) => {
      const a = ER_STACKS.find((s) => s.name === link.from)!;
      const b = ER_STACKS.find((s) => s.name === link.to)!;
      return {
        key: `${link.from}-${link.to}`,
        pts: [
          [a.offset[0], 0.08, a.offset[2]] as [number, number, number],
          [b.offset[0], 0.08, b.offset[2]] as [number, number, number],
        ],
      };
    });
  }, []);

  return (
    <group>
      {/* Relational DB: 7 cylinder stacks + ER relationship lines */}
      <EntityWrapper
        nodeId="db-primary"
        label="Relational DB Vault (7 Tables)"
        position={NODE_WORLD_POS['db-primary']}
        staggerIndex={11}
        onCustomClick={() => setInspectorTab('data')}
      >
        {/* Glowing 3D ER relationship lines */}
        {linkPoints.map((l) => (
          <Line
            key={l.key}
            points={l.pts}
            color="#F5C542"
            lineWidth={1.2}
            transparent
            opacity={0.55}
          />
        ))}

        {ER_STACKS.map((stack) => {
          const isFocused = activeTableFocus === stack.name;
          return (
            <group
              key={stack.name}
              position={stack.offset}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation();
                setHoverEntity('db-primary', `Table: ${stack.name}`);
              }}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation();
                setActiveTableFocus(stack.name);
                selectNode('db-primary');
                setInspectorTab('data');
              }}
            >
              {Array.from({ length: stack.rings }).map((_, rIdx) => {
                const isSlotRing = stack.name === 'Availability(slot)' && rIdx === 2;
                const mat = isSlotRing
                  ? slotRingMat
                  : isFocused
                    ? clayYellow
                    : rIdx % 2 === 0
                      ? clayCharcoal
                      : clayBone;
                return (
                  <mesh key={rIdx} position={[0, 0.12 + rIdx * 0.19, 0]} material={mat}>
                    <cylinderGeometry args={[0.36, 0.36, 0.14, 12]} />
                  </mesh>
                );
              })}
            </group>
          );
        })}
      </EntityWrapper>

      {/* Backups: Ghost/translucent duplicate stack */}
      <EntityWrapper
        nodeId="db-backups"
        label="Point-in-Time Backups"
        position={NODE_WORLD_POS['db-backups']}
        staggerIndex={12}
      >
        <group ref={backupRef}>
          {[0, 1, 2, 3].map((rIdx) => (
            <mesh key={rIdx} position={[0, 0.14 + rIdx * 0.2, 0]} material={ghostBackupMat}>
              <cylinderGeometry args={[0.42, 0.42, 0.14, 12]} />
            </mesh>
          ))}
        </group>
      </EntityWrapper>
    </group>
  );
}
