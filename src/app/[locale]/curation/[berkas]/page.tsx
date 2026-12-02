import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { PageHeader, Section, ButtonLink } from "@/components/ui";
import { PetaLintasan, RaporSeri } from "@/components/kurasi-lintasan";
import { IkonGaris } from "@/components/kurasi-dasar";
import { OrbitHias } from "@/components/orbit-hias";
import { PenyaringDaftar, KosongSaring, type GrupSaring } from "@/components/penyaring-daftar";
import { pageMetadata } from "@/lib/seo";
import { opsiTahun } from "@/lib/atribut-saring";
import { curation, curationLabels } from "@/content/external";
import { semuaSeriKurasi, seriKurasiBySlug, ringkasEdisi, berkasEdisi, type EdisiKurasi, type Nada } from "@/lib/kurasi";
import { butirTampil, profilSeri, statusUrl } from "@/lib/kurasi-olah";
import { judul } from "@/lib/judul";

export const revalidate = 900;

/**
 * Dua jenis halaman di satu segmen:
 *   - folder arsip Drive lama (`ospc-2021`, `lktin-2022`, …) — /CurationLKTIN
 *     dan /CurationOSPC situs lama;
 *   - satu ajang dari dasbor (`isif`, `wice`, …) — linimasa kurasi tiap edisi.
 * Kunci folder selalu berakhiran tahun, slug ajang tidak, jadi keduanya tidak bertabrakan.
 */
export async function generateStaticParams() {
  const seri = await semuaSeriKurasi();
  return routing.locales.flatMap((locale) => [
    ...curation.folders.map((f) => ({ locale, berkas: f.key })),
    ...seri.map((s) => ({ locale, berkas: s.slug })),
  ]);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; berkas: string }> }): Promise<Metadata> {
  const { locale, berkas } = await params;
  const t = await getTranslations({ locale, namespace: "curation" });
  const label = curationLabels[berkas]?.[locale];
  if (label) {
    return pageMetadata({ locale, path: `/curation/${berkas}`, title: label, description: `${label} — ${t("lead")}`,
      og: { eyebrow: t("title"), heading: label } });
  }
  const s = await seriKurasiBySlug(berkas);
  if (!s) return {};
  const judul = `${t("title")} ${s.akronim}`;
  return pageMetadata({ locale, path: `/curation/${berkas}`, title: judul, description: `${s.nama} — ${t("seriesLead")}`,
    og: { eyebrow: t("title"), heading: s.nama } });
}

/** Label nada langkah terakhir satu edisi, dua bahasa (kata cari + filter). */
const NADA: Record<Nada | "persiapan", { id: string; en: string }> = {
  selesai: { id: "Selesai", en: "Done" },
  berjalan: { id: "Berjalan", en: "In progress" },
  gagal: { id: "Tidak lolos", en: "Not passed" },
  belum: { id: "Belum dijalani", en: "Not started" },
  persiapan: { id: "Persiapan", en: "Preparation" },
};

function statusEdisi(e: EdisiKurasi): Nada | "persiapan" {
  if (e.persiapan) return "persiapan";
  return ringkasEdisi(e).terakhir?.nada ?? "belum";
}

export default async function CurationItem({ params }: { params: Promise<{ locale: Locale; berkas: string }> }) {
  const { locale, berkas } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("curation");

  const folder = curation.folders.find((f) => f.key === berkas);
  if (folder) {
    const label = curationLabels[berkas]?.[locale] ?? berkas;
    return (
      <>
        <PageHeader ikon="folder-open" jejak={[{ label: t("title"), href: "/curation" }]} eyebrow={t("title")} title={label} />
        <Section>
          <ButtonLink href={folder.url} tone="primary" external>{t("openFolder")}</ButtonLink>
        </Section>
      </>
    );
  }

  const s = await seriKurasiBySlug(berkas);
  if (!s) notFound();
  const edisi = s.edisi;
  const en = locale === "en";
  const p = profilSeri(s);
  const status = new Map(edisi.map((e) => [e.tahun, statusEdisi(e)]));
  const bintangEdisi = (e: EdisiKurasi) =>
    [...new Set(e.isi.map((x) => x.bintang).filter((b): b is number => !!b && b > 0))];
  const semuaBintang = [...new Set(edisi.flatMap(bintangEdisi))].sort((a, b) => b - a);

  const grup: GrupSaring[] = [
    { kunci: "year", label: en ? "Year" : "Tahun", opsi: opsiTahun(...edisi.map((e) => e.tahun)) },
    { kunci: "status", label: t("latestStatus"), opsi: (Object.keys(NADA) as (keyof typeof NADA)[])
      .filter((n) => [...status.values()].includes(n)).map((n) => ({ nilai: statusUrl(n), label: NADA[n][locale] })) },
    ...(semuaBintang.length ? [{ kunci: "stars", label: en ? "Curation rating" : "Bintang kurasi",
      opsi: semuaBintang.map((b) => ({ nilai: String(b), label: `${"★".repeat(b)} ${t("ratingStars", { n: b })}` })) }] : []),
  ];

  /* Berkas edisi terbaru yang sudah berjalan — satu panggilan API, untuk
     ajakan "buka berkas" di panel SIMT. */
  const edisiBerkas = [...p.naik].reverse().find((e) => !e.persiapan);
  const butir = edisiBerkas ? butirTampil(await berkasEdisi(s.akronim, edisiBerkas.tahun)) : [];
  const jumlahBerkas = butir.reduce((a, b) => a + b.berkas.length, 0);

  return (
    <>
      <PageHeader ikon="badge-check" jejak={[{ label: t("title"), href: "/curation" }]} judulJejak={s.akronim}
        eyebrow={`${t("title")} · ${s.akronim}`} title={s.nama} lead={t("seriesLead")}
        logo={s.logo ?? undefined}
        count={edisi.length} countLabel={en ? `edition${edisi.length === 1 ? "" : "s"}` : "edisi"}
        bawah={edisi.length > 1 ? (
          <PenyaringDaftar wadah="daftar-edisi-kurasi" grup={grup}
            placeholder={en ? "Search year, stage, status…" : "Cari tahun, tahap, status…"} />
        ) : undefined} />

      <Section title={en ? `${s.akronim} curation` : `Kurasi ${s.akronim}`} padat>
        <RaporSeri p={p} locale={locale} />

        {/* Ajakan: berkas edisi terbaru + bukti resmi di SIMT. */}
        <div className="panel-simt tema-navy mt-5">
          <OrbitHias ukuran={360} durasi={100} nada="terang" className="-top-40 -right-24 opacity-30" />
          <span aria-hidden className="panel-simt-ikon"><IkonGaris nama="shield-check" className="h-6 w-6" tebal={1.8} /></span>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-[19px] leading-snug text-white">
              {en ? "Every result is public in SIMT" : "Setiap hasil terbuka di SIMT"}
            </p>
            <p className="mt-1 max-w-[56ch] text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
              {en
                ? "Puspresnas publishes the rating of each competition branch in SIMT, the Ministry's national talent database."
                : "Puspresnas menerbitkan predikat tiap cabang ajang di SIMT, pangkalan data talenta nasional Kemendikdasmen."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {edisiBerkas && jumlahBerkas > 0 && (
              <ButtonLink href={`/curation/${s.slug}/${edisiBerkas.tahun}`} tone="putih">
                {en ? `${jumlahBerkas} files · ${edisiBerkas.tahun}` : `${jumlahBerkas} berkas ${edisiBerkas.tahun}`}
              </ButtonLink>
            )}
            <ButtonLink href="https://simt.kemendikdasmen.go.id/kurasi/advanced-search" tone="garis-terang" external>
              {en ? "Check in SIMT" : "Periksa di SIMT"}
            </ButtonLink>
          </div>
        </div>
      </Section>

      <section className="border-t border-[var(--line)] bg-[var(--bg-sunk)] [--latar-lekuk:var(--bg-sunk)]">
        <div className="shell pt-12 pb-16 md:pt-16 md:pb-20">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-title text-[var(--ink)]">{judul(en ? "Curation journey" : "Peta lintasan kurasi")}</h2>
              <p className="mt-2 max-w-[60ch] text-[14.5px] text-[var(--ink-muted)]">
                {en
                  ? "One row per edition: the five Puspresnas steps, the days between them, and the result. Open a row for its files."
                  : "Satu baris per edisi: lima langkah Puspresnas, jeda harinya, dan hasilnya. Buka baris untuk melihat berkasnya."}
              </p>
            </div>
          </div>
          <div id="daftar-edisi-kurasi">
            <div className="empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-4">
              <KosongSaring />
            </div>
            <PetaLintasan s={s} locale={locale} status={(e) => { const k = statusEdisi(e); return { kunci: k, ...NADA[k] }; }} />
          </div>
        </div>
      </section>
    </>
  );
}
