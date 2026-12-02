import type { CSSProperties } from "react";
import { createElement } from "react";
import { IKON_LUCIDE, type NamaIkon } from "@/content/ikon-lucide";

/**
 * Ikon khas tiap halaman di kepala halaman (2026-12-01) — menggantikan
 * cincin orbit besar + atom penghitung yang mengulang aset yang sama.
 *
 * Ubin kaca berbentuk TETES (bentuk "bumi di pusat orbit" identitas IYSA),
 * ikon Lucide digambar ulang dengan goresan bergradien teal→koral yang
 * "ditarik" garis demi garis saat halaman dibuka, lalu ubinnya melayang
 * pelan. Angka jumlah data menempel sebagai lencana di sudut kecil tetes.
 *
 * Animasi tarik garis tidak pernah menyembunyikan ikon: tanpa fill-mode,
 * jadi kalau animasinya tidak jalan ikon tetap tergambar penuh.
 */
export function IkonHalaman({
  ikon,
  angka,
  label,
}: {
  ikon: NamaIkon;
  angka?: string | number;
  label?: string;
}) {
  const id = `gradien-ikon-${ikon}`;
  return (
    <div className="ikon-halaman" aria-hidden={angka === undefined ? true : undefined}>
      <div className="ikon-halaman-tetes">
        <svg viewBox="0 0 24 24" className="ikon-halaman-svg" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#7fe3d6" />
              <stop offset="0.55" stopColor="#ffffff" />
              <stop offset="1" stopColor="#ff8a63" />
            </linearGradient>
          </defs>
          {IKON_LUCIDE[ikon].map(([tag, attr], i) =>
            createElement(tag, {
              key: i,
              ...attr,
              pathLength: 1,
              stroke: `url(#${id})`,
              strokeWidth: 1.15,
              className: "ikon-garis",
              style: { "--urut": i } as CSSProperties,
            }),
          )}
        </svg>
        <span className="ikon-halaman-kilau" />
      </div>
      {angka !== undefined && (
        <p className="ikon-halaman-lencana">
          <span className="tnum font-serif text-[26px] leading-none font-bold">{angka}</span>
          {label && <span className="text-[11.5px] leading-tight opacity-75">{label}</span>}
        </p>
      )}
    </div>
  );
}

/** Ikon pendamping per ikon utama — rasi kecil di panel kepala halaman. */
export const RASI: Record<NamaIkon, NamaIkon[]> = {
  trophy: ["medal", "calendar-days", "globe", "rocket", "star"],
  handshake: ["globe", "heart-handshake", "building-2", "star", "map-pin"],
  globe: ["map-pin", "share-2", "sparkles", "building-2", "search"],
  award: ["medal", "trophy", "star", "flask-conical", "sparkles"],
  "badge-check": ["shield-check", "star", "file-text", "medal", "sparkles"],
  "folder-open": ["file-text", "shield-check", "search", "star", "badge-check"],
  "file-text": ["folder-open", "shield-check", "search", "badge-check", "star"],
  newspaper: ["book-open", "image", "share-2", "sparkles", "mail"],
  camera: ["image", "sparkles", "heart-handshake", "star", "map-pin"],
  clapperboard: ["play", "camera", "sparkles", "share-2", "star"],
  "calendar-days": ["clock", "map-pin", "trophy", "star", "sparkles"],
  users: ["heart-handshake", "graduation-cap", "star", "sparkles", "building-2"],
  "graduation-cap": ["microscope", "book-open", "flask-conical", "lightbulb", "star"],
  "message-circle-question": ["lightbulb", "search", "book-open", "sparkles", "mail"],
  mail: ["phone", "map-pin", "message-circle-question", "clock", "sparkles"],
  atom: ["flask-conical", "microscope", "lightbulb", "rocket", "globe"],
  activity: ["shield-check", "clock", "sparkles", "search", "star"],
  palette: ["sparkles", "image", "star", "lightbulb", "atom"],
} as Record<NamaIkon, NamaIkon[]>;

const POSISI = [
  { left: "50%", top: "34%", ukuran: 52, tunda: 0 },
  { left: "62%", top: "68%", ukuran: 44, tunda: 1.2 },
  { left: "41%", top: "74%", ukuran: 38, tunda: 2.1 },
  { left: "72%", top: "40%", ukuran: 40, tunda: 0.6 },
  { left: "57%", top: "52%", ukuran: 34, tunda: 1.7 },
];

/**
 * Rasi ikon pendamping: gelembung kaca kecil yang melayang pelan di bidang
 * kosong panel, miring & membesar saat disentuh. Hanya layar lebar.
 */
export function RasiIkon({ ikon }: { ikon: NamaIkon }) {
  const daftar = (RASI[ikon] ?? []).slice(0, POSISI.length);
  return (
    <div aria-hidden className="rasi-ikon pointer-events-none absolute inset-0 hidden lg:block">
      {daftar.map((nama, i) => {
        const p = POSISI[i];
        return (
          <span
            key={nama}
            className="rasi-gelembung"
            style={{ left: p.left, top: p.top, width: p.ukuran, height: p.ukuran, animationDelay: `${p.tunda}s` } as CSSProperties}
          >
            <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
              {IKON_LUCIDE[nama].map(([tag, attr], j) => createElement(tag, { key: j, ...attr }))}
            </svg>
          </span>
        );
      })}
    </div>
  );
}
