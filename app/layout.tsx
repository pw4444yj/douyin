import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "도우인 자막 다운로더",
  description: "도우인(抖音) 영상을 원하는 언어 자막과 함께 다운로드",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="bg-gray-950 text-white min-h-screen">{children}</body>
    </html>
  );
}
