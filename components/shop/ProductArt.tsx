import type { Kind } from "@/lib/shop";

const GEM = "M20 4h60l18 26-48 58L2 30z";
const GEM_LINES = "M2 30h96M36 30l14 58 14-58M20 4l16 26M80 4L64 30M36 30L50 4l14 26";

function Gem({ x, y, w }: { x: number; y: number; w: number }) {
  const s = w / 100;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={GEM} fill="url(#pa-gem)" stroke="#e3efff" strokeWidth="1.5" strokeLinejoin="round" />
      <path d={GEM_LINES} fill="none" stroke="#041026" strokeOpacity=".35" strokeWidth="1.2" />
    </g>
  );
}

const VB: Record<Kind, [number, number]> = {
  tee: [200, 200],
  hoodie: [200, 220],
  cap: [200, 130],
  vinyl: [160, 160],
  poster: [120, 160],
  box: [220, 150],
  lighter: [70, 130],
  papers: [90, 130],
  key: [70, 150],
  pencil: [260, 36],
  tote: [160, 190],
};

/** Ilustración vectorial de cada producto (se usa si el producto no tiene foto). */
export default function ProductArt({ kind, color = "#0a0f1f", className = "" }: { kind: Kind; color?: string; className?: string }) {
  const [w, h] = VB[kind];
  const light = /^#(e|f|d)/i.test(color);
  const ink = light ? "#071022" : "#e3efff";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} role="img" aria-hidden>
      <defs>
        <linearGradient id="pa-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3efff" />
          <stop offset=".45" stopColor="#7fb8ff" />
          <stop offset="1" stopColor="#1c4fa0" />
        </linearGradient>
      </defs>
      {kind === "tee" && (
        <>
          <path d="M62 14c10 12 26 18 38 18s28-6 38-18l44 20 24 46-34 14-8-22v108H36V72l-8 22L-6 80 18 34z" fill={color} stroke="rgba(255,255,255,.28)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M62 14c10 16 26 22 38 22s28-6 38-22" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="3" />
          <Gem x={72} y={58} w={56} />
          <text x="100" y="132" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontWeight="700" fontSize="17" fill={ink} letterSpacing="4">FRONTI</text>
        </>
      )}
      {kind === "hoodie" && (
        <>
          <path d="M56 22c4-14 22-20 44-20s40 6 44 20l42 22 20 90-30 8-8-36v116H38V106l-8 36-30-8 20-90z" fill={color} stroke="rgba(255,255,255,.28)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M62 24c8 26 24 40 38 40s30-14 38-40" fill="rgba(0,0,0,.35)" stroke="rgba(255,255,255,.3)" strokeWidth="2" />
          <path d="M88 62v34M112 62v34" stroke="#cfe3ff" strokeWidth="3" strokeLinecap="round" />
          <path d="M62 168h76l10 38H52z" fill="rgba(0,0,0,.3)" stroke="rgba(255,255,255,.25)" strokeWidth="1.5" />
          <Gem x={76} y={106} w={48} />
          <text x="100" y="164" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontWeight="700" fontSize="13" fill={ink} letterSpacing="3">FRONTI</text>
        </>
      )}
      {kind === "cap" && (
        <>
          <path d="M24 88C24 36 60 8 100 8s76 28 76 80z" fill={color} stroke="rgba(255,255,255,.28)" strokeWidth="1.5" />
          <path d="M100 8v80M62 16c-10 20-12 44-12 72M138 16c10 20 12 44 12 72" stroke="rgba(255,255,255,.14)" fill="none" />
          <path d="M10 92c40-16 120-16 160 0 20 6 20 22 0 24-50 8-110 8-160 0-18-3-18-20 0-24z" fill="#0d1a38" stroke="rgba(255,255,255,.25)" />
          <Gem x={80} y={26} w={40} />
        </>
      )}
      {kind === "vinyl" && (
        <>
          <circle cx="80" cy="80" r="76" fill="#05070d" stroke="#233b66" strokeWidth="2" />
          <g fill="none" stroke="#16253f">
            <circle cx="80" cy="80" r="62" />
            <circle cx="80" cy="80" r="52" />
            <circle cx="80" cy="80" r="42" />
          </g>
          <circle cx="80" cy="80" r="26" fill="url(#pa-gem)" />
          <circle cx="80" cy="80" r="4" fill="#050b1a" />
        </>
      )}
      {kind === "poster" && (
        <>
          <rect x="4" y="4" width="112" height="152" fill="#060d1f" stroke="#7fb8ff" strokeWidth="2" />
          <Gem x={22} y={30} w={76} />
          <text x="60" y="126" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontWeight="700" fontSize="16" fill="#e3efff" letterSpacing="3">FRONTI</text>
          <text x="60" y="142" textAnchor="middle" fontSize="6.5" fill="#7fb8ff" letterSpacing="1.6">SALA I · EL LÁPIZ ENDIAMANTAU</text>
        </>
      )}
      {kind === "box" && (
        <>
          <path d="M20 50l90-34 100 30-92 40z" fill="#2a1a10" stroke="#e3b97a" strokeWidth="1.5" />
          <path d="M20 50l98 36v50L20 100z" fill="#1d120b" stroke="#e3b97a" strokeWidth="1.5" />
          <path d="M118 86l92-40v52l-92 38z" fill="#33210f" stroke="#e3b97a" strokeWidth="1.5" />
          <path d="M26 66l86 32" stroke="#7fb8ff" strokeWidth="2" />
        </>
      )}
      {kind === "lighter" && (
        <>
          <rect x="6" y="38" width="58" height="88" rx="9" fill="url(#pa-gem)" stroke="#e3efff" />
          <rect x="6" y="14" width="58" height="26" rx="7" fill="#1b3f7a" stroke="#e3efff" />
          <path d="M35 14c-8-10 0-14 0-14s10 6 0 14z" fill="#9fd0ff" />
        </>
      )}
      {kind === "papers" && (
        <>
          <rect x="6" y="6" width="78" height="118" rx="6" fill="#071022" stroke="#7fb8ff" strokeWidth="2" />
          <Gem x={22} y={26} w={46} />
          <text x="45" y="96" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontWeight="700" fontSize="11" fill="#e3efff" letterSpacing="2">FRONTI</text>
          <text x="45" y="110" textAnchor="middle" fontSize="6" fill="#7fb8ff" letterSpacing="1.5">PAPELILLOS · KING SIZE</text>
        </>
      )}
      {kind === "key" && (
        <>
          <circle cx="35" cy="14" r="10" fill="none" stroke="#cfe3ff" strokeWidth="4" />
          <path d="M35 24v26" stroke="#cfe3ff" strokeWidth="3" />
          <Gem x={6} y={48} w={58} />
        </>
      )}
      {kind === "pencil" && (
        <>
          <path d="M2 18l36-14h210v28H38z" fill="#0b1830" stroke="#7fb8ff" />
          <path d="M2 18l36-14v28z" fill="url(#pa-gem)" />
          <path d="M60 4v28M72 4v28" stroke="#7fb8ff" strokeOpacity=".6" />
          <rect x="236" y="4" width="22" height="28" fill="#a9d0ff" />
        </>
      )}
      {kind === "tote" && (
        <>
          <path d="M52 52c0-40 56-40 56 0" fill="none" stroke="#cfe3ff" strokeWidth="5" />
          <path d="M20 52h120l8 130H12z" fill="#d9e6f7" stroke="rgba(0,0,0,.25)" />
          <Gem x={58} y={86} w={44} />
          <text x="80" y="150" textAnchor="middle" fontFamily="var(--font-cinzel), serif" fontWeight="700" fontSize="12" fill="#071022" letterSpacing="3">MUSEO</text>
        </>
      )}
    </svg>
  );
}
