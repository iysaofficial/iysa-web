"use client";

import { useEffect, useState } from "react";
import type { FotoHero } from "@/content/hero-foto";

/**
 * Latar foto hero: beberapa momen event berganti pelan (silang-pudar 1,6 dtk
 * tiap 7 dtk) dengan zoom sangat lambat. Lapisan navy di atasnya menjaga
 * kontras judul di kiri dan membiarkan wajah terlihat di kanan.
 *
 * - Foto pertama dimuat segera (prioritas tinggi); sisanya baru diminta
 *   sesudah halaman tampil, jadi isi pertama tidak ikut melambat.
 * - `prefers-reduced-motion`: tidak berganti dan tidak zoom, foto pertama saja.
 * - Ukuran diperkecil lewat `?w=` dasbor (WebP).
 */
export function HeroFoto({ foto, locale }: { foto: FotoHero[]; locale: "id" | "en" }) {
  const [aktif, setAktif] = useState(0);
  const [muatSemua, setMuatSemua] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || foto.length < 2) return;
    const tunda = window.setTimeout(() => setMuatSemua(true), 1200);
    const putar = window.setInterval(() => setAktif((i) => (i + 1) % foto.length), 7000);
    return () => {
      window.clearTimeout(tunda);
      window.clearInterval(putar);
    };
  }, [foto.length]);

  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden bg-[#0b2948]">
      {foto.map((f, i) =>
        i === 0 || muatSemua ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={f.src}
            src={`${f.src}?w=1600`}
            srcSet={`${f.src}?w=960 960w, ${f.src}?w=1600 1600w`}
            sizes="100vw"
            alt=""
            fetchPriority={i === 0 ? "high" : "low"}
            decoding="async"
            className={`hero-foto absolute inset-0 h-full w-full object-cover ${i === aktif ? "hero-foto-aktif" : ""}`}
            style={{ objectPosition: f.posisi }}
          />
        ) : null,
      )}
      {/* Navy pekat di sisi teks, menipis ke kanan; bawah menyatu ke pita info. */}
      <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(9,32,60,0.96)_0%,rgba(11,41,72,0.88)_38%,rgba(11,41,72,0.55)_68%,rgba(18,61,111,0.35)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(to_top,rgba(11,41,72,0.9),transparent)]" />
      <p className="absolute right-4 bottom-3 font-sans text-[11.5px] tracking-[0.04em] text-white/70 md:right-8">
        {foto[aktif]?.ket[locale]}
      </p>
    </div>
  );
}
