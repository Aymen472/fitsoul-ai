import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin the workspace root to this folder so a stray lockfile higher up the disk
  // (e.g. in the home directory) is not picked as the root for build tracing.
  outputFileTracingRoot: path.resolve(__dirname),
};

export default nextConfig;
