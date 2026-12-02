"use client";

import { useRef, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import type { ProfilDasbor } from "@/lib/tim-dasbor";
import { judul } from "@/lib/judul";

/**
 * Kartu orang yang bisa diklik → modal profil (halaman Tim, 2026-12-01).
 * Isi modal: semua foto (pilih lewat jempol), jabatan, divisi, lembaga,
 * jabatan rangkap, pendidikan, tahun bergabung, deskripsi peran & divisi,
 * rekan satu divisi — dari database dasbor (kolom publik saja).
 */
export function ProfilOrang({
  children,
  nama,
  jabatan,
  divisi,
  foto,
  profil,
}: {
  children: ReactNode;
  nama: string;
  jabatan: string;
  divisi: string | null;
  foto: string[];
  profil: ProfilDasbor | null;
}) {
  const en = useLocale() === "en";
  const dialog = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const tahunIni = new Date().getFullYear();
  const lama = profil?.sejak ? tahunIni - profil.sejak : null;

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={`${nama} — ${en ? "view profile" : "lihat profil"}`}
        onClick={() => dialog.current?.showModal()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            dialog.current?.showModal();
          }
        }}
        className="profil-pemicu h-full cursor-pointer"
      >
        {children}
      </div>

      <dialog
        ref={dialog}
        aria-label={nama}
        className="modal-saring modal-profil"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="grid max-h-[inherit] overflow-y-auto md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Foto */}
          {/* Foto dikunci rasio potret 4:5 dan menempel saat isi digulir —
              dulu ikut memanjang setinggi modal sehingga ter-zoom. */}
          <div className="relative self-start bg-[radial-gradient(90%_70%_at_50%_28%,rgb(46_196_182/0.35),transparent_65%),linear-gradient(170deg,#17406f,#0b2948)] md:sticky md:top-0">
            <div className="relative aspect-[4/5]">
              {foto[i] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={foto[i]} src={foto[i]} alt={nama} loading="lazy" decoding="async" className="etalase-pudar absolute inset-0 h-full w-full object-cover object-top" />
              )}
            </div>
            {foto.length > 1 && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                {foto.map((u, k) => (
                  <button key={u} type="button" onClick={() => setI(k)} aria-label={`${en ? "Photo" : "Foto"} ${k + 1}`}
                    className={`h-12 w-10 overflow-hidden rounded-lg border-2 transition-[scale,border-color] duration-[var(--gerak-sedang)] ease-[var(--pegas)] ${k === i ? "scale-110 border-[#2ec4b6]" : "border-white/70 hover:scale-105"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Data */}
          <div className="flex flex-col gap-5 p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  {profil?.lembaga && (
                    <span title={profil.lembagaNama ?? undefined} className="kapsul inline-flex items-center gap-1.5 bg-[var(--navy)] py-0.5 pr-2.5 pl-0.5 text-[11px] font-bold text-[var(--on-navy)]">
                      {profil.lembagaLogo && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`${profil.lembagaLogo}?w=64`} alt="" className="h-5 w-5 rounded-full bg-white object-contain p-0.5" />
                      )}
                      {profil.lembaga}
                    </span>
                  )}
                  {divisi && <span className="kapsul border border-[var(--line)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-muted)]">{divisi}</span>}
                </div>
                <h2 className="mt-3 font-serif text-[clamp(1.5rem,1.2rem+1.2vw,2.1rem)] leading-tight text-[var(--ink)]">{judul(nama)}</h2>
                <p className="mt-1 text-[15px] text-[var(--teal)]">{jabatan}</p>
              </div>
              <button type="button" onClick={() => dialog.current?.close()} aria-label={en ? "Close" : "Tutup"}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--teal)] hover:text-[var(--teal)]">✕</button>
            </div>

            {(profil?.tentangJabatan || profil?.tentangDivisi) && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {profil?.tentangJabatan && (
                  <div className="kartu kartu-teduh p-4">
                    <p className="eyebrow">{en ? "The role" : "Peran"}</p>
                    <p className="mt-1.5 text-[14px] leading-snug text-[var(--ink)]">{profil.tentangJabatan}</p>
                  </div>
                )}
                {profil?.tentangDivisi && (
                  <div className="kartu kartu-teduh p-4">
                    <p className="eyebrow">{profil.divisi ?? (en ? "Division" : "Divisi")}</p>
                    <p className="mt-1.5 text-[14px] leading-snug text-[var(--ink)]">{profil.tentangDivisi}</p>
                  </div>
                )}
              </div>
            )}

            {(profil?.pendidikan || profil?.sejak) && (
              <dl className="grid grid-cols-2 gap-2.5">
                {profil?.sejak && (
                  <div className="rounded-[var(--r-3)] bg-[var(--navy)] p-4 text-[var(--on-navy)]">
                    <dd className="tnum font-serif text-[26px] leading-none font-bold">{profil.sejak}</dd>
                    <dt className="mt-1 text-[12px] opacity-80">
                      {en ? "joined" : "bergabung"}
                      {lama && lama > 0 ? (en ? ` · ${lama} yr${lama > 1 ? "s" : ""} with us` : ` · ${lama} tahun bersama`) : ""}
                    </dt>
                  </div>
                )}
                {profil?.pendidikan && (
                  <div className="rounded-[var(--r-3)] border border-[var(--line)] p-4">
                    <dd className="text-[15px] leading-snug font-bold text-[var(--navy)]">{profil.pendidikan}</dd>
                    <dt className="mt-1 text-[12px] text-[var(--ink-faint)]">{en ? "latest education" : "pendidikan terakhir"}</dt>
                  </div>
                )}
              </dl>
            )}

            {profil && profil.rangkap.length > 0 && (
              <div>
                <p className="eyebrow">{en ? "Also serves as" : "Jabatan lain"}</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {profil.rangkap.map((r) => (
                    <li key={`${r.jabatan}-${r.lembaga}`} className="kapsul inline-flex items-center gap-2 border border-[var(--line)] py-1 pr-3 pl-1 text-[12.5px] text-[var(--ink)]">
                      {r.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`${r.logo}?w=64`} alt="" className="h-6 w-6 rounded-full bg-white object-contain p-0.5" />
                      ) : (
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--bg-sunk)] text-[9px] font-bold">{r.lembaga.slice(0, 3)}</span>
                      )}
                      {r.jabatan} <span className="text-[var(--ink-faint)]">· {r.lembaga}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {profil?.rekan && profil.rekan.length > 0 && (
              <div>
                <p className="eyebrow">{en ? "Teammates" : "Rekan satu divisi"}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {profil.rekan.map((r) => (
                    <li key={r} className="kapsul inline-flex items-center gap-1.5 bg-[var(--bg-sunk)] py-1 pr-3 pl-1 text-[12.5px] text-[var(--ink-muted)]">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--teal)] text-[9px] font-bold text-[var(--on-teal)]">
                        {r.split(" ").slice(0, 2).map((w) => w[0]).join("")}
                      </span>
                      {r.split(",")[0]}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!profil && (
              <p className="text-[13.5px] text-[var(--ink-faint)]">{en ? "More details will be published soon." : "Detail lainnya segera dilengkapi."}</p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
