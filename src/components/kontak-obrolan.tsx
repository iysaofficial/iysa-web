"use client";

import type { ReactNode } from "react";
import { useLocale } from "next-intl";
import { bukaObrolan } from "@/lib/obrolan";

/**
 * Tombol pembuka live chat untuk halaman Kontak & FAQ (2026-12-02).
 * Live chat sendiri (obrolan-dok.tsx) dipasang global di layout; di sini
 * hanya memanggil `bukaObrolan` — tidak ada keadaan obrolan kedua.
 */
export function TombolObrolan({ className, children }: { className?: string; children: ReactNode }) {
  const lokal = useLocale() === "en" ? "en" : "id";
  return (
    <button type="button" className={className} onClick={() => void bukaObrolan(lokal)}>
      {children}
    </button>
  );
}
