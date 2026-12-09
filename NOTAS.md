# FRONTI · Museu del Llapis Endiamantau

Web oficial de FRONTI (Next.js 16 + React Three Fiber). Museu 3D amb 5 sales: Discografia, Tour, Galeria, Biografia, Contacte.

## Executar en local
```bash
npm install
npm run dev      # http://localhost:3000
```

## Publicar a Vercel
```bash
npx vercel deploy --prod
```
Producció: https://fronti-wheat.vercel.app (projecte `fronti`, ja enllaçat a la carpeta `.vercel`).

## On canviar el contingut
- `lib/data.ts`: àlbums, tracklists, singles, Top performance, contactes, xarxes, galeria.
- `components/museum/`: món 3D, intro, guia, panells de sala.
- `public/fronti/`: fotos reals; `public/fronti-bio.png`: retrat de Biografia.

## Pendents
- Vídeos de YouTube (calen els IDs o el canal).
- Fotos originals en alta qualitat (les actuals són miniatures de Google Imatges).
- Confirmar nom real, TikTok i xifres reals d'streams per al Top performance.
