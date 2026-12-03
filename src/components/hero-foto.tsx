"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { FotoHero } from "@/content/hero-foto";

/**
 * Latar foto hero: beberapa momen event berganti pelan (silang-pudar 2,4 dtk
 * tiap 8 dtk). Gerak zoom-nya terus berjalan bolak-balik (40 dtk, tidak
 * pernah diulang dari awal), jadi pergantian foto hanya soal kepudaran —
 * tidak ada lompatan skala. Lapisan navy di atasnya menjaga
 * kontras judul di kiri dan membiarkan wajah terlihat di kanan.
 *
 * - Foto pertama dimuat segera (prioritas tinggi); foto berikutnya baru
 *   diminta menjelang gilirannya.
 * - `prefers-reduced-motion`: tidak berganti dan tidak zoom, foto pertama saja.
 * - Ukuran diperkecil lewat `?w=` dasbor (WebP).
 */
export function HeroFoto({ foto }: { foto: FotoHero[] }) {
  const [aktif, setAktif] = useState(0);
  /* Indeks foto terjauh yang sudah boleh diunduh: foto berikutnya baru
     diminta tepat sebelum gilirannya, bukan semuanya sekaligus. */
  const [dimuat, setDimuat] = useState(0);
  /* Hero di luar layar: zoom dijeda dan foto tidak berganti — tidak ada
     kerja GPU untuk sesuatu yang tidak terlihat selama halaman digulir. */
  const wadah = useRef<HTMLDivElement>(null);
  const [diam, setDiam] = useState(false);
  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setDiam(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (diam || window.matchMedia("(prefers-reduced-motion: reduce)").matches || foto.length < 2) return;
    const tunda = window.setTimeout(() => setDimuat((d) => Math.max(d, 1)), 2500);
    const putar = window.setInterval(() => {
      setAktif((i) => {
        const baru = (i + 1) % foto.length;
        setDimuat((d) => Math.max(d, Math.min(foto.length - 1, baru + 1)));
        return baru;
      });
    }, 8000);
    return () => {
      window.clearTimeout(tunda);
      window.clearInterval(putar);
    };
  }, [foto.length, diam]);

  return (
    <div ref={wadah} data-hero-diam={diam ? "" : undefined} aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[78vw] overflow-hidden bg-[#0b2948] md:inset-0 md:h-auto">
      {foto.map((f, i) =>
        i <= dimuat ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={f.src}
            /* Lebar harus salah satu MEDIA_WIDTHS backend (maks 1280) — lebar
               lain (mis. 1600) membuat proxy mengirim PNG asli 1,4 MB. */
            src={`${f.src}?w=1280`}
            srcSet={`${f.src}?w=640 640w, ${f.src}?w=960 960w, ${f.src}?w=1280 1280w`}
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
      <div className="absolute inset-0 hidden md:block bg-[linear-gradient(100deg,rgba(9,32,60,0.94)_0%,rgba(11,41,72,0.8)_34%,rgba(11,41,72,0.3)_58%,rgba(11,41,72,0.08)_80%,rgba(11,41,72,0)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 hidden h-32 md:block bg-[linear-gradient(to_top,rgba(11,41,72,0.85),transparent)]" />
    </div>
  );
}
