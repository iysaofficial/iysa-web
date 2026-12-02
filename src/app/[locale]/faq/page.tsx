import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { PageHeader, Section } from "@/components/ui";
import { PenyaringDaftar, KosongSaring } from "@/components/penyaring-daftar";
import { FaqKlien } from "@/components/faq-klien";
import { TombolObrolan } from "@/components/kontak-obrolan";
import { indeksCari } from "@/lib/indeks-cari";
import { pageMetadata, faqJsonLd } from "@/lib/seo";
import { judul } from "@/lib/judul";
import { primaryWhatsapp } from "@/content/org";
import { ambilFaq, ambilGrupFaq, TOPIK_KONTAK } from "@/content/faq";

/**
 * Halaman FAQ — "Peta perjalanan peserta" (2026-12-02).
 *
 *  1. Kepala + dok cari (PenyaringDaftar: cari terindeks + Filter topik).
 *  2. PETA TOPIK: sepuluh ubin bernomor mengikuti perjalanan peserta
 *     (daftar → … → bantuan), tiap ubin = jumlah pertanyaan + contoh
 *     pertanyaan pertamanya; ketuk → lompat ke grupnya.
 *  3. DAFTAR: rel topik menempel di kiri (layar lebar, menandai grup yang
 *     sedang dibaca) + akordeon <details> ber-id slug → tautan langsung
 *     `/faq#slug`, tombol Salin tautan, dan "Tanya admin soal ini" yang
 *     membuka formulir kontak dengan topik yang cocok.
 *  4. MASIH BUTUH BANTUAN: panel navy dengan tiga jalur.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  const daftar = ambilFaq(locale);
  return pageMetadata({
    locale, path: "/faq", title: t("title"), description: t("lead"),
    og: { eyebrow: "IYSA", heading: t("title"), meta: `${daftar.length} ${locale === "id" ? "pertanyaan" : "questions"}` },
  });
}

/** Alamat situs & surel di dalam jawaban jadi tautan; teks lain apa adanya. */
const POLA_TAUTAN = /(\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b|\b(?:dashboard|exam)\.(?:iysa|iyora|icgi)\.or\.id\b)/g;
function denganTautan(teks: string): ReactNode[] {
  return teks.split(POLA_TAUTAN).map((bagian, i) => {
    if (i % 2 === 0) return bagian;
    const href = bagian.includes("@") ? `mailto:${bagian}` : `https://${bagian}`;
    return (
      <a key={i} href={href} target={bagian.includes("@") ? undefined : "_blank"} rel="noreferrer" className="font-semibold text-[var(--teal)] underline decoration-1 underline-offset-2">
        {bagian}
      </a>
    );
  });
}

const nomor = (i: number) => String(i + 1).padStart(2, "0");

export default async function FaqPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("faq");
  const daftar = ambilFaq(locale);
  const groups = ambilGrupFaq(locale);
  const labelGrup = (g: string) => t(`groups.${g}`);

  return (
    <>
      {/* FAQPage structured data — bisa muncul langsung di hasil pencarian. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(daftar)) }} />

      <PageHeader ikon="message-circle-question"
        eyebrow="FAQ"
        title={t("title")}
        lead={t("lead")}
        count={daftar.length}
        countLabel={t("countLabel")}
        bawah={
          <PenyaringDaftar
            wadah="daftar-faq"
            placeholder={t("searchPlaceholder")}
            grup={[{ kunci: "topic", label: t("topicLabel"), opsi: groups.map((g) => ({ nilai: g.group, label: labelGrup(g.group) })) }]}
          />
        }
      />

      {/* 2 — peta topik */}
      <Section padat title={t("mapTitle")} lead={t("mapLead")}>
        <ol className="faq-peta">
          {groups.map((g, i) => (
            <li key={g.group}>
              <a href={`#${g.group}`} className="kartu faq-peta-ubin">
                <span className="faq-peta-nomor tnum">{nomor(i)}</span>
                <span className="faq-peta-judul jarak-lekuk">{labelGrup(g.group)}</span>
                <span className="faq-peta-jumlah tnum">{t("questionCount", { count: g.items.length })}</span>
                <span className="faq-peta-contoh">{g.items[0].question}</span>
              </a>
            </li>
          ))}
        </ol>
      </Section>

      {/* 3 — rel + daftar */}
      <div className="shell pb-14 md:pb-20">
        <div className="faq-tata">
          <nav aria-label={t("railTitle")} className="faq-rel">
            <p className="eyebrow mb-3">{t("railTitle")}</p>
            <ol>
              {groups.map((g, i) => (
                <li key={g.group}>
                  <a href={`#${g.group}`} data-rel={g.group} className="faq-rel-tautan">
                    <span className="tnum text-[var(--ink-faint)]">{nomor(i)}</span>
                    <span className="flex-1">{labelGrup(g.group)}</span>
                    <span className="faq-rel-jumlah tnum">{g.items.length}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div id="daftar-faq" className="min-w-0">
            <div className="empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-6">
              <KosongSaring />
            </div>
            {groups.map((g, i) => (
              <section key={g.group} id={g.group} data-item-grup data-grup-faq className="faq-grup">
                <header className="faq-grup-kepala">
                  <span className="faq-grup-nomor tnum" aria-hidden>{nomor(i)}</span>
                  <div className="min-w-0">
                    <h2 className="font-serif text-[clamp(22px,3vw,28px)] leading-tight text-[var(--ink)]">{judul(labelGrup(g.group))}</h2>
                    <p className="mt-1 text-[14px] text-[var(--ink-muted)]">{t(`groupLeads.${g.group}`)}</p>
                  </div>
                </header>
                <ul className="faq-daftar">
                  {g.items.map((item) => (
                    <li
                      key={item.slug}
                      data-item=""
                      data-cari={indeksCari(item.question, item.answer, g.group, labelGrup(g.group), "faq")}
                      data-f-topic={g.group}
                    >
                      {/* <details> — terbuka di hasil cetak dan tanpa JavaScript. */}
                      <details id={item.slug} className="faq-butir">
                        <summary className="faq-tanya">
                          <span className="flex-1">{item.question}</span>
                          <span aria-hidden className="faq-tanda" />
                        </summary>
                        <div className="faq-jawab">
                          <p>{denganTautan(item.answer)}</p>
                          <div className="faq-aksi">
                            <button type="button" data-salin-tautan={item.slug} className="faq-aksi-tombol">
                              <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>
                              <span data-label>{t("copyLink")}</span>
                            </button>
                            <Link href={`/contact?topic=${TOPIK_KONTAK[g.group]}#form`} className="faq-aksi-tombol">
                              {t("askAdmin")} →
                            </Link>
                          </div>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
      <FaqKlien wadah="daftar-faq" tersalin={t("copied")} />

      {/* 4 — masih butuh bantuan */}
      <section className="pb-16 md:pb-24">
        <div className="wadah-panel">
          <div className="panel-orbit tema-navy faq-bantuan">
            <div className="max-w-[44ch]">
              <h2 className="font-serif text-title text-white">{judul(t("stillAsking"))}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-muted)]">{t("helpLead")}</p>
            </div>
            <ul className="faq-bantuan-kisi">
              <li>
                <a href={`https://wa.me/${primaryWhatsapp.number.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="faq-bantuan-kartu">
                  <span className="faq-bantuan-judul">{t("helpWa")}</span>
                  <span className="tnum text-white">{primaryWhatsapp.display}</span>
                  <span className="faq-bantuan-ket">{t("helpWaNote")}</span>
                </a>
              </li>
              <li>
                <TombolObrolan className="faq-bantuan-kartu text-left">
                  <span className="faq-bantuan-judul">{t("helpChat")}</span>
                  <span className="faq-bantuan-ket">{t("helpChatNote")}</span>
                </TombolObrolan>
              </li>
              <li>
                <Link href="/contact#form" className="faq-bantuan-kartu">
                  <span className="faq-bantuan-judul">{t("helpForm")}</span>
                  <span className="faq-bantuan-ket">{t("helpFormNote")}</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
