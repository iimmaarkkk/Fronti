"use client";

/* ---------------------------------------------------------------
   Portal de entrada a la tienda (como el vídeo de referencia):
   ENTER gigante en 3D delante de la fachada, palmeras, dos coches
   y un helicóptero en el tejado. Todo con formas procedurales ligeras.
---------------------------------------------------------------- */
import { Center, Text3D } from "@react-three/drei";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { SHOP_D } from "@/lib/museum";
import { stage } from "@/lib/stage";


/* ---------- ENTER ---------- */
function EnterLetters({ onEnter }: { onEnter: () => void }) {
  const g = useRef<THREE.Group>(null);
  const out = useRef(0);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#f4f8ff", metalness: 0.25, roughness: 0.14, clearcoat: 1, emissive: "#4a8cff", emissiveIntensity: 0.55, transparent: true }), []);
  useFrame((st, dt) => {
    const s = stage.get();
    const hold = s.freeze === 0 && s.intro === "shop" && s.phase === "intro";
    if (!g.current) return;
    if (hold) out.current = 0;
    else out.current = Math.min(1, out.current + dt * 2);
    const k = out.current;
    g.current.visible = k < 1 && s.intro === "shop" && s.phase === "intro";
    g.current.position.y = 1.7 + Math.sin(st.clock.elapsedTime * 1.2) * 0.05 + k * 0.8;
    g.current.scale.setScalar(1 + k * 0.35);
    mat.opacity = 1 - k;
    mat.emissiveIntensity = 0.45 + Math.sin(st.clock.elapsedTime * 2.4) * 0.2;
  });
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  return (
    <group ref={g} position={[0, 1.7, SHOP_D + 3.2]} visible={false} onClick={(e) => { e.stopPropagation(); onEnter(); }} onPointerOver={over} onPointerOut={() => (document.body.style.cursor = "")}>
      <Center>
        <Text3D font="/fonts/helvetiker_bold.typeface.json" size={1.55} height={0.42} curveSegments={5} bevelEnabled bevelSize={0.025} bevelThickness={0.05} bevelSegments={2} letterSpacing={0.16} material={mat}>
          ENTER
        </Text3D>
      </Center>
    </group>
  );
}

export function ShopGate({ onEnter }: { onEnter: () => void }) {
  return (
    <group>
      <Suspense fallback={null}>
        <EnterLetters onEnter={onEnter} />
      </Suspense>
    </group>
  );
}
