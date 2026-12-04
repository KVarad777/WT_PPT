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
  clayYellow,
  domeWireMat,
} from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

export function ExternalAndPlatform() {
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const activeEvent = events[currentStep];

  const radarRef = useRef<THREE.Group | null>(null);
  const arc1Ref = useRef<THREE.Mesh | null>(null);
  const arc2Ref = useRef<THREE.Mesh | null>(null);
  const vaultWheelRef = useRef<THREE.Group | null>(null);
  const dishRef = useRef<THREE.Group | null>(null);

  const isAlert =
    activeEvent?.status === 'err' ||
    (activeEvent?.httpStatus !== undefined && activeEvent.httpStatus >= 400);
  const isSecurityLit =
    activeEvent?.to === 'edge-tls' ||
    activeEvent?.to === 'edge-gateway' ||
    activeEvent?.to === 'api-express' ||
    activeEvent?.label.includes('requireLogin') ||
    activeEvent?.label.includes('TLS');

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (radarRef.current) {
      radarRef.current.rotation.y = t * 1.4;
    }
    if (arc1Ref.current) {
      const s = 0.6 + ((t * 0.9) % 1) * 1.2;
      arc1Ref.current.scale.setScalar(s);
    }
    if (arc2Ref.current) {
      const s = 0.6 + ((t * 0.9 + 0.5) % 1) * 1.2;
      arc2Ref.current.scale.setScalar(s);
    }
    if (vaultWheelRef.current) {
      vaultWheelRef.current.rotation.z = Math.sin(t * 0.7) * 0.45;
    }
    if (dishRef.current) {
      dishRef.current.rotation.y = Math.sin(t * 0.6) * 0.5;
    }

    domeWireMat.opacity = THREE.MathUtils.lerp(
      domeWireMat.opacity,
      isSecurityLit ? 0.34 : 0.08,
      0.12,
    );
  });

  return (
    <group>
      {/* SMS / Email Provider: Radio mast sending arcs */}
      <EntityWrapper
        nodeId="ext-comms"
        label="SMS / Email Radio Mast"
        position={NODE_WORLD_POS['ext-comms']}
        staggerIndex={13}
      >
        <mesh position={[0, 0.7, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.06, 0.18, 1.4, 8]} />
        </mesh>
        <mesh position={[0, 1.45, 0]} material={clayYellow}>
          <sphereGeometry args={[0.1, 8, 8]} />
        </mesh>
        <mesh
          ref={arc1Ref}
          position={[0, 1.45, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={clayYellow}
        >
          <torusGeometry args={[0.32, 0.02, 6, 16]} />
        </mesh>
        <mesh
          ref={arc2Ref}
          position={[0, 1.45, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={clayMint}
        >
          <torusGeometry args={[0.32, 0.02, 6, 16]} />
        </mesh>
      </EntityWrapper>

      {/* Payment Gateway: Bank-vault door */}
      <EntityWrapper
        nodeId="ext-payment"
        label="Payment Gateway Vault"
        position={NODE_WORLD_POS['ext-payment']}
        staggerIndex={14}
      >
        <mesh position={[0, 0.55, 0]} material={clayCharcoal}>
          <boxGeometry args={[1.05, 1.1, 0.36]} />
        </mesh>
        <group ref={vaultWheelRef} position={[0, 0.56, 0.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={clayBone}>
            <torusGeometry args={[0.28, 0.05, 8, 16]} />
          </mesh>
          <mesh material={clayYellow}>
            <boxGeometry args={[0.48, 0.06, 0.06]} />
          </mesh>
          <mesh material={clayYellow}>
            <boxGeometry args={[0.06, 0.48, 0.06]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Video-Call Service: Satellite dish */}
      <EntityWrapper
        nodeId="ext-video"
        label="Video-Call Satellite Dish"
        position={NODE_WORLD_POS['ext-video']}
        staggerIndex={15}
      >
        <mesh position={[0, 0.25, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.12, 0.22, 0.5, 8]} />
        </mesh>
        <group ref={dishRef} position={[0, 0.62, 0]}>
          <mesh rotation={[0.6, 0, 0]} material={clayBone}>
            <coneGeometry args={[0.44, 0.26, 12, 1, true]} />
          </mesh>
          <mesh position={[0, 0.16, 0.18]} material={clayYellow}>
            <sphereGeometry args={[0.07, 8, 8]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Monitoring & Logging Watchtower */}
      <EntityWrapper
        nodeId="plat-monitoring"
        label="Monitoring Radar Watchtower"
        position={NODE_WORLD_POS['plat-monitoring']}
        staggerIndex={16}
      >
        <mesh position={[0, 0.65, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.24, 0.36, 1.3, 8]} />
        </mesh>
        {/* Growing metric bars along base */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[-0.75 + i * 0.22, 0.18 + (i + (currentStep % 3)) * 0.07, 0.42]}
            material={i === 3 && isAlert ? clayCoral : clayMint}
          >
            <boxGeometry args={[0.12, 0.36 + (i + (currentStep % 3)) * 0.14, 0.12]} />
          </mesh>
        ))}

        {/* Rotating radar */}
        <group ref={radarRef} position={[0, 1.4, 0]}>
          <mesh rotation={[0, 0, 0.4]} material={clayBone}>
            <boxGeometry args={[0.56, 0.24, 0.08]} />
          </mesh>
        </group>

        {/* Alert beacon */}
        <mesh position={[0, 1.72, 0]} material={isAlert ? clayCoral : clayYellow}>
          <sphereGeometry args={[0.11, 8, 8]} />
        </mesh>
      </EntityWrapper>

      {/* Security Perimeter Dome Shell */}
      <EntityWrapper
        nodeId="plat-security"
        label="Security Perimeter Dome (TLS + Auth)"
        position={[0.2, 0.1, -0.5]}
        staggerIndex={17}
      >
        <mesh material={domeWireMat}>
          <sphereGeometry args={[12.8, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
        </mesh>
      </EntityWrapper>
    </group>
  );
}
