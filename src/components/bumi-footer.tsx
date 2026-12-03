"use client";

import { createElement, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { IKON_LUCIDE, type ElemenIkon, type NamaIkon } from "@/content/ikon-lucide";
import { DASBOR, bukaMasuk, namaDepan, useSesi } from "@/lib/sesi";

/**
 * Bumi di dasar kaki halaman (2026-12-01, dirombak 2026-12-02).
 *
 * Saat pengunjung tiba di ujung halaman, cakrawala bumi muncul pelan (fade +
 * naik) menggantikan isi footer; tepi footer menyusut mengikuti lengkung bola.
 * Yang terlihat hanya tudung atas bola (± ¼). Tema terang: bumi siang; tema
 * gelap: sisi malam dengan cahaya kota.
 *
 * ── Dua lapisan, satu yang hidup ────────────────────────────────────────
 *
 * Footer punya dua lapisan: isi biasa (`.isi-footer`, dirender server) dan
 * lapisan bumi ini. Hanya SATU yang boleh hidup: yang tidak aktif diberi
 * `inert` (tak bisa diklik/difokus, hilang dari pembaca layar), dan sesudah
 * pudarnya selesai juga `visibility: hidden` (lihat gaya-footer.css).
 *
 * Dulu (sampai 2 Des) ada aturan `footer[data-bumi]:focus-within` yang
 * memunculkan isi footer kembali saat apa pun di footer difokus. Mengeklik
 * kapsul memfokusnya → isi footer muncul DI ATAS bumi, setengah transparan,
 * dan klik berikutnya jatuh ke lapisan yang salah — itulah tangkapan layar
 * "dua footer bertumpuk". Aturan itu dihapus; papan ketik kini menjelajah
 * kapsul & kartu bumi secara langsung.
 *
 * Klik "tidak terjadi apa-apa" punya sebab kedua: `<ul>` cincin kedua
 * (`inset: 0`) menutupi seluruh kapsul cincin pertama. `<ul>` kini
 * `pointer-events: none`; hanya kapsul & kartu yang menerima klik.
 *
 * ── Klik vs seret ───────────────────────────────────────────────────────
 *
 * Seretan baru dimulai setelah penunjuk bergeser ≥ AMBANG px; baru saat itu
 * penunjuk ditangkap (pointer capture). Tekan-lepas tanpa bergeser = klik
 * biasa ke `<Link>`. Kalau seretan dimulai di atas kapsul, klik penutupnya
 * ditelan supaya tidak ikut berpindah halaman.
 *
 * ── Cincin elastis ──────────────────────────────────────────────────────
 *
 * Bumi berputar bebas & meluncur (inersia). Cincin menu hanya ikut sedikit
 * (karet: makin jauh diseret makin berat, paling ±70 px), dan begitu dilepas
 * kembali ke busurnya dengan pegas yang membawa kecepatan lepasnya. Gerak
 * dikurangi → cincin diam di tempatnya.
 *
 * Aset: tekstur planet contoh three.js (berbasis citra NASA Blue/Black
 * Marble, domain publik) di /media/bumi. three & tekstur dimuat hanya saat
 * bumi pertama kali tampil; digambar 30 fps (60 saat diseret), DPR ≤ 1,5.
 */
export type TautanCincin = { label: string; path: string; ikon?: NamaIkon };
export type DokFooter = {
  tagline: string;
  namaLengkap: string;
  surel: string;
  wa: { nomor: string; tampil: string };
  peta: string;
  alamat: string;
  kota: string;
  sosial: { label: string; url: string; handle: string }[];
  hakCipta: string;
  dibangun: string;
  label: {
    surel: string;
    wa: string;
    lokasi: string;
    langganan: string;
    keAtas: string;
    masuk: string;
    dashboard: string;
    menu: string;
    ikuti: string;
    kontak: string;
  };
};

/** Geometri bola (px) untuk footer selebar `w` dan setinggi `h` — dipakai
 *  kanvas bumi DAN lengkung tepi footer supaya keduanya selalu sama. */
export const R_BUMI = 8.4;
export function geometriBumi(w: number, h: number) {
  const lebar = w < 640 ? 7 : 10;
  const pxPerSatuan = w / lebar;
  const puncakPx = Math.min(h * 0.58, w < 640 ? 300 : 330);
  const rPx = R_BUMI * pxPerSatuan;
  return { lebar, pxPerSatuan, puncakPx, rPx, cy: puncakPx + rPx };
}

/** Lama transisi tampil/hilang bumi (ms) — samakan dengan gaya-footer.css. */
const DURASI = 1500;
/** Geser minimum (px) sebelum tekan-tahan dianggap seretan, bukan klik. */
const AMBANG = 6;
/** Batas karet cincin (px). */
const KARET = 70;
/** Jarak kartu dari puncak bola (px) — samakan dengan `.dok-bumi` di CSS. */
const JARAK_KARTU = 40;

/** Karet ala iOS: makin jauh, makin berat; tak pernah melewati ±KARET. */
const karet = (x: number) => Math.sign(x) * KARET * (1 - 1 / ((Math.abs(x) * 0.55) / KARET + 1));
const turunanKaret = (x: number) => 0.55 / Math.pow((Math.abs(x) * 0.55) / KARET + 1, 2);

/* Ikon merek & aksi yang tidak ada di set Lucide halaman (gaya garis Lucide). */
const IKON_LOKAL: Record<string, ElemenIkon[]> = {
  Instagram: [["rect", { x: "2", y: "2", width: "20", height: "20", rx: "5" }], ["circle", { cx: "12", cy: "12", r: "4" }], ["path", { d: "M17.5 6.5h.01" }]],
  YouTube: [["path", { d: "M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" }], ["path", { d: "m10 15 5-3-5-3z" }]],
  TikTok: [["path", { d: "M9 12a4 4 0 1 0 4 4V3c.6 2.9 2.6 4.9 5.5 5.2" }]],
  Facebook: [["path", { d: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" }]],
  LinkedIn: [["path", { d: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" }], ["rect", { x: "2", y: "9", width: "4", height: "12" }], ["circle", { cx: "4", cy: "4", r: "2" }]],
  wa: [["path", { d: "M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" }], ["path", { d: "M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" }]],
  atas: [["path", { d: "m5 12 7-7 7 7" }], ["path", { d: "M12 19V5" }]],
  akun: [["circle", { cx: "12", cy: "8", r: "4" }], ["path", { d: "M5 21a7 7 0 0 1 14 0" }]],
  kisi: [["rect", { x: "3", y: "3", width: "7", height: "7", rx: "1.5" }], ["rect", { x: "14", y: "3", width: "7", height: "7", rx: "1.5" }], ["rect", { x: "3", y: "14", width: "7", height: "7", rx: "1.5" }], ["rect", { x: "14", y: "14", width: "7", height: "7", rx: "1.5" }]],
  kirim: [["path", { d: "M22 2 11 13" }], ["path", { d: "M22 2 15 22l-4-9-9-4z" }]],
};

function Svg({ data, className = "h-4 w-4" }: { data?: ElemenIkon[]; className?: string }) {
  if (!data) return null;
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {data.map(([tag, attr], j) => createElement(tag, { key: j, ...attr }))}
    </svg>
  );
}

type Cincin = { utama: TautanCincin[]; sekunder: TautanCincin[] };

export function BumiFooter({ cincin, dok }: { cincin: Cincin; dok: DokFooter }) {
  const lapisMenu = useRef<HTMLDivElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const kartu = useRef<HTMLDivElement>(null);
  const [bumi, setBumi] = useState(false);
  /** Diisi efek bumi: periksa ulang ujung halaman / setel ulang seretan. */
  const cekRef = useRef<() => void>(() => {});
  const setelUlangRef = useRef<() => void>(() => {});
  const pathname = usePathname();
  /* Pindah halaman → kembali ke footer biasa (disetel saat render, bukan di
     efek, supaya tidak ada satu bingkai pun dengan mode lama). */
  const [jalurLalu, setJalurLalu] = useState(pathname);
  if (jalurLalu !== pathname) {
    setJalurLalu(pathname);
    setBumi(false);
  }

  /* Satu sumber keadaan: `bumi` → atribut footer + `inert` di lapisan isi.
     Lapisan bumi sendiri diberi `inert` lewat JSX di bawah. */
  useEffect(() => {
    const footer = wadah.current?.closest("footer");
    if (!footer) return;
    footer.toggleAttribute("data-bumi", bumi);
    const isi = footer.querySelector<HTMLElement>(".isi-footer");
    if (isi) isi.inert = bumi;
  }, [bumi]);

  /* Pindah halaman: seretan & pegas dibatalkan, lalu cek lagi apakah
     halaman baru sudah mentok (halaman pendek). */
  useEffect(() => {
    setelUlangRef.current();
    let r1 = 0;
    let r2 = 0;
    r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => cekRef.current())));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [pathname]);

  /* Lengkung tepi atas footer SELALU lingkaran sepusat bola (puncaknya di
     tepi atas footer) — sama sebelum maupun sesudah bumi tampil. */
  useEffect(() => {
    const footer = wadah.current?.closest("footer");
    if (!footer) return;
    /* Lurus selama footer mendekat, lalu melengkung mengikuti gulir sampai
       sama dengan lengkung bola saat footer utuh di layar. */
    let cy = 1;
    let raf = 0;
    let rLalu = "";
    const bentukLengkung = () => {
      raf = 0;
      const r = footer.getBoundingClientRect();
      /* Kaki halaman masih jauh di bawah: lengkungnya datar, tidak ada yang
         perlu ditulis (2026-12-02 — dulu ditulis tiap kejadian gulir di semua
         halaman, memicu hitung ulang gaya + masker footer setiap bingkai). */
      if (r.top > window.innerHeight * 1.5 && rLalu) return;
      const masuk = Math.min(r.height, window.innerHeight);
      const p = Math.max(0, Math.min(1, (window.innerHeight - r.top - masuk * 0.35) / (masuk * 0.65)));
      const e = p * p * (3 - 2 * p);
      const jari = cy / Math.max(e, 0.015);
      /* Lengkung = MASKER radial sepusat (gaya-footer.css), bukan clip-path:
         tepinya bisa beralih halus dari garis tajam (mode biasa) ke memudar
         (mode bumi) lewat --lengkung-pudar yang dianimasikan. */
      const nilai = `${jari.toFixed(1)}px`;
      if (nilai !== rLalu) {
        footer.style.setProperty("--lengkung-r", nilai);
        rLalu = nilai;
      }
    };
    const minta = () => {
      if (!raf) raf = requestAnimationFrame(bentukLengkung);
    };
    const terapkan = () => {
      const w = footer.clientWidth;
      /* Footer cukup tinggi untuk kartu bumi: puncak + jarak + tinggi kartu
         + napas. Diset di KEDUA mode supaya tinggi halaman tidak berubah saat
         berganti (perubahan tinggi di ujung halaman = keluar dari mode bumi). */
      const tKartu = kartu.current?.offsetHeight ?? 0;
      const perlu = Math.ceil((w < 640 ? 300 : 330) + JARAK_KARTU + tKartu + (w < 640 ? 28 : 36));
      footer.style.minHeight = tKartu ? `${perlu}px` : "";
      footer.style.setProperty("--tinggi-kartu-bumi", `${perlu}px`);
      cy = geometriBumi(w, footer.clientHeight).cy;
      /* Isi footer harus mulai di bawah lengkung akhir: hitung seberapa jauh
         lengkung turun di tepi kolom konten (lebar shell 1100px), plus napas. */
      const setengah = Math.min(w / 2, 550) - 8;
      const turunTepi = cy - Math.sqrt(Math.max(0, cy * cy - setengah * setengah));
      footer.style.setProperty("--pt-footer", `${Math.round(turunTepi + (w < 640 ? 44 : 64))}px`);
      bentukLengkung();
    };
    terapkan();
    const ro = new ResizeObserver(terapkan);
    ro.observe(footer);
    if (kartu.current) ro.observe(kartu.current);
    window.addEventListener("scroll", minta, { passive: true });
    window.addEventListener("resize", minta);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", minta);
      window.removeEventListener("resize", minta);
      footer.style.clipPath = "";
      footer.style.minHeight = "";
    };
  }, []);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const footer = el.closest("footer");
    let bersihkan: (() => void) | null = null;
    let batal = false;
    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ── Keadaan seret (tidak bergantung pada three) ─────────────────── */
    let tekan: { x0: number; y0: number; x: number; y: number; id: number; aktif: boolean } | null = null;
    let putarSeret = 0;
    let laju = 0;
    let miringSeret = 0;
    /** Geser kumulatif seretan ini (px) → simpangan karet cincin. */
    let geserTotal = 0;
    /** Simpangan cincin (px) & kecepatannya (px/dtk) setelah dilepas. */
    let simpang = 0;
    let kecSimpang = 0;
    let pegasJalan = false;
    /** Sampel gerak terakhir untuk kecepatan lepas. */
    let sampel: { t: number; x: number }[] = [];
    let telanKlikSampai = 0;

    const akhiriSeret = () => {
      tekan = null;
      delete el.dataset.seret;
    };
    setelUlangRef.current = () => {
      akhiriSeret();
      laju = 0;
      miringSeret = 0;
      geserTotal = 0;
      simpang = 0;
      kecSimpang = 0;
      pegasJalan = false;
    };

    const turunTekan = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (!footer?.hasAttribute("data-bumi")) return;
      /* Kartu, isian, & baris kapsul ponsel tidak memulai seretan. */
      if ((e.target as HTMLElement).closest("[data-tanpa-seret], input, textarea, select, button")) return;
      tekan = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, id: e.pointerId, aktif: false };
    };
    const gerakTekan = (e: PointerEvent) => {
      if (!tekan || e.pointerId !== tekan.id) return;
      if (!tekan.aktif) {
        if (Math.hypot(e.clientX - tekan.x0, e.clientY - tekan.y0) < AMBANG) return;
        /* Ambang terlewati: ini seretan. Baru sekarang penunjuk ditangkap. */
        tekan.aktif = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* penunjuk sudah lepas */
        }
        el.dataset.seret = "1";
        laju = 0;
        pegasJalan = false;
        /* Tangkap cincin yang sedang memegas: lanjutkan dari posisinya. */
        geserTotal = simpang === 0 ? 0 : simpangKeGeser(simpang);
        sampel = [];
      }
      const dx = e.clientX - tekan.x;
      const dy = e.clientY - tekan.y;
      tekan.x = e.clientX;
      tekan.y = e.clientY;
      laju = dx * 0.006;
      putarSeret += laju;
      miringSeret = Math.max(-0.3, Math.min(0.3, miringSeret + dy * 0.003));
      if (!diam) {
        geserTotal += dx;
        simpang = karet(geserTotal);
      }
      const t = performance.now();
      sampel.push({ t, x: geserTotal });
      while (sampel.length > 2 && t - sampel[0].t > 100) sampel.shift();
    };
    const lepasTekan = (e: PointerEvent) => {
      if (!tekan || e.pointerId !== tekan.id) return;
      const aktif = tekan.aktif;
      akhiriSeret();
      if (!aktif) return;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      /* Seretan yang berakhir di atas kapsul tidak boleh jadi klik. */
      if (e.type === "pointerup") telanKlikSampai = performance.now() + 400;
      if (diam) {
        laju = 0;
        simpang = 0;
        return;
      }
      /* Lepas: pegas membawa kecepatan simpangan saat dilepas. */
      const a = sampel[0];
      const b = sampel[sampel.length - 1];
      const vGeser = a && b && b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0;
      kecSimpang = vGeser * turunanKaret(geserTotal);
      geserTotal = 0;
      pegasJalan = true;
    };
    /** Kebalikan `karet` — untuk menangkap cincin di tengah pegas. */
    const simpangKeGeser = (s: number) => {
      const r = Math.min(0.98, Math.abs(s) / KARET);
      return (Math.sign(s) * (1 / (1 - r) - 1) * KARET) / 0.55;
    };
    const telanKlik = (e: MouseEvent) => {
      if (performance.now() < telanKlikSampai) {
        telanKlikSampai = 0;
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const cegahSeretBawaan = (e: DragEvent) => e.preventDefault();
    el.addEventListener("pointerdown", turunTekan);
    el.addEventListener("pointermove", gerakTekan);
    el.addEventListener("pointerup", lepasTekan);
    el.addEventListener("pointercancel", lepasTekan);
    el.addEventListener("click", telanKlik, true);
    el.addEventListener("dragstart", cegahSeretBawaan);

    /* ── Tata letak cincin ───────────────────────────────────────────── */
    const lapis = lapisMenu.current;
    const ukuran = new Map<HTMLElement, { w: number; h: number }>();
    let versiUkuran = 0;
    const roKapsul = new ResizeObserver((entri) => {
      for (const en of entri) {
        const t = en.target as HTMLElement;
        ukuran.set(t, { w: t.offsetWidth, h: t.offsetHeight });
      }
      versiUkuran++;
    });
    lapis?.querySelectorAll<HTMLElement>(".cincin-kapsul").forEach((li) => roKapsul.observe(li));
    let kunciLalu = "";

    /** Letakkan kapsul di busurnya. Dipanggil tiap bingkai; hanya menulis
     *  DOM bila sesuatu berubah. */
    const tataCincin = (lebarPx: number, puncakPx: number, rPx: number, simpangPx: number) => {
      if (!lapis) return;
      const kunci = `${lebarPx}|${puncakPx.toFixed(1)}|${simpangPx.toFixed(2)}|${versiUkuran}`;
      if (kunci === kunciLalu) return;
      kunciLalu = kunci;
      lapis.style.setProperty("--puncak", `${puncakPx.toFixed(1)}px`);
      const cx = lebarPx / 2;
      const cyM = puncakPx + rPx;
      let muatSemua = lebarPx >= 640;
      lapis.querySelectorAll<HTMLElement>("[data-cincin]").forEach((ul) => {
        const k = Number(ul.dataset.cincin);
        const rr = rPx + (lebarPx < 900 ? 132 : 150) - k * 60;
        const anak = Array.from(ul.children) as HTMLElement[];
        const lebar = anak.map((a) => (ukuran.get(a)?.w ?? a.offsetWidth) + 12);
        const total = lebar.reduce((x, y) => x + y, 0);
        /* Cincin atas ikut penuh, cincin bawah lebih sedikit (paralaks). */
        const geserSudut = (simpangPx * (k ? 0.6 : 1)) / rr;
        let sudut = -total / 2 / rr;
        anak.forEach((a, i) => {
          const tengah = sudut + lebar[i] / 2 / rr;
          sudut += lebar[i] / rr;
          const tampil = (sdt: number) => {
            const x = cx + Math.sin(sdt) * rr;
            const y = cyM - Math.cos(sdt) * rr;
            return Math.abs(x - cx) < lebarPx / 2 - lebar[i] / 2 - 12 && y > 24 && Math.abs(sdt) < 1.2;
          };
          /* Muat-tidaknya dinilai di posisi diam; saat diseret, kapsul tepi
             boleh sesaat tersembunyi. */
          if (!tampil(tengah)) muatSemua = false;
          const s = tengah + geserSudut;
          const x = cx + Math.sin(s) * rr;
          const y = cyM - Math.cos(s) * rr;
          const ok = tampil(s);
          const u = ukuran.get(a) ?? { w: a.offsetWidth, h: a.offsetHeight };
          a.style.transform = `translate(${(x - u.w / 2).toFixed(1)}px, ${(y - u.h / 2).toFixed(1)}px) rotate(${s.toFixed(4)}rad)`;
          a.toggleAttribute("data-luar", !ok);
        });
      });
      /* Ada kapsul yang tak muat di busur → tampilkan baris kapsul biasa. */
      lapis.toggleAttribute("data-ringkas", !muatSemua);
    };

    /* ── Geometri & putaran bersama (cincin TIDAK menunggu three) ─────
       Dulu cincin diletakkan dari dalam loop three: selama three belum
       termuat (jaringan lambat) atau WebGL gagal, semua kapsul menumpuk di
       pojok kiri atas dan tak bisa diklik. Kini loop ini berdiri sendiri;
       three hanya menumpang menggambar bola bila tersedia. */
    let geo = geometriBumi(el.clientWidth || 1, el.clientHeight || 1);
    let lebarPx = el.clientWidth || 1;
    const roWadah = new ResizeObserver(() => {
      lebarPx = el.clientWidth || 1;
      geo = geometriBumi(lebarPx, el.clientHeight || 1);
      kunciLalu = "";
      atur3d?.();
    });
    roWadah.observe(el);

    /* Masuk: setiap kali footer berganti jadi bumi, bumi naik dari bawah
       dan berputar cepat lalu melambat (easeOutCubic, 1,5 dtk). */
    let mulaiMasuk = -1;
    let hanyut = 0;
    let bentuk = 0;
    let waktuLalu = performance.now();
    const moMasuk = new MutationObserver(() => {
      if (footer?.hasAttribute("data-bumi")) {
        mulaiMasuk = performance.now();
        hanyut = 0;
      }
    });
    if (footer) moMasuk.observe(footer, { attributes: true, attributeFilter: ["data-bumi"] });

    /** Diisi saat three siap: gambar bola untuk bingkai ini. */
    let gambar3d: ((t: number, naik: number) => void) | null = null;
    let atur3d: (() => void) | null = null;
    let raf = 0;
    let terlihat = true;
    const ioTerlihat = new IntersectionObserver(([e]) => (terlihat = e.isIntersecting));
    ioTerlihat.observe(el);
    const t0 = performance.now();

    /* Hemat (2026-12-02): bola cukup 30 fps saat hanyut pelan; 60 fps hanya
       selama diseret, berinersia, atau animasi masuk. */
    let gambarLalu = 0;
    const bingkai = () => {
      raf = requestAnimationFrame(bingkai);
      const sekarang = performance.now();
      const dt = Math.min(0.05, (sekarang - waktuLalu) / 1000);
      waktuLalu = sekarang;
      /* Kemajuan tampil bumi (0..1). */
      const target = footer?.hasAttribute("data-bumi") ? 1 : 0;
      bentuk = diam ? target : Math.max(0, Math.min(1, bentuk + Math.sign(target - bentuk) * ((dt * 1000) / DURASI)));
      if (!terlihat || bentuk < 0.002) return;
      let naik = 1;
      if (mulaiMasuk >= 0 && !diam) {
        const p = Math.min(1, (sekarang - mulaiMasuk) / DURASI);
        naik = 1 - Math.pow(1 - p, 3);
      }
      /* Bumi: inersia sesudah dilepas (tidak saat gerak dikurangi). */
      if (!tekan?.aktif) {
        if (diam) laju = 0;
        putarSeret += laju;
        laju *= 0.95;
        miringSeret *= diam ? 0 : 0.92;
      }
      if (!diam && naik >= 1) hanyut += 0.0012;
      /* Cincin: pegas teredam kembali ke busur (k=260, ζ≈0,62). */
      if (pegasJalan) {
        const k = 260;
        const c = 2 * Math.sqrt(k) * 0.62;
        const langkah = 4;
        for (let i = 0; i < langkah; i++) {
          const h = dt / langkah;
          kecSimpang += (-k * simpang - c * kecSimpang) * h;
          simpang += kecSimpang * h;
        }
        if (Math.abs(simpang) < 0.05 && Math.abs(kecSimpang) < 0.5) {
          simpang = 0;
          kecSimpang = 0;
          pegasJalan = false;
        }
      }
      const turunPx = (1 - naik) * R_BUMI * 0.45 * geo.pxPerSatuan;
      tataCincin(lebarPx, geo.puncakPx + turunPx, geo.rPx, simpang);
      const sibuk = tekan?.aktif || Math.abs(laju) > 0.0005 || naik < 1 || pegasJalan;
      if (!sibuk && sekarang - gambarLalu < 32) return;
      gambarLalu = sekarang;
      gambar3d?.((sekarang - t0) / 1000, naik);
    };

    /* Bola dunia (three). Gagal muat / tanpa WebGL → menu & kartu tetap
       jalan di atas langit navy. */
    const mulai3d = async () => {
      const THREE = await import("three");
      if (batal) return;
      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: window.devicePixelRatio < 1.5, alpha: true, powerPreference: "low-power" });
      } catch {
        return;
      }
      /* 1,5× cukup tajam untuk tudung bola; 2× = 78% piksel lebih banyak. */
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      el.prepend(renderer.domElement);

      const scene = new THREE.Scene();
      const kamera = new THREE.OrthographicCamera(-5, 5, 1, -1, 0.1, 100);
      kamera.position.set(0, 0, 30);

      const muat = new THREE.TextureLoader();
      const tex = (u: string) => {
        const t = muat.load(u);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };
      /* WebP ringan; layar kecil/hemat data pakai 1024 px. Tekstur malam
         hanya diunduh saat tema gelap. Awan = peta alfa skala abu-abu. */
      const kecil = window.innerWidth < 900 || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
      const res = kecil ? 1024 : 2048;
      const siang = tex(`/media/bumi/siang-${res}.webp`);
      let malamTex: import("three").Texture | null = null;
      const malam = () => (malamTex ??= tex(`/media/bumi/malam-${res}.webp`));
      const awanTex = muat.load("/media/bumi/awan-1024.webp");
      const normal = muat.load("/media/bumi/normal-1024.webp");

      const R = R_BUMI;
      /* Bujur awal: Indonesia (~118°BT) menghadap kamera. */
      const AWAL = -3.63;
      const grup = new THREE.Group();
      /* Dimiringkan supaya khatulistiwa (dan Indonesia) yang menghadap ke
         atas-depan, bukan kutub utara. */
      grup.rotation.x = -1.0;
      grup.rotation.z = -0.08;
      scene.add(grup);

      const bahan = new THREE.MeshPhongMaterial({ map: siang, normalMap: normal, shininess: 18 });
      const bola = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 72), bahan);
      bola.rotation.y = AWAL;
      grup.add(bola);

      const bahanAwan = new THREE.MeshLambertMaterial({ color: 0xffffff, alphaMap: awanTex, transparent: true, opacity: 0.55, depthWrite: false });
      const awan = new THREE.Mesh(new THREE.SphereGeometry(R * 1.008, 56, 56), bahanAwan);
      awan.rotation.y = AWAL;
      grup.add(awan);

      // Atmosfer: cangkang fresnel sisi belakang, pendar biru-tosca.
      const bahanAtmosfer = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: { warna: { value: new THREE.Color("#4fd1ff") } },
        vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "uniform vec3 warna; varying vec3 vN; void main(){ float i = pow(0.68 - dot(vN, vec3(0.0,0.0,1.0)), 4.0); gl_FragColor = vec4(warna, 1.0) * i * 0.75; }",
      });
      const atmosfer = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 48, 48), bahanAtmosfer);
      scene.add(atmosfer);

      /* Bintang berkelip di langit di atas cakrawala. */
      const N = 260;
      const posBintang = new Float32Array(N * 3);
      const fase = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        posBintang[i * 3] = (Math.random() - 0.5) * 12;
        posBintang[i * 3 + 1] = (Math.random() - 0.5) * 8;
        posBintang[i * 3 + 2] = -20;
        fase[i] = Math.random() * Math.PI * 2;
      }
      const geoBintang = new THREE.BufferGeometry();
      geoBintang.setAttribute("position", new THREE.BufferAttribute(posBintang, 3));
      geoBintang.setAttribute("fase", new THREE.BufferAttribute(fase, 1));
      const bahanBintang = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { waktu: { value: 0 }, skala: { value: renderer.getPixelRatio() } },
        vertexShader: "attribute float fase; uniform float waktu; uniform float skala; varying float vA; void main(){ vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(waktu * 1.6 + fase * 3.0)); gl_PointSize = (1.2 + 1.6 * fract(fase)) * skala; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; if (length(c) > 0.5) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, vA); }",
      });
      scene.add(new THREE.Points(geoBintang, bahanBintang));

      const matahari = new THREE.DirectionalLight(0xffffff, 3.2);
      matahari.position.set(-6, 8, 10);
      scene.add(matahari);
      scene.add(new THREE.AmbientLight(0xffffff, 0.55));

      /* Tema: siang di terang, malam bercahaya kota di gelap. */
      const terapkanTema = () => {
        const gelap =
          document.documentElement.dataset.theme === "dark" ||
          (document.documentElement.dataset.theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
        bahan.map = gelap ? malam() : siang;
        bahan.color.set(gelap ? 0x9fb4d9 : 0xffffff);
        bahan.emissive.set(gelap ? 0xffcc88 : 0x000000);
        bahan.emissiveMap = gelap ? malam() : null;
        bahan.emissiveIntensity = gelap ? 0.9 : 0;
        bahan.needsUpdate = true;
        bahanAwan.opacity = gelap ? 0.18 : 0.55;
        matahari.intensity = gelap ? 0.6 : 3.2;
      };
      terapkanTema();
      const mo = new MutationObserver(terapkanTema);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      let dasarY = 0;
      atur3d = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        renderer.setSize(w, h, false);
        const tinggi = (geo.lebar * h) / w;
        kamera.left = -geo.lebar / 2;
        kamera.right = geo.lebar / 2;
        kamera.top = tinggi / 2;
        kamera.bottom = -tinggi / 2;
        kamera.updateProjectionMatrix();
        dasarY = tinggi / 2 - geo.puncakPx / geo.pxPerSatuan - R;
      };
      atur3d();

      /* Miring halus mengikuti kursor. */
      let tujuanX = 0;
      let tujuanY = 0;
      const onPointer = (e: PointerEvent) => {
        tujuanX = (e.clientY / window.innerHeight - 0.5) * 0.12;
        tujuanY = (e.clientX / window.innerWidth - 0.5) * 0.2;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      gambar3d = (t, naik) => {
        const turun = (1 - naik) * R * 0.45;
        grup.position.y = dasarY - turun;
        atmosfer.position.y = dasarY - turun;
        bola.rotation.y = AWAL - (1 - naik) * 2.4 + hanyut + putarSeret;
        awan.rotation.y = AWAL - (1 - naik) * 2.9 + hanyut * 1.5 + (diam ? 0 : t * 0.004) + putarSeret;
        if (!diam) {
          awan.rotation.x = Math.sin(t * 0.07) * 0.03;
          bahanAtmosfer.uniforms.warna.value.setHSL(0.53 + Math.sin(t * 0.6) * 0.02, 1, 0.62 + Math.sin(t * 0.9) * 0.06);
          bahanBintang.uniforms.waktu.value = t;
        }
        grup.rotation.x += (-1.0 + (diam ? 0 : tujuanX) + miringSeret - grup.rotation.x) * (diam ? 1 : 0.08);
        grup.rotation.y += ((diam ? 0 : tujuanY) - grup.rotation.y) * (diam ? 1 : 0.04);
        renderer.render(scene, kamera);
      };

      bersihkan = () => {
        gambar3d = null;
        atur3d = null;
        window.removeEventListener("pointermove", onPointer);
        mo.disconnect();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    /* ── Mode: gulir mentok di ujung halaman → bumi ──────────────────────
       Setelah jeda singkat (supaya tidak berkedip saat gulir lewat), dan
       hanya bila pengunjung tidak sedang bekerja di isi footer (mengetik
       surel langganan, menjelajah tautan dengan papan ketik). */
    let tunda = 0;
    const diUjung = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const sibukDiIsi = () => {
      const a = document.activeElement as HTMLElement | null;
      if (!a || !a.closest(".isi-footer")) return false;
      return a.matches("input, textarea, select, :focus-visible");
    };
    const cekUjung = () => {
      window.clearTimeout(tunda);
      if (diUjung()) {
        tunda = window.setTimeout(() => {
          if (diUjung() && !sibukDiIsi()) setBumi(true);
        }, 450);
      } else if (!el.dataset.seret) {
        /* Selama bumi diseret, jangan lepas dari mode bumi (seretan bisa
           menggeser gulir sedikit — dulu membuat footer berkedip). */
        setBumi(false);
      }
    };
    cekRef.current = cekUjung;
    window.addEventListener("scroll", cekUjung, { passive: true });
    window.addEventListener("resize", cekUjung);
    cekUjung();

    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          bingkai();
          /* three (± 600 KB) + tekstur baru diunduh saat bumi benar-benar
             tampil pertama kali, bukan sekadar footer mendekat (2026-12-02).
             Pengunjung yang tak sampai ujung halaman tak membayarnya. */
          let sudah = false;
          const mulaiSekali = () => {
            if (sudah || !footer?.hasAttribute("data-bumi")) return;
            sudah = true;
            moMuat.disconnect();
            mulai3d().catch(() => {
              /* three gagal dimuat — menu & kartu tetap berfungsi. */
            });
          };
          const moMuat = new MutationObserver(mulaiSekali);
          if (footer) moMuat.observe(footer, { attributes: true, attributeFilter: ["data-bumi"] });
          mulaiSekali();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => {
      batal = true;
      window.clearTimeout(tunda);
      window.removeEventListener("scroll", cekUjung);
      window.removeEventListener("resize", cekUjung);
      el.removeEventListener("pointerdown", turunTekan);
      el.removeEventListener("pointermove", gerakTekan);
      el.removeEventListener("pointerup", lepasTekan);
      el.removeEventListener("pointercancel", lepasTekan);
      el.removeEventListener("click", telanKlik, true);
      el.removeEventListener("dragstart", cegahSeretBawaan);
      roKapsul.disconnect();
      cekRef.current = () => {};
      setelUlangRef.current = () => {};
      io.disconnect();
      cancelAnimationFrame(raf);
      roWadah.disconnect();
      ioTerlihat.disconnect();
      moMasuk.disconnect();
      bersihkan?.();
    };
  }, []);

  return (
    <div ref={wadah} className="bumi-footer" inert={!bumi} aria-hidden={!bumi || undefined}>
      <div ref={lapisMenu} className="cincin-menu">
        <nav aria-label={dok.label.menu} className="cincin-busur">
          <ul data-cincin={0}>
            {cincin.utama.map((d, i) => (
              <li key={d.path} className="cincin-kapsul" style={{ ["--i" as string]: i }}>
                <KapsulTautan d={d} />
              </li>
            ))}
          </ul>
          <ul data-cincin={1}>
            {sisipAkun(cincin.sekunder).map((d, i) => (
              <li key={d ? d.path : "akun"} className="cincin-kapsul" style={{ ["--i" as string]: i + 3 }}>
                {d ? <KapsulTautan d={d} /> : <KapsulAkun label={dok.label} />}
              </li>
            ))}
          </ul>
        </nav>
        {/* Ponsel / layar sempit: dua baris kapsul bergulir mendatar. */}
        <nav aria-label={dok.label.menu} className="cincin-baris" data-tanpa-seret data-lenis-prevent>
          {[cincin.utama, sisipAkun(cincin.sekunder)].map((baris, k) => (
            <ul key={k} data-baris={k}>
              {baris.map((d) => (
                <li key={d ? d.path : "akun"} className="cincin-kapsul">
                  {d ? <KapsulTautan d={d} /> : <KapsulAkun label={dok.label} />}
                </li>
              ))}
            </ul>
          ))}
        </nav>
        <KartuBumi refKartu={kartu} dok={dok} />
      </div>
    </div>
  );
}

/** Tempat entri akun di tengah cincin kedua (`null` = kapsul akun). */
function sisipAkun(daftar: TautanCincin[]): (TautanCincin | null)[] {
  const t = Math.ceil(daftar.length / 2);
  return [...daftar.slice(0, t), null, ...daftar.slice(t)];
}

function KapsulTautan({ d }: { d: TautanCincin }) {
  return (
    <Link href={d.path} prefetch={false} draggable={false}>
      <span className="cincin-isi">
        <Svg data={d.ikon ? IKON_LUCIDE[d.ikon] : undefined} className="h-3.5 w-3.5" />
        {d.label}
      </span>
    </Link>
  );
}

/** Belum masuk → "Masuk" membuka modal masuk di situs; sudah → Dashboard. */
function KapsulAkun({ label }: { label: DokFooter["label"] }) {
  const s = useSesi();
  if (s.status === "masuk") {
    const depan = namaDepan(s.nama ?? s.pengguna?.nama);
    return (
      <a href={`${DASBOR}/`} draggable={false} data-akun="" title={depan ? `${label.dashboard} · ${depan}` : label.dashboard}>
        <span className="cincin-isi">
          <Svg data={IKON_LOKAL.kisi} className="h-3.5 w-3.5" />
          {label.dashboard}
        </span>
      </a>
    );
  }
  return (
    <button type="button" data-akun="" aria-busy={s.status === "memuat"} onClick={() => bukaMasuk(null, null)}>
      <span className="cincin-isi">
        <Svg data={IKON_LOKAL.akun} className="h-3.5 w-3.5" />
        {label.masuk}
      </span>
    </button>
  );
}

function KartuBumi({ dok, refKartu }: { dok: DokFooter; refKartu: React.RefObject<HTMLDivElement | null> }) {
  const L = dok.label;
  const kontak = [
    { href: `mailto:${dok.surel}`, ikon: IKON_LUCIDE["mail"], judul: L.surel, isi: dok.surel, luar: false },
    { href: `https://wa.me/${dok.wa.nomor.replace(/\D/g, "")}`, ikon: IKON_LOKAL.wa, judul: L.wa, isi: dok.wa.tampil, luar: true },
    { href: dok.peta, ikon: IKON_LUCIDE["map-pin"], judul: L.lokasi, isi: dok.kota, luar: true, title: dok.alamat },
  ];
  return (
    <div ref={refKartu} className="dok-bumi" data-tanpa-seret>
      <div className="dok-kepala">
        <div className="min-w-0">
          {/* Logo resmi IYSA (versi putih untuk latar gelap), bukan gambaran ulang. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/logo/iysa-white-logo.webp" alt="IYSA — Indonesian Young Scientist Association" width={600} height={261} className="h-[54px] w-auto" />
          <p className="dok-tagline">{dok.tagline}</p>
        </div>
        <FormLangganan label={L.langganan} />
      </div>

      <ul className="dok-kontak" aria-label={L.kontak}>
        {kontak.map((k) => (
          <li key={k.judul}>
            <a href={k.href} title={k.title} {...(k.luar ? { target: "_blank", rel: "noreferrer" } : {})} className="dok-kontak-ubin">
              <span className="dok-kontak-ikon">
                <Svg data={k.ikon} className="h-[17px] w-[17px]" />
              </span>
              <span className="min-w-0">
                <span className="dok-kontak-judul">{k.judul}</span>
                <span className="dok-kontak-isi">{k.isi}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="dok-kaki">
        <ul className="dok-sosial" aria-label={L.ikuti}>
          {dok.sosial.map((x) => (
            <li key={x.label}>
              <a href={x.url} target="_blank" rel="noreferrer" aria-label={`${x.label} ${x.handle}`} title={`${x.label} · ${x.handle}`}>
                <Svg data={IKON_LOKAL[x.label]} className="h-[17px] w-[17px]" />
              </a>
            </li>
          ))}
        </ul>
        <p className="dok-hak">
          {dok.hakCipta} <span className="hidden sm:inline">· {dok.dibangun}</span>
        </p>
        <button
          type="button"
          className="dok-keatas"
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        >
          <Svg data={IKON_LOKAL.atas} className="h-4 w-4" />
          <span>{L.keAtas}</span>
        </button>
      </div>
    </div>
  );
}

/** Langganan newsletter ringkas di kartu bumi (id isian sendiri — formulir
 *  di isi footer biasa memakai `sub-email`). */
function FormLangganan({ label }: { label: string }) {
  const t = useTranslations("newsletter");
  const [keadaan, setKeadaan] = useState<"diam" | "kirim" | "beres" | "gagal">("diam");
  const [surel, setSurel] = useState("");
  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setKeadaan("kirim");
    try {
      const r = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: surel }) });
      setKeadaan(r.ok ? "beres" : "gagal");
      if (r.ok) setSurel("");
    } catch {
      setKeadaan("gagal");
    }
  }
  return (
    <form onSubmit={kirim} className="dok-langganan">
      <label htmlFor="bumi-surel" className="dok-langganan-label">
        {label}
      </label>
      {keadaan === "beres" ? (
        <p role="status" className="dok-langganan-status">
          ✓ {t("subscribed")}
        </p>
      ) : (
        <div className="dok-langganan-isian">
          <input
            id="bumi-surel"
            type="email"
            required
            value={surel}
            onChange={(e) => setSurel(e.target.value)}
            placeholder={t("emailPlaceholder")}
            disabled={keadaan === "kirim"}
            autoComplete="email"
          />
          <button type="submit" disabled={keadaan === "kirim"} aria-label={t("subscribeCta")} title={t("subscribeCta")}>
            <Svg data={IKON_LOKAL.kirim} className="h-4 w-4" />
          </button>
        </div>
      )}
      {keadaan === "gagal" && (
        <p role="alert" className="dok-langganan-galat">
          {t("subscribeError")}
        </p>
      )}
    </form>
  );
}
