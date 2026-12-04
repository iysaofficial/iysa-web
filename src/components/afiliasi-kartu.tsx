import { getTranslations, getFormatter } from "next-intl/server";
import { gambarDashboard } from "@/lib/dashboard-event";
import type { EventAfiliasi } from "@/lib/event-afiliasi";

/**
 * Kartu event afiliasi (2026-12-04, permintaan Pras: halaman afiliasi
 * "diimprove, referensi /events, tidak sama persis").
 *
 * Bedanya dengan kartu edisi IYSA:
 * - Logo ajang adalah wajahnya. Poster lama sengaja tidak dipajang
 *   (aturan `posterBaru`); logo ajang di ubin putih, dan ajang yang belum
 *   punya logo sendiri di dasbor (per Des 2026 semua kecuali AIGC) memakai
 *   monogram akronim di ubin navy.
 * - Seluruh kartu membuka situs ajangnya (subdomain *.iysa.or.id atau situs
 *   mitra), dan alamat situsnya ditulis di kaki kartu supaya pengunjung tahu
 *   ia akan pindah ke situs lain.
 * - Kartu memajang poster edisi utuh (sementara, keputusan Pras 4 Des) di
 *   atas logo/monogram.
 */

const MODA = { online: "modeOnline", offline: "modeOnsite", hybrid: "modeHybrid" } as const;

function IkonKalender() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" strokeLinecap="round" />
    </svg>
  );
}
function IkonLokasi() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  );
}
function IkonGlobe() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.6 3.6 5.4 3.6 8.5s-1.1 5.9-3.6 8.5c-2.5-2.6-3.6-5.4-3.6-8.5s1.1-5.9 3.6-8.5z" />
    </svg>
  );
}

/** Nama host untuk ditampilkan; situs template di domain ini tidak perlu ditulis. */
export function hostSitus(u: string): string | null {
  if (!/^https?:\/\//i.test(u)) return null;
  try {
    return new URL(u).host.replace(/^www\./, "");
  } catch {
    return null;
  }
}

async function siapkan(x: EventAfiliasi) {
  const t = await getTranslations("events");
  const f = await getFormatter();
  const e = x.edisi;
  const tgl = (v: string | null) =>
    v ? f.dateTime(new Date(`${v}T00:00:00Z`), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null;
  const mulai = tgl(e.mulai);
  const selesai = tgl(e.selesai);
  const rentang = mulai && selesai && mulai !== selesai ? `${mulai} – ${selesai}` : (mulai ?? selesai);
  const hariIni = Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }));
  const berlangsung =
    !e.pendaftaranDibuka && e.mulai != null && Date.parse(e.mulai) <= hariIni && Date.parse(e.selesai ?? e.mulai) >= hariIni;
  const status = e.pendaftaranDibuka
    ? { teks: t("statusRegOpen"), kelas: "bg-emerald-500 text-white", hidup: true }
    : berlangsung
      ? { teks: t("statusOngoing"), kelas: "bg-amber-400 text-[#1b1300]", hidup: true }
      : e.status === "selesai"
        ? { teks: t("statusDone"), kelas: "bg-[var(--bg-sunk)] text-[var(--ink-muted)] border border-[var(--line)]", hidup: false }
        : { teks: t("statusUpcoming"), kelas: "bg-[color-mix(in_srgb,var(--teal)_12%,transparent)] text-[var(--teal)]", hidup: false };
  const lingkup = e.lingkup ? t(e.lingkup === "international" ? "levelInternational" : "levelNational") : null;
  const moda = e.moda ? t(MODA[e.moda]) : null;
  return { t, e, rentang, status, lingkup, moda, host: hostSitus(x.situs) };
}

function Lencana({ teks, kelas, hidup }: { teks: string; kelas: string; hidup: boolean }) {
  return (
    <span className={`kapsul inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-bold tracking-[0.02em] ${kelas}`}>
      {hidup && <span aria-hidden className="titik-elektron hidup h-1.5 w-1.5" />}
      {teks}
    </span>
  );
}

function UbinAjang({ logo, akronim, besar = false }: { logo: string | null; akronim: string; besar?: boolean }) {
  if (!logo) {
    /* Monogram: ajang tanpa logo sendiri di dasbor (logo lembaga tidak
       dipakai sebagai logo ajang). Lebar mengikuti panjang akronim. */
    const panjang = akronim.length;
    const ukuran = besar
      ? panjang <= 5 ? "text-[40px]" : panjang <= 8 ? "text-[30px]" : "text-[24px]"
      : panjang <= 5 ? "text-[17px]" : panjang <= 8 ? "text-[14px]" : "text-[12px]";
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#0b2948,#1f5fae)] font-sans font-extrabold tracking-[-0.01em] whitespace-nowrap text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] ${ukuran} ${
          besar ? "h-36 min-w-36 px-7 md:h-44 md:min-w-44" : "h-[72px] min-w-[72px] px-3"
        }`}
      >
        {akronim}
      </span>
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-2xl border border-[var(--line)] bg-white ${
        besar ? "h-36 w-36 p-5 md:h-44 md:w-44" : "h-[72px] w-[72px] p-2.5"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={gambarDashboard(logo, besar ? 320 : 256)} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
    </span>
  );
}

/** Kartu kisi: logo, nama, tanggal/lokasi/format, kaki berisi jumlah edisi + alamat situs. */
export async function AfiliasiKartu({ x }: { x: EventAfiliasi }) {
  const { t, e, rentang, status, lingkup, moda, host } = await siapkan(x);
  return (
    <article className="kartu kartu-hidup group/kartu flex h-full w-full flex-col">
      {/* Poster edisi apa adanya (sementara, permintaan Pras 4 Des) — tidak
          diburamkan; bagian atas poster yang tampil. Tanpa poster: gradasi navy. */}
      <div className="relative aspect-[4/5] overflow-hidden bg-[#0b2948]">
        {x.latar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={gambarDashboard(x.latar, 640)} alt={`Poster ${e.akronim} ${e.tahun}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover/kartu:scale-[1.04]" />
        ) : (
          <span className="absolute inset-0 bg-[radial-gradient(80%_120%_at_20%_0%,#1f5fae,#0b2948)]" />
        )}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[rgba(9,32,60,0.45)] to-transparent" />
      </div>
      <div className="relative flex flex-1 flex-col gap-4 px-5 pb-5 pr-6">
        <div className="-mt-9 flex items-start gap-4 pr-2">
          <span className="rounded-2xl shadow-[var(--bayang-kartu)] ring-4 ring-[var(--bg)]"><UbinAjang logo={e.logo} akronim={e.akronim} /></span>
          <div className="min-w-0 pt-11">
            <p className="tnum truncate font-sans text-[12px] leading-none font-bold tracking-[0.06em] text-[var(--teal)] uppercase">
              {e.akronim} <span className="font-normal text-[var(--ink-faint)]">{e.tahun}</span>
            </p>
            <div className="mt-2"><Lencana {...status} /></div>
          </div>
        </div>

        <h3 className="font-serif text-[18px] leading-snug text-[var(--ink)] [text-wrap:balance]">
          {/* <a> biasa: situs afiliasi berlayout akar sendiri, di luar [locale]. */}
          <a href={x.situs} className="after:absolute after:inset-0 after:z-[4] after:content-[''] focus-visible:outline-none">
            {judulRapi(e.nama)}
          </a>
        </h3>

        <ul className="flex flex-col gap-1.5 text-[13.5px] text-[var(--ink-muted)]">
          {rentang && (
            <li className="flex items-center gap-2"><IkonKalender /><span className="tnum">{rentang}</span></li>
          )}
          {x.lokasi && (
            <li className="flex items-center gap-2"><IkonLokasi /><span className="line-clamp-1">{x.lokasi}</span></li>
          )}
          {(lingkup || moda) && (
            <li className="flex items-center gap-2"><IkonGlobe /><span>{[lingkup, moda].filter(Boolean).join(" · ")}</span></li>
          )}
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4 text-[12.5px]">
          <span className="tnum text-[var(--ink-faint)]">{t("affEditions", { count: e.tahunEdisi.length })}</span>
          <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-[var(--teal)]">
            <span className="truncate">{host ?? t("affVisit")}</span>
            <span aria-hidden>↗</span>
          </span>
        </div>
      </div>
    </article>
  );
}

/**
 * Beberapa nama seri di dasbor tersimpan huruf kapital semua
 * ("INNOVATION DESIGN STARTUP COMPETITION"). Di kartu ditampilkan huruf judul;
 * singkatan pendek (≤ 4 huruf, mis. "AI", "STEM") dibiarkan.
 */
export function judulRapi(s: string): string {
  if (s !== s.toUpperCase()) return s;
  const kecil = new Set(["and", "of", "for", "the", "in", "on", "dan", "untuk"]);
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && kecil.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ")
    .replace(/'S\b/g, "'s");
}

/**
 * Kartu Riwayat Edisi: satu per ajang, semua tahun penyelenggaraannya.
 * Saat disentuh kursor kartu terangkat (kartu-hidup), gambar mendekat,
 * chip tahun naik bergantian, dan panah bergeser.
 */
export async function RiwayatKartu({ x }: { x: EventAfiliasi }) {
  const t = await getTranslations("events");
  const e = x.edisi;
  const tahun = [...new Set(e.tahunEdisi)].sort();
  const host = hostSitus(x.situs);
  return (
    <article className="kartu kartu-hidup group/riwayat flex h-full w-full flex-col">
      <div className="relative h-28 overflow-hidden bg-[#0b2948]">
        {x.latar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={gambarDashboard(x.latar, 640)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover/riwayat:scale-110" />
        ) : (
          <span className="absolute inset-0 bg-[radial-gradient(80%_120%_at_20%_0%,#1f5fae,#0b2948)]" />
        )}
        <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,32,60,0.05),rgba(9,32,60,0.6))] transition-opacity duration-500 group-hover/riwayat:opacity-70" />
        <span className="absolute bottom-3 left-4 transition-transform duration-500 ease-out group-hover/riwayat:-translate-y-1">
          <span className="block rounded-xl shadow-[var(--bayang-kartu)]"><UbinAjang logo={e.logo} akronim={e.akronim} /></span>
        </span>
        <span className="kapsul tnum absolute right-14 bottom-3 bg-white/90 px-2.5 py-1 text-[11.5px] font-bold text-[#0b2948]">
          {t("affEditions", { count: tahun.length })}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <p className="text-[12px] font-bold tracking-[0.06em] text-[var(--teal)] uppercase">{e.akronim}</p>
          <h3 className="mt-1 font-serif text-[17px] leading-snug text-[var(--ink)] [text-wrap:balance]">
            <a href={x.situs} className="after:absolute after:inset-0 after:z-[4] after:content-[''] focus-visible:outline-none">
              {judulRapi(e.nama)}
            </a>
          </h3>
        </div>

        <ol className="flex flex-wrap gap-1.5">
          {tahun.map((th, i) => (
            <li
              key={th}
              style={{ transitionDelay: `${i * 60}ms` }}
              className={`kapsul tnum px-2.5 py-1 text-[12px] font-bold transition-transform duration-300 ease-out group-hover/riwayat:-translate-y-0.5 ${
                th === e.tahun ? "bg-[var(--navy)] text-[var(--on-navy)]" : "border border-[var(--line)] text-[var(--ink-muted)]"
              }`}
            >
              {th}
            </li>
          ))}
        </ol>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--line)] pt-4 text-[12.5px]">
          <span className="truncate text-[var(--ink-faint)]">{host ?? t("affVisit")}</span>
          <span aria-hidden className="text-[16px] text-[var(--teal)] transition-transform duration-300 group-hover/riwayat:translate-x-1 group-hover/riwayat:-translate-y-0.5">↗</span>
        </div>
      </div>
    </article>
  );
}
