import { Link } from "@/i18n/navigation";
import { PenggeserMendatar } from "./penggeser-mendatar";

/**
 * Linimasa "Akan datang" (halaman Event, 2026-12-01): event disusun di
 * sepanjang garis cahaya mendatar. Tiap event punya SIMPUL tanggal besar
 * (hari, bulan-tahun, hitung mundur) yang menggantung di garis, dengan kartu
 * ringkas di bawahnya. Digeser seperti jalur lain (‹ › di tengah baris).
 */
export type ItemLinimasa = {
  kunci: string;
  mulai: string | null;
  akronim: string;
  tahun: string;
  nama: string;
  logo: string | null;
  info: string | null;
  href: string;
  atribut?: Record<string, string>;
};

export function LinimasaEvent({ items, locale }: { items: ItemLinimasa[]; locale: string }) {
  const en = locale === "en";
  const loc = en ? "en-GB" : "id-ID";
  const hariIni = Date.parse(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }));
  return (
    <PenggeserMendatar className="linimasa-jalur gap-0 pt-2 pb-4" label={{ sebelum: en ? "Previous" : "Sebelumnya", sesudah: en ? "Next" : "Berikutnya" }}>
      {items.map((it, i) => {
        const d = it.mulai ? new Date(`${it.mulai}T00:00:00Z`) : null;
        const sisa = it.mulai ? Math.round((Date.parse(it.mulai) - hariIni) / 86_400_000) : null;
        return (
          <li key={it.kunci} {...it.atribut} className="linimasa-item w-[80%] shrink-0 snap-start px-2.5 sm:w-1/2 lg:w-1/3 xl:w-1/4">
            <div className="linimasa-simpul">
              <span className="tnum font-serif text-[40px] leading-none font-bold">
                {d ? d.toLocaleDateString(loc, { day: "2-digit", timeZone: "UTC" }) : it.tahun.slice(2)}
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-[12px] font-bold tracking-[0.1em] uppercase">
                  {d ? d.toLocaleDateString(loc, { month: "short", year: "numeric", timeZone: "UTC" }).replace(".", "") : it.tahun}
                </span>
                {sisa != null && sisa >= 0 && (
                  <span className="text-[11.5px] opacity-75">
                    {sisa === 0 ? (en ? "starts today" : "mulai hari ini") : en ? `in ${sisa} days` : `${sisa} hari lagi`}
                  </span>
                )}
              </span>
            </div>
            <span aria-hidden className={`linimasa-titik ${i % 3 === 1 ? "bg-[var(--logo-coral)]" : i % 3 === 2 ? "bg-[var(--logo-navy)]" : "bg-[var(--logo-teal)]"}`} />
            <Link href={it.href} className="kartu jarak-lekuk mt-4 flex flex-col gap-2 p-5">
              <span className="flex items-center gap-3">
                {it.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.logo} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-[50%_50%_50%_18%] bg-white object-contain p-1.5 shadow-[var(--bayang-1)]" />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[50%_50%_50%_18%] bg-[var(--navy)] text-[11px] font-bold text-[var(--on-navy)]">{it.akronim.slice(0, 4)}</span>
                )}
                <span className="font-sans text-[13px] font-bold tracking-[0.04em] text-[var(--teal)]">
                  {it.akronim} <span className="font-normal text-[var(--ink-faint)]">{it.tahun}</span>
                </span>
              </span>
              <span className="line-clamp-2 font-serif text-[17px] leading-snug text-[var(--ink)]">{it.nama}</span>
              {it.info && <span className="text-[12.5px] text-[var(--ink-muted)]">{it.info}</span>}
            </Link>
          </li>
        );
      })}
    </PenggeserMendatar>
  );
}
