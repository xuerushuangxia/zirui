import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

const title = "黎安校际｜黎安多校学生社区";
const description = "连接海南陵水黎安国际教育创新试验区的学生：园区动态、互助、地图、美食、交友、社团与周边旅行，都在真实可信的多校社区里。";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  const image = `${origin}/og-lian-xiaoji.png`;

  return {
    metadataBase: new URL(origin),
    title,
    description,
    manifest: "/manifest.webmanifest",
    themeColor: "#087b72",
    appleWebApp: { capable: true, title: "黎安校际", statusBarStyle: "default" },
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/favicon.svg" },
    openGraph: { title, description, type: "website", locale: "zh_CN", siteName: "黎安校际", url: origin, images: [{ url: image, width: 1732, height: 908, alt: "黎安校际——在黎安，连接每一种校园生活" }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
