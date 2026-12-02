import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { Section } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";
import { videos } from "@/lib/data";
import { rapikanJudul } from "@/lib/galeri";
import { urai } from "@/lib/galeri-olah";
import { indeksCari } from "@/lib/indeks-cari";
import { opsiTahun } from "@/lib/atribut-saring";
import { GaleriKepala } from "@/components/galeri-kepala";
import { GaleriVideo, type VideoGaleri } from "@/components/galeri-video";
import { PenyaringDaftar } from "@/components/penyaring-daftar";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "gallery" });
  return pageMetadata({ locale, path: "/gallery/videos", title: t("videoTitle"), description: t("videoLead"),
    og: { eyebrow: "IYSA", heading: t("videoTitle"), meta: t("count", { count: videos().length }) } });
}

/**
 * Galeri video — panggung video terbaru, lalu satu rol mendatar per tahun
 * (lihat GaleriVideo). Judul warisan diurai jadi jenis + nama acara di sini,
 * jadi kartu bisa menonjolkan acaranya dan Filter punya faset jenis.
 * Disaring lewat pita cari + Filter standar di kepala halaman.
 */
export default async function VideoGallery({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("gallery");
  const en = locale === "en";

  const namaJenis: Record<string, string> = en
    ? { "after-event": "After event", "after-movie": "After movie", excursion: "Excursion", recap: "Recap", lainnya: "Video" }
    : { "after-event": "After event", "after-movie": "After movie", excursion: "Ekskursi", recap: "Rekap tahunan", lainnya: "Video" };

  /* Urutan berkas = terbaru dulu dalam tiap tahun; sort stabil menjaganya. */
  const daftar: VideoGaleri[] = videos()
    .filter((v) => v.youtubeId && v.year)
    .sort((a, b) => (b.year as number) - (a.year as number))
    .map((v) => {
      const judul = rapikanJudul(v.title);
      const { jenis, acara } = urai(judul);
      return {
        id: v.youtubeId as string,
        judul,
        tahun: v.year as number,
        jenis,
        acara,
        cari: indeksCari(judul, v.title, v.description, v.year, acara, namaJenis[jenis], jenis, "video", "youtube"),
      };
    });
  const adaJenis = [...new Set(daftar.map((v) => v.jenis))];

  return (
    <>
      <GaleriKepala
        judul={t("videoTitle")}
        aktif="video"
        label={{ eyebrow: t("eyebrow"), foto: t("photoTab"), video: t("videoTab") }}
        count={daftar.length}
        countLabel={en ? `videos since ${daftar.at(-1)?.tahun ?? 2020}` : `video sejak ${daftar.at(-1)?.tahun ?? 2020}`}
        bawah={
          <PenyaringDaftar
            wadah="daftar-video"
            placeholder={en ? "Video title, event, or year" : "Judul video, event, atau tahun"}
            grup={[
              { kunci: "year", label: t("year"), opsi: opsiTahun(...daftar.map((v) => v.tahun)) },
              { kunci: "type", label: en ? "Type" : "Jenis", opsi: adaJenis.map((j) => ({ nilai: j, label: namaJenis[j] ?? j })) },
            ].filter((g) => g.opsi.length > 1)}
          />
        }
      />
      <Section padat>
        <GaleriVideo video={daftar}
          teks={{
            tutup: t("close"),
            putar: t("watch"),
            kosong: en ? "No video matches your search or filters." : "Tidak ada video yang cocok dengan pencarian atau filter.",
            terbaru: en ? "Latest" : "Terbaru",
            berikutnya: en ? "Up next" : "Berikutnya",
            youtube: en ? "Watch on YouTube" : "Tonton di YouTube",
            sebelum: en ? "Previous" : "Sebelumnya",
            sesudah: en ? "Next" : "Berikutnya",
            video: en ? "# videos" : "# video",
            jenis: namaJenis,
          }} />
      </Section>
    </>
  );
}
