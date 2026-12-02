import { getTranslations } from "next-intl/server";
import { OrbitHias } from "./orbit-hias";
import { PenggeserMendatar } from "./penggeser-mendatar";
import kurasi from "@/content/generated/kurasi-simt.json";
import { Link } from "@/i18n/navigation";
import { ambilRingkasanKurasi } from "@/lib/kurasi-sorotan";
import { ambilSemuaSeriDashboard, gambarDashboard } from "@/lib/dashboard-event";
import { slugSeri } from "@/lib/kurasi";
import { judul } from "@/lib/judul";

/**
 * Seksi kurasi Puspresnas — nilai jual utama ajang IYSA.
 *
 * ── Kenapa ia satu-satunya blok berwarna penuh di beranda ──────────────
 *
 * Versi pertama seksi ini tiga kartu putih bernomor yang menjelaskan alur
 * administrasi: diajukan per cabang, dinilai per edisi, terbit di SIMT. Semua
 * benar, dan semuanya urusan belakang meja. Orang tua yang sedang menimbang
 * mau mendaftarkan anaknya tidak menanyakan bagaimana IYSA mengurus berkas —
 * ia menanyakan apa gunanya sertifikat ini nanti.
 *
 * Jadi isinya dibalik: klaimnya dulu, buktinya, baru artinya buat peserta.
 * Dan karena ini yang membedakan ajang IYSA dari lomba biasa, ia diberi satu
 * perlakuan yang tidak dipakai seksi lain mana pun — bidang --navy penuh
 * selebar layar. Itu langkah paling berani yang tersedia di dalam palet
 * tertutup situs ini, dan ia hanya dibelanjakan sekali, di sini.
 *
 * Bidangnya benar di kedua tema tanpa perlu aturan tambahan: di tema gelap
 * --navy justru jadi biru terang dan --on-navy jadi tinta gelap, jadi
 * panelnya membalik sendiri dan tetap terbaca sebagai sorotan.
 *
 * ── Kenapa bintang IYSA sendiri tidak dipajang ─────────────────────────
 *
 * Angka cakupan di sini ditarik dari SIMT (lihat scripts/tarik-kurasi.mjs),
 * dan dari sumber yang sama sebenarnya terbaca juga predikat bintang tiap
 * cabang ajang IYSA. Itu sengaja tidak ditampilkan di beranda.
 *
 * Sebabnya bukan malu-malu: kurasi dinilai PER CABANG, dan satu edisi bisa
 * punya bintang berbeda antar bidang lomba. Tidak ada satu angka jujur yang
 * bisa ditulis sebagai "bintang edisi ini". Memilih yang tertinggi berarti
 * memetik ceri dari pangkalan data yang bisa dibuka siapa saja lewat tautan
 * yang seksi ini sendiri pajang — cara tercepat kehilangan kepercayaan yang
 * justru sedang dibangun halaman ini. Predikat per cabang tempatnya nanti di
 * halaman tiap edisi, bukan di sini.
 */

/** Satu bintang. Dipakai berulang; bentuknya tetap, hanya isiannya berubah. */
function Bintang({ penuh }: { penuh: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-3.5 w-3.5 shrink-0 ${penuh ? "" : "opacity-25"}`}
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.44l-5.81 3.06 1.11-6.47-4.7-4.58 6.5-.95z" />
    </svg>
  );
}


export async function KurasiPanel({ locale }: { locale: string }) {
  const t = await getTranslations("home");

  /* Angka + sorotan dari Proses Kurasi dasbor (2026-11-20); tarikan SIMT
     statis hanya cadangan bila dasbor tidak terjangkau. */
  const ringkas = await ambilRingkasanKurasi(8);
  const seriDipin = new Set([...(await ambilSemuaSeriDashboard()).keys()]);
  const angka = [
    { nilai: ringkas?.seri ?? kurasi.seri, label: t("curationStatSeries") },
    { nilai: ringkas?.edisi ?? kurasi.edisi, label: t("curationStatEditions") },
    { nilai: ringkas?.tahunAwal || kurasi.tahunAwal, label: t("curationStatSince") },
  ];
  const sorotan = ringkas?.sorotan ?? [];
  const fmtSkor = new Intl.NumberFormat(locale === "en" ? "en-GB" : "id-ID", { maximumFractionDigits: 1 });

  const manfaat = [
    ["curationB1Title", "curationB1Body"],
    ["curationB2Title", "curationB2Body"],
    ["curationB3Title", "curationB3Body"],
    ["curationB4Title", "curationB4Body"],
  ] as const;

  const en = locale === "en";
  const ikonManfaat = [
    // SIMT: basis data
    <path key="a" d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />,
    // jalur prestasi: topi wisuda
    <path key="b" d="M2 9l10-5 10 5-10 5L2 9zm4 2.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.8M22 9v5" />,
    // beasiswa & karier: medali
    <path key="c" d="M8 3h8l-2 6h-4L8 3zm4 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3 1-2z" />,
    // hibah sekolah: gedung
    <path key="d" d="M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5M12 8.5v.01" />,
  ];

  return (
    // `relative z-30`: panel berada DI ATAS lapisan lambang 3D yang melayang
    // (z-20), supaya lambangnya tidak melintas di atas angka & tautan SIMT.
    //
    // Tata letak 2026-12-01 (permintaan: "lebih eye-catching, ringkas,
    // informatif"): klaim + 3 angka + tombol bukti di kiri; empat manfaat
    // berikon di kanan; sorotan sebagai kartu bercincin skor yang bisa
    // digeser; skala predikat dipadatkan jadi satu pita.
    <section className="relative z-30 py-4 md:py-8">
     <div className="wadah-panel">
      <div className="panel-kurasi panel-orbit border border-[var(--line)] bg-[var(--navy)] text-[var(--on-navy)]">
      <OrbitHias ukuran={620} durasi={110} className="-top-72 -left-64 opacity-30" />
      <div className="shell py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* ── Klaim + bukti ── */}
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-[var(--on-navy)]/20 bg-[var(--on-navy)]/[0.06] px-3 py-1 font-sans text-[11px] font-bold tracking-[0.14em] uppercase">
              <span aria-hidden className="titik-elektron hidup text-[var(--logo-teal)]" />
              {t("curationEyebrow")}
            </p>
            <h2 className="mt-4 font-serif text-display leading-[1.05]">{judul(t("curationTitle"))}</h2>
            <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed text-[var(--on-navy)]/80">
              {en
                ? "Official recognition by Indonesia's Ministry of Education through Puspresnas. Every IYSA competition branch is submitted for curation, and the results are published in SIMT, the national talent database."
                : "Pengakuan resmi Kemendikdasmen lewat Puspresnas. Tiap cabang ajang IYSA diajukan untuk dikurasi, dan hasilnya terbit di SIMT — pangkalan data talenta nasional."}
            </p>

            <dl className="mt-8 grid grid-cols-3 gap-3">
              {angka.map((a, i) => (
                <div key={a.label} className="orbit relative overflow-hidden border border-[var(--on-navy)]/15 bg-[var(--on-navy)]/[0.06] px-4 py-4">
                  <span aria-hidden className={`absolute top-0 left-4 h-1 w-8 rounded-b-full ${["bg-[var(--logo-teal)]", "bg-[var(--logo-coral)]", "bg-[var(--logo-navy)]"][i]}`} />
                  <dd className="tnum font-serif text-[30px] leading-none font-bold tracking-[-0.02em] md:text-[40px]">{a.nilai}</dd>
                  <dt className="mt-2 text-[12.5px] leading-snug text-[var(--on-navy)]/70">{a.label}</dt>
                </div>
              ))}
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="https://simt.kemendikdasmen.go.id/kurasi/advanced-search?organizer=Indonesian%20Young%20Scientist%20Association" target="_blank" rel="noreferrer" className="tombol tombol-kecil">
                {t("curationVerify")}
                <span aria-hidden className="elektron"><span className="ke-luar">↗</span></span>
              </a>
              <Link href="/curation" className="tombol tombol-kecil tombol-garis">
                {t("curationHighlightAll")}
                <span aria-hidden className="elektron"><span>→</span></span>
              </Link>
            </div>
          </div>

          {/* ── Manfaat ── */}
          <div className="lg:col-span-5">
            <p className="font-sans text-[11px] font-bold tracking-[0.14em] text-[var(--on-navy)]/65 uppercase">
              {en ? "What it means for participants" : "Artinya bagi peserta"}
            </p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {manfaat.map(([judul, isi], i) => (
                <li key={judul} className="flex items-start gap-3.5 rounded-[var(--r-3)] border border-[var(--on-navy)]/12 bg-[var(--on-navy)]/[0.05] p-3.5">
                  <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white ${["bg-[#2e9c97]", "bg-[#2f5490]", "bg-[#ef5138]", "bg-[#1f5fae]"][i]}`}>
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                      {ikonManfaat[i]}
                    </svg>
                  </span>
                  <span>
                    <span className="block text-[14.5px] font-bold">{t(judul)}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-[var(--on-navy)]/72">{t(isi)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ── Sorotan: kartu bercincin skor, bisa digeser ── */}
        {sorotan.length > 0 && (
          <div className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-serif text-[22px]">{t("curationHighlightTitle")}</h3>
                <p className="mt-1 text-[14px] text-[var(--on-navy)]/70">{t("curationHighlightLead")}</p>
              </div>
            </div>
            <div className="mt-5"><PenggeserMendatar className="gap-3 py-2">
              {sorotan.map((e) => {
                const slug = slugSeri(e.akronim);
                const bintang = Math.min(5, Math.max(1, e.bintang ?? 1));
                const skor = e.skor ?? null;
                const keliling = 2 * Math.PI * 30;
                const isi = (
                  <>
                    <div className="flex items-center gap-4">
                      {/* Cincin skor: orbit yang terisi sesuai nilai kurasi. */}
                      <span className="relative grid h-[72px] w-[72px] shrink-0 place-items-center">
                        <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" aria-hidden>
                          <circle cx="36" cy="36" r="30" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="5" />
                          <circle cx="36" cy="36" r="30" fill="none" stroke={bintang >= 4 ? "#2ec4b6" : bintang === 3 ? "#f5a524" : "#ff6b4a"} strokeWidth="5" strokeLinecap="round"
                            strokeDasharray={`${((skor ?? bintang * 18) / 100) * keliling} ${keliling}`} />
                        </svg>
                        <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-white p-1.5">
                          {e.logo ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={gambarDashboard(e.logo, 128)} alt="" loading="lazy" className="h-full w-full object-contain" />
                          ) : (
                            <span className="font-sans text-[10px] font-bold text-[#0b2948]">{e.akronim.slice(0, 4)}</span>
                          )}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <p className="font-sans text-[15px] font-bold tracking-[0.04em]">
                          {e.akronim} <span className="tnum font-normal text-[var(--on-navy)]/60">{e.tahun}</span>
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-[var(--on-navy)]/70">{e.nama}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-2 border-t border-[var(--on-navy)]/12 pt-3">
                      <div>
                        <div className="flex gap-0.5 text-[#f5a524]" aria-label={`${bintang}/5`}>
                          {[1, 2, 3, 4, 5].map((i) => <Bintang key={i} penuh={i <= bintang} />)}
                        </div>
                        <p className="mt-1 text-[13px] font-semibold">{t(`curationScale${bintang}`)}</p>
                      </div>
                      {skor != null && (
                        <p className="tnum text-right font-serif text-[26px] leading-none font-bold">
                          {fmtSkor.format(skor)}
                          <span className="block font-sans text-[10.5px] font-normal tracking-wide text-[var(--on-navy)]/60 uppercase">{en ? "score" : "skor"}</span>
                        </p>
                      )}
                    </div>
                  </>
                );
                const kelas = "orbit-hidup flex h-full flex-col border border-[var(--on-navy)]/15 bg-[var(--on-navy)]/[0.06] p-4";
                return (
                  <li key={`${e.akronim}-${e.tahun}`} className="w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-[calc(25%-9px)]">
                    {seriDipin.has(e.akronim.toUpperCase()) ? (
                      <Link href={`/curation/${slug}/${e.tahun}`} className={`${kelas} hover:border-[var(--on-navy)]/35 hover:bg-[var(--on-navy)]/[0.1]`}>
                        {isi}
                      </Link>
                    ) : (
                      <div className={kelas}>{isi}</div>
                    )}
                  </li>
                );
              })}
            </PenggeserMendatar></div>
          </div>
        )}

      </div>
      </div>
     </div>
    </section>
  );
}
