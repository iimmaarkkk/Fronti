import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  // metadatos siempre en el <head> (sin streaming): evita el aviso de hidratación "__next_metadata_boundary__" y los metadatos son estáticos
  htmlLimitedBots: /.*/,
  // importa solo lo que se usa de estas librerías (menos JS en el primer arranque)
  experimental: { optimizePackageImports: ["framer-motion", "@react-three/drei"] },
  // una sola dirección: www -> frontiofficial.com (evita contenido duplicado)
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "www.frontiofficial.com" }], destination: "https://frontiofficial.com/:path*", permanent: true }];
  },
  async headers() {
    return [
      // la dirección *.vercel.app no debe competir en Google con el dominio oficial
      { source: "/:path*", has: [{ type: "host", value: "fronti-wheat.vercel.app" }], headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
      { source: "/fronti/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default nextConfig;
