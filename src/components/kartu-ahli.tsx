"use client";

import { useRef } from "react";
import type { Ahli, Gelar, Rumpun } from "@/lib/tim-ahli";
import { judul } from "@/lib/judul";

/**
 * Kartu tim ahli + modal detail (team/experts, 2026-12-01). Kartu seragam
 * tingginya; detail lengkap (semua bidang per rumpun, riwayat menjuri per
 * tahun) ada di modal. Gerak: angkat halus + cincin avatar berputar.
 */
export type DataKartuAhli = {
  a: Ahli;
  polos: string;
  gelarTeks: string[];
  gelar: Gelar;
  labelGelar: string;
  warnaGelar: string;
  rumpun: { rumpun: Rumpun; label: string; ikon: string; warna: string; isi: string[] }[];
};

function Avatar({ d, besar = false }: { d: DataKartuAhli; besar?: boolean }) {
  const inisial = d.polos.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <div className={`ahli-avatar ${besar ? "ahli-avatar-besar" : ""}`} style={{ ["--warna" as string]: d.warnaGelar }}>
      <span aria-hidden className="ahli-avatar-cincin" />
      {d.a.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${d.a.foto}?w=${besar ? 256 : 128}`} alt="" loading="lazy" className="relative h-full w-full rounded-[50%_50%_50%_18%] object-cover object-top" />
      ) : (
        <span className="relative grid h-full w-full place-items-center rounded-[50%_50%_50%_18%] font-serif font-bold text-white">{inisial}</span>
      )}
    </div>
  );
}

function Ikon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function KartuAhli({ d, en }: { d: DataKartuAhli; en: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { a } = d;
  const institusi = a.institusi && a.institusi !== "IYSA" ? a.institusi : null;
  const perTahun = new Map<string, string[]>();
  for (const m of a.menjuri) perTahun.set(m.tahun, [...(perTahun.get(m.tahun) ?? []), m.akronim]);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="ahli-kartu group text-left">
        <span aria-hidden className="ahli-kartu-pita" style={{ background: d.warnaGelar }} />
        <span className="flex items-center gap-4">
          <Avatar d={d} />
          <span className="min-w-0">
            <span className="inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-[0.08em] text-white uppercase" style={{ background: d.warnaGelar }}>{d.labelGelar}</span>
            <span className="mt-1.5 block font-serif text-[18px] leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--teal)]">{d.polos}</span>
            {d.gelarTeks.length > 0 && <span className="mt-0.5 block truncate text-[11.5px] text-[var(--ink-faint)]">{d.gelarTeks.join(" · ")}</span>}
          </span>
        </span>

        <span className="mt-4 line-clamp-2 min-h-[2.6em] text-[13.5px] leading-snug text-[var(--ink-muted)]">
          {institusi ?? (en ? "IYSA expert partner" : "Mitra ahli IYSA")}
          {a.provinsi ? ` — ${a.provinsi}` : ""}
        </span>

        <span className="mt-4 flex min-h-8 flex-wrap items-center gap-1.5">
          {d.rumpun.slice(0, 4).map((r) => (
            <span key={r.rumpun} title={r.label} className="ahli-rumpun" style={{ ["--warna" as string]: r.warna }}>
              <Ikon d={r.ikon} />
              <span className="ahli-rumpun-label">{r.label}</span>
            </span>
          ))}
          {d.rumpun.length === 0 && <span className="text-[12px] text-[var(--ink-faint)]">{en ? "Field not listed yet" : "Bidang belum dicatat"}</span>}
        </span>

        <span className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--line)] pt-3 text-[12px]">
          <span className="text-[var(--ink-faint)]">
            {a.menjuri.length > 0 ? (en ? `Judged ${a.menjuri.length} edition${a.menjuri.length > 1 ? "s" : ""}` : `Menjuri ${a.menjuri.length} edisi`) : en ? "Expert council" : "Dewan ahli"}
          </span>
          <span className="font-semibold text-[var(--teal)]">{en ? "Profile" : "Profil"} →</span>
        </span>
      </button>

      <dialog ref={dialog} aria-label={d.polos} className="modal-saring modal-profil" onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
        <div className="max-h-[inherit] overflow-y-auto p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-5">
              <Avatar d={d} besar />
              <div>
                <span className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-[0.08em] text-white uppercase" style={{ background: d.warnaGelar }}>{d.labelGelar}</span>
                <h2 className="mt-2 font-serif text-[clamp(1.4rem,1.1rem+1.2vw,2rem)] leading-tight text-[var(--ink)]">{judul(d.polos)}</h2>
                {d.gelarTeks.length > 0 && <p className="mt-1 text-[13px] text-[var(--ink-muted)]">{d.gelarTeks.join(" · ")}</p>}
              </div>
            </div>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={en ? "Close" : "Tutup"} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--teal)] hover:text-[var(--teal)]">✕</button>
          </div>

          <dl className="mt-6 grid gap-2.5 sm:grid-cols-3">
            {[
              [en ? "Institution" : "Institusi", institusi ?? (en ? "IYSA expert partner" : "Mitra ahli IYSA")],
              [en ? "Region" : "Wilayah", [a.provinsi, a.negara].filter(Boolean).join(", ") || "—"],
              [en ? "Latest education" : "Pendidikan terakhir", a.pendidikan ?? "—"],
            ].map(([l, v]) => (
              <div key={l} className="kartu kartu-teduh p-4">
                <dt className="eyebrow">{l}</dt>
                <dd className="mt-1 text-[14px] leading-snug text-[var(--ink)]">{v}</dd>
              </div>
            ))}
          </dl>

          {d.rumpun.length > 0 && (
            <div className="mt-6">
              <p className="eyebrow">{en ? "Fields of expertise" : "Bidang keahlian"}</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {d.rumpun.map((r) => (
                  <div key={r.rumpun} className="rounded-[var(--r-3)] border border-[var(--line)] p-3.5">
                    <p className="flex items-center gap-2 text-[13px] font-bold" style={{ color: r.warna }}><Ikon d={r.ikon} />{r.label}</p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-muted)]">{r.isi.join(" · ")}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {perTahun.size > 0 && (
            <div className="mt-6">
              <p className="eyebrow">{en ? "Judging" : "Menjuri di ajang IYSA"}</p>
              <ul className="mt-3 flex flex-col gap-2">
                {[...perTahun.entries()].map(([th, ak]) => (
                  <li key={th} className="flex flex-wrap items-center gap-1.5">
                    <span className="tnum mr-1 w-12 font-serif text-[17px] text-[var(--navy)]">{th}</span>
                    {ak.map((x) => <span key={x} className="kapsul bg-[var(--bg-sunk)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--ink-muted)]">{x}</span>)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
