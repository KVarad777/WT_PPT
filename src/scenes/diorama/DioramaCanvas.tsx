import { useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, Outline, Selection, SMAA, Vignette } from '@react-three/postprocessing';
import { GroundAndPlatforms } from './GroundAndPlatforms';
import { CameraRig } from './CameraRig';

interface DioramaCanvasProps {
  children?: ReactNode;
}

export function DioramaCanvas({ children }: DioramaCanvasProps) {
  const [dpr, setDpr] = useState(1.5);

  return (
    <div className="canvas-stage">
      <Canvas
        dpr={dpr}
        camera={{ fov: 40, near: 0.1, far: 120, position: [0.5, 13.5, 19.5] }}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#0A0A0A']} />
        <fog attach="fog" args={['#0A0A0A', 24, 56]} />

        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.5)} />

        {/* Three-point lighting: warm key, dim fill, yellow rim */}
        <ambientLight intensity={0.42} color="#EDE7DB" />
        <directionalLight position={[12, 18, 10]} intensity={1.35} color="#FFF3D6" />
        <directionalLight position={[-14, 8, -8]} intensity={0.4} color="#A69F92" />
        <pointLight position={[0, 7, -10]} intensity={1.1} distance={28} color="#F5C542" />

        <Selection>
          <GroundAndPlatforms />
          {children}

          <EffectComposer autoClear={false} multisampling={0}>
            <Outline
              visibleEdgeColor={0xf5c542}
              hiddenEdgeColor={0xf5c542}
              edgeStrength={2.8}
              width={600}
              blur={false}
            />
            <Vignette eskil={false} offset={0.22} darkness={0.5} />
            <SMAA />
          </EffectComposer>
        </Selection>

        <CameraRig />
      </Canvas>
    </div>
  );
}

export default DioramaCanvas;
