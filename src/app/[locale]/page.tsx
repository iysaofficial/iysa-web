import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

import { Section, MoreLink, Pill, ButtonLink } from "@/components/ui";
import { MitraMarquee } from "@/components/mitra-marquee";
import { HitungMundur } from "@/components/hitung-mundur";
import { SubscribeForm } from "@/components/subscribe-form";
import { EventCard } from "@/components/event-card";
import { HeroAtom } from "@/components/hero-atom";
import { HeroFoto } from "@/components/hero-foto";
import { HeroSiluet } from "@/components/hero-siluet";
import { fotoHero } from "@/content/hero-foto";
import { statusEvent, waktuEvent } from "@/lib/event-seri";
import { PartnerWall } from "@/components/partner-wall";
import { ambilMitraMaster } from "@/lib/mitra-dashboard";
import { EdisiDashboardKartu } from "@/components/edisi-dashboard-kartu";
import { EtalaseEdisi, type PratinjauEdisi } from "@/components/etalase-edisi";
import { ambilSemuaSeriDashboard, milikSitus, pendaftaranLewat, gambarDashboard, bannerSeragam } from "@/lib/dashboard-event";
import { KurasiPanel } from "@/components/kurasi-panel";
import { pageMetadata } from "@/lib/seo";
import { stats, allEvents, allAffiliates } from "@/lib/data";
import { semuaTerbitan } from "@/lib/newsletter";
import { ambilKalender, ratakan } from "@/lib/kalender";
import { judulNewsletter } from "@/lib/teks-event";
import { affiliateNames } from "@/content/affiliates";
import { mediaPartners } from "@/content/external";
import { judul } from "@/lib/judul";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  return pageMetadata({
    locale,
    path: "/",
    title: "IYSA - Indonesian Young Scientist Association",
    description: t("heroBody"),
    ogTitle: "IYSA - Indonesian Young Scientist Association",
    og: { eyebrow: "IYSA", heading: t("heroTitle"), meta: t("heroLead") },
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const s = stats();

  /* Enam event untuk seksi "Yang sedang berjalan".
   *
   * Versi sebelumnya mengurutkan menurut ada-tidaknya `registrationUrl` —
   * dan KE-66 event punya URL pendaftaran, jadi pengurutannya tidak berefek
   * apa pun. Yang tampil enam event pertama menurut ID internal: semuanya
   * 2024, semuanya sudah selesai, di bawah judul "Yang sedang berjalan".
   *
   * Sekarang urutannya memakai status yang dihitung dari tanggal: pendaftaran
   * terbuka dulu, lalu yang akan datang, lalu yang paling baru selesai —
   * masing-masing dari yang paling dekat waktunya. Judulnya jadi benar.
   */
  const events = allEvents();
  const peringkat = { terbuka: 0, akan: 1, selesai: 2 } as const;
  const kini = new Date();
  const featured = [...events]
    .sort((a, b) => {
      const beda = peringkat[statusEvent(a, kini)] - peringkat[statusEvent(b, kini)];
      if (beda !== 0) return beda;
      // Dalam kelompok yang sama: yang belum lewat diurut dari yang terdekat,
      // yang sudah lewat dari yang paling baru.
      return statusEvent(a, kini) === "selesai"
        ? waktuEvent(b) - waktuEvent(a)
        : waktuEvent(a) - waktuEvent(b);
    })
    .slice(0, 10);
  const bhsTgl = locale === "en" ? "en-GB" : "id-ID";
  const fTgl = (v: string | null) => (v ? new Date(`${v}T00:00:00Z`).toLocaleDateString(bhsTgl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null);
  const keEtalase = (daftar: typeof seriDasbor): PratinjauEdisi[] =>
    daftar.map((e) => ({
      akronim: e.akronim,
      tahun: e.tahun,
      nama: e.nama,
      gambar: e.foto ? gambarDashboard(e.foto, 960) : e.banner && !bannerSeragam(e.banner) ? gambarDashboard(e.banner, 960) : null,
      logo: e.logo ? gambarDashboard(e.logo, 256) : null,
      keterangan: [fTgl(e.mulai), fTgl(e.selesai)].filter(Boolean).join(" – ") || null,
    }));
  const labelEtalase = {
    geser: locale === "en" ? "Swipe or scroll sideways to see more →" : "Geser ke samping untuk melihat lainnya →",
    sebelum: locale === "en" ? "Previous" : "Sebelumnya",
    sesudah: locale === "en" ? "Next" : "Berikutnya",
  };

  const { terbitan } = await semuaTerbitan();
  /* Seksi partner: master institusi mitra Divisi Kemitraan (dasbor). */
  const mitraMaster = await ambilMitraMaster();
  /* Beranda (permintaan Pras, 2026-11-20): UNIKOM, UP, Warmadewa, YPBI tidak
     dipajang di sini (tetap ada di /partners). Dinding logo hanya baris penuh
     (kelipatan 6 = 2/3/6 kolom); sisanya ikut daftar nama di bawahnya. */
  const SEMBUNYI_BERANDA = new Set(["UNIKOM", "UP", "UNIVERSITAS WARMADEWA", "YPBI"]);
  /* "Mitra Internasional dan Nasional" (2026-12-02, pemilik): hanya mitra
     berunsur AKADEMISI yang dipajang di beranda. */
  const mitraBeranda = (mitraMaster ?? []).filter(
    (m) => m.unsur === "akademisi" && !SEMBUNYI_BERANDA.has((m.singkatan ?? "").toUpperCase()) && !SEMBUNYI_BERANDA.has(m.nama.toUpperCase()),
  );
  const berlogo = mitraBeranda.filter((m) => m.logo);
  const pilMitra = mitraBeranda.filter((m) => !m.logo);

  /* Agenda terdekat: satu kegiatan per edisi, lima ke depan (kalender dasbor). */
  const hariIni = kini.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const sampai = new Date(kini.getTime() + 200 * 86_400_000).toISOString().slice(0, 10);
  const kal = (await ambilKalender(hariIni, sampai, locale)) ?? [];
  const sudah = new Set<string>();
  const agendaDekat = ratakan(kal)
    .filter((e) => e.tanggal >= hariIni && !sudah.has(e.edisi.akronim) && (sudah.add(e.edisi.akronim), true))
    .slice(0, 5)
    .map((e) => {
      const tgl = new Date(`${e.tanggal}T00:00:00Z`);
      const bhs = locale === "en" ? "en-GB" : "id-ID";
      const sisa = Math.round((Date.parse(`${e.tanggal}T00:00:00Z`) - Date.parse(`${hariIni}T00:00:00Z`)) / 86_400_000);
      return {
        hari: tgl.toLocaleDateString(bhs, { day: "numeric", timeZone: "UTC" }),
        bulan: tgl.toLocaleDateString(bhs, { month: "short", timeZone: "UTC" }).replace(".", ""),
        namaHari: tgl.toLocaleDateString(bhs, { weekday: "long", timeZone: "UTC" }),
        sisa,
        bulanKey: e.tanggal.slice(0, 7),
        judul: e.judul,
        penting: e.jenis === "penting",
        edisi: `${e.edisi.akronim} ${e.edisi.tahun}`,
        tanggalIso: e.tanggal,
        logo: e.edisi.logo,
      };
    });
  const latestIssue = terbitan.find((i) => i.hasPdf);

  /* Edisi yang pendaftarannya benar-benar dibuka menurut dashboard. Ini satu-
     satunya sumber yang tahu saklarnya, dan sebagian edisi di sini belum
     pernah ada di data warisan sama sekali. Seri yang belum dipin panitia
     tidak menjawab, dan beranda diam-diam tampil tanpa blok ini. */
  const seriDasbor = [...(await ambilSemuaSeriDashboard()).values()].filter(milikSitus);
  const semuaDibuka = seriDasbor
    .filter((e) => e.pendaftaranDibuka)
    .sort((a, b) => (a.pendaftaranTutup ?? "9999").localeCompare(b.pendaftaranTutup ?? "9999"));
  /* Semua yang dibuka tampil di etalase geser (2026-12-01), bukan tiga saja. */
  const dibuka = semuaDibuka;
  /* Edisi yang belum selesai dan pendaftarannya belum tutup (tanggal dasbor),
     selain tiga di atas. */
  const sudahTampil = new Set(dibuka.map((e) => e.id));
  const akanDatang = seriDasbor
    .filter((e) => e.status !== "selesai" && !pendaftaranLewat(e, hariIni) && !sudahTampil.has(e.id))
    .sort((a, b) => (a.mulai ?? "9999").localeCompare(b.mulai ?? "9999"))
    .slice(0, 6);

  return (
    <>
      {/* ── Hero (konsep GYSO): bidang navy bergradasi + logo IYSA 3D ── */}
      {/* Setinggi layar (dikurangi header) supaya tepi bawahnya — lurus saat
          dibuka, melengkung saat digulir — benar-benar terlihat berubah. */}
      <section className="busur-gulir relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden bg-[#0b2948] text-white">
        {/* Latar foto momen event dari dokumentasi dasbor (berganti pelan),
            dilapisi navy pekat di sisi teks. Pilihan fotonya: content/hero-foto.ts. */}
        <HeroFoto foto={fotoHero} />
        {/* Siluet garis tipis: ikon sains + rasi bintang + orbit (di atas foto, di bawah teks). */}
        <HeroSiluet />
        <div className="shell grid w-full items-center gap-10 pt-[64vw] pb-24 md:grid-cols-12 md:pt-36 md:pb-28">
          <div className="md:col-span-7">
            <h1 className="rise max-w-[16ch] font-serif text-[clamp(2.6rem,1.4rem+5vw,5.5rem)] leading-[1.03] tracking-[-0.02em] text-white">
              {t("heroTitle")}
            </h1>
            <p className="rise mt-6 max-w-[54ch] font-sans text-lead text-white/85">{t("heroBody")}</p>
            <div className="rise mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/events" tone="putih">{t("ctaEvents")}</ButtonLink>
              <ButtonLink href="/about" tone="garis-terang">{t("ctaProfile")}</ButtonLink>
            </div>
          </div>
          {/* Lambang IYSA tiga dimensi, bergerak. Warnanya dibaca dari --logo-*:
              selagi di hero navy dipakai orbit putih + teal/oranye jenuh dan bola
              dunia putih berbenua biru (warnaHero), tanpa sorot. */}
          <div className="md:col-span-5">
            <HeroAtom className="mx-auto md:mr-0 md:ml-auto"
              warnaHero={{ navy: "#ffffff", teal: "#2ec4b6", coral: "#ff6b4a", "bola-benua": "#1f5fae", "bola-badan": "#ffffff" }} />
          </div>
        </div>
      </section>

      {/* ── Pita info navy ── */}
      {/* ── Linimasa agenda terdekat (kalender dasbor) ── */}
      {agendaDekat.length > 0 && (
        <section className="border-b border-[var(--line)]">
          <div className="shell py-16 md:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("timelineTitle"))}</h2>
              <MoreLink href="/calendar">{t("timelineAll")}</MoreLink>
            </div>
            {/* Kartu tanggal (2026-12-01, Pras: "terlihat kaku"). Ponsel: geser
                mendatar; layar lebar: lima kartu sebaris. Tiap kartu = blok
                tanggal, judul kegiatan, edisi + logo, dan sisa hari. */}
            {/* Kalender sobek (2026-12-01): tiap tanggal jadi lembar kalender
                meja — cincin pengikat, pita bulan, angka raksasa. Agenda
                terdekat lebih besar dengan hitung mundur yang berdetak. */}
            <ol className="tanpa-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-3 pb-4 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
              {agendaDekat.map((a, k) => (
                <li key={k} className={`w-[70%] shrink-0 snap-start sm:w-[42%] lg:w-auto ${k === 0 ? "lg:col-span-2" : ""}`}>
                  <Link href={`/calendar?month=${a.bulanKey}`} className={`kalender-sobek group ${k === 0 ? "kalender-sobek-utama" : ""} ${a.penting ? "kalender-sobek-penting" : ""}`}>
                    <span aria-hidden className="kalender-sobek-cincin"><i /><i /></span>
                    <span className="kalender-sobek-pita">
                      <span>{a.bulan}</span>
                      <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] tracking-[0.04em] whitespace-nowrap">{a.sisa <= 0 ? t("timelineToday") : a.sisa === 1 ? t("timelineTomorrow") : t("timelineDays", { count: a.sisa })}</span>
                    </span>
                    <span className="flex flex-1 flex-col px-5 pt-3 pb-5">
                      <span className="flex items-end gap-3">
                        <span className="kalender-sobek-hari tnum">{a.hari}</span>
                        <span className="pb-2 text-[13px] text-[var(--ink-faint)] capitalize">{a.namaHari}</span>
                      </span>
                      <span className={`mt-2 font-serif leading-snug text-[var(--ink)] group-hover:text-[var(--teal)] ${k === 0 ? "text-[21px]" : "text-[16.5px]"}`}>{a.judul}</span>
                      {k === 0 && a.tanggalIso && (
                        <span className="mt-4">
                          <HitungMundur tanggal={a.tanggalIso} label={locale === "en" ? { hari: "days", jam: "hrs", menit: "min", detik: "sec" } : { hari: "hari", jam: "jam", menit: "mnt", detik: "dtk" }} />
                        </span>
                      )}
                      <span className="mt-auto flex items-center gap-2 pt-4 text-[12.5px] font-semibold text-[var(--ink-muted)]">
                        {a.logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={gambarDashboard(a.logo, 128)} alt="" width={28} height={28} loading="lazy" className="h-7 w-7 rounded-[50%_50%_50%_18%] bg-white object-contain p-0.5 shadow-[var(--bayang-1)]" />
                        ) : null}
                        {a.edisi}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ── Pendaftaran terbuka ───────────────────────────────────────
          Mendahului sorotan event. Pengunjung beranda yang datang untuk ikut
          lomba menanyakan satu hal lebih dulu — mana yang masih bisa saya
          daftari sekarang — dan hanya dashboard yang tahu jawabannya. */}
      {dibuka.length > 0 && (
        <section className="mt-6 md:mt-10">
          <EtalaseEdisi
            pratinjau={keEtalase(dibuka)}
            label={labelEtalase}
            judul={<h2 className="font-serif text-title text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.4)]">{judul(t("openNowTitle"))}</h2>}
          >
            {dibuka.map((e) => (
              <EdisiDashboardKartu key={e.id} edisi={e} />
            ))}
          </EtalaseEdisi>
        </section>
      )}

      {/* ── Akan datang (dasbor) ───────────────────────────────────
          Dulu dari data warisan situs lama (poster, judul, tanggal yang sudah
          tidak sesuai, termasuk event yang sudah selesai). Sejak 2026-11-20
          (permintaan Pras): edisi dasbor yang belum selesai, di luar yang
          sudah tampil di "Pendaftaran terbuka", urut dari yang terdekat.
          Bila dasbor tidak terjangkau, kembali ke daftar warisan. */}
      {akanDatang.length > 0 ? (
        <Section>
          <EtalaseEdisi
            ragam="geser"
            pratinjau={keEtalase(akanDatang)}
            label={labelEtalase}
            judul={<h2 className="font-serif text-title text-[var(--ink)]">{judul(t("upcomingTitle"))}</h2>}
            aksi={<MoreLink href="/events">{t("eventsAll")}</MoreLink>}
          >
            {akanDatang.map((e) => (
              <EdisiDashboardKartu key={e.id} edisi={e} />
            ))}
          </EtalaseEdisi>
        </Section>
      ) : seriDasbor.length === 0 ? (
        <Section
          eyebrow={t("eventsEyebrow")}
          title={t("eventsTitle")}
          action={<MoreLink href="/events">{t("eventsAll")}</MoreLink>}
        >
          <ul className="muncul-anak grid grid-cols-2 gap-4 lg:grid-cols-3 lg:gap-5">
            {featured.map((e) => (
              <li key={e.slug} className="flex">
                <EventCard event={e} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {/* ── Kurasi Puspresnas ─────────────────────────────────────────
          Duduk tepat setelah daftar event: di situlah pengunjung sedang
          menimbang mau ikut atau tidak, dan pengakuan resmi kementerian
          adalah yang membedakan ajang IYSA dari lomba biasa. Isinya, dan
          alasan ia satu-satunya blok berwarna penuh di halaman ini, ada di
          komponennya. */}
      <KurasiPanel locale={locale} />

      {/* ── Mitra ─────────────────────────────────────────────────── */}
      <Section
        eyebrow={t("partnersEyebrow")}
        title={t("partnersTitle")}
        action={
          mitraMaster ? (
            <MoreLink href="/partners#institutions">{t("partnersMasterAll", { count: mitraMaster.length })}</MoreLink>
          ) : (
            <MoreLink href="/partners">{t("partnersAll", { count: allAffiliates().length })}</MoreLink>
          )
        }
      >
        {mitraMaster ? (
          /* Master data Divisi Kemitraan di dasbor (2026-11-20, permintaan
             Pras): yang berlogo tampil di dinding bernama, sisanya sebagai
             nama saja — tidak ada mitra yang tersebut dua kali. */
          /* Dua pita logo berjalan berlawanan arah (2026-12-01); mitra tanpa
             logo diringkas jadi satu baris nama + tautan ke daftar lengkap. */
          <div>
            <MitraMarquee mitra={berlogo} />
            {pilMitra.length > 0 && (
              <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-[var(--ink-muted)]">
                <span className="font-semibold text-[var(--ink)]">{locale === "en" ? "Also with" : "Juga bersama"}</span>
                {pilMitra.slice(0, 5).map((m, i) => (
                  <span key={m.id}>
                    {m.nama}
                    {i < Math.min(5, pilMitra.length) - 1 ? "," : ""}
                  </span>
                ))}
                {pilMitra.length > 5 && (
                  <Link href="/partners#institutions" className="kapsul ml-1 border border-[var(--line)] px-3 py-0.5 text-[13px] font-semibold text-[var(--teal)] hover:border-[var(--teal)]">
                    +{pilMitra.length - 5} {locale === "en" ? "more" : "lainnya"}
                  </Link>
                )}
              </p>
            )}
          </div>
        ) : (
          /* Cadangan bila dasbor tidak terjangkau: daftar warisan situs lama. */
          <>
            <ul className="flex flex-wrap gap-2">
              {allAffiliates().map((a) => (
                <li key={a.slug}>
                  <Link
                    href={`/partners/${a.slug}`}
                    className="kapsul inline-flex border border-[var(--line)] px-4 py-1.5 text-[13.5px] text-[var(--ink-muted)] transition-colors duration-[var(--gerak-cepat)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
                  >
                    {affiliateNames[a.slug] ?? a.name}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-12">
              <h3 className="eyebrow">{t("partnersWallTitle")}</h3>
              <p className="mt-2 mb-6 max-w-[52ch] text-[14.5px] text-[var(--ink-muted)]">
                {t("partnersWallLead", { count: s.partners })}
              </p>
              <PartnerWall batas={12} />
              <div className="mt-5">
                <MoreLink href="/partners#institutions">{t("partnersWallAll", { count: s.partners })}</MoreLink>
              </div>
            </div>
          </>
        )}

        <div>
          {/* Mitra media. Situs lama memberinya seksi sendiri di beranda; itu
              tidak ikut pindah sama sekali, jadi satu-satunya mitra media IYSA
              tak tersebut di mana pun. Ia menumpang di sini alih-alih diberi
              seksi sendiri — satu logo di bawah judul selebar layar akan
              terbaca sebagai ruang kosong, bukan sebagai pengakuan. */}
          <div className="mt-10 border-t border-[var(--line)] pt-8">
            <h3 className="eyebrow">{t("mediaPartnersTitle")}</h3>
            <ul className="mt-4 flex flex-wrap gap-4">
              {mediaPartners.map((m) => (
                /* Tanpa ubin terang `sel-logo` yang dipakai dinding mitra:
                   logo ini sudah membawa latarnya sendiri yang gelap, jadi
                   alas terang di baliknya cuma jadi bingkai canggung. */
                <li key={m.name} className="orbit grid h-20 w-44 place-items-center overflow-hidden border border-[var(--line)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.logo}
                    alt={m.name}
                    width={176}
                    height={80}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* Pita "N event dibuka" dihapus (2026-12-02): bertabrakan dengan
          gelembung merch di pojok kanan bawah ponsel. */}

      {/* ── Newsletter ────────────────────────────────────────────── */}
      <Section sunk>
        <div className="grid gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-7">
            <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("newsletterTitle"))}</h2>
            <p className="mt-3 max-w-[52ch] font-sans text-[var(--ink-muted)]">{t("newsletterBody")}</p>
            {latestIssue && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Pill tone="teal">{latestIssue.year}</Pill>
                <MoreLink href={`/newsletter/${latestIssue.slug}`}>
                  {judulNewsletter(latestIssue, locale)}
                </MoreLink>
              </div>
            )}
            <div className="mt-7">
              <MoreLink href="/newsletter">{t("newsletterAll")}</MoreLink>
            </div>
          </div>
          <div className="md:col-span-5">
            <SubscribeForm />
          </div>
        </div>
      </Section>
    </>
  );
}
