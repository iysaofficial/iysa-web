"use client";

import { useState } from "react";

/**
 * Paket & biaya edisi (2026-12-01): tab asal peserta (Indonesia /
 * Internasional), kartu harga dengan sorotan "paling lengkap" (manfaat
 * terbanyak), daftar manfaat bercentang, dan rentang anggota tim.
 */
export type PaketTampil = {
  nama: string;
  harga: string;
  satuan: string;
  asal: "indonesia" | "international";
  moda: string | null;
  manfaat: string[];
  anggota: string | null;
};

export function PaketTab({ paket, label }: { paket: PaketTampil[]; label: { indonesia: string; internasional: string; terlengkap: string } }) {
  const ada = (["indonesia", "international"] as const).filter((a) => paket.some((p) => p.asal === a));
  const [asal, setAsal] = useState(ada[0] ?? "indonesia");
  const daftar = paket.filter((p) => p.asal === asal);
  const maks = Math.max(...daftar.map((p) => p.manfaat.length));

  return (
    <div>
      {ada.length > 1 && (
        <div role="tablist" className="kal-tab mb-6">
          {ada.map((a) => (
            <button key={a} role="tab" type="button" aria-selected={asal === a} onClick={() => setAsal(a)} className={asal === a ? "is-aktif" : ""}>
              {a === "indonesia" ? `🇮🇩 ${label.indonesia}` : `🌐 ${label.internasional}`}
            </button>
          ))}
        </div>
      )}
      <ul key={asal} className="paket-kisi">
        {daftar.map((p) => {
          const unggul = daftar.length > 1 && p.manfaat.length === maks;
          return (
            <li key={p.nama} className={`paket-kartu ${unggul ? "is-unggul" : ""}`}>
              {unggul && <span className="paket-pita">★ {label.terlengkap}</span>}
              {p.moda && <span className="paket-moda">{p.moda}</span>}
              <p className="mt-3 font-serif text-[18px] leading-snug text-[var(--ink)]">{p.nama}</p>
              <p className="tnum mt-4 font-serif text-[34px] leading-none font-bold text-[var(--navy)]">
                {p.harga}
                <span className="ml-1.5 font-sans text-[12.5px] font-normal text-[var(--ink-faint)]">/{p.satuan}</span>
              </p>
              {p.manfaat.length > 0 && (
                <ul className="mt-5 flex flex-col gap-2 border-t border-[var(--line)] pt-4">
                  {p.manfaat.map((m) => (
                    <li key={m} className="flex gap-2.5 text-[13.5px] leading-snug text-[var(--ink-muted)]">
                      <span aria-hidden className="paket-centang">✓</span>
                      {m}
                    </li>
                  ))}
                </ul>
              )}
              {p.anggota && <p className="mt-auto pt-5 text-[12px] font-semibold text-[var(--ink-faint)]">👥 {p.anggota}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
