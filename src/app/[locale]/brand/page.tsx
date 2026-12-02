import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageHeader, Section, ButtonLink, MoreLink, Pill } from "@/components/ui";
import { Elektron } from "@/components/elektron";
import { OrbitHias } from "@/components/orbit-hias";
import { pageMetadata } from "@/lib/seo";

/**
 * Panduan identitas merek IYSA — versi hidup dari docs/identitas-merek.md.
 *
 * Setiap contoh di halaman ini memakai kelas yang SAMA dengan situsnya
 * (bentuk-orbit.css, globals.css), jadi halaman ini tidak bisa berbeda dari
 * yang sebenarnya tayang. Tidak masuk menu dan tidak diindeks: ini rujukan
 * untuk tim (desain, publikasi, pengembang), bukan untuk peserta.
 */

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata({
    locale,
    path: "/brand",
    title: "Identitas Merek IYSA",
    description: "Warna, huruf, bentuk Orbit, dan gerak IYSA.",
    noIndex: true,
  });
}

function Contoh({ judul, catatan, children, gelap = false }: { judul: string; catatan?: string; children: ReactNode; gelap?: boolean }) {
  return (
    <figure className="flex flex-col gap-3">
      <div
        className={`orbit-panel relative isolate grid min-h-44 [--latar-lekuk:var(--bg-sunk)] place-items-center overflow-hidden border border-[var(--line)] p-8 ${
          gelap ? "tema-navy" : "bg-[var(--bg-sunk)]"
        }`}
      >
        {children}
      </div>
      <figcaption>
        <p className="font-serif text-[17px] text-[var(--ink)]">{judul}</p>
        {catatan && <p className="mt-1 text-[14px] leading-relaxed text-[var(--ink-muted)]">{catatan}</p>}
      </figcaption>
    </figure>
  );
}

function Warna({ nama, nilai, peran }: { nama: string; nilai: string; peran: string }) {
  return (
    <li className="kartu flex flex-col">
      <span className="h-20 w-full" style={{ background: `var(${nilai})` }} />
      <span className="flex flex-col gap-0.5 p-4">
        <span className="font-sans text-[14px] font-bold text-[var(--ink)]">{nama}</span>
        <code className="text-[12px] text-[var(--ink-faint)]">{nilai}</code>
        <span className="mt-1 text-[13px] leading-snug text-[var(--ink-muted)]">{peran}</span>
      </span>
    </li>
  );
}

function Token({ nama, nilai, guna }: { nama: string; nilai: string; guna: string }) {
  return (
    <tr className="border-b border-[var(--line)] last:border-0">
      <td className="py-2.5 pr-4 align-top"><code className="text-[13px] text-[var(--navy)]">{nama}</code></td>
      <td className="py-2.5 pr-4 align-top text-[13px] text-[var(--ink-muted)] tnum">{nilai}</td>
      <td className="py-2.5 align-top text-[13.5px] text-[var(--ink-muted)]">{guna}</td>
    </tr>
  );
}

function TabelToken({ children }: { children: ReactNode }) {
  return (
    <div className="orbit-panel overflow-x-auto border border-[var(--line)] px-5 py-2">
      <table className="w-full min-w-[560px] text-left">
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export default async function BrandPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <PageHeader ikon="palette"
        eyebrow="Panduan merek"
        title="Identitas merek IYSA"
        lead="Warna, huruf, bentuk, dan gerak IYSA. Setiap contoh di halaman ini memakai kode yang sama dengan situsnya, jadi yang tampil di sini adalah yang berlaku."
      />

      {/* ── 1. Lambang ── */}
      <Section title="1. Lambang" lead="Tiga orbit elips miring berwarna navy, teal, dan koral, masing-masing berujung elektron bulat, mengelilingi bola dunia. Semua bentuk dan gerak di bawah diturunkan dari lambang ini.">
        <div className="grid gap-6 md:grid-cols-3">
          <Contoh judul="Lambang + logotype" catatan="Dipakai di navbar layar lebar. Jarak aman di sekeliling lambang minimal setinggi huruf “I”.">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/logo/iysa-lockup.svg" alt="Logo IYSA" className="h-16 w-auto" />
          </Contoh>
          <Contoh judul="Lambang saja" catatan="Ikon, favicon, avatar media sosial, cap air.">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/logo/iysa-mark-traced.svg" alt="" className="h-24 w-24" />
          </Contoh>
          <Contoh judul="Di atas navy" catatan="Orbit navy menjadi putih; teal dan koral dijenuhkan." gelap>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/logo/iysa-white-logo.webp" alt="" className="h-16 w-auto" />
          </Contoh>
        </div>
      </Section>

      {/* ── 2. Warna ── */}
      <Section sunk title="2. Warna" lead="Palet situs (lolos uji kontras WCAG di scripts/contrast.mjs) terpisah dari warna lambang. Pembagian perannya aturan, bukan selera.">
        <ul className="muncul-anak grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <Warna nama="Navy" nilai="--navy" peran="Struktur, judul, tombol utama. Paling sering muncul." />
          <Warna nama="Teal / biru" nilai="--teal" peran="Tautan dan penanda keadaan. Sering, tapi selalu kecil." />
          <Warna nama="Koral" nilai="--coral" peran="SATU ajakan utama per layar. Kelangkaannya yang membuatnya berwibawa." />
          <Warna nama="Tinta" nilai="--ink" peran="Teks isi." />
          <Warna nama="Orbit navy" nilai="--logo-navy" peran="Warna lambang & orbit hias." />
          <Warna nama="Orbit teal" nilai="--logo-teal" peran="Warna lambang & orbit hias." />
          <Warna nama="Orbit koral" nilai="--logo-coral" peran="Warna lambang & orbit hias." />
          <Warna nama="Latar cekung" nilai="--bg-sunk" peran="Seksi selang-seling, kartu teduh." />
        </ul>
      </Section>

      {/* ── 3. Huruf ── */}
      <Section title="3. Huruf" lead="Pasangan klasik: serif untuk suara institusi, sans untuk informasi.">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="kartu p-7">
            <p className="eyebrow">Judul · Georgia</p>
            <p className="mt-3 font-serif text-display text-[var(--navy)]">Ilmuwan muda Indonesia</p>
            <p className="mt-3 text-[14px] text-[var(--ink-muted)]">Judul, subjudul, kutipan visi, akronim, angka besar. Ketebalan normal; tebal hanya untuk angka.</p>
          </div>
          <div className="kartu p-7">
            <p className="eyebrow">Isi · Arial</p>
            <p className="mt-3 text-lead text-[var(--ink)]">Teks isi, navigasi, tombol, lencana, label seksi, dan metadata.</p>
            <p className="mt-3 text-[14px] text-[var(--ink-muted)]">Label seksi: huruf kapital kecil, spasi 0,14em, teal (<code>.eyebrow</code>).</p>
          </div>
        </div>
      </Section>

      {/* ── 4. Bentuk Orbit ── */}
      <Section sunk title="4. Bentuk: Orbit" lead="Bahasa bentuk IYSA, diambil dari lekukan lambang: celah tempat orbit saling silang, dan bola di ujung tiap orbit. Tidak ada sudut tajam 90° pada benda yang bisa disentuh.">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Contoh judul="Lekuk elektron" catatan="Dari celah silang & bola di ujung orbit: sudut kanan atas kartu dilekuk ke dalam, bola elektron berpanah duduk di ceruknya. Hanya untuk kartu yang bisa diklik.">
            <a href="#" className="kartu block h-28 w-44" aria-label="Contoh kartu" />
          </Contoh>
          <Contoh judul="Ujung elektron" catatan="Tombol kapsul berakhir di bola elektron berpanah di dalam kapsulnya, seperti ujung goresan orbit. Saat disentuh, bolanya bergeser dan panahnya melesat.">
            <span className="flex flex-col items-center gap-4">
              <span className="tombol tombol-kecil">Daftar <span className="elektron"><span>→</span></span></span>
              <span className="titik-elektron hidup h-3 w-3 text-[var(--logo-teal)]" />
            </span>
          </Contoh>
          <Contoh judul="Kapsul" catatan="Goresan orbit berujung bulat. Tombol, lencana, chip, kolom isian.">
            <span className="flex flex-col items-center gap-2">
              <Pill tone="teal">Internasional</Pill>
              <span className="kapsul border border-[var(--border)] px-4 py-1.5 text-[13.5px] text-[var(--ink-muted)]">Chip mitra</span>
            </span>
          </Contoh>
          <Contoh judul="Tetes" catatan="Bumi di pusat orbit: tiga sudut bulat penuh, satu kecil. Foto orang & avatar. Sudutnya berpindah saat disentuh.">
            <span className="tetes block h-24 w-24 bg-gradient-to-br from-[var(--logo-teal)] to-[var(--logo-navy)]" />
          </Contoh>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Contoh judul="Busur" catatan="Potongan orbit raksasa selebar layar. Tepi bawah blok hero (lurus saat dibuka, melengkung begitu digulir) dan tepi atas kaki halaman — hanya di dua tempat itu.">
            <span className="tema-navy busur-bawah block h-20 w-full" />
          </Contoh>
          <Contoh judul="Orbit hias" catatan="Tiga cincin berwarna lambang, berputar sangat pelan. Dekorasi kepala halaman, panel Kurasi, kaki halaman. Selalu samar, tidak pernah di belakang teks penting.">
            <OrbitHias ukuran={220} durasi={30} className="top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-80" />
          </Contoh>
        </div>

        <h3 className="mt-14 font-serif text-[22px] text-[var(--ink)]">Skala lengkung</h3>
        <div className="mt-5">
          <TabelToken>
            <Token nama="--r-1" nilai="6px" guna="Sudut kecil pasangan orbit, gambar mini" />
            <Token nama="--r-2" nilai="12px" guna="Ubin logo, kolom isian persegi" />
            <Token nama="--r-3" nilai="22px" guna="Sudut besar kartu" />
            <Token nama="--r-4" nilai="36px" guna="Sudut besar panel & seksi berwarna" />
            <Token nama="--r-pil" nilai="999px" guna="Kapsul & elektron" />
            <Token nama="--lekuk" nilai="54px" guna="Jari-jari ceruk kartu yang bisa diklik" />
            <Token nama="--lekuk-bola" nilai="32px" guna="Bola elektron di ceruk" />
            <Token nama="--busur-dalam" nilai="56–160px" guna="Kedalaman busur hero & footer" />
            <Token nama="--orbit-panel" nilai="36px" guna="Panel, kalender, embed peta & video" />
            <Token nama="--tetes" nilai="50% 50% 50% 14%" guna="Foto orang & avatar" />
          </TabelToken>
        </div>
      </Section>

      {/* ── 5. Komponen ── */}
      <Section title="5. Tombol & kartu" lead="Tombol selalu kapsul dengan elektron berisi panah di ujungnya. Sentuh untuk melihat geraknya.">
        <div className="flex flex-wrap items-center gap-4">
          <ButtonLink href="/brand">Tombol utama</ButtonLink>
          <ButtonLink href="/brand" tone="outline">Tombol garis</ButtonLink>
          <ButtonLink href="/brand" tone="coral">Ajakan koral</ButtonLink>
          <ButtonLink href="https://iysa.or.id" external tone="outline">Tautan keluar</ButtonLink>
          <MoreLink href="/brand">Tautan “lihat semua”</MoreLink>
        </div>
        <div className="tema-navy orbit-panel mt-6 flex flex-wrap items-center gap-4 p-6">
          <ButtonLink href="/brand" tone="putih">Di atas navy</ButtonLink>
          <ButtonLink href="/brand" tone="garis-terang">Garis terang</ButtonLink>
        </div>

        <div className="muncul-anak mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Kartu tautan", "Seluruh kartu bisa diklik: sudutnya berbalik, terangkat 4px, bayangnya menebal."],
            ["Kartu teduh", "Latar cekung tanpa bayang — untuk isi sekunder seperti angka dan tanggal."],
            ["Kartu berisi tombol", "Kartu dengan tombol di dalamnya memakai .kartu-hidup; elektron ikut bergerak saat kartu disentuh."],
          ].map(([j, c], i) => (
            <a key={j} href="#" className={`kartu group flex flex-col gap-3 p-6 ${i === 1 ? "kartu-teduh" : ""}`}>
              <span aria-hidden className="titik-elektron text-[var(--logo-coral)]" />
              <span className="font-serif text-[19px] text-[var(--ink)]">{j}</span>
              <span className="text-[14px] leading-relaxed text-[var(--ink-muted)]">{c}</span>
              <span className="tautan-elektron mt-auto pt-2 text-[13.5px]">Selengkapnya <Elektron /></span>
            </a>
          ))}
        </div>
      </Section>

      {/* ── Bayangan ── */}
      <Section title="Bayangan (elevasi)" lead="Lima tingkat elevasi + satu pendaran merek, didefinisikan untuk tema terang (bernuansa navy) dan gelap (hitam pekat + garis cahaya tipis di tepi atas). Ganti tema untuk membandingkan.">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-7">
          {[["--bayang-1", "Halus"], ["--bayang-2", "Kartu"], ["--bayang-3", "Angkat"], ["--bayang-4", "Mengambang"], ["--bayang-cahaya", "Cahaya"], ["--bayang-dalam", "Dalam"], ["--bayang-panel", "Panel"]].map(([tk, nm]) => (
            <div key={tk} className="flex flex-col items-center gap-3">
              <div className="grid h-24 w-full place-items-center rounded-[var(--r-3)] bg-[var(--bg)] text-[12px] text-[var(--ink-faint)]" style={{ boxShadow: `var(${tk})` }}>{nm}</div>
              <code className="text-[12px] text-[var(--navy)]">{tk}</code>
            </div>
          ))}
        </div>
      </Section>

      {/* ── 6. Gerak ── */}
      <Section sunk title="6. Gerak" lead="Gerak IYSA: benda yang disentuh memantul ramah (pegas); benda yang datang meluncur tenang (lengkung); dekorasi berputar seperti orbit, sangat pelan.">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["Ceruk mekar", "Kartu disentuh → ceruk melebar, bola elektron berputar ke ↗ dan jadi teal, kartu terangkat 4px."],
              ["Lontar elektron", "Tombol disentuh → bola memisah dari kapsul, panahnya melesat keluar lalu masuk lagi (420 ms)."],
              ["Pantul tekan", "Tombol ditekan → mengempis ke 96%, memantul balik (pegas)."],
              ["Lontar orbit", "Kartu masuk layar saat digulir → naik 28px, dari 96% dan miring 1,2° ke posisi (terikat gulir)."],
              ["Riak elektron", "Titik status “pendaftaran dibuka” memancarkan riak. Satu-satunya gerak abadi selain dekorasi."],
              ["Orbit hias", "Cincin berputar 80–120 detik per putaran. Cukup pelan untuk tidak dilihat sebagai gerak."],
            ] as const
          ).map(([j, c]) => (
            <div key={j} className="kartu flex flex-col gap-2 p-6">
              <p className="font-serif text-[18px] text-[var(--ink)]">{j}</p>
              <p className="text-[14px] leading-relaxed text-[var(--ink-muted)]">{c}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-14 font-serif text-[22px] text-[var(--ink)]">Token gerak</h3>
        <div className="mt-5">
          <TabelToken>
            <Token nama="--lengkung" nilai="cubic-bezier(.22,1,.36,1)" guna="Gerak tenang: masuk, pudar, foto hero" />
            <Token nama="--pegas" nilai="cubic-bezier(.34,1.56,.64,1)" guna="Benda yang disentuh: tombol, angkat kartu, elektron" />
            <Token nama="--pegas-lembut" nilai="cubic-bezier(.3,1.3,.55,1)" guna="Morf sudut orbit & tetes" />
            <Token nama="--gerak-cepat" nilai="150ms" guna="Warna saat hover" />
            <Token nama="--gerak-sedang" nilai="300ms" guna="Angkat, bayang, pantul" />
            <Token nama="--gerak-elektron" nilai="420ms" guna="Lontar panah elektron" />
            <Token nama="--gerak-naik" nilai="500ms" guna="Elemen masuk (rise)" />
            <Token nama="--gerak-morf" nilai="520ms" guna="Ceruk melebar, tetes berpindah sudut" />
          </TabelToken>
        </div>

        <div className="kartu kartu-teduh mt-8 p-6">
          <p className="font-serif text-[18px] text-[var(--ink)]">Tiga aturan yang tidak boleh dilanggar</p>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-[14.5px] leading-relaxed text-[var(--ink-muted)]">
            <li>Animasi masuk <b>tidak pernah</b> menyentuh opacity. Kalau animasinya macet, isi tetap tampil — pernah terjadi halaman kosong di produksi.</li>
            <li>“Kurangi gerak” di perangkat pengunjung dihormati: dekorasi berhenti, sudut tidak berpindah, kartu tidak terangkat.</li>
            <li>Koral satu per layar; orbit hias selalu samar dan tidak pernah di belakang teks penting.</li>
          </ol>
        </div>
      </Section>
    </>
  );
}
