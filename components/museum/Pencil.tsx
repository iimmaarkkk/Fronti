"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { makeDiamondGeometry } from "@/lib/diamond";
import { engraved } from "./textures";

/**
 * El Lápiz Endiamantau: lápiz hexagonal azul noche con el nombre grabado, virola cromada, goma azul hielo,
 * punta de madera y un diamante en lugar de grafito. Eje en Y: la punta mira hacia +Y. Longitud total ≈ 4.
 */
export function PencilModel({ glow = "#7fb8ff", label = true }: { glow?: string; label?: boolean }) {
  const gem = useMemo(makeDiamondGeometry, []);
  const text = useMemo(() => (label ? engraved([{ text: "EL LÁPIZ ENDIAMANTAU", size: 84, spacing: 16, color: "#e8f3ff" }], 2048, 128, "transparent", true) : null), [label]);
  const R = 0.13;
  return (
    <group>
      {/* cuerpo hexagonal */}
      <mesh>
        <cylinderGeometry args={[R, R, 2.6, 6]} />
        <meshStandardMaterial color="#0e3fa6" metalness={0.55} roughness={0.22} emissive="#06205c" emissiveIntensity={0.55} />
      </mesh>
      {/* franjas claras en las aristas */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} rotation-y={(i * Math.PI) / 3} position={[0, 0, 0]}>
          <boxGeometry args={[0.012, 2.6, 0.012]} />
          <meshBasicMaterial color="#9cc8ff" transparent opacity={0.0} />
        </mesh>
      ))}
      {text && (
        <group rotation-y={Math.PI / 2}>
          <mesh position={[0, 0, R * 0.866 + 0.002]} rotation-z={Math.PI / 2}>
            <planeGeometry args={[2.3, 0.12]} />
            <meshBasicMaterial map={text} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      )}
      {/* madera + diamante */}
      <mesh position-y={1.3 + 0.28}>
        <coneGeometry args={[R, 0.56, 6]} />
        <meshStandardMaterial color="#efd2a2" roughness={0.7} flatShading />
      </mesh>
      <mesh position-y={1.3 + 0.4}>
        <coneGeometry args={[R * 0.62, 0.3, 6]} />
        <meshStandardMaterial color="#14203f" roughness={0.6} flatShading />
      </mesh>
      <mesh geometry={gem} position-y={2.02} rotation-x={Math.PI} scale={0.17}>
        <meshPhysicalMaterial color="#e6f1ff" metalness={0.3} roughness={0.04} emissive={glow} emissiveIntensity={1.1} clearcoat={1} flatShading />
      </mesh>
      <mesh geometry={gem} position-y={2.02} rotation-x={Math.PI} scale={0.28}>
        <meshBasicMaterial color={glow} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* virola cromada y goma */}
      <mesh position-y={-1.42}>
        <cylinderGeometry args={[R * 1.06, R * 1.06, 0.24, 24]} />
        <meshStandardMaterial color="#dfe9f6" metalness={1} roughness={0.16} />
      </mesh>
      {[-1.34, -1.5].map((y) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[R * 1.07, 0.012, 8, 28]} />
          <meshStandardMaterial color="#9aa9bd" metalness={1} roughness={0.25} />
        </mesh>
      ))}
      <mesh position-y={-1.7}>
        <cylinderGeometry args={[R * 0.98, R * 0.98, 0.34, 24]} />
        <meshStandardMaterial color="#a9d0ff" roughness={0.55} />
      </mesh>
      <mesh position-y={-1.87}>
        <sphereGeometry args={[R * 0.98, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#a9d0ff" roughness={0.55} />
      </mesh>
    </group>
  );
}

/* ---------- versión realista (hero): laca azul con clearcoat, madera con veta, grafito y detalles de metal ---------- */
function woodTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e9c791";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256;
    g.strokeStyle = `rgba(${150 + Math.random() * 40},${100 + Math.random() * 30},${50 + Math.random() * 25},${0.1 + Math.random() * 0.25})`;
    g.lineWidth = 0.6 + Math.random() * 2.2;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (Math.random() - 0.5) * 18, 80, x + (Math.random() - 0.5) * 18, 170, x + (Math.random() - 0.5) * 10, 256);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function RealPencil() {
  const gem = useMemo(makeDiamondGeometry, []);
  const wood = useMemo(woodTexture, []);
  const foil = useMemo(() => engraved([{ text: "EL LÁPIZ ENDIAMANTAU", size: 84, spacing: 16, color: "#f2cf75" }], 2048, 128, "transparent"), []);
  const R = 0.13;
  return (
    <group>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[R, R, 2.6, 6]} />
        <meshPhysicalMaterial color="#0b3591" metalness={0.2} roughness={0.32} clearcoat={1} clearcoatRoughness={0.06} sheen={0.4} />
      </mesh>
      <group rotation-y={Math.PI / 2}>
        <mesh position={[0, 0.1, R * 0.866 + 0.002]} rotation-z={Math.PI / 2}>
          <planeGeometry args={[2.2, 0.1]} />
          <meshStandardMaterial map={foil} transparent metalness={1} roughness={0.28} emissive="#6b4a10" emissiveIntensity={0.25} depthWrite={false} />
        </mesh>
      </group>
      {/* diamante engastado en una cara */}
      <group rotation-y={-Math.PI / 6 - Math.PI / 3}>
        <mesh geometry={gem} position={[0, -0.82, R * 0.866 + 0.012]} rotation-x={-Math.PI / 2} scale={0.05}>
          <meshPhysicalMaterial color="#eaf3ff" metalness={0.3} roughness={0.03} emissive="#3a78ff" emissiveIntensity={0.6} clearcoat={1} flatShading />
        </mesh>
      </group>
      {/* madera afilada + grafito */}
      <mesh position-y={1.3 + 0.24} castShadow>
        <coneGeometry args={[R * 1.0, 0.48, 18]} />
        <meshStandardMaterial map={wood} roughness={0.78} />
      </mesh>
      <mesh position-y={1.3 + 0.48 + 0.12} castShadow>
        <coneGeometry args={[R * 0.38, 0.24, 18]} />
        <meshStandardMaterial color="#222226" roughness={0.38} metalness={0.7} />
      </mesh>
      {/* virola y goma */}
      <mesh position-y={-1.42} castShadow>
        <cylinderGeometry args={[R * 1.06, R * 1.06, 0.26, 28]} />
        <meshStandardMaterial color="#e8eff9" metalness={1} roughness={0.14} />
      </mesh>
      {[-1.33, -1.42, -1.51].map((y) => (
        <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[R * 1.075, 0.011, 8, 32]} />
          <meshStandardMaterial color="#9aa9bd" metalness={1} roughness={0.25} />
        </mesh>
      ))}
      <mesh position-y={-1.72} castShadow>
        <cylinderGeometry args={[R * 0.97, R * 0.97, 0.36, 28]} />
        <meshStandardMaterial color="#b9d6ff" roughness={0.6} />
      </mesh>
      <mesh position-y={-1.9} castShadow>
        <sphereGeometry args={[R * 0.97, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#b9d6ff" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Punta del grafito en el sistema local del modelo (el eje +Y apunta a la punta). */
export const REAL_TIP_Y = 1.3 + 0.48 + 0.24;
