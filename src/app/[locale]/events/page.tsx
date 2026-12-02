import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

import { PageHeader, MoreLink, Section } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { atributEvent, atributEdisi, atributSeri, opsiTahun } from "@/lib/atribut-saring";
import { SeriKartu } from "@/components/seri-kartu";
import { pageMetadata } from "@/lib/seo";
import { allEvents } from "@/lib/data";
import { tahunEvent } from "@/lib/teks-event";
import { statusEvent, waktuEvent, kelompokkanSeri, gabungSeriDashboard } from "@/lib/event-seri";
import { ambilSemuaSeriDashboard, milikSitus, pendaftaranLewat, gambarDashboard, bannerSeragam } from "@/lib/dashboard-event";
import { EdisiDashboardKartu } from "@/components/edisi-dashboard-kartu";
import { EtalaseEdisi } from "@/components/etalase-edisi";
import { LinimasaEvent } from "@/components/linimasa-event";
import { posterUrl } from "@/lib/assets";
import { akronimEvent, judulEvent } from "@/lib/teks-event";
import { judul } from "@/lib/judul";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "events" });
  return pageMetadata({
    locale,
    path: "/events",
    title: t("title"),
    description: t("lead"),
    og: { eyebrow: "IYSA", heading: t("title"), meta: t("count", { count: allEvents().length }) },
  });
}


/**
 * Halaman event.
 *
 * ── Kenapa susunannya begini ─────────────────────────────────────────────
 *
 * Versi sebelumnya: 66 kartu dalam satu kisi rata, diurutkan menurut ID
 * internal, sehingga event 2024 dan 2026 berselang-seling. Tidak ada cara
 * menjawab dua pertanyaan yang paling sering dibawa pengunjung — "apa yang
 * bisa saya ikuti sekarang?" dan "seri ini sudah jalan berapa kali?"
 *
 * Sekarang halaman menjawab keduanya berurutan:
 *
 *   1. Pendaftaran terbuka — dihitung dari tanggal, bukan ditandai tangan
 *   2. Akan datang         — sudah terjadwal tapi pendaftarannya tidak buka
 *   3. Semua seri          — 45 seri, tiap edisinya berjejer dari yang terbaru
 *
 * Tidak ada yang disembunyikan: seluruh 66 edisi tetap tampil, termasuk yang
 * sudah lama selesai. Yang berubah cuma urutannya jadi punya arti.
 *
 * ── Saat saringan aktif ──────────────────────────────────────────────────
 *
 * Susunan bertingkat itu dilewati dan hasilnya ditampilkan rata. Orang yang
 * mengetik pencarian sedang mencari satu hal tertentu; mengelompokkannya lagi
 * per seri justru menyembunyikan yang dia cari di balik satu lapis lagi.
 */
export default async function EventsPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("events");


  const kini = new Date();
  const fTgl = (v: string | null) => (v ? new Date(`${v}T00:00:00Z`).toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null);
  const semua = allEvents();
  const terbuka = semua
    .filter((e) => statusEvent(e, kini) === "terbuka")
    .sort((a, b) => waktuEvent(a) - waktuEvent(b));
  const akan = semua
    .filter((e) => statusEvent(e, kini) === "akan")
    .sort((a, b) => waktuEvent(a) - waktuEvent(b));
  const seriWarisan = kelompokkanSeri(semua);

  /* Data dari database dashboard. Hanya seri yang sudah "dipin" panitia yang
     menjawab; sisanya diam-diam tetap memakai data warisan situs lama. Karena
     itu blok ini tidak pernah bisa menggagalkan halaman — paling buruk ia
     kosong. Lihat src/lib/dashboard-event.ts. */
  const dariDashboard = await ambilSemuaSeriDashboard();
  /* Hanya ajang IYSA/YPBI; seri IYORA dan ICGI punya portal sendiri. */
  const dashSitus = [...dariDashboard.values()].filter(milikSitus);
  /* Seri yang hanya ada di dasbor (lahir setelah migrasi, mis. IASCAI) ikut
     tampil di arsip — sebelumnya daftar seri hanya dibangun dari data warisan. */
  const seri = gabungSeriDashboard(seriWarisan, dashSitus);
  const dibuka = dashSitus
    .filter((e) => e.pendaftaranDibuka)
    .sort((a, b) => (a.pendaftaranTutup ?? "").localeCompare(b.pendaftaranTutup ?? ""));

  /* Edisi warisan dari seri yang sudah punya data dashboard dibuang dari dua
     seksi teratas. Kalau tidak, satu seri bisa muncul dua kali dengan tanggal
     yang berbeda — satu hasil tebakan atas kalimat bebas, satu dari kolom
     tanggal sungguhan — dan pengunjung tidak punya cara tahu mana yang benar.
     Di arsip mereka tetap tampil: di sana yang diperlihatkan riwayat, bukan
     ajakan mendaftar. */
  const slugDiambilAlih = new Set(
    seri
      .filter((x) => dariDashboard.has(x.akronim.toUpperCase()))
      .flatMap((x) => x.edisi.map((e) => e.slug)),
  );
  const terbukaWarisan = terbuka.filter((e) => !slugDiambilAlih.has(e.slug));
  const akanWarisan = akan.filter((e) => !slugDiambilAlih.has(e.slug));
  /* Edisi terjadwal menurut dasbor: pendaftaran belum dibuka dan acaranya
     BELUM mulai. Yang sedang berlangsung tidak disebut "akan datang". */
  const hariIni = kini.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const akanDashboard = dashSitus
    .filter((e) => e.status === "akan" && (e.mulai ?? e.pendaftaranBuka ?? "") > hariIni && !pendaftaranLewat(e, hariIni))
    .sort((a, b) => (a.mulai ?? a.pendaftaranBuka ?? "").localeCompare(b.mulai ?? b.pendaftaranBuka ?? ""));

  const daftarTahun = opsiTahun(
    ...semua.map((e) => tahunEvent(e.title)),
    ...dashSitus.flatMap((e) => [e.tahun, ...e.tahunEdisi]),
  );

  return (
    <>
      {/* Kepala halaman baku, ditambah satu pita saringan di slot `bawah`.
          Ringkasan halaman sengaja tidak dikirim: di kepala seringkas ini ia
          menggantung di kolom tengah tanpa apa pun untuk diratakan, dan
          pemilik situs menilainya tidak pada tempatnya. Deskripsi halamannya
          tetap hidup di metadata untuk mesin pencari. */}
      <PageHeader ikon="trophy"
        eyebrow={t("eyebrow")}
        title={t("title")}
        count={semua.length}
        countLabel={`${t("count", { count: semua.length })} · ${t("seriesCount", { count: seri.length })}`}
        bawah={
          <PenyaringDaftar
            wadah="daftar-event"
            placeholder={t("searchPlaceholder")}
            grup={[
              { kunci: "status", label: "Status", opsi: [
                { nilai: "terbuka", label: t("statusRegOpen") },
                { nilai: "akan", label: t("statusUpcoming") },
                { nilai: "selesai", label: t("statusDone") },
              ] },
              { kunci: "level", label: t("filterLevel"), opsi: [
                { nilai: "national", label: t("levelNational") },
                { nilai: "international", label: t("levelInternational") },
              ] },
              { kunci: "mode", label: t("filterMode"), opsi: [
                { nilai: "online", label: t("modeOnline") },
                { nilai: "onsite", label: t("modeOnsite") },
                { nilai: "hybrid", label: t("modeHybrid") },
              ] },
              { kunci: "year", label: locale === "en" ? "Year" : "Tahun", opsi: daftarTahun },
            ]}
          />
        }
      />

      <div id="daftar-event">
        <div className="shell pt-8 empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-4">
          <KosongSaring teks={t("empty")} />
        </div>
          {/* Satu seksi, dua asal data. Kartu dashboard didahulukan: itu
              satu-satunya sumber yang tahu pendaftaran mana yang BENAR-BENAR
              dibuka sekarang — saklarnya ada di dashboard, dan sebagian edisi
              di sini bahkan belum pernah ada di situs lama. Menjadikannya dua
              seksi terpisah berarti dua judul "Pendaftaran terbuka" di satu
              halaman, yang membingungkan tanpa memberi apa pun. */}
          {/* Pendaftaran terbuka: etalase berlatar banner (jernih → buram),
              putar otomatis, kartu dipilih dengan klik — sama dengan beranda. */}
          {(dibuka.length > 0 || terbukaWarisan.length > 0) && (
            <div data-item-grup className="py-6 md:py-10">
              <EtalaseEdisi
                pratinjau={[
                  ...dibuka.map((e) => ({
                    akronim: e.akronim,
                    tahun: e.tahun,
                    nama: e.nama,
                    gambar: e.foto ? gambarDashboard(e.foto, 960) : e.banner && !bannerSeragam(e.banner) ? gambarDashboard(e.banner, 960) : null,
                    logo: e.logo ? gambarDashboard(e.logo, 256) : null,
                    keterangan: [fTgl(e.mulai), fTgl(e.selesai)].filter(Boolean).join(" – ") || null,
                  })),
                  ...terbukaWarisan.map((e) => ({
                    akronim: akronimEvent(e.title),
                    tahun: tahunEvent(e.title) ?? "",
                    nama: judulEvent(e.title),
                    gambar: posterUrl(e.poster),
                    logo: null,
                    keterangan: e.dates,
                  })),
                ]}
                atributKartu={[...dibuka.map((e) => atributEdisi(e)), ...terbukaWarisan.map((e) => atributEvent(e, kini))]}
                label={{ geser: "", sebelum: locale === "en" ? "Previous" : "Sebelumnya", sesudah: locale === "en" ? "Next" : "Berikutnya" }}
                judul={
                  <div>
                    <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.14em] uppercase backdrop-blur-sm">
                      <span aria-hidden className="titik-elektron hidup text-[#7fe3d6]" />
                      {t("nowEyebrow")}
                    </p>
                    <h2 className="mt-3 font-serif text-title text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.4)]">{judul(t("openTitle"))}</h2>
                  </div>
                }
              >
                {[
                  ...dibuka.map((e) => <EdisiDashboardKartu key={e.id} edisi={e} />),
                  ...terbukaWarisan.map((e) => <EventCard key={e.slug} event={e} />),
                ]}
              </EtalaseEdisi>
            </div>
          )}

          {/* Akan datang: linimasa mendatar bersimpul tanggal + hitung mundur. */}
          {(akanDashboard.length > 0 || akanWarisan.length > 0) && (
            <div data-item-grup><Section eyebrow={t("scheduledEyebrow")} title={t("upcomingTitle")} lead={t("upcomingLead")} sunk>
              <LinimasaEvent
                locale={locale}
                items={[
                  ...akanDashboard.map((e) => ({
                    kunci: e.id,
                    mulai: e.mulai,
                    akronim: e.akronim,
                    tahun: e.tahun,
                    nama: e.nama,
                    logo: e.logo ? gambarDashboard(e.logo, 128) : null,
                    info: [e.lingkup === "international" ? t("levelInternational") : e.lingkup === "national" ? t("levelNational") : null, e.moda === "online" ? t("modeOnline") : e.moda === "offline" ? t("modeOnsite") : e.moda === "hybrid" ? t("modeHybrid") : null].filter(Boolean).join(" · ") || null,
                    href: `/events/series/${e.akronim.toLowerCase()}/${e.tahun}`,
                    atribut: atributEdisi(e),
                  })),
                  ...akanWarisan.map((e) => ({
                    kunci: e.slug,
                    mulai: null,
                    akronim: akronimEvent(e.title),
                    tahun: tahunEvent(e.title) ?? "",
                    nama: judulEvent(e.title),
                    logo: null,
                    info: e.dates,
                    href: `/events/${e.slug}`,
                    atribut: atributEvent(e, kini),
                  })),
                ]}
              />
            </Section></div>
          )}

          <div data-item-grup><Section eyebrow={t("archiveEyebrow")} title={t("seriesTitle")} lead={t("seriesLead")}>
            {/* Kisi, bukan daftar baris. Arsip dipakai untuk memindai: yang
                ditanyakan pengunjung lebih dulu adalah seri apa saja yang ada,
                bukan edisi mana saja di dalamnya. Alasan lengkapnya ada di
                komponen kartunya. */}
            <ul className="grid grid-cols-1 muncul-anak gap-4 sm:grid-cols-2 lg:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {seri.map((s) => (
                <li key={s.slug} className="flex" {...atributSeri(s, dariDashboard.get(s.akronim.toUpperCase()), kini)}>
                  <SeriKartu seri={s} dash={dariDashboard.get(s.akronim.toUpperCase())} />
                </li>
              ))}
            </ul>
          </Section></div>
      </div>

      <div className="shell pb-16">
        {/* Ekosistem domain — satu-satunya tempat 34 situs event IYSA tercatat. */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-8">
          <div>
            <p className="eyebrow">{t("sites")}</p>
            <p className="mt-2 max-w-[52ch] text-[15px] text-[var(--ink-muted)]">{t("sitesLead")}</p>
          </div>
          <MoreLink href="/events/sites">{t("sites")}</MoreLink>
        </div>
      </div>
    </>
  );
}
