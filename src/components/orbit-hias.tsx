import type { CSSProperties } from "react";

/**
 * Orbit hias — tiga cincin elips berwarna lambang IYSA (navy, teal, koral),
 * masing-masing dengan satu elektron di ujungnya, berputar sangat pelan.
 *
 * Ini motif dekoratif utama identitas "Orbit" (lihat docs/identitas-merek.md).
 * Murni CSS, tanpa JavaScript, `aria-hidden`, tidak bisa diklik. Taruh di
 * dalam induk `relative overflow-hidden isolate`; posisinya diatur lewat
 * `className` (mis. `-top-40 -right-32`).
 *
 * Gerak dikurangi → cincin diam di kemiringannya masing-masing.
 */
export function OrbitHias({
  ukuran = 520,
  durasi = 80,
  tebal = 2,
  bola = 14,
  nada = "logo",
  className = "",
}: {
  /** Sisi kotak dalam piksel. */
  ukuran?: number;
  /** Detik untuk satu putaran cincin pertama. */
  durasi?: number;
  tebal?: number;
  bola?: number;
  /** "logo" = tiga warna lambang; "terang" = putih (di atas navy/foto). */
  nada?: "logo" | "terang";
  className?: string;
}) {
  const warna =
    nada === "terang"
      ? ["rgb(255 255 255 / 0.55)", "#2ec4b6", "#ff6b4a"]
      : ["var(--logo-navy)", "var(--logo-teal)", "var(--logo-coral)"];
  const miring = [-28, 32, 92];

  return (
    <div
      aria-hidden
      className={`orbit-hias ${className}`}
      style={
        {
          "--ukuran": `${ukuran}px`,
          "--durasi": `${durasi}s`,
          "--tebal": `${tebal}px`,
          "--bola": `${bola}px`,
        } as CSSProperties
      }
    >
      {miring.map((m, i) => (
        <div key={m} className="cincin" style={{ "--miring": `${m}deg`, color: warna[i] } as CSSProperties}>
          <div className="elips">
            <span className="bola" />
          </div>
        </div>
      ))}
    </div>
  );
}
