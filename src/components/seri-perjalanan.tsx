import { Link } from "@/i18n/navigation";
import { BukaFoto } from "./seri-penampil";
import { gambarDashboard } from "@/lib/dashboard-event";
import type { AtributItem } from "@/lib/atribut-saring";
import type { SimpulEdisi } from "@/lib/seri-olah";

/**
 * "Perjalanan edisi" — navigasi utama halaman seri (2026-12-01).
 *
 * Seluruh edisi berjejer di satu REL mendatar: tahun raksasa di atas garis,
 * simpul bulat di garis, kartu bersampul foto di bawahnya. Garis yang sudah
 * dilalui pejal, garis menuju edisi yang belum terjadi putus-putus. Tahun yang
 * sudah lewat bergaris tepi saja; edisi yang sedang berjalan penuh berwarna
 * dan simpulnya beriak.
 *
 * ── Kenapa DOM terbaru-dulu tapi tampil tertua-dulu ─────────────────────
 *
 * Perjalanan dibaca kiri → kanan (2023 … 2027), tapi daftar data, mesin
 * pencari, dan pembaca layar sebaiknya bertemu edisi terbaru lebih dulu.
 * `flex-direction: row-reverse` memberi keduanya: urutan DOM terbaru dulu,
 * tampilan tertua di kiri, dan jalur yang meluap otomatis mulai di ujung
 * KANAN (edisi terbaru) tanpa JavaScript penggulir.
 *
 * Tiap <li> membawa atribut standar daftar data, jadi cari + Filter di kepala
 * halaman menyaring simpul langsung.
 */
export function SeriPerjalanan({
  simpul,
  atribut,
  akronim,
  slug,
  locale,
}: {
  simpul: SimpulEdisi[];
  atribut: AtributItem[];
  akronim: string;
  slug: string;
  locale: string;
}) {
  const en = locale === "en";
  const loc = en ? "en-GB" : "id-ID";
  const tgl = (v: string | null, tahun = true) =>
    v
      ? new Date(`${v}T00:00:00Z`).toLocaleDateString(loc, { day: "numeric", month: "short", ...(tahun ? { year: "numeric" } : {}), timeZone: "UTC" })
      : null;
  const rentang = (a: string | null, b: string | null) => {
    if (!a) return tgl(b);
    if (!b || a === b) return tgl(a);
    return a.slice(0, 4) === b.slice(0, 4) ? `${tgl(a, false)} – ${tgl(b)}` : `${tgl(a)} – ${tgl(b)}`;
  };
  const MODA = { online: en ? "Online" : "Daring", offline: en ? "Onsite" : "Luring", hybrid: en ? "Hybrid" : "Hibrida" };
  const STATUS = {
    terbuka: en ? "Registration open" : "Pendaftaran dibuka",
    akan: en ? "Upcoming" : "Akan datang",
    selesai: en ? "Completed" : "Selesai",
  };

  return (
    <ol className="seri-rel tanpa-scrollbar" aria-label={en ? `${akronim} editions` : `Edisi ${akronim}`}>
      {simpul.map((s, i) => {
        const href = `/events/series/${slug}/${s.tahun}`;
        const kini = s.status !== "selesai";
        return (
          <li key={s.tahun} {...atribut[i]} className="seri-simpul" data-status={s.status}>
            <Link href={href} tabIndex={-1} aria-hidden className="seri-simpul-tahun tnum">
              {s.tahun}
            </Link>
            <span aria-hidden className="seri-simpul-garis">
              <span className={`seri-simpul-titik ${s.status === "terbuka" ? "titik-elektron hidup" : ""}`} />
            </span>
            <div className="kartu seri-simpul-kartu">
              {s.sampul ? (
              <BukaFoto gambar={s.sampul} className="seri-simpul-sampul" label={`${en ? "View photo" : "Lihat foto"} ${akronim} ${s.tahun}`}>
                {s.sampul ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={gambarDashboard(s.sampul, 320)}
                    srcSet={`${gambarDashboard(s.sampul, 320)} 320w, ${gambarDashboard(s.sampul, 640)} 640w`}
                    sizes="(min-width: 1024px) 18vw, 70vw"
                    alt=""
                    loading={i < 4 ? "eager" : "lazy"}
                    decoding="async"
                    className="media-kartu"
                  />
                ) : (
                  <span className="seri-simpul-sampul-kosong font-serif">{akronim}</span>
                )}
                <span className="seri-simpul-ke tnum">
                  {en ? `Edition ${s.ke}` : `Edisi ke-${s.ke}`}
                </span>
                <span aria-hidden className="ikon-perbesar">⤢</span>
              </BukaFoto>
              ) : (
                <span className="seri-simpul-sampul">
                  <span className="seri-simpul-sampul-kosong font-serif">{akronim}</span>
                  <span className="seri-simpul-ke tnum">{en ? `Edition ${s.ke}` : `Edisi ke-${s.ke}`}</span>
                </span>
              )}
              <Link href={href} className="flex flex-1 flex-col gap-1.5 p-4">
                <span className="flex items-center gap-2 text-[11.5px] font-bold tracking-[0.08em] uppercase">
                  <span aria-hidden className={`titik-elektron ${kini ? "text-[var(--teal)]" : "text-[var(--ink-faint)]"}`} />
                  <span className={kini ? "text-[var(--teal)]" : "text-[var(--ink-faint)]"}>{STATUS[s.status]}</span>
                </span>
                <span className="font-serif text-[18px] leading-snug text-[var(--ink)]">
                  {akronim} {s.tahun}
                </span>
                <span className="mt-auto flex flex-col gap-0.5 pt-1 text-[12.5px] leading-snug text-[var(--ink-muted)]">
                  {rentang(s.mulai, s.selesai) && <span className="tnum">{rentang(s.mulai, s.selesai)}</span>}
                  <span className="truncate">
                    {[s.moda ? MODA[s.moda] : null, s.tempat].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {(s.jumlahFoto > 0 || s.jumlahPemenang > 0) && (
                  <span className="seri-simpul-meta">
                    {s.jumlahFoto > 0 && <span>{en ? `${s.jumlahFoto} photos` : `${s.jumlahFoto} foto`}</span>}
                    {s.jumlahPemenang > 0 && (
                      <span>{en ? `${s.jumlahPemenang} winner lists` : `${s.jumlahPemenang} daftar pemenang`}</span>
                    )}
                  </span>
                )}
              </Link>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
