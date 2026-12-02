/**
 * Elektron — lingkaran berisi panah di ujung tombol kapsul. Panahnya melesat
 * keluar lalu masuk lagi saat tombol disentuh (bentuk-orbit.css).
 */
export function Elektron({ keLuar = false, balik = false }: { keLuar?: boolean; balik?: boolean }) {
  return (
    <span aria-hidden className="elektron">
      <span className={keLuar ? "ke-luar" : undefined}>{keLuar ? "↗" : balik ? "←" : "→"}</span>
    </span>
  );
}
