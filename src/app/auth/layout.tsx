import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeScript } from "@/components/theme-script";
import "../globals.css";

/**
 * Halaman teknis di luar prefiks bahasa (2026-12-02): `/auth/google/callback`
 * — alamat kembali login Google yang ditetapkan backend dasbor
 * (`<origin situs>/auth/google/callback?token=…`). Tanpa kepala & kaki situs;
 * halaman ini hanya menerima sesi lalu memulangkan pengunjung.
 */
export const metadata: Metadata = { title: "Masuk — IYSA", robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
