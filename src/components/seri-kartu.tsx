import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { statusEvent, uraiTanggal, type Seri } from "@/lib/event-seri";
import { tahunEvent } from "@/lib/teks-event";
import { gambarDashboard, type EdisiDashboard } from "@/lib/dashboard-event";

/**
 * Satu seri sebagai kartu ringkas — bahan kisi arsip.
 *
 * ── Kenapa kartu, bukan baris ────────────────────────────────────────────
 *
 * Versi sebelumnya memberi tiap seri satu baris selebar halaman berisi poster
 * seluruh edisinya. Dengan 45 seri hasilnya arsip sepanjang belasan ribu
 * piksel, dan pengunjung harus menggulir lama hanya untuk tahu seri apa saja
 * yang ada — padahal itu pertanyaan pertamanya.
 *
 * Arsip dipakai untuk MEMINDAI, bukan membaca. Jadi kartunya memuat hanya yang
 * dipakai mata saat memindai — akronim, nama, berapa edisi, rentang tahun —
 * dan edisinya baru muncul setelah serinya diklik. Dalam satu layar kini
 * terbaca belasan seri sekaligus alih-alih dua.
 *
 * Tidak ada poster di kartu ini, dan itu disengaja. Empat puluh lima gambar
 * membuat kisinya ramai persis di tempat yang tugasnya menenangkan, dan
 * akronimlah yang sebenarnya dikenali orang — itu nama yang mereka ketik di
 * mesin pencari.
 *
 * Logo event adalah perkecualiannya — kalau dashboard punya. Ia kecil, satu
 * per seri, dan justru menguatkan akronim alih-alih bersaing dengannya. Seri
 * yang belum dipin di dashboard, atau yang logonya belum diunggah, tampil
 * tanpa logo dan tidak kehilangan apa pun selain itu.
 */
export async function SeriKartu({ seri, dash }: { seri: Seri; dash?: EdisiDashboard }) {
  const t = await getTranslations("events");
  const kini = new Date();

  /* Rentang tahun dari judul kalau ada, kalau tidak dari tanggal acaranya.
     `new Date(e.dates)` tidak bisa dipakai: tanggalnya berbentuk
     "2th November - 6th November, 2026 (Offline)" dan menghasilkan Invalid
     Date. */
  const tahun = seri.edisi
    .map((e) => {
      const dariJudul = tahunEvent(e.title);
      if (dariJudul) return Number(dariJudul);
      const diurai = uraiTanggal(e.dates);
      return diurai ? diurai.getFullYear() : null;
    })
    .filter((x): x is number => x !== null);

  const awal = tahun.length ? Math.min(...tahun) : null;
  const tahunDash = dash?.tahun ? Number(dash.tahun) : null;
  const awalGab = [awal, tahun.length ? Math.max(...tahun) : null, tahunDash].filter((x): x is number => x !== null && Number.isFinite(x));
  const lo = awalGab.length ? Math.min(...awalGab) : null;
  const hi = awalGab.length ? Math.max(...awalGab) : null;
  const rentang = lo === null ? null : lo === hi ? `${lo}` : `${lo}–${hi}`;
  /* Seri yang hanya ada di dasbor belum punya edisi warisan; jumlahnya dari dasbor. */
  const jumlahEdisi = seri.edisi.length || Math.max(1, dash?.tahunEdisi.length ?? 0);

  // Satu penanda saja, dan yang paling mendesak yang menang: seri dengan edisi
  // yang pendaftarannya masih buka lebih penting daripada yang baru terjadwal.
  /* Status dari dasbor bila serinya sudah di-pin — togel dan tanggal sungguhan,
     bukan tebakan dari kalimat tanggal warisan. */
  const status = dash ? [dash.status] : seri.edisi.map((e) => statusEvent(e, kini));
  const tanda = status.includes("terbuka")
    ? { teks: t("statusOpen"), warna: "text-[var(--teal)]", titik: "bg-[var(--teal)]" }
    : status.includes("akan")
      ? { teks: t("statusUpcoming"), warna: "text-[var(--coral)]", titik: "bg-[var(--coral)]" }
      : null;

  const intl = (dash?.lingkup ?? seri.edisi[0]?.level) === "international";
  const titik = Math.min(jumlahEdisi, 10);

  /* Ubin rak seri (2026-12-01): kepala bergradien dengan akronim raksasa
     sebagai tanda air, logo di gelembung tetes, satu titik per edisi; disentuh
     → ubin miring 3D, tanda air bergeser, logo berputar. */
  return (
    <Link href={`/events/series/${seri.slug}`} className={`ubin-seri group ${intl ? "ubin-seri-intl" : ""}`}>
      <span className="ubin-seri-kepala">
        <span aria-hidden className="ubin-seri-air">{seri.akronim}</span>
        {tanda && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#0b2948]">
            <span aria-hidden className={`titik-elektron h-1.5 w-1.5 ${status.includes("terbuka") ? "hidup text-[#2e9c97]" : "text-[#ef5138]"}`} />
            {tanda.teks}
          </span>
        )}
        <span className="absolute top-3 left-4 rounded-full bg-white/12 px-2.5 py-0.5 text-[10.5px] font-bold tracking-[0.1em] text-white/85 uppercase backdrop-blur-sm">
          {intl ? (t("levelInternational")) : t("levelNational")}
        </span>
      </span>
        <span className="ubin-seri-logo">
          {dash?.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={gambarDashboard(dash.logo, 128)} alt="" width={44} height={44} loading="lazy" className="h-full w-full object-contain" />
          ) : (
            <span className="text-[11px] font-black tracking-tight text-[#0b2948]">{seri.akronim.slice(0, 4)}</span>
          )}
        </span>
      <span className="flex flex-1 flex-col gap-1.5 px-4 pt-8 pb-4">
        <span className="font-serif text-[20px] leading-none font-bold tracking-[-0.02em] text-[var(--navy)] transition-colors duration-[var(--gerak-cepat)] group-hover:text-[var(--teal)]">
          {seri.akronim}
        </span>
        {seri.nama && <span className="line-clamp-2 text-[13px] leading-snug text-[var(--ink-muted)]">{seri.nama}</span>}
        <span className="mt-auto flex items-center justify-between gap-3 pt-3">
          <span className="flex items-center gap-1" aria-label={t("editions", { count: jumlahEdisi })}>
            {Array.from({ length: titik }).map((_, i) => (
              <span key={i} aria-hidden className={`h-1.5 w-1.5 rounded-full ${i === titik - 1 ? "bg-[var(--logo-coral)]" : "bg-[color-mix(in_srgb,var(--teal)_55%,transparent)]"}`} />
            ))}
            <span className="tnum ml-1.5 text-[11.5px] text-[var(--ink-faint)]">{t("editions", { count: jumlahEdisi })}</span>
          </span>
          <span className="tnum text-[11.5px] font-semibold text-[var(--ink-faint)]">{rentang}</span>
        </span>
      </span>
    </Link>
  );
}
