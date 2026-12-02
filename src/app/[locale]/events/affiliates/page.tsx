import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section, MoreLink } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { atributEvent, opsiTahun } from "@/lib/atribut-saring";
import { pageMetadata } from "@/lib/seo";
import { eventsByOrigin } from "@/lib/data";
import { statusEvent } from "@/lib/event-seri";
import { tahunEvent } from "@/lib/teks-event";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "events" });
  const p = await getTranslations({ locale, namespace: "partners" });
  return pageMetadata({ locale, path: "/events/affiliates", title: p("title"), description: t("affiliateNote"),
    og: { eyebrow: "IYSA", heading: p("title") } });
}

export default async function AffiliateEventsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("events");
  const p = await getTranslations("partners");
  // Saring duplikat E-NNOVATE 2025 (legacyId 1 dan 5 memiliki judul, tanggal, dan poster identik)
  const items = eventsByOrigin("affiliate").filter(
    (e) => e.slug !== "international-innovation-summit-2025-e-nnovate-2",
  );
  const kini = new Date();

  /* Faset hanya memuat nilai yang benar-benar ada di daftar ini. */
  const level = new Set<string | null>(items.map((e) => e.level));
  const mode = new Set<string | null>(items.map((e) => e.mode));
  const status = new Set<string>(items.map((e) => statusEvent(e, kini)));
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
    { kunci: "year", label: locale === "en" ? "Year" : "Tahun", opsi: opsiTahun(...items.map((e) => tahunEvent(e.title))) },
  ].filter((g) => g.opsi.length > 1);

  return (
    <>
      <PageHeader ikon="handshake"
        jejak={[{ label: t("title"), href: "/events" }]}
        eyebrow={t("eyebrow")}
        title={p("title")}
        lead={t("affiliateNote")}
        count={items.length}
        countLabel={t("count", { count: items.length })}
        bawah={<PenyaringDaftar wadah="daftar-event-afiliasi" placeholder={t("searchPlaceholder")} grup={saring} />}
      />
      <Section action={<MoreLink href="/partners">{p("backToPartners")}</MoreLink>}>
        <div id="daftar-event-afiliasi">
          <KosongSaring teks={t("empty")} />
          <ul className="grid muncul-anak gap-4 lg:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => (
              <li key={e.slug} className="flex" {...atributEvent(e, kini)}><EventCard event={e} /></li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
