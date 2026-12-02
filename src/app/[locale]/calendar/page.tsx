import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section, EmptyState } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { slugSeri } from "@/lib/event-seri";
import { gambarDashboard } from "@/lib/dashboard-event";
import { PilihBulan } from "@/components/pilih-bulan";
import { KalenderInteraktif } from "@/components/kalender-interaktif";
import { ambilKalender, akhirEvent, awalEvent, bacaBulan, eventModa, kisiBulan, kunciBulan } from "@/lib/kalender";

export const revalidate = 900;

type Search = { month?: string; bulan?: string };

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "calendar" });
  return pageMetadata({ locale, path: "/calendar", title: t("title"), description: t("lead"),
    og: { eyebrow: "IYSA", heading: t("title") } });
}

const HARI: Record<Locale, string[]> = {
  id: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

/**
 * Kalender kegiatan IYSA — dari dasbor (`_kalender`): jadwal kegiatan dan
 * tanggal penting tiap edisi. Satu layar: kalender bulan + panel hari terpilih
 * + ringkasan event bulan ini, bukan daftar agenda sepanjang halaman.
 */
export default async function CalendarPage({
  params, searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Search>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("calendar");
  const { tahun, bulan } = bacaBulan(((sp) => sp.month ?? sp.bulan)(await searchParams));

  const kunci = kunciBulan(tahun, bulan);
  const akhir = `${kunci}-${String(new Date(Date.UTC(tahun, bulan, 0)).getUTCDate()).padStart(2, "0")}`;
  /* Jendela tahun ±2 bulan: rentang kompetisi daring/luring utuh, termasuk
     event yang melintas tahun. Kalender kini per event saja (2026-12-02). */
  const dataTahun = await ambilKalender(`${tahun - 1}-11-01`, `${tahun + 1}-02-28`, locale);
  const semuaEvent = eventModa(dataTahun ?? []).map((e) => ({ ...e, seri: slugSeri(e.akronim), logo: e.logo ? gambarDashboard(e.logo, 96) : null }));
  const eventTahun = semuaEvent.filter((e) => awalEvent(e).startsWith(String(tahun)));
  const eventBulan = semuaEvent.filter((e) => awalEvent(e) <= akhir && akhirEvent(e) >= `${kunci}-01`);

  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const tahunKini = Number(hariIni.slice(0, 4));
  const tahunPilihan = Array.from({ length: tahunKini + 2 - 2018 + 1 }, (_, i) => 2018 + i);
  if (!tahunPilihan.includes(tahun)) tahunPilihan.push(tahun);
  tahunPilihan.sort((a, b) => b - a);
  const loc = locale === "en" ? "en-GB" : "id-ID";
  const namaBulan = Array.from({ length: 12 }, (_, i) =>
    new Date(Date.UTC(2000, i, 1)).toLocaleDateString(loc, { month: "long", timeZone: "UTC" }));

  return (
    <>
      <PageHeader ikon="calendar-days"
        eyebrow="IYSA"
        title={t("title")}
        bawah={<PilihBulan tahun={tahun} bulan={bulan} namaBulan={namaBulan} tahunPilihan={tahunPilihan}
            label={{ bulan: t("pickMonth"), tahun: t("pickYear"), sebelum: t("prev"), sesudah: t("next"), kini: t("today") }} />}
      />

      <Section padat>
        {dataTahun === null ? (
          <EmptyState title={t("unavailable")} />
        ) : (
          <KalenderInteraktif
            key={kunci}
            kisi={kisiBulan(tahun, bulan)}
            eventBulan={eventBulan}
            eventTahun={eventTahun}
            tahun={tahun}
            hariIni={hariIni}
            locale={locale}
            teks={{
              hari: HARI[locale],
              kosongHari: t("emptyDay"),
              kosongBulan: t("empty"),
              eventBulanIni: t("eventsThisMonth"),
              agendaSatu: t("count", { count: 1 }).replace("1", "#"),
              agendaBanyak: t("count", { count: 2 }).replace("2", "#"),
              lagi: t("more"),
              penting: t("deadline"),
              kegiatan: t("activity"),
              daring: t("online"),
              luring: t("offline"),
              situsResmi: t("officialSite"),
              legendaKegiatan: t("legendActivityShort"),
              legendaPenting: t("legendDeadlineShort"),
            }}
          />
        )}

      </Section>
    </>
  );
}
