import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../../engine/useSimulationStore';
import { CAMERA_PRESETS, NODE_WORLD_POS } from './worldLayout';

export function CameraRig() {
  const { camera, pointer } = useThree();
  const activeDistrict = useSimulationStore((s) => s.activeDistrict);
  const freeExplore = useSimulationStore((s) => s.freeExplore);
  const followPacket = useSimulationStore((s) => s.followPacket);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));

  useEffect(() => {
    camera.position.set(...CAMERA_PRESETS.overview.position);
    camera.lookAt(...CAMERA_PRESETS.overview.target);
  }, [camera]);

  useFrame((_, rawDelta) => {
    if (freeExplore) return;

    const delta = Math.min(0.05, rawDelta);
    const activeEvent = events[currentStep];

    if (followPacket && activeEvent) {
      const nodePos = NODE_WORLD_POS[activeEvent.to];
      desiredPos.current.set(nodePos[0] + 3.2, 6.2, nodePos[2] + 7.2);
      desiredTarget.current.set(nodePos[0], 0.8, nodePos[2]);
    } else {
      const preset = CAMERA_PRESETS[activeDistrict];
      // Subtle mouse parallax while keeping framing grounded
      desiredPos.current.set(
        preset.position[0] + pointer.x * 0.65,
        preset.position[1] + pointer.y * 0.35,
        preset.position[2],
      );
      desiredTarget.current.set(preset.target[0], preset.target[1], preset.target[2]);
    }

    // Smooth exponential damping matching ~700ms ease feel
    const factor = 1 - Math.exp(-5.4 * delta);
    camera.position.lerp(desiredPos.current, factor);
    currentLookAt.current.lerp(desiredTarget.current, factor);
    camera.lookAt(currentLookAt.current);
  });

  if (!freeExplore) return null;

  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={32}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={0.22}
    />
  );
}
