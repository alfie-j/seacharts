import type { NextConfig } from "next";

// NEXT_PUBLIC_STATIC=1 builds the public demo as plain files for GitHub Pages: no server,
// no keys, no live model or Zhihu calls (see src/lib/client/api.ts). NEXT_PUBLIC_BASE_PATH
// is the sub-path the site is served under, e.g. "/sea-chart" for <user>.github.io/sea-chart.
const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";

const config: NextConfig = {
  ...(isStatic && {
    output: "export",
    basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
    trailingSlash: true,
    images: { unoptimized: true },
  }),
};

export default config;
