"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { FotoHero } from "@/content/hero-foto";

/**
 * Latar foto hero: beberapa momen event berganti pelan (silang-pudar 2,4 dtk
 * tiap 8 dtk). Gerak zoom-nya terus berjalan bolak-balik (40 dtk, tidak
 * pernah diulang dari awal), jadi pergantian foto hanya soal kepudaran —
 * tidak ada lompatan skala. Lapisan navy di atasnya menjaga
 * kontras judul di kiri dan membiarkan wajah terlihat di kanan.
 *
 * - Foto pertama dimuat segera (prioritas tinggi); sisanya baru diminta
 *   sesudah halaman tampil, jadi isi pertama tidak ikut melambat.
 * - `prefers-reduced-motion`: tidak berganti dan tidak zoom, foto pertama saja.
 * - Ukuran diperkecil lewat `?w=` dasbor (WebP).
 */
export function HeroFoto({ foto }: { foto: FotoHero[] }) {
  const [aktif, setAktif] = useState(0);
  const [muatSemua, setMuatSemua] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || foto.length < 2) return;
    const tunda = window.setTimeout(() => setMuatSemua(true), 1200);
    const putar = window.setInterval(() => setAktif((i) => (i + 1) % foto.length), 8000);
    return () => {
      window.clearTimeout(tunda);
      window.clearInterval(putar);
    };
  }, [foto.length]);

  return (
    <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[78vw] overflow-hidden bg-[#0b2948] md:inset-0 md:h-auto">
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
            className={`hero-foto absolute inset-0 h-full w-full object-cover [object-position:var(--pos-hp)] md:[object-position:var(--pos)] ${i === aktif ? "hero-foto-aktif" : ""}`}
            style={{ "--pos": f.posisi, "--pos-hp": f.posisiHp, animationDelay: `${-i * 9}s` } as CSSProperties}
          />
        ) : null,
      )}
      {/* Ponsel: foto = pita di atas judul, memudar ke navy di bawahnya. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(11,41,72,0.1)_0%,rgba(11,41,72,0.3)_45%,#0b2948_90%,#0b2948_100%)] -bottom-px md:hidden" />
      {/* Layar lebar: navy pekat di sisi teks, menipis ke kanan; bawah menyatu ke pita info. */}
      <div className="absolute inset-0 hidden md:block bg-[linear-gradient(100deg,rgba(9,32,60,0.96)_0%,rgba(11,41,72,0.88)_38%,rgba(11,41,72,0.55)_68%,rgba(18,61,111,0.35)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 hidden h-40 md:block bg-[linear-gradient(to_top,rgba(11,41,72,0.9),transparent)]" />
    </div>
  );
}
