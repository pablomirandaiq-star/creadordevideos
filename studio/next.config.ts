import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Long Remotion renders need Node route handlers without cacheComponents limits.
  cacheComponents: false,
  serverExternalPackages: [
    "@remotion/bundler",
    "@remotion/renderer",
    "@remotion/compositor",
    "@remotion/cli",
    "@electric-sql/pglite",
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
