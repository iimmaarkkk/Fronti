"use client";

import { RoundedBox, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { makeBrilliantGeometry } from "@/lib/diamond";
import { engraved, grooves } from "./textures";
import { ProductMesh, useBrand, useProductGeo } from "./Goods";

/* ---------------------------------------------------------------
   Piezas de las vitrinas, modeladas con más detalle: bordes biselados, materiales físicos (laca, aluminio cepillado, cromo,
   latón, cuero, cera) y los pequeños elementos que hacen que un objeto parezca real (tornillos, anillos, botones, costuras).
---------------------------------------------------------------- */

type M = { chrome: THREE.Material; steel: THREE.Material; plinthDark: THREE.Material; blueLine: THREE.Material };

/** ruido de grano fino para cuero y papel (bump) */
function grain(size = 128, contrast = 70) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * contrast;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

/** estrías verticales (anillo de enfoque, ruedecillas) */
function knurl(n = 48) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 16;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1a1c21";
  g.fillRect(0, 0, 256, 16);
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? "#0b0c0f" : "#2e323a";
    g.fillRect((i / n) * 256, 0, 256 / n / 2, 16);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function useMats() {
  return useMemo(() => {
    const bump = grain();
    return {
      lacquer: new THREE.MeshPhysicalMaterial({ color: "#05070c", roughness: 0.2, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.8 }),
      brushed: new THREE.MeshStandardMaterial({ color: "#c9d1dc", metalness: 1, roughness: 0.4, envMapIntensity: 1.7 }),
      chrome: new THREE.MeshStandardMaterial({ color: "#f5f8fc", metalness: 1, roughness: 0.05, envMapIntensity: 2.6 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#09090b", roughness: 0.9 }),
      brass: new THREE.MeshStandardMaterial({ color: "#dcb45c", metalness: 1, roughness: 0.26, envMapIntensity: 2.2 }),
      leather: new THREE.MeshPhysicalMaterial({ color: "#0a0d14", roughness: 0.62, bumpMap: bump, bumpScale: 1.4, clearcoat: 0.25, clearcoatRoughness: 0.5 }),
      paper: new THREE.MeshStandardMaterial({ color: "#eef3fa", roughness: 0.92, bumpMap: bump, bumpScale: 0.25 }),
      ring: new THREE.MeshStandardMaterial({ map: knurl(), metalness: 0.7, roughness: 0.35 }),
    };
  }, []);
}

/** I · Discografía: giradiscos de lujo con laca negra, plato cromado, brazo en S y la funda apoyada. */
export function TurntablePro({ m }: { m: M }) {
  const vinyl = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const cover = useTexture("/cover.webp");
  const groove = useMemo(() => grooves(), []);
  const mt = useMats();
  const armTube = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.035, 0), new THREE.Vector3(-0.1, 0.035, -0.01), new THREE.Vector3(-0.22, 0.03, 0.02), new THREE.Vector3(-0.31, 0.025, 0.06)]), 28, 0.0075, 10),
    [],
  );
  useFrame((s, dt) => {
    if (vinyl.current) vinyl.current.rotation.y -= dt * 3.2;
    if (arm.current) arm.current.rotation.y = 0.45 + Math.sin(s.clock.elapsedTime * 0.7) * 0.012;
  });
  const side = { color: "#0d1424", roughness: 0.6 };
  return (
    <group rotation-y={-0.2} scale={1.12}>
      {/* caja de laca negra con chapa de aluminio */}
      <RoundedBox args={[0.98, 0.13, 0.7]} radius={0.028} smoothness={4} position={[0, -0.5, 0.08]} material={mt.lacquer} />
      <RoundedBox args={[0.94, 0.012, 0.66]} radius={0.01} smoothness={3} position={[0, -0.438, 0.08]} material={mt.brushed} />
      <mesh position={[0, -0.5, 0.08]} material={m.blueLine}>
        <boxGeometry args={[0.99, 0.004, 0.71]} />
      </mesh>
      {[[-0.43, -0.22], [0.43, -0.22], [-0.43, 0.38], [0.43, 0.38]].map(([x, z], i) => (
        <mesh key={i} position={[x, -0.575, z]} material={mt.chrome}>
          <cylinderGeometry args={[0.04, 0.05, 0.03, 20]} />
        </mesh>
      ))}

      {/* plato: base cromada, fieltro, disco de vinilo y etiqueta */}
      <mesh position={[-0.1, -0.418, 0.08]} material={mt.chrome}>
        <cylinderGeometry args={[0.31, 0.31, 0.03, 72]} />
      </mesh>
      <mesh position={[-0.1, -0.4, 0.08]} material={mt.rubber}>
        <cylinderGeometry args={[0.295, 0.295, 0.008, 72]} />
      </mesh>
      <group ref={vinyl} position={[-0.1, -0.392, 0.08]}>
        <mesh>
          <cylinderGeometry args={[0.285, 0.285, 0.014, 96]} />
          <meshPhysicalMaterial map={groove} roughness={0.16} metalness={0.5} clearcoat={0.6} envMapIntensity={2.2} />
        </mesh>
        <mesh position-y={0.0078} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.1, 48]} />
          <meshStandardMaterial map={cover} roughness={0.55} />
        </mesh>
        <mesh position-y={0.009} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.1, 0.104, 48]} />
          <meshStandardMaterial color="#d8dde6" metalness={1} roughness={0.2} />
        </mesh>
      </group>
      <mesh position={[-0.1, -0.37, 0.08]} material={mt.chrome}>
        <cylinderGeometry args={[0.0065, 0.0065, 0.05, 12]} />
      </mesh>

      {/* mandos: arranque y velocidad */}
      <mesh position={[0.36, -0.425, 0.3]} material={mt.chrome}>
        <cylinderGeometry args={[0.032, 0.034, 0.02, 28]} />
      </mesh>
      <mesh position={[0.36, -0.414, 0.3]} material={mt.rubber}>
        <cylinderGeometry args={[0.022, 0.022, 0.006, 24]} />
      </mesh>
      <mesh position={[0.26, -0.428, 0.32]} material={mt.chrome}>
        <cylinderGeometry args={[0.012, 0.012, 0.012, 16]} />
      </mesh>

      {/* brazo en S con contrapeso y cabezal */}
      <group ref={arm} position={[0.33, -0.38, -0.14]}>
        <mesh material={mt.chrome}>
          <cylinderGeometry args={[0.042, 0.048, 0.06, 28]} />
        </mesh>
        <mesh position-y={0.04} material={mt.rubber}>
          <cylinderGeometry args={[0.028, 0.032, 0.02, 24]} />
        </mesh>
        <mesh geometry={armTube} material={mt.chrome} />
        <mesh position={[-0.325, 0.022, 0.07]} rotation-y={0.4} material={mt.brushed}>
          <boxGeometry args={[0.075, 0.016, 0.034]} />
        </mesh>
        <mesh position={[-0.342, 0.008, 0.078]} rotation-y={0.4} material={mt.chrome}>
          <coneGeometry args={[0.004, 0.02, 8]} />
        </mesh>
        <mesh position={[0.085, 0.035, 0]} rotation-z={Math.PI / 2} material={mt.ring}>
          <cylinderGeometry args={[0.024, 0.024, 0.05, 28]} />
        </mesh>
        <mesh position={[0.12, 0.035, 0]} rotation-z={Math.PI / 2} material={mt.chrome}>
          <cylinderGeometry args={[0.012, 0.012, 0.02, 16]} />
        </mesh>
      </group>

      {/* funda apoyada detrás */}
      <mesh position={[0.02, -0.25, -0.4]} rotation-x={-0.1}>
        <boxGeometry args={[0.6, 0.6, 0.012]} />
        <meshStandardMaterial attach="material-0" {...side} />
        <meshStandardMaterial attach="material-1" {...side} />
        <meshStandardMaterial attach="material-2" {...side} />
        <meshStandardMaterial attach="material-3" {...side} />
        <meshStandardMaterial attach="material-4" map={cover} roughness={0.4} />
        <meshStandardMaterial attach="material-5" {...side} />
      </mesh>
    </group>
  );
}

/** III · Galería: cámara de telémetro clásica (cuero, cromo, anillos estriados y cristal con tratamiento) con una foto enmarcada. */
export function CameraPro({ m }: { m: M }) {
  const ref = useRef<THREE.Group>(null);
  const cover = useTexture("/fronti/foto-1.jpg");
  const mt = useMats();
  const plate = useMemo(() => engraved([{ text: "FRONTI", size: 120, spacing: 22, color: "#222831" }], 512, 160, "#d6dde8"), []);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.5) * 0.35;
  });
  return (
    <group ref={ref} scale={1.1}>
      {/* foto enmarcada */}
      <group position={[0, -0.12, -0.4]}>
        <RoundedBox args={[0.64, 0.76, 0.045]} radius={0.012} smoothness={3} material={mt.chrome} />
        <mesh position-z={0.026}>
          <planeGeometry args={[0.55, 0.67]} />
          <meshStandardMaterial map={cover} roughness={0.45} />
        </mesh>
      </group>

      <group position={[0, -0.36, 0.1]}>
        {/* cuerpo: cuero con costuras y tapa de cromo */}
        <RoundedBox args={[0.66, 0.2, 0.24]} radius={0.028} smoothness={4} position-y={-0.045} material={mt.leather} />
        <RoundedBox args={[0.66, 0.1, 0.24]} radius={0.03} smoothness={4} position-y={0.07} material={mt.chrome} />
        <RoundedBox args={[0.24, 0.1, 0.19]} radius={0.025} smoothness={4} position={[0, 0.16, 0]} material={mt.chrome} />
        {/* ventanas del visor y del telémetro */}
        <mesh position={[0.2, 0.075, 0.122]}>
          <planeGeometry args={[0.1, 0.05]} />
          <meshPhysicalMaterial color="#0a1a33" metalness={0.2} roughness={0.05} clearcoat={1} envMapIntensity={2.5} />
        </mesh>
        <mesh position={[-0.2, 0.075, 0.122]}>
          <circleGeometry args={[0.03, 24]} />
          <meshPhysicalMaterial color="#0a1a33" metalness={0.2} roughness={0.05} clearcoat={1} envMapIntensity={2.5} />
        </mesh>
        {/* placa con el nombre */}
        <mesh position={[0, 0.115, 0.1205]}>
          <planeGeometry args={[0.17, 0.05]} />
          <meshStandardMaterial map={plate} metalness={0.6} roughness={0.35} />
        </mesh>
        {/* botón de disparo, palanca de avance y rueda de rebobinado */}
        <mesh position={[0.24, 0.135, 0]} material={mt.chrome}>
          <cylinderGeometry args={[0.032, 0.036, 0.03, 28]} />
        </mesh>
        <mesh position={[0.24, 0.158, 0]} material={mt.brass}>
          <cylinderGeometry args={[0.018, 0.018, 0.016, 20]} />
        </mesh>
        <mesh position={[-0.26, 0.145, 0]} material={mt.ring}>
          <cylinderGeometry args={[0.04, 0.04, 0.04, 36]} />
        </mesh>
        <mesh position={[-0.12, 0.13, -0.06]} rotation-z={0.5} material={mt.chrome}>
          <boxGeometry args={[0.1, 0.012, 0.024]} />
        </mesh>
        {/* argollas de la correa */}
        {[-0.34, 0.34].map((x) => (
          <mesh key={x} position={[x, 0.05, 0]} rotation-y={Math.PI / 2} material={mt.chrome}>
            <torusGeometry args={[0.022, 0.006, 8, 20]} />
          </mesh>
        ))}

        {/* objetivo: montura, anillo de enfoque estriado, anillo de diafragma, bisel y cristal */}
        <group position={[0, 0.0, 0.12]} rotation-x={Math.PI / 2}>
          <mesh position-y={0.02} material={mt.chrome}>
            <cylinderGeometry args={[0.16, 0.16, 0.04, 64]} />
          </mesh>
          <mesh position-y={0.075} material={mt.ring}>
            <cylinderGeometry args={[0.14, 0.14, 0.07, 64]} />
          </mesh>
          <mesh position-y={0.125} material={mt.brushed}>
            <cylinderGeometry args={[0.13, 0.13, 0.03, 64]} />
          </mesh>
          <mesh position-y={0.165} material={mt.ring}>
            <cylinderGeometry args={[0.12, 0.12, 0.05, 64]} />
          </mesh>
          <mesh position-y={0.195} material={mt.chrome}>
            <torusGeometry args={[0.105, 0.01, 12, 56]} rotation-x={0} />
          </mesh>
          {/* lente */}
          <mesh position-y={0.19}>
            <cylinderGeometry args={[0.1, 0.1, 0.012, 56]} />
            <meshPhysicalMaterial color="#0c2b5e" metalness={0.9} roughness={0.02} envMapIntensity={3.2} clearcoat={1} iridescence={1} iridescenceIOR={1.6} />
          </mesh>
          <mesh position-y={0.2} rotation-x={0}>
            <circleGeometry args={[0.05, 32]} />
            <meshBasicMaterial color={[0.5, 1.0, 2.4]} toneMapped={false} transparent opacity={0.8} />
          </mesh>
          <mesh position={[-0.04, 0.202, 0.04]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.014, 16]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** IV · Biografía: libreta de cuero abierta, con cinta marcapáginas, y el lápiz endiamantau encima. */
export function NotebookPro({ m }: { m: M }) {
  const pencil = useRef<THREE.Group>(null);
  const gem = useMemo(() => makeBrilliantGeometry(8), []);
  const mt = useMats();
  const left = useMemo(
    () => engraved([{ text: "Presión", size: 72, italic: true, font: "serif", color: "#16345f" }, { text: "Brillo", size: 72, italic: true, font: "serif", color: "#16345f" }, { text: "Tiempo", size: 72, italic: true, font: "serif", color: "#16345f" }], 512, 640, "#eef3fa"),
    [],
  );
  const right = useMemo(() => engraved([{ text: "El Lápiz", size: 84, italic: true, font: "serif", color: "#16345f" }, { text: "ENDIAMANTAU", size: 52, spacing: 8, color: "#2a5aa8" }], 512, 640, "#eef3fa"), []);
  useFrame((s) => {
    if (pencil.current) pencil.current.position.y = -0.3 + Math.sin(s.clock.elapsedTime * 1.2) * 0.02;
  });
  const page = (side: -1 | 1, tex: THREE.Texture) => (
    <group position={[side * 0.235, 0, 0]} rotation-z={-side * 0.045}>
      {/* grosor del bloque de hojas: varias capas ligeramente desplazadas */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[side * i * 0.004, -0.004 + i * 0.0035, -i * 0.002]} material={mt.paper}>
          <boxGeometry args={[0.46 - i * 0.006, 0.004, 0.62 - i * 0.004]} />
        </mesh>
      ))}
      <mesh position={[side * 0.016, 0.0185, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.43, 0.58]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
    </group>
  );
  return (
    <group rotation-y={-0.35} scale={1.08}>
      <RoundedBox args={[1.02, 0.06, 0.72]} radius={0.02} smoothness={3} position-y={-0.52} material={mt.lacquer} />
      <group position-y={-0.46}>
        {/* tapas de cuero y lomo */}
        <RoundedBox args={[0.99, 0.022, 0.67]} radius={0.01} smoothness={3} position-y={-0.012} material={mt.leather} />
        <RoundedBox args={[0.05, 0.034, 0.67]} radius={0.012} smoothness={3} position={[0, -0.004, 0]} material={mt.leather} />
        {page(-1, left)}
        {page(1, right)}
        {/* cinta marcapáginas */}
        <mesh position={[0.02, 0.0, 0.36]} rotation-x={0.12} material={mt.brass}>
          <boxGeometry args={[0.012, 0.002, 0.16]} />
        </mesh>
        {/* costura del lomo */}
        <mesh position={[0, 0.0, 0]} material={mt.brass}>
          <boxGeometry args={[0.003, 0.002, 0.6]} />
        </mesh>
      </group>
      {/* el lápiz endiamantau */}
      <group ref={pencil} position={[0.02, -0.3, 0.06]} rotation={[0, 0.5, 0.18]}>
        <group rotation-z={Math.PI / 2}>
          <mesh>
            <cylinderGeometry args={[0.032, 0.032, 0.6, 6]} />
            <meshPhysicalMaterial color="#143a80" metalness={0.75} roughness={0.2} clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={2} />
          </mesh>
          <mesh position-y={0.17}>
            <cylinderGeometry args={[0.0325, 0.0325, 0.012, 6]} />
            <meshStandardMaterial color="#e6c068" metalness={1} roughness={0.25} />
          </mesh>
          <mesh position-y={0.33} material={mt.brass}>
            <cylinderGeometry args={[0.034, 0.034, 0.07, 28]} />
          </mesh>
          {[0.31, 0.33, 0.35].map((y) => (
            <mesh key={y} position-y={y} material={mt.chrome}>
              <torusGeometry args={[0.0345, 0.0016, 6, 28]} rotation-x={Math.PI / 2} />
            </mesh>
          ))}
          <mesh position-y={0.385}>
            <cylinderGeometry args={[0.03, 0.03, 0.045, 28]} />
            <meshStandardMaterial color="#f0b5c0" roughness={0.85} />
          </mesh>
          <mesh position-y={-0.34}>
            <coneGeometry args={[0.032, 0.08, 6]} />
            <meshStandardMaterial color="#dcc9a0" roughness={0.8} />
          </mesh>
          <mesh geometry={gem} position-y={-0.415} rotation-x={Math.PI} scale={0.03}>
            <meshPhysicalMaterial color="#ffffff" metalness={1} roughness={0.02} envMapIntensity={3.2} iridescence={1} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** V · Contacto: carta lacrada con cera azul y el diamante grabado, y una tarjeta de booking asomando. */
export function LetterPro({ m }: { m: M }) {
  const ref = useRef<THREE.Group>(null);
  const mt = useMats();
  const flap = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.42, 0.27);
    sh.lineTo(0.42, 0.27);
    sh.lineTo(0, -0.08);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 2 });
  }, []);
  const card = useMemo(() => engraved([{ text: "BOOKING", size: 70, spacing: 10, color: "#16345f" }, { text: "& PRENSA", size: 70, spacing: 10, color: "#16345f" }], 512, 320, "#f8fbff"), []);
  const gem = useMemo(() => makeBrilliantGeometry(8), []);
  const wax = useMemo(() => {
    // sello de cera: disco con borde redondeado e irregular
    const pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(0, 0.0));
    pts.push(new THREE.Vector2(0.07, 0.0));
    pts.push(new THREE.Vector2(0.082, 0.006));
    pts.push(new THREE.Vector2(0.086, 0.014));
    pts.push(new THREE.Vector2(0.08, 0.02));
    pts.push(new THREE.Vector2(0.06, 0.02));
    pts.push(new THREE.Vector2(0.0, 0.02));
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.6) * 0.4;
    ref.current.position.y = Math.sin(s.clock.elapsedTime * 1.2) * 0.025;
  });
  const waxMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#1b4fb0", roughness: 0.28, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4, envMapIntensity: 1.6 }), []);
  return (
    <group ref={ref} rotation-x={-0.1} scale={1.08}>
      {/* tarjeta que asoma */}
      <RoundedBox args={[0.66, 0.46, 0.012]} radius={0.004} smoothness={2} position={[0, 0.2, 0]}>
        <meshStandardMaterial map={card} roughness={0.85} />
      </RoundedBox>
      {/* sobre: cuerpo con grano de papel, solapa biselada y bordes */}
      <RoundedBox args={[0.86, 0.56, 0.018]} radius={0.006} smoothness={3} position={[0, -0.05, 0.015]} material={mt.paper} />
      <mesh geometry={flap} position={[0, -0.05, 0.026]}>
        <meshStandardMaterial color="#dbe4f2" roughness={0.86} bumpMap={null} />
      </mesh>
      {/* sello de cera con goteo y el diamante grabado */}
      <group position={[0, -0.115, 0.036]} rotation-x={Math.PI / 2}>
        <mesh geometry={wax} material={waxMat} />
        <mesh position={[0.07, 0.01, 0.045]} material={waxMat}>
          <sphereGeometry args={[0.014, 14, 10]} />
        </mesh>
        <mesh position={[-0.05, 0.01, -0.06]} material={waxMat}>
          <sphereGeometry args={[0.011, 14, 10]} />
        </mesh>
        <mesh geometry={gem} position={[0, 0.02, 0]} scale={0.05} rotation-x={-Math.PI / 2}>
          <meshPhysicalMaterial color="#dbe9ff" metalness={0.95} roughness={0.12} envMapIntensity={2.4} />
        </mesh>
      </group>
      <RoundedBox args={[0.52, 0.02, 0.17]} radius={0.008} smoothness={3} position={[0, -0.5, 0]} material={mt.chrome} />
    </group>
  );
}

/** VI · Tienda: sudadera de la colección colgada de una percha cromada, girando despacio dentro de la urna. */
export function MerchPro({ m }: { m: M }) {
  const g = useRef<THREE.Group>(null);
  const geo = useProductGeo();
  const brand = useBrand();
  const mt = useMats();
  const hanger = useMemo(() => {
    const hook = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.56, 0), new THREE.Vector3(0, 0.7, 0), new THREE.Vector3(0.035, 0.76, 0), new THREE.Vector3(0.0, 0.8, 0), new THREE.Vector3(-0.035, 0.76, 0)]),
      24,
      0.0085,
      8,
    );
    const wire = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([new THREE.Vector3(-0.62, 0.0, 0), new THREE.Vector3(-0.3, 0.36, 0), new THREE.Vector3(0, 0.56, 0), new THREE.Vector3(0.3, 0.36, 0), new THREE.Vector3(0.62, 0.0, 0)], false, "catmullrom", 0.2),
      32,
      0.0085,
      8,
    );
    return { hook, wire };
  }, []);
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.7;
  });
  return (
    <group ref={g} position-y={0.04}>
      <group scale={0.6} position-y={-0.04}>
        <ProductMesh kind="hoodie" color="#0a0f1f" geo={geo} brand={brand} chrome={m.chrome as THREE.Material} />
        <group position={[0, 0.0, 0.0]} scale={0.95}>
          <mesh geometry={hanger.hook} material={mt.chrome} />
          <mesh geometry={hanger.wire} material={mt.chrome} position={[0, 0.0, 0.0]} />
        </group>
      </group>
      <mesh position={[0, -0.5, 0]} material={mt.chrome}>
        <cylinderGeometry args={[0.22, 0.26, 0.02, 48]} />
      </mesh>
    </group>
  );
}
