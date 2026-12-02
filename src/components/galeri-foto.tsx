"use client";

import { useCallback, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { kecil, type Album } from "@/lib/galeri";
import { indeksSampul, jenisAlbum, kelompokTahun, pilihSorotan } from "@/lib/galeri-olah";
import { KosongSaring } from "@/components/penyaring-daftar";
import { indeksCari, nilaiSaring } from "@/lib/indeks-cari";
import { PenampilFoto } from "@/components/galeri-penampil";
import { SorotanAlbum, PitaFilm, KolomTahun, UbinAlbum } from "@/components/galeri-foto-bagian";

export type TeksGaleriFoto = {
  foto: string;
  album: string;
  tutup: string;
  sebelum: string;
  sesudah: string;
  folder: string;
  luring: string;
  daring: string;
  sarpras: string;
  kosong: string;
  sorotan: string;
  bukaAlbum: string;
  lompatTahun: string;
  arsipTahun: string;
  asli: string;
};

/**
 * Galeri foto (2026-12-01) — bukan lagi satu kisi seragam. Tiga bagian,
 * masing-masing dengan konsepnya sendiri:
 *
 *  1. SOROTAN — album terbaru sebagai panel navy bersuasana buram dengan
 *     mozaik lima fotonya; akronim raksasa di kiri.
 *  2. PITA FILM — navigasi tahun berupa potongan film berlubang sproket,
 *     tiap bingkai berisi sampul tahun itu dan hitungannya.
 *  3. TAHUN — per tahun: kolom kiri menempel (angka tahun bergaris, jumlah
 *     album/foto, komposisi luring/daring/tempat, deret logo) dan mozaik
 *     ubin beragam ukuran di kanan. Tiap ubin adalah tumpukan cetak foto
 *     yang mengipas pelan saat disentuh.
 *
 * Standar daftar data tetap: tiap ubin membawa `data-item`, `data-cari`,
 * `data-f-year`, `data-f-type`; tiap tahun `data-item-grup`; PenyaringDaftar
 * di kepala halaman menyaring wadah `#daftar-album`. Selama ada yang
 * tersaring, sorotan & pita film disembunyikan dan mozaik menjadi seragam
 * (CSS `:has`), jadi hasil pencarian tampil rapat tanpa lubang.
 */
export function GaleriFoto({
  album, teks, folderTahun,
}: {
  album: Album[];
  teks: TeksGaleriFoto;
  /** Tautan arsip Google Drive per tahun (situs lama). */
  folderTahun: Record<string, string>;
}) {
  const locale = useLocale();
  const [buka, setBuka] = useState<{ a: number; i: number; arah: number } | null>(null);

  const sampul = useMemo(() => indeksSampul(album), [album]);
  const tahun = useMemo(() => kelompokTahun(album), [album]);
  const sorotan = useMemo(() => pilihSorotan(album), [album]);

  const label = useCallback(
    (j: string) => (j === "luring" ? teks.luring : j === "daring" ? teks.daring : j === "sarpras" ? teks.sarpras : j),
    [teks.luring, teks.daring, teks.sarpras],
  );

  const bukaAlbum = useCallback((a: number, i: number) => setBuka({ a, i: Math.max(0, i), arah: 0 }), []);
  const ke = useCallback((i: number, arah: number) => setBuka((b) => (b ? { ...b, i, arah } : b)), []);
  const geser = useCallback(
    (d: number) =>
      setBuka((b) => {
        if (!b) return b;
        const n = album[b.a].foto.length;
        return { a: b.a, i: (b.i + d + n) % n, arah: d };
      }),
    [album],
  );
  const tutup = useCallback(() => setBuka(null), []);

  /* Indeks cari & nilai filter per album. */
  const atribut = useMemo(
    () =>
      album.map((al) => {
        const jenis = jenisAlbum(al);
        return {
          "data-item": "",
          "data-cari": indeksCari(
            al.akronim,
            `${al.akronim} ${al.tahun}`,
            al.nama,
            al.tahun,
            al.mulai,
            jenis.includes("luring") && [teks.luring, "luring", "offline", "onsite"],
            jenis.includes("daring") && [teks.daring, "daring", "online"],
            jenis.includes("sarpras") && [teks.sarpras, "tempat", "venue", "sarpras"],
            al.foto.map((f) => f.label),
          ),
          "data-f-year": nilaiSaring(al.tahun),
          "data-f-type": nilaiSaring(...jenis),
        };
      }),
    [album, teks.luring, teks.daring, teks.sarpras],
  );

  const a = buka ? album[buka.a] : null;

  return (
    <div className="galeri-foto">
      {sorotan >= 0 && (
        <SorotanAlbum
          album={album[sorotan]}
          sampul={sampul[sorotan]}
          locale={locale}
          teks={teks}
          label={label}
          onBuka={(i) => bukaAlbum(sorotan, i)}
        />
      )}

      <PitaFilm
        label={teks.lompatTahun}
        bingkai={tahun.map((t) => {
          const utama = album[t.album[0]];
          const s = sampul[t.album[0]];
          return {
            tahun: t.tahun,
            gambar: s >= 0 ? kecil(utama.foto[s].gambar, 320) : utama.logo ? kecil(utama.logo, 320) : null,
            album: teks.album.replace("#", String(t.album.length)),
            foto: teks.foto.replace("#", t.foto.toLocaleString(locale)),
          };
        })}
      />

      <div id="daftar-album" className="mt-10 md:mt-14">
        <KosongSaring teks={teks.kosong} />
        {tahun.map((t) => (
          <section key={t.tahun} id={`foto-${t.tahun}`} data-item-grup="" aria-labelledby={`judul-foto-${t.tahun}`}
            className="tahun-foto grid scroll-mt-28 gap-x-10 gap-y-6">
            <KolomTahun
              tahun={t}
              album={album}
              locale={locale}
              teks={teks}
              folder={folderTahun[t.tahun]}
            />
            <ul className="mozaik-album">
              {t.album.map((ai, k) => (
                <UbinAlbum
                  key={`${album[ai].akronim}-${album[ai].tahun}`}
                  album={album[ai]}
                  sampul={sampul[ai]}
                  ukuran={t.ukuran[k]}
                  atribut={atribut[ai]}
                  teks={teks}
                  locale={locale}
                  onBuka={(i) => bukaAlbum(ai, i)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {a && buka && (
        <PenampilFoto
          album={a}
          i={buka.i}
          arah={buka.arah}
          ke={ke}
          geser={geser}
          tutup={tutup}
          teks={{ tutup: teks.tutup, sebelum: teks.sebelum, sesudah: teks.sesudah, folder: teks.folder, asli: teks.asli, jenis: label }}
        />
      )}
    </div>
  );
}
