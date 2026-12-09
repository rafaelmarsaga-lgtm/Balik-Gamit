import type { NextConfig } from "next";

// cacheComponents is off: nearly every page reads the signed-in user's
// cookies, so pages render per request (the classic dynamic model).
const nextConfig: NextConfig = {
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
