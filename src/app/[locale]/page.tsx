import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

import { Section, StatRow, MoreLink, Pill } from "@/components/ui";
import { SubscribeForm } from "@/components/subscribe-form";
import { EventCard } from "@/components/event-card";
import { HeroAtom } from "@/components/hero-atom";
import { HeroFoto } from "@/components/hero-foto";
import { fotoHero } from "@/content/hero-foto";
import { statusEvent, waktuEvent } from "@/lib/event-seri";
import { PartnerWall } from "@/components/partner-wall";
import { MitraMasterWall } from "@/components/mitra-master-wall";
import { ambilMitraMaster, situsMitra } from "@/lib/mitra-dashboard";
import { EdisiDashboardKartu, KisiKartuEdisi } from "@/components/edisi-dashboard-kartu";
import { ambilSemuaSeriDashboard, milikSitus, pendaftaranLewat, gambarDashboard } from "@/lib/dashboard-event";
import { KurasiPanel } from "@/components/kurasi-panel";
import { PitaDaftar } from "@/components/pita-daftar";
import { pageMetadata } from "@/lib/seo";
import { stats, allEvents, allAffiliates } from "@/lib/data";
import { semuaTerbitan } from "@/lib/newsletter";
import { ambilKalender, ratakan } from "@/lib/kalender";
import { judulNewsletter } from "@/lib/teks-event";
import { affiliateNames } from "@/content/affiliates";
import { mediaPartners } from "@/content/external";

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
    .slice(0, 6);

  const { terbitan } = await semuaTerbitan();
  /* Seksi partner: master institusi mitra Divisi Kemitraan (dasbor). */
  const mitraMaster = await ambilMitraMaster();
  /* Beranda (permintaan Pras, 2026-11-20): UNIKOM, UP, Warmadewa, YPBI tidak
     dipajang di sini (tetap ada di /mitra). Dinding logo hanya baris penuh
     (kelipatan 6 = 2/3/6 kolom); sisanya ikut daftar nama di bawahnya. */
  const SEMBUNYI_BERANDA = new Set(["UNIKOM", "UP", "UNIVERSITAS WARMADEWA", "YPBI"]);
  const mitraBeranda = (mitraMaster ?? []).filter(
    (m) => !SEMBUNYI_BERANDA.has((m.singkatan ?? "").toUpperCase()) && !SEMBUNYI_BERANDA.has(m.nama.toUpperCase()),
  );
  const berlogo = mitraBeranda.filter((m) => m.logo);
  const dindingMitra = berlogo.slice(0, Math.floor(berlogo.length / 6) * 6 || berlogo.length);
  const pilMitra = mitraBeranda.filter((m) => !dindingMitra.includes(m));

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
  const dibuka = semuaDibuka.slice(0, 3);
  /* Edisi yang belum selesai dan pendaftarannya belum tutup (tanggal dasbor),
     selain tiga di atas. */
  const sudahTampil = new Set(dibuka.map((e) => e.id));
  const akanDatang = seriDasbor
    .filter((e) => e.status !== "selesai" && !pendaftaranLewat(e, hariIni) && !sudahTampil.has(e.id))
    .sort((a, b) => (a.mulai ?? "9999").localeCompare(b.mulai ?? "9999"))
    .slice(0, 6);
  const tutupIso = semuaDibuka.find((e) => e.pendaftaranTutup)?.pendaftaranTutup ?? null;
  const tutupTerdekat = tutupIso
    ? new Date(`${tutupIso}T00:00:00Z`).toLocaleDateString(locale === "en" ? "en-GB" : "id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <>
      {/* ── Hero (konsep GYSO): bidang navy bergradasi + logo IYSA 3D ── */}
      <section className="relative isolate overflow-hidden bg-[#0b2948] text-white">
        {/* Latar foto momen event dari dokumentasi dasbor (berganti pelan),
            dilapisi navy pekat di sisi teks. Pilihan fotonya: content/hero-foto.ts. */}
        <HeroFoto foto={fotoHero} />
        <div className="shell grid items-center gap-10 pt-[64vw] pb-14 md:grid-cols-12 md:py-28">
          <div className="md:col-span-7">
            <h1 className="rise max-w-[16ch] font-serif text-[clamp(2.6rem,1.4rem+5vw,5.5rem)] leading-[1.03] tracking-[-0.02em] text-white">
              {t("heroTitle")}
            </h1>
            <p className="rise mt-6 max-w-[54ch] font-sans text-lead text-white/85">{t("heroBody")}</p>
            <div className="rise mt-10 flex flex-wrap gap-3">
              <Link href="/event" className="group inline-flex items-center gap-3 bg-white px-6 py-3.5 text-[14.5px] font-bold text-[#0b2948] transition-opacity hover:opacity-90">
                {t("ctaEvents")} <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
              <Link href="/profil" className="inline-flex items-center gap-3 border-2 border-white px-6 py-3 text-[14.5px] font-bold text-white transition-colors hover:border-white hover:bg-white/10">
                {t("ctaProfile")}
              </Link>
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
      <section className="tema-navy">
        <div className="shell flex flex-col gap-2 py-4 text-[13.5px] md:flex-row md:items-center md:justify-between md:gap-8">
          <p className="text-[var(--ink)]">
            {dibuka.length > 0
              ? tutupTerdekat ? t("stripOpen", { count: semuaDibuka.length, date: tutupTerdekat }) : t("stripOpenNoDate", { count: semuaDibuka.length })
              : t("stripClosed")}
          </p>
          <Link href="/event" className="font-bold text-[var(--ink)] hover:underline">{t("stripCta")} →</Link>
        </div>
      </section>

      {/* ── Linimasa agenda terdekat (kalender dasbor) ── */}
      {agendaDekat.length > 0 && (
        <section className="border-b border-[var(--line)]">
          <div className="shell py-16 md:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-serif text-title text-[var(--ink)]">{t("timelineTitle")}</h2>
              <MoreLink href="/kalender">{t("timelineAll")}</MoreLink>
            </div>
            {/* Kartu tanggal (2026-12-01, Pras: "terlihat kaku"). Ponsel: geser
                mendatar; layar lebar: lima kartu sebaris. Tiap kartu = blok
                tanggal, judul kegiatan, edisi + logo, dan sisa hari. */}
            <ol className="-mx-4 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
              {agendaDekat.map((a, k) => (
                <li key={k} className="w-[72%] shrink-0 snap-start sm:w-auto">
                  <Link
                    href={`/kalender?bulan=${a.bulanKey}`}
                    className="kartu-tanggal group flex h-full flex-col rounded-[calc(var(--radius)*2)] border border-[var(--line)] bg-[var(--bg-sunk)] p-5 transition-[border-color,transform,background-color] duration-[var(--gerak-sedang)] hover:-translate-y-0.5 hover:border-[var(--teal)] hover:bg-[var(--bg)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col items-center rounded-[var(--radius)] bg-[var(--bg)] px-3 py-2 leading-none shadow-[inset_0_0_0_1px_var(--line)]">
                        <span className="text-[11px] font-bold tracking-[0.12em] text-[var(--teal)] uppercase">{a.bulan}</span>
                        <span className="tnum mt-1 font-serif text-[30px] text-[var(--ink)]">{a.hari}</span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
                          a.sisa <= 7 ? "bg-[var(--teal)] text-[var(--on-teal)]" : "bg-[var(--bg)] text-[var(--ink-muted)] shadow-[inset_0_0_0_1px_var(--line)]"
                        }`}
                      >
                        {a.sisa <= 0 ? t("timelineToday") : a.sisa === 1 ? t("timelineTomorrow") : t("timelineDays", { count: a.sisa })}
                      </span>
                    </div>
                    <p className="mt-2 text-[12px] text-[var(--ink-faint)] capitalize">{a.namaHari}</p>
                    <p className="mt-3 font-serif text-[17px] leading-snug text-[var(--ink)] group-hover:text-[var(--teal)]">{a.judul}</p>
                    <div className="mt-auto flex items-center gap-2 pt-5 text-[12.5px] font-semibold text-[var(--ink-muted)]">
                      {a.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={gambarDashboard(a.logo, 128)} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 rounded-[4px] bg-white object-contain p-0.5" />
                      ) : null}
                      {a.edisi}
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ── Angka ─────────────────────────────────────────────────── */}
      <section className="border-b border-[var(--line)]">
        <div className="shell py-12 md:py-16">
          <p className="eyebrow mb-8">{t("statsEyebrow")}</p>
          <StatRow
            items={[
              { value: s.events, label: t("statEvents") },
              { value: s.affiliates, label: t("statAffiliates") },
              { value: s.partners, label: t("statPartners") },
              { value: `${s.countries}+`, label: t("statCountries") },
              { value: terbitan.length, label: t("statIssues") },
              { value: s.people, label: t("statPeople") },
            ]}
          />
        </div>
      </section>

      {/* ── Pendaftaran terbuka ───────────────────────────────────────
          Mendahului sorotan event. Pengunjung beranda yang datang untuk ikut
          lomba menanyakan satu hal lebih dulu — mana yang masih bisa saya
          daftari sekarang — dan hanya dashboard yang tahu jawabannya. */}
      {dibuka.length > 0 && (
        <Section eyebrow={t("openNowEyebrow")} title={t("openNowTitle")}>
          <KisiKartuEdisi jumlah={dibuka.length}>
            {dibuka.map((e) => (
              <li key={e.id} className="flex">
                <EdisiDashboardKartu edisi={e} />
              </li>
            ))}
          </KisiKartuEdisi>
        </Section>
      )}

      {/* ── Akan datang (dasbor) ───────────────────────────────────
          Dulu dari data warisan situs lama (poster, judul, tanggal yang sudah
          tidak sesuai, termasuk event yang sudah selesai). Sejak 2026-11-20
          (permintaan Pras): edisi dasbor yang belum selesai, di luar yang
          sudah tampil di "Pendaftaran terbuka", urut dari yang terdekat.
          Bila dasbor tidak terjangkau, kembali ke daftar warisan. */}
      {akanDatang.length > 0 ? (
        <Section
          eyebrow={t("eventsEyebrow")}
          title={t("upcomingTitle")}
          action={<MoreLink href="/event">{t("eventsAll")}</MoreLink>}
        >
          <KisiKartuEdisi jumlah={akanDatang.length}>
            {akanDatang.map((e) => (
              <li key={e.id} className="flex">
                <EdisiDashboardKartu edisi={e} />
              </li>
            ))}
          </KisiKartuEdisi>
        </Section>
      ) : seriDasbor.length === 0 ? (
        <Section
          eyebrow={t("eventsEyebrow")}
          title={t("eventsTitle")}
          action={<MoreLink href="/event">{t("eventsAll")}</MoreLink>}
        >
          <ul className="rise-stagger grid grid-cols-2 border-t border-l border-[var(--line)] lg:grid-cols-3">
            {featured.map((e) => (
              <li key={e.slug} className="border-r border-b border-[var(--line)] bg-[var(--bg)]">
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
            <MoreLink href="/mitra#institusi">{t("partnersMasterAll", { count: mitraMaster.length })}</MoreLink>
          ) : (
            <MoreLink href="/mitra">{t("partnersAll", { count: allAffiliates().length })}</MoreLink>
          )
        }
      >
        {mitraMaster ? (
          /* Master data Divisi Kemitraan di dasbor (2026-11-20, permintaan
             Pras): yang berlogo tampil di dinding bernama, sisanya sebagai
             nama saja — tidak ada mitra yang tersebut dua kali. */
          <div>
            <MitraMasterWall mitra={dindingMitra} />
            {pilMitra.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {pilMitra
                  .map((m) => {
                    const href = situsMitra(m);
                    const kelas =
                      "inline-flex rounded-[var(--radius)] border border-[var(--line)] px-3.5 py-1.5 text-[13.5px] text-[var(--ink-muted)]";
                    return (
                      <li key={m.id}>
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className={`${kelas} transition-colors duration-[var(--gerak-cepat)] hover:border-[var(--teal)] hover:text-[var(--teal)]`}
                          >
                            {m.nama}
                          </a>
                        ) : (
                          <span className={kelas}>{m.nama}</span>
                        )}
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        ) : (
          /* Cadangan bila dasbor tidak terjangkau: daftar warisan situs lama. */
          <>
            <ul className="flex flex-wrap gap-2">
              {allAffiliates().map((a) => (
                <li key={a.slug}>
                  <Link
                    href={`/mitra/${a.slug}`}
                    className="inline-flex rounded-[var(--radius)] border border-[var(--line)] px-3.5 py-1.5 text-[13.5px] text-[var(--ink-muted)] transition-colors duration-[var(--gerak-cepat)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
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
                <MoreLink href="/mitra#institusi">{t("partnersWallAll", { count: s.partners })}</MoreLink>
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
                <li key={m.name} className="grid h-20 w-44 place-items-center overflow-hidden border border-[var(--line)]">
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

      {dibuka.length > 0 && (
        <PitaDaftar teks={t("openBar", { count: semuaDibuka.length })} aksi={t("openBarCta")} />
      )}

      {/* ── Newsletter ────────────────────────────────────────────── */}
      <Section sunk>
        <div className="grid gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-7">
            <h2 className="font-serif text-title text-[var(--ink)]">{t("newsletterTitle")}</h2>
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
