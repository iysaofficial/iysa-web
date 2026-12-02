import * as Lucide from "lucide-react";
import type { ComponentType, SVGProps } from "react";

/**
 * Ikon kategori lomba dari data dasbor (kolom `ikon` = nama ikon Lucide,
 * mis. "Wrench", "TreePine", "Microscope"). Komponen SERVER: dirender jadi SVG
 * statis, jadi seluruh pustaka Lucide hanya ada di sisi server, bukan di
 * bundel peramban. Nama tak dikenal → labu (FlaskConical).
 */
type Ikon = ComponentType<SVGProps<SVGSVGElement> & { strokeWidth?: number }>;
const PETA = Lucide as unknown as Record<string, Ikon | undefined>;

export function IkonKategori({ nama, className }: { nama: string | null; className?: string }) {
  const I = (nama && PETA[nama]) || (PETA.FlaskConical as Ikon);
  return <I className={className} strokeWidth={1.6} aria-hidden />;
}
