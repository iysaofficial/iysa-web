import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { LintasanWaktu } from "@/components/kurasi-lintasan";
import { DeretBintang, IkonGaris } from "@/components/kurasi-dasar";
import { PenyaringDaftar, KosongSaring, type GrupSaring } from "@/components/penyaring-daftar";
import { pageMetadata } from "@/lib/seo";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import { seriKurasiBySlug, berkasEdisi } from "@/lib/kurasi";
import { LABEL_TAHAP, butirTampil, formatSkor, hasilEdisi, tahapEdisi, waktuEdisi } from "@/lib/kurasi-olah";
import { judul } from "@/lib/judul";

export const revalidate = 900;

/**
 * Dokumen kurasi satu edisi (seksi `berkas_kurasi` dasbor) + lintasannya.
 * Tidak dirender di muka: ±200 edisi berarti ±200 panggilan API saat build.
 * Halaman dibuat saat pertama dibuka, lalu disimpan 15 menit (ISR).
 *
 * Tata letak (2026-12-01): lintasan waktu lima langkah yang jaraknya
 * sebanding jumlah hari, lalu berkas DIKELOMPOKKAN per butir penilaian
 * Puspresnas (nomor besar + judul butir), bukan kisi datar 30-an kartu.
 */
export async function generateStaticParams() {
  return [] as { locale: string; berkas: string; tahun: string }[];
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; berkas: string; tahun: string }> }): Promise<Metadata> {
  const { locale, berkas, tahun } = await params;
  const s = await seriKurasiBySlug(berkas);
  if (!s) return {};
  const t = await getTranslations({ locale, namespace: "curation" });
  const judul = `${t("documents")} ${s.akronim} ${tahun}`;
  return pageMetadata({ locale, path: `/curation/${berkas}/${tahun}`, title: judul, description: `${s.nama} ${tahun} — ${t("seriesLead")}`,
    og: { eyebrow: t("title"), heading: `${s.akronim} ${tahun}` } });
}

export default async function CurationEdition({ params }: { params: Promise<{ locale: Locale; berkas: string; tahun: string }> }) {
  const { locale, berkas, tahun } = await params;
  setRequestLocale(locale);
  const s = await seriKurasiBySlug(berkas);
  if (!s) notFound();
  const edisi = s.edisi.find((e) => e.tahun === tahun);
  if (!edisi) notFound();

  const t = await getTranslations("curation");
  const butir = butirTampil(await berkasEdisi(s.akronim, tahun));
  const semuaBerkas = butir.flatMap((b) => b.berkas);
  const en = locale === "en";
  const tahap = tahapEdisi(edisi);
  const { bintang, skor } = hasilEdisi(edisi);
  const w = waktuEdisi(edisi);

  /* Jenis berkas dasbor: "dokumentasi" atau administrasi (selain itu). */
  const jenisBerkas = (j: string) => (j === "dokumentasi" ? "dokumentasi" : "administrasi");
  const kategori = (k: string | null) => (k && k !== "Semua" ? k : null);
  const semuaKategori = [...new Set(semuaBerkas.map((f) => kategori(f.kategori)).filter((k): k is string => !!k))]
    .sort((a, b) => a.localeCompare(b));
  const jumlahJenis = {
    administrasi: semuaBerkas.filter((f) => jenisBerkas(f.jenis) === "administrasi").length,
    dokumentasi: semuaBerkas.filter((f) => jenisBerkas(f.jenis) === "dokumentasi").length,
  };
  const grup: GrupSaring[] = [
    { kunci: "type", label: en ? "Type" : "Jenis", opsi: [
      { nilai: "administration", label: t("administration") },
      { nilai: "documentation", label: t("documentation") },
    ].filter((o) => jumlahJenis[(o.nilai === "documentation" ? "dokumentasi" : "administrasi") as keyof typeof jumlahJenis] > 0) },
    ...(semuaKategori.length ? [{ kunci: "category", label: en ? "Category" : "Kategori",
      opsi: semuaKategori.map((k) => ({ nilai: nilaiSaring(k), label: k })) }] : []),
  ];

  /* Edisi lain seri ini — pindah cepat tanpa kembali ke halaman seri. */
  const edisiLain = [...s.edisi].sort((a, b) => b.tahun.localeCompare(a.tahun));

  return (
    <>
      <PageHeader ikon="file-text" jejak={[{ label: t("title"), href: "/curation" }, { label: s.akronim, href: `/curation/${s.slug}` }]}
        judulJejak={`${s.akronim} ${tahun}`} eyebrow={`${t("title")} · ${s.akronim}`} title={`${s.nama} ${tahun}`}
        logo={s.logo ?? undefined}
        count={semuaBerkas.length || undefined}
        countLabel={semuaBerkas.length ? t("documentsCount", { count: semuaBerkas.length }) : undefined}
        bawah={semuaBerkas.length > 0 ? (
          <PenyaringDaftar wadah="daftar-berkas-kurasi" grup={grup}
            placeholder={en ? "Search document, number, category…" : "Cari dokumen, nomor, kategori…"} />
        ) : undefined} />

      {/* Lintasan lima langkah edisi ini. */}
      <Section padat>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 className="font-serif text-title text-[var(--ink)]">{en ? `Curation journey ${tahun}` : `Lintasan kurasi ${tahun}`}</h2>
            <nav aria-label={en ? "Other editions" : "Edisi lain"} className="mt-3 flex flex-wrap gap-1.5">
              {edisiLain.map((e) => (
                <Link key={e.tahun} href={`/curation/${s.slug}/${e.tahun}`} aria-current={e.tahun === tahun ? "page" : undefined}
                  className="pil-edisi tnum">{e.tahun}</Link>
              ))}
            </nav>
          </div>
          <div className="ringkas-edisi">
            <span className="baris-tahap" data-nada={tahap === "curated" ? "selesai" : tahap === "preparing" ? "belum" : "berjalan"}>
              {LABEL_TAHAP[tahap][locale]}
            </span>
            {bintang && <DeretBintang n={bintang} ukuran="h-4 w-4" label={en ? `${bintang} stars` : `${bintang} bintang`} />}
            {skor && <span className="tnum font-serif text-[26px] leading-none text-[var(--ink)]">{formatSkor(skor, locale)}</span>}
            {w.total != null && w.total > 0 && (
              <span className="text-[12.5px] text-[var(--ink-muted)]">
                {tahap === "curated"
                  ? (en ? `completed in ${w.total} days` : `tuntas dalam ${w.total} hari`)
                  : (en ? `${w.total} days so far` : `${w.total} hari sejauh ini`)}
              </span>
            )}
          </div>
        </div>
        {tahap === "preparing" ? (
          <p className="text-[14.5px] text-[var(--ink-muted)]">{t("preparationLead")}</p>
        ) : (
          <LintasanWaktu e={edisi} locale={locale} />
        )}
      </Section>

      <section className="border-t border-[var(--line)] bg-[var(--bg-sunk)] [--latar-lekuk:var(--bg-sunk)]">
        <div className="shell pt-12 pb-16 md:pt-16 md:pb-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("documents"))}</h2>
              {butir.length > 0 && (
                <p className="mt-2 max-w-[58ch] text-[14.5px] text-[var(--ink-muted)]">
                  {en ? "Grouped by the Puspresnas assessment criterion each file supports." : "Dikelompokkan menurut butir penilaian Puspresnas yang didukung tiap berkas."}
                </p>
              )}
            </div>
            {butir.length > 0 && (
              <dl className="ringkas-berkas">
                {[
                  { ikon: "clipboard-check" as const, n: butir.length, l: en ? "criteria" : "butir" },
                  { ikon: "file-text" as const, n: jumlahJenis.administrasi, l: t("administration") },
                  { ikon: "camera" as const, n: jumlahJenis.dokumentasi, l: t("documentation") },
                ].filter((x) => x.n > 0).map((x) => (
                  <div key={x.l}>
                    <dt className="flex items-center gap-1.5"><IkonGaris nama={x.ikon} className="h-3.5 w-3.5" />{x.l}</dt>
                    <dd className="tnum">{x.n}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {butir.length === 0 ? (
            <EmptyState title={t("noDocuments")} />
          ) : (
            <div id="daftar-berkas-kurasi">
              <div className="empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-4"><KosongSaring /></div>
              <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
                {butir.map((b, i) => (
                  <article key={b.nomor} data-item-grup className="butir-kurasi" style={{ "--i": i } as CSSProperties}>
                    <span aria-hidden className="butir-nomor tnum">{String(b.nomor).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <p className="tnum text-[11.5px] font-bold tracking-[0.08em] text-[var(--ink-faint)] uppercase">
                        {en ? "Criterion" : "Butir"} {b.nomor}
                      </p>
                      <h3 className="mt-1 font-serif text-[17px] leading-snug font-bold text-[var(--ink)]">{b.butir}</h3>
                      <ul className="mt-4 flex flex-col gap-2.5">
                        {b.berkas.map((f) => {
                          const jenis = jenisBerkas(f.jenis);
                          const kat = kategori(f.kategori);
                          return (
                            <li key={`${f.slot}-${f.url}`} className="flex"
                              data-item=""
                              data-cari={indeksCari(
                                f.slot, f.nama, b.butir, b.nomor, String(b.nomor).padStart(2, "0"), kat,
                                jenis === "dokumentasi" ? ["dokumentasi", "documentation"] : ["administrasi", "administration"],
                                s.akronim, tahun, "pdf",
                              )}
                              data-f-type={jenis === "dokumentasi" ? "documentation" : "administration"}
                              data-f-category={nilaiSaring(kat)}>
                              <a href={f.url!} target="_blank" rel="noreferrer" className="berkas-baris group w-full" data-jenis={jenis}>
                                <span className="berkas-baris-ikon">
                                  <IkonGaris nama={jenis === "dokumentasi" ? "camera" : "file-text"} className="h-[18px] w-[18px]" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[14px] leading-snug font-bold text-[var(--ink)] group-hover:text-[var(--teal)]">{f.slot}</span>
                                  <span className="mt-0.5 block truncate text-[12px] text-[var(--ink-faint)]">
                                    {jenis === "dokumentasi" ? t("documentation") : t("administration")}{kat ? ` · ${kat}` : ""} · PDF
                                  </span>
                                </span>
                                <span aria-hidden className="berkas-baris-panah">↗</span>
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
