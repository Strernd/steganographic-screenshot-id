import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Steganographic Chart Demo",
  description:
    "An open source Next.js demo for encoding chart snapshot IDs into a 1px border watermark and restoring metadata from screenshots.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
