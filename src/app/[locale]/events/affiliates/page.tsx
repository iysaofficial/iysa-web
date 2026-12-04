import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section, MoreLink } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { KisiKartuEdisi } from "@/components/edisi-dashboard-kartu";
import { AfiliasiKartu, judulRapi } from "@/components/afiliasi-kartu";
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
  /* Edisi terdekat yang belum lewat: latar kepala halaman. */
  const sorotan = dasbor?.find((x) => x.edisi.status !== "selesai") ?? null;
  const latarKepala = (sorotan ?? dasbor?.find((x) => x.latar))?.latar ?? null;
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
        latar={latarKepala ? gambarDashboard(latarKepala, 1280) : undefined}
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

            {/* Riwayat: satu baris per ajang, semua tahun edisinya. */}
            <Section title={t("affHistoryTitle")} lead={t("affHistoryLead")} sunk action={<MoreLink href="/partners">{p("backToPartners")}</MoreLink>}>
              <ul className="kartu divide-y divide-[var(--line)] overflow-hidden">
                {[...dasbor].sort((a, b) => a.edisi.akronim.localeCompare(b.edisi.akronim)).map((x) => (
                  <li key={x.edisi.id} className="group/baris relative flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 transition-colors hover:bg-[var(--bg-sunk)] md:flex-nowrap">
                    <span className="relative grid h-12 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#0b2948]">
                      {x.latar && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={gambarDashboard(x.latar, 128)} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-150 object-cover blur-[6px] opacity-80" />
                      )}
                      {x.edisi.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={gambarDashboard(x.edisi.logo, 128)} alt="" loading="lazy" className="relative h-9 w-9 rounded-lg bg-white object-contain p-0.5" />
                      ) : (
                        <span className="relative px-1 text-center font-sans text-[10.5px] leading-tight font-extrabold text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.5)]">{x.edisi.akronim}</span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="text-[12px] font-bold tracking-[0.06em] text-[var(--teal)] uppercase">{x.edisi.akronim}</p>
                      <a href={x.situs} className="mt-0.5 block font-serif text-[16.5px] leading-snug text-[var(--ink)] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                        {judulRapi(x.edisi.nama)}
                      </a>
                    </div>
                    <ul className="flex flex-wrap gap-1.5" aria-label={t("affEditions", { count: x.edisi.tahunEdisi.length })}>
                      {[...new Set(x.edisi.tahunEdisi)].sort().map((th) => (
                        <li key={th} className={`kapsul tnum px-2.5 py-1 text-[12px] font-bold ${th === x.edisi.tahun ? "bg-[var(--navy)] text-[var(--on-navy)]" : "border border-[var(--line)] text-[var(--ink-muted)]"}`}>{th}</li>
                      ))}
                    </ul>
                    <span aria-hidden className="hidden text-[18px] text-[var(--teal)] transition-transform group-hover/baris:translate-x-1 md:block">↗</span>
                  </li>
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
