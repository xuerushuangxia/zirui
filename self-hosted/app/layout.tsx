import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "黎安校际｜黎安多校学生社区",
  description: "海南陵水黎安国际教育创新试验区学生社区。",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
