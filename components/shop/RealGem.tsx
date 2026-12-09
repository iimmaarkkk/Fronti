"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshTransmissionMaterial, Sparkles } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { makeBrilliantGeometry } from "@/lib/diamond";

function Gem() {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => makeBrilliantGeometry(8), []);
  const bg = useMemo(() => new THREE.Color("#2552b8"), []);
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.55;
      ref.current.rotation.z = Math.sin(performance.now() / 1800) * 0.06;
    }
  });
  return (
    <mesh ref={ref} geometry={geo} rotation-x={0.1} scale={1.0}>
      <MeshTransmissionMaterial
        background={bg}
        transmission={1}
        thickness={1.3}
        roughness={0}
        ior={2.4}
        chromaticAberration={0.9}
        anisotropicBlur={0.1}
        distortion={0.15}
        distortionScale={0.3}
        temporalDistortion={0.05}
        backside
        backsideThickness={1.2}
        samples={3}
        resolution={192}
        color="#d9ecff"
        attenuationColor="#b5d6ff"
        attenuationDistance={5}
        envMapIntensity={3}
        flatShading
      />
    </mesh>
  );
}

/** Diamante 3D de verdad: talla brillante con facetas, refracción con dispersión cromática y un entorno de luces tipo estudio de joyería. */
export default function RealGem({ size = 170 }: { size?: number }) {
  return (
    <div aria-hidden style={{ width: size, height: size }} className="relative">
      <Canvas dpr={[1, 1.25]} camera={{ position: [0, 0.2, 4.0], fov: 30 }} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} style={{ background: "transparent" }}>
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={6} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={4} position={[-5, 1.5, 1]} rotation-y={Math.PI / 2} scale={[6, 1.2, 1]} color="#cfe6ff" />
          <Lightformer form="rect" intensity={4} position={[5, 1, -1]} rotation-y={-Math.PI / 2} scale={[6, 1.2, 1]} color="#ffe9c7" />
          <Lightformer form="ring" intensity={5} position={[0, 2, -5]} scale={3} color="#9cc8ff" />
          <Lightformer form="rect" intensity={3} position={[0, -3, 3]} rotation-x={-Math.PI / 2} scale={[6, 2, 1]} color="#6aa4f0" />
          <Lightformer form="circle" intensity={8} position={[2.5, 3, 3]} scale={0.8} color="#ffffff" />
          <Lightformer form="circle" intensity={8} position={[-3, 2.5, 2]} scale={0.6} color="#ffffff" />
        </Environment>
        <Gem />
        <Sparkles count={14} scale={[2.6, 2.6, 2.6]} size={3} speed={0.35} opacity={0.9} color="#e6f2ff" />
      </Canvas>
    </div>
  );
}
