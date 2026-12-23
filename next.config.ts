import type { NextConfig } from "next";

const isPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  ...(isPages ? { output: "export" as const, basePath: "/reboot-grief" } : {}),
  pageExtensions: isPages ? ["tsx", "ts"] : ["server.tsx", "server.ts", "tsx", "ts"],
  env: { NEXT_PUBLIC_ACCOUNTS_ORIGIN: isPages ? "https://rebootgrief.vercel.app" : "" },
  /* config options here */
  cacheComponents: true,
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
