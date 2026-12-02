import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section } from "@/components/ui";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { indeksCari } from "@/lib/indeks-cari";
import { pageMetadata } from "@/lib/seo";
import { eventSites } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "events" });
  return pageMetadata({ locale, path: "/events/sites", title: t("sites"), description: t("sitesLead"),
    og: { eyebrow: "IYSA", heading: t("sites"), meta: `${eventSites().length} ${t("registeredDomains")}` } });
}

export default async function EventSitesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("events");
  const sites = eventSites();
  const labelTipe = (tipe: string | null) => {
    if (!tipe) return null;
    if (/interna/i.test(tipe)) return t("levelInternational");
    if (/nasional|national/i.test(tipe)) return t("levelNational");
    return tipe;
  };
  const kunciTipe = (tipe: string | null) =>
    !tipe ? null : /interna/i.test(tipe) ? "international" : /nasional|national/i.test(tipe) ? "national" : null;
  const adaTipe = new Set<string | null>(sites.map((s) => kunciTipe(s.type)));
  const en = locale === "en";

  return (
    <>
      <PageHeader ikon="globe"
        jejak={[{ label: t("title"), href: "/events" }]}
        eyebrow={t("ecosystemEyebrow")}
        title={t("sites")}
        lead={t("sitesLead")}
        count={sites.length}
        countLabel={t("registeredDomains")}
        bawah={
          <PenyaringDaftar
            wadah="daftar-situs-event"
            placeholder={en ? "Event name or domain" : "Nama event atau domain"}
            grup={[
              { kunci: "level", label: t("filterLevel"), opsi: [
                { nilai: "national", label: t("levelNational") },
                { nilai: "international", label: t("levelInternational") },
              ].filter((o) => adaTipe.has(o.nilai)) },
            ]}
          />
        }
      />
      <Section>
        {/* Satu-satunya tempat seluruh ekosistem domain IYSA tercatat. */}
        <div id="daftar-situs-event">
        <KosongSaring />
        <ul className="grid muncul-anak gap-4 lg:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sites.map((s) => (
            <li
              key={`${s.name}-${s.url}`}
              className="flex"
              data-item=""
              data-cari={indeksCari(
                s.name,
                s.type,
                labelTipe(s.type),
                kunciTipe(s.type) === "international" && ["internasional", "international"],
                kunciTipe(s.type) === "national" && ["nasional", "national"],
                s.url?.replace(/^https?:\/\//, "").replace(/\/$/, ""),
              )}
              data-f-level={kunciTipe(s.type) ?? ""}
            >
              {(() => {
                const domain = s.url?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? null;
                const akr = (s.name.match(/\(([^)]+)\)/)?.[1] ?? (/\s/.test(s.name.trim()) ? s.name.split(/\s+/).map((w) => w[0]).join("") : s.name)).replace(/-.*$/, "").slice(0, 6).toUpperCase();
                const intl = kunciTipe(s.type) === "international";
                const isi = (
                  <>
                    {/* Bilah jendela peramban mini */}
                    <span className="situs-bilah">
                      <span aria-hidden className="flex gap-1"><i className="bg-[#ff6b4a]" /><i className="bg-[#f5a524]" /><i className="bg-[#2ec4b6]" /></span>
                      <span className="situs-alamat">
                        <svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.2}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                        <span className="truncate">{domain ?? (en ? "no website yet" : "belum ada situs")}</span>
                      </span>
                    </span>
                    <span className="flex flex-1 items-center gap-4 p-5">
                      <span aria-hidden className={`situs-monogram ${intl ? "situs-monogram-intl" : ""}`}>{akr}</span>
                      <span className="min-w-0">
                        <span className="block font-serif text-[16.5px] leading-snug text-[var(--ink)] group-hover:text-[var(--teal)]">{s.name}</span>
                        {s.type && (
                          <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase ${intl ? "bg-[color-mix(in_srgb,var(--logo-teal)_15%,transparent)] text-[var(--teal)]" : "bg-[color-mix(in_srgb,var(--logo-coral)_14%,transparent)] text-[var(--coral)]"}`}>
                            {intl ? "🌐" : "🇮🇩"} {labelTipe(s.type)}
                          </span>
                        )}
                      </span>
                    </span>
                    {domain && <span className="situs-kunjungi">{en ? "Visit site" : "Kunjungi situs"} ↗</span>}
                  </>
                );
                return s.url ? (
                  <a href={s.url} target="_blank" rel="noreferrer" className="situs-jendela group">{isi}</a>
                ) : (
                  <div className="situs-jendela situs-jendela-mati">{isi}</div>
                );
              })()}
            </li>
          ))}
        </ul>
        </div>
      </Section>
    </>
  );
}
