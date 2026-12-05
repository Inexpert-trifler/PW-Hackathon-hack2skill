import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Learning Companion — Binary Search",
  description:
    "An AI-powered tutor that guides you to understand Binary Search through Socratic questioning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="light" />
      </head>
      <body className="antialiased bg-[#ffffff] text-[#1d1d1f] h-screen overflow-hidden">
        {children}
      </body>
    </html>
  );
}
