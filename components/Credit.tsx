/** Crédito de la web: mismo diseño que el pie de Luar La L (píldora con monograma MG). */
export default function Credit({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <a
      href="https://mvrkdev.es"
      target="_blank"
      rel="noopener noreferrer"
      className={`group inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 max-[359px]:pr-1 normal-case tracking-normal transition-colors ${light ? "border-black/20 hover:border-black" : "border-white/15 hover:border-white/50"}`}
    >
      <span className={`keep-round flex size-5 shrink-0 items-center justify-center rounded-full text-[8px] font-black italic ${light ? "bg-[#0a0a0a] text-[#fff]" : "bg-white text-black"}`}>MG</span>
      {!compact && <span className={`text-[10px] ${light ? "text-black/45" : "text-white/45"}`}>Hecha por</span>}
      <span className={`whitespace-nowrap text-[11px] font-bold max-[359px]:hidden ${light ? "text-[#0a0a0a]" : "text-white"}`}>Marc González</span>
      <svg viewBox="0 0 24 24" className={`size-3 max-[359px]:hidden transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${light ? "text-black/40 group-hover:text-black" : "text-white/40 group-hover:text-white"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
    </a>
  );
}
