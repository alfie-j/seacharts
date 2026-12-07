import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/400-italic.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans-condensed/400.css";
import "@fontsource/ibm-plex-sans-condensed/500.css";
import "./globals.css";
import { LangProvider, TopBar } from "@/components/Lang";

const DESCRIPTION = "Paste an export deal: Sea Chart marks each hazard on the route from inquiry to payment, backed by Zhihu posts from exporters it happened to. 粘贴外贸往来文件，标出从询盘到收款的暗礁，每一处都有知乎真实案例作证。";

export const metadata: Metadata = {
  metadataBase: new URL("https://seacharts.netlify.app"),
  title: "海图 Sea Chart",
  description: DESCRIPTION,
  openGraph: { title: "海图 Sea Chart: see where other exporters ran aground", description: DESCRIPTION, type: "website", url: "/" },
  twitter: { card: "summary_large_image", title: "海图 Sea Chart", description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LangProvider>
          <TopBar />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
