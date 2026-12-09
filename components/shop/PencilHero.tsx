"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Trail } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { makeDiamondGeometry } from "@/lib/diamond";
import { PencilModel } from "@/components/museum/Pencil";

/** puntero normalizado (-1..1) y progreso del scroll del hero (0..1): los escribe StoreHome */
export const heroInput = { x: 0, y: 0, scroll: 0, kick: 0 };

function Scene() {
  const { viewport } = useThree();
  const g = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const shards = useRef<THREE.Group>(null);
  const gem = useMemo(makeDiamondGeometry, []);
  const hue = useRef(0.58);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const small = viewport.width < 7;
  const S = small ? 0.95 : 1.65;

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    heroInput.kick *= Math.exp(-2.4 * dt);
    if (g.current) {
      const tx = heroInput.x * (small ? 0.3 : 1.3) + (small ? 0 : 1.7);
      const ty = heroInput.y * 0.8 + 0.25 + Math.sin(t * 0.9) * 0.1 - heroInput.scroll * 2.2;
      g.current.position.x += (tx - g.current.position.x) * Math.min(1, dt * 3);
      g.current.position.y += (ty - g.current.position.y) * Math.min(1, dt * 3);
      g.current.rotation.z += (-0.72 + heroInput.x * 0.28 - g.current.rotation.z) * Math.min(1, dt * 3);
      g.current.rotation.x += (-heroInput.y * 0.35 + heroInput.scroll * 1.1 - g.current.rotation.x) * Math.min(1, dt * 3);
    }
    if (spin.current) spin.current.rotation.y += dt * (0.55 + heroInput.kick * 9);
    if (shards.current) shards.current.rotation.y -= dt * 0.12;
    hue.current = (hue.current + dt * 0.04) % 1;
    if (glowMat.current) glowMat.current.color.setHSL(hue.current, 1, 0.6).multiplyScalar(1.6);
  });

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#dbe9ff" />
      <directionalLight position={[-5, -2, 3]} intensity={1.1} color="#5a8dff" />
      <pointLight position={[0, 0, 4]} intensity={18} color="#7fb8ff" distance={14} />

      <group ref={g} scale={S} position={[small ? 0 : 1.7, 0.25, 0]}>
        <group ref={spin}>
          <PencilModel />
        </group>
        {/* estela luminosa de la punta (en el mundo, no gira con el lápiz) */}
        <Trail width={2.4} length={9} color="#8fc0ff" decay={1.6} attenuation={(w) => w * w}>
          <mesh position={[0, 2.02, 0]}>
            <sphereGeometry args={[0.01, 6, 6]} />
            <meshBasicMaterial ref={glowMat} color="#8fc0ff" />
          </mesh>
        </Trail>
      </group>

      {/* diamantes a la deriva */}
      <group ref={shards}>
        {[
          [-4.2, 1.8, -1, 0.22],
          [3.6, -1.6, -1.5, 0.3],
          [-2.2, -2.2, 0.5, 0.16],
          [5.2, 2.2, -2, 0.2],
          [-5.4, -0.6, -2, 0.26],
        ].map(([x, y, z, s], i) => (
          <mesh key={i} geometry={gem} position={[x, y, z]} scale={s} rotation={[0.4, i, 0.2]}>
            <meshPhysicalMaterial color="#cfe3ff" metalness={0.3} roughness={0.06} emissive="#2a62c8" emissiveIntensity={0.7} transparent opacity={0.8} flatShading />
          </mesh>
        ))}
      </group>
      <Sparkles count={small ? 40 : 90} scale={[14, 8, 5]} size={3.2} speed={0.35} opacity={0.9} color="#bfdcff" />
    </>
  );
}

/** Escena 3D del hero: un lápiz gigante que sigue al puntero y deja una estela. */
export default function PencilHero() {
  return (
    <Canvas dpr={[1, 1.7]} camera={{ position: [0, 0, 9], fov: 32 }} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Scene />
    </Canvas>
  );
}
