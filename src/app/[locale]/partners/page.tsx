import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

import { PageHeader, Pill } from "@/components/ui";
import { PartnerWall } from "@/components/partner-wall";
import { MitraMasterWall, atributMitraMaster, UNSUR_MITRA } from "@/components/mitra-master-wall";
import { PenyaringDaftar, KosongSaring, type GrupSaring } from "@/components/penyaring-daftar";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import { ambilMitraMaster } from "@/lib/mitra-dashboard";
import { stats } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { allAffiliates } from "@/lib/data";
import { logoUrl } from "@/lib/assets";
import {
  affiliateCopy,
  affiliateCountry,
  affiliateNames,
  unverifiedCountry,
} from "@/content/affiliates";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "partners" });
  return pageMetadata({
    locale,
    path: "/partners",
    title: t("title"),
    description: t("lead"),
    og: {
      eyebrow: "IYSA",
      heading: t("title"),
      meta: t("count", { count: allAffiliates().length }),
    },
  });
}

export default async function PartnersPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("partners");
  const mitraMaster = await ambilMitraMaster();
  const items = allAffiliates();
  const en = locale === "en";

  /* Negara mitra afiliasi — hanya yang sudah pasti (lihat unverifiedCountry).
     Nilai filter memakai nama Inggris tanpa spasi ("United-States"). */
  const negaraPasti = (slug: string) =>
    affiliateCountry[slug] && !unverifiedCountry.has(slug) ? affiliateCountry[slug] : null;
  const daftarNegara = [
    ...new Map(items.map((a) => negaraPasti(a.slug)).filter((n) => n !== null).map((n) => [nilaiSaring(n.en), n[locale]])),
  ]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([nilai, label]) => ({ nilai, label }));

  const grup: GrupSaring[] = [
    { kunci: "type", label: en ? "Type" : "Jenis", opsi: [
      { nilai: "afiliasi", label: t("title") },
      { nilai: "institusi", label: t("wallTitle") },
    ] },
    { kunci: "scope", label: en ? "Scope" : "Cakupan", opsi: [
      { nilai: "nasional", label: en ? "National" : "Nasional" },
      { nilai: "internasional", label: en ? "International" : "Internasional" },
    ] },
    ...(daftarNegara.length ? [{ kunci: "country", label: en ? "Country" : "Negara", opsi: daftarNegara }] : []),
    ...(mitraMaster ? [{ kunci: "sector", label: en ? "Partner category" : "Unsur mitra",
      opsi: Object.entries(UNSUR_MITRA).filter(([k]) => mitraMaster.some((m) => m.unsur === k)).map(([k, v]) => ({ nilai: k, label: v[locale] })) }] : []),
  ];

  return (
    <>
      <PageHeader ikon="handshake"
        eyebrow={t("international")}
        title={t("title")}
        lead={t("lead")}
        count={items.length}
        countLabel={t("count", { count: items.length })}
        bawah={
          <PenyaringDaftar
            wadah="daftar-mitra"
            grup={grup}
            placeholder={en ? "Search partner, country, institution…" : "Cari mitra, negara, institusi…"}
          />
        }
      />

      <div id="daftar-mitra" className="shell py-12 md:py-16">
        <div className="empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:mb-8">
          <KosongSaring />
        </div>
        {/* Garis kisi digambar per sel (kanan + bawah), bukan lewat celah 1px di atas
            latar garis: baris terakhir yang tidak penuh tidak lagi butuh sel
            pengisi, yang di tema gelap terbaca sebagai kartu kosong. */}
        {/* Kartu di bawah ini = penyelenggara EVENT AFILIASI (2026-12-02,
            pemilik: "mitra afiliasi itu aslinya data event afiliasi"). */}
        <div data-item-grup className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-title text-[var(--ink)]">{en ? "Affiliate Events" : "Event Afiliasi"}</h2>
          <Link href="/events/affiliates" className="tautan-elektron text-[14px]">{en ? "See all affiliate events" : "Lihat semua event afiliasi"} →</Link>
        </div>
        <ul className="muncul-anak grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {items.map((a) => {
            const logo = logoUrl(a.logo);
            const country = affiliateCountry[a.slug];
            const showCountry = country && !unverifiedCountry.has(a.slug);
            const copy = affiliateCopy[a.slug]?.[locale] ?? a.description;
            const name = affiliateNames[a.slug] ?? a.name;

            const negara = negaraPasti(a.slug);

            return (
              <li
                key={a.slug}
                className="flex"
                data-item=""
                data-cari={indeksCari(
                  name, a.name, a.slug.replace(/-/g, " "), copy, a.description,
                  negara && [negara.en, negara.id],
                  "afiliasi", "affiliate", "mitra", "partner", "internasional", "international", "luar negeri",
                )}
                data-f-type="afiliasi"
                data-f-scope="internasional"
                data-f-country={nilaiSaring(negara?.en)}
              >
                <Link
                  href={`/partners/${a.slug}`}
                  className="kartu jarak-lekuk group flex h-full w-full flex-col gap-4 p-6"
                >
                  {/* Logo dibatasi tingginya supaya 13 logo berbeda rasio tetap
                      terbaca sebagai satu baris, bukan tinggi-rendah acak. */}
                  <div className="flex h-12 items-start">
                    {logo ? (
                      <Image
                        src={logo}
                        alt=""
                        width={180}
                        height={48}
                        sizes="180px"
                        className="h-12 w-auto object-contain object-left"
                      />
                    ) : (
                      <span className="eyebrow">
                        {name.slice(0, 3).toUpperCase()}
                      </span>
                    )}
                  </div>

                  {showCountry && <Pill tone="teal">{country[locale]}</Pill>}

                  <h2 className="font-serif text-[17px] leading-snug font-bold text-[var(--ink)] transition-colors duration-[var(--gerak-cepat)] group-hover:text-[var(--navy)]">
                    {name}
                  </h2>

                  <p className="line-clamp-3 text-[14px] leading-relaxed text-[var(--ink-muted)]">
                    {copy}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Seluruh logo institusi pendukung; beranda hanya memajang dua baris. */}
        <section id="institutions" data-item-grup className="mt-16 scroll-mt-24">
          <h2 className="eyebrow">{t("wallTitle")}</h2>
          <p className="mt-2 mb-6 max-w-[52ch] text-[14.5px] text-[var(--ink-muted)]">
            {mitraMaster
              ? t("wallLeadMaster", { count: mitraMaster.length })
              : t("wallLead", { count: stats().partners })}
          </p>
          {/* Master data Divisi Kemitraan (dasbor); daftar warisan bila dasbor tak terjangkau. */}
          {mitraMaster ? (
            <>
              <MitraMasterWall mitra={mitraMaster} saring />
              {mitraMaster.some((m) => !m.logo) && (
                <ul className="mt-6 flex flex-wrap gap-2">
                  {mitraMaster.filter((m) => !m.logo).map((m) => (
                    <li key={m.id} className="inline-flex rounded-full border border-[var(--line)] px-3.5 py-1.5 text-[13.5px] text-[var(--ink-muted)]" {...atributMitraMaster(m)}>
                      {m.nama}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <PartnerWall saring />
          )}
        </section>
      </div>
    </>
  );
}
