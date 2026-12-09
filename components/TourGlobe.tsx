"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldMap } from "@/components/museum/textures";

export type GlobeCity = { name: string; country: string; lat: number; lon: number };

const HOME = { lat: 18.2, lon: -66.5 }; // Puerto Rico: de aquí salen los arcos

/** latitud/longitud → punto sobre la esfera (misma convención que la textura del mapa) */
const ll = (lat: number, lon: number, r = 1) => {
  const phi = ((90 - lat) * Math.PI) / 180;
  const th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};

/** giro (yaw, pitch) que deja una ciudad de cara a la cámara */
function facing(city: GlobeCity) {
  const p = ll(city.lat, city.lon);
  const yaw = Math.atan2(-p.x, p.z);
  const zz = Math.hypot(p.x, p.z);
  const pitch = Math.max(-0.9, Math.min(0.9, Math.atan2(p.y, zz)));
  return { y: yaw, x: pitch };
}

/** estado compartido entre los gestos (DOM) y el bucle 3D, sin pasar por React */
type Ctl = {
  rotX: number;
  rotY: number;
  velY: number;
  dragging: boolean;
  idleAt: number;
  target: { x: number; y: number } | null;
};

const ATMOS_VERT = `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const ATMOS_FRAG = `varying vec3 vN; void main(){ float i = pow(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.42,0.68,1.0,1.0) * i * 1.6; }`;

function Scene({
  cities,
  selected,
  ctl,
  place,
}: {
  cities: GlobeCity[];
  selected: string;
  ctl: React.MutableRefObject<Ctl>;
  place: (i: number, x: number, y: number, front: number) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const map = useMemo(() => worldMap([]), []);
  useEffect(() => () => map.dispose(), [map]);

  const pins = useMemo(() => {
    const up = new THREE.Vector3(0, 1, 0);
    return cities.map((c) => {
      const n = ll(c.lat, c.lon).normalize();
      return { n, pos: n.clone().multiplyScalar(1.012), q: new THREE.Quaternion().setFromUnitVectors(up, n) };
    });
  }, [cities]);

  const arc = useMemo(() => {
    const c = cities.find((x) => x.name === selected);
    if (!c || (c.lat === HOME.lat && c.lon === HOME.lon)) return null;
    const a = ll(HOME.lat, HOME.lon).normalize();
    const b = ll(c.lat, c.lon).normalize();
    const ang = a.angleTo(b);
    const pts: THREE.Vector3[] = [];
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const v = new THREE.Vector3().copy(a).lerp(b, t).normalize();
      pts.push(v.multiplyScalar(1.01 + Math.sin(Math.PI * t) * (0.1 + ang * 0.12)));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color: "#a9d4ff", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  }, [cities, selected]);
  useEffect(
    () => () => {
      if (arc) {
        arc.geometry.dispose();
        (arc.material as THREE.Material).dispose();
      }
    },
    [arc],
  );

  const selRefs = useRef<(THREE.Group | null)[]>([]);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const c = ctl.current;
    const now = performance.now();
    if (!c.dragging) {
      if (c.target) {
        // llevar la ciudad elegida al frente por el camino corto
        let dy = c.target.y - c.rotY;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        c.rotY += dy * Math.min(1, dt * 4);
        c.rotX += (c.target.x - c.rotX) * Math.min(1, dt * 4);
        if (Math.abs(dy) < 0.004 && Math.abs(c.target.x - c.rotX) < 0.004) c.target = null;
      } else {
        c.rotY += c.velY * dt;
        c.velY *= Math.exp(-2.2 * dt);
        // girando solo cuando nadie lo toca
        if (now - c.idleAt > 2600) c.rotY += dt * 0.12;
        c.rotX += (0.22 - c.rotX) * Math.min(1, dt * 0.6) * (now - c.idleAt > 2600 ? 1 : 0);
      }
    }
    g.rotation.set(c.rotX, c.rotY, 0);
    g.updateMatrixWorld();

    const cam = state.camera;
    pins.forEach((p, i) => {
      // posición en pantalla de cada pin (para colocar el botón y la etiqueta HTML encima)
      tmp.copy(p.pos).applyMatrix4(g.matrixWorld).project(cam);
      const wn = p.n.clone().applyQuaternion(g.quaternion); // normal en el mundo
      place(i, (tmp.x * 0.5 + 0.5) * 100, (-tmp.y * 0.5 + 0.5) * 100, wn.z);
      const isSel = cities[i].name === selected;
      const grp = selRefs.current[i];
      if (grp) {
        const s = isSel ? 1.6 + Math.sin(state.clock.elapsedTime * 3) * 0.12 : 1;
        grp.scale.setScalar(s);
      }
    });
  });

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 2, 4]} intensity={1.4} color="#dbeaff" />
      <directionalLight position={[-4, -1, -2]} intensity={0.5} color="#4a7bd8" />

      <group ref={group}>
        <mesh>
          <sphereGeometry args={[1, 72, 54]} />
          <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffffff" emissiveIntensity={0.85} roughness={0.55} metalness={0.1} />
        </mesh>
        {pins.map((p, i) => {
          const isSel = cities[i].name === selected;
          return (
            <group key={cities[i].name} position={p.pos} quaternion={p.q}>
              <group ref={(el) => void (selRefs.current[i] = el)}>
                <mesh position-y={0.028}>
                  <octahedronGeometry args={[0.024, 0]} />
                  <meshBasicMaterial color={isSel ? "#ffd166" : "#e6f2ff"} toneMapped={false} />
                </mesh>
                <mesh position-y={0.012}>
                  <cylinderGeometry args={[0.003, 0.003, 0.03, 6]} />
                  <meshBasicMaterial color={isSel ? "#ffd166" : "#9cc8ff"} toneMapped={false} />
                </mesh>
                {isSel && (
                  <mesh rotation-x={Math.PI / 2} position-y={0.002}>
                    <ringGeometry args={[0.05, 0.058, 32]} />
                    <meshBasicMaterial color="#ffd166" toneMapped={false} transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
                  </mesh>
                )}
              </group>
            </group>
          );
        })}
        {arc && <primitive object={arc} />}
      </group>

      {/* resplandor de la atmósfera */}
      <mesh scale={1.14}>
        <sphereGeometry args={[1, 48, 36]} />
        <shaderMaterial vertexShader={ATMOS_VERT} fragmentShader={ATMOS_FRAG} blending={THREE.AdditiveBlending} side={THREE.BackSide} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

/**
 * Globo terráqueo 3D interactivo: se arrastra para girar (con inercia), gira solo si nadie lo toca, cada ciudad es un pin
 * pulsable y la elegida se coloca de cara con un arco de vuelo desde Puerto Rico. Las fechas y recintos aún no existen: salen como "??".
 */
export default function TourGlobe({ cities, selected, onSelect }: { cities: GlobeCity[]; selected: string; onSelect: (name: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const ctl = useRef<Ctl>({ rotX: 0.22, rotY: -1.1, velY: 0, dragging: false, idleAt: performance.now(), target: null });
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);

  // al elegir una ciudad (desde el globo o desde el selector) el globo la gira hacia el frente
  useEffect(() => {
    const c = cities.find((x) => x.name === selected);
    if (!c) return;
    ctl.current.target = facing(c);
    ctl.current.velY = 0;
    ctl.current.idleAt = performance.now();
  }, [selected, cities]);

  const place = (i: number, x: number, y: number, front: number) => {
    const b = btns.current[i];
    if (!b) return;
    b.style.left = `${x}%`;
    b.style.top = `${y}%`;
    const vis = front > 0.12;
    b.style.opacity = vis ? String(Math.min(1, (front - 0.12) * 4)) : "0";
    b.style.pointerEvents = vis ? "auto" : "none";
  };

  const down = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    ctl.current.dragging = true;
    ctl.current.target = null;
    ctl.current.velY = 0;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    const k = 0.0075;
    ctl.current.rotY += dx * k;
    ctl.current.velY = dx * k * 60;
    if (e.pointerType === "mouse") ctl.current.rotX = Math.max(-0.9, Math.min(0.9, ctl.current.rotX + dy * k));
  };
  const up = () => {
    drag.current = null;
    ctl.current.dragging = false;
    ctl.current.idleAt = performance.now();
  };

  return (
    <div
      ref={wrap}
      className="relative mx-auto aspect-square w-full cursor-grab select-none active:cursor-grabbing"
      style={{ maxWidth: "min(100cqw, 100cqh, 30rem)", touchAction: "pan-y" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="group"
      aria-label="Globo del tour: arrastra para girar y toca una ciudad"
    >
      <div aria-hidden className="pointer-events-none absolute inset-[6%] rounded-full bg-[radial-gradient(circle,rgba(80,140,255,0.28),transparent_68%)] blur-xl" />
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 4.1], fov: 34 }} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }} style={{ background: "transparent" }}>
        <Scene cities={cities} selected={selected} ctl={ctl} place={place} />
      </Canvas>

      {/* botones HTML encima de cada pin: accesibles, grandes para el dedo y con etiqueta "??" */}
      {cities.map((c, i) => {
        const active = c.name === selected;
        return (
          <button
            key={c.name}
            ref={(el) => void (btns.current[i] = el)}
            type="button"
            onClick={() => {
              if ((drag.current?.moved ?? 0) > 6) return;
              onSelect(c.name);
            }}
            aria-label={`Pedir show en ${c.name}`}
            aria-pressed={active}
            className="group absolute z-10 size-9 -translate-x-1/2 -translate-y-1/2 opacity-0"
            style={{ left: "50%", top: "50%" }}
          >
            <span
              className={`pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap border px-2 py-1 font-mono text-[0.52rem] uppercase tracking-[0.16em] transition-opacity sm:text-[0.58rem] ${
                active ? "border-[#ffd166]/70 bg-[#02040a]/85 text-[#ffd166] opacity-100" : "border-ice/30 bg-[#02040a]/80 text-ice opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
              }`}
            >
              {c.name} · ??
            </span>
          </button>
        );
      })}
    </div>
  );
}
