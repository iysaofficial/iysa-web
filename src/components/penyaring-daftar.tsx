"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { normalisasi } from "@/lib/indeks-cari";
import { judul } from "@/lib/judul";

/**
 * ── STANDAR DAFTAR DATA (2026-12-01) ────────────────────────────────────
 *
 * Setiap halaman/blok yang menampilkan banyak data hasil perulangan WAJIB
 * memakai komponen ini: satu kolom cari + SATU tombol "Filter" yang
 * membuka modal. Jangan menulis chip saringan sendiri di halaman.
 *
 * Cara pakai:
 *   1. Bungkus daftar dengan elemen ber-`id` (mis. `<div id="daftar-event">`).
 *   2. Tiap item diberi `data-item`, `data-cari={indeksCari(...semua field)}`
 *      dan, per grup filter, `data-f-<kunci>="nilai1 nilai2"` (boleh banyak
 *      nilai, dipisah spasi).
 *   3. Bagian ber-judul yang berisi item diberi `data-item-grup` — ia
 *      disembunyikan otomatis bila semua itemnya tersaring habis.
 *   4. Taruh `<KosongSaring/>` di dalam wadah untuk pesan "tidak ada hasil".
 *   5. Pasang `<PenyaringDaftar wadah="daftar-event" grup={…} />`.
 *
 * Penyaringan terjadi di peramban atas item yang SUDAH dirender server,
 * jadi tanpa JavaScript semua data tetap tampil utuh dan terindeks mesin
 * pencari. Keadaannya ditulis ke URL (?q=…&level=…) supaya bisa dibagikan.
 *
 * Pencarian: tak peka huruf besar/kecil & diakritik, semua kata harus
 * cocok (urutan bebas), cocok juga tanpa spasi ("isif2027" = "ISIF 2027").
 */

export type OpsiSaring = { nilai: string; label: string };
export type GrupSaring = { kunci: string; label: string; opsi: OpsiSaring[] };

type Aktif = Record<string, string[]>;

const TEKS = {
  id: {
    filter: "Filter",
    judul: "Filter",
    reset: "Atur ulang",
    tampilkan: (n: number) => `Tampilkan ${n} hasil`,
    hasil: (n: number, total: number) => (n === total ? `${total} data` : `${n} dari ${total} data`),
    tutup: "Tutup",
    hapusCari: "Hapus pencarian",
    semua: "Semua",
  },
  en: {
    filter: "Filter",
    judul: "Filters",
    reset: "Reset",
    tampilkan: (n: number) => `Show ${n} result${n === 1 ? "" : "s"}`,
    hasil: (n: number, total: number) => (n === total ? `${total} items` : `${n} of ${total} items`),
    tutup: "Close",
    hapusCari: "Clear search",
    semua: "All",
  },
};

const PERISTIWA_SETEL = "penyaring:setel";

/**
 * Tautan yang memasang satu saringan pada <PenyaringDaftar> di halaman yang
 * sama lalu menggulir ke seksi `ke` — tanpa muat ulang. `href` tetap alamat
 * lengkap (buka di tab baru / tanpa JS tetap jalan).
 */
export function TautanSaring({ kunci, nilai, ke, className, style, children, ...rest }: { kunci: string; nilai: string; ke?: string; className?: string; style?: CSSProperties; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <a
      {...rest}
      href={`?${kunci}=${encodeURIComponent(nilai)}${ke ? `#${ke}` : ""}`}
      className={className}
      style={style}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (ke) window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#${ke}`);
        window.dispatchEvent(new CustomEvent(PERISTIWA_SETEL, { detail: { kunci, nilai: [nilai], ke } }));
      }}
    >
      {children}
    </a>
  );
}

function bacaUrl(grup: GrupSaring[]): { q: string; aktif: Aktif } {
  if (typeof window === "undefined") return { q: "", aktif: {} };
  const sp = new URLSearchParams(window.location.search);
  const aktif: Aktif = {};
  for (const g of grup) {
    const v = sp.get(g.kunci);
    if (v) aktif[g.kunci] = v.split(",").filter((x) => g.opsi.some((o) => o.nilai === x));
  }
  return { q: sp.get("q") ?? "", aktif };
}

type Props = {
  /** `id` elemen pembungkus item. */
  wadah: string;
  grup?: GrupSaring[];
  placeholder: string;
};

const tanpaLangganan = () => () => {};

/* Render server & hidrasi memakai keadaan kosong; begitu di peramban,
   komponen dipasang ulang (key) dengan keadaan awal dari URL. */
export function PenyaringDaftar(props: Props) {
  const klien = useSyncExternalStore(tanpaLangganan, () => true, () => false);
  return <Inti key={klien ? "klien" : "server"} {...props} siap={klien} />;
}

function Inti({ wadah, grup = [], placeholder, siap }: Props & { siap: boolean }) {
  const t = TEKS[useLocale() === "en" ? "en" : "id"];
  const [awal] = useState(() => (siap ? bacaUrl(grup) : { q: "", aktif: {} as Aktif }));
  const [q, setQ] = useState(awal.q);
  const [aktif, setAktif] = useState<Aktif>(awal.aktif);
  const [draf, setDraf] = useState<Aktif>({});
  /* Seksi yang dituju setelah saringan diterapkan. Peramban melompat ke
     #hash SEBELUM saringan menyembunyikan isi di atasnya, jadi posisinya
     meleset jauh ke bawah — gulir ulang begitu DOM sudah tersaring. */
  const gulirKe = useRef<string | null>(siap && window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : null);

  /* <TautanSaring>: pasang saringan tanpa memuat ulang halaman. */
  useEffect(() => {
    const dengar = (e: Event) => {
      const { kunci, nilai, ke } = (e as CustomEvent<{ kunci: string; nilai: string[]; ke?: string }>).detail;
      setQ("");
      setAktif({ [kunci]: nilai });
      gulirKe.current = ke ?? null;
    };
    window.addEventListener(PERISTIWA_SETEL, dengar);
    return () => window.removeEventListener(PERISTIWA_SETEL, dengar);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  /* Jumlah item di DOM sebagai "toko luar": saat halaman dibuka lewat
     navigasi klien, komponen ini dirender SEBELUM daftar halaman baru
     terpasang — dulu hitungannya terkunci di "0 data". Sekarang React
     membaca ulang setelah DOM terpasang/berubah. */
  const langgananDom = useCallback(
    (cb: () => void) => {
      const mo = new MutationObserver(cb);
      mo.observe(document.getElementById(wadah) ?? document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    },
    [wadah],
  );
  const totalDom = useSyncExternalStore(
    langgananDom,
    () => document.getElementById(wadah)?.querySelectorAll("[data-item]").length ?? -1,
    () => -1,
  );

  const items = useCallback(
    () => Array.from(document.getElementById(wadah)?.querySelectorAll<HTMLElement>("[data-item]") ?? []),
    [wadah],
  );

  /** Apakah satu item lolos pencarian + filter (kecuali grup `abaikan`). */
  const lolos = useCallback(
    (el: HTMLElement, kata: string[], filter: Aktif, abaikan?: string) => {
      const indeks = el.dataset.cari ?? normalisasi(el.textContent ?? "");
      const padat = indeks.replace(/ /g, "");
      if (!kata.every((k) => indeks.includes(k) || padat.includes(k))) return false;
      for (const [kunci, nilai] of Object.entries(filter)) {
        if (kunci === abaikan || nilai.length === 0) continue;
        const milik = (el.getAttribute(`data-f-${kunci}`) ?? "").split(" ");
        if (!nilai.some((n) => milik.includes(n))) return false;
      }
      return true;
    },
    [],
  );

  const kataCari = useMemo(() => normalisasi(q).split(" ").filter(Boolean), [q]);

  /* Terapkan ke DOM + tulis ke URL. */
  useEffect(() => {
    if (!siap || totalDom < 0) return;
    const semua = items();
    let tampil = 0;
    for (const el of semua) {
      const ok = lolos(el, kataCari, aktif);
      el.hidden = !ok;
      if (ok) tampil++;
    }
    const akar = document.getElementById(wadah);
    akar?.querySelectorAll<HTMLElement>("[data-item-grup]").forEach((g) => {
      g.hidden = !g.querySelector("[data-item]:not([hidden])");
    });
    akar?.querySelectorAll<HTMLElement>("[data-kosong-saring]").forEach((k) => {
      k.hidden = tampil > 0;
    });

    const sp = new URLSearchParams(window.location.search);
    if (q.trim()) sp.set("q", q.trim());
    else sp.delete("q");
    for (const g of grup) {
      const v = aktif[g.kunci];
      if (v?.length) sp.set(g.kunci, v.join(","));
      else sp.delete(g.kunci);
    }
    const s = sp.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${s ? `?${s}` : ""}${window.location.hash}`);
    const ke = gulirKe.current;
    if (ke) {
      gulirKe.current = null;
      requestAnimationFrame(() => document.getElementById(ke)?.scrollIntoView({ block: "start" }));
    }
  }, [siap, q, kataCari, aktif, grup, items, lolos, wadah, totalDom]);

  const jumlah = useMemo(() => {
    if (!siap || totalDom < 0) return { tampil: 0, total: 0 };
    const semua = items();
    return { tampil: semua.filter((el) => lolos(el, kataCari, aktif)).length, total: semua.length };
  }, [siap, items, lolos, kataCari, aktif, totalDom]);

  /* Hitungan per opsi untuk draf di modal (faset dinamis). */
  const hitung = useMemo(() => {
    const h: Record<string, Record<string, number>> = {};
    if (!siap || totalDom < 0) return h;
    const semua = items();
    for (const g of grup) {
      h[g.kunci] = {};
      for (const el of semua) {
        if (!lolos(el, kataCari, draf, g.kunci)) continue;
        for (const v of (el.getAttribute(`data-f-${g.kunci}`) ?? "").split(" ")) {
          if (v) h[g.kunci][v] = (h[g.kunci][v] ?? 0) + 1;
        }
      }
    }
    return h;
  }, [siap, draf, kataCari, grup, items, lolos, totalDom]);

  const hasilDraf = useMemo(() => {
    if (!siap || totalDom < 0) return 0;
    return items().filter((el) => lolos(el, kataCari, draf)).length;
  }, [siap, items, lolos, kataCari, draf, totalDom]);

  /* "/" memfokuskan kolom cari. */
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

  const jumlahAktif = Object.values(aktif).reduce((n, v) => n + v.length, 0);

  function buka() {
    setDraf(aktif);
    dialog.current?.showModal();
  }
  function terapkan() {
    setAktif(draf);
    dialog.current?.close();
  }
  function ubah(kunci: string, nilai: string) {
    setDraf((d) => {
      const kini = d[kunci] ?? [];
      return { ...d, [kunci]: kini.includes(nilai) ? kini.filter((x) => x !== nilai) : [...kini, nilai] };
    });
  }

  return (
    <div className="penyaring flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-0 flex-1 sm:max-w-md">
        <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-faint)]" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          ref={input}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="isian-kapsul h-11 w-full border border-[var(--border)] bg-[var(--bg)] pr-11 pl-10 text-[14.5px] text-[var(--ink)] placeholder:text-[var(--ink-faint)] [&::-webkit-search-cancel-button]:hidden"
        />
        {q ? (
          <button
            type="button"
            onClick={() => {
              setQ("");
              input.current?.focus();
            }}
            aria-label={t.hapusCari}
            className="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-[var(--ink-faint)] hover:bg-[var(--bg-sunk)] hover:text-[var(--ink)]"
          >
            ✕
          </button>
        ) : (
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-[var(--line)] px-1.5 text-[11px] text-[var(--ink-faint)] sm:block">/</kbd>
        )}
      </div>

      {grup.length > 0 && (
        <button
          type="button"
          onClick={buka}
          aria-haspopup="dialog"
          className={`tombol tombol-kecil ${jumlahAktif ? "" : "tombol-garis"} h-11`}
        >
          <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          {t.filter}
          <span aria-hidden className="elektron tnum">
            <span>{jumlahAktif || "+"}</span>
          </span>
          {jumlahAktif > 0 && <span className="sr-only">({jumlahAktif})</span>}
        </button>
      )}

      <p aria-live="polite" className="tnum text-[13px] text-[var(--ink-faint)] sm:ml-auto">
        {siap ? t.hasil(jumlah.tampil, jumlah.total) : null}
      </p>

      {/* Chip filter aktif — bisa dilepas satu-satu tanpa membuka modal. */}
      {jumlahAktif > 0 && (
        <ul className="flex w-full flex-wrap gap-2">
          {grup.flatMap((g) =>
            (aktif[g.kunci] ?? []).map((v) => (
              <li key={`${g.kunci}-${v}`}>
                <button
                  type="button"
                  onClick={() => setAktif((a) => ({ ...a, [g.kunci]: (a[g.kunci] ?? []).filter((x) => x !== v) }))}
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
            <button type="button" onClick={() => setAktif({})} className="px-2 py-1 text-[12.5px] text-[var(--ink-faint)] underline underline-offset-2 hover:text-[var(--teal)]">
              {t.reset}
            </button>
          </li>
        </ul>
      )}

      <dialog
        ref={dialog}
        aria-label={t.judul}
        className="modal-saring"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <div className="flex max-h-[inherit] flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-6 py-4">
            <h2 className="font-serif text-[22px] text-[var(--ink)]">{judul(t.judul)}</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={t.tutup}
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
                    const n = hitung[g.kunci]?.[o.nilai] ?? 0;
                    return (
                      <button
                        key={o.nilai}
                        type="button"
                        aria-pressed={on}
                        disabled={!on && n === 0}
                        onClick={() => ubah(g.kunci, o.nilai)}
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
              {t.reset}
            </button>
            <button type="button" onClick={terapkan} className="tombol">
              {t.tampilkan(hasilDraf)}
              <span aria-hidden className="elektron">
                <span>→</span>
              </span>
            </button>
          </footer>
        </div>
      </dialog>
    </div>
  );
}

/** Pesan "tidak ada hasil" — taruh di dalam wadah daftar. */
export function KosongSaring({ teks }: { teks?: string }) {
  const locale = useLocale();
  return (
    <div data-kosong-saring hidden className="orbit-panel border border-dashed border-[var(--border)] bg-[var(--bg-sunk)] px-6 py-12 text-center text-[var(--ink-muted)]">
      {teks ?? (locale === "en" ? "Nothing matches your search or filters." : "Tidak ada yang cocok dengan pencarian atau filter.")}
    </div>
  );
}
