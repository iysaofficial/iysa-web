import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { Link, redirect } from "@/i18n/navigation";
import { KepalaPanel, LabelPanel, Elektron } from "@/components/ui";
import { PembacaNewsletter } from "@/components/newsletter-pembaca";
import { RakGeser } from "@/components/newsletter-klien";
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";
import {
  semuaTerbitan, sampulTerbitan, pdfTerbitan, labelTerbitan, menitBaca, ukuranPdf, teksUkuran, sampulKecil, type Terbitan,
} from "@/lib/newsletter";
import { judulNewsletter } from "@/lib/teks-event";
import { judul as kapitalJudul } from "@/lib/judul";
import { TEKS_NEWSLETTER } from "@/lib/teks-newsletter";

export const revalidate = 900;
/** Terbitan baru di dasbor tetap bisa dibuka sebelum build berikutnya. */
export const dynamicParams = true;

/* Dibuat saat dibuka (ISR), bukan di muka: prerender serentak saat build
   membuat panggilan API kadang gagal, dan pengalihan ke daftar ikut tersimpan
   di cache (Batch 3 2026, 2 Des). */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const issue = (await semuaTerbitan()).terbitan.find((i) => i.slug === slug);
  if (!issue) return {};
  const t = await getTranslations({ locale, namespace: "newsletter" });
  const judul = judulNewsletter(issue, locale);
  const label = labelTerbitan(issue, locale);
  return pageMetadata({
    locale, path: `/newsletter/${issue.slug}`, title: judul,
    description: locale === "id" ? `${label} — terbitan newsletter IYSA. ${t("lead")}` : `${label} — IYSA newsletter issue. ${t("lead")}`,
    og: { eyebrow: "Newsletter", heading: judul, meta: label }, type: "article",
  });
}

const BAHASA: Record<string, Record<Locale, string>> = {
  en: { id: "Inggris", en: "English" },
  id: { id: "Indonesia", en: "Indonesian" },
  "id-en": { id: "Indonesia & Inggris", en: "Indonesian & English" },
};

/**
 * Ruang baca satu terbitan (2026-12-02, dirombak) — tiga seksi:
 *
 *   1. SAMPUL     : kepala navy dengan sampul berdiri, posisi terbitan di
 *                   arsip ("ke-12 dari 45"), halaman, lama baca, bahasa,
 *                   ajakan mulai membaca + unduh berukuran berkas.
 *   2. RUANG BACA : components/newsletter-pembaca — flipbook 3D (pdf.js +
 *                   page-flip) dengan bilah alat menempel, layar penuh,
 *                   pintasan; jatuh ke penampil biasa bila PDF gagal.
 *   3. SELESAI    : dua kartu tetangga bersampul (lebih lama / lebih baru)
 *                   + rak terbitan lain di tahun yang sama.
 */
export default async function IssuePage({ params }: { params: Promise<{ locale: Locale; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const { terbitan, sumber } = await semuaTerbitan();
  const idx = terbitan.findIndex((i) => i.slug === slug);
  /* Alamat terbitan lama yang tidak ada lagi (mis. Jan–Apr 2022 tanpa PDF) → daftar. */
  if (idx < 0) {
    /* Data dasbor gagal dimuat → jangan simpan pengalihan di cache; lempar
       galat supaya ISR mencoba lagi pada kunjungan berikutnya. */
    if (sumber === "lama") throw new Error("Data newsletter dasbor tidak termuat");
    redirect({ href: "/newsletter", locale });
  }
  const issue = terbitan[idx];
  const lebihBaru = idx > 0 ? terbitan[idx - 1] : null;
  const lebihLama = idx < terbitan.length - 1 ? terbitan[idx + 1] : null;

  const t = await getTranslations("newsletter");
  const tk = TEKS_NEWSLETTER[locale];
  const sampulAsli = sampulTerbitan(issue);
  const judul = judulNewsletter(issue, locale);
  const label = labelTerbitan(issue, locale);
  const pdf = pdfTerbitan(issue);
  const ukuran = teksUkuran(await ukuranPdf(pdf.unduh));
  const bahasa = issue.bahasa ? BAHASA[issue.bahasa]?.[locale] ?? issue.bahasa : null;
  const menit = menitBaca(issue.halaman);
  /* Nomor urut dari yang tertua: terbitan pertama = ke-1. */
  const nomor = terbitan.length - idx;
  const setahun = terbitan.filter((i) => i.year === issue.year);
  const tetangga = (i: Terbitan | null) => (i ? { slug: i.slug, label: labelTerbitan(i, locale) } : null);

  const meta = [
    tk.ke(nomor, terbitan.length),
    issue.halaman ? tk.halPanjang(issue.halaman) : null,
    menit ? tk.menit(menit) : null,
    bahasa ? `${tk.bahasa}: ${bahasa}` : null,
  ].filter(Boolean) as string[];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd([
        { name: "IYSA", path: "/" }, { name: t("title"), path: "/newsletter" }, { name: judul, path: `/newsletter/${issue.slug}` },
      ], locale)) }} />

      <KepalaPanel judul={label} jejak={[{ label: t("title"), href: "/newsletter" }]}>
        <div className="nl-kepala-baca">
          <span className="nl-kepala-sampul rise">
            {sampulAsli && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sampulKecil(sampulAsli, 640)!} alt={kapitalJudul(judul)} fetchPriority="high" width={640} height={853} />
            )}
          </span>
          <div className="min-w-0">
            <LabelPanel>{label}</LabelPanel>
            <h1 className="rise mt-3 font-serif text-[clamp(1.5rem,1.05rem+2.2vw,2.6rem)] leading-[1.1] text-white">{kapitalJudul(judul)}</h1>
            <ul className="nl-meta rise">
              {meta.map((m) => <li key={m}>{m}</li>)}
            </ul>
            <div className="rise mt-5 flex flex-wrap gap-2.5">
              <a href="#read" className="tombol tombol-koral">{tk.mulaiBaca}<span aria-hidden className="elektron"><span>↓</span></span></a>
              {pdf.unduh && (
                <a href={pdf.unduh} target="_blank" rel="noopener noreferrer" className="tombol tombol-garis-terang">
                  {tk.unduh}{ukuran ? <span className="font-normal opacity-80">· {ukuran}</span> : null}<Elektron keLuar />
                </a>
              )}
            </div>
          </div>
        </div>
      </KepalaPanel>

      <div className="shell pt-8 pb-12 md:pt-10 md:pb-16">
        <PembacaNewsletter key={issue.slug} locale={locale}
          slug={issue.slug} label={label} judul={kapitalJudul(judul)}
          sampul={sampulKecil(sampulAsli, 640)} sematan={pdf.sematan} unduh={pdf.unduh} ukuran={ukuran}
          pdfBuku={issue.pdfUrl ? `/api/newsletter/pdf/${issue.slug}` : null}
          halaman={issue.halaman ?? null} lebihLama={tetangga(lebihLama)} lebihBaru={tetangga(lebihBaru)} />
      </div>

      {/* ── Selesai membaca ── */}
      <section className="border-t border-[var(--line)] bg-[var(--bg-sunk)] [--latar-lekuk:var(--bg-sunk)]">
        <div className="shell py-14 md:py-20">
          <h2 className="font-serif text-title text-[var(--ink)]">{kapitalJudul(tk.selesai)}</h2>
          <p className="mt-2 text-[14.5px] text-[var(--ink-muted)]">{tk.selesaiLead}</p>

          <nav className="mt-7 grid gap-4 sm:grid-cols-2 lg:gap-5" aria-label={tk.semua}>
            {[{ i: lebihLama, arah: tk.sebelumnya, kiri: true }, { i: lebihBaru, arah: tk.berikutnya, kiri: false }].map(({ i, arah, kiri }) =>
              i ? (
                <Link key={i.slug} href={`/newsletter/${i.slug}#read`} className="kartu nl-tetangga">
                  <span className="nl-tetangga-sampul">
                    {sampulTerbitan(i) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={sampulKecil(sampulTerbitan(i), 320)!} alt="" loading="lazy" width={320} height={427} className="media-kartu" />
                    )}
                  </span>
                  <span className="jarak-lekuk min-w-0 py-1">
                    <span className="block text-[12px] font-semibold tracking-wide text-[var(--teal)] uppercase">{kiri ? "← " : ""}{arah}{kiri ? "" : " →"}</span>
                    <span className="mt-1.5 block font-serif text-[19px] leading-snug text-[var(--ink)]">{kapitalJudul(labelTerbitan(i, locale))}</span>
                    {i.halaman ? <span className="mt-1 block text-[13px] text-[var(--ink-faint)]">{tk.halPanjang(i.halaman)} · {tk.menit(menitBaca(i.halaman)!)}</span> : null}
                  </span>
                </Link>
              ) : (
                <Link key={arah} href="/newsletter" className="kartu nl-tetangga nl-tetangga-semua">
                  <span className="jarak-lekuk py-1">
                    <span className="block text-[12px] font-semibold tracking-wide text-[var(--teal)] uppercase">{arah}</span>
                    <span className="mt-1.5 block font-serif text-[19px] leading-snug text-[var(--ink)]">{kapitalJudul(tk.semua)}</span>
                  </span>
                </Link>
              ),
            )}
          </nav>

          {setahun.length > 1 && (
            <div className="mt-12">
              <div className="mb-4 flex items-end justify-between gap-4">
                <h3 className="font-serif text-[21px] text-[var(--ink)]">{kapitalJudul(tk.lainTahun(issue.year))}</h3>
                <Link href={`/newsletter?year=${issue.year}`} className="tautan-elektron text-[14px]">{tk.semua}<Elektron /></Link>
              </div>
              <RakGeser label={{ kiri: tk.geserKiri, kanan: tk.geserKanan }}>
                <ul className="nl-rak-isi nl-rak-kecil">
                  {setahun.map((i) => {
                    const kini = i.slug === issue.slug;
                    const s = sampulTerbitan(i);
                    return (
                      <li key={i.slug}>
                        <Link href={`/newsletter/${i.slug}#read`} className="nl-sampul-tautan" aria-current={kini ? "page" : undefined}
                          data-kini={kini ? tk.sedangDibaca : undefined}>
                          <span className="nl-sampul">
                            {s && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={sampulKecil(s, 320)!} alt="" loading="lazy" width={320} height={427} />
                            )}
                          </span>
                          <span className="nl-sampul-label">
                            {i.batch ? `Batch ${i.batch}` : i.month ? tk.bulanSingkat[i.month - 1] : labelTerbitan(i, locale)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </RakGeser>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
