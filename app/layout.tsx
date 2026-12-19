import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voice agent call log (demo)",
  description: "Call-log dashboard for an AI voice agent, built with Next.js and TypeScript. Mock data.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers renders every page per request, which the CSP nonce in middleware.ts needs.
  await headers();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
