import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../../engine/useSimulationStore';
import { CAMERA_PRESETS, NODE_WORLD_POS } from './worldLayout';

export function CameraRig() {
  const { camera, pointer, size } = useThree();
  const activeDistrict = useSimulationStore((s) => s.activeDistrict);
  const freeExplore = useSimulationStore((s) => s.freeExplore);
  const followPacket = useSimulationStore((s) => s.followPacket);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const packetProgress = useSimulationStore((s) => s.packetProgress);

  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const currentLookAt = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const scratchVec = useRef(new THREE.Vector3());

  useEffect(() => {
    camera.position.set(...CAMERA_PRESETS.overview.position);
    camera.lookAt(...CAMERA_PRESETS.overview.target);
  }, [camera]);

  useFrame((_, rawDelta) => {
    if (freeExplore) return;

    const delta = Math.min(0.05, rawDelta);
    const activeEvent = events[currentStep];

    // Gentle aspect autofit so 1366x768 and 1920x1080 both fit all districts with margins
    const aspect = size.width / Math.max(1, size.height);
    const aspectScale = aspect < 1.5 ? 1.18 : aspect < 1.7 ? 1.08 : 1.0;

    if (followPacket && activeEvent) {
      const fromPos = NODE_WORLD_POS[activeEvent.from];
      const toPos = NODE_WORLD_POS[activeEvent.to];
      const px = THREE.MathUtils.lerp(fromPos[0], toPos[0], packetProgress);
      const pz = THREE.MathUtils.lerp(fromPos[2], toPos[2], packetProgress);
      desiredPos.current.set(px + 3.8, 7.6 * aspectScale, pz + 9.8 * aspectScale);
      desiredTarget.current.set(px, 0.7, pz);
    } else {
      const preset = CAMERA_PRESETS[activeDistrict];
      desiredPos.current.set(
        preset.position[0] * aspectScale + pointer.x * 0.5,
        preset.position[1] * aspectScale + pointer.y * 0.25,
        preset.position[2] * aspectScale,
      );
      desiredTarget.current.set(preset.target[0], preset.target[1], preset.target[2]);

      // Keep active packet inside central 60% of viewport during playback
      if (isPlaying && activeEvent) {
        const fromPos = NODE_WORLD_POS[activeEvent.from];
        const toPos = NODE_WORLD_POS[activeEvent.to];
        const px = THREE.MathUtils.lerp(fromPos[0], toPos[0], packetProgress);
        const pz = THREE.MathUtils.lerp(fromPos[2], toPos[2], packetProgress);
        scratchVec.current.set(px, 0.7, pz).project(camera);
        if (Math.abs(scratchVec.current.x) > 0.3 || Math.abs(scratchVec.current.y) > 0.3) {
          desiredTarget.current.lerp(new THREE.Vector3(px, 0.6, pz), 0.38);
        }
      }
    }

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
      maxDistance={36}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={0.22}
    />
  );
}
