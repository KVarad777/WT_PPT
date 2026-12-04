import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EntityWrapper } from './EntityWrapper';
import { NODE_WORLD_POS } from './worldLayout';
import { clayBone, clayCharcoal, clayMint, clayYellow } from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

export function EdgeEntities() {
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const faults = useSimulationStore((s) => s.faults);
  const activeEvent = events[currentStep];

  const lbDrumRef = useRef<THREE.Group | null>(null);
  const tlsRingRef = useRef<THREE.Mesh | null>(null);
  const scanBeamRef = useRef<THREE.Mesh | null>(null);

  const tlsActive = activeEvent?.to === 'edge-tls' || activeEvent?.from === 'edge-tls';
  const cacheHitActive = faults.cacheHit || activeEvent?.to === 'edge-cache';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (lbDrumRef.current) {
      lbDrumRef.current.rotation.y = t * 0.8;
    }
    if (tlsRingRef.current) {
      tlsRingRef.current.rotation.z = t * (tlsActive ? 4.5 : 0.7);
      tlsRingRef.current.rotation.y = Math.sin(t * 0.6) * 0.25;
    }
    if (scanBeamRef.current) {
      scanBeamRef.current.position.y = 0.75 + Math.sin(t * 2.8) * 0.45;
    }
  });

  return (
    <group>
      {/* Load Balancer: Rotating splitter drum/turntable */}
      <EntityWrapper
        nodeId="edge-lb"
        label="Load Balancer"
        position={NODE_WORLD_POS['edge-lb']}
        staggerIndex={2}
      >
        <mesh position={[0, 0.14, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.62, 0.7, 0.28, 12]} />
        </mesh>
        <group ref={lbDrumRef} position={[0, 0.45, 0]}>
          <mesh material={clayBone}>
            <cylinderGeometry args={[0.38, 0.38, 0.3, 8]} />
          </mesh>
          {[0, 1, 2].map((lane) => (
            <mesh
              key={lane}
              position={[
                Math.cos((lane * Math.PI * 2) / 3) * 0.45,
                0,
                Math.sin((lane * Math.PI * 2) / 3) * 0.45,
              ]}
              rotation={[0, -(lane * Math.PI * 2) / 3, 0]}
              material={clayYellow}
            >
              <boxGeometry args={[0.34, 0.1, 0.12]} />
            </mesh>
          ))}
        </group>
      </EntityWrapper>

      {/* HTTPS/TLS: Ring-shaped vault gate */}
      <EntityWrapper
        nodeId="edge-tls"
        label="HTTPS / TLS Vault Gate"
        position={NODE_WORLD_POS['edge-tls']}
        staggerIndex={3}
      >
        <mesh position={[0, 0.12, 0]} material={clayCharcoal}>
          <boxGeometry args={[1.1, 0.24, 0.6]} />
        </mesh>
        <mesh ref={tlsRingRef} position={[0, 0.82, 0]} material={tlsActive ? clayMint : clayYellow}>
          <torusGeometry args={[0.56, 0.09, 8, 18]} />
        </mesh>
      </EntityWrapper>

      {/* Cache: Stack of glowing drums */}
      <EntityWrapper
        nodeId="edge-cache"
        label="Cache (Optional TTL)"
        position={NODE_WORLD_POS['edge-cache']}
        staggerIndex={4}
      >
        {[0, 1, 2].map((lvl) => (
          <group key={lvl} position={[0, 0.18 + lvl * 0.28, 0]}>
            <mesh material={clayCharcoal}>
              <cylinderGeometry args={[0.42, 0.42, 0.2, 10]} />
            </mesh>
            <mesh position={[0, 0.11, 0]} material={cacheHitActive ? clayMint : clayYellow}>
              <cylinderGeometry args={[0.43, 0.43, 0.04, 10]} />
            </mesh>
          </group>
        ))}
      </EntityWrapper>

      {/* API Gateway: Tall arch with scanner beam */}
      <EntityWrapper
        nodeId="edge-gateway"
        label="API Gateway Arch"
        position={NODE_WORLD_POS['edge-gateway']}
        staggerIndex={5}
      >
        <mesh position={[-0.5, 0.68, 0]} material={clayCharcoal}>
          <boxGeometry args={[0.2, 1.36, 0.34]} />
        </mesh>
        <mesh position={[0.5, 0.68, 0]} material={clayCharcoal}>
          <boxGeometry args={[0.2, 1.36, 0.34]} />
        </mesh>
        <mesh position={[0, 1.38, 0]} material={clayBone}>
          <boxGeometry args={[1.3, 0.22, 0.4]} />
        </mesh>
        {/* Scanner beam */}
        <mesh ref={scanBeamRef} position={[0, 0.75, 0]} material={clayYellow}>
          <boxGeometry args={[0.82, 0.04, 0.12]} />
        </mesh>
      </EntityWrapper>
    </group>
  );
}
