/**
 * Foto latar hero beranda (2026-12-01, permintaan Pras: "lebih emosional").
 *
 * Dipilih tangan dari dokumentasi edisi di dasbor (`_dokumentasi`, 153 foto
 * penjurian + penganugerahan luring): momen yang membawa perasaan — medali
 * dikalungkan sambil memegang bendera, tangis haru menerima Best Booth,
 * siswa serius menjelaskan karyanya ke juri. Foto panggung lebar (barisan
 * pemenang dari jauh) sengaja tidak dipakai: wajahnya terlalu kecil untuk
 * terasa.
 *
 * Berkasnya tetap tinggal di dasbor; di sini hanya pilihannya. `posisi` =
 * object-position, supaya wajah tetap di sisi kanan (sisi kiri tertutup teks).
 */
export type FotoHero = {
  src: string;
  posisi: string;
  /** object-position di ponsel: foto tampil sebagai pita di atas judul, jadi fokusnya wajah utama. */
  posisiHp: string;
  ket: { id: string; en: string };
};

const MEDIA = "https://api-dashboard.iysa.or.id/media/coreapps/pub-images";

export const fotoHero: FotoHero[] = [
  {
    src: `${MEDIA}/1788768698511-ym9e9soztp.png`,
    posisi: "45% 35%",
    posisiHp: "40% 30%",
    ket: { id: "Penganugerahan TISIIF 2026", en: "TISIIF 2026 awarding" },
  },
  {
    src: `${MEDIA}/1790904778441-o95z65wh1kr.png`,
    posisi: "70% 30%",
    posisiHp: "78% 30%",
    ket: { id: "Penganugerahan WICE 2026", en: "WICE 2026 awarding" },
  },
  {
    src: `${MEDIA}/1784703468033-rpou0f7yb9c.png`,
    posisi: "60% 35%",
    posisiHp: "62% 35%",
    ket: { id: "Penganugerahan IYBC 2025", en: "IYBC 2025 awarding" },
  },
  {
    src: `${MEDIA}/1794366527216-ian0guxqse.jpg`,
    posisi: "75% 30%",
    posisiHp: "62% 25%",
    ket: { id: "Penjurian NYIIA 2026", en: "NYIIA 2026 judging" },
  },
  {
    src: `${MEDIA}/1785227246749-esg5kfqglx.png`,
    posisi: "65% 30%",
    posisiHp: "75% 25%",
    ket: { id: "Penganugerahan IICYMS 2026", en: "IICYMS 2026 awarding" },
  },
];
