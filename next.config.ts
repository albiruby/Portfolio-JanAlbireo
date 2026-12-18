import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image runs the traced server on its own. Only the Dockerfile asks for it, because
  // copying pnpm's links needs extra rights on Windows.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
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
