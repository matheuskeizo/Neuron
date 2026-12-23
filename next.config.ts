import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Endereços curtos para divulgação. A origem fica gravada na candidatura.
  redirects: async () =>
    ["instagram", "whatsapp", "qr"].map((origem) => ({
      source: `/${origem}`,
      destination: `/piloto?origem=${origem}`,
      permanent: false,
    })),
  partialPrefetching: true,
  // connect-src: a página só fala com este site. A biblioteca de visão tenta
  // enviar estatísticas ao Google, e aqui prometemos que nada sai do aparelho.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        {
          key: "Content-Security-Policy",
          value:
            "connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
        },
      ],
    },
    {
      source: "/visao/:arquivo*",
      headers: [{ key: "Cache-Control", value: "public, max-age=604800" }],
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
