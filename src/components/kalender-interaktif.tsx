"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KalenderEvent, type LabelEvent } from "./kalender-event";
import type { EventModa } from "@/lib/kalender";
import { indeksCari, normalisasi } from "@/lib/indeks-cari";
import { judul } from "@/lib/judul";

export type EntriKalender = {
  tanggal: string;
  judul: string;
  jenis: "kegiatan" | "penting";
  jalur: string;
  lokasi: string;
  jam: string;
  akronim: string;
  tahun: string;
  logo: string | null;
  situs: string | null;
  seri: string;
};

type Teks = {
  hari: string[];
  kosongHari: string;
  kosongBulan: string;
  eventBulanIni: string;
  /** Templat jumlah agenda, `#` diganti angka: satu / banyak. */
  agendaSatu: string;
  agendaBanyak: string;
  lagi: string;
  penting: string;
  kegiatan: string;
  daring: string;
  luring: string;
  situsResmi: string;
  legendaKegiatan: string;
  legendaPenting: string;
};

/**
 * Kalender bulan + panel hari terpilih.
 *
 * Halaman tidak lagi memuat seluruh agenda bulan ke bawah (Februari 2027 = 100
 * baris): pengunjung memilih tanggal, panel menampilkan agenda hari itu. Sel
 * kalender hanya menyebut ajang unik, bukan setiap baris jadwalnya.
 *
 * ── Cari + Filter ────────────────────────────────────────────────────────
 *
 * Standar daftar data (components/penyaring-daftar.tsx) menyaring item yang
 * sudah dirender server dengan menyalakan `hidden`. Agenda di sini dibangun
 * dari state klien (kisi, panel hari, ringkasan bulan), jadi pita yang sama
 * ditulis ulang di dalam komponen ini — kelas `isian-kapsul`, `tombol
 * tombol-kecil`, `modal-saring`, `chip-saring` dipakai persis supaya
 * tampilannya identik. Saringan berlaku ke ketiga bagian sekaligus.
 */
type Aktif = Record<string, string[]>;

const TEKS_SARING = {
  id: {
    cari: "Cari event atau lokasi",
    filter: "Filter",
    judul: "Filter",
    reset: "Atur ulang",
    tampilkan: (n: number) => `Tampilkan ${n} hasil`,
    hasil: (n: number, total: number) => (n === total ? `${total} event` : `${n} dari ${total} event`),
    tutup: "Tutup",
    hapusCari: "Hapus pencarian",
    jenis: "Jenis",
    edisi: "Edisi",
    jalur: "Pelaksanaan",
  },
  en: {
    cari: "Search events or locations",
    filter: "Filter",
    judul: "Filters",
    reset: "Reset",
    tampilkan: (n: number) => `Show ${n} result${n === 1 ? "" : "s"}`,
    hasil: (n: number, total: number) => (n === total ? `${total} events` : `${n} of ${total} events`),
    tutup: "Close",
    hapusCari: "Clear search",
    jenis: "Type",
    edisi: "Edition",
    jalur: "Mode",
  },
};
const LABEL_EVENT: Record<"id" | "en", LabelEvent & { mode: { event: string; kalender: string }; tonggakFilter: string }> = {
  id: {
    daring: "Daring",
    luring: "Luring",
    kompetisiDaring: "Kompetisi daring",
    kompetisiLuring: "Kompetisi luring",
    ringkas: { event: "event bulan ini", berikut: "Kompetisi berikutnya", berlangsung: "sedang berlangsung", tidakAda: "Tidak ada kompetisi tersisa bulan ini" },
    hariLagi: (n: number) => `${n} hari lagi`,
    hariIni: "hari ini",
    status: { berlangsung: "Berlangsung", selesai: "Selesai" },
    bulan: "Bulan",
    event: "Event",
    batas: "Batas Daftar",
    daftar: "Daftar s.d.",
    bayar: "Bayar s.d.",
    tabel: (t: number) => `Kalender event ${t}`,
    kosong: "Tidak ada kompetisi daring/luring bulan ini.",
    mode: { event: "Per event", kalender: "Jadwal kegiatan" },
    tonggakFilter: "Jenis jadwal",
  },
  en: {
    daring: "Online",
    luring: "Onsite",
    kompetisiDaring: "Online competition",
    kompetisiLuring: "Onsite competition",
    ringkas: { event: "events this month", berikut: "Next competition", berlangsung: "ongoing", tidakAda: "No competitions left this month" },
    hariLagi: (n: number) => `in ${n} days`,
    hariIni: "today",
    status: { berlangsung: "Ongoing", selesai: "Finished" },
    bulan: "Month",
    event: "Event",
    batas: "Deadline",
    daftar: "Register by",
    bayar: "Pay by",
    tabel: (t: number) => `Event calendar ${t}`,
    kosong: "No online/onsite competitions this month.",
    mode: { event: "By event", kalender: "Schedule" },
    tonggakFilter: "Schedule type",
  },
};

export function KalenderInteraktif({
  kisi, eventBulan, eventTahun, tahun, hariIni, locale, teks,
}: {
  kisi: (string | null)[];
  /** Event (rentang kompetisi daring/luring) yang menyentuh bulan ini. */
  eventBulan: EventModa[];
  /** Semua event tahun ini — tabel ala poster "IYSA Event Calendar". */
  eventTahun: EventModa[];
  tahun: number;
  hariIni: string;
  locale: "id" | "en";
  teks: Teks;
}) {
  const ts = TEKS_SARING[locale === "en" ? "en" : "id"];
  const le = LABEL_EVENT[locale === "en" ? "en" : "id"];
  /* Kalender = per event saja (2026-12-02; tab "Jadwal kegiatan" dihapus
     atas permintaan pengguna). Cari + Filter menyaring EVENT: nama, akronim,
     tahun, lokasi luring; faset edisi & pelaksanaan (daring/luring). */
  const semuaEvent = useMemo(() => {
    const m = new Map<string, EventModa>();
    for (const e of [...eventTahun, ...eventBulan]) m.set(`${e.akronim}-${e.tahun}`, e);
    return [...m.values()];
  }, [eventTahun, eventBulan]);
  const terindeks = useMemo(
    () =>
      semuaEvent.map((e) => ({
        e,
        cari: indeksCari(e.akronim, `${e.akronim} ${e.tahun}`, e.tahun, e.nama, e.lokasi,
          e.daring && [teks.daring, "daring", "online"], e.luring && [teks.luring, "luring", "offline", "onsite"]),
        f: { edition: `${e.akronim}-${e.tahun}`, mode: e.daring && e.luring ? "hybrid" : e.luring ? "offline" : "online" } as Record<string, string>,
      })),
    [semuaEvent, teks.daring, teks.luring],
  );

  const [q, setQ] = useState("");
  const [aktif, setAktif] = useState<Aktif>({});
  const [draf, setDraf] = useState<Aktif>({});
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const lolos = (x: (typeof terindeks)[number], kata: string[], filter: Aktif, abaikan?: string) => {
    const padat = x.cari.replace(/ /g, "");
    if (!kata.every((k) => x.cari.includes(k) || padat.includes(k))) return false;
    for (const [kunci, nilai] of Object.entries(filter)) {
      if (kunci === abaikan || nilai.length === 0) continue;
      if (!nilai.includes(x.f[kunci])) return false;
    }
    return true;
  };
  const kata = normalisasi(q).split(" ").filter(Boolean);

  const grup = useMemo(() => {
    const edisi = semuaEvent
      .map((e) => ({ nilai: `${e.akronim}-${e.tahun}`, label: `${e.akronim} ${e.tahun}` }))
      .sort((a, b) => a.label.localeCompare(b.label));
    const moda = (["online", "offline", "hybrid"] as const)
      .filter((m) => terindeks.some((x) => x.f.mode === m))
      .map((m) => ({ nilai: m, label: m === "online" ? teks.daring : m === "offline" ? teks.luring : `${teks.daring} + ${teks.luring}` }));
    return [
      { kunci: "mode", label: ts.jalur, opsi: moda },
      { kunci: "edition", label: ts.edisi, opsi: edisi },
    ].filter((g) => g.opsi.length > 1);
  }, [semuaEvent, terindeks, ts, teks.daring, teks.luring]);

  const lolosSet = new Set(terindeks.filter((x) => lolos(x, kata, aktif)).map((x) => `${x.e.akronim}-${x.e.tahun}`));
  const cocokEvent = (e: EventModa) => lolosSet.has(`${e.akronim}-${e.tahun}`);
  const hasilDraf = terindeks.filter((x) => lolos(x, kata, draf)).length;
  const hitung = (kunci: string, nilai: string) =>
    terindeks.filter((x) => x.f[kunci] === nilai && lolos(x, kata, draf, kunci)).length;
  const jumlahAktif = Object.values(aktif).reduce((n, v) => n + v.length, 0);

  const ubahCari = (v: string) => setQ(v);
  const terapkan = (baru: Aktif) => setAktif(baru);
  function buka() {
    setDraf(aktif);
    dialog.current?.showModal();
  }
  function ubahDraf(kunci: string, nilai: string) {
    setDraf((d) => {
      const kini = d[kunci] ?? [];
      return { ...d, [kunci]: kini.includes(nilai) ? kini.filter((x) => x !== nilai) : [...kini, nilai] };
    });
  }

  /* "/" memfokuskan kolom cari — sama dengan PenyaringDaftar. */
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, []);

  return (
    <>
    {/* ── Pita cari + Filter (tampilan sama dengan PenyaringDaftar) ── */}
    {semuaEvent.length > 0 && (
    <div className="penyaring mb-8 flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-0 flex-1 sm:max-w-md">
        <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          ref={input}
          type="search"
          value={q}
          onChange={(e) => ubahCari(e.target.value)}
          placeholder={ts.cari}
          aria-label={ts.cari}
          className="isian-kapsul h-11 w-full border border-[var(--border)] bg-[var(--bg)] pr-11 pl-10 text-[14.5px] text-[var(--ink)] placeholder:text-[var(--ink-faint)] [&::-webkit-search-cancel-button]:hidden"
        />
        {q ? (
          <button
            type="button"
            onClick={() => {
              ubahCari("");
              input.current?.focus();
            }}
            aria-label={ts.hapusCari}
            className="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[var(--ink-faint)] hover:bg-[var(--bg-sunk)] hover:text-[var(--ink)]"
          >
            ✕
          </button>
        ) : (
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-[var(--line)] px-1.5 text-[11px] text-[var(--ink-faint)] sm:block">/</kbd>
        )}
      </div>

      {grup.length > 0 && (
        <button type="button" onClick={buka} aria-haspopup="dialog" className={`tombol tombol-kecil ${jumlahAktif ? "" : "tombol-garis"} h-11`}>
          <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          {ts.filter}
          <span aria-hidden className="elektron tnum">
            <span>{jumlahAktif || "+"}</span>
          </span>
          {jumlahAktif > 0 && <span className="sr-only">({jumlahAktif})</span>}
        </button>
      )}

      <p aria-live="polite" className="tnum text-[13px] text-[var(--ink-faint)] sm:ml-auto">
        {ts.hasil(lolosSet.size, semuaEvent.length)}
      </p>

      {jumlahAktif > 0 && (
        <ul className="flex w-full flex-wrap gap-2">
          {grup.flatMap((g) =>
            (aktif[g.kunci] ?? []).map((v) => (
              <li key={`${g.kunci}-${v}`}>
                <button
                  type="button"
                  onClick={() => terapkan({ ...aktif, [g.kunci]: (aktif[g.kunci] ?? []).filter((x) => x !== v) })}
                  className="kapsul inline-flex items-center gap-1.5 bg-[color-mix(in_srgb,var(--teal)_12%,transparent)] px-3 py-1 text-[12.5px] font-semibold text-[var(--navy)] hover:bg-[color-mix(in_srgb,var(--teal)_20%,transparent)]"
                >
                  <span className="text-[var(--ink-faint)]">{g.label}:</span>
                  {g.opsi.find((o) => o.nilai === v)?.label ?? v}
                  <span aria-hidden>✕</span>
                </button>
              </li>
            )),
          )}
          <li>
            <button type="button" onClick={() => terapkan({})} className="px-2 py-1 text-[12.5px] text-[var(--ink-faint)] underline underline-offset-2 hover:text-[var(--teal)]">
              {ts.reset}
            </button>
          </li>
        </ul>
      )}

      <dialog
        ref={dialog}
        aria-label={ts.judul}
        className="modal-saring"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="flex max-h-[inherit] flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-6 py-4">
            <h2 className="font-serif text-[22px] text-[var(--ink)]">{judul(ts.judul)}</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={ts.tutup}
              className="grid h-9 w-9 place-items-center rounded-full border border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
            >
              ✕
            </button>
          </header>

          <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
            {grup.map((g) => (
              <fieldset key={g.kunci} className="border-b border-[var(--line)] pb-5 mb-5 last:mb-0 last:border-0 last:pb-0">
                <legend className="eyebrow mb-3">{g.label}</legend>
                <div className="flex flex-wrap gap-2">
                  {g.opsi.map((o) => {
                    const on = (draf[g.kunci] ?? []).includes(o.nilai);
                    const n = hitung(g.kunci, o.nilai);
                    return (
                      <button
                        key={o.nilai}
                        type="button"
                        aria-pressed={on}
                        disabled={!on && n === 0}
                        onClick={() => ubahDraf(g.kunci, o.nilai)}
                        className={`chip-saring kapsul inline-flex items-center gap-2 border px-3.5 py-1.5 text-[13.5px] ${
                          on
                            ? "border-[var(--navy)] bg-[var(--navy)] text-[var(--on-navy)]"
                            : "border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--teal)] hover:text-[var(--teal)] disabled:opacity-40"
                        }`}
                      >
                        {o.label}
                        <span className="tnum text-[11px] font-bold opacity-70">{n}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-[var(--line)] px-6 py-4">
            <button type="button" onClick={() => setDraf({})} className="text-[14px] font-semibold text-[var(--ink-muted)] underline underline-offset-2 hover:text-[var(--teal)]">
              {ts.reset}
            </button>
            <button
              type="button"
              onClick={() => {
                terapkan(draf);
                dialog.current?.close();
              }}
              className="tombol"
            >
              {ts.tampilkan(hasilDraf)}
              <span aria-hidden className="elektron">
                <span>→</span>
              </span>
            </button>
          </footer>
        </div>
      </dialog>
    </div>
    )}

    <KalenderEvent hari={kisi.filter((h): h is string => !!h)} events={eventBulan.filter(cocokEvent)} tahunan={eventTahun.filter(cocokEvent)} tahun={tahun} hariIni={hariIni} locale={locale} label={le} />
    </>
  );
}
