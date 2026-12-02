import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { ContactForm } from "@/components/contact-form";
import { TombolObrolan } from "@/components/kontak-obrolan";
import { pageMetadata } from "@/lib/seo";
import { org, addressLine, primaryWhatsapp } from "@/content/org";
import { ambilGrupFaq, jumlahPerTopikKontak } from "@/content/faq";
import { judul } from "@/lib/judul";
import type { Topik } from "@/content/kontak-topik";

/**
 * Halaman Kontak — "Jalur tercepat" (2026-12-02).
 *
 *  1. KANAL: empat kartu (WhatsApp, live chat, surel, kantor), WhatsApp
 *     paling depan & selebar dua kolom di ponsel karena itu jalur yang benar-
 *     benar dipakai peserta. Media sosial jadi baris kapsul berhandel.
 *  2. FORMULIR berfokus topik (contact-form.tsx) di panel kiri; kolom kanan
 *     menempel: "Mungkin sudah terjawab" — jumlah jawaban FAQ per topik yang
 *     dihitung dari content/faq.ts, lalu peta kantor.
 */

const WA_IYORA = { number: "6287870026877", display: "+62 878-7002-6877" };

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({ locale, path: "/contact", title: t("title"), description: t("lead"),
    og: { eyebrow: "IYSA", heading: t("title"), meta: org.address.city } });
}

function IkonGaris({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const IKON = {
  wa: "M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .9a4 4 0 0 1-2.2-2.2l.9-1-1-2z",
  chat: "M4 5h16v11H9l-5 4zM8 10h8M8 13h5",
  surel: "M3 6h18v12H3zM3 7l9 6 9-6",
  kantor: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
};

export default async function ContactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const tf = await getTranslations("faq");
  const en = locale === "en";

  /* Data olahan: jumlah jawaban FAQ per topik formulir → pintasan. */
  const perTopik = jumlahPerTopikKontak();
  const pintasan = Object.fromEntries(
    Object.entries(perTopik).map(([topik, v]) => [topik, { jumlah: v.jumlah, href: `/faq?topic=${v.grup.join(",")}` }]),
  ) as Partial<Record<Topik, { jumlah: number; href: string }>>;
  const daftarPintasan = ambilGrupFaq(locale).map((g) => ({ grup: g.group, jumlah: g.items.length }));

  const waTeks = encodeURIComponent(t("waText"));

  return (
    <>
      <PageHeader ikon="mail" eyebrow={t("title")} title={t("title")} lead={t("lead")} />

      {/* 1 — kanal */}
      <Section padat title={t("channelsTitle")}>
        <ul className="kontak-kanal-kisi">
          <li className="kontak-kanal-utama">
            <a href={`https://wa.me/${primaryWhatsapp.number.replace(/\D/g, "")}?text=${waTeks}`} target="_blank" rel="noreferrer" className="kartu kontak-kanal">
              <span className="kontak-kanal-ikon kontak-kanal-ikon-wa"><IkonGaris d={IKON.wa} /></span>
              <span className="jarak-lekuk">
                <span className="kontak-kanal-judul">{t("waTitle")}</span>
                <span className="kontak-kanal-nilai tnum">{primaryWhatsapp.display}</span>
                <span className="kontak-kanal-ket">{t("waNote")}</span>
              </span>
            </a>
          </li>
          <li>
            <TombolObrolan className="kartu kartu-hidup kontak-kanal text-left">
              <span className="kontak-kanal-ikon"><IkonGaris d={IKON.chat} /></span>
              <span className="jarak-lekuk">
                <span className="kontak-kanal-judul">{t("chatTitle")}</span>
                <span className="kontak-kanal-ket">{t("chatNote")}</span>
              </span>
            </TombolObrolan>
          </li>
          <li>
            <a href={`mailto:${org.email}`} className="kartu kontak-kanal">
              <span className="kontak-kanal-ikon"><IkonGaris d={IKON.surel} /></span>
              <span className="jarak-lekuk min-w-0">
                <span className="kontak-kanal-judul">{t("emailTitle")}</span>
                <span className="kontak-kanal-nilai kontak-kanal-surel">{org.email.split("@")[0]}<wbr />@{org.email.split("@")[1]}</span>
                <span className="kontak-kanal-ket">{t("emailNote")}</span>
              </span>
            </a>
          </li>
          <li>
            <a href={org.address.mapsUrl} target="_blank" rel="noreferrer" className="kartu kontak-kanal">
              <span className="kontak-kanal-ikon"><IkonGaris d={IKON.kantor} /></span>
              <span className="jarak-lekuk">
                <span className="kontak-kanal-judul">{t("officeTitle")}</span>
                <span className="kontak-kanal-ket">{org.address.city}, {org.address.region}</span>
              </span>
            </a>
          </li>
        </ul>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <ul className="flex flex-wrap gap-2" aria-label={t("social")}>
            {org.social.map((s) => (
              <li key={s.label}>
                <a href={s.url} target="_blank" rel="noreferrer" className="kontak-sosial kapsul">
                  <span className="font-semibold text-[var(--ink)]">{s.label}</span>
                  <span className="text-[var(--ink-faint)]">{s.handle}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-[var(--ink-muted)]">
            {t("iyora")}{" "}
            <a href={`https://wa.me/${WA_IYORA.number}`} target="_blank" rel="noreferrer" className="tnum whitespace-nowrap font-semibold text-[var(--teal)] underline decoration-1 underline-offset-2">
              {WA_IYORA.display}
            </a>
          </p>
        </div>
      </Section>

      {/* 2 — formulir + jawaban siap */}
      <Section sunk>
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="kontak-panel" id="form">
              <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("formTitle"))}</h2>
              <p className="mt-2 mb-7 max-w-[52ch] text-[14.5px] leading-relaxed text-[var(--ink-muted)]">{t("formLead")}</p>
              <ContactForm pintasan={pintasan} />
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="kontak-samping">
              <h2 className="font-serif text-[22px] text-[var(--ink)]">{judul(t("faqTitle"))}</h2>
              <p className="mt-1.5 text-[14px] text-[var(--ink-muted)]">{t("faqLead")}</p>
              <ul className="kontak-faq-daftar">
                {daftarPintasan.map((p) => (
                  <li key={p.grup}>
                    <Link href={`/faq#${p.grup}`} className="kontak-faq-tautan">
                      <span>{tf(`groups.${p.grup}`)}</span>
                      <span className="tnum kontak-faq-jumlah">{t("faqShortcut", { count: p.jumlah })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/faq" className="mt-3 inline-block text-[13.5px] font-semibold text-[var(--teal)] underline decoration-1 underline-offset-2">
                {t("faqAll")} →
              </Link>

              {/* Peta kantor — dimuat malas: iframe pihak ketiga di paro bawah
                  halaman tidak perlu ikut menahan muat awal. */}
              <figure className="mt-8">
                <div className="orbit-panel aspect-[4/3] w-full overflow-hidden border border-[var(--line)] bg-[var(--bg)]">
                  <iframe
                    src={org.address.mapsEmbed}
                    title={en ? "IYSA office map" : "Peta kantor IYSA"}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-full w-full"
                  />
                </div>
                <figcaption className="mt-3 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
                  <span className="kontak-label mb-1 block">{t("officeTitle")}</span>
                  <a href={org.address.mapsUrl} target="_blank" rel="noreferrer" className="hover:text-[var(--teal)]">{addressLine}</a>
                </figcaption>
              </figure>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
