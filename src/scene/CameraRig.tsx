import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useSimulationStore } from '../engine/useSimulationStore';
import { DISTRICT_SLABS, NODE_WORLD_POS } from './worldLayout';

interface CameraRigProps {
  regionSize: { width: number; height: number };
}

export function CameraRig({ regionSize }: CameraRigProps) {
  const { camera, pointer } = useThree();
  const activeDistrict = useSimulationStore((s) => s.activeDistrict);
  const freeExplore = useSimulationStore((s) => s.freeExplore);
  const followPacket = useSimulationStore((s) => s.followPacket);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const events = useSimulationStore((s) => s.events);
  const currentStep = useSimulationStore((s) => s.currentStep);
  const packetProgress = useSimulationStore((s) => s.packetProgress);

  const desiredPos = useRef(new THREE.Vector3(0.4, 17.5, 25.5));
  const desiredTarget = useRef(new THREE.Vector3(0.2, 0.4, 0.2));
  const currentLookAt = useRef(new THREE.Vector3(0.2, 0.4, 0.2));

  useEffect(() => {
    camera.position.set(0.4, 17.5, 25.5);
    camera.lookAt(0.2, 0.4, 0.2);
  }, [camera]);

  useFrame((_, rawDelta) => {
    if (freeExplore) return;

    const delta = Math.min(0.05, rawDelta);
    const activeEvent = events[currentStep];
    const width = Math.max(240, regionSize.width);
    const height = Math.max(200, regionSize.height);
    const aspect = width / height;

    const fovV = THREE.MathUtils.degToRad(36);
    const tanHalfV = Math.tan(fovV / 2);
    const tanHalfH = tanHalfV * aspect;

    if (followPacket && activeEvent) {
      const a = NODE_WORLD_POS[activeEvent.from];
      const b = NODE_WORLD_POS[activeEvent.to];
      const px = THREE.MathUtils.lerp(a[0], b[0], packetProgress);
      const pz = THREE.MathUtils.lerp(a[2], b[2], packetProgress);

      const boxW = Math.max(6.2, Math.abs(a[0] - b[0]) + 4.5);
      const boxD = Math.max(5.5, Math.abs(a[2] - b[2]) + 4.5);
      const dist = Math.max(boxW / (2 * tanHalfH), boxD / (2 * tanHalfV)) * 1.12;

      desiredTarget.current.set(px, 0.7, pz);
      desiredPos.current.set(px + dist * 0.16, dist * 0.62, pz + dist * 0.76);
    } else {
      // Bounding box of active district + active packet path, fitted with 12% margins
      let minX = -11.4;
      let maxX = 11.4;
      let minZ = -7.0;
      let maxZ = 7.5;

      if (activeDistrict !== 'overview') {
        const slab = DISTRICT_SLABS.find((s) => s.id === activeDistrict);
        if (slab) {
          minX = slab.center[0] - slab.size[0] / 2 - 1.2;
          maxX = slab.center[0] + slab.size[0] / 2 + 1.2;
          minZ = slab.center[2] - slab.size[2] / 2 - 1.2;
          maxZ = slab.center[2] + slab.size[2] / 2 + 1.2;
        }
      }

      if (isPlaying && activeEvent) {
        const a = NODE_WORLD_POS[activeEvent.from];
        const b = NODE_WORLD_POS[activeEvent.to];
        minX = Math.min(minX, a[0] - 1.5, b[0] - 1.5);
        maxX = Math.max(maxX, a[0] + 1.5, b[0] + 1.5);
        minZ = Math.min(minZ, a[2] - 1.5, b[2] - 1.5);
        maxZ = Math.max(maxZ, a[2] + 1.5, b[2] + 1.5);
      }

      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const spanX = maxX - minX;
      const spanZ = maxZ - minZ;

      const dist = Math.max(spanX / (2 * tanHalfH), (spanZ * 0.92) / (2 * tanHalfV)) * 1.12;
      const clampedDist = Math.max(11, Math.min(44, dist));

      desiredTarget.current.set(cx, 0.5, cz);
      desiredPos.current.set(
        cx + clampedDist * 0.06 + pointer.x * 0.35,
        clampedDist * 0.62 + pointer.y * 0.2,
        cz + clampedDist * 0.84,
      );
    }

    // 400ms refit ease
    const factor = 1 - Math.exp(-7.5 * delta);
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
      maxDistance={42}
      maxPolarAngle={Math.PI / 2.25}
      minPolarAngle={0.22}
    />
  );
}
