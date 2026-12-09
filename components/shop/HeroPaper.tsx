"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { REAL_TIP_Y, RealPencil } from "@/components/museum/Pencil";

/** progreso 0..1 del scroll de la secuencia del hero (lo escribe HeroSequence) */
export const seq = { p: 0 };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const sm = (x: number) => x * x * (3 - 2 * x);

/* ---------------- papel (bloc amarillo) ---------------- */
const PW = 5.6;
const PH = 7.4;
const TW = 1024;
const TH = Math.round((TW / PW) * PH);
const K = TW / PW; // píxeles por unidad

function paperTexture() {
  const c = document.createElement("canvas");
  c.width = TW;
  c.height = TH;
  const g = c.getContext("2d")!;
  const base = g.createLinearGradient(0, 0, TW, TH);
  base.addColorStop(0, "#efdc86");
  base.addColorStop(1, "#e2cb6c");
  g.fillStyle = base;
  g.fillRect(0, 0, TW, TH);
  // fibra del papel
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${120 + Math.random() * 60},${90 + Math.random() * 50},20,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * TW, Math.random() * TH, 1 + Math.random() * 2, 1);
  }
  // cabecera granate del bloc
  const hh = 150;
  const hg = g.createLinearGradient(0, 0, 0, hh);
  hg.addColorStop(0, "#5a1812");
  hg.addColorStop(1, "#3c0e0b");
  g.fillStyle = hg;
  g.fillRect(0, 0, TW, hh);
  g.fillStyle = "rgba(0,0,0,0.25)";
  g.fillRect(0, hh - 6, TW, 6);
  g.fillStyle = "#f0d9a0";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "700 46px 'Arial Black', Arial, sans-serif";
  g.fillText("F R O N T I", TW / 2 - 60, hh / 2 + 4);
  g.fillStyle = "#d9a93a";
  g.fillText("G O L D", TW / 2 + 190, hh / 2 + 4);
  // pauta azulada
  g.strokeStyle = "rgba(62,92,140,0.55)";
  g.lineWidth = 2;
  for (let y = hh + 70; y < TH - 20; y += 52) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(TW, y);
    g.stroke();
  }
  // margen doble rojo
  g.strokeStyle = "rgba(190,60,50,0.7)";
  g.lineWidth = 2.4;
  for (const x of [150, 160]) {
    g.beginPath();
    g.moveTo(x, hh);
    g.lineTo(x, TH);
    g.stroke();
  }
  // viñeta suave
  const v = g.createRadialGradient(TW * 0.5, TH * 0.45, TH * 0.15, TW * 0.5, TH * 0.5, TH * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(60,35,0,0.28)");
  g.fillStyle = v;
  g.fillRect(0, 0, TW, TH);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- letra a mano: trazos con la línea central de cada letra ---------------- */
type P = [number, number];
const ell = (cx: number, cy: number, rx: number, ry: number, n = 22): P[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = Math.PI / 2 + (i / n) * Math.PI * 2;
  return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P;
});
const BOWL: P[] = [[0.1, 1], [0.5, 0.995], [0.78, 0.9], [0.86, 0.74], [0.78, 0.58], [0.52, 0.5], [0.1, 0.5]];
const GLYPH: Record<string, P[][]> = {
  D: [[[0.1, 1], [0.1, 0]], [[0.1, 1], [0.52, 0.99], [0.8, 0.84], [0.92, 0.5], [0.8, 0.16], [0.52, 0.01], [0.1, 0]]],
  R: [[[0.1, 0], [0.1, 1]], BOWL, [[0.45, 0.5], [0.66, 0.26], [0.9, 0]]],
  O: [ell(0.5, 0.5, 0.42, 0.5)],
  P: [[[0.1, 0], [0.1, 1]], BOWL],
  "0": [ell(0.5, 0.5, 0.34, 0.5)],
  "1": [[[0.16, 0.78], [0.55, 1], [0.55, 0]], [[0.18, 0], [0.92, 0]]],
};
const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

type Stroke = { pts: THREE.Vector2[]; cum: number[]; len: number };
function buildStrokes(): Stroke[] {
  const out: Stroke[] = [];
  const H = 1.35;
  const Wd = 1.0;
  const lines: { text: string; x0: number; zBase: number; adv: number }[] = [
    { text: "DROP", x0: -2.3, zBase: -0.55, adv: 1.2 },
    { text: "001", x0: -1.85, zBase: 1.45, adv: 1.2 },
  ];
  let seed = 1;
  for (const ln of lines)
    ln.text.split("").forEach((ch, ci) => {
      GLYPH[ch].forEach((stroke) => {
        const pts = stroke.map(([x, y], i) => {
          seed++;
          // inclinación y temblor de la mano
          const jx = (rnd(seed, i) - 0.5) * 0.014;
          const jz = (rnd(i, seed) - 0.5) * 0.014;
          const slant = (1 - y) * 0.0 + y * 0.09;
          return new THREE.Vector2(ln.x0 + ci * ln.adv + (x + slant) * Wd + jx, ln.zBase - y * H + jz);
        });
        // curva suave que pasa por los puntos (trazo de mano, no una poligonal)
        const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(v.x, v.y, 0)), false, "centripetal");
        const sm = curve.getPoints(Math.max(16, pts.length * 7)).map((v) => new THREE.Vector2(v.x, v.y));
        const cum = [0];
        for (let i = 1; i < sm.length; i++) cum.push(cum[i - 1] + sm[i].distanceTo(sm[i - 1]));
        out.push({ pts: sm, cum, len: cum[cum.length - 1] });
      });
    });
  return out;
}

function pointOn(s: Stroke, d: number) {
  d = clamp(d, 0, s.len);
  let i = 1;
  while (i < s.cum.length - 1 && s.cum[i] < d) i++;
  const u = (d - s.cum[i - 1]) / Math.max(1e-6, s.cum[i] - s.cum[i - 1]);
  return new THREE.Vector2().lerpVectors(s.pts[i - 1], s.pts[i], clamp(u));
}

/* ---------------- escena ---------------- */
const tipOffset = REAL_TIP_Y;
const PSCALE = 1.25;
const D_END = new THREE.Vector3(0.52, 0.8, -0.3).normalize(); // de la punta hacia la goma al escribir
const Q_END = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D_END.clone().negate());
const AX = new THREE.Vector3(1, 0, 0);
const AY = new THREE.Vector3(0, 1, 0);

function Scene() {
  const { viewport, size } = useThree();
  const paper = useMemo(paperTexture, []);
  const ink = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = TW;
    c.height = TH;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { c, t };
  }, []);
  const strokes = useMemo(buildStrokes, []);
  const draw = useMemo(() => strokes.reduce((a, s) => a + s.len, 0), [strokes]);
  const lifts = useMemo(() => strokes.slice(1).reduce((a, s, i) => a + s.pts[0].distanceTo(strokes[i].pts[strokes[i].pts.length - 1]), 0), [strokes]);
  const total = draw + lifts * 0.6;
  const pg = useRef<THREE.Group>(null);
  const pencil = useRef<THREE.Group>(null);
  const light = useRef<THREE.DirectionalLight>(null);
  const drawn = useRef(-1);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const qa = useMemo(() => new THREE.Quaternion(), []);
  const qb = useMemo(() => new THREE.Quaternion(), []);
  const portrait = size.width / size.height < 1.15;

  // escritura sobre la textura de tinta hasta la longitud `upTo` (unidades de papel)
  const paint = (upTo: number) => {
    const g = ink.c.getContext("2d")!;
    g.clearRect(0, 0, TW, TH);
    g.lineCap = "round";
    g.lineJoin = "round";
    let left = upTo;
    for (const s of strokes) {
      if (left <= 0) break;
      const d = Math.min(left, s.len);
      left -= d;
      const trace = (w: number, col: string, off = 0) => {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.beginPath();
        const n = Math.max(2, Math.ceil(d * 40));
        for (let i = 0; i <= n; i++) {
          const p = pointOn(s, (d * i) / n);
          const x = (p.x + PW / 2) * K + off;
          const y = (p.y + PH / 2) * K + off * 0.6;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      };
      trace(5.4, "rgba(36,36,42,0.9)");
      trace(2.6, "rgba(10,10,14,0.9)", 0.5);
      trace(7.2, "rgba(60,60,66,0.12)");
    }
    ink.t.needsUpdate = true;
  };

  useFrame((st) => {
    const p = seq.p;
    const t = st.clock.elapsedTime;
    // cámara: desde lejos y alta hasta una vista oblicua del bloc, con un leve seguimiento al escribir
    const e1 = sm(seg(p, 0.1, 0.32));
    const wr = sm(seg(p, 0.54, 0.9));
    const end = sm(seg(p, 0.9, 1));
    const dist = portrait ? 2.6 : 0;
    st.camera.position.set(-0.2 * wr + 0.4 * end, 4.6 + (1 - e1) * 7 + end * 0.6, 6.6 + dist + (1 - e1) * 5 - wr * 0.5 + end * 1.2);
    st.camera.lookAt(0 + 0.25 * wr, 0.2, 0.15 + wr * 0.2);
    (st.camera as THREE.PerspectiveCamera).fov = portrait ? 44 : 34;
    st.camera.updateProjectionMatrix();

    if (pg.current) {
      pg.current.position.set(0, 0.11, 0.3);
      pg.current.rotation.y = -0.2 + (1 - e1) * 0.35;
      pg.current.scale.setScalar(0.94 + 0.06 * e1);
    }
    if (light.current) light.current.position.set(-3 + Math.sin(t * 0.3) * 0.2, 8, 2.5);

    const pc = pencil.current;
    if (!pc) return;
    // dónde empieza a escribir
    const first = strokes[0].pts[0];
    const startTip = new THREE.Vector3(first.x, 0.0, first.y);
    const endCenter = startTip.clone().sub(tmp.copy(AY).multiplyScalar(tipOffset * PSCALE).applyQuaternion(Q_END));

    const tThrow = seg(p, 0.3, 0.52);
    if (p < 0.3) {
      pc.visible = false;
    } else if (tThrow < 1) {
      // lanzamiento: sube, da una vuelta completa y cae hacia el papel
      pc.visible = true;
      const u = tThrow;
      const e = sm(u);
      const from = new THREE.Vector3(-2.4, 0.2, 4.2);
      pc.position.lerpVectors(from, endCenter, e);
      pc.position.y += 3.8 * 4 * u * (1 - u);
      const flip = -(1 - u) * Math.PI * 2;
      const roll = (1 - u) * Math.PI * 3;
      qa.setFromAxisAngle(AX, flip);
      qb.setFromAxisAngle(AY, roll);
      pc.quaternion.copy(qa).multiply(Q_END).multiply(qb);
    } else {
      pc.visible = true;
      // escribiendo: la punta recorre los trazos; entre trazo y trazo se levanta
      const w = seg(p, 0.52, 0.9);
      let s = w * total;
      let tip = startTip.clone();
      let lift = 0;
      let writtenLen = 0;
      for (let i = 0; i < strokes.length; i++) {
        const st0 = strokes[i];
        if (s <= st0.len) {
          const pt = pointOn(st0, s);
          tip.set(pt.x, 0, pt.y);
          writtenLen += s;
          s = -1;
          break;
        }
        s -= st0.len;
        writtenLen += st0.len;
        const next = strokes[i + 1];
        if (next) {
          const a = st0.pts[st0.pts.length - 1];
          const b = next.pts[0];
          const mv = a.distanceTo(b) * 0.6;
          if (s <= mv) {
            const u = s / mv;
            tip.set(a.x + (b.x - a.x) * sm(u), 0, a.y + (b.y - a.y) * sm(u));
            lift = Math.sin(u * Math.PI) * 0.28;
            s = -1;
            break;
          }
          s -= mv;
        } else {
          tip.set(st0.pts[st0.pts.length - 1].x, 0, st0.pts[st0.pts.length - 1].y);
        }
      }
      // al terminar, el lápiz se levanta y se aparta hacia la derecha
      const rest = sm(seg(p, 0.9, 0.99));
      tip.y = lift + 0.002 + rest * 0.9;
      tip.x += rest * 2.6;
      tip.z += rest * 0.8;
      const sway = Math.sin(t * 7) * 0.012 * (1 - rest);
      qa.setFromAxisAngle(AX, sway);
      pc.quaternion.copy(Q_END).premultiply(qa);
      qb.setFromAxisAngle(AY, rest * 0.9);
      pc.quaternion.multiply(qb);
      const off = tmp.copy(AY).multiplyScalar(tipOffset * PSCALE).applyQuaternion(pc.quaternion);
      pc.position.copy(tip).sub(off);
      const L = Math.min(writtenLen, draw);
      if (Math.abs(L - drawn.current) > 0.004) {
        drawn.current = L;
        paint(L);
      }
    }
    if (p < 0.52 && drawn.current !== 0) {
      drawn.current = 0;
      paint(0);
    }
    if (p >= 0.9 && drawn.current < draw - 0.01) {
      drawn.current = draw;
      paint(draw);
    }
  });

  useEffect(() => () => paper.dispose(), [paper]);
  void viewport;

  return (
    <>
      <ambientLight intensity={0.32} />
      <directionalLight ref={light} castShadow position={[-3, 8, 2.5]} intensity={3.1} color="#ffe2b8" shadow-mapSize={size.width < 768 ? [1024, 1024] : [2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-camera-near={1} shadow-camera-far={22} shadow-bias={-0.0004} shadow-radius={6} />
      <directionalLight position={[6, 3, 4]} intensity={0.8} color="#6f9bff" />
      <pointLight position={[0, 2.4, 4]} intensity={6} color="#ffd9a0" distance={12} />

      {/* mesa */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#14110d" roughness={0.82} metalness={0.05} />
      </mesh>

      <group ref={pg}>
        {/* bloc */}
        <mesh position-y={-0.09} castShadow receiveShadow>
          <boxGeometry args={[PW, 0.18, PH]} />
          <meshStandardMaterial color="#cdb04a" roughness={0.85} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.001} receiveShadow>
          <planeGeometry args={[PW, PH]} />
          <meshStandardMaterial map={paper} roughness={0.92} />
        </mesh>
        {/* lo escrito */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.004}>
          <planeGeometry args={[PW, PH]} />
          <meshBasicMaterial map={ink.t} transparent depthWrite={false} toneMapped={false} />
        </mesh>
        {/* lápiz */}
        <group ref={pencil} scale={PSCALE} visible={false}>
          <RealPencil />
        </group>
      </group>
      {size.width >= 768 && <Sparkles count={40} scale={[10, 5, 8]} position={[0, 2.5, 1]} size={1.6} speed={0.2} opacity={0.35} color="#ffe9c0" />}
    </>
  );
}

export default function HeroPaper({ active = true }: { active?: boolean }) {
  const small = typeof window !== "undefined" && window.innerWidth < 768;
  return (
    <Canvas shadows frameloop={active ? "always" : "never"} dpr={small ? [1, 1.3] : [1, 1.6]} camera={{ position: [0, 11, 12], fov: 34 }} gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0 }}>
      <color attach="background" args={["#0a0907"]} />
      <fog attach="fog" args={["#0a0907", 14, 34]} />
      <Scene />
    </Canvas>
  );
}
