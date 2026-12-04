import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DISTRICT_SLABS, type DistrictSlabDef } from './worldLayout';
import { clayInk, claySlabTop, edgeLineBone } from './sharedMaterials';

function InstancedDotGrid() {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const cols = 34;
  const rows = 26;
  const count = cols * rows;

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    let idx = 0;
    for (let x = 0; x < cols; x++) {
      for (let z = 0; z < rows; z++) {
        const px = (x - cols / 2) * 1.15;
        const pz = (z - rows / 2) * 1.15;
        dummy.position.set(px, 0.005, pz);
        dummy.rotation.x = -Math.PI / 2;
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled>
      <circleGeometry args={[0.028, 6]} />
      <meshBasicMaterial color="#EDE7DB" transparent opacity={0.06} depthWrite={false} />
    </instancedMesh>
  );
}

function DistrictSlab({ slab, index }: { slab: DistrictSlabDef; index: number }) {
  const groupRef = useRef<THREE.Group | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const edgeGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(slab.size[0], slab.size[1], slab.size[2]);
    return new THREE.EdgesGeometry(box);
  }, [slab.size]);

  useFrame(({ clock }) => {
    const grp = groupRef.current;
    if (!grp) return;
    if (startTimeRef.current === null) {
      startTimeRef.current = clock.getElapsedTime();
    }
    const elapsed = clock.getElapsedTime() - startTimeRef.current;
    const delay = index * 0.12;
    const t = Math.max(0, Math.min(1, (elapsed - delay) / 0.7));
    const eased = 1 - Math.pow(1 - t, 3);
    grp.position.y = -0.65 + eased * 0.65;
    grp.scale.setScalar(0.94 + eased * 0.06);
  });

  return (
    <group ref={groupRef}>
      <mesh position={slab.center} material={claySlabTop}>
        <boxGeometry args={slab.size} />
      </mesh>
      <lineSegments position={slab.center} geometry={edgeGeo} material={edgeLineBone} />
    </group>
  );
}

export function GroundAndPlatforms() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={clayInk}>
        <planeGeometry args={[120, 120]} />
      </mesh>

      <InstancedDotGrid />

      {DISTRICT_SLABS.map((slab, idx) => (
        <DistrictSlab key={slab.id} slab={slab} index={idx} />
      ))}
    </group>
  );
}
