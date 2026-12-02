import type { CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { SeriKurasi } from "@/lib/kurasi";
import { LABEL_TAHAP, LANGKAH, formatSkor, papanSiklus, raporKurasi, type Tahap } from "@/lib/kurasi-olah";
import { DeretBintang, IkonGaris, LogoSeri } from "./kurasi-dasar";
import { OrbitHias } from "./orbit-hias";
import { TautanSaring } from "./penyaring-daftar";
import type { NamaIkon } from "@/content/ikon-lucide";
import { judul } from "@/lib/judul";

/**
 * Ringkasan di atas daftar kurasi (2026-12-01), dua konsep berbeda:
 *
 *   1. PAPAN SIKLUS — lintasan tujuh stasiun (persiapan → lima langkah
 *      Puspresnas → terkurasi). Tiap stasiun memuat jumlah ajang yang sedang
 *      berada di sana + tumpukan logonya, jadi sekali lihat terbaca "siklus
 *      2026 sudah sejauh mana". Stasiun berisi adalah tautan `?step=…` ke
 *      daftar di bawahnya (filter `step` PenyaringDaftar).
 *
 *   2. RAPOR — podium tiga skor tertinggi, sebaran bintang, dan jumlah edisi
 *      terkurasi per tahun. Bukan kartu-kartu yang sama, melainkan grafik.
 *
 * Keduanya diberi `.ringkas-kurasi`: begitu pengunjung mencari/menyaring,
 * CSS menyembunyikannya supaya hasil saringan langsung terlihat.
 */

const IKON_TAHAP: Record<Tahap, NamaIkon> = {
  preparing: "hourglass",
  "1": LANGKAH[0].ikon,
  "2": LANGKAH[1].ikon,
  "3": LANGKAH[2].ikon,
  "4": LANGKAH[3].ikon,
  "5": LANGKAH[4].ikon,
  curated: "badge-check",
};

export function PapanSiklus({ seri, locale }: { seri: SeriKurasi[]; locale: Locale }) {
  const en = locale === "en";
  const { tahun, stasiun, ikut, luar } = papanSiklus(seri);
  if (!tahun || ikut === 0) return null;
  const selesai = stasiun.find((s) => s.tahap === "curated")!.seri.length;
  const berjalan = stasiun.filter((s) => /^[1-5]$/.test(s.tahap)).reduce((a, s) => a + s.seri.length, 0);
  const persen = Math.round((selesai / ikut) * 100);

  return (
    <section className="ringkas-kurasi shell pt-12 md:pt-16" aria-labelledby="judul-siklus">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <p className="eyebrow">{en ? "Current cycle" : "Siklus berjalan"}</p>
          <h2 id="judul-siklus" className="mt-2 font-serif text-title text-[var(--ink)]">
            {en ? `Curation cycle ${tahun}` : `Siklus kurasi ${tahun}`}
          </h2>
          <p className="mt-2 max-w-[58ch] text-[14.5px] text-[var(--ink-muted)]">
            {en
              ? `Where each of ${ikut} IYSA competitions stands in the five Puspresnas steps.`
              : `Posisi ${ikut} ajang IYSA dalam lima langkah pengajuan ke Puspresnas.`}
          </p>
        </div>
        <div className="capaian-siklus" style={{ "--persen": `${persen}%` } as CSSProperties}>
          <div className="flex items-baseline justify-between gap-6">
            <span className="tnum font-serif text-[30px] leading-none text-[var(--ink)]">{persen}%</span>
            <span className="text-right text-[12.5px] leading-snug text-[var(--ink-muted)]">
              {en ? `${selesai} of ${ikut} curated` : `${selesai} dari ${ikut} terkurasi`}
              {berjalan > 0 && <><br />{en ? `${berjalan} in progress` : `${berjalan} sedang berproses`}</>}
            </span>
          </div>
          <span aria-hidden className="capaian-jalur"><span /></span>
        </div>
      </div>

      <ol className="papan-siklus mt-8">
        {stasiun.map((st, i) => {
          const n = st.seri.length;
          const label = LABEL_TAHAP[st.tahap][locale];
          const sub = st.tahap === "preparing" ? (en ? "Not yet submitted" : "Belum diajukan")
            : st.tahap === "curated" ? (en ? "All five steps done" : "Lima langkah tuntas")
            : (en ? `Step ${st.tahap} of 5` : `Langkah ${st.tahap} dari 5`);
          const isi = (
            <>
              <span className="stasiun-angka tnum">
                {n}
                {n > 0 && /^[1-5]$/.test(st.tahap) && <span aria-hidden className="titik-elektron hidup ml-1.5 align-middle text-[var(--coral)]" />}
              </span>
              <span className="stasiun-simpul"><IkonGaris nama={IKON_TAHAP[st.tahap]} className="h-[22px] w-[22px]" tebal={1.8} /></span>
              <span className="stasiun-teks">
                <span className="stasiun-label">{label}</span>
                <span className="stasiun-sub">{sub}</span>
              </span>
              {n > 0 && (
                <span className="stasiun-wajah" aria-hidden>
                  {st.seri.slice(0, 4).map((s, j) => (
                    <span key={s.slug} style={{ "--j": j } as CSSProperties} className="wajah-slot">
                      <LogoSeri logo={s.logo} akronim={s.akronim} ukuran={34} className="wajah" />
                    </span>
                  ))}
                  {n > 4 && <span className="wajah-lebih tnum">+{n - 4}</span>}
                </span>
              )}
            </>
          );
          return (
            <li key={st.tahap} className="stasiun" data-tahap={st.tahap} data-kosong={n === 0 ? "" : undefined}
              style={{ "--i": i } as CSSProperties}>
              {n > 0 ? (
                <TautanSaring kunci="step" nilai={st.tahap} ke="all-events" className="stasiun-isi"
                  aria-label={`${label}: ${n} ${en ? "competitions" : "ajang"} — ${st.seri.map((s) => s.akronim).join(", ")}`}>
                  {isi}
                </TautanSaring>
              ) : (
                <div className="stasiun-isi">{isi}</div>
              )}
            </li>
          );
        })}
      </ol>
      {luar > 0 && (
        <p className="mt-4 text-[12.5px] text-[var(--ink-faint)]">
          {en ? `${luar} more competitions have no ${tahun} edition yet.` : `${luar} ajang lain belum punya edisi ${tahun}.`}
        </p>
      )}
    </section>
  );
}

export function RaporKurasi({ seri, locale }: { seri: SeriKurasi[]; locale: Locale }) {
  const en = locale === "en";
  const r = raporKurasi(seri);
  if (r.jumlahTerkurasi === 0) return null;
  const maksBintang = Math.max(...r.sebaran.map((x) => x.jumlah), 1);
  const maksTahun = Math.max(...r.perTahun.map((x) => x.jumlah), 1);
  /* Podium dibaca kiri → kanan sebagai 2 · 1 · 3. */
  const podium = r.podium.length === 3 ? [r.podium[1], r.podium[0], r.podium[2]] : r.podium;
  const peringkat = (x: (typeof r.podium)[number]) => r.podium.indexOf(x) + 1;

  return (
    <section className="ringkas-kurasi rapor-kurasi relative isolate mt-12 overflow-hidden border-y border-[var(--line)] bg-[var(--bg-sunk)] md:mt-16" aria-labelledby="judul-rapor">
      <OrbitHias ukuran={460} durasi={110} className="-right-40 -bottom-56 opacity-25" />
      <div className="shell py-12 md:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{en ? "Puspresnas results" : "Hasil Puspresnas"}</p>
            <h2 id="judul-rapor" className="mt-2 font-serif text-title text-[var(--ink)]">{judul(en ? "Curation report" : "Rapor kurasi")}</h2>
          </div>
          <dl className="flex gap-8">
            {[
              { n: r.jumlahTerkurasi, l: en ? "editions curated" : "edisi terkurasi" },
              { n: r.seriTerkurasi, l: en ? "competitions" : "ajang" },
              { n: r.tahunAwal, l: en ? "since" : "sejak" },
            ].map((x) => (
              <div key={x.l} className="flex flex-col-reverse">
                <dt className="text-[12px] text-[var(--ink-faint)]">{x.l}</dt>
                <dd className="tnum font-serif text-[26px] leading-none text-[var(--ink)]">{x.n}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Podium */}
          {podium.length > 0 && (
            <div className="kartu rapor-podium p-6 lg:col-span-6">
              <h3 className="font-sans text-[13px] font-bold text-[var(--ink)]">{en ? "Highest scores" : "Skor tertinggi"}</h3>
              <p className="text-[12.5px] text-[var(--ink-faint)]">{en ? "Best edition of each competition" : "Edisi terbaik tiap ajang"}</p>
              <ol className="podium mt-5">
                {podium.map((x) => {
                  const p = peringkat(x);
                  return (
                    <li key={x.s.slug} className="podium-kolom" data-peringkat={p}>
                      <Link href={`/curation/${x.s.slug}`} className="podium-tautan group">
                        <span className="podium-logo"><LogoSeri logo={x.s.logo} akronim={x.s.akronim} ukuran={p === 1 ? 64 : 52} /></span>
                        <span className="mt-2 block text-center font-sans text-[12.5px] font-bold text-[var(--ink)] group-hover:text-[var(--teal)]">
                          {x.s.akronim} <span className="tnum font-normal text-[var(--ink-faint)]">{x.e.tahun}</span>
                        </span>
                        {x.bintang && <span className="mt-1 flex justify-center"><DeretBintang n={x.bintang} ukuran="h-3 w-3" label={en ? `${x.bintang} stars` : `${x.bintang} bintang`} /></span>}
                        <span className="podium-alas">
                          <span aria-hidden className="podium-nomor">{p}</span>
                          <span className="tnum podium-skor">{x.skor ? formatSkor(x.skor, locale) : "—"}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Sebaran bintang */}
          <div className="kartu p-6 lg:col-span-3">
            <h3 className="font-sans text-[13px] font-bold text-[var(--ink)]">{en ? "Star ratings" : "Sebaran bintang"}</h3>
            <p className="text-[12.5px] text-[var(--ink-faint)]">
              {en ? `${r.jumlahBerbintang} rated editions · scale 1–5` : `${r.jumlahBerbintang} edisi bernilai · skala 1–5`}
            </p>
            <ul className="mt-5 flex flex-col gap-3.5">
              {r.sebaran.map((x) => (
                <li key={x.bintang} className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
                  <DeretBintang n={x.bintang} ukuran="h-3 w-3" label={en ? `${x.bintang} stars` : `${x.bintang} bintang`} />
                  <span aria-hidden className="batang-datar"><span style={{ "--isi": x.jumlah / maksBintang } as CSSProperties} /></span>
                  <span className="tnum w-6 text-right text-[13px] font-bold text-[var(--ink)]">{x.jumlah}</span>
                </li>
              ))}
            </ul>
            {r.rataSkor != null && (
              <p className="mt-6 flex items-baseline justify-between border-t border-[var(--line)] pt-4">
                <span className="text-[12.5px] text-[var(--ink-muted)]">{en ? "Average score" : "Rata-rata skor"}</span>
                <span className="tnum font-serif text-[24px] leading-none text-[var(--ink)]">{formatSkor(r.rataSkor, locale)}</span>
              </p>
            )}
          </div>

          {/* Edisi terkurasi per tahun */}
          <div className="kartu p-6 lg:col-span-3">
            <h3 className="font-sans text-[13px] font-bold text-[var(--ink)]">{en ? "Curated per year" : "Terkurasi per tahun"}</h3>
            <p className="text-[12.5px] text-[var(--ink-faint)]">{en ? "Editions completing all five steps" : "Edisi yang tuntas lima langkah"}</p>
            <ol className="kurasi-kolom mt-5" aria-label={r.perTahun.map((x) => `${x.tahun}: ${x.jumlah}`).join(", ")}>
              {r.perTahun.map((x, i) => (
                <li key={x.tahun} className="kurasi-kolom-item" title={`${x.tahun}: ${x.jumlah}`}
                  data-terakhir={i === r.perTahun.length - 1 ? "" : undefined}>
                  <span className="tnum kurasi-kolom-nilai">{x.jumlah}</span>
                  <span aria-hidden className="kurasi-kolom-batang" style={{ "--isi": x.jumlah / maksTahun } as CSSProperties} />
                  <span className="tnum kurasi-kolom-label">’{x.tahun.slice(2)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
