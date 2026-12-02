import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Section, EmptyState } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { photoFolders } from "@/content/external";
import { GaleriKepala } from "@/components/galeri-kepala";
import { GaleriFoto } from "@/components/galeri-foto";
import { PenyaringDaftar } from "@/components/penyaring-daftar";
import { opsiTahun } from "@/lib/atribut-saring";
import { ambilAlbum } from "@/lib/galeri";

export const revalidate = 900;

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "gallery" });
  return pageMetadata({ locale, path: "/gallery/photos", title: t("photoTitle"), description: t("photoLead"),
    og: { eyebrow: "IYSA", heading: t("photoTitle") } });
}

/**
 * Galeri foto — album dokumentasi per event dari dasbor (`_dokumentasi`).
 * Semua album dirender sekaligus lalu ditata GaleriFoto: sorotan album
 * terbaru, pita film tahun, dan mozaik per tahun (lihat komponennya). Dipilah
 * lewat pita cari + Filter standar (tahun, pelaksanaan). Folder Drive per
 * tahun dari situs lama tetap ditautkan sebagai arsip lengkap.
 */
export default async function PhotoGallery({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("gallery");

  const album = ((await ambilAlbum()) ?? [])
    .filter((a) => a.tahun)
    .sort((a, b) => b.tahun.localeCompare(a.tahun) || b.foto.length - a.foto.length || a.akronim.localeCompare(b.akronim));
  const adaJenis = new Set(album.flatMap((a) => a.foto.map((f) => f.jenis)));

  const totalFoto = album.reduce((s, a) => s + a.foto.length, 0);
  const en = locale === "en";
  const folderTahun = Object.fromEntries(photoFolders.map((f) => [String(f.year), f.url]));

  return (
    <>
      <GaleriKepala
        judul={t("photoTitle")}
        aktif="foto"
        label={{ eyebrow: t("eyebrow"), foto: t("photoTab"), video: t("videoTab") }}
        count={album.length > 0 ? totalFoto.toLocaleString(locale) : undefined}
        countLabel={en ? `photos in ${album.length} albums` : `foto dalam ${album.length} album`}
        bawah={
          album.length > 0 && (
            <PenyaringDaftar
              wadah="daftar-album"
              placeholder={en ? "Event name, acronym, or year" : "Nama event, akronim, atau tahun"}
              grup={[
                { kunci: "year", label: t("year"), opsi: opsiTahun(...album.map((a) => a.tahun)) },
                { kunci: "type", label: en ? "Documentation" : "Dokumentasi", opsi: [
                  { nilai: "luring", label: t("offline") },
                  { nilai: "daring", label: t("online") },
                  { nilai: "sarpras", label: t("venue") },
                ].filter((o) => adaJenis.has(o.nilai)) },
              ].filter((g) => g.opsi.length > 1)}
            />
          )
        }
      />

      <Section padat>
        {album.length === 0 ? (
          <EmptyState title={t("unavailable")} />
        ) : (
          <GaleriFoto album={album} folderTahun={folderTahun}
            teks={{
              foto: t("photoCount", { count: 2 }).replace("2", "#"),
              album: en ? "# albums" : "# album",
              tutup: t("close"), sebelum: t("prev"), sesudah: t("next"),
              folder: t("driveFolder"), luring: t("offline"), daring: t("online"), sarpras: t("venue"),
              kosong: en ? "No album matches your search or filters." : "Tidak ada album yang cocok dengan pencarian atau filter.",
              sorotan: en ? "Latest highlight" : "Sorotan terbaru",
              bukaAlbum: en ? "Open album" : "Buka album",
              lompatTahun: en ? "Jump to year" : "Lompat ke tahun",
              arsipTahun: en ? "Full # archive" : "Arsip lengkap #",
              asli: en ? "Full size" : "Ukuran asli",
            }} />
        )}

        {/* Arsip lengkap per tahun di Google Drive (situs lama) — juga untuk
            tahun yang belum punya album di dasbor. */}
        <div className="mt-16 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[var(--line)] pt-6">
          <p className="text-[13px] text-[var(--ink-muted)]">{t("archiveLead")}</p>
          <div className="flex flex-wrap gap-2">
            {photoFolders.map((f) => (
              <a key={f.year} href={f.url} target="_blank" rel="noreferrer"
                className="kapsul tnum border border-[var(--border)] px-3 py-1 text-[12.5px] text-[var(--ink-muted)] transition-colors hover:border-[var(--teal)] hover:text-[var(--teal)]">
                {f.year} ↗
              </a>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}
