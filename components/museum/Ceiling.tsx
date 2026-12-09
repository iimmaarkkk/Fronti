"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { makeDiamondGeometry } from "@/lib/diamond";
import { ROOM_H, ROOM_R } from "@/lib/museum";

/** Textura de la cúpula: retícula de facetas de diamante que brilla en azul hielo, con estrellas y un resplandor hacia el óculo. */
export function latticeTexture() {
  const W = 2048;
  const H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1b3a86");
  bg.addColorStop(0.35, "#0a1a46");
  bg.addColorStop(1, "#03060f");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const rings = 9;
  const mer = 28;
  const rnd = (a: number, b: number) => {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  // caras: cada rombo con un tono distinto (facetas)
  for (let k = 0; k < rings; k++) {
    const y0 = (k / rings) * H;
    const y1 = ((k + 1) / rings) * H;
    for (let i = 0; i < mer; i++) {
      const x0 = (i / mer) * W;
      const x1 = ((i + 1) / mer) * W;
      const flip = (i + k) % 2 === 0;
      const a = rnd(i, k);
      const b = rnd(k, i + 7);
      g.fillStyle = `rgba(${70 + a * 60},${130 + a * 70},255,${0.05 + a * 0.16})`;
      g.beginPath();
      if (flip) {
        g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1, y1);
      } else {
        g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x0, y1);
      }
      g.closePath();
      g.fill();
      g.fillStyle = `rgba(${40 + b * 50},${90 + b * 70},255,${0.03 + b * 0.12})`;
      g.beginPath();
      if (flip) {
        g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x0, y1);
      } else {
        g.moveTo(x1, y0); g.lineTo(x1, y1); g.lineTo(x0, y1);
      }
      g.closePath();
      g.fill();
    }
  }
  // aristas luminosas
  g.lineCap = "round";
  const edge = (w: number, a: number, blur: number) => {
    g.strokeStyle = `rgba(150,205,255,${a})`;
    g.lineWidth = w;
    g.shadowColor = "rgba(110,175,255,0.95)";
    g.shadowBlur = blur;
    for (let k = 0; k <= rings; k++) {
      g.beginPath();
      g.moveTo(0, (k / rings) * H);
      g.lineTo(W, (k / rings) * H);
      g.stroke();
    }
    for (let i = 0; i < mer; i++) {
      g.beginPath();
      g.moveTo((i / mer) * W, 0);
      g.lineTo((i / mer) * W, H);
      g.stroke();
    }
    for (let k = 0; k < rings; k++)
      for (let i = 0; i < mer; i++) {
        const x0 = (i / mer) * W, x1 = ((i + 1) / mer) * W, y0 = (k / rings) * H, y1 = ((k + 1) / rings) * H;
        g.beginPath();
        if ((i + k) % 2 === 0) { g.moveTo(x0, y0); g.lineTo(x1, y1); } else { g.moveTo(x1, y0); g.lineTo(x0, y1); }
        g.stroke();
      }
  };
  edge(7, 0.35, 26);
  edge(2.6, 0.95, 8);
  g.shadowBlur = 0;
  // nodos brillantes y estrellas
  for (let k = 0; k <= rings; k++)
    for (let i = 0; i < mer; i++) {
      g.fillStyle = "rgba(235,246,255,0.95)";
      g.beginPath();
      g.arc((i / mer) * W, (k / rings) * H, 3.4, 0, Math.PI * 2);
      g.fill();
    }
  for (let s = 0; s < 520; s++) {
    g.fillStyle = `rgba(255,255,255,${0.25 + rnd(s, 3) * 0.7})`;
    g.fillRect(rnd(s, 1) * W, rnd(s, 2) * H, 1 + rnd(s, 5) * 2.2, 1 + rnd(s, 5) * 2.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function ringTexture(text: string) {
  const c = document.createElement("canvas");
  c.width = 4096;
  c.height = 256;
  const g = c.getContext("2d")!;
  const css = getComputedStyle(document.documentElement).getPropertyValue("--font-cinzel").trim() || "Georgia, serif";
  g.fillStyle = "rgba(0,0,0,0)";
  g.fillRect(0, 0, c.width, c.height);
  g.font = `600 150px ${css}`;
  g.textBaseline = "middle";
  g.fillStyle = "#e8f3ff";
  g.shadowColor = "rgba(120,180,255,1)";
  g.shadowBlur = 22;
  const unit = `${text}   ✦   `;
  let x = 20;
  while (x < c.width) {
    g.fillText(unit, x, 128);
    x += g.measureText(unit).width;
  }
  g.fillStyle = "rgba(160,205,255,0.7)";
  g.fillRect(0, 6, c.width, 4);
  g.fillRect(0, 246, c.width, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

const D = new THREE.Object3D();

/**
 * Techo del museo: cúpula de facetas luminosas con estrellas, tres anillos giratorios con el nombre grabado,
 * una lluvia de diamantes colgantes que centellean y un resplandor central.
 */
export default function Ceiling({ mobile: mobileProp }: { mobile?: boolean }) {
  const mobile = mobileProp ?? (typeof window !== "undefined" && window.innerWidth < 768);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const gems = useRef<THREE.InstancedMesh>(null);
  const strings = useRef<THREE.InstancedMesh>(null);
  const stars = useRef<THREE.Points>(null);
  const gemGeo = useMemo(makeDiamondGeometry, []);
  const tex = useMemo(
    () => [ringTexture("EL LÁPIZ ENDIAMANTAU  ✦  FRONTI"), ringTexture("DIAMOND FOREVER  ✦  MUSEO FRONTI"), ringTexture("EL LÁPIZ ENDIAMANTAU")],
    [],
  );
  useEffect(() => () => tex.forEach((t) => t.dispose()), [tex]);

  // diamantes colgantes: tres coronas a distintas alturas
  const items = useMemo(() => {
    const out: { r: number; a: number; y: number; s: number; sp: number; ph: number }[] = [];
    const crowns = mobile ? [[3.2, 6, 10.4], [6.2, 10, 9.4], [8.6, 14, 8.9]] : [[2.8, 8, 10.8], [5.2, 14, 10.0], [7.4, 20, 9.2], [9.2, 24, 8.7]];
    crowns.forEach(([r, n, y], k) => {
      for (let i = 0; i < n; i++) out.push({ r, a: (i / n) * Math.PI * 2 + k * 0.4, y: y + Math.sin(i * 1.7) * 0.35, s: 0.16 + ((i * 7 + k * 3) % 5) * 0.045, sp: 0.4 + ((i + k) % 4) * 0.12, ph: i * 0.9 + k });
    });
    return out;
  }, [mobile]);

  const starPos = useMemo(() => {
    const n = mobile ? 260 : 600;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.acos(1 - Math.random() * 0.97) * 0.5 + 0.02;
      const ph = Math.random() * Math.PI * 2;
      const r = ROOM_R * 0.97;
      a[i * 3] = Math.sin(th) * Math.cos(ph) * r;
      a[i * 3 + 1] = ROOM_H + Math.cos(th) * r * 0.5 - 0.1;
      a[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
    }
    return a;
  }, [mobile]);

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    rings.current.forEach((m, i) => m && (m.rotation.y = t * (i % 2 ? -0.07 : 0.05) * (1 + i * 0.4)));
    if (gems.current) {
      items.forEach((it, i) => {
        const a = it.a + t * 0.03;
        const y = it.y + Math.sin(t * it.sp + it.ph) * 0.12;
        D.position.set(Math.cos(a) * it.r, y, Math.sin(a) * it.r);
        D.rotation.set(Math.PI, t * it.sp * 1.4 + it.ph, 0);
        D.scale.setScalar(it.s);
        D.updateMatrix();
        gems.current!.setMatrixAt(i, D.matrix);
        if (strings.current) {
          const len = ROOM_H + ROOM_R * 0.5 - y - 0.4;
          D.position.set(Math.cos(a) * it.r, y + it.s * 0.9 + len / 2, Math.sin(a) * it.r);
          D.rotation.set(0, 0, 0);
          D.scale.set(1, len, 1);
          D.updateMatrix();
          strings.current.setMatrixAt(i, D.matrix);
        }
      });
      gems.current.instanceMatrix.needsUpdate = true;
      if (strings.current) strings.current.instanceMatrix.needsUpdate = true;
    }
    if (stars.current) stars.current.rotation.y = t * 0.012;
  });

  return (
    <group>
      {/* anillos giratorios con texto */}
      {[
        { r: 8.4, y: 9.6, h: 0.75 },
        { r: 6.1, y: 10.7, h: 0.6 },
        { r: 3.9, y: 11.7, h: 0.5 },
      ].map((rg, i) => (
        <mesh key={i} ref={(el) => void (rings.current[i] = el)} position-y={rg.y}>
          <cylinderGeometry args={[rg.r, rg.r, rg.h, 128, 1, true]} />
          <meshBasicMaterial map={tex[i]} transparent side={THREE.DoubleSide} toneMapped={false} depthWrite={false} color={[1.6, 1.8, 2.2]} />
        </mesh>
      ))}
      {[
        [8.4, 9.6],
        [6.1, 10.7],
        [3.9, 11.7],
      ].map(([r, y], i) => (
        <mesh key={`h${i}`} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[r, 0.02, 6, 128]} />
          <meshBasicMaterial color={[0.5, 1.2, 2.6]} toneMapped={false} />
        </mesh>
      ))}

      {/* diamantes colgantes */}
      <instancedMesh ref={gems} args={[gemGeo, undefined, items.length]} frustumCulled={false}>
        <meshPhysicalMaterial color="#dbeaff" metalness={0.35} roughness={0.05} emissive="#3a78ff" emissiveIntensity={0.9} transparent opacity={0.85} flatShading side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={strings} args={[undefined, undefined, items.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.004, 0.004, 1, 4]} />
        <meshBasicMaterial color={[0.6, 0.85, 1.4]} toneMapped={false} transparent opacity={0.5} />
      </instancedMesh>

      {/* estrellas en la cúpula */}
      <points ref={stars}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPos, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#cfe6ff" size={0.09} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>

      {/* resplandor del óculo */}
      <mesh position-y={ROOM_H + ROOM_R * 0.5 - 0.3} rotation-x={Math.PI / 2}>
        <circleGeometry args={[5.2, 48]} />
        <meshBasicMaterial color={[0.2, 0.45, 1.3]} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
