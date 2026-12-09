import * as THREE from "three";

/** Brillante de 8 facetas, sombreado plano. */
export function makeDiamondGeometry() {
  const profile = [
    [0, -1.2],
    [0.98, 0.1],
    [1.0, 0.26],
    [0.62, 0.64],
    [0, 0.64],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const flat = new THREE.LatheGeometry(profile, 8).toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/**
 * Brillante de talla redonda con facetas de verdad: mesa, facetas estrella, biseles, filetín (girdle),
 * facetas del pabellón y culata. Se construye con anillos que giran media vuelta entre sí (así salen las
 * facetas triangulares que se alternan) y sombreado plano, para que cada cara refracte y refleje por separado.
 */
export function makeBrilliantGeometry(n = 8) {
  // y, radio, desfase en pasos (0 o 0,5)
  const rings: [number, number, number][] = [
    [0.62, 0.6, 0], // borde de la mesa
    [0.42, 0.84, 0.5], // facetas estrella
    [0.22, 1.0, 0], // filetín superior
    [0.12, 1.0, 0], // filetín inferior
    [-0.28, 0.66, 0.5], // facetas principales del pabellón
    [-0.7, 0.3, 0], // pabellón bajo
  ];
  const culet = new THREE.Vector3(0, -1.22, 0);
  const tableCenter = new THREE.Vector3(0, 0.62, 0);
  const at = (r: number, k: number, off: number, y: number) => {
    const a = ((k + off) / n) * Math.PI * 2;
    return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  const pts: number[] = [];
  const tmpN = new THREE.Vector3();
  const tmpC = new THREE.Vector3();
  // cada triángulo se orienta hacia fuera (si el orden de los vértices estuviera al revés, la cara se vería hueca)
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    tmpN.subVectors(b, a).cross(tmpC.subVectors(c, a));
    tmpC.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    tmpC.y -= 0.1;
    if (tmpN.dot(tmpC) < 0) pts.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z);
    else pts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  // mesa
  for (let k = 0; k < n; k++) tri(tableCenter, at(rings[0][1], k + 1, rings[0][2], rings[0][0]), at(rings[0][1], k, rings[0][2], rings[0][0]));

  // bandas entre anillos consecutivos
  for (let i = 0; i < rings.length - 1; i++) {
    const [y1, r1, o1] = rings[i];
    const [y2, r2, o2] = rings[i + 1];
    for (let k = 0; k < n; k++) {
      const a0 = at(r1, k, o1, y1);
      const a1 = at(r1, k + 1, o1, y1);
      const b0 = at(r2, k, o2, y2);
      const b1 = at(r2, k + 1, o2, y2);
      if (o1 === o2) {
        // mismos ángulos: un cuadrilátero (dos triángulos)
        tri(a0, b0, a1);
        tri(a1, b0, b1);
      } else if (o2 > o1) {
        // el anillo de abajo está desfasado media vuelta hacia delante: triángulos que se alternan
        const bm = at(r2, k, o2, y2);
        const bp = at(r2, k - 1, o2, y2);
        tri(a0, bm, a1);
        tri(a0, bp, bm);
      } else {
        const bm = at(r2, k, o2, y2);
        const bp = at(r2, k + 1, o2, y2);
        tri(a0, a1, bp);
        tri(a0, bm, bp);
      }
    }
  }

  // culata
  const last = rings[rings.length - 1];
  for (let k = 0; k < n; k++) tri(at(last[1], k, last[2], last[0]), culet, at(last[1], k + 1, last[2], last[0]));

  // las caras del anillo [-0.28] -> [-0.7] cuando los desfases son distintos (0.5 -> 0) también necesitan orientación coherente
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  geo.computeVertexNormals();
  return geo;
}
