import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, EmptyState } from "@/components/ui";
import { PenyaringDaftar, KosongSaring, type GrupSaring } from "@/components/penyaring-daftar";
import { PapanSiklus, RaporKurasi } from "@/components/kurasi-papan";
import { KartuSeriKurasi } from "@/components/kurasi-kartu-seri";
import { IkonGaris } from "@/components/kurasi-dasar";
import { pageMetadata } from "@/lib/seo";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import { opsiTahun } from "@/lib/atribut-saring";
import { curation, curationLabels, ptkDocuments, ptkDocumentLabels } from "@/content/external";
import { semuaSeriKurasi, adaCatatan, ringkasEdisi, type Nada, type SeriKurasi } from "@/lib/kurasi";
import { LABEL_TAHAP, URUTAN_TAHAP, profilSeri, statusUrl, type ProfilSeri, type Tahap } from "@/lib/kurasi-olah";
import type { NamaIkon } from "@/content/ikon-lucide";
import { judul } from "@/lib/judul";

export const revalidate = 900;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "curation" });
  return pageMetadata({ locale, path: "/curation", title: t("title"), description: t("lead"),
    og: { eyebrow: "IYSA", heading: t("title") } });
}

/** Kata cari & label filter untuk nada langkah terakhir, dua bahasa. */
const NADA: Record<Nada | "persiapan", { id: string; en: string }> = {
  selesai: { id: "Selesai", en: "Done" },
  berjalan: { id: "Berjalan", en: "In progress" },
  gagal: { id: "Tidak lolos", en: "Not passed" },
  belum: { id: "Belum dijalani", en: "Not started" },
  persiapan: { id: "Persiapan", en: "Preparation" },
};

/** Jenis isi halaman kurasi — satu kunci filter untuk tiga daftar. */
const JENIS = {
  events: { id: "Proses kurasi ajang", en: "Event curation process" },
  archive: { id: "Arsip folder Drive", en: "Drive folder archive" },
  documents: { id: "Dokumen resmi", en: "Official document" },
};

/**
 * Atribut standar daftar data (components/penyaring-daftar) untuk satu seri.
 * Status = nada langkah tercatat terakhir di edisi terbaru yang punya catatan;
 * seri yang baru disiapkan berstatus "persiapan". Bintang dari langkah mana
 * pun di edisi mana pun — itu hasil kurasi Puspresnas. Tahap (`step`) =
 * posisi edisi TERBARU di lintasan; papan siklus menautkan ke filter ini.
 */
function atributSeriKurasi(s: SeriKurasi, p: ProfilSeri) {
  const terbaru = s.edisi.find(adaCatatan);
  const k = terbaru ? ringkasEdisi(terbaru).terakhir : null;
  const status: Nada | "persiapan" = k?.nada ?? "persiapan";
  const bintang = [...new Set(s.edisi.flatMap((e) => e.isi.map((x) => x.bintang)).filter((b): b is number => !!b && b > 0))];
  return {
    "data-item": "",
    "data-cari": indeksCari(
      s.akronim, s.nama, s.slug,
      s.edisi.map((e) => [e.tahun, `${s.akronim} ${e.tahun}`, e.isi.filter((x) => x.tercatat !== false).map((x) => [x.label, x.status])]),
      NADA[status].id, NADA[status].en, LABEL_TAHAP[p.tahapKini].id, LABEL_TAHAP[p.tahapKini].en,
      bintang.map((b) => [`${b} bintang`, `${b} stars`, "★".repeat(b)]),
      "puspresnas", "kurasi", "curation", JENIS.events.id, JENIS.events.en,
    ),
    "data-f-type": "events",
    "data-f-status": statusUrl(status),
    "data-f-step": p.tahapKini,
    "data-f-year": nilaiSaring(...s.edisi.map((e) => e.tahun)),
    "data-f-stars": nilaiSaring(...bintang.map(String)),
  };
}

/** Kelompok kartu seri: yang sedang berproses paling atas — itu kabar terbaru. */
const KELOMPOK: { kunci: string; ikon: NamaIkon; tahap: Tahap[]; id: string; en: string }[] = [
  { kunci: "berproses", ikon: "activity", tahap: ["1", "2", "3", "4", "5"], id: "Sedang berproses", en: "In progress" },
  { kunci: "curated", ikon: "badge-check", tahap: ["curated"], id: "Terkurasi", en: "Curated" },
  { kunci: "preparing", ikon: "hourglass", tahap: ["preparing"], id: "Menyiapkan pengajuan", en: "Preparing submission" },
];

export default async function CurationPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("curation");

  const seri = await semuaSeriKurasi();
  const en = locale === "en";
  const profil = new Map(seri.map((s) => [s.slug, profilSeri(s)]));
  const atribut = new Map(seri.map((s) => [s.slug, atributSeriKurasi(s, profil.get(s.slug)!)]));

  const adaStatus = new Set([...atribut.values()].map((a) => a["data-f-status"]));
  const adaTahap = new Set([...profil.values()].map((p) => p.tahapKini));
  const adaBintang = [...new Set([...atribut.values()].flatMap((a) => a["data-f-stars"].split(" ")).filter(Boolean))].sort().reverse();
  const grup: GrupSaring[] = [
    { kunci: "type", label: en ? "Type" : "Jenis", opsi: (["events", "archive", "documents"] as const).map((j) => ({ nilai: j, label: JENIS[j][locale] })) },
    { kunci: "step", label: en ? "Current step" : "Tahap terkini", opsi: URUTAN_TAHAP
      .filter((x) => adaTahap.has(x)).map((x) => ({ nilai: x, label: LABEL_TAHAP[x][locale] })) },
    { kunci: "year", label: en ? "Year" : "Tahun", opsi: opsiTahun(
      ...seri.flatMap((s) => s.edisi.map((e) => e.tahun)),
      ...curation.folders.map((f) => f.year),
      ...ptkDocuments.map((d) => d.year),
    ) },
    { kunci: "status", label: t("latestStatus"), opsi: (Object.keys(NADA) as (keyof typeof NADA)[])
      .filter((n) => adaStatus.has(statusUrl(n))).map((n) => ({ nilai: statusUrl(n), label: NADA[n][locale] })) },
    ...(adaBintang.length ? [{ kunci: "stars", label: en ? "Curation rating" : "Bintang kurasi",
      opsi: adaBintang.map((b) => ({ nilai: b, label: `${"★".repeat(Number(b))} ${t("ratingStars", { n: Number(b) })}` })) }] : []),
  ];

  return (
    <>
      <PageHeader ikon="badge-check" eyebrow="Puspresnas" title={t("title")} lead={t("lead")}
        count={seri.length || undefined} countLabel={seri.length ? t("seriesCount", { count: seri.length }) : undefined}
        bawah={<PenyaringDaftar wadah="daftar-kurasi" grup={grup}
          placeholder={en ? "Search event, year, stage, document…" : "Cari ajang, tahun, tahap, dokumen…"} />} />

      {/* Ringkasan olahan — disembunyikan CSS saat daftar sedang disaring. */}
      {seri.length > 0 && <PapanSiklus seri={seri} locale={locale} />}
      {seri.length > 0 && <RaporKurasi seri={seri} locale={locale} />}

      <div id="daftar-kurasi" className="daftar-kurasi">
      <div className="shell pt-8 empty:hidden [&:has([data-kosong-saring]:not([hidden]))]:pb-4">
        <KosongSaring />
      </div>

      {/* Proses kurasi per ajang — dari dasbor (kurasi_progres). */}
      <section id="all-events" data-item-grup={seri.length ? "" : undefined} className="shell scroll-mt-28 pt-12 pb-14 md:pt-16 md:pb-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("seriesTitle"))}</h2>
            <p className="mt-2 max-w-[56ch] text-[14.5px] text-[var(--ink-muted)]">{t("seriesLead")}</p>
          </div>
          <ul className="legenda-cincin" aria-label={en ? "Legend" : "Keterangan"}>
            <li data-nada="selesai">{en ? "Step done" : "Langkah selesai"}</li>
            <li data-nada="berjalan">{en ? "In progress" : "Berjalan"}</li>
            <li data-nada="belum">{en ? "Not yet" : "Belum"}</li>
          </ul>
        </div>
        {seri.length === 0 ? (
          <EmptyState title={t("unavailable")} />
        ) : (
          <div className="flex flex-col gap-12">
            {KELOMPOK.map((g) => {
              const isi = seri.filter((s) => g.tahap.includes(profil.get(s.slug)!.tahapKini));
              if (isi.length === 0) return null;
              return (
                <div key={g.kunci} data-item-grup className="kelompok-kurasi" data-kelompok={g.kunci}>
                  <h3 className="kelompok-kurasi-judul">
                    <span className="kelompok-kurasi-ikon"><IkonGaris nama={g.ikon} className="h-4 w-4" /></span>
                    {g[locale]}
                    <span className="tnum kelompok-kurasi-jumlah">{isi.length}</span>
                  </h3>
                  <ul className={`grid muncul-anak gap-4 sm:grid-cols-2 lg:gap-5 ${g.kunci === "preparing" ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                    {isi.map((s) => (
                      <KartuSeriKurasi key={s.slug} s={s} p={profil.get(s.slug)!} locale={locale} atribut={atribut.get(s.slug)!}
                        padat={g.kunci === "preparing"} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Lemari arsip: folder Drive lama + dokumen resmi Lomba Invensi & PTK. */}
      <div data-item-grup>
      <section className="border-t border-[var(--line)] bg-[var(--bg-sunk)] [--latar-lekuk:var(--bg-sunk)]">
        <div className="shell grid gap-10 py-14 md:py-20 lg:grid-cols-12 lg:gap-12">
          <div data-item-grup className="lg:col-span-8">
            <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("archiveTitle"))}</h2>
            <p className="mt-2 max-w-[52ch] text-[14.5px] text-[var(--ink-muted)]">
              {en ? "Curated works from earlier editions, kept as Google Drive folders." : "Karya terkurasi edisi-edisi awal, disimpan sebagai folder Google Drive."}
            </p>
            <ul className="mt-7 grid muncul-anak gap-x-4 gap-y-6 sm:grid-cols-2">
              {curation.folders.map((f, i) => (
                <li key={f.key} className="flex"
                  data-item=""
                  data-cari={indeksCari(curationLabels[f.key]?.id, curationLabels[f.key]?.en, f.program, f.year, `${f.program} ${f.year}`,
                    "google drive", "folder", JENIS.archive.id, JENIS.archive.en, "karya terkurasi", "curated works")}
                  data-f-type="archive"
                  data-f-year={nilaiSaring(String(f.year))}>
                  <a href={f.url} target="_blank" rel="noreferrer" className="map-arsip group" style={{ "--i": i } as CSSProperties}>
                    <span aria-hidden className="map-arsip-tahun tnum">{f.year}</span>
                    <span className="map-arsip-program">{f.program}</span>
                    <span className="relative font-serif text-[16px] leading-snug font-bold text-[var(--ink)]">
                      {curationLabels[f.key]?.[locale] ?? f.key}
                    </span>
                    <span className="map-arsip-buka">
                      <IkonGaris nama="folder-open" className="h-4 w-4" />
                      {t("openFolder")}
                      <span aria-hidden>↗</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Dokumen resmi Lomba Invensi & PTK.
              Di situs lama keduanya hanya ada di dropdown navbar "Event Info",
              yang tidak ikut pindah — jadi sejak penulisan ulang, dua berkas ini
              tidak bisa dijangkau dari mana pun. Tempatnya di sini: halaman ini
              memang halaman dokumen resmi. */}
          <div data-item-grup className="lg:col-span-4">
            <h2 className="font-serif text-title text-[var(--ink)]">{judul(t("documentsTitle"))}</h2>
            <p className="mt-2 text-[14.5px] text-[var(--ink-muted)]">Lomba Invensi & PTK</p>
            <ul className="mt-7 flex flex-col gap-3">
              {ptkDocuments.map((d) => (
                <li key={d.key}
                  data-item=""
                  data-cari={indeksCari(ptkDocumentLabels[d.key]?.id, ptkDocumentLabels[d.key]?.en, d.key, d.year,
                    "lomba invensi ptk", JENIS.documents.id, JENIS.documents.en, "pdf")}
                  data-f-type="documents"
                  data-f-year={nilaiSaring(String(d.year))}>
                  <a href={d.url} target="_blank" rel="noreferrer" className="berkas-baris group">
                    <span className="berkas-baris-ikon"><IkonGaris nama="file-text" className="h-[18px] w-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-[15px] leading-snug font-bold text-[var(--ink)] group-hover:text-[var(--teal)]">
                        {ptkDocumentLabels[d.key]?.[locale] ?? d.key}
                      </span>
                      <span className="tnum mt-0.5 block text-[12.5px] text-[var(--ink-faint)]">{d.year} · PDF</span>
                    </span>
                    <span aria-hidden className="berkas-baris-panah">↗</span>
                  </a>
                </li>
              ))}
            </ul>

            {/* curation.pdf sengaja null: berkas yang ditautkan situs lama
                (Kurasi.pdf) tidak pernah ada di repo, jadi tombolnya selama ini
                mengarah ke 404. Tidak dipasang lagi sampai berkasnya ada. */}
            {curation.pdf && (
              <a href={curation.pdf} target="_blank" rel="noreferrer"
                 className="mt-6 inline-block text-[14.5px] font-medium text-[var(--teal)] underline decoration-1 underline-offset-2">
                {t("openDocument")}
              </a>
            )}
          </div>
        </div>
      </section>
      </div>
      </div>
    </>
  );
}
