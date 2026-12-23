import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MineBook",
  description: "古本との出会いを、持ち帰れる本棚へ。",
  // iPhone でホーム画面に追加したときの名前と、上のバー（時刻など）の見た目
  appleWebApp: {
    title: "MineBook",
    statusBarStyle: "default",
  },
};

// ブラウザの上のバーの色。画面のヘッダーに合わせて白にする
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
