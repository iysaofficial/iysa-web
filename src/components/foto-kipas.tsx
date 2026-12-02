"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * Kipas foto orang (halaman Tim, 2026-12-01) — memanfaatkan SEMUA foto tiap
 * orang (sampai empat):
 *  - foto utama memenuhi bingkai; selama kartu disentuh, foto berganti
 *    otomatis tiap 1,1 dtk dengan pudar + zoom pelan;
 *  - foto lain menumpuk sebagai polaroid kecil di pojok kanan bawah dan
 *    MENGIPAS terbuka saat disentuh; mengklik polaroid langsung memilihnya.
 * Satu foto saja → tampil diam tanpa kipas. Gerak dikurangi → tidak berputar.
 */
export function FotoKipas({ nama, urls, sizes, kecil = false }: { nama: string; urls: string[]; sizes: string; kecil?: boolean }) {
  const foto = urls.slice(0, 4);
  const [aktif, setAktif] = useState(0);
  const [sorot, setSorot] = useState(false);
  /* Foto ke-2 dst. baru diunduh setelah kartu pertama kali disentuh. */
  const [pernah, setPernah] = useState(false);

  useEffect(() => {
    if (!sorot || foto.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setAktif((i) => (i + 1) % foto.length), 1100);
    return () => window.clearInterval(id);
  }, [sorot, foto.length]);

  if (foto.length === 0) return null;
  return (
    <div
      className="foto-kipas absolute inset-0"
      data-sorot={sorot ? "1" : undefined}
      onPointerEnter={() => {
        setSorot(true);
        setPernah(true);
      }}
      onPointerLeave={() => {
        setSorot(false);
        setAktif(0);
      }}
    >
      {foto.slice(0, pernah ? foto.length : 1).map((u, i) => (
        <div key={u} className={`foto-kipas-lapis ${i === aktif ? "is-aktif" : ""}`}>
          <Image src={u} alt={i === 0 ? nama : ""} fill sizes={sizes} unoptimized className="object-cover object-top" />
        </div>
      ))}
      {!kecil && foto.length > 1 && !pernah && (
        <span aria-hidden className="foto-kipas-jumlah !top-3 !right-3 !bottom-auto">{foto.length}</span>
      )}
      {!kecil && foto.length > 1 && pernah && (
        <div className="foto-kipas-tumpuk" aria-hidden>
          {foto.map((u, i) => (
            <button
              key={`t-${u}`}
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setAktif(i);
              }}
              className={`foto-kipas-polaroid ${i === aktif ? "is-aktif" : ""}`}
              style={{ ["--i" as string]: i, ["--n" as string]: foto.length }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
            </button>
          ))}
        </div>
      )}
      {kecil && foto.length > 1 && (
        <span aria-hidden className="foto-kipas-jumlah">{foto.length}</span>
      )}
    </div>
  );
}
