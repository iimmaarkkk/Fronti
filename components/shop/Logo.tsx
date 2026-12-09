/** Logotipo de la cabecera: diamante central con dos diamantes pequeños a los lados, unidos por una línea fina. Trazo limpio, sin círculo. */
const GEM = "M20 4h60l18 26-48 58L2 30z";
const FACETS = "M2 30h96M36 30l14 58 14-58M20 4l16 26M80 4L64 30M36 30L50 4l14 26";

function G({ x, y, s, w }: { x: number; y: number; s: number; w: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <path d={GEM} strokeWidth={w} />
      <path d={FACETS} strokeWidth={w * 0.75} />
    </g>
  );
}

export default function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 70" className={className} role="img" aria-label="Fronti" fill="none">
      <G x={27} y={23.5} s={0.26} w={6.4} />
      <G x={167} y={23.5} s={0.26} w={6.4} />
      <path d="M56 35h20M144 35h20" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" />
      <G x={79} y={7.5} s={0.64} w={3.4} />
    </svg>
  );
}
