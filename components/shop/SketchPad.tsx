"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * "Boceto": hoja de dibujo para cada producto que aún no sale. Pasa el cursor y el lápiz deja una estela de grafito;
 * mantén pulsado y dibuja con tinta de verdad. Al soltar, brotan chispas de diamante. Sin imágenes de producto.
 */
export default function SketchPad({ className = "relative", hint = true }: { className?: string; hint?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const trail = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const raf = useRef(0);
  const idle = useRef(0);
  const [ready, setReady] = useState(false);
  const [strokes, setStrokes] = useState(0);
  const [sparks, setSparks] = useState<{ id: number; x: number; y: number }[]>([]);

  const size = useCallback(() => {
    const w = wrap.current;
    if (!w) return;
    const r = w.getBoundingClientRect();
    const d = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [ink.current, trail.current]) {
      if (!c) continue;
      c.width = Math.max(1, Math.round(r.width * d));
      c.height = Math.max(1, Math.round(r.height * d));
      c.getContext("2d")?.setTransform(d, 0, 0, d, 0, 0);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    size();
    const ro = new ResizeObserver(size);
    if (wrap.current) ro.observe(wrap.current);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [size, ready]);

  // la estela de grafito se desvanece sola
  const fade = useCallback(() => {
    const c = trail.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.09)";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();
    if (performance.now() - idle.current < 1600) raf.current = requestAnimationFrame(fade);
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const move = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const p = pos(e);
    const prev = last.current ?? p;
    const tctx = trail.current?.getContext("2d");
    if (tctx) {
      tctx.strokeStyle = "rgba(60,90,160,0.55)";
      tctx.lineWidth = 2.4;
      tctx.lineCap = "round";
      tctx.beginPath();
      tctx.moveTo(prev.x, prev.y);
      tctx.lineTo(p.x, p.y);
      tctx.stroke();
    }
    if (e.buttons & 1) {
      const ctx = ink.current?.getContext("2d");
      if (ctx) {
        const v = Math.hypot(p.x - prev.x, p.y - prev.y);
        ctx.strokeStyle = "#0a0a0a";
        ctx.lineWidth = Math.max(1.4, 3.6 - v * 0.08);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
    last.current = p;
    idle.current = performance.now();
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(fade);
  };

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    last.current = pos(e);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const up = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const p = pos(e);
    if (e.button === 0) {
      setStrokes((n) => n + 1);
      const id = performance.now();
      setSparks((s) => [...s.slice(-6), { id, x: p.x, y: p.y }]);
      setTimeout(() => setSparks((s) => s.filter((x) => x.id !== id)), 900);
    }
    last.current = null;
  };

  const clear = () => {
    const c = ink.current;
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setStrokes(0);
  };

  return (
    <div ref={wrap} onPointerEnter={() => setReady(true)} onPointerMove={move} onPointerDown={down} onPointerUp={up} onPointerLeave={() => (last.current = null)} className={`group/pad touch-pan-y select-none overflow-hidden bg-[#f5f5f5] ${className}`} style={{ backgroundImage: "linear-gradient(rgba(0,0,0,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.045) 1px,transparent 1px)", backgroundSize: "22px 22px" }}>
      {ready && <canvas ref={ink} className="absolute inset-0 h-full w-full" />}
      {ready && <canvas ref={trail} className="pointer-events-none absolute inset-0 h-full w-full" />}
      {sparks.map((s) => (
        <span key={s.id} aria-hidden className="pointer-events-none absolute" style={{ left: s.x, top: s.y }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i key={i} className="keep-round absolute block size-1.5 bg-black [animation:padSpark_0.85s_ease-out_forwards]" style={{ ["--a" as string]: `${i * 60}deg` }} />
          ))}
        </span>
      ))}
      {hint && (
        <span className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[0.58rem] font-bold uppercase tracking-[0.2em] text-black/35 transition-opacity group-hover/pad:opacity-0">
          {strokes ? `${strokes} trazo${strokes === 1 ? "" : "s"}` : "Dibuja aquí con el lápiz"}
        </span>
      )}
      {strokes > 0 && (
        <button type="button" onClick={clear} className="absolute right-2.5 top-2.5 z-10 border border-black/30 bg-[#fff]/80 px-2 py-1 text-[0.55rem] font-bold uppercase tracking-[0.16em] opacity-0 transition-opacity hover:bg-black hover:text-[#fff] group-hover/pad:opacity-100">
          Borrar
        </button>
      )}
    </div>
  );
}
