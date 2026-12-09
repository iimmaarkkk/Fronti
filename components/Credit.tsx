const RIMAS_URL = "https://rimasmusic.com";
const MARC_URL = "https://mvrkdev.es";

/** Crédito de la web: una colaboración entre Rimas Entertainment y Marc González; cada nombre lleva a su propia web. */
export default function Credit({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  const text = light ? "text-black/45" : "text-white/45";
  const strong = light ? "text-[#0a0a0a]" : "text-white";
  const arrow = light ? "text-black/40 group-hover:text-black" : "text-white/40 group-hover:text-white";
  const link = "group inline-flex items-center gap-1 whitespace-nowrap rounded-full text-[11px] font-bold transition-opacity hover:opacity-70";
  const Arrow = () => (
    <svg viewBox="0 0 24 24" className={`size-3 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${arrow}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
  return (
    <div className={`inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border px-3 py-1 normal-case tracking-normal ${light ? "border-black/20" : "border-white/15"}`}>
      {!compact && <span className={`text-[10px] ${text}`}>A collab between</span>}
      <a href={RIMAS_URL} target="_blank" rel="noopener noreferrer" className={`${link} ${strong}`}>
        Rimas Entertainment
        <Arrow />
      </a>
      <span className={`text-[10px] ${text}`}>{compact ? "×" : "&"}</span>
      <a href={MARC_URL} target="_blank" rel="noopener noreferrer" className={`${link} ${strong}`}>
        <span className={`keep-round flex size-5 shrink-0 items-center justify-center rounded-full text-[8px] font-black italic ${light ? "bg-[#0a0a0a] text-[#fff]" : "bg-white text-black"}`}>MG</span>
        Marc González
        <Arrow />
      </a>
    </div>
  );
}
