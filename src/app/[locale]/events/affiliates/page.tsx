import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section, MoreLink } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { KisiKartuEdisi } from "@/components/edisi-dashboard-kartu";
import { AfiliasiKartu, RiwayatKartu, judulRapi } from "@/components/afiliasi-kartu";
import { EtalaseEdisi } from "@/components/etalase-edisi";
import { gambarDashboard } from "@/lib/dashboard-event";
import { judul } from "@/lib/judul";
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
  /* Kepala halaman sengaja TANPA foto (2026-12-04, Pras): panel animasi
     yang sama dengan /events. Gambar ajang hanya di etalase dan kartu. */
  const fTgl = (v: string | null) =>
    v ? new Date(`${v}T00:00:00Z`).toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null;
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

        {dasbor ? (
          <>
            {/* Etalase seperti /events: latar = banner edisi yang dipilih
                (jernih → buram), kartu digeser, putar otomatis. */}
            <div data-item-grup className="py-6 md:py-10">
              <EtalaseEdisi
                pratinjau={dasbor.map((x) => ({
                  akronim: x.edisi.akronim,
                  tahun: x.edisi.tahun,
                  nama: judulRapi(x.edisi.nama),
                  gambar: x.latar ? gambarDashboard(x.latar, 960) : null,
                  logo: x.edisi.logo ? gambarDashboard(x.edisi.logo, 256) : null,
                  keterangan:
                    [[fTgl(x.edisi.mulai), fTgl(x.edisi.selesai)].filter((v, i, a) => v && a.indexOf(v) === i).join(" – "), x.lokasi]
                      .filter(Boolean)
                      .join(" · ") || null,
                }))}
                atributKartu={dasbor.map((x) => atributEdisi(x.edisi))}
                label={{ geser: "", sebelum: locale === "en" ? "Previous" : "Sebelumnya", sesudah: locale === "en" ? "Next" : "Berikutnya" }}
                judul={
                  <div>
                    <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
                      <span aria-hidden className="titik-elektron hidup text-[#7fe3d6]" />
                      {t("affShowcaseEyebrow")}
                    </p>
                    <h2 className="mt-3 font-serif text-title text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.4)]">{judul(t("affAllTitle"))}</h2>
                    {tahunAwal && (
                      <p className="mt-2 max-w-[34ch] text-[14px] text-white/85 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)]">
                        {t("affAllLead", { series: dasbor.length, editions: jumlahEdisi, year: tahunAwal })}
                      </p>
                    )}
                  </div>
                }
              >
                {dasbor.map((x) => <AfiliasiKartu key={x.edisi.id} x={x} />)}
              </EtalaseEdisi>
            </div>

            {/* Riwayat: kartu per ajang, semua tahun edisinya (animasi saat disentuh kursor). */}
            <Section title={t("affHistoryTitle")} lead={t("affHistoryLead")} sunk action={<MoreLink href="/partners">{p("backToPartners")}</MoreLink>}>
              <ul className="muncul-anak grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {[...dasbor].sort((a, b) => a.edisi.akronim.localeCompare(b.edisi.akronim)).map((x) => (
                  <li key={x.edisi.id} className="flex"><RiwayatKartu x={x} /></li>
                ))}
              </ul>
            </Section>
          </>
        ) : (
          <Section padat action={<MoreLink href="/partners">{p("backToPartners")}</MoreLink>}>
            <KisiKartuEdisi jumlah={items.length}>
              {items.map((e) => (
                <li key={e.slug} className="flex" {...atributEvent(e, kini)}><EventCard event={e} /></li>
              ))}
            </KisiKartuEdisi>
          </Section>
        )}
      </div>
    </>
  );
}
