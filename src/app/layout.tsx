import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "静岡県の天気予報",
  description: "静岡県の35市町の天気と、5日先までの予報をカレンダーで見られるアプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
