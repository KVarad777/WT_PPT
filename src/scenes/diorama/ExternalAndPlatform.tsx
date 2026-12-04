import { useEffect, useRef, type ComponentRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { EntityWrapper } from './EntityWrapper';
import { NODE_WORLD_POS } from './worldLayout';
import { clayBone, clayCharcoal, clayCoral, clayMint } from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

// Low-profile ground perimeter rectangle (bone colour, flat on ground plane)
const PERIMETER_POINTS: Array<[number, number, number]> = [
  [-6.9, 0.025, -6.9],
  [5.3, 0.025, -6.9],
  [5.3, 0.025, 4.6],
  [-6.9, 0.025, 4.6],
  [-6.9, 0.025, -6.9],
];

export function ExternalAndPlatform() {
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const activeDistrict = useSimulationStore((s) => s.activeDistrict);
  const activeEvent = events[currentStep];

  const radarRef = useRef<THREE.Group | null>(null);
  const arc1Ref = useRef<THREE.Mesh | null>(null);
  const arc2Ref = useRef<THREE.Mesh | null>(null);
  const vaultWheelRef = useRef<THREE.Group | null>(null);
  const dishRef = useRef<THREE.Group | null>(null);
  const pulseRingRef = useRef<THREE.Mesh | null>(null);
  const shieldSweepRef = useRef<THREE.Mesh | null>(null);
  const perimeterLineRef = useRef<ComponentRef<typeof Line> | null>(null);

  const secPulseStartRef = useRef<number | null>(null);
  const slide12StartRef = useRef<number | null>(null);

  const isAlert =
    activeEvent?.status === 'err' ||
    (activeEvent?.httpStatus !== undefined && activeEvent.httpStatus >= 400);

  const isSecurityStep =
    activeEvent?.to === 'edge-tls' ||
    activeEvent?.to === 'edge-gateway' ||
    activeEvent?.to === 'api-express' ||
    activeEvent?.label.includes('requireLogin') ||
    activeEvent?.label.includes('TLS');

  const isCommsActive = activeEvent?.to === 'ext-comms' || activeEvent?.from === 'ext-comms';
  const isPayActive = activeEvent?.to === 'ext-payment' || activeEvent?.from === 'ext-payment';
  const isVideoActive = activeEvent?.to === 'ext-video' || activeEvent?.from === 'ext-video';
  const isMonitoringActive = activeEvent?.to === 'plat-monitoring' || isAlert;

  // Trigger a single 600ms perimeter pulse when security is exercised
  useEffect(() => {
    if (isSecurityStep) {
      secPulseStartRef.current = performance.now();
    }
  }, [isSecurityStep, currentStep]);

  // Trigger 2s shield sweep ONLY when entering Security slide (Slide 12 -> platform)
  useEffect(() => {
    if (activeDistrict === 'platform') {
      slide12StartRef.current = performance.now();
    } else {
      slide12StartRef.current = null;
    }
  }, [activeDistrict]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Reduce idle motion on everything except active entities
    if (radarRef.current) {
      radarRef.current.rotation.y = t * (isMonitoringActive ? 1.8 : 0.25);
    }
    if (arc1Ref.current) {
      const s = isCommsActive ? 0.6 + ((t * 1.1) % 1) * 1.2 : 0.7;
      arc1Ref.current.scale.setScalar(s);
    }
    if (arc2Ref.current) {
      const s = isCommsActive ? 0.6 + ((t * 1.1 + 0.5) % 1) * 1.2 : 0.85;
      arc2Ref.current.scale.setScalar(s);
    }
    if (vaultWheelRef.current) {
      vaultWheelRef.current.rotation.z = isPayActive ? Math.sin(t * 2.5) * 0.6 : 0;
    }
    if (dishRef.current) {
      dishRef.current.rotation.y = isVideoActive ? Math.sin(t * 1.5) * 0.5 : 0.15;
    }

    // 600ms perimeter opacity pulse (0.25 -> 0.70 -> 0.25)
    let targetPerimOpacity = 0.25;
    if (secPulseStartRef.current !== null) {
      const elapsedMs = performance.now() - secPulseStartRef.current;
      if (elapsedMs < 600) {
        const u = elapsedMs / 600;
        targetPerimOpacity = 0.25 + Math.sin(u * Math.PI) * 0.45;
      } else {
        secPulseStartRef.current = null;
      }
    }
    if (perimeterLineRef.current?.material) {
      perimeterLineRef.current.material.opacity = targetPerimOpacity;
    }

    // Travelling pulse marker around the perimeter during the 600ms window
    if (pulseRingRef.current) {
      if (secPulseStartRef.current !== null) {
        const u = Math.min(1, (performance.now() - secPulseStartRef.current) / 600);
        const angle = u * Math.PI * 2;
        pulseRingRef.current.visible = true;
        pulseRingRef.current.position.set(
          -0.8 + Math.cos(angle) * 6.0,
          0.06,
          -1.15 + Math.sin(angle) * 5.6,
        );
      } else {
        pulseRingRef.current.visible = false;
      }
    }

    // Slide 12 only: faint shield sweeps up from ground and fades out after 2s
    if (shieldSweepRef.current) {
      if (slide12StartRef.current !== null) {
        const elapsedMs = performance.now() - slide12StartRef.current;
        if (elapsedMs < 2000) {
          const u = elapsedMs / 2000;
          shieldSweepRef.current.visible = true;
          shieldSweepRef.current.position.y = u * 1.8;
          const mat = shieldSweepRef.current.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.sin(u * Math.PI) * 0.22;
        } else {
          shieldSweepRef.current.visible = false;
        }
      } else {
        shieldSweepRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* SMS / Email Provider: Radio mast */}
      <EntityWrapper
        nodeId="ext-comms"
        label="SMS / Email Radio Mast"
        platform="external"
        position={NODE_WORLD_POS['ext-comms']}
        staggerIndex={13}
      >
        <mesh position={[0, 0.65, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.06, 0.16, 1.3, 8]} />
        </mesh>
        <mesh position={[0, 1.35, 0]} material={isCommsActive ? clayMint : clayBone}>
          <sphereGeometry args={[0.09, 8, 8]} />
        </mesh>
        <mesh
          ref={arc1Ref}
          position={[0, 1.35, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={isCommsActive ? clayMint : clayBone}
        >
          <torusGeometry args={[0.28, 0.018, 6, 16]} />
        </mesh>
        <mesh
          ref={arc2Ref}
          position={[0, 1.35, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={clayBone}
        >
          <torusGeometry args={[0.28, 0.016, 6, 16]} />
        </mesh>
      </EntityWrapper>

      {/* Payment Gateway: Bank-vault door */}
      <EntityWrapper
        nodeId="ext-payment"
        label="Payment Gateway Vault"
        platform="external"
        position={NODE_WORLD_POS['ext-payment']}
        staggerIndex={14}
      >
        <mesh position={[0, 0.52, 0]} material={clayCharcoal}>
          <boxGeometry args={[0.98, 1.04, 0.34]} />
        </mesh>
        <group ref={vaultWheelRef} position={[0, 0.54, 0.19]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={clayBone}>
            <torusGeometry args={[0.26, 0.045, 8, 16]} />
          </mesh>
          <mesh material={clayBone}>
            <boxGeometry args={[0.44, 0.05, 0.05]} />
          </mesh>
          <mesh material={clayBone}>
            <boxGeometry args={[0.05, 0.44, 0.05]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Video-Call Service: Satellite dish */}
      <EntityWrapper
        nodeId="ext-video"
        label="Video-Call Satellite Dish"
        platform="external"
        position={NODE_WORLD_POS['ext-video']}
        staggerIndex={15}
      >
        <mesh position={[0, 0.24, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.11, 0.2, 0.48, 8]} />
        </mesh>
        <group ref={dishRef} position={[0, 0.58, 0]}>
          <mesh rotation={[0.6, 0, 0]} material={clayBone}>
            <coneGeometry args={[0.4, 0.24, 12, 1, true]} />
          </mesh>
          <mesh position={[0, 0.15, 0.16]} material={clayBone}>
            <sphereGeometry args={[0.06, 8, 8]} />
          </mesh>
        </group>
      </EntityWrapper>

      {/* Monitoring & Logging Watchtower */}
      <EntityWrapper
        nodeId="plat-monitoring"
        label="Monitoring Radar Watchtower"
        platform="platform"
        position={NODE_WORLD_POS['plat-monitoring']}
        staggerIndex={16}
      >
        <mesh position={[0, 0.62, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.22, 0.34, 1.24, 8]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[-0.7 + i * 0.2, 0.16 + (i + (currentStep % 3)) * 0.06, 0.38]}
            material={i === 3 && isAlert ? clayCoral : clayBone}
          >
            <boxGeometry args={[0.11, 0.32 + (i + (currentStep % 3)) * 0.12, 0.11]} />
          </mesh>
        ))}

        <group ref={radarRef} position={[0, 1.32, 0]}>
          <mesh rotation={[0, 0, 0.4]} material={clayBone}>
            <boxGeometry args={[0.52, 0.22, 0.07]} />
          </mesh>
        </group>

        <mesh position={[0, 1.62, 0]} material={isAlert ? clayCoral : clayBone}>
          <sphereGeometry args={[0.09, 8, 8]} />
        </mesh>
      </EntityWrapper>

      {/* Low-profile Security Ground Perimeter (no dome, bone dashed line flat on ground) */}
      <Line
        ref={perimeterLineRef}
        points={PERIMETER_POINTS}
        color="#EDE7DB"
        lineWidth={1.2}
        dashed
        dashScale={2}
        dashSize={0.45}
        gapSize={0.3}
        transparent
        opacity={0.25}
      />

      {/* Single soft security pulse travelling around perimeter */}
      <mesh ref={pulseRingRef} visible={false}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshBasicMaterial color="#EDE7DB" transparent opacity={0.7} depthWrite={false} />
      </mesh>

      {/* Slide 12 ONLY: faint ground-up shield sweep that fades out after 2s */}
      <mesh ref={shieldSweepRef} position={[-0.8, 0, -1.15]} visible={false}>
        <cylinderGeometry args={[6.4, 6.4, 0.45, 32, 1, true]} />
        <meshBasicMaterial
          color="#EDE7DB"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
