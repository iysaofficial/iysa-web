import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

import { PageHeader, Section, MoreLink, ButtonLink } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { stats } from "@/lib/data";
import { org } from "@/content/org";
import {
  intro, reach, vision, mission, goals, community, experts,
  partnersNational, partnersInternational, programmes, programmeLabels,
} from "@/content/profile";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "profile" });
  return pageMetadata({
    locale,
    path: "/about",
    title: t("title"),
    description: intro[locale].slice(0, 300),
    og: { eyebrow: "IYSA", heading: org.name, meta: t("lead") },
  });
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("profile");
  const h = await getTranslations("home");
  const s = stats();

  const en = locale === "en";
  const negara = [
    ["🇲🇾", "Malaysia", "Malaysia"], ["🇹🇭", "Thailand", "Thailand"], ["🇸🇬", "Singapura", "Singapore"],
    ["🇨🇳", "Tiongkok", "China"], ["🇮🇳", "India", "India"], ["🇰🇷", "Korea", "Korea"], ["🇹🇼", "Taiwan", "Taiwan"],
    ["🇹🇷", "Türkiye", "Türkiye"], ["🇹🇳", "Tunisia", "Tunisia"], ["🇪🇬", "Mesir", "Egypt"], ["🇦🇪", "Uni Emirat Arab", "UAE"],
  ];
  const perjalanan = [
    { tahun: "2018", judul: en ? "Founded" : "Berdiri", isi: en ? "IYSA is founded by Deni Irawan." : "IYSA didirikan oleh Deni Irawan." },
    { tahun: "2019", judul: en ? "Legalised" : "Berbadan hukum", isi: en ? "Notarial deed at the Ministry of Law and Human Rights." : "Akta notaris di Kementerian Hukum dan HAM." },
    { tahun: "2020", judul: en ? "Curated" : "Terkurasi", isi: en ? "Competitions curated by Puspresnas." : "Ajang mulai dikurasi Puspresnas." },
    { tahun: en ? "Today" : "Kini", judul: `${s.events}+ event`, isi: en ? `Across ${s.countries}+ countries with ${s.partners} partner institutions.` : `Menjangkau ${s.countries}+ negara bersama ${s.partners} institusi mitra.` },
  ];
  const ikonProgram: Record<string, string> = {
    nationalCompetitions: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h2a2 2 0 0 1 0 4h-2M7 5H5a2 2 0 0 0 0 4h2",
    internationalCompetitions: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c3 3 4 6.5 4 10s-1 7-4 10c-3-3-4-6.5-4-10s1-7 4-10z",
    nationalOlympiads: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.2 13.9 7 22l5-3 5 3-1.2-8.1",
    internationalOlympiads: "M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.2 13.9 7 22l5-3 5 3-1.2-8.1M12 6v6M9 9h6",
    nonCompetition: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5A2.5 2.5 0 0 1 4 18.5",
  };
  const warnaProgram = ["#2e9c97", "#1f5fae", "#ef5138", "#2f5490", "#f59e0b"];

  return (
    <>
      <PageHeader ikon="atom" eyebrow={org.name} title={t("title")} lead={t("lead")} />

      {/* ── Kisah + kartu identitas ── */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <p className="font-serif text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] leading-[1.3] text-[var(--ink)]">
              <span className="text-[var(--teal)]">{en ? "Opening the way" : "Membuka jalan"}</span>{" "}
              {en ? "for Indonesian students to compete, research and innovate — at home and on the world stage." : "bagi pelajar Indonesia untuk berkompetisi, meneliti, dan berinovasi — di dalam negeri dan di panggung dunia."}
            </p>
            <div className="prose-ink mt-8 text-[16px] leading-relaxed">
              <p>{intro[locale]}</p>
              <p>{reach[locale]}</p>
            </div>
          </div>
          <aside className="lg:col-span-5">
            <div className="kepala-panel tema-navy relative overflow-hidden rounded-[var(--r-4)] p-7">
              <p className="eyebrow">{en ? "Identity card" : "Kartu identitas"}</p>
              <dl className="mt-5 flex flex-col gap-4">
                {[
                  [t("founded"), "November 2018"],
                  [t("founder"), org.founder],
                  [t("legalStatus"), org.legalNote[locale]],
                ].map(([l, v]) => (
                  <div key={l} className="border-t border-white/15 pt-3">
                    <dt className="text-[12px] tracking-wide text-[var(--ink-faint)] uppercase">{l}</dt>
                    <dd className="mt-1 text-[15.5px] leading-snug text-white">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>

        {/* Linimasa perjalanan: lintasan orbit mendatar dengan elektron. */}
        <ol className="muncul-anak relative mt-16 grid gap-6 md:grid-cols-4 md:gap-4">
          <span aria-hidden className="absolute top-[22px] right-0 left-0 hidden h-0.5 bg-gradient-to-r from-[var(--logo-teal)] via-[var(--logo-navy)] to-[var(--logo-coral)] md:block" />
          {perjalanan.map((p, i) => (
            <li key={p.tahun} className="relative">
              <span className={`relative z-10 grid h-11 w-11 place-items-center rounded-full text-[12px] font-bold text-white shadow-[0_0_0_6px_var(--bg)] ${["bg-[#2e9c97]", "bg-[#2f5490]", "bg-[#1f5fae]", "bg-[#ef5138]"][i]}`}>
                {i + 1}
              </span>
              <p className="tnum mt-4 font-serif text-[30px] leading-none text-[var(--navy)]">{p.tahun}</p>
              <p className="mt-2 text-[15px] font-bold text-[var(--ink)]">{p.judul}</p>
              <p className="mt-1 text-[14px] leading-snug text-[var(--ink-muted)]">{p.isi}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* ── Bento angka dampak ── */}
      <Section sunk title={en ? "Impact in numbers" : "Dampak dalam angka"}>
        <div className="muncul-anak grid auto-rows-[minmax(140px,auto)] grid-cols-2 gap-3 md:grid-cols-4">
          <div className="kepala-panel tema-navy col-span-2 row-span-2 flex flex-col justify-end overflow-hidden rounded-[var(--r-4)] p-7">
            <span className="tnum font-serif text-[clamp(4rem,3rem+5vw,7rem)] leading-none font-bold text-white">{s.events}</span>
            <span className="mt-2 text-[16px] text-[var(--ink-muted)]">{h("statEvents")}</span>
          </div>
          {[
            [`${s.countries}+`, h("statCountries"), "var(--logo-teal)"],
            [s.partners, h("statPartners"), "var(--logo-coral)"],
            [s.affiliates, h("statAffiliates"), "var(--logo-navy)"],
            [s.eventSites, t("statEventSites"), "var(--teal)"],
          ].map(([v, l, w]) => (
            <div key={String(l)} className="kartu flex flex-col justify-between p-5">
              <span aria-hidden className="h-1.5 w-10 rounded-full" style={{ background: String(w) }} />
              <div>
                <span className="tnum block font-serif text-[40px] leading-none font-bold text-[var(--navy)]">{v}</span>
                <span className="mt-1.5 block text-[13px] text-[var(--ink-faint)]">{l}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Visi (pita besar) + misi & tujuan ── */}
      <section className="py-14 md:py-20">
        <div className="kepala-panel tema-navy relative overflow-hidden">
          <div className="shell py-14 md:py-20">
            <p className="eyebrow">{h("vision")}</p>
            <p className="mt-4 max-w-[28ch] font-serif text-[clamp(1.75rem,1.2rem+2.4vw,3rem)] leading-[1.15] text-white">“{vision[locale]}”</p>
          </div>
        </div>
        <div className="shell -mt-10 grid gap-4 md:grid-cols-2">
          {[
            [h("mission"), mission],
            [h("goals"), goals],
          ].map(([judul, isi]) => (
            <div key={String(judul)} className="kartu p-6 md:p-7">
              <p className="eyebrow">{String(judul)}</p>
              <ol className="mt-4 flex flex-col gap-3.5">
                {(isi as typeof mission).map((m, i) => (
                  <li key={i} className="flex gap-3.5">
                    <span className="tnum grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--teal)_14%,transparent)] text-[13px] font-bold text-[var(--teal)]">{String(i + 1).padStart(2, "0")}</span>
                    <span className="pt-1.5 text-[15px] leading-snug text-[var(--ink-muted)]">{m[locale]}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* ── Jangkauan ── */}
      <Section sunk title={en ? "Our reach" : "Jangkauan kami"} lead={en ? "Affiliations and delegations across Asia, the Middle East and Africa." : "Afiliasi dan delegasi di Asia, Timur Tengah, dan Afrika."}>
        <ul className="muncul-anak flex flex-wrap gap-2.5">
          <li className="kapsul inline-flex items-center gap-2 bg-[var(--navy)] px-4 py-2 text-[14.5px] font-bold text-[var(--on-navy)]"><span className="text-[20px]">🇮🇩</span>Indonesia</li>
          {negara.map(([b, i, e]) => (
            <li key={e} className="kapsul inline-flex items-center gap-2 border border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-[14.5px] text-[var(--ink)] transition-transform duration-[var(--gerak-sedang)] ease-[var(--pegas)] hover:-translate-y-0.5">
              <span className="text-[20px]">{b}</span>{en ? e : i}
            </li>
          ))}
        </ul>
      </Section>

      {/* ── Program ── */}
      <Section title={t("programmes")} lead={t("programmesLead")}>
        <div className="muncul-anak grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(programmes) as (keyof typeof programmes)[]).map((key, i) => (
            <div key={key} className={`kartu p-6 ${key === "internationalCompetitions" ? "lg:row-span-2" : ""}`}>
              <div className="flex items-center gap-3">
                <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full text-white" style={{ background: warnaProgram[i] }}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={ikonProgram[key]} /></svg>
                </span>
                <div>
                  <p className="font-serif text-[18px] text-[var(--ink)]">{programmeLabels[key][locale]}</p>
                  <p className="tnum text-[12.5px] text-[var(--ink-faint)]">{programmes[key].length} {en ? "programmes" : "program"}</p>
                </div>
              </div>
              <ul className="mt-5 flex flex-wrap gap-1.5">
                {programmes[key].map((p) => (
                  <li key={p} className="kapsul border border-[var(--line)] bg-[var(--bg-sunk)] px-3 py-1 font-sans text-[12px] font-bold tracking-wide text-[var(--ink-muted)]">{p}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* ── Ekosistem ── */}
      <Section sunk title={en ? "The IYSA ecosystem" : "Ekosistem IYSA"}>
        <div className="muncul-anak grid gap-4 md:grid-cols-3">
          {[
            [t("community"), community[locale], null, "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"],
            [t("experts"), experts[locale], "/team/experts", "M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 3 9 3 12 0v-5"],
            [t("partners"), `${partnersNational[locale]} ${partnersInternational[locale]}`, "/partners", "M11 17l2 2a1 1 0 0 0 3-3M14 14l2.5 2.5a1 1 0 0 0 3-3l-3.9-3.9a3 3 0 0 0-4.2 0l-.9.9a1 1 0 0 1-3-3l2.8-2.8a5 5 0 0 1 6 .7L21 8M3 21l1-1M3 4l7.5 7.5"],
          ].map(([j, isi, href, d]) => (
            <div key={String(j)} className="kartu flex flex-col p-6">
              <span aria-hidden className="grid h-12 w-12 place-items-center rounded-[var(--r-3)] bg-[var(--navy)] text-[var(--on-navy)]">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={String(d)} /></svg>
              </span>
              <p className="mt-4 font-serif text-[20px] text-[var(--ink)]">{j}</p>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink-muted)]">{isi}</p>
              {href && <div className="mt-auto pt-5"><MoreLink href={String(href)}>{String(j)}</MoreLink></div>}
            </div>
          ))}
        </div>
      </Section>

      {/* ── Ajakan penutup ── */}
      <section className="shell py-14 md:py-20">
        <div className="kepala-panel tema-navy relative flex flex-col items-start gap-6 overflow-hidden rounded-[var(--r-4)] p-8 md:flex-row md:items-center md:justify-between md:p-12">
          <div>
            <p className="font-serif text-[clamp(1.5rem,1.1rem+1.6vw,2.25rem)] leading-tight text-white">{en ? "Ready to take your research global?" : "Siap membawa penelitianmu ke dunia?"}</p>
            <p className="mt-2 text-[15px] text-[var(--ink-muted)]">{en ? "Find an open competition or talk to our team." : "Temukan ajang yang dibuka atau hubungi tim kami."}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/events" tone="putih">{en ? "See events" : "Lihat event"}</ButtonLink>
            <ButtonLink href="/contact" tone="garis-terang">{en ? "Contact us" : "Hubungi kami"}</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
