"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { TombolSamping } from "./penggeser-mendatar";

/**
 * Tombol ‹ › untuk rel perjalanan edisi bila edisinya tidak muat selebar
 * layar (ISIF: delapan edisi). Rel itu `row-reverse`, jadi `scrollLeft`
 * bernilai 0 di ujung KANAN (edisi terbaru) dan negatif ke kiri.
 *
 * Tanpa JavaScript rel tetap bisa digeser (sapuan, shift+roda); tombol ini
 * hanya tambahan untuk tetikus.
 */
export function SeriRelGeser({ children, label }: { children: ReactNode; label: { sebelum: string; sesudah: string } }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [tepi, setTepi] = useState({ awal: true, akhir: true });

  useEffect(() => {
    const el = wadah.current?.querySelector<HTMLElement>(".seri-rel");
    if (!el) return;
    const cek = () => {
      const jauh = el.scrollWidth - el.clientWidth;
      const kiri = Math.abs(el.scrollLeft);
      setTepi({ awal: jauh <= 8 || kiri >= jauh - 8, akhir: kiri < 8 });
    };
    cek();
    el.addEventListener("scroll", cek, { passive: true });
    window.addEventListener("resize", cek);
    return () => {
      el.removeEventListener("scroll", cek);
      window.removeEventListener("resize", cek);
    };
  }, []);

  const geser = (arah: 1 | -1) => {
    const el = wadah.current?.querySelector<HTMLElement>(".seri-rel");
    const lebar = (el?.querySelector("li") as HTMLElement | null)?.offsetWidth ?? 240;
    el?.scrollBy({ left: arah * lebar * 2, behavior: "smooth" });
  };

  return (
    <div ref={wadah} className="relative">
      {children}
      <TombolSamping awal={tepi.awal} akhir={tepi.akhir} onSebelum={() => geser(-1)} onSesudah={() => geser(1)} label={label} />
    </div>
  );
}
