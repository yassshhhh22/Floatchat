import React, { useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';

function EarthModel(props) {
  const meshRef = useRef();
  const { scene } = useGLTF('../assets/scene.gltf');

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.002;
    }
  });

  return <primitive ref={meshRef} object={scene} scale={2.5} {...props} />;
}

export default function EarthSplashScreen() {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      background: '#000010'
    }}>
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} />
        <Suspense fallback={null}>
          <EarthModel />
        </Suspense>
      </Canvas>
    </div>
  );
}