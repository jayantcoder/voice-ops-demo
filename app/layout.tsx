import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voice agent call log (demo)",
  description: "Call-log dashboard for an AI voice agent, built with Next.js and TypeScript. Mock data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
