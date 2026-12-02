"use client";

import { useEffect, useState } from "react";

/** Hitung mundur hari:jam:menit:detik ke awal hari `tanggal` (WIB). */
export function HitungMundur({ tanggal, label }: { tanggal: string; label: { hari: string; jam: string; menit: string; detik: string } }) {
  const target = Date.parse(`${tanggal}T00:00:00+07:00`);
  const [kini, setKini] = useState<number | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => setKini(Date.now()), 1000);
    const awal = window.setTimeout(() => setKini(Date.now()), 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(awal);
    };
  }, []);
  const sisa = kini === null ? null : Math.max(0, target - kini);
  const bagian = sisa === null
    ? ["--", "--", "--", "--"]
    : [Math.floor(sisa / 86_400_000), Math.floor(sisa / 3_600_000) % 24, Math.floor(sisa / 60_000) % 60, Math.floor(sisa / 1000) % 60].map((n) => String(n).padStart(2, "0"));
  const nama = [label.hari, label.jam, label.menit, label.detik];
  return (
    <span className="flex gap-1.5" aria-live="off">
      {bagian.map((v, i) => (
        <span key={nama[i]} className="hitung-sel">
          <span key={v} className="hitung-angka tnum">{v}</span>
          <span className="text-[9.5px] font-bold tracking-[0.12em] uppercase opacity-70">{nama[i]}</span>
        </span>
      ))}
    </span>
  );
}
