import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section, MoreLink } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { KisiKartuEdisi } from "@/components/edisi-dashboard-kartu";
import { AfiliasiKartu, AfiliasiSorotan } from "@/components/afiliasi-kartu";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { atributEvent, atributEdisi, opsiTahun } from "@/lib/atribut-saring";
import { pageMetadata } from "@/lib/seo";
import { eventsByOrigin } from "@/lib/data";
import { statusEvent } from "@/lib/event-seri";
import { tahunEvent } from "@/lib/teks-event";
import { daftarAfiliasi } from "@/lib/event-afiliasi";

/* Daftar dari dasbor (seri bertanda "Event afiliasi"), disegarkan tiap 5 menit. */
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "events" });
  const n = await getTranslations({ locale, namespace: "nav" });
  return pageMetadata({ locale, path: "/events/affiliates", title: n("affiliateEvents"), description: t("affiliateLead"),
    og: { eyebrow: "IYSA", heading: n("affiliateEvents") } });
}

export default async function AffiliateEventsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("events");
  const p = await getTranslations("partners");
  const n = await getTranslations("nav");
  const dasbor = await daftarAfiliasi();

  /* Arsip lama hanya cadangan bila dasbor tak terjangkau.
     Saring duplikat E-NNOVATE 2025 (legacyId 4 dan 5 memiliki judul dan tanggal identik). */
  const items = eventsByOrigin("affiliate").filter(
    (e) => e.slug !== "international-innovation-summit-2025-e-nnovate-2",
  );
  const kini = new Date();

  /* Faset hanya memuat nilai yang benar-benar ada di daftar ini. */
  const level = new Set<string | null>(dasbor ? dasbor.map((x) => x.edisi.lingkup) : items.map((e) => e.level));
  const mode = new Set<string | null>(dasbor ? dasbor.map((x) => (x.edisi.moda === "offline" ? "onsite" : x.edisi.moda)) : items.map((e) => e.mode));
  const status = new Set<string>(dasbor
    ? dasbor.map((x) => (x.edisi.pendaftaranDibuka ? "terbuka" : x.edisi.status === "selesai" ? "selesai" : "akan"))
    : items.map((e) => statusEvent(e, kini)));
  const jumlah = dasbor ? dasbor.length : items.length;
  /* Sorotan: edisi terdekat yang belum lewat. Sisanya di kisi. */
  const sorotan = dasbor?.find((x) => x.edisi.status !== "selesai") ?? null;
  const kisi = dasbor ? dasbor.filter((x) => x !== sorotan) : null;
  const jumlahEdisi = dasbor ? dasbor.reduce((n, x) => n + x.edisi.tahunEdisi.length, 0) : 0;
  const tahunAwal = dasbor ? Math.min(...dasbor.flatMap((x) => x.edisi.tahunEdisi.map(Number)).filter(Boolean)) : null;
  const saring = [
    { kunci: "status", label: "Status", opsi: [
      { nilai: "terbuka", label: t("statusRegOpen") },
      { nilai: "akan", label: t("statusUpcoming") },
      { nilai: "selesai", label: t("statusDone") },
    ].filter((o) => status.has(o.nilai)) },
    { kunci: "level", label: t("filterLevel"), opsi: [
      { nilai: "national", label: t("levelNational") },
      { nilai: "international", label: t("levelInternational") },
    ].filter((o) => level.has(o.nilai)) },
    { kunci: "mode", label: t("filterMode"), opsi: [
      { nilai: "online", label: t("modeOnline") },
      { nilai: "onsite", label: t("modeOnsite") },
      { nilai: "hybrid", label: t("modeHybrid") },
    ].filter((o) => mode.has(o.nilai)) },
    { kunci: "year", label: locale === "en" ? "Year" : "Tahun", opsi: opsiTahun(...(dasbor ? dasbor.map((x) => x.edisi.tahun) : items.map((e) => tahunEvent(e.title)))) },
  ].filter((g) => g.opsi.length > 1);

  return (
    <>
      <PageHeader ikon="handshake"
        jejak={[{ label: t("title"), href: "/events" }]}
        eyebrow={t("eyebrow")}
        title={n("affiliateEvents")}
        lead={t("affiliateLead")}
        count={jumlah}
        countLabel={t("count", { count: jumlah })}
        bawah={<PenyaringDaftar wadah="daftar-event-afiliasi" placeholder={t("searchPlaceholder")} grup={saring} />}
      />
      <div id="daftar-event-afiliasi">
        <div className="shell pt-8 empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-4">
          <KosongSaring teks={t("empty")} />
        </div>

        {sorotan && (
          <div data-item-grup>
            <Section title={t("affNextTitle")} padat>
              <div {...atributEdisi(sorotan.edisi)}>
                <AfiliasiSorotan x={sorotan} />
              </div>
            </Section>
          </div>
        )}

        <div data-item-grup>
          <Section
            sunk={Boolean(sorotan)}
            padat={!sorotan}
            title={kisi ? t("affAllTitle") : undefined}
            lead={kisi && tahunAwal ? t("affAllLead", { series: dasbor!.length, editions: jumlahEdisi, year: tahunAwal }) : undefined}
            action={<MoreLink href="/partners">{p("backToPartners")}</MoreLink>}
          >
            <KisiKartuEdisi jumlah={kisi ? kisi.length : items.length}>
              {kisi
                ? kisi.map((x) => (
                    <li key={x.edisi.id} className="flex" {...atributEdisi(x.edisi)}>
                      <AfiliasiKartu x={x} />
                    </li>
                  ))
                : items.map((e) => (
                    <li key={e.slug} className="flex" {...atributEvent(e, kini)}><EventCard event={e} /></li>
                  ))}
            </KisiKartuEdisi>
          </Section>
        </div>
      </div>
    </>
  );
}
