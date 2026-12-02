import type { IysaEvent } from "@/lib/data";
import type { EdisiDashboard } from "@/lib/dashboard-event";
import { statusEvent, type Seri } from "@/lib/event-seri";
import { tahunEvent, akronimEvent, judulEvent } from "@/lib/teks-event";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";

/**
 * Atribut standar daftar data (lihat components/penyaring-daftar.tsx) untuk
 * jenis data event. Disebar ke elemen item: `<li {...atributEvent(e)}>`.
 *
 * Kunci filter yang dipakai bersama semua daftar event:
 *   level  — national | international
 *   mode   — online | onsite | hybrid
 *   status — terbuka | akan | selesai
 *   tahun  — 2024, 2025, …
 */
export type AtributItem = Record<`data-${string}`, string>;

const KATA_STATUS = {
  terbuka: ["pendaftaran dibuka", "buka", "open", "registration open"],
  akan: ["akan datang", "upcoming", "segera"],
  selesai: ["selesai", "finished", "past", "arsip"],
};
const KATA_LEVEL = { national: ["nasional", "national"], international: ["internasional", "international"] };
const KATA_MODE = { online: ["daring", "online"], onsite: ["luring", "di lokasi", "offline", "onsite"], hybrid: ["hibrida", "hybrid"] };

export function atributEvent(e: IysaEvent, kini = new Date()): AtributItem {
  const status = statusEvent(e, kini);
  const tahun = tahunEvent(e.title);
  return {
    "data-item": "",
    "data-cari": indeksCari(
      e.title,
      judulEvent(e.title),
      akronimEvent(e.title),
      tahun,
      e.city,
      e.locationRaw,
      e.venueName,
      e.category,
      e.dates,
      e.hashtags,
      e.levelRaw,
      e.level && KATA_LEVEL[e.level],
      e.mode && KATA_MODE[e.mode],
      KATA_STATUS[status],
      e.origin === "affiliate" && ["afiliasi", "affiliate", "mitra"],
    ),
    "data-f-level": nilaiSaring(e.level),
    "data-f-mode": nilaiSaring(e.mode),
    "data-f-status": status,
    "data-f-year": nilaiSaring(tahun),
  };
}

export function atributEdisi(e: EdisiDashboard): AtributItem {
  const status = e.pendaftaranDibuka ? "terbuka" : e.status === "selesai" ? "selesai" : "akan";
  const mode = e.moda === "offline" ? "onsite" : e.moda;
  return {
    "data-item": "",
    "data-cari": indeksCari(
      e.akronim,
      `${e.akronim} ${e.tahun}`,
      e.nama,
      e.tahun,
      e.mulai,
      e.selesai,
      e.situs?.replace(/^https?:\/\//, ""),
      e.lingkup && KATA_LEVEL[e.lingkup],
      mode && KATA_MODE[mode],
      KATA_STATUS[status],
    ),
    "data-f-level": nilaiSaring(e.lingkup),
    "data-f-mode": nilaiSaring(mode),
    "data-f-status": status,
    "data-f-year": nilaiSaring(e.tahun),
  };
}

export function atributSeri(s: Seri, dash?: EdisiDashboard, kini = new Date()): AtributItem {
  const ed = s.edisi;
  const level = new Set(ed.map((e) => e.level).concat(dash?.lingkup ?? null));
  const mode = new Set(ed.map((e) => e.mode).concat(dash?.moda === "offline" ? "onsite" : (dash?.moda ?? null)));
  const status = new Set(ed.map((e) => statusEvent(e, kini)));
  if (dash) status.add(dash.pendaftaranDibuka ? "terbuka" : dash.status === "selesai" ? "selesai" : "akan");
  const tahun = new Set(ed.map((e) => tahunEvent(e.title)).concat(dash?.tahun ?? null, dash?.tahunEdisi ?? []));
  return {
    "data-item": "",
    "data-cari": indeksCari(
      s.akronim,
      s.nama,
      dash?.nama,
      ed.map((e) => [e.title, e.city, e.category]),
      [...tahun],
      [...level].map((l) => l && KATA_LEVEL[l]),
      [...mode].map((m) => m && KATA_MODE[m as keyof typeof KATA_MODE]),
      [...status].map((x) => KATA_STATUS[x]),
    ),
    "data-f-level": nilaiSaring(...level),
    "data-f-mode": nilaiSaring(...mode),
    "data-f-status": nilaiSaring(...status),
    "data-f-year": nilaiSaring(...tahun),
  };
}

/** Opsi tahun (terbaru dulu) dari kumpulan nilai. */
export function opsiTahun(...tahun: (string | number | null | undefined)[]) {
  return [...new Set(tahun.filter(Boolean).map(String))]
    .sort((a, b) => b.localeCompare(a))
    .map((t) => ({ nilai: t, label: t }));
}
