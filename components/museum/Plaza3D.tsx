"use client";

import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { makeDiamondGeometry } from "@/lib/diamond";
import { FACADE_Z, SHOP_X } from "@/lib/museum";
import { beam } from "./textures";
import type { ShopMats } from "./Shop3D";

export const PLAZA_C = { x: SHOP_X / 2 + 0.4, z: FACADE_Z + 17 };

function tiles() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b1528";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(150,190,255,${Math.random() * 0.04})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = "rgba(127,184,255,0.28)";
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 253, 253);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(36, 22);
  return t;
}

function Bench({ m, angle, r }: { m: ShopMats; angle: number; r: number }) {
  return (
    <group position={[Math.sin(angle) * r, 0, Math.cos(angle) * r]} rotation-y={angle + Math.PI}>
      <mesh position-y={0.46} material={m.steel}>
        <boxGeometry args={[2.3, 0.08, 0.55]} />
      </mesh>
      <mesh position={[0, 0.82, -0.26]} rotation-x={-0.12} material={m.steel}>
        <boxGeometry args={[2.3, 0.45, 0.06]} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 1.0, 0.23, 0]} material={m.chrome}>
          <boxGeometry args={[0.08, 0.46, 0.5]} />
        </mesh>
      ))}
      <mesh position={[0, 0.41, 0.26]} material={m.blueLine}>
        <boxGeometry args={[2.2, 0.012, 0.012]} />
      </mesh>
    </group>
  );
}

function Tree({ x, z, s = 1 }: { x: number; z: number; s?: number }) {
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh position-y={0.9}>
        <cylinderGeometry args={[0.12, 0.2, 1.8, 8]} />
        <meshStandardMaterial color="#1a1612" roughness={0.9} />
      </mesh>
      {[
        [0, 2.6, 0, 1.25],
        [0.5, 3.3, 0.2, 0.9],
        [-0.45, 3.1, -0.2, 0.95],
      ].map(([a, b, c, r], i) => (
        <mesh key={i} position={[a, b, c]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color="#12365a" emissive="#0b2a52" emissiveIntensity={0.55} roughness={0.8} flatShading />
        </mesh>
      ))}
      <mesh position-y={0.04} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.5, 1.15, 20]} />
        <meshStandardMaterial color="#0a1020" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Lamp({ m, x, z }: { m: ShopMats; x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={2} material={m.steel}>
        <cylinderGeometry args={[0.06, 0.09, 4, 8]} />
      </mesh>
      <mesh position-y={4.15}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color={[3, 3.4, 4]} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
        <planeGeometry args={[10, 10]} />
        <meshBasicMaterial map={m.poolTex} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Plaza: pavimento, monumento del diamante con fuente, bancos, árboles y farolas. */
export function PlazaScene({ m, mobile, visible }: { m: ShopMats; mobile: boolean; visible: () => boolean }) {
  const root = useRef<THREE.Group>(null);
  const gemGroup = useRef<THREE.Group>(null);
  const water = useRef<THREE.MeshBasicMaterial>(null);
  const ripples = useRef<(THREE.Mesh | null)[]>([]);
  const geo = useMemo(makeDiamondGeometry, []);
  const paving = useMemo(tiles, []);
  const beamTex = useMemo(beam, []);

  useFrame((state, dt) => {
    if (root.current) root.current.visible = visible();
    if (gemGroup.current) {
      gemGroup.current.rotation.y += dt * 0.4;
      gemGroup.current.position.y = 3.9 + Math.sin(state.clock.elapsedTime * 0.8) * 0.08;
    }
    if (water.current) water.current.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 1.4) * 0.08;
    ripples.current.forEach((m, i) => {
      if (!m) return;
      const t = ((state.clock.elapsedTime * 0.35 + i / 3) % 1);
      m.scale.setScalar(0.25 + t * 3.8);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.55;
    });
  });

  const nb = mobile ? 6 : 10;
  const benches = useMemo(() => Array.from({ length: nb }, (_, i) => (i / nb) * Math.PI * 2 + 0.15), [nb]);
  const spokes = useMemo(() => Array.from({ length: mobile ? 6 : 12 }, (_, i) => (i / (mobile ? 6 : 12)) * Math.PI * 2), [mobile]);

  return (
    <group ref={root}>
      {/* pavimento de baldosas */}
      <mesh rotation-x={-Math.PI / 2} position={[PLAZA_C.x, 0.012, FACADE_Z + 20]}>
        <planeGeometry args={[72, 40]} />
        <meshStandardMaterial map={paving} roughness={0.35} metalness={0.45} envMapIntensity={1.2} />
      </mesh>

      <group position={[PLAZA_C.x, 0, PLAZA_C.z - 1]} scale={0.78}>
        {/* anillos escalonados */}
        {[
          [8.2, 0.05],
          [7.3, 0.1],
          [6.4, 0.15],
        ].map(([r, h]) => (
          <mesh key={r} position-y={h / 2 + 0.012} material={m.plinth}>
            <cylinderGeometry args={[r, r, h, 64]} />
          </mesh>
        ))}
        <mesh rotation-x={-Math.PI / 2} position-y={0.17} material={m.blueLine}>
          <ringGeometry args={[6.3, 6.36, 96]} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.07} material={m.blueLine}>
          <ringGeometry args={[8.15, 8.2, 96]} />
        </mesh>

        {/* fuente: borde, agua luminosa y chorros */}
        <mesh position-y={0.42} rotation-x={Math.PI / 2} material={m.chrome}>
          <torusGeometry args={[4.2, 0.12, 8, 64]} />
        </mesh>
        <mesh position-y={0.2} material={m.plinth}>
          <cylinderGeometry args={[4.2, 4.3, 0.4, 64, 1, true]} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.32}>
          <circleGeometry args={[4.15, 64]} />
          <meshBasicMaterial ref={water} color={[0.1, 0.35, 1.2]} transparent opacity={0.55} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.34}>
          <ringGeometry args={[2.0, 2.04, 64]} />
          <meshBasicMaterial color={[0.5, 0.9, 2]} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.34}>
          <ringGeometry args={[3.1, 3.13, 64]} />
          <meshBasicMaterial color={[0.4, 0.8, 2]} toneMapped={false} />
        </mesh>

        {[0, 1, 2].map((i) => (
          <mesh key={i} ref={(el) => void (ripples.current[i] = el)} rotation-x={-Math.PI / 2} position-y={0.345}>
            <ringGeometry args={[0.96, 1, 48]} />
            <meshBasicMaterial color={[0.5, 0.9, 2]} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}

        {/* monumento */}
        <mesh position-y={0.7} material={m.plinth}>
          <cylinderGeometry args={[0.95, 1.2, 1.4, 40]} />
        </mesh>
        <mesh position-y={1.42} material={m.chrome}>
          <cylinderGeometry args={[1.0, 1.0, 0.06, 40]} />
        </mesh>
        <mesh position-y={0.06} material={m.steel}>
          <cylinderGeometry args={[1.5, 1.55, 0.1, 40]} />
        </mesh>
        <group ref={gemGroup} position-y={3.9}>
          <mesh geometry={geo} scale={1.05}>
            <meshPhysicalMaterial
              color="#d6e8ff"
              metalness={0.3}
              roughness={0.04}
              envMapIntensity={4}
              emissive="#2a62c8"
              emissiveIntensity={0.6}
              transparent
              opacity={0.82}
              side={THREE.DoubleSide}
              iridescence={1}
              iridescenceIOR={1.7}
              clearcoat={1}
            />
          </mesh>
          <mesh geometry={geo} scale={0.7}>
            <meshBasicMaterial color={[0.25, 0.6, 2]} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
        <mesh position-y={4.4}>
          <cylinderGeometry args={[0.7, 1.7, 9, 24, 1, true]} />
          <meshBasicMaterial map={beamTex} transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <Sparkles position={[0, 3.6, 0]} count={mobile ? 18 : 40} scale={[4, 4, 4]} size={2.6} speed={0.35} opacity={0.9} color="#cfe6ff" />
        <mesh rotation-x={-Math.PI / 2} position-y={0.4}>
          <planeGeometry args={[11, 11]} />
          <meshBasicMaterial map={m.poolTex} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>

        {/* radios de luz en el suelo */}
        {spokes.map((a) => (
          <mesh key={a} position={[Math.sin(a) * 11, 0.02, Math.cos(a) * 11]} rotation-y={a}>
            <boxGeometry args={[0.05, 0.01, 4]} />
            <meshBasicMaterial color={[0.3, 0.7, 2]} toneMapped={false} />
          </mesh>
        ))}
        {/* círculo exterior de luz */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.02} material={m.blueLine}>
          <ringGeometry args={[15, 15.05, 128]} />
        </mesh>

        {/* bancos alrededor, mirando al monumento */}
        {benches.map((a, i) => (
          <Bench key={i} m={m} angle={a} r={9.6} />
        ))}
      </group>

      {/* árboles a los lados y al fondo */}
      {[
        [-9, FACADE_Z + 12],
        [-3.5, FACADE_Z + 21],
        [34.5, FACADE_Z + 11],
        [29.5, FACADE_Z + 21],
        [PLAZA_C.x - 7.5, FACADE_Z + 6],
        [PLAZA_C.x + 6.5, FACADE_Z + 5],
      ].slice(0, mobile ? 4 : 6).map(([x, z], i) => (
        <Tree key={i} x={x} z={z} s={0.9 + (i % 3) * 0.12} />
      ))}

      {/* farolas */}
      {[
        [PLAZA_C.x - 14, PLAZA_C.z - 9],
        [PLAZA_C.x + 14, PLAZA_C.z - 9],
        [PLAZA_C.x - 14, PLAZA_C.z + 9],
        [PLAZA_C.x + 14, PLAZA_C.z + 9],
        [SHOP_X - 5.5, FACADE_Z + 4],
        [SHOP_X + 5.5, FACADE_Z + 4],
      ].slice(0, mobile ? 4 : 6).map(([x, z], i) => (
        <Lamp key={i} m={m} x={x} z={z} />
      ))}

      {!mobile && <Sparkles position={[PLAZA_C.x, 4, FACADE_Z + 22]} count={70} scale={[50, 8, 26]} size={1.8} speed={0.2} opacity={0.5} color="#bcd8ff" />}
    </group>
  );
}
