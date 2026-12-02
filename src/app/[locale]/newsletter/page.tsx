import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { KepalaPanel, LabelPanel, Elektron } from "@/components/ui";
import { OrbitHias } from "@/components/orbit-hias";
import { SubscribeForm } from "@/components/subscribe-form";
import { PenyaringDaftar, type GrupSaring } from "@/components/penyaring-daftar";
import { JejakDaftar } from "@/components/newsletter-klien";
import { NewsletterRak, type KartuTerbitan } from "@/components/newsletter-daftar";
import { pageMetadata } from "@/lib/seo";
import {
  semuaTerbitan, sampulTerbitan, labelTerbitan, pdfTerbitan, menitBaca, ukuranPdf, teksUkuran, sampulKecil,
} from "@/lib/newsletter";
import { judulNewsletter } from "@/lib/teks-event";
import { indeksCari } from "@/lib/indeks-cari";
import { opsiTahun } from "@/lib/atribut-saring";
import { judul } from "@/lib/judul";
import { TEKS_NEWSLETTER } from "@/lib/teks-newsletter";

export const revalidate = 900;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "newsletter" });
  const { terbitan } = await semuaTerbitan();
  return pageMetadata({ locale, path: "/newsletter", title: t("title"), description: t("lead"),
    og: { eyebrow: "IYSA", heading: t("title"), meta: t("count", { count: terbitan.length }) } });
}

const LABEL_JENIS: Record<string, { id: string; en: string }> = {
  monthly: { id: "Bulanan", en: "Monthly" },
  batch: { id: "Edisi batch", en: "Batch edition" },
  other: { id: "Lainnya", en: "Other" },
};
const LABEL_BAHASA: Record<string, { id: string; en: string }> = {
  id: { id: "Bahasa Indonesia", en: "Indonesian" },
  en: { id: "Bahasa Inggris", en: "English" },
};

/**
 * Newsletter IYSA (2026-12-02, dirombak) — tiga seksi, tiga konsep:
 *
 *   1. MEJA DEPAN  : kepala navy = terbitan terbaru. Tumpukan tiga sampul
 *                    terbaru (yang paling depan bisa diklik), angka arsip
 *                    yang diolah (terbitan, halaman, tahun), ajakan baca +
 *                    unduh berukuran berkas, dan kapsul "Lanjutkan membaca"
 *                    dari jejak baca pengunjung (localStorage).
 *   2. RAK ARSIP   : satu rak majalah per tahun (components/newsletter-daftar).
 *                    Cari + Filter standar menempel di dok kepala.
 *   3. LANGGANAN   : panel biru berorbit dengan sampul mini & tiga janji.
 */
export default async function NewsletterIndex({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("newsletter");
  const tk = TEKS_NEWSLETTER[locale];
  const { terbitan } = await semuaTerbitan();

  const kartu: KartuTerbitan[] = terbitan.map((i) => ({
    slug: i.slug,
    judul: judulNewsletter(i, locale),
    label: labelTerbitan(i, locale),
    tahun: i.year,
    bulan: i.month,
    batch: i.batch,
    sampul: sampulKecil(sampulTerbitan(i), 320),
    halaman: i.halaman ?? null,
    jenis: i.kind,
    /* "id-en" → dua bahasa sekaligus. */
    bahasa: (i.bahasa ?? "").toLowerCase().split(/[^a-z]+/).filter((b) => b === "id" || b === "en"),
    /* Judul & label dalam kedua bahasa: pengunjung boleh mengetik "Maret"
       maupun "March", "batch 2" maupun "edisi batch". */
    cari: indeksCari(
      i.title, i.slug.replace(/-/g, " "), i.year,
      judulNewsletter(i, "id"), judulNewsletter(i, "en"),
      labelTerbitan(i, "id"), labelTerbitan(i, "en"),
      i.batch && [`batch ${i.batch}`, "edisi batch", "batch edition"],
      i.kind === "monthly" && ["bulanan", "monthly"],
      i.bahasa, i.bahasa?.includes("en") && ["english", "inggris"], i.bahasa?.includes("id") && ["indonesia", "indonesian"],
      i.halaman && [`${i.halaman} halaman`, `${i.halaman} pages`],
      "newsletter", "iysa",
    ),
  }));

  const ada = (kunci: "jenis" | "bahasa", nilai: string) =>
    kartu.some((k) => (kunci === "jenis" ? k.jenis === nilai : k.bahasa.includes(nilai)));
  const grup: GrupSaring[] = [
    { kunci: "year", label: t("year"), opsi: opsiTahun(...kartu.map((k) => k.tahun)) },
    { kunci: "type", label: locale === "en" ? "Type" : "Jenis",
      opsi: Object.entries(LABEL_JENIS).filter(([k]) => ada("jenis", k)).map(([k, v]) => ({ nilai: k, label: v[locale] })) },
    { kunci: "language", label: locale === "en" ? "Language" : "Bahasa",
      opsi: Object.entries(LABEL_BAHASA).filter(([k]) => ada("bahasa", k)).map(([k, v]) => ({ nilai: k, label: v[locale] })) },
  ].filter((g) => g.opsi.length > 1);

  /* ── Angka arsip yang diolah ── */
  const utama = terbitan[0];
  const totalHalaman = terbitan.reduce((s, i) => s + (i.halaman ?? 0), 0);
  const tahunSemua = [...new Set(terbitan.map((i) => i.year))];
  const tahunAwal = Math.min(...tahunSemua);
  const angka = [
    { nilai: terbitan.length, label: tk.terbitan },
    { nilai: totalHalaman.toLocaleString(locale === "en" ? "en-GB" : "id-ID"), label: tk.halaman },
    { nilai: tahunSemua.length, label: tk.tahun },
  ];
  const pdfUtama = utama ? pdfTerbitan(utama) : null;
  const ukuranUtama = teksUkuran(await ukuranPdf(pdfUtama?.unduh ?? null));
  const tumpukan = terbitan.slice(0, 3).map((i) => sampulKecil(sampulTerbitan(i), 640));

  return (
    <>
      <KepalaPanel judul={t("title")}
        bawah={<PenyaringDaftar wadah="daftar-newsletter" grup={grup} placeholder={locale === "en" ? "Search issue, month, year, batch…" : "Cari terbitan, bulan, tahun, batch…"} />}>
        <div className="nl-meja">
          <div className="nl-meja-teks">
            <LabelPanel>{tk.sejak(tahunAwal)}</LabelPanel>
            <h1 className="rise mt-3 font-serif text-display text-white">{judul(t("title"))}</h1>
            <p className="rise mt-3 max-w-[52ch] text-[15px] leading-relaxed text-[var(--ink-muted)]">{tk.leadHero}</p>
            <dl className="nl-angka rise">
              {angka.map((a) => (
                <div key={a.label}>
                  <dt>{a.label}</dt>
                  <dd className="tnum">{a.nilai}</dd>
                </div>
              ))}
            </dl>
          </div>

          {utama && (
            <div className="nl-meja-terbaru relative isolate">
              <OrbitHias ukuran={420} durasi={120} nada="terang" className="-top-24 -left-28 opacity-25 max-md:hidden" />
              <Link href={`/newsletter/${utama.slug}#read`} className="nl-tumpukan" aria-label={`${tk.bacaSekarang}: ${judul(judulNewsletter(utama, locale))}`}>
                {tumpukan.map((src, i) => (
                  <span key={i} className="nl-tumpukan-lembar" data-urutan={i}>
                    {src && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt="" fetchPriority={i === 0 ? "high" : "low"} width={640} height={853} />
                    )}
                  </span>
                )).reverse()}
              </Link>

              <div className="nl-terbaru-info">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#7fe0d6] uppercase">{tk.terbaru}</p>
                <h2 className="mt-1.5 font-serif text-[22px] leading-tight text-white md:text-[26px]">
                  {judul(labelTerbitan(utama, locale))}
                </h2>
                <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-[var(--ink-muted)]">
                  {utama.halaman ? <span>{tk.halPanjang(utama.halaman)}</span> : null}
                  {menitBaca(utama.halaman) ? <span>{tk.menit(menitBaca(utama.halaman)!)}</span> : null}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Link href={`/newsletter/${utama.slug}#read`} className="tombol tombol-koral">
                    {tk.bacaSekarang}<Elektron />
                  </Link>
                  {pdfUtama?.unduh && (
                    <a href={pdfUtama.unduh} target="_blank" rel="noopener noreferrer" className="tombol tombol-garis-terang">
                      {tk.unduh}{ukuranUtama ? <span className="font-normal opacity-80">· {ukuranUtama}</span> : null}<Elektron keLuar />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </KepalaPanel>

      {/* ── Rak arsip ── */}
      <section className="shell pt-16 pb-14 md:pt-20 md:pb-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h2 className="font-serif text-title text-[var(--ink)]">{judul(tk.arsip)}</h2>
            <p className="mt-2 max-w-[56ch] text-[14.5px] text-[var(--ink-muted)]">{tk.arsipLead}</p>
          </div>
          <JejakDaftar wadah="daftar-newsletter" teks={{ lanjutkan: tk.lanjutkan, sudahDibaca: tk.sudahDibaca }} />
        </div>
        <NewsletterRak terbitan={kartu} teks={tk} wadah="daftar-newsletter" />
      </section>

      {/* ── Langganan ── */}
      <section id="subscribe" className="pb-16 md:pb-24">
        <div className="wadah-panel">
          <div className="panel-orbit tema-biru nl-langganan">
            <OrbitHias ukuran={460} durasi={110} nada="terang" className="-right-40 -bottom-56 opacity-30" />
            <div className="relative">
              <p className="eyebrow">{t("subscribeEyebrow")}</p>
              <h2 className="mt-2 font-serif text-title text-white">{judul(tk.langgananJudul)}</h2>
              <p className="mt-2 max-w-[44ch] text-[15px] text-[var(--ink-muted)]">{tk.langgananLead}</p>
              <ul className="mt-5 flex flex-col gap-2 text-[14px]">
                {tk.langgananPoin.map((p) => (
                  <li key={p} className="flex items-center gap-2.5">
                    <span aria-hidden className="grid size-5 place-items-center rounded-full bg-white/15 text-[11px]">✓</span>{p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="nl-langganan-form relative">
              <div className="nl-langganan-sampul" aria-hidden>
                {kartu.slice(0, 4).map((k) => k.sampul && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k.slug} src={k.sampul} alt="" loading="lazy" width={320} height={427} />
                ))}
              </div>
              <SubscribeForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
