import { Link } from "@/i18n/navigation";
import { BukaFoto } from "./seri-penampil";
import { gambarDashboard, type EdisiDashboard } from "@/lib/dashboard-event";
import type { DetailEdisi } from "@/lib/edisi-detail";
import { tambahHari, type StatusSeri } from "@/lib/seri-olah";
import { HitungMundur } from "./hitung-mundur";
import { Elektron } from "./elektron";

/**
 * "Panggung" edisi yang sedang disiarkan (2026-12-01) — berbentuk TIKET.
 *
 * Halaman seri menjawab satu pertanyaan sebelum yang lain: "edisi mana yang
 * bisa saya ikuti, dan sampai kapan?". Jawabannya dicetak seperti tiket
 * acara: badan tiket memuat tanggal, moda, tempat, dan jenjang dalam kolom
 * berlabel; sobekan di kanan memuat hitung mundur dan SATU ajakan koral.
 * Dua takik bulat di garis sobek meminjam bentuk elektron.
 *
 * Latar seksinya foto edisi yang sama, diburamkan berat — konsep etalase
 * halaman Event yang dipuji pemilik, di sini sebagai suasana, bukan isi.
 *
 * Edisi yang sudah selesai tidak memakai panggung ini (tidak ada yang bisa
 * didaftari); halaman langsung ke perjalanan dan arsip.
 */
export function SeriPanggung({
  edisi,
  detail,
  status,
  akronim,
  slug,
  locale,
  latar,
}: {
  edisi: EdisiDashboard;
  detail: DetailEdisi | null;
  status: Exclude<StatusSeri, "selesai">;
  akronim: string;
  slug: string;
  locale: string;
  latar: string | null;
}) {
  const en = locale === "en";
  const loc = en ? "en-GB" : "id-ID";
  const tgl = (v: string | null) =>
    v ? new Date(`${v}T00:00:00Z`).toLocaleDateString(loc, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : null;
  /* Kolom tiket: "06 Des" besar, "Minggu, 2026" kecil — tanggal tiga baris
     di kolom sempit sulit dibaca. */
  const tglPendek = (v: string) =>
    new Date(`${v}T00:00:00Z`).toLocaleDateString(loc, { day: "2-digit", month: "short", timeZone: "UTC" }).replace(".", "");
  const hari = (v: string) =>
    `${new Date(`${v}T00:00:00Z`).toLocaleDateString(loc, { weekday: "long", timeZone: "UTC" })}, ${v.slice(0, 4)}`;

  /* Tombol daftar selalu ke situs resmi ajangnya — aturan yang sama dengan
     EdisiDashboardKartu; tautan yang menunjuk dasbor diabaikan. */
  const keDasbor = (u: string | null) => !!u && /(^|\/\/)([a-z0-9-]+\.)*dashboard\./i.test(u);
  const hrefDaftar = [edisi.pendaftaranUrl, edisi.situs].find((u) => u && !keDasbor(u)) ?? null;
  const hrefEdisi = `/events/series/${slug}/${edisi.tahun}`;

  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const tutup = status === "terbuka" ? edisi.pendaftaranTutup : null;
  /* Hitung mundur: ke AKHIR hari tutup pendaftaran bila sedang buka, ke hari
     pertama acara bila belum. Tanggal yang sudah lewat tidak dihitung. */
  const target = tutup && tutup >= hariIni
    ? { tanggal: tambahHari(tutup, 1), label: en ? "Registration closes in" : "Pendaftaran ditutup dalam" }
    : edisi.mulai && edisi.mulai > hariIni
      ? { tanggal: edisi.mulai, label: en ? "The event starts in" : "Acara dimulai dalam" }
      : null;

  /* Jendela pendaftaran sebagai batang kemajuan: hari ke-berapa dari berapa. */
  const HARI = 86_400_000;
  const jendela = status === "terbuka" && edisi.pendaftaranBuka && tutup && edisi.pendaftaranBuka <= hariIni && tutup >= hariIni
    ? (() => {
        const total = Math.round((Date.parse(tutup) - Date.parse(edisi.pendaftaranBuka!)) / HARI) + 1;
        const ke = Math.round((Date.parse(hariIni) - Date.parse(edisi.pendaftaranBuka!)) / HARI) + 1;
        return { total, ke, persen: Math.min(100, Math.max(4, (ke / total) * 100)) };
      })()
    : null;

  const MODA = { online: en ? "Online" : "Daring", offline: en ? "Onsite" : "Luring", hybrid: en ? "Hybrid" : "Hibrida" };
  const moda = edisi.moda ?? (detail?.moda as keyof typeof MODA | null) ?? null;
  const peserta = detail?.peserta && detail.peserta.tim > 0 ? detail.peserta : null;
  const lokasi = [
    detail?.lokasi.luring ? { label: en ? "Onsite" : "Luring", isi: detail.lokasi.luring } : null,
    detail?.lokasi.daring ? { label: en ? "Online" : "Daring", isi: detail.lokasi.daring } : null,
  ].filter((x): x is { label: string; isi: string } => !!x);
  const poster = edisi.banner;

  return (
    <section className="seri-panggung" aria-labelledby="seri-panggung-judul">
      {latar && (
        <div aria-hidden className="seri-panggung-latar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gambarDashboard(latar, 320)} alt="" loading="lazy" decoding="async" />
        </div>
      )}
      <div className="shell relative py-14 md:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Poster resmi edisi: utuh, tidak dipotong. */}
          {poster && (
            <BukaFoto gambar={poster} className="seri-panggung-poster lg:col-span-3" label={`${en ? "View photo" : "Lihat foto"} ${akronim} ${edisi.tahun}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gambarDashboard(poster, 640)}
                srcSet={`${gambarDashboard(poster, 640)} 640w, ${gambarDashboard(poster, 960)} 960w`}
                sizes="(min-width: 1024px) 30vw, 90vw"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span aria-hidden className="ikon-perbesar">⤢</span>
            </BukaFoto>
          )}

          {/* Bayang di bingkai luar, takik (mask) di dalam: mask memotong
              bayangan elemen yang sama, jadi keduanya dipisah. */}
          <div className={`seri-tiket ${poster ? "lg:col-span-9" : "lg:col-span-12"}`}>
            <div className="seri-tiket-isi">
            {/* ── badan tiket ── */}
            <div className="seri-tiket-badan">
              <p className="flex flex-wrap items-center gap-2 text-[11.5px] font-bold tracking-[0.12em] text-[var(--teal)] uppercase">
                <span aria-hidden className={`titik-elektron ${status === "terbuka" ? "hidup" : ""}`} />
                {status === "terbuka"
                  ? en ? "Registration open" : "Pendaftaran dibuka"
                  : en ? "Next edition" : "Edisi berikutnya"}
              </p>
              <h2 id="seri-panggung-judul" className="mt-3 font-serif text-[clamp(34px,5vw,54px)] leading-[1.02] text-[var(--ink)]">
                {akronim} <span className="tnum text-[var(--teal)]">{edisi.tahun}</span>
              </h2>
              {edisi.nama && <p className="mt-2 max-w-[48ch] text-[15px] leading-snug text-[var(--ink-muted)]">{edisi.nama}</p>}

              <dl className="seri-tiket-kolom">
                <div>
                  <dt>{en ? "Starts" : "Mulai"}</dt>
                  <dd className="tnum">{edisi.mulai ? tglPendek(edisi.mulai) : "—"}</dd>
                  {edisi.mulai && <dd className="seri-tiket-kecil">{hari(edisi.mulai)}</dd>}
                </div>
                <div>
                  <dt>{en ? "Ends" : "Selesai"}</dt>
                  <dd className="tnum">{edisi.selesai ? tglPendek(edisi.selesai) : "—"}</dd>
                  {edisi.selesai && <dd className="seri-tiket-kecil">{hari(edisi.selesai)}</dd>}
                </div>
                <div>
                  <dt>{en ? "Format" : "Pelaksanaan"}</dt>
                  <dd>{moda ? MODA[moda] : "—"}</dd>
                  {edisi.lingkup && (
                    <dd className="seri-tiket-kecil">
                      {edisi.lingkup === "international" ? (en ? "International" : "Internasional") : en ? "National" : "Nasional"}
                    </dd>
                  )}
                </div>
              </dl>

              {lokasi.length > 0 && (
                <ul className="mt-5 flex flex-col gap-1.5 text-[14px] text-[var(--ink)]">
                  {lokasi.map((l) => (
                    <li key={l.label} className="flex gap-3">
                      <span className="w-16 shrink-0 text-[11px] leading-[21px] font-bold tracking-[0.1em] text-[var(--ink-faint)] uppercase">{l.label}</span>
                      <span>{l.isi}</span>
                    </li>
                  ))}
                </ul>
              )}

              {detail && detail.jenjang.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={en ? "Levels" : "Jenjang"}>
                  {detail.jenjang.map((j) => (
                    <li key={j} className="kapsul border border-[var(--line)] bg-[var(--bg-sunk)] px-3 py-1 text-[12.5px] text-[var(--ink-muted)]">{j}</li>
                  ))}
                </ul>
              )}

            </div>

            {/* ── sobekan ── */}
            <div className="seri-tiket-sobek">
              <span aria-hidden className="seri-tiket-tahun tnum font-serif">{edisi.tahun}</span>
              {target ? (
                <div className="relative flex flex-col gap-2">
                  <p className="text-[11.5px] font-bold tracking-[0.1em] text-[var(--ink-faint)] uppercase">{target.label}</p>
                  <HitungMundur
                    tanggal={target.tanggal}
                    label={en ? { hari: "days", jam: "hrs", menit: "min", detik: "sec" } : { hari: "hari", jam: "jam", menit: "mnt", detik: "dtk" }}
                  />
                  {jendela ? (
                    <div className="mt-2">
                      <div className="seri-jendela" role="img" aria-label={en ? `Day ${jendela.ke} of ${jendela.total} of registration` : `Hari ke-${jendela.ke} dari ${jendela.total} hari pendaftaran`}>
                        <span style={{ width: `${jendela.persen}%` }} />
                      </div>
                      <p className="tnum mt-1.5 flex justify-between gap-2 text-[11.5px] text-[var(--ink-faint)]">
                        <span>{tgl(edisi.pendaftaranBuka)}</span>
                        <span>{tgl(tutup)}</span>
                      </p>
                      <p className="mt-1 text-[12.5px] text-[var(--ink-muted)]">
                        {en ? `Day ${jendela.ke} of ${jendela.total}` : `Hari ke-${jendela.ke} dari ${jendela.total}`}
                      </p>
                    </div>
                  ) : tutup ? (
                    <p className="tnum text-[12.5px] text-[var(--ink-muted)]">
                      {en ? "Deadline" : "Batas"} {tgl(tutup)}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="relative text-[13.5px] text-[var(--ink-muted)]">
                  {en ? "Dates and registration will be announced." : "Jadwal dan pendaftaran segera diumumkan."}
                </p>
              )}
              {/* Angka pendaftar yang hidup: bukti sosial, bukan hiasan. */}
              {peserta && (
                <div className="seri-tiket-ramai relative">
                  <span className="seri-tiket-ramai-angka tnum font-serif">{peserta.tim}</span>
                  <span className="text-[13px] leading-snug text-[var(--ink-muted)]">
                    {en ? "teams registered so far" : "tim sudah mendaftar"}
                    <span className="mt-0.5 block text-[12px] text-[var(--ink-faint)]">
                      {[
                        peserta.institusi > 0 && (en ? `${peserta.institusi} institutions` : `${peserta.institusi} institusi`),
                        peserta.negara > 0 && (en ? `${peserta.negara} countries` : `${peserta.negara} negara`),
                      ].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </div>
              )}
              <div className="relative mt-auto flex flex-col items-start gap-3 pt-2">
                {status === "terbuka" && hrefDaftar ? (
                  <a href={hrefDaftar} target="_blank" rel="noreferrer" className="tombol tombol-koral">
                    {en ? "Register now" : "Daftar sekarang"}
                    <Elektron keLuar />
                  </a>
                ) : null}
                <Link href={hrefEdisi} className="tautan-elektron text-[14px]">
                  {en ? "Edition details" : "Detail edisi"}
                  <Elektron />
                </Link>
              </div>
            </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
