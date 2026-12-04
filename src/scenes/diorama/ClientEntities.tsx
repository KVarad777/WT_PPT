import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { EntityWrapper } from './EntityWrapper';
import { NODE_WORLD_POS } from './worldLayout';
import { clayBone, clayCharcoal, clayCoral, clayMint } from './sharedMaterials';
import { useSimulationStore } from '../../engine/useSimulationStore';

function PatientFigure({
  position,
  mood,
  resultTag,
}: {
  position: [number, number, number];
  mood: 'idle' | 'happy' | 'slump';
  resultTag: { text: string; color: string } | null;
}) {
  const figRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Mesh | null>(null);

  useFrame(({ clock }) => {
    const grp = figRef.current;
    const head = headRef.current;
    if (!grp || !head) return;
    const t = clock.getElapsedTime();

    if (mood === 'happy') {
      grp.position.y = position[1] + Math.abs(Math.sin(t * 7)) * 0.28;
      head.position.y = 0.72;
      grp.rotation.x = 0;
    } else if (mood === 'slump') {
      grp.position.y = position[1] - 0.04;
      head.position.y = 0.64;
      grp.rotation.x = 0.24;
    } else {
      grp.position.y = position[1];
      head.position.y = 0.72;
      grp.rotation.x = THREE.MathUtils.lerp(grp.rotation.x, 0, 0.1);
    }
  });

  const bodyMat = mood === 'happy' ? clayMint : mood === 'slump' ? clayCoral : clayBone;

  return (
    <group ref={figRef} position={position}>
      <mesh position={[0, 0.36, 0]} material={bodyMat}>
        <capsuleGeometry args={[0.14, 0.28, 4, 8]} />
      </mesh>
      <mesh ref={headRef} position={[0, 0.72, 0]} material={clayBone}>
        <sphereGeometry args={[0.12, 10, 10]} />
      </mesh>
      {resultTag && (
        <Html
          position={[0, 1.15, 0]}
          center
          zIndexRange={[10, 15]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="scene-pill-tag" style={{ color: resultTag.color }}>
            {resultTag.text}
          </div>
        </Html>
      )}
    </group>
  );
}

export function ClientEntities() {
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const activeEvent = events[currentStep];

  const phoneRef = useRef<THREE.Group | null>(null);

  const isDesktopActive =
    activeEvent?.to === 'client-desktop' || activeEvent?.from === 'client-desktop';
  const isMobileActive =
    activeEvent?.to === 'client-mobile' || activeEvent?.from === 'client-mobile';

  // Animated canvas texture for desktop monitor
  const screenTexture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 160;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, tex };
  }, []);

  useEffect(() => {
    return () => {
      screenTexture?.tex.dispose();
    };
  }, [screenTexture]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (phoneRef.current) {
      phoneRef.current.rotation.y = isMobileActive ? Math.sin(t * 1.4) * 0.42 : 0.25;
      phoneRef.current.position.y = 0.72 + (isMobileActive ? Math.sin(t * 2.2) * 0.06 : 0);
    }

    if (screenTexture) {
      const ctx = screenTexture.canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0A0A0A';
        ctx.fillRect(0, 0, 256, 160);

        ctx.fillStyle = '#16130F';
        ctx.fillRect(16, 16, 224, 24);
        ctx.strokeStyle = isDesktopActive ? '#F5C542' : '#EDE7DB';
        ctx.lineWidth = 2;
        ctx.strokeRect(16, 16, 224, 24);

        ctx.fillStyle = '#EDE7DB';
        ctx.font = '12px monospace';
        ctx.fillText('q=Cardiology', 24, 32);

        const pulse = isDesktopActive ? Math.floor((t * 2) % 3) : 0;
        for (let i = 0; i < 3; i++) {
          const y = 52 + i * 32;
          ctx.fillStyle = i === pulse ? '#241F18' : '#16130F';
          ctx.fillRect(16, y, 224, 24);
          ctx.fillStyle = i === pulse ? '#6EE7B7' : '#6E685F';
          ctx.fillRect(22, y + 6, 8, 12);
          ctx.fillStyle = '#EDE7DB';
          ctx.fillText(`Dr. Slot #${41 + i}`, 38, y + 16);
        }
        screenTexture.tex.needsUpdate = true;
      }
    }
  });

  const patientAMood: 'idle' | 'happy' | 'slump' =
    activeEvent?.laneSummary?.laneA.status === 'ok' ||
    (activeEvent?.to === 'client-desktop' &&
      (activeEvent.httpStatus === 201 || activeEvent.httpStatus === 200))
      ? 'happy'
      : activeEvent?.to === 'client-desktop' && activeEvent.status === 'err'
        ? 'slump'
        : 'idle';

  const patientBMood: 'idle' | 'happy' | 'slump' =
    activeEvent?.laneSummary?.laneB.status === 'err' ||
    (activeEvent?.to === 'client-mobile' && activeEvent.status === 'err')
      ? 'slump'
      : activeEvent?.to === 'client-mobile' && activeEvent.httpStatus === 201
        ? 'happy'
        : 'idle';

  const patientATag = activeEvent?.laneSummary
    ? activeEvent.laneSummary.laneA.status === 'ok'
      ? { text: `A: ${activeEvent.laneSummary.laneA.detail}`, color: '#6EE7B7' }
      : null
    : patientAMood === 'happy'
      ? { text: `${activeEvent?.httpStatus ?? 201} OK`, color: '#6EE7B7' }
      : patientAMood === 'slump'
        ? { text: `${activeEvent?.httpStatus ?? 'ERR'}`, color: '#FF6B4A' }
        : null;

  const patientBTag = activeEvent?.laneSummary
    ? activeEvent.laneSummary.laneB.status === 'err'
      ? { text: `B: ${activeEvent.laneSummary.laneB.detail}`, color: '#FF6B4A' }
      : null
    : patientBMood === 'slump'
      ? { text: `${activeEvent?.httpStatus ?? 409}`, color: '#FF6B4A' }
      : null;

  return (
    <group>
      {/* Desktop Browser + Desk + Patient A */}
      <EntityWrapper
        nodeId="client-desktop"
        label="React Desktop Browser"
        platform="clients"
        position={NODE_WORLD_POS['client-desktop']}
        staggerIndex={0}
      >
        <mesh position={[0, 0.34, 0]} material={clayCharcoal}>
          <boxGeometry args={[1.3, 0.08, 0.78]} />
        </mesh>
        <mesh position={[-0.54, 0.16, -0.28]} material={clayCharcoal}>
          <boxGeometry args={[0.08, 0.32, 0.08]} />
        </mesh>
        <mesh position={[0.54, 0.16, -0.28]} material={clayCharcoal}>
          <boxGeometry args={[0.08, 0.32, 0.08]} />
        </mesh>
        <mesh position={[-0.54, 0.16, 0.28]} material={clayCharcoal}>
          <boxGeometry args={[0.08, 0.32, 0.08]} />
        </mesh>
        <mesh position={[0.54, 0.16, 0.28]} material={clayCharcoal}>
          <boxGeometry args={[0.08, 0.32, 0.08]} />
        </mesh>

        <mesh position={[0, 0.48, -0.1]} material={clayBone}>
          <boxGeometry args={[0.14, 0.2, 0.1]} />
        </mesh>
        <mesh position={[0, 0.78, -0.1]} material={clayCharcoal}>
          <boxGeometry args={[1.02, 0.64, 0.08]} />
        </mesh>
        {screenTexture && (
          <mesh position={[0, 0.78, -0.055]}>
            <planeGeometry args={[0.92, 0.54]} />
            <meshBasicMaterial map={screenTexture.tex} />
          </mesh>
        )}

        <PatientFigure position={[-0.85, 0, 0.45]} mood={patientAMood} resultTag={patientATag} />
      </EntityWrapper>

      {/* Floating Mobile Browser + Patient B */}
      <EntityWrapper
        nodeId="client-mobile"
        label="React Mobile Browser"
        platform="clients"
        position={NODE_WORLD_POS['client-mobile']}
        staggerIndex={1}
      >
        <mesh position={[0, 0.05, 0]} material={clayCharcoal}>
          <cylinderGeometry args={[0.42, 0.48, 0.1, 12]} />
        </mesh>

        <group ref={phoneRef} position={[0, 0.72, 0]}>
          <mesh material={clayCharcoal}>
            <boxGeometry args={[0.46, 0.86, 0.07]} />
          </mesh>
          <mesh position={[0, 0, 0.04]} material={clayBone}>
            <planeGeometry args={[0.38, 0.72]} />
          </mesh>
        </group>

        <PatientFigure position={[0.72, 0, 0.25]} mood={patientBMood} resultTag={patientBTag} />
      </EntityWrapper>
    </group>
  );
}
