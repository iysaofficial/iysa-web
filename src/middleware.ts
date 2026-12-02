import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  /**
   * Lewati apa pun yang bukan halaman berbahasa.
   *
   * `og` WAJIB ada di daftar ini. Tanpa itu, middleware mengalihkan /og ke
   * /id/og dan perakit gambar Open Graph menjawab 307, bukan PNG — sehingga
   * setiap tautan yang dibagikan ke WhatsApp tampil tanpa gambar. Persis
   * masalah yang penulisan ulang ini seharusnya membereskan.
   *
   * Pola `.*\..*` sudah menangkap /sitemap.xml, /robots.txt, dan /favicon.ico
   * karena bertitik; /og tidak bertitik, jadi harus disebut sendiri.
   *
   * `auth/` juga dilewati (2026-12-02): /auth/google/callback adalah alamat
   * kembali login Google yang ditetapkan backend dasbor, tanpa prefiks
   * bahasa. Dialihkan ke /id/auth/... berarti token ikut berpindah satu
   * pengalihan lagi — halamannya hidup di src/app/auth/.
   */
  matcher: ["/((?!api|og|auth/|_next|_vercel|.*\\..*).*)"],
};
