import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { PageHeader, type Jejak } from "./ui";

/** Kepala halaman galeri: judul + tab Foto / Video, dan pita saringan di `bawah`. */
export function GaleriKepala({
  judul, aktif, label, bawah, jejak, count, countLabel,
}: {
  jejak?: Jejak[];
  /** Angka besar di kanan panel (jumlah foto / video). */
  count?: string | number;
  countLabel?: string;
  judul: string;
  aktif: "foto" | "video";
  label: { eyebrow: string; foto: string; video: string };
  /** Pita di bawah judul — sama dengan slot `bawah` PageHeader, dipakai saringan. */
  bawah?: ReactNode;
}) {
  const tab = (k: "foto" | "video", teks: string) => (
    <Link href={k === "foto" ? "/gallery/photos" : "/gallery/videos"} aria-current={aktif === k ? "page" : undefined}
      className={`rounded-full px-4 py-1.5 text-[13.5px] font-medium transition-colors ${
        aktif === k ? "bg-[var(--navy)] text-[var(--on-navy)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
      }`}>
      {teks}
    </Link>
  );
  return (
    <PageHeader
      ikon={aktif === "foto" ? "camera" : "clapperboard"}
      eyebrow={label.eyebrow}
      title={judul}
      jejak={jejak}
      count={count}
      countLabel={countLabel}
      bawah={
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
          <nav className="flex w-fit shrink-0 gap-1 rounded-full border border-[var(--border)] p-1">
            {tab("foto", label.foto)}
            {tab("video", label.video)}
          </nav>
          {bawah && <div className="min-w-0 flex-1">{bawah}</div>}
        </div>
      }
    />
  );
}
