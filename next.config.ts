import type { NextConfig } from "next";

// Fully static export: the Android app ships these files inside the APK (no server).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
