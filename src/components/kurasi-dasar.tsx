import { createElement } from "react";
import Image from "next/image";
import { IKON_LUCIDE, type NamaIkon } from "@/content/ikon-lucide";
import { monogram } from "@/lib/kurasi-olah";

/**
 * Bagian kecil yang dipakai bersama halaman-halaman kurasi: ikon garis,
 * deret bintang, dan logo seri (dengan monogram bila dasbor belum punya logo).
 */

export function IkonGaris({ nama, className = "h-4 w-4", tebal = 2 }: { nama: NamaIkon; className?: string; tebal?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor"
      strokeWidth={tebal} strokeLinecap="round" strokeLinejoin="round">
      {IKON_LUCIDE[nama].map(([tag, attr], i) => createElement(tag, { key: i, ...attr }))}
    </svg>
  );
}

const BINTANG = "M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.44l-5.81 3.06 1.11-6.47-4.7-4.58 6.5-.95z";

/** Deret lima bintang Puspresnas; yang kosong digambar samar, bukan hilang. */
export function DeretBintang({ n, ukuran = "h-3.5 w-3.5", label }: { n: number; ukuran?: string; label: string }) {
  return (
    <span role="img" aria-label={label} className="deret-bintang inline-flex items-center gap-[2px]">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden className={`${ukuran} ${i <= n ? "bintang-penuh" : "bintang-kosong"}`}>
          <path d={BINTANG} />
        </svg>
      ))}
    </span>
  );
}

/** Logo seri di lingkaran putih; tanpa logo → monogram. */
export function LogoSeri({ logo, akronim, ukuran = 44, className = "" }: { logo: string | null; akronim: string; ukuran?: number; className?: string }) {
  return (
    <span aria-hidden className={`logo-seri-kurasi ${className}`} style={{ width: ukuran, height: ukuran }}>
      {logo ? (
        <Image src={logo} alt="" width={ukuran} height={ukuran} className="h-full w-full object-contain" />
      ) : (
        <span className="font-sans font-bold tracking-tight text-[#0b2948]" style={{ fontSize: Math.max(9, ukuran * 0.27) }}>
          {monogram(akronim)}
        </span>
      )}
    </span>
  );
}
