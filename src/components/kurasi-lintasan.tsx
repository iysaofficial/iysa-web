import type { CSSProperties, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { EdisiKurasi, SeriKurasi } from "@/lib/kurasi";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import {
  LABEL_TAHAP, LANGKAH, formatSkor, hasilEdisi, tahapEdisi, tanggalPendek, tercatat, waktuEdisi,
  statusUrl, type ProfilSeri, type Tahap } from "@/lib/kurasi-olah";
import { tanggalKurasi } from "@/lib/kurasi";
import { DeretBintang, IkonGaris } from "./kurasi-dasar";

/**
 * Tampilan lintasan kurasi (2026-12-01):
 *
 *   - RaporSeri     : ubin angka olahan satu seri — bintang terbaik, meteran
 *                     skor, tren skor antar edisi, rekam jejak beruntun, lama
 *                     proses rata-rata.
 *   - PetaLintasan  : SATU baris per edisi, lima simpul langkah dengan jeda
 *                     hari di relnya — menggantikan lima linimasa vertikal
 *                     yang sama berulang per edisi. Sekali lihat terbaca edisi
 *                     mana yang lancar, mana yang tertahan.
 *   - LintasanWaktu : lima langkah satu edisi, jarak antar simpul sebanding
 *                     jumlah hari, lengkap dengan label & status resmi.
 *
 * Label & status resmi Puspresnas TIDAK diterjemahkan (istilah resmi yang
 * dicocokkan pembaca dengan laman pengajuan kurasi).
 */

const NADA_TAHAP = (t: Tahap) => (t === "curated" ? "selesai" : t === "preparing" ? "belum" : "berjalan");
const hariTeks = (n: number, en: boolean) => (en ? `${n} day${n === 1 ? "" : "s"}` : `${n} hari`);

/* ── Rapor seri ───────────────────────────────────────────────────── */

function Meteran({ skor, locale }: { skor: number; locale: Locale }) {
  const busur = "M 10 62 A 52 52 0 0 1 114 62";
  return (
    <svg viewBox="0 0 124 70" className="meteran-skor" role="img" aria-label={formatSkor(skor, locale)}>
      <path d={busur} pathLength={100} className="meteran-alas" />
      <path d={busur} pathLength={100} className="meteran-isi" style={{ strokeDasharray: `${Math.min(100, skor)} 100` }} />
      <text x="62" y="58" textAnchor="middle" className="meteran-angka">{formatSkor(skor, locale)}</text>
    </svg>
  );
}

function Tren({ titik, locale }: { titik: { tahun: string; skor: number }[]; locale: Locale }) {
  const L = 220, T = 84, px = 14, atas = 18, bawah = 20;
  const min = Math.min(...titik.map((t) => t.skor)), maks = Math.max(...titik.map((t) => t.skor));
  const rentang = Math.max(6, maks - min);
  const x = (i: number) => px + (i * (L - px * 2)) / Math.max(1, titik.length - 1);
  const y = (s: number) => atas + (1 - (s - (min - (rentang - (maks - min)) / 2)) / rentang) * (T - atas - bawah);
  const jalur = titik.map((t, i) => `${i ? "L" : "M"} ${x(i).toFixed(1)} ${y(t.skor).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${L} ${T}`} className="tren-skor" role="img"
      aria-label={titik.map((t) => `${t.tahun}: ${formatSkor(t.skor, locale)}`).join(", ")}>
      <line x1={px} x2={L - px} y1={T - bawah + 4} y2={T - bawah + 4} className="tren-dasar" />
      <path d={jalur} className="tren-garis" />
      {titik.map((t, i) => (
        <g key={t.tahun}>
          <circle cx={x(i)} cy={y(t.skor)} r={i === titik.length - 1 ? 5 : 4} className={i === titik.length - 1 ? "tren-titik-akhir" : "tren-titik"}>
            <title>{`${t.tahun}: ${formatSkor(t.skor, locale)}`}</title>
          </circle>
          <text x={x(i)} y={y(t.skor) - 9} textAnchor="middle" className="tren-nilai">{formatSkor(t.skor, locale)}</text>
          <text x={x(i)} y={T - 4} textAnchor="middle" className="tren-tahun">{t.tahun}</text>
        </g>
      ))}
    </svg>
  );
}

export function RaporSeri({ p, locale }: { p: ProfilSeri; locale: Locale }) {
  const en = locale === "en";
  const berskor = p.jejak.filter((j): j is typeof j & { skor: number } => !!j.skor);
  const ubin: { kunci: string; judul: string; isi: ReactNode; ket?: string }[] = [];

  if (p.terbaik?.bintang) ubin.push({
    kunci: "bintang", judul: en ? "Best rating" : "Bintang terbaik",
    isi: <DeretBintang n={p.terbaik.bintang} ukuran="h-7 w-7" label={en ? `${p.terbaik.bintang} of 5 stars` : `${p.terbaik.bintang} dari 5 bintang`} />,
    ket: en ? `Edition ${p.terbaik.tahun}` : `Edisi ${p.terbaik.tahun}`,
  });
  if (p.skorTerakhir?.skor) ubin.push({
    kunci: "skor", judul: en ? "Latest score" : "Skor terakhir",
    isi: <Meteran skor={p.skorTerakhir.skor} locale={locale} />,
    ket: en ? `Puspresnas · ${p.skorTerakhir.tahun} · out of 100` : `Puspresnas · ${p.skorTerakhir.tahun} · dari 100`,
  });
  if (berskor.length >= 2) ubin.push({
    kunci: "tren", judul: en ? "Score trend" : "Tren skor",
    isi: <Tren titik={berskor} locale={locale} />,
  });
  if (p.terkurasi > 0) ubin.push({
    kunci: "jejak", judul: en ? "Track record" : "Rekam jejak",
    isi: <span className="ubin-angka tnum">{p.terkurasi}<small>{en ? " editions" : " edisi"}</small></span>,
    ket: p.beruntun > 1
      ? (en ? `curated ${p.beruntun} years in a row, to ${p.akhirRuntun}` : `terkurasi ${p.beruntun} tahun beruntun hingga ${p.akhirRuntun}`)
      : (en ? "curated by Puspresnas" : "terkurasi Puspresnas"),
  });
  if (p.rataLama) ubin.push({
    kunci: "lama", judul: en ? "Average process" : "Rata-rata proses",
    isi: <span className="ubin-angka tnum">{p.rataLama}<small>{en ? " days" : " hari"}</small></span>,
    ket: en ? "from event proposal to result" : "dari usul ajang sampai hasil",
  });
  if (ubin.length === 0) return null;

  return (
    <ul className="rapor-seri muncul-anak">
      {ubin.map((u) => (
        <li key={u.kunci} className="kartu rapor-seri-ubin" data-ubin={u.kunci}>
          <p className="text-[12.5px] font-bold text-[var(--ink-muted)]">{u.judul}</p>
          <div className="rapor-seri-isi">{u.isi}</div>
          {u.ket && <p className="text-[12.5px] leading-snug text-[var(--ink-faint)]">{u.ket}</p>}
        </li>
      ))}
    </ul>
  );
}

/* ── Peta lintasan (semua edisi satu seri) ─────────────────────────── */

export function PetaLintasan({ s, locale, status }: {
  s: SeriKurasi; locale: Locale;
  /** Status edisi untuk filter `status` + kata cari (kunci & label dua bahasa). */
  status: (e: EdisiKurasi) => { kunci: string; id: string; en: string };
}) {
  const en = locale === "en";
  const edisi = [...s.edisi].sort((a, b) => b.tahun.localeCompare(a.tahun));
  return (
    <div className="peta-lintasan">
      <div className="peta-kepala" aria-hidden>
        <span>{en ? "Edition" : "Edisi"}</span>
        <span className="peta-kepala-langkah">
          {LANGKAH.map((l) => (
            <span key={l.kunci}><IkonGaris nama={l.ikon} className="h-4 w-4" />{l[locale]}</span>
          ))}
        </span>
        <span>{en ? "Result" : "Hasil"}</span>
      </div>
      <ol className="flex flex-col gap-3">
        {edisi.map((e) => {
          const tahap = tahapEdisi(e);
          const { bintang, skor } = hasilEdisi(e);
          const w = waktuEdisi(e);
          const st = status(e);
          const akhir = [...e.isi].reverse().find(tercatat);
          return (
            <li key={e.tahun}
              data-item=""
              data-cari={indeksCari(
                e.tahun, `${s.akronim} ${e.tahun}`, s.nama, en ? `Edition ${e.tahun}` : `Edisi ${e.tahun}`,
                e.isi.filter(tercatat).map((x) => [x.label, x.status, x.catatan]),
                st.id, st.en, LABEL_TAHAP[tahap].id, LABEL_TAHAP[tahap].en,
                bintang ? [`${bintang} bintang`, `${bintang} stars`] : null,
              )}
              data-f-year={nilaiSaring(e.tahun)}
              data-f-status={statusUrl(st.kunci)}
              data-f-stars={nilaiSaring(bintang ? String(bintang) : null)}>
              <Link href={`/curation/${s.slug}/${e.tahun}`} className="kartu baris-lintasan" data-tahap={tahap}>
                <span className="baris-tahun">
                  <span className="tnum font-serif text-[28px] leading-none text-[var(--ink)]">{e.tahun}</span>
                  <span className="baris-tahap" data-nada={NADA_TAHAP(tahap)}>{LABEL_TAHAP[tahap][locale]}</span>
                </span>
                <ol className="baris-simpul">
                  {e.isi.map((k, i) => {
                    const ada = tercatat(k);
                    const nada = ada ? k.nada : "belum";
                    const jeda = w.jeda[i];
                    return (
                      <li key={k.langkah} className="simpul-sel" data-nada={nada}
                        title={`${k.label}${ada && k.status ? ` — ${k.status}` : ""}${k.terjadi_pada ? ` · ${tanggalKurasi(k.terjadi_pada, locale)}` : ""}`}>
                        {i > 0 && <span aria-hidden className="simpul-rel" data-nada={nada} />}
                        {i > 0 && jeda != null && jeda > 0 && <span aria-hidden className="simpul-jeda tnum">+{jeda}{en ? "d" : "h"}</span>}
                        <span aria-hidden className={`simpul-titik ${nada === "berjalan" ? "titik-elektron hidup" : ""}`} />
                        <span className="sr-only">{k.label}: {ada ? k.status ?? "" : en ? "not yet" : "belum"}</span>
                        {ada && k.terjadi_pada && <span aria-hidden className="simpul-tanggal tnum">{tanggalPendek(k.terjadi_pada, locale)}</span>}
                      </li>
                    );
                  })}
                </ol>
                <span className="baris-hasil">
                  {tahap === "curated" ? (
                    bintang ? (
                      <>
                        <DeretBintang n={bintang} ukuran="h-3.5 w-3.5" label={en ? `${bintang} stars` : `${bintang} bintang`} />
                        {skor && <span className="tnum font-serif text-[20px] leading-none text-[var(--ink)]">{formatSkor(skor, locale)}</span>}
                      </>
                    ) : (
                      <span className="text-[13px] font-bold text-[var(--ink)]">{akhir?.status ?? LABEL_TAHAP.curated[locale]}</span>
                    )
                  ) : tahap === "preparing" ? (
                    <span className="text-[13px] text-[var(--ink-muted)]">{en ? "Submission in preparation" : "Pengajuan disiapkan"}</span>
                  ) : (
                    <span className="text-[13px] font-bold text-[var(--ink)]">{akhir?.status ?? LABEL_TAHAP[tahap][locale]}</span>
                  )}
                  {w.total != null && w.total > 0 && (
                    <span className="text-[11.5px] text-[var(--ink-faint)]">
                      {tahap === "curated" ? (en ? `in ${hariTeks(w.total, en)}` : `dalam ${hariTeks(w.total, en)}`) : (en ? `${hariTeks(w.total, en)} so far` : `${hariTeks(w.total, en)} sejauh ini`)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ── Lintasan waktu satu edisi ─────────────────────────────────────── */

export function LintasanWaktu({ e, locale }: { e: EdisiKurasi; locale: Locale }) {
  const en = locale === "en";
  const w = waktuEdisi(e);
  return (
    <ol className="lintasan-waktu">
      {e.isi.map((k, i) => {
        const ada = tercatat(k);
        const nada = ada ? k.nada : "belum";
        const jeda = w.jeda[i];
        const l = LANGKAH[i] ?? LANGKAH[LANGKAH.length - 1];
        return (
          <li key={k.langkah} className="lw-langkah" data-nada={nada}
            style={{ "--hari": i === 0 ? 0 : Math.max(1, jeda ?? 6) } as CSSProperties}>
            {i > 0 && (
              <span className="lw-rel" data-nada={nada}>
                {jeda != null && <span className="lw-jeda tnum">{jeda === 0 ? (en ? "same day" : "hari sama") : `+${hariTeks(jeda, en)}`}</span>}
              </span>
            )}
            <span className="lw-simpul">
              <span aria-hidden className="lw-ikon"><IkonGaris nama={l.ikon} className="h-5 w-5" tebal={1.8} /></span>
              <span className="lw-teks">
                <span className="lw-nomor tnum">{en ? "Step" : "Langkah"} {i + 1}</span>
                <span className="lw-label">{k.label}</span>
                {ada ? (
                  <>
                    {k.status && <span className="lw-status" data-nada={nada}>{k.status}</span>}
                    {k.terjadi_pada && <span className="lw-tanggal tnum">{tanggalKurasi(k.terjadi_pada, locale)}</span>}
                    {k.bintang != null && k.bintang > 0 && (
                      <span className="mt-1 flex items-center gap-2">
                        <DeretBintang n={k.bintang} ukuran="h-3.5 w-3.5" label={en ? `${k.bintang} stars` : `${k.bintang} bintang`} />
                        {k.skor != null && k.skor > 0 && <span className="tnum text-[12.5px] font-bold text-[var(--ink)]">{formatSkor(k.skor, locale)}</span>}
                      </span>
                    )}
                    {k.catatan && <span className="lw-catatan">{k.catatan}</span>}
                  </>
                ) : (
                  <span className="lw-status" data-nada="belum">{en ? "Not started" : "Belum dijalani"}</span>
                )}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
