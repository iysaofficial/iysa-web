import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader } from "@/components/ui";

import { Elektron } from "@/components/elektron";
import { NavSeksi } from "@/components/nav-seksi";
import { IkonKategori } from "@/components/ikon-kategori";
import { IysaWordmark } from "@/components/iysa-logo";
import { PaketTab } from "@/components/paket-tab";
import { GulirMendatar } from "@/components/gulir-mendatar";
import { Link } from "@/i18n/navigation";

const WARNA_KAT = ["#2e9c97", "#1f5fae", "#ef5138", "#7c3aed", "#d97706", "#0e7490", "#be185d", "#65a30d"];
import { pageMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { ambilSemuaSeriDashboard, gambarDashboard, bannerSeragam } from "@/lib/dashboard-event";
import { slugSeri } from "@/lib/kurasi";
import { ambilDetailEdisi, type DetailEdisi } from "@/lib/edisi-detail";
import { judul as kapitalJudul } from "@/lib/judul";

/**
 * Halaman detail SATU edisi (2026-12-01) — seluruh isinya dari dasbor
 * (identitas, kategori, paket, jadwal, timeline, awards, peserta,
 * dokumentasi, publikasi, guidebook, pemenang, kurasi). Seksi yang datanya
 * kosong tidak dirender sama sekali.
 */
export const revalidate = 300;

async function akronimDariSlug(slug: string): Promise<string> {
  const peta = await ambilSemuaSeriDashboard();
  for (const k of peta.keys()) if (slugSeri(k) === slug) return k;
  return slug.toUpperCase();
}

type Params = { locale: Locale; slug: string; tahun: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug, tahun } = await params;
  const d = await ambilDetailEdisi(await akronimDariSlug(slug), tahun, locale);
  if (!d) return {};
  return pageMetadata({
    locale,
    path: `events/series/${slug}/${tahun}`,
    title: `${d.akronim} ${d.tahun} — ${d.nama}`,
    description: (d.latar ?? d.nama).slice(0, 160),
    og: { eyebrow: `${d.akronim} ${d.tahun}`, heading: d.nama },
  });
}

const BULAN = (locale: string) => (locale === "en" ? "en-GB" : "id-ID");
function tgl(v: string | null, locale: string, opsi: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!v) return null;
  const d = new Date(`${v.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(BULAN(locale), { ...opsi, timeZone: "UTC" });
}

/** Satu panel jalur mendatar: nomor besar, label, judul, lalu isi. */
function Panel({ id, no, eyebrow, judul, lebar, className = "", children }: { id: string; no?: string; eyebrow: string; judul: string; lebar?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} data-panel className={`panel-m ${className}`} style={lebar ? { width: lebar } : undefined}>
      <header className="panel-kepala">
        {no && <span aria-hidden className="panel-no tnum">{no}</span>}
        <div className="min-w-0">
          <p className="eyebrow truncate">{eyebrow}</p>
          <h2 className="font-serif text-[clamp(1.45rem,1.2rem+0.9vw,2rem)] leading-tight text-[var(--ink)]">{kapitalJudul(judul)}</h2>
        </div>
      </header>
      <div className="panel-isi">{children}</div>
    </section>
  );
}

export default async function EdisiPage({ params }: { params: Promise<Params> }) {
  const { locale, slug, tahun } = await params;
  setRequestLocale(locale);
  const en = locale === "en";
  const d: DetailEdisi | null = await ambilDetailEdisi(await akronimDariSlug(slug), tahun, locale);
  if (!d) notFound();

  const rentang = [tgl(d.mulai, locale), tgl(d.selesai, locale)].filter(Boolean).join(" – ");
  const modaLabel = { online: en ? "Online" : "Daring", offline: en ? "Onsite" : "Luring", hybrid: en ? "Hybrid" : "Hibrida" }[d.moda ?? ""] ?? null;
  const lingkupLabel = d.lingkup === "international" ? (en ? "International" : "Internasional") : d.lingkup === "national" ? (en ? "National" : "Nasional") : null;
  const hrefDaftar = d.pendaftaranDibuka ? d.pendaftaranUrl ?? d.situs : null;
  const fotoSemua = d.dokumentasi.flatMap((g) => g.foto).slice(0, 9);
  const uang = (p: { harga: number; asal: string | null }) =>
    new Intl.NumberFormat(BULAN(locale), { style: "currency", currency: p.asal === "international" ? "USD" : "IDR", maximumFractionDigits: 0 }).format(p.harga);

  /* Menu = tab yang tampil di portal peserta dasbor (Overview, Kategori,
     Paket, Timeline, Kontak). Awards/Winners/Mitra disembunyikan di portal,
     jadi tidak masuk menu di sini. */
  const navigasi = [
    ["about", en ? "About" : "Tentang"],
    d.kategori.length && ["categories", en ? "Categories" : "Kategori"],
    d.paket.length && ["fees", en ? "Packages" : "Paket & biaya"],
    d.jadwal.length && ["schedule", en ? "Schedule" : "Jadwal"],
    ["contact", en ? "Contact" : "Kontak"],
  ].filter(Boolean) as [string, string][];

  const hariIni = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const sisaMulai = d.mulai ? Math.round((Date.parse(d.mulai) - Date.parse(hariIni)) / 86_400_000) : null;
  const berikutnya = d.jadwal.find((a) => a.tanggal >= hariIni) ?? null;
  const kalimat = (d.latar ?? "").match(/^[\s\S]*?[.!?](\s|$)/)?.[0]?.trim() ?? d.latar ?? "";
  const kalimatPertama = kalimat.length > 280 ? `${kalimat.slice(0, 260)}…` : kalimat;
  const sisaLatar = d.latar && kalimat.length <= 280 ? d.latar.slice(kalimat.length).trim() : d.latar && kalimat.length > 280 ? d.latar : "";

  /* Hasil (dokumentasi, pemenang, kurasi) hanya untuk edisi yang SUDAH
     terselenggara — edisi mendatang belum punya hasil. */
  /* Press release + tautan liputan media (publikasi dasbor: pressRelease, mediaLinks). */
  const rilis = d.publikasi.filter((p) => /press|media/i.test(p.jenis));
  const sudahSelesai = (d.selesai ?? d.mulai ?? "9999") < hariIni;
  const nomor = (id: string) => String(navigasi.findIndex(([k]) => k === id) + 1).padStart(2, "0");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd(
              [
                { name: "Event", path: "/events" },
                { name: d.akronim, path: `/events/series/${slug}` },
                { name: d.tahun, path: `/events/series/${slug}/${d.tahun}` },
              ],
              locale,
            ),
          ),
        }}
      />

      <PageHeader
        ikon="award"
        jejak={[{ label: "Event", href: "/events" }, { label: d.akronim, href: `/events/series/${slug}` }]}
        latar={(() => { const g = d.foto ?? (d.banner && !bannerSeragam(d.banner) ? d.banner : null); return g ? gambarDashboard(g, 1280) : undefined; })()}
        logo={d.logo ? gambarDashboard(d.logo, 256) : undefined}
        eyebrow={`${d.akronim} ${d.tahun}`}
        title={d.nama}
        lead={[rentang, d.lokasi.luring].filter(Boolean).join(" · ") || undefined}
        count={d.peserta && d.peserta.tim > 0 ? d.peserta.tim : undefined}
        countLabel={en ? "participating teams" : "tim peserta"}
        judulJejak={`${d.akronim} ${d.tahun}`}
        chip={
          <>
            {lingkupLabel && <span className="chip-panel">{lingkupLabel}</span>}
            {modaLabel && <span className="chip-panel">{modaLabel}</span>}
            <span className={`chip-panel ${d.pendaftaranDibuka ? "chip-panel-hidup" : ""}`}>
              {d.pendaftaranDibuka ? (en ? "Registration open" : "Pendaftaran dibuka") : en ? "Registration closed" : "Pendaftaran ditutup"}
            </span>
          </>
        }
        dokLuar
      />

      {/* Isi edisi DIGESER MENDATAR: gulir turun = panel bergeser ke kanan.
          Dok (menu seksi + Daftar) ikut menempel di atas panggung. */}
      <GulirMendatar
        label={{ sebelum: en ? "Previous section" : "Seksi sebelumnya", sesudah: en ? "Next section" : "Seksi berikutnya", petunjuk: en ? "Scroll to slide →" : "Gulir untuk menggeser →" }}
        kepala={
          <div className="dok-kepala shell relative z-10">
            <div className="dok-kepala-isi dok-edisi">
              <Link href="/" aria-label="IYSA" className="dok-logo"><IysaWordmark size={24} /></Link>
              <NavSeksi daftar={navigasi} label={en ? "On this page" : "Di halaman ini"} />
              <div className="flex shrink-0 gap-2">
                {hrefDaftar && (
                  <a href={hrefDaftar} className="tombol tombol-kecil tombol-koral">
                    <span className="hidden sm:inline">{en ? "Register now" : "Daftar sekarang"}</span>
                    <span className="sm:hidden">{en ? "Register" : "Daftar"}</span>
                    <Elektron keLuar />
                  </a>
                )}
                {d.situs && (
                  <a href={d.situs} target="_blank" rel="noreferrer" className="tombol tombol-kecil tombol-garis max-lg:!hidden">
                    {en ? "Official site" : "Situs resmi"} <Elektron keLuar />
                  </a>
                )}
              </div>
            </div>
          </div>
        }
      >
        {/* ── 01 Tentang: tiket tegak · editorial · tujuan ── */}
        <Panel id="about" no="01" eyebrow={`${d.akronim} ${d.tahun}`} judul={en ? `About ${d.akronim}` : `Tentang ${d.akronim}`} className="panel-tentang">
          <div className="tiket-acara is-tegak">
            <div className="tiket-bagian">
              <p className="eyebrow">{en ? "Dates" : "Tanggal"}</p>
              <p className="tnum mt-1 font-serif text-[19px] leading-tight text-[var(--ink)]">{rentang || "—"}</p>
              {sisaMulai !== null && sisaMulai > 0 && <p className="mt-1 text-[12px] font-bold text-[var(--teal)]">{en ? `starts in ${sisaMulai} days` : `mulai ${sisaMulai} hari lagi`}</p>}
            </div>
            <div className="tiket-bagian">
              <p className="eyebrow">{en ? "Venue" : "Pelaksanaan"}</p>
              <p className="mt-1 text-[14.5px] font-bold text-[var(--ink)]">{modaLabel ?? "—"}</p>
              {d.lokasi.luring && <p className="text-[13px] text-[var(--ink-muted)]">📍 {d.lokasi.luring}</p>}
              {d.lokasi.daring && <p className="text-[13px] text-[var(--ink-muted)]">💻 {d.lokasi.daring}</p>}
            </div>
            <div className="tiket-bagian">
              <p className="eyebrow">{en ? "Level" : "Tingkat & jenjang"}</p>
              <p className="mt-1 text-[14.5px] font-bold text-[var(--ink)]">{lingkupLabel ?? "—"}</p>
              {d.jenjang.length > 0 && (
                <p className="mt-1 flex flex-wrap gap-1">
                  {d.jenjang.map((j) => <span key={j} className="kapsul bg-[var(--bg-sunk)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">{j}</span>)}
                </p>
              )}
            </div>
            <div className={`tiket-bagian tiket-sobek ${d.pendaftaranDibuka ? "is-buka" : ""}`}>
              <p className="eyebrow">{en ? "Registration" : "Pendaftaran"}</p>
              <p className="mt-1 font-serif text-[20px] leading-tight">{d.pendaftaranDibuka ? (en ? "Open" : "Dibuka") : en ? "Closed" : "Ditutup"}</p>
              {d.pendaftaranTutup && <p className="text-[12px] opacity-85">{d.pendaftaranDibuka ? (en ? "until " : "sampai ") : ""}{tgl(d.pendaftaranTutup, locale)}</p>}
            </div>
          </div>
          {d.latar && (
            <div className="panel-gulir" data-lenis-prevent>
              <p className="kutipan-besar">{kalimatPertama}</p>
              {sisaLatar && <div className="prose-ink mt-4 text-[14.5px] leading-relaxed">{sisaLatar.split(/\n{2,}/).map((x, i) => <p key={i}>{x}</p>)}</div>}
            </div>
          )}
          {d.tujuan.length > 0 && (
            <div className="panel-gulir" data-lenis-prevent>
              <p className="eyebrow">{en ? "Objectives" : "Tujuan"}</p>
              <ol className="tujuan-orbit mt-4">
                {d.tujuan.map((x, i) => (
                  <li key={i}>
                    <span className="tujuan-no tnum">{i + 1}</span>
                    <span className="text-[14px] leading-snug text-[var(--ink-muted)]">{x}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Panel>

        {/* ── 02 Kategori: kartu bernomor raksasa, dua baris mengalir ke kanan ── */}
        {d.kategori.length > 0 && (
          <Panel id="categories" no="02" eyebrow={`${d.kategori.length} ${en ? "categories" : "kategori"}`} judul={en ? "Competition categories" : "Kategori lomba"}>
            <ul className={`kategori-kisi ${d.kategori.length > 3 ? "is-dua" : ""}`}>
              {d.kategori.map((k, i) => (
                <li key={k.nama} className="kategori-kartu" style={{ ["--warna" as string]: WARNA_KAT[i % WARNA_KAT.length] } as CSSProperties}>
                  <span aria-hidden className="kategori-no tnum">{String(i + 1).padStart(2, "0")}</span>
                  {/* Ikon kategori dari dasbor (Lucide). */}
                  <span className="kategori-ikon"><IkonKategori nama={k.ikon} className="h-6 w-6" /></span>
                  <p className="relative font-serif text-[19px] leading-snug text-[var(--ink)]">{k.nama}</p>
                  {k.keterangan && <p className="relative mt-2.5 line-clamp-4 text-[13px] leading-relaxed text-[var(--ink-muted)]">{k.keterangan}</p>}
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {/* ── 03 Paket & biaya ── */}
        {d.paket.length > 0 && (
          <Panel id="fees" no={nomor("fees")} eyebrow={en ? "Choose your package" : "Pilih paketmu"} judul={en ? "Packages & fees" : "Paket & biaya"}>
            <PaketTab
              paket={d.paket.map((p) => ({
                nama: p.nama,
                harga: uang(p),
                satuan: p.modeHarga === "per_team" ? (en ? "team" : "tim") : en ? "person" : "orang",
                asal: p.asal === "international" ? "international" : "indonesia",
                moda: p.moda ? (p.moda === "online" ? (en ? "Online" : "Daring") : en ? "Onsite" : "Luring") : null,
                manfaat: p.manfaat,
                anggota: p.maksAnggota ? `${p.minAnggota ?? 1}–${p.maksAnggota} ${en ? "members per team" : "anggota per tim"}` : null,
              }))}
              label={{ indonesia: en ? "Indonesian participants" : "Peserta Indonesia", internasional: en ? "International participants" : "Peserta internasional", terlengkap: en ? "Most complete" : "Paling lengkap" }}
            />
          </Panel>
        )}

        {/* ── 04 Jadwal: rel tanggal penting lalu kolom per hari ── */}
        {d.jadwal.length > 0 && (
          <Panel id="schedule" no={nomor("schedule")} eyebrow={berikutnya ? `${en ? "Next" : "Berikutnya"}: ${berikutnya.judul}` : en ? "Timeline" : "Linimasa"} judul={en ? "Schedule" : "Jadwal"} className="panel-jadwal">
            {/* Jadwal Kegiatan edisi saja, dua baris berbelok: baris atas
                ke kanan, belok, baris bawah kembali ke kiri. */}
            <div className="jadwal-ular">
              {[d.jadwal.slice(0, Math.ceil(d.jadwal.length / 2)), d.jadwal.slice(Math.ceil(d.jadwal.length / 2))].map((baris, r) =>
                baris.length > 0 && (
                  <ol key={r} className={`jadwal-ular-baris ${r ? "is-balik" : ""}`} style={{ ["--k" as string]: Math.ceil(d.jadwal.length / 2), ["--n-baris" as string]: baris.length } as CSSProperties}>
                    {baris.map((a, i) => {
                      const st = a.tanggal < hariIni ? "lewat" : a.tanggal === berikutnya?.tanggal && a.judul === berikutnya?.judul ? "berikut" : "nanti";
                      const sisa = Math.round((Date.parse(a.tanggal) - Date.parse(hariIni)) / 86_400_000);
                      return (
                        <li key={`${a.tanggal}-${i}`} className={`jadwal-simpul is-${st}`}>
                          <span aria-hidden className="jadwal-titik" />
                          <span className="jadwal-tanggal">
                            <span className="tnum font-serif text-[26px] leading-none font-bold">{tgl(a.tanggal, locale, { day: "2-digit" })}</span>
                            <span className="text-[10px] font-bold tracking-[0.1em] uppercase">{tgl(a.tanggal, locale, { month: "short", year: "numeric" })}</span>
                          </span>
                          <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-snug font-semibold text-[var(--ink)]">{a.judul}</p>
                          <p className="mt-1 text-[12px] font-bold text-[var(--ink-faint)]">
                            {st === "lewat" ? (en ? "Done" : "Selesai") : sisa === 0 ? (en ? "Today" : "Hari ini") : en ? `in ${sisa} days` : `${sisa} hari lagi`}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                ),
              )}
            </div>
          </Panel>
        )}

        {/* ── 05 Kontak & berkas ── */}
        <Panel id="contact" no={nomor("contact")} eyebrow={en ? "Get in touch" : "Hubungi panitia"} judul={en ? "Contact & documents" : "Kontak & berkas"}>
          <div className="flex h-full gap-4">
            <div className="flex w-[min(300px,80vw)] shrink-0 flex-col gap-3">
              {d.kontak.whatsapp && (
                <a href={`https://wa.me/${d.kontak.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="kontak-kartu" style={{ ["--warna" as string]: "#25d366" } as CSSProperties}>
                  <span className="kontak-ikon">✆</span>
                  <span className="eyebrow">WhatsApp</span>
                  <span className="tnum text-[15px] font-bold text-[var(--ink)]">{d.kontak.whatsapp}</span>
                </a>
              )}
              {d.kontak.surel && (
                <a href={`mailto:${d.kontak.surel}`} className="kontak-kartu" style={{ ["--warna" as string]: "#1f5fae" } as CSSProperties}>
                  <span className="kontak-ikon">✉</span>
                  <span className="eyebrow">{en ? "Email" : "Surel"}</span>
                  <span className="text-[14px] font-bold break-all text-[var(--ink)]">{d.kontak.surel}</span>
                </a>
              )}
              {d.situs && (
                <a href={d.situs} target="_blank" rel="noreferrer" className="kontak-kartu" style={{ ["--warna" as string]: "#2e9c97" } as CSSProperties}>
                  <span className="kontak-ikon">🌐</span>
                  <span className="eyebrow">{en ? "Official site" : "Situs resmi"}</span>
                  <span className="text-[14px] font-bold break-all text-[var(--ink)]">{d.situs.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
                </a>
              )}
            </div>
            {d.berkas.length > 0 && (
              <ul className="berkas-kisi">
                {d.berkas.map((b) => (
                  <li key={b.url}>
                    <a href={b.url} target="_blank" rel="noreferrer" className="berkas-kartu group">
                      <span className="berkas-ikon">PDF</span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[14px] font-bold text-[var(--ink)] group-hover:text-[var(--teal)]">{b.judul}</span>
                        <span className="text-[12px] text-[var(--ink-faint)]">{en ? "Open document" : "Buka dokumen"} ↗</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>

        {/* ── Press release & liputan media edisi ini (2026-12-02, pemilik) ── */}
        {rilis.length > 0 && (
          <Panel id="press" eyebrow={en ? "Media" : "Media"} judul={en ? "Press Release" : "Press Release"} lebar={`min(${Math.min(rilis.length, 4) * 236 + 20}px, 92vw)`}>
            <ul className="rilis-kisi">
              {rilis.slice(0, 8).map((p) => (
                <li key={p.link}>
                  <a href={p.link} target="_blank" rel="noreferrer" className="rilis-kartu group">
                    <span className="rilis-gambar">
                      {p.gambar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={gambarDashboard(p.gambar, 320)} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <span aria-hidden className="rilis-ikon">📰</span>
                      )}
                    </span>
                    <span className="block p-3">
                      <b className="block text-[11px] tracking-wide text-[var(--teal)] uppercase">{/press/i.test(p.jenis) ? "Press release" : en ? "Media coverage" : "Liputan media"}</b>
                      <span className="mt-1 line-clamp-3 block text-[13px] leading-snug text-[var(--ink)] group-hover:text-[var(--teal)]">{p.judul ?? p.link.replace(/^https?:\/\//, "")}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {/* ══ Di luar menu portal; hanya bila edisi SUDAH terselenggara ══ */}
        {sudahSelesai && fotoSemua.length > 0 && (
          <Panel id="gallery" eyebrow={en ? "Documentation" : "Dokumentasi"} judul={en ? "Moments" : "Momen"}>
            <ul className="foto-kisi">
              {fotoSemua.map((f, i) => (
                <li key={f.gambar} className={`relative overflow-hidden rounded-[var(--r-3)] bg-[var(--bg-sunk)] ${i === 0 ? "row-span-2 col-span-2" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={gambarDashboard(f.gambar, i === 0 ? 960 : 640)} alt={f.label ?? ""} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  {f.label && <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/75 to-transparent px-3 pt-8 pb-2.5 text-[12px] leading-snug text-white">{f.label.split("\n")[0]}</span>}
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {sudahSelesai && d.pemenang.length > 0 && (
          <Panel id="winners" eyebrow={en ? "Results" : "Hasil"} judul={en ? "List of winners" : "Daftar pemenang"} lebar="min(420px, 86vw)">
            <ul className="flex flex-col gap-2">
              {d.pemenang.map((w) => (
                <li key={w.url}>
                  <a href={w.url} target="_blank" rel="noreferrer" className="berkas-kartu group">
                    <span className="berkas-ikon !bg-[#f5a524]">🏆</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold text-[var(--ink)] group-hover:text-[var(--teal)]">{w.judul}</span>
                      <span className="text-[12px] text-[var(--ink-faint)]">{[w.moda === "online" ? (en ? "Online" : "Daring") : w.moda === "offline" ? (en ? "Onsite" : "Luring") : null, w.jenjang].filter(Boolean).join(" · ")}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {sudahSelesai && d.kurasi.length > 0 && (
          <Panel id="curation" eyebrow="Puspresnas" judul={en ? "Curation" : "Kurasi"} lebar="min(400px, 86vw)">
            <ol className="kurasi-jejak">
              {d.kurasi.map((k, i) => (
                <li key={k.label} className={k.nada === "selesai" ? "is-selesai" : ""}>
                  <span className="kurasi-no tnum">{k.nada === "selesai" ? "✓" : i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-bold text-[var(--ink)]">{k.label}</span>
                    {k.status && <span className="block text-[12.5px] text-[var(--teal)]">{k.status}</span>}
                    {k.bintang != null && (
                      <span className="mt-1 block text-[15px] text-[#f5a524]">
                        {"★".repeat(k.bintang)}<span className="text-[var(--line)]">{"★".repeat(5 - k.bintang)}</span>
                        {k.skor != null && <span className="tnum ml-2 text-[12.5px] text-[var(--ink-muted)]">{en ? "score" : "skor"} {k.skor.toLocaleString(BULAN(locale), { maximumFractionDigits: 1 })}</span>}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        )}

        {/* ── Penutup ── */}
        <section data-panel className="panel-m panel-penutup">
          <div className="penutup-kartu">
            {d.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={gambarDashboard(d.logo, 128)} alt="" className="h-14 w-auto rounded-[var(--r-2)] bg-white p-1.5 object-contain" />
            )}
            <p className="mt-5 font-serif text-[clamp(1.6rem,1.3rem+1vw,2.3rem)] leading-tight">
              {hrefDaftar ? (en ? `Ready for ${d.akronim} ${d.tahun}?` : `Siap ikut ${d.akronim} ${d.tahun}?`) : `${d.akronim} ${d.tahun}`}
            </p>
            <p className="mt-2 text-[14px] text-white/80">{[rentang, d.lokasi.luring].filter(Boolean).join(" · ")}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {hrefDaftar && <a href={hrefDaftar} className="tombol tombol-koral">{en ? "Register now" : "Daftar sekarang"} <Elektron keLuar /></a>}
              <Link href={`/events/series/${slug}`} className="tombol tombol-garis-terang">{en ? `All ${d.akronim} editions` : `Semua edisi ${d.akronim}`} <Elektron /></Link>
            </div>
          </div>
        </section>
      </GulirMendatar>
    </>
  );
}
