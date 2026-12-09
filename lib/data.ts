// Discografía, portadas y tracklists reales de FRONTI, obtenidos del catálogo público de Apple Music
// (iTunes Search API) en nov 2026. Portadas y previews de 30 s se cargan desde los servidores de Apple.
// Emails y perfiles sociales siguen siendo de ejemplo (TODO).

export const TAGLINE = "El Lápiz Endiamantau";

/** Alto del hero de la home en pantallas: el diamante se anima a lo largo de este scroll. */
export const HERO_SCREENS = 3;

/** Menú del museo (solo se ve dentro del museo) */
export const NAV = [
  { href: "/museo", label: "Lobby", n: "◆" },
  { href: "/discografia", label: "Discografía", n: "I" },
  { href: "/tour", label: "Tour", n: "II" },
  { href: "/tienda", label: "Tienda", n: "III" },
  { href: "/galeria", label: "Galería", n: "IV" },
  { href: "/biografia", label: "Biografía", n: "V" },
  { href: "/contacto", label: "Contacto", n: "VI" },
] as const;

/** Menú de la tienda: cada paso del recorrido */
export const NAV_TIENDA = [
  { step: "entrada", label: "Entrada" },
  { step: "coleccion", label: "Colección" },
  { step: "producto", label: "Producto" },
  { step: "carrito", label: "Carrito" },
  { step: "caja", label: "Caja" },
] as const;

export type SocialName = "instagram" | "youtube" | "spotify" | "tiktok" | "applemusic";

// Instagram verificado por búsqueda (@frontiofficial_); TikTok pendiente de confirmar.
export const SOCIALS: { name: SocialName; label: string; href: string }[] = [
  { name: "instagram", label: "Instagram", href: "https://www.instagram.com/frontiofficial_/" },
  { name: "youtube", label: "YouTube", href: "https://www.youtube.com/results?search_query=FRONTI+El+L%C3%A1piz+Endiamantau" },
  { name: "spotify", label: "Spotify", href: "https://open.spotify.com/search/FRONTI" },
  { name: "tiktok", label: "TikTok", href: "https://tiktok.com/" },
  { name: "applemusic", label: "Apple Music", href: "https://music.apple.com/us/artist/fronti/1690554213" },
];

// Management: El Parce MGMT (https://elparcemgmt.vercel.app) — contactos tomados de su web.
export const MANAGER = {
  name: "El Parce MGMT",
  person: "Andrés Garcés",
  site: "https://elparcemgmt.vercel.app",
  instagram: "https://www.instagram.com/elparcemgmt/",
  city: "San Juan, Puerto Rico",
};
export const CONTACT = {
  booking: "contacto@elparcemgmt.com",
  prensa: "prensa@elparcemgmt.com",
  management: "contacto@elparcemgmt.com",
};

const q = (s: string) => encodeURIComponent(`FRONTI ${s}`);
export const youtubeSearch = (title: string) => `https://www.youtube.com/results?search_query=${q(title)}`;
export const listenLinks = (title: string, apple?: string) => [
  { label: "Apple Music", href: apple ?? `https://music.apple.com/us/search?term=${q(title)}` },
  { label: "Spotify", href: `https://open.spotify.com/search/${q(title)}` },
  { label: "YouTube", href: youtubeSearch(title) },
];

/** Portada de Apple Music a la resolución pedida. */
export const art = (path: string, size = 600) => `https://is1-ssl.mzstatic.com/image/thumb/${path}/${size}x${size}bb.jpg`;
const appleAlbum = (id: number) => `https://music.apple.com/us/album/${id}`;

/** Preview de 30 s: la ruta sale de los primeros bytes del uuid. */
const preview = (v: string, u: string, n: string) => `https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview${v}/v4/${u.slice(0, 2)}/${u.slice(2, 4)}/${u.slice(4, 6)}/${u}/mzaf_${n}.plus.aac.p.m4a`;

export type Track = { n: number; title: string; artist?: string; ms: number; preview: string };
export type Album = {
  id: number;
  title: string;
  kind: "Álbum" | "EP";
  date: string; // YYYY-MM-DD
  year: string;
  cover: string; // ruta de portada (ver art())
  apple: string;
  tracks: Track[];
};

// título | artistas (si hay invitados) | duración ms | versión | uuid | id del mzaf
const parse = (rows: string[]): Track[] =>
  rows.map((r, i) => {
    const [title, artist, ms, v, u, n] = r.split("|");
    return { n: i + 1, title, artist: artist || undefined, ms: Number(ms), preview: preview(v, u, n) };
  });

const mk = (id: number, title: string, kind: Album["kind"], date: string, cover: string, rows: string[]): Album => ({
  id,
  title,
  kind,
  date,
  year: date.slice(0, 4),
  cover,
  apple: appleAlbum(id),
  tracks: parse(rows),
});

// más reciente primero
export const ALBUMS: Album[] = [
  mk(6798802067, "IN GOD'S HANDS", "EP", "2026-08-08", "Music211/v4/b8/9b/46/b89b4662-8c6d-c1cf-5855-2e854aa51fe5/885288197099.jpg", [
    "EN LAS MANOS DE DIOS||155500|211|3a97f1fd-71e5-c811-921e-4290866e35dd|14549375682962990718",
    "AHORA|Fronti & DJ Nelson|119500|221|19337fa8-014a-ea16-15a3-63949b891c58|11197521405219656296",
    "NO TENGO MIEDO||142000|221|94e6c852-8178-d0ab-fbe3-8fb8292cfdac|2748605717803235138",
    "ALELUYA||109500|211|932723ab-b9a2-de16-db03-8b367464f261|12119436261935479418",
    "LA ÚLTIMA CENA||146500|221|0a61b7ec-82dd-18a8-b461-a6945e3acf10|1131793430879784945",
  ]),
  mk(6782994765, "EL DIAMOND FOREVER", "Álbum", "2026-06-25", "Music221/v4/f5/24/00/f5240059-6e6f-4917-3303-e5047bb86a02/820233819374.jpg", [
    "ÁNDELE||142504|211|027e9de9-46f0-ed9f-d6a5-ffa6f6830a1d|6568003330825662510",
    "UNA TÓMBOLA|Fronti & JC Reyes|169033|221|fd7f793a-7dc0-955b-10e8-a59557153cea|155531186555864644",
    "OTRA LÁGRIMA|Fronti & Ñengo Flow|176867|221|a775236a-4595-1631-76a3-6d7596bbd743|15950689016625775871",
    "STEVEN SEAGAL||154800|221|65068eb7-61ed-5fd8-9e3f-9ecce1eab535|4005772732108632670",
    "ROSA||165000|221|e851a59b-b07d-166f-976f-2e5f29d4af7b|14583598921297897082",
    "ROMPE CURVA||115132|221|896d9ca0-17cd-6dbb-eed4-e6b566cd3adc|1901191900486084213",
    "EN EL AIR BNB|Fronti, Brytiago & Ñejo|215567|221|a7b325e7-bbb9-e2c5-d114-fc037beefb8b|12453326891039578502",
    "CLAVA||143633|221|2f0e1c7c-37d9-531c-756a-4a9bfe20751d|15112767641552983564",
    "SWEET|Fronti & VICOGENS|163867|211|d22649b8-c5c7-db09-c4dc-6bb2e28b2fae|3350462440024666725",
    "SPICY (feat. Myke Towers)|Fronti & Brytiago|191580|221|eec5d0c6-62cf-36cf-76fc-6008480a208c|5331752058137902232",
    "GAJO|Fronti & Tutu|188680|221|0d43c184-3179-aac2-9688-0749772c8a28|13358665555825524494",
    "LITE|Fronti & Casper Mágico|180000|211|6622bb03-7831-08ea-122e-eecff2bf45c7|3578898143074981262",
    "EL DIAMOND||105967|211|bbabad79-11b8-97ea-af2a-b014b42806ea|9851162176547145981",
    "EVERYTHING|Fronti & CARABIN3|184100|221|66c6f71e-c912-9e32-1f0f-cb0ffc520110|6128046956633251514",
    "UN MILAGRO|Fronti & Blackinny|189233|211|c30e01cc-4189-5405-f19c-4d054d4b6bf5|12420950117078902335",
    "PERFECTA||153600|221|626bf454-3974-9423-15e5-60e298c8e825|12988640033134819226",
    "MY LOVE||166000|211|e6714483-fd14-2c85-bc07-7faefa456801|3151623130263312032",
    "TAL PARA CUAL|Fronti & GeezyDee|185494|221|b34866b5-f45a-8999-5b11-f19cc4b5d765|10555564794273121355",
    "EL PRIMER BESO|Fronti & De La Ghetto|171433|211|d7c75d07-a617-2766-33f9-9f8b6696c997|12306882313283910079",
    "RED VELVET|Fronti & Mvchoo23|146667|221|8930fe60-2049-790c-b031-2d28c50d5e3c|15548190048921594921",
    "MOONLIGHT|Fronti & Lyanno|162167|221|5fef72a5-97c9-9415-c429-ffce4ee239ee|909290740345387743",
    "NO COMPARTO||144767|221|b9e76daf-2e5c-e3da-5827-66a978f35212|11766689740163640265",
    "DIRIRI|Fronti & J-King y Maximan|200900|221|eae2e98f-f4e3-76fc-6287-a484cb1ba689|10188095755733006918",
    "DIFERENT|Fronti, Juanka & Jouseph Yadiel|227988|211|d5103d3b-9888-6282-d044-d2b445a6e9fb|14291595141107711184",
    "PARANOICO||124100|211|a8d6642c-d92c-36f4-1234-ae3fc876e391|10774797961256557256",
    "NO SON PUROS (feat. Dineropr & Franco \"El Gorilla\")|Fronti, Guelo Star, Omy de Oro & Jozzu|279600|221|ef56c111-caa1-3e3a-19d6-141458663864|5415374190505194042",
  ]),
  mk(1879904746, "El Viejo Yo", "EP", "2026-03-05", "Music211/v4/05/74/b9/0574b991-76bf-40d2-3b34-a9404721f0f9/820200066930.jpg", [
    "EL VIEJO YO||186133|211|42f13103-48bc-5566-b440-c872c4096d2b|16559384428360899326",
    "WALKING IN THE MOON||156933|211|f0b517a3-07ef-87da-6334-afbc88335cb7|17778908791240833922",
    "LONELY|Fronti & Tempo|229567|221|667abb36-cf27-8be8-86a8-a5bc81af7486|8990297211907269855",
    "CRUZANDO EL TEODORO (Remix)|Fronti & Arcángel|251633|221|b1b6295c-c973-49f5-a9ac-cfab39237661|3771071464935767041",
    "STOLEN||161533|221|17aeaf6a-0d8f-7013-f2f2-1f6d33960e13|8079721035943245510",
    "LA DISCUSIÓN|Fronti, White Bear & Christian Ponce|289005|211|844857c8-d9e4-2458-cf9f-ffeb9e20c1f6|10847100432694210603",
    "BOOMERANG|Fronti & Juanka|146000|211|de1a6a2f-0e62-f35e-15e8-511477d203ac|7421064810467970564",
  ]),
  mk(1842485107, "El Diamond", "Álbum", "2025-10-11", "Music221/v4/4d/1b/b3/4d1bb345-82d0-4714-b75e-500dcceaef7a/7956a4fa-3170-4408-8e67-7c249f18adfd.jpg", [
    "Un Sube y Baja||160000|211|0b449f2b-73bc-dfa4-e74d-56d94b7c63bf|17309832699558435605",
    "Winner|Fronti & Hanzel La H|173878|221|ac8b67b4-c9f2-e527-0558-808159899de8|15025767662714687929",
    "La Venta De Perico||163043|221|1fdd18b0-ca54-6eff-f574-776688f5762b|12687537603347366080",
    "Coi Leray|Fronti, Midnvght & Slayter|207462|211|51435930-1bcb-72e2-1b07-7665c40df341|9251285514695360362",
    "YEE|Fronti & Jon Z|146000|221|fe04ddfc-0bf2-f2ab-2afc-65f1b9469ee3|6237683723265301926",
    "Un Kiss||146504|221|da323c24-0259-7280-8567-c430720d2ace|18053066731005526247",
    "Musa Bellacosa||165333|211|0028fca1-caa1-c2a3-7035-e7f18bad1963|9601023083169567369",
    "Malo|Fronti, Conep & Pusho|225652|221|ba44a6a4-0dc6-0c88-746b-ca780a6ecd47|17152679878224656955",
    "Ammunation||163767|221|eea32fd1-7d98-0d99-2dbf-f22a4247b94b|1396573604808875229",
    "Yo Voy|Fronti, Eix & Blackinny|171236|221|fb0e06e0-3e95-ccd0-aa8d-d9e9d00466ee|11405593400542740676",
    "Motivation|Fronti, Jovaan & JEYYFF|271500|221|93f5fd45-2ebd-2258-d79f-de967215bcd6|1586935930282716511",
    "Caribbean Cinemas|Fronti, Sombra PR, Kris Floyd & Tivi Gunz|229565|211|3612a850-9a06-2784-ea02-8949a11699aa|15758435414227099170",
    "The Old Me|Fronti, Hades66 & Miky Woodz|205533|211|43ff925f-61dd-1aef-c18e-da59170fc3ce|9738119306691756638",
    "Abuelo||193263|221|31f1eea8-66b0-fb96-adee-2c625e493eaf|6352548752388278239",
    "Descansa En Paz|Fronti & White Bear|203636|221|fa93b510-1eca-194b-e782-89cea1375eb5|4371101311732800320",
  ]),
  mk(1823254721, "El Lápiz Endiamantau V2 Real Life Shit", "EP", "2025-07-04", "Music211/v4/18/cf/4a/18cf4a20-5ba1-68d8-f9ba-7d44d89961fd/2e3c6c12-1a93-4e14-97da-98bfe04e0243.jpg", [
    "WINNER||137218|221|26695ce8-6568-9037-36e8-f8e756850e3f|6395538509786637053",
    "SO MANY TIMES||193297|211|8a5e26ec-7f10-acd6-51ad-4dda87efa2de|12617206293137167409",
    "REAL SHIT||122900|211|d8a3a197-ad3d-dca9-f655-a92f4d12eb05|16768221006697583543",
    "EL MALO||140876|211|a5d75a0e-3056-2387-d423-9bf9d262aa56|17516578360342724373",
    "CRUZANDO EL TEODORO||185867|211|553b6011-902b-325e-e513-438f9388c509|3269522836527956571",
    "ON||164384|221|302cef02-35a4-811f-2f86-c770bffcf3d1|1658697545152552517",
    "LO QUE TENGO||135000|221|3bd8db54-0b2e-8a9d-4cab-11467f49b952|11669322228830005031",
  ]),
  mk(1785209376, "El Lápiz Endiamantau", "Álbum", "2025-01-03", "Music211/v4/8e/47/a1/8e47a184-e941-731b-493a-220917e438e4/d8a05634-6f4c-4531-9eda-19669aabf5f0.jpg", [
    "Súbele El Volumen||166875|211|b4507fc5-0aba-51ae-e1b1-ca5b898ecdaf|8450851991265705130",
    "No Son Mis Bros||165536|221|6dce6012-c8ba-956d-28d0-7a189423f9ea|14815730365322507509",
    "Me And You||146533|221|00982b04-4114-0ef8-0688-206cc7197f8b|8129819664258861328",
    "Toy En El Club||156444|221|4093d15f-6a5b-589c-bd66-2ecb2be3f06e|2421802093116732883",
    "Coi Leray||134154|221|ece00fef-ded7-a176-2efc-052a6cf780e1|4756879491124525304",
    "Kiri||102622|221|bfcdef76-8283-2020-f3f7-5cb7188f6b65|11414139047582540742",
    "Detrás De Mi Poder||144316|211|2b5a1ef5-6953-2cbc-2ded-2e2ca744faec|6542963422130327448",
    "Warrior||157500|221|b8c52c06-de28-aad1-4e71-708817ea4123|16867878787344524131",
  ]),
];

export type Single = { id: number; title: string; feat?: string; date: string; cover: string; apple: string };
const sg = (id: number, title: string, date: string, cover: string, feat?: string): Single => ({ id, title, feat, date, cover, apple: appleAlbum(id) });

export const SINGLES: Single[] = [
  sg(6825359743, "Gracias a Mí", "2026-10-30", "Music221/v4/63/ff/0b/63ff0bb5-38ce-bc33-c0a0-0cae101b3519/712132244695_cover.jpg"),
  sg(6819893875, "MÁKINA", "2026-10-08", "Music221/v4/c4/8e/b0/c48eb08c-d14c-8a42-ac2a-6c3567cdc9fc/885288824612.jpg"),
  sg(6817055877, "La Pureza", "2026-09-30", "Music221/v4/42/2e/82/422e82aa-9a94-5e0a-e476-61468cbbc6bb/885288731552.jpg"),
  sg(6815655867, "La Gerencia (Remix)", "2026-09-24", "Music221/v4/9c/31/d8/9c31d8a2-bb4f-35a2-12b4-c51b4ac98594/1200220197552.jpg", "Arcángel, Wisin & Hanzel La H"),
  sg(6810761561, "Bloquéame", "2026-09-23", "Music221/v4/a4/f1/e8/a4f1e8a0-6a1c-f473-48e8-68ca08c4568c/728725080168_cover.jpg"),
  sg(6812649189, "No Son", "2026-09-18", "Music221/v4/43/56/d6/4356d678-932c-840c-0cb7-c0eda039d17d/859746324167_cover.jpg"),
  sg(6810360142, "MI VIDA", "2026-09-11", "Music221/v4/e1/2c/d0/e12cd091-b9de-9eb8-e414-4223dc76ca7b/885288563771.jpg"),
  sg(6805981134, "BBY GIRL", "2026-09-03", "Music221/v4/99/f0/e3/99f0e3d1-b9dc-7b02-fe78-7b4a7e32adb7/1200214967055.jpg"),
  sg(6793634651, "Griselda", "2026-08-20", "Music211/v4/ab/0b/07/ab0b0777-efd3-4fc5-e97e-f8f6597e1a0f/823375328797_Cover.jpg"),
  sg(6788798571, "Q.E.P.D.", "2026-07-21", "Music211/v4/97/fb/7c/97fb7c8c-886c-75c1-176a-d675b6c525dd/0.jpg"),
  sg(6783965750, "AMÉN (Remix)", "2026-06-09", "Music211/v4/f6/18/02/f61802ff-d0c6-8847-8d37-42a4f6c23762/3561674.jpg", "Juanka"),
  sg(6766367735, "Ándele", "2026-05-13", "Music221/v4/28/27/27/282727be-6020-6051-9b7a-5ca4a67c1329/820233291729.jpg"),
  sg(1862927957, "Un Kiss (Remix)", "2026-01-08", "Music211/v4/d2/a0/80/d2a0808c-17eb-22fa-efc7-2fab0e410459/199806832943.jpg", "Ozuna"),
  sg(1853711505, "GOGO", "2025-11-18", "Music211/v4/09/96/32/099632fe-5492-e8f5-7483-7f134e59e9c2/a79ddded-2c88-492f-b6aa-b5865593d0a8.jpg"),
];

export type GalleryItem = {
  id: number;
  type: "foto" | "video";
  title: string;
  src: string;
  /** destino del botón del visor */
  href: string;
  hrefLabel: string;
};

// Portadas reales (fotos) y videoclips (enlazan a YouTube; añade aquí el ID de YouTube cuando lo tengas).
const VIDEO_SINGLES = ["Un Kiss (Remix)", "La Gerencia (Remix)", "MÁKINA", "Gracias a Mí"];
const IG = "https://www.instagram.com/frontiofficial_/";
const photo = (id: number, file: string, title: string): GalleryItem => ({ id, type: "foto", title, src: file, href: IG, hrefLabel: "Ver en Instagram" });

// Fotos reales de FRONTI (miniaturas de Google Imágenes, ≤ 667 px): sustituir por originales en alta cuando los tengáis.
export const PHOTOS: GalleryItem[] = [
  photo(300, "/fronti-bio.png", "Lost Reality"),
  photo(301, "/fronti/foto-1.jpg", "Cadena de diamantes"),
  photo(302, "/fronti/foto-5.jpg", "Piezas"),
  photo(303, "/fronti/foto-2.jpg", "Backstage"),
  photo(304, "/fronti/foto-3.jpg", "En movimiento"),
  photo(305, "/fronti/foto-4.jpg", "Pista"),
];

export const GALLERY: GalleryItem[] = [
  ...PHOTOS,
  ...ALBUMS.map((a, i) => ({ id: i + 1, type: "foto" as const, title: a.title, src: art(a.cover), href: a.apple, hrefLabel: "Escuchar en Apple Music" })),
  ...VIDEO_SINGLES.map((t, i) => {
    const s = SINGLES.find((x) => x.title === t)!;
    return { id: 100 + i, type: "video" as const, title: `${s.title} · videoclip`, src: art(s.cover), href: youtubeSearch(s.title), hrefLabel: "Ver videoclip en YouTube" };
  }),
  ...SINGLES.filter((s) => !VIDEO_SINGLES.includes(s.title))
    .slice(0, 6)
    .map((s, i) => ({ id: 200 + i, type: "foto" as const, title: s.title, src: art(s.cover), href: s.apple, hrefLabel: "Escuchar en Apple Music" })),
];

export const fmtTime = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
export const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });

/* ---------- Top performance ---------- */
// Sin cifras oficiales de streams: selección por impacto (colaboraciones grandes, singles y temas
// que más han sonado según Apple Music). Para ordenar por reproducciones reales, edita este array.
const tp = (albumId: number, n: number) => ALBUMS.find((a) => a.id === albumId)!.tracks[n - 1];
const albumCover = (id: number) => ALBUMS.find((a) => a.id === id)!.cover;
const singleCover = (id: number) => SINGLES.find((s) => s.id === id)!.cover;

export type TopTrack = { rank: number; title: string; artist: string; cover: string; apple: string; preview?: string };

export const TOP: TopTrack[] = [
  { rank: 1, title: "Un Kiss (Remix)", artist: "Fronti & Ozuna", cover: singleCover(1862927957), apple: appleAlbum(1862927957) },
  { rank: 2, title: "Un Kiss", artist: "Fronti", cover: albumCover(1842485107), apple: appleAlbum(1842485107), preview: tp(1842485107, 6).preview },
  { rank: 3, title: "Winner", artist: "Fronti & Hanzel La H", cover: albumCover(1842485107), apple: appleAlbum(1842485107), preview: tp(1842485107, 2).preview },
  {
    rank: 4,
    title: "NERVIOS DE ACERO (Bandido)",
    artist: "Farruko, Louis BPM & Fronti",
    cover: "Music211/v4/75/74/2c/75742c23-eb51-5bea-7524-4aeb17431d14/5026854260389.jpg",
    apple: appleAlbum(1854161726),
    preview: preview("211", "66671730-5e32-02d7-0551-4050bdeed947", "3923388301651808258"),
  },
  { rank: 5, title: "Gracias a Mí", artist: "Ñejo & Fronti", cover: singleCover(6825359743), apple: appleAlbum(6825359743), preview: preview("221", "126394c5-dd87-0dca-5964-24a204b598dc", "8454835248030320466") },
  { rank: 6, title: "SPICY (feat. Myke Towers)", artist: "Fronti & Brytiago", cover: albumCover(6782994765), apple: appleAlbum(6782994765), preview: tp(6782994765, 10).preview },
  { rank: 7, title: "ÁNDELE", artist: "Fronti", cover: albumCover(6782994765), apple: appleAlbum(6782994765), preview: tp(6782994765, 1).preview },
  { rank: 8, title: "Coi Leray", artist: "Fronti, Midnvght & Slayter", cover: albumCover(1842485107), apple: appleAlbum(1842485107), preview: tp(1842485107, 4).preview },
  { rank: 9, title: "Bloquéame", artist: "wow popy, Fronti & DJ Cham", cover: singleCover(6810761561), apple: appleAlbum(6810761561), preview: preview("211", "c4c28bb2-3e48-81b0-6c91-790e44062ae4", "3516660299236470128") },
];

/** Tema que suena al activar el sonido: SPICY (feat. Myke Towers), preview de 30 s en bucle. */
export const SPICY_PREVIEW = tp(6782994765, 10).preview;
