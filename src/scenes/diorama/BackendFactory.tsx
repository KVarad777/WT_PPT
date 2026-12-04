import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EntityWrapper } from './EntityWrapper';
import { NODE_WORLD_POS } from './worldLayout';
import {
  clayBone,
  clayCharcoal,
  clayCoral,
  clayMint,
  clayMuted,
  clayYellow,
} from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

const CONVEYOR_GATES = ['jsonParser', 'requireLogin', 'validate', 'handler'] as const;

export function BackendFactory() {
  const scenarioId = useSimulationStore((s) => s.scenarioId);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const faults = useSimulationStore((s) => s.faults);

  const activeEvent = events[currentStep];

  const magnifierRef = useRef<THREE.Group | null>(null);
  const robotArmRef = useRef<THREE.Group | null>(null);
  const bellRef = useRef<THREE.Group | null>(null);

  const isBookingActive =
    activeEvent?.to === 'mod-appointment' ||
    activeEvent?.from === 'mod-appointment' ||
    activeEvent?.label.includes('TX');
  const isNotifyActive =
    activeEvent?.to === 'mod-notification' || activeEvent?.from === 'mod-notification';
  const paymentNeeded =
    scenarioId === 'S5' || faults.paymentFails || activeEvent?.to === 'mod-payment';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (magnifierRef.current) {
      magnifierRef.current.rotation.y = Math.sin(t * 1.1) * 0.4;
    }
    if (robotArmRef.current) {
      robotArmRef.current.rotation.z = isBookingActive
        ? -0.45 + Math.sin(t * 8) * 0.25
        : -0.15 + Math.sin(t * 1.5) * 0.08;
    }
    if (bellRef.current) {
      bellRef.current.rotation.z = isNotifyActive ? Math.sin(t * 14) * 0.28 : 0;
    }
  });

  // Determine middleware gate lamp states
  const failedAt401 = activeEvent?.httpStatus === 401;
  const failedAt400 = activeEvent?.httpStatus === 400;

  return (
    <group>
      {/* Express Router + Literal 4-Gate Middleware Conveyor */}
      <EntityWrapper
        nodeId="api-express"
        label="Express Router + 4-Gate Conveyor"
        position={NODE_WORLD_POS['api-express']}
        staggerIndex={6}
      >
        {/* Conveyor belt base */}
        <mesh position={[0.45, 0.1, 0]} material={clayCharcoal}>
          <boxGeometry args={[2.5, 0.18, 0.72]} />
        </mesh>
        {/* Branching rail tracks */}
        <mesh position={[1.45, 0.08, -0.35]} rotation={[0, -0.35, 0]} material={clayBone}>
          <boxGeometry args={[1.2, 0.05, 0.12]} />
        </mesh>
        <mesh position={[1.45, 0.08, 0.35]} rotation={[0, 0.35, 0]} material={clayBone}>
          <boxGeometry args={[1.2, 0.05, 0.12]} />
        </mesh>

        {/* 4 Middleware Gates in order */}
        {CONVEYOR_GATES.map((gate, i) => {
          const gx = -0.5 + i * 0.64;
          const isGateErr = (i === 1 && failedAt401) || (i === 2 && failedAt400);
          const isGateActive =
            activeEvent?.to === 'api-express' ||
            activeEvent?.label.toLowerCase().includes(gate.slice(0, 4).toLowerCase());
          const lampMat = isGateErr
            ? clayCoral
            : isGateActive || (activeEvent?.status === 'ok' && i <= 3)
              ? clayMint
              : clayYellow;

          return (
            <group key={gate} position={[gx, 0.2, 0]}>
              <mesh position={[0, 0.28, -0.28]} material={clayBone}>
                <boxGeometry args={[0.08, 0.56, 0.08]} />
              </mesh>
              <mesh position={[0, 0.28, 0.28]} material={clayBone}>
                <boxGeometry args={[0.08, 0.56, 0.08]} />
              </mesh>
              <mesh position={[0, 0.56, 0]} material={clayCharcoal}>
                <boxGeometry args={[0.12, 0.1, 0.68]} />
              </mesh>
              {/* Gate indicator lamp */}
              <mesh position={[0, 0.65, 0]} material={lampMat}>
                <sphereGeometry args={[0.075, 8, 8]} />
              </mesh>
            </group>
          );
        })}
      </EntityWrapper>

      {/* Doctor Search Module: Magnifier-arm */}
      <EntityWrapper
        nodeId="mod-search"
        label="Doctor Search Module"
        position={NODE_WORLD_POS['mod-search']}
        staggerIndex={7}
      >
        <mesh position={[0, 0.14, 0]} material={clayCharcoal}>
          <boxGeometry args={[0.9, 0.28, 0.9]} />
        </mesh>
        <group ref={magnifierRef} position={[0, 0.35, 0]}>
          <mesh position={[0, 0.24, 0]} material={clayBone}>
            <cylinderGeometry args={[0.06, 0.08, 0.48, 8]} />
          </mesh>
          <mesh position={[0.25, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} material={clayBone}>
            <cylinderGeometry args={[0.04, 0.04, 0.5, 8]} />
          </mesh>
          <mesh position={[0.52, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]} material={clayYellow}>
            <torusGeometry args={[0.2, 0.045, 8, 16]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Appointment Module: Stamping press + articulated robot arm */}
      <EntityWrapper
        nodeId="mod-appointment"
        label="Appointment Stamping Press"
        position={NODE_WORLD_POS['mod-appointment']}
        staggerIndex={8}
      >
        {/* Press anvil base */}
        <mesh position={[0, 0.16, 0]} material={clayCharcoal}>
          <boxGeometry args={[1.25, 0.32, 1.05]} />
        </mesh>
        <mesh position={[-0.45, 0.62, 0]} material={clayBone}>
          <boxGeometry args={[0.18, 0.8, 0.2]} />
        </mesh>
        <mesh position={[0, 1.0, 0]} material={clayCharcoal}>
          <boxGeometry args={[1.1, 0.18, 0.46]} />
        </mesh>

        {/* Articulated robot arm */}
        <group ref={robotArmRef} position={[0.2, 0.85, 0.32]}>
          <mesh position={[0, -0.22, 0]} material={clayYellow}>
            <boxGeometry args={[0.16, 0.48, 0.16]} />
          </mesh>
          <mesh position={[0, -0.46, 0]} material={isBookingActive ? clayMint : clayBone}>
            <cylinderGeometry args={[0.22, 0.24, 0.12, 10]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Payment Module: Coin-slot kiosk (dimmed unless needed) */}
      <EntityWrapper
        nodeId="mod-payment"
        label="Payment Kiosk Module"
        position={NODE_WORLD_POS['mod-payment']}
        staggerIndex={9}
      >
        <group scale={paymentNeeded ? 1 : 0.94}>
          <mesh position={[0, 0.48, 0]} material={paymentNeeded ? clayCharcoal : clayMuted}>
            <boxGeometry args={[0.72, 0.96, 0.56]} />
          </mesh>
          <mesh position={[0, 0.68, 0.29]} material={paymentNeeded ? clayYellow : clayMuted}>
            <boxGeometry args={[0.42, 0.22, 0.04]} />
          </mesh>
          {/* Coin slot */}
          <mesh position={[0.16, 0.42, 0.29]} material={clayBone}>
            <boxGeometry args={[0.05, 0.18, 0.04]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Notification Module: Bell tower / mail chute */}
      <EntityWrapper
        nodeId="mod-notification"
        label="Notification Bell Tower"
        position={NODE_WORLD_POS['mod-notification']}
        staggerIndex={10}
      >
        <mesh position={[0, 0.45, 0]} material={clayCharcoal}>
          <boxGeometry args={[0.66, 0.9, 0.66]} />
        </mesh>
        <group ref={bellRef} position={[0, 1.06, 0]}>
          <mesh material={isNotifyActive ? clayMint : clayYellow}>
            <coneGeometry args={[0.28, 0.38, 10]} />
          </mesh>
        </group>
      </EntityWrapper>
    </group>
  );
}
