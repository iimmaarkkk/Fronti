import Link from "next/link";
import { ALBUMS, fmtTime } from "@/lib/data";

/* Texto real y rastreable para buscadores y lectores de pantalla. Se renderiza en el servidor (HTML),
   aunque la experiencia 3D del museo sea interactiva. Todo sale de lib/data.ts: no se inventa nada. */

const SECTIONS = [
  { href: "/discografia", label: "Discografía" },
  { href: "/tour", label: "Tour" },
  { href: "/galeria", label: "Galería" },
  { href: "/biografia", label: "Biografía" },
  { href: "/contacto", label: "Contacto y management" },
  { href: "/tienda", label: "Tienda oficial: Fronti Collection" },
];

export function SeoHome() {
  return (
    <section className="sr-only" aria-label="Resumen de la web oficial de FRONTI">
      <h2>FRONTI — El Lápiz Endiamantau</h2>
      <p>
        Web oficial de FRONTI, rapero, cantante y compositor de Caguas, Puerto Rico. Entra al museo: discografía, tour, galería,
        biografía, contacto y tienda oficial.
      </p>
      <h2>Discografía de FRONTI</h2>
      <ul>
        {ALBUMS.map((a) => (
          <li key={a.id}>
            <Link href="/discografia">
              {a.title} ({a.kind}, {a.year})
            </Link>
          </li>
        ))}
      </ul>
      <nav aria-label="Secciones del museo">
        <ul>
          {SECTIONS.map((s) => (
            <li key={s.href}>
              <Link href={s.href}>{s.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}

export function SeoDiscography() {
  return (
    <section className="sr-only" aria-label="Discografía completa de FRONTI">
      <h2>Discografía completa de FRONTI</h2>
      {ALBUMS.map((a) => (
        <article key={a.id}>
          <h3>
            {a.title} — {a.kind} ({a.year})
          </h3>
          <p>
            <a href={a.apple} rel="noopener">
              Escuchar {a.title} en Apple Music
            </a>
          </p>
          <ol>
            {a.tracks.map((t) => (
              <li key={t.n}>
                {t.title}
                {t.artist ? ` — ${t.artist}` : ""} ({fmtTime(t.ms)})
              </li>
            ))}
          </ol>
        </article>
      ))}
    </section>
  );
}
