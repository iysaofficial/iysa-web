"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { TombolSamping } from "./penggeser-mendatar";

/**
 * Etalase edisi beranda (2026-12-01), dua ragam:
 *
 *  - `latar` (Pendaftaran terbuka): seluruh seksi berlatar banner edisi yang
 *    sedang aktif — JERNIH di kiri (tempat akronim & info), makin BURAM ke
 *    kanan tempat kartu-kartu digeser. Berganti dengan bukaan lingkaran.
 *  - `geser` (Akan datang): hanya jalur kartu mendatar.
 *
 * Keduanya: tombol ‹ › (desktop), sapuan jari (ponsel, native scroll-snap),
 * dan tepi kanan jalur memudar halus — kartu tidak tampak "terpotong".
 */
export type PratinjauEdisi = {
  akronim: string;
  tahun: string;
  nama: string;
  gambar: string | null;
  logo: string | null;
  keterangan: string | null;
};

type Label = { geser: string; sebelum: string; sesudah: string };

function useJalur(n: number) {
  const jalur = useRef<HTMLUListElement>(null);
  const [aktif, setAktif] = useState(0);
  const [tepi, setTepi] = useState({ awal: true, akhir: n <= 1 });

  useEffect(() => {
    const el = jalur.current;
    if (!el) return;
    const cekTepi = () =>
      setTepi({ awal: el.scrollLeft < 8, akhir: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    cekTepi();
    el.addEventListener("scroll", cekTepi, { passive: true });
    window.addEventListener("resize", cekTepi);
    return () => {
      el.removeEventListener("scroll", cekTepi);
      window.removeEventListener("resize", cekTepi);
    };
  }, []);

  const geser = useCallback((arah: 1 | -1) => {
    const el = jalur.current;
    if (!el) return;
    const lebar = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? el.clientWidth * 0.8;
    el.scrollBy({ left: arah * (lebar + 20), behavior: "smooth" });
  }, []);

  /** Pilih kartu ke-i (klik / tombol ‹ ›) dan gulirkan ke tampilan. */
  const pilih = useCallback((i: number) => {
    const el = jalur.current;
    const j = Math.min(n - 1, Math.max(0, i));
    setAktif(j);
    const kartu = el?.children[j] as HTMLElement | undefined;
    if (el && kartu) {
      const kiri = kartu.offsetLeft - el.offsetLeft;
      if (kiri < el.scrollLeft || kiri + kartu.offsetWidth > el.scrollLeft + el.clientWidth) {
        el.scrollTo({ left: kiri, behavior: "smooth" });
      }
    }
  }, [n]);

  return { jalur, aktif, setAktif, tepi, geser, pilih };
}

function Jalur({ kartu, jalur, aktif, setAktif, sorot, diAkhir, atribut }: { kartu: ReactNode[]; jalur: React.RefObject<HTMLUListElement | null>; aktif: number; setAktif: (i: number) => void; sorot?: boolean; diAkhir: boolean; atribut?: Record<string, string>[] }) {
  return (
    <ul ref={jalur} data-akhir={diAkhir ? "1" : undefined} className="jalur-geser tanpa-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain scroll-smooth py-3">
      {kartu.map((k, i) => (
        <li
          key={i}
          {...(atribut?.[i] ?? {})}
          onClickCapture={(e) => {
            /* Klik pertama pada kartu yang belum aktif hanya MEMILIHNYA
               (latar berganti); klik berikutnya baru membuka tautannya.
               Tombol "Daftar sekarang" tetap langsung jalan. */
            if (!sorot || i === aktif) return;
            if ((e.target as HTMLElement).closest(".tombol")) return;
            e.preventDefault();
            e.stopPropagation();
            setAktif(i);
          }}
          className={`etalase-kartu flex w-[82%] shrink-0 snap-start sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] ${sorot && i === aktif ? "is-aktif" : ""}`}
        >
          {k}
        </li>
      ))}
      {/* Ruang napas di ujung supaya kartu terakhir bisa sampai ke kiri. */}
      <li aria-hidden className="w-px shrink-0" />
    </ul>
  );
}

function LapisLatar({ p, masuk }: { p: PratinjauEdisi; masuk?: boolean }) {
  return (
    <div aria-hidden className={`absolute inset-0 -z-20 ${masuk ? "etalase-pudar" : ""}`}>
      {p.gambar ? (
        /* Gambar hanya 3/4 kiri, memudar bersih ke kanan (2026-12-02). */
        <div className="etalase-gambar-kiri absolute inset-y-0 left-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.gambar} alt="" className="absolute inset-0 h-full w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.gambar} alt="" className="etalase-buram absolute inset-0 h-full w-full object-cover" />
          {/* Penggelap ikut memudar bersama gambar, jadi sisi kanan = warna tema. */}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,32,60,0.5)_0%,rgba(9,32,60,0.28)_30%,rgba(9,32,60,0.38)_60%,rgba(9,32,60,0.5)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[rgba(9,32,60,0.8)] to-transparent" />
        </div>
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_20%_30%,#1f5fae,#0b2948)]" />
      )}
    </div>
  );
}

export function EtalaseEdisi({
  pratinjau,
  children,
  label,
  ragam = "latar",
  judul,
  aksi,
  atributKartu,
}: {
  /** Atribut standar daftar data per kartu (PenyaringDaftar), disebar ke <li>. */
  atributKartu?: Record<string, string>[];
  pratinjau: PratinjauEdisi[];
  children: ReactNode;
  label: Label;
  ragam?: "latar" | "geser";
  judul?: ReactNode;
  aksi?: ReactNode;
}) {
  const kartu = Children.toArray(children);
  const { jalur, aktif, setAktif, tepi, geser, pilih } = useJalur(kartu.length);
  /* Putar otomatis (tiap 6 dtk, berulang) selama belum ada yang diklik.
     Jeda saat kursor/fokus di seksi; berhenti permanen setelah klik/tombol;
     tidak jalan bila pengguna memilih "kurangi gerak". */
  const [manual, setManual] = useState(false);
  const [jeda, setJeda] = useState(false);
  useEffect(() => {
    if (ragam !== "latar" || manual || jeda || pratinjau.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => pilih((aktif + 1) % pratinjau.length), 6000);
    return () => window.clearInterval(id);
  }, [ragam, manual, jeda, aktif, pratinjau.length, pilih]);

  /* Latar sebelumnya tetap dirender di bawah supaya pergantian jadi fade. */
  const [lalu, setLalu] = useState<number | null>(null);
  const [kini, setKini] = useState(aktif);
  if (kini !== aktif) {
    setLalu(kini);
    setKini(aktif);
  }

  if (ragam === "geser") {
    return (
      <div>
        <div className="mb-2 flex flex-wrap items-end justify-between gap-4">
          {judul}
          {aksi}
        </div>
        <div className="relative">
          <Jalur kartu={kartu} jalur={jalur} aktif={aktif} setAktif={setAktif} diAkhir={tepi.akhir} atribut={atributKartu} />
          <TombolSamping awal={tepi.awal} akhir={tepi.akhir} onSebelum={() => geser(-1)} onSesudah={() => geser(1)} label={label} />
        </div>
      </div>
    );
  }

  const p = pratinjau[aktif] ?? pratinjau[0];
  if (!p) return null;
  return (
    <div
      className="etalase-latar relative isolate bg-[var(--bg)] flex min-h-[100svh] items-center overflow-hidden text-white"
      onPointerEnter={() => setJeda(true)}
      onPointerLeave={() => setJeda(false)}
      onFocusCapture={() => setJeda(true)}
      onBlurCapture={() => setJeda(false)}
      onClickCapture={() => setManual(true)}
    >
      {/* Latar: gambar jernih + salinan buram yang menebal ke kanan.
          Lapisan lama tetap di bawah, lapisan baru memudar masuk di atasnya. */}
      {lalu !== null && pratinjau[lalu] && <LapisLatar p={pratinjau[lalu]} />}
      <LapisLatar key={aktif} p={p} masuk />

      <div className="shell relative grid w-full gap-6 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] lg:gap-8">
        {/* Kiri: info edisi aktif di atas bagian latar yang jernih. */}
        <div className="flex flex-col justify-between gap-6">
          <div>{judul}</div>
          <div key={`t-${aktif}`} className="etalase-teks">
            {p.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.logo} alt="" className="mb-4 h-12 w-auto max-w-[140px] rounded-[var(--r-2)] bg-white p-1.5 object-contain shadow-[var(--bayang-2)]" />
            )}
            <p className="font-serif text-[clamp(2.5rem,1.8rem+2.5vw,3.75rem)] leading-none font-bold tracking-[-0.02em] [text-shadow:0_2px_18px_rgb(0_0_0/0.45)]">{p.akronim}</p>
            <p className="tnum mt-1 text-[14px] font-bold text-[#7fe3d6]">{p.tahun}</p>
            <p className="mt-2 line-clamp-2 text-[14px] leading-snug text-white/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)]">{p.nama}</p>
            {p.keterangan && <p className="mt-1 text-[12.5px] text-white/75">{p.keterangan}</p>}
            <div className="mt-4 flex items-center gap-3">
              <span className="tnum text-[12px] font-bold">{String(aktif + 1).padStart(2, "0")}<span className="opacity-60"> / {String(pratinjau.length).padStart(2, "0")}</span></span>
              <div className="flex flex-1 gap-1" aria-hidden>
                {pratinjau.map((_, i) => (
                  <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i === aktif ? "bg-[#7fe3d6]" : i < aktif ? "bg-white/60" : "bg-white/25"}`} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Kanan: jalur kartu, tepi kanan memudar. */}
        <div className="min-w-0">
          <div className="relative">
            <Jalur kartu={kartu} jalur={jalur} aktif={aktif} setAktif={setAktif} sorot diAkhir={tepi.akhir} atribut={atributKartu} />
            <TombolSamping
              awal={aktif === 0}
              akhir={aktif === pratinjau.length - 1}
              onSebelum={() => pilih(aktif - 1)}
              onSesudah={() => pilih(aktif + 1)}
              label={label}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
