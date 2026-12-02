import { createElement, type CSSProperties } from "react";
import { IKON_LUCIDE, type NamaIkon } from "@/content/ikon-lucide";

/**
 * Siluet garis tipis di hero beranda (2026-12-02, permintaan pemilik: "kasih
 * siluet border tipis dari aset"). Ikon sains bergaris 1 px — atom, labu,
 * mikroskop, roket, bola dunia, trofi, medali, toga, bola lampu — yang
 * dihubungkan garis rasi bintang putus-putus, ditambah dua orbit elips tipis
 * (motif lambang IYSA). Semuanya melayang pelan di ruang kosong sekitar teks.
 *
 * Komponen server, tanpa JS. Dua tata letak (ponsel & layar lebar) supaya tak
 * pernah menabrak judul. Di bawah teks (-z-[1]) dan di atas foto (-z-10).
 */
type Titik = { ikon: NamaIkon; x: number; y: number; u: number; r: number; d: number; warna?: "teal" | "koral" };

/* Layar lebar: koordinat dalam SEPARUH KIRI hero (sisi kanan berisi foto,
   2026-12-02). Teks menempati ±28–100% lebar separuh itu, jadi siluet mengisi
   tepi kiri, pita atas, dan pita bawah. */
const LEBAR: Titik[] = [
  { ikon: "atom", x: 10, y: 20, u: 112, r: -12, d: 0 },
  { ikon: "flask-conical", x: 50, y: 12, u: 70, r: 10, d: 1.6, warna: "teal" },
  { ikon: "lightbulb", x: 84, y: 14, u: 74, r: -8, d: 0.8 },
  { ikon: "microscope", x: 9, y: 60, u: 88, r: 6, d: 2.4, warna: "koral" },
  { ikon: "rocket", x: 8, y: 88, u: 70, r: 18, d: 1.1 },
  { ikon: "graduation-cap", x: 36, y: 92, u: 74, r: 8, d: 3.3 },
  { ikon: "medal", x: 70, y: 92, u: 64, r: -14, d: 2.1, warna: "teal" },
];
/* Ponsel: foto di bagian atas → siluet hanya di area navy di bawahnya. */
const PONSEL: Titik[] = [
  { ikon: "atom", x: 88, y: 76, u: 56, r: -12, d: 0 },
  { ikon: "rocket", x: 70, y: 92, u: 46, r: 18, d: 1.1, warna: "koral" },
  { ikon: "trophy", x: 10, y: 94, u: 46, r: -6, d: 2.9, warna: "teal" },
  { ikon: "globe", x: 40, y: 96, u: 50, r: 0, d: 0.4 },
];
/* Garis rasi: urutan titik yang disambung (indeks ke daftar di atas). */
const RASI_LEBAR = [[0, 1, 2], [0, 3, 4, 5, 6]];
const RASI_PONSEL = [[2, 3, 1, 0]];

function Lapis({ daftar, rasi, kelas }: { daftar: Titik[]; rasi: number[][]; kelas: string }) {
  return (
    <div className={`siluet-lapis ${kelas}`}>
      <svg className="siluet-rasi" viewBox="0 0 100 100" preserveAspectRatio="none">
        {rasi.map((jalur, i) => (
          <polyline key={i} points={jalur.map((k) => `${daftar[k].x},${daftar[k].y}`).join(" ")} vectorEffect="non-scaling-stroke" />
        ))}
        {daftar.map((t, i) => <circle key={i} cx={t.x} cy={t.y} r="0.35" vectorEffect="non-scaling-stroke" />)}
      </svg>
      {daftar.map((t) => (
        <span
          key={t.ikon}
          className={`siluet-ikon ${t.warna ? `is-${t.warna}` : ""}`}
          style={{ left: `${t.x}%`, top: `${t.y}%`, width: t.u, height: t.u, "--r": `${t.r}deg`, animationDelay: `${-t.d}s` } as CSSProperties}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
            {IKON_LUCIDE[t.ikon].map(([tag, attr], j) => createElement(tag, { key: j, ...attr, vectorEffect: "non-scaling-stroke" }))}
          </svg>
        </span>
      ))}
    </div>
  );
}

export function HeroSiluet() {
  return (
    <div aria-hidden className="hero-siluet pointer-events-none absolute inset-0 -z-[1] overflow-hidden">
      {/* Dua orbit elips tipis — motif lambang, berputar sangat pelan. */}
      <svg className="siluet-orbit is-satu" viewBox="0 0 200 200"><ellipse cx="100" cy="100" rx="96" ry="34" vectorEffect="non-scaling-stroke" /></svg>
      <svg className="siluet-orbit is-dua" viewBox="0 0 200 200"><ellipse cx="100" cy="100" rx="96" ry="30" vectorEffect="non-scaling-stroke" /></svg>
      <Lapis daftar={LEBAR} rasi={RASI_LEBAR} kelas="hidden md:block md:right-1/2" />
      <Lapis daftar={PONSEL} rasi={RASI_PONSEL} kelas="md:hidden" />
    </div>
  );
}
