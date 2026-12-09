const RIMAS_URL = "https://rimasmusic.com";
const MARC_URL = "https://mvrkdev.es";

/** Crédito de la web: Rimas Entertainment × Marc González. Recuadro blanco con cada nombre en su propio cuadrado; cada uno lleva a su web. */
export default function Credit({ light = false }: { compact?: boolean; light?: boolean }) {
  const box =
    "whitespace-nowrap rounded-md border-2 border-[#0a0a0a] px-2 py-1 text-center text-[10px] font-bold leading-none text-[#0a0a0a] transition-colors hover:bg-[#0a0a0a] hover:text-white sm:px-2.5 sm:py-1.5 sm:text-[11px]";
  return (
    <div className={`inline-flex max-w-full flex-col items-center justify-center gap-0.5 rounded-xl sm:flex-row sm:gap-1.5 border bg-white p-1.5 normal-case tracking-normal ${light ? "border-black/30" : "border-white shadow-[0_0_18px_rgba(255,255,255,0.25)]"}`}>
      <span className="whitespace-nowrap px-1 text-[10px] font-bold leading-none text-[#0a0a0a] sm:text-[11px]">A collab between</span>
      <a href={RIMAS_URL} target="_blank" rel="noopener noreferrer" className={box}>
        Rimas Entertainment
      </a>
      <span aria-hidden className="text-[11px] font-bold leading-none text-[#0a0a0a] sm:text-[12px]">×</span>
      <a href={MARC_URL} target="_blank" rel="noopener noreferrer" className={box}>
        Marc González
      </a>
    </div>
  );
}
