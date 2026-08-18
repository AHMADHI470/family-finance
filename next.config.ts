import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/family-finance",
  assetPrefix: "/family-finance/",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;