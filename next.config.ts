import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Plain files in ./out, which Convex serves. All server code lives in ./convex.
  output: "export",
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
