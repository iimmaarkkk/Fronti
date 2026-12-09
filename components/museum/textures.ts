import * as THREE from "three";

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Mármol procedural: base + vetas suaves con desenfoque. */
export function marble(base: string, vein: string, seed = 7, size = 1024, veins = 46, goldVein = false) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);

  // nubes de tono
  for (let i = 0; i < 26; i++) {
    const x = r() * size, y = r() * size, rad = size * (0.1 + r() * 0.35);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(255,255,255,${0.012 + r() * 0.02})`);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
  }

  const draw = (color: string, n: number, wMax: number, alpha: number) => {
    for (let i = 0; i < n; i++) {
      let x = r() * size, y = r() * size;
      let a = r() * Math.PI * 2;
      g.beginPath();
      g.moveTo(x, y);
      const segs = 18 + r() * 30;
      for (let s = 0; s < segs; s++) {
        a += (r() - 0.5) * 0.7;
        const len = 10 + r() * 30;
        x += Math.cos(a) * len;
        y += Math.sin(a) * len;
        g.lineTo(x, y);
      }
      g.strokeStyle = color;
      g.globalAlpha = alpha * (0.3 + r() * 0.7);
      g.lineWidth = 0.4 + r() * wMax;
      g.stroke();
    }
    g.globalAlpha = 1;
    g.shadowBlur = 0;
  };
  draw(vein, veins, 2.6, 0.55);
  draw(vein, veins * 2, 0.8, 0.35);
  if (goldVein) draw("#6fb2ff", 8, 1.6, 0.6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Surcos de vinilo. */
export function grooves(size = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#050505";
  g.fillRect(0, 0, size, size);
  for (let r = size * 0.18; r < size * 0.5; r += 1.6) {
    g.strokeStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.05})`;
    g.beginPath();
    g.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Halo cálido para el fondo iluminado de cada nicho. */
export function glow(inner = "rgba(150,205,255,0.55)") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 170, 10, 128, 220, 300);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.5, "rgba(40,90,160,0.14)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Casetones de la cúpula. */
export function coffers(size = 1024) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b0b0d";
  g.fillRect(0, 0, size, size);
  const n = 16;
  const cell = size / n;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = i * cell, y = j * cell;
      g.fillStyle = "#16161a";
      g.fillRect(x + cell * 0.12, y + cell * 0.12, cell * 0.76, cell * 0.76);
      g.fillStyle = "#08080a";
      g.fillRect(x + cell * 0.24, y + cell * 0.24, cell * 0.52, cell * 0.52);
      g.fillStyle = "rgba(120,190,255,0.35)";
      g.fillRect(x + cell * 0.47, y + cell * 0.47, cell * 0.06, cell * 0.06);
    }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Contornos muy simplificados de los continentes (lat, lon) para el globo del Tour.
const LAND: [number, number][][] = [
  [[70,-165],[72,-140],[70,-100],[75,-90],[65,-65],[52,-56],[45,-64],[42,-70],[35,-76],[30,-81],[25,-80],[29,-83],[30,-90],[28,-97],[22,-98],[18,-95],[21,-87],[16,-88],[15,-84],[10,-83],[8,-79],[8,-77],[15,-92],[20,-105],[23,-110],[32,-117],[40,-124],[48,-125],[55,-131],[60,-147],[58,-158],[65,-168]],
  [[12,-72],[10,-62],[5,-52],[0,-50],[-5,-35],[-10,-36],[-23,-42],[-30,-50],[-38,-57],[-42,-63],[-52,-68],[-55,-70],[-50,-75],[-40,-73],[-30,-71],[-18,-70],[-5,-81],[2,-79],[8,-77]],
  [[36,-9],[43,-9],[44,-1],[48,-5],[51,2],[54,8],[57,8],[58,6],[62,5],[70,20],[71,28],[69,40],[60,40],[55,30],[46,30],[45,37],[41,29],[40,26],[38,22],[40,20],[45,13],[40,18],[38,16],[44,8],[43,3],[41,1],[37,-1]],
  [[35,-6],[37,10],[33,11],[31,20],[31,32],[22,37],[12,43],[11,51],[2,46],[-5,40],[-15,41],[-25,35],[-34,26],[-34,18],[-28,15],[-17,12],[-6,12],[4,9],[5,-2],[5,-8],[10,-15],[15,-17],[21,-17],[27,-13],[31,-10]],
  [[41,29],[42,42],[40,50],[37,55],[25,57],[22,60],[25,67],[20,73],[8,77],[20,87],[22,92],[15,98],[8,98],[1,104],[10,106],[21,108],[23,117],[31,122],[39,118],[40,124],[35,129],[43,131],[53,141],[60,150],[62,163],[66,180],[72,140],[77,105],[73,80],[70,60],[68,45],[60,40],[55,30],[46,30],[45,37]],
  [[-11,131],[-12,137],[-17,141],[-11,142],[-20,149],[-28,154],[-38,147],[-38,140],[-32,133],[-35,117],[-22,113],[-14,126]],
  [[60,-45],[70,-22],[82,-30],[83,-50],[77,-70],[70,-55]],
  [[50,-5],[51,1],[53,0],[58,-3],[58,-6],[55,-6],[52,-4]],
  [[-12,49],[-25,47],[-25,44],[-16,44]],
  [[31,130],[35,135],[38,141],[42,142],[40,140],[35,133]],
];

/** Mapamundi equirectangular azul diamante con ciudades encendidas. */
export function worldMap(cities: [number, number][]) {
  const w = 1024, h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const sea = g.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, "#04101f");
  sea.addColorStop(0.5, "#082345");
  sea.addColorStop(1, "#04101f");
  g.fillStyle = sea;
  g.fillRect(0, 0, w, h);
  const px = ([lat, lon]: [number, number]) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h] as const;
  g.fillStyle = "#9cc8ff";
  g.strokeStyle = "#e6f2ff";
  g.lineWidth = 1.2;
  g.shadowColor = "#6fb2ff";
  g.shadowBlur = 8;
  for (const poly of LAND) {
    g.beginPath();
    poly.forEach((p, i) => {
      const [x, y] = px(p);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.closePath();
    g.globalAlpha = 0.85;
    g.fill();
    g.globalAlpha = 1;
    g.stroke();
  }
  g.shadowBlur = 0;
  // retícula de meridianos y paralelos
  g.strokeStyle = "rgba(160,205,255,0.18)";
  g.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  for (const city of cities) {
    const [x, y] = px(city);
    const gr = g.createRadialGradient(x, y, 0, x, y, 12);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.3, "rgba(140,200,255,0.9)");
    gr.addColorStop(1, "rgba(140,200,255,0)");
    g.fillStyle = gr;
    g.fillRect(x - 12, y - 12, 24, 24);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Halo radial (charcos de luz en el suelo). */
export function radial(color = "170,205,255") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${color},0.9)`);
  gr.addColorStop(0.4, `rgba(${color},0.3)`);
  gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Degradado vertical para el haz de luz del óculo (arriba intenso, abajo se apaga). */
export function beam() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(220,238,255,0.95)");
  gr.addColorStop(0.6, "rgba(150,195,255,0.25)");
  gr.addColorStop(1, "rgba(120,170,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type Line = { text: string; size: number; italic?: boolean; spacing?: number; color?: string; font?: "display" | "serif" };

const fontVar = (f: "display" | "serif") => getComputedStyle(document.documentElement).getPropertyValue(f === "display" ? "--font-cinzel" : "--font-cormorant").trim() || "Georgia, serif";

/** Texto grabado (placas, friso, páginas) con las tipografías de la web. Se redibuja al cargar la fuente. */
export function engraved(lines: Line[], w = 2048, h = 320, bg = "#d8dde4", glow = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const draw = () => {
    g.clearRect(0, 0, w, h);
    if (bg !== "transparent") {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.textAlign = "center";
    g.textBaseline = "top";
    const ctx = g as CanvasRenderingContext2D & { letterSpacing: string };
    const weight = (l: Line) => (l.font === "serif" ? 500 : 600);
    // ajusta cada línea al ancho disponible
    const sized = lines.map((l) => {
      const fam = fontVar(l.font ?? "display");
      let size = l.size;
      for (let k = 0; k < 8; k++) {
        ctx.font = `${l.italic ? "italic " : ""}${weight(l)} ${size}px ${fam}`;
        ctx.letterSpacing = `${(l.spacing ?? 0) * (size / l.size)}px`;
        if (g.measureText(l.text).width <= w * 0.9) break;
        size *= 0.92;
      }
      return { l, size, fam };
    });
    const total = sized.reduce((a, s) => a + s.size * 1.3, 0);
    let y = (h - total) / 2;
    for (const { l, size, fam } of sized) {
      ctx.font = `${l.italic ? "italic " : ""}${weight(l)} ${size}px ${fam}`;
      ctx.letterSpacing = `${(l.spacing ?? 0) * (size / l.size)}px`;
      if (glow) {
        g.shadowColor = "rgba(127,184,255,0.55)";
        g.shadowBlur = 14;
      } else {
        g.fillStyle = "rgba(255,255,255,0.55)";
        g.fillText(l.text, w / 2, y + 2);
      }
      g.fillStyle = l.color ?? "#2a3442";
      g.fillText(l.text, w / 2, y);
      g.shadowBlur = 0;
      y += size * 1.3;
    }
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // espera a que carguen las fuentes web y redibuja
  const fams = [...new Set(lines.map((l) => fontVar(l.font ?? "display")))];
  void Promise.all(fams.map((f) => document.fonts.load(`600 40px ${f}`).catch(() => null))).then(() => {
    draw();
    tex.needsUpdate = true;
  });
  return tex;
}
