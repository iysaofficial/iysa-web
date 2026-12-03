import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const bahasa = createMiddleware(routing);

/**
 * Situs afiliasi (2026-12-03): <seri>.iysa.or.id → /situs/<seri>, satu template
 * (src/app/situs). Hanya subdomain yang ditambahkan ke proyek Vercel ini yang
 * sampai ke sini; `www` dan domain utama tetap situs IYSA. Template juga bisa
 * dilihat langsung di /situs/<seri>.
 */
const SUBDOMAIN = /^([a-z0-9-]+)\.iysa\.or\.id$/;

export default function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  const sub = host.match(SUBDOMAIN)?.[1];
  if (sub && sub !== "www") {
    const u = req.nextUrl.clone();
    if (u.pathname !== "/") {
      /* Template satu halaman: jalur apa pun kembali ke halaman depannya. */
      return NextResponse.redirect(new URL("/", `https://${host}`));
    }
    u.pathname = `/situs/${sub}`;
    return NextResponse.rewrite(u);
  }
  if (req.nextUrl.pathname.startsWith("/situs/")) return NextResponse.next();
  return bahasa(req);
}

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
