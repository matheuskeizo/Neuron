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
