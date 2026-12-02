"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Jalur kartu mendatar dengan tombol ‹ › di TENGAH VERTIKAL baris kartu,
 * mengapit tepi kiri & kanan (2026-12-01). Ponsel: sapuan jari (snap);
 * tombol disembunyikan di layar sempit. Tepi kanan memudar selama masih ada
 * kartu di kanan.
 */
export function TombolSamping({
  awal,
  akhir,
  onSebelum,
  onSesudah,
  label = { sebelum: "Sebelumnya", sesudah: "Berikutnya" },
}: {
  awal: boolean;
  akhir: boolean;
  onSebelum: () => void;
  onSesudah: () => void;
  label?: { sebelum: string; sesudah: string };
}) {
  const kelas =
    "tombol-samping absolute top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-[var(--line)] bg-[var(--bg)] text-[18px] text-[var(--ink)] shadow-[var(--bayang-3)] transition-[scale,opacity,color,border-color] duration-[var(--gerak-sedang)] ease-[var(--pegas)] hover:border-[var(--teal)] hover:text-[var(--teal)] active:scale-90 disabled:pointer-events-none disabled:opacity-0 md:grid";
  return (
    <>
      <button type="button" onClick={onSebelum} disabled={awal} aria-label={label.sebelum} className={`${kelas} -left-5`}>←</button>
      <button type="button" onClick={onSesudah} disabled={akhir} aria-label={label.sesudah} className={`${kelas} -right-5`}>→</button>
    </>
  );
}

export function PenggeserMendatar({ children, className = "", label }: { children: ReactNode; className?: string; label?: { sebelum: string; sesudah: string } }) {
  const jalur = useRef<HTMLUListElement>(null);
  const [tepi, setTepi] = useState({ awal: true, akhir: false });
  useEffect(() => {
    const el = jalur.current;
    if (!el) return;
    const cek = () => setTepi({ awal: el.scrollLeft < 8, akhir: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    cek();
    el.addEventListener("scroll", cek, { passive: true });
    window.addEventListener("resize", cek);
    return () => {
      el.removeEventListener("scroll", cek);
      window.removeEventListener("resize", cek);
    };
  }, []);
  const geser = (arah: 1 | -1) => {
    const el = jalur.current;
    if (!el) return;
    const lebar = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? el.clientWidth * 0.8;
    el.scrollBy({ left: arah * (lebar + 12), behavior: "smooth" });
  };
  return (
    <div className="relative">
      <ul ref={jalur} data-akhir={tepi.akhir ? "1" : undefined} className={`jalur-geser tanpa-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth ${className}`}>
        {children}
      </ul>
      <TombolSamping awal={tepi.awal} akhir={tepi.akhir} onSebelum={() => geser(-1)} onSesudah={() => geser(1)} label={label} />
    </div>
  );
}
