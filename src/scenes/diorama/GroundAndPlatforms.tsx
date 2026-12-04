import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DISTRICT_SLABS, type DistrictSlabDef } from './worldLayout';
import { clayInk, claySlabTop, edgeLineYellow } from './sharedMaterials';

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
      <circleGeometry args={[0.032, 6]} />
      <meshBasicMaterial color="#EDE7DB" transparent opacity={0.14} />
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
    const delay = index * 0.14;
    const t = Math.max(0, Math.min(1, (elapsed - delay) / 0.75));
    // Cubic ease-out assembly rise
    const eased = 1 - Math.pow(1 - t, 3);
    grp.position.y = -0.8 + eased * 0.8;
    grp.scale.setScalar(0.92 + eased * 0.08);
  });

  return (
    <group ref={groupRef}>
      {/* Baked soft drop shadow disc underneath each slab */}
      <mesh
        position={[slab.center[0] + 0.18, 0.008, slab.center[2] + 0.22]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[slab.size[0] + 0.5, slab.size[2] + 0.5]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.55} />
      </mesh>

      <mesh position={slab.center} material={claySlabTop}>
        <boxGeometry args={slab.size} />
      </mesh>

      <lineSegments position={slab.center} geometry={edgeGeo} material={edgeLineYellow} />
    </group>
  );
}

export function GroundAndPlatforms() {
  return (
    <group>
      {/* Matte dark table ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={clayInk}>
        <planeGeometry args={[110, 110]} />
      </mesh>

      <InstancedDotGrid />

      {DISTRICT_SLABS.map((slab, idx) => (
        <DistrictSlab key={slab.id} slab={slab} index={idx} />
      ))}
    </group>
  );
}
