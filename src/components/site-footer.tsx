import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { footerNav, secondaryNav } from "@/lib/nav";
import { org, addressLine, primaryWhatsapp } from "@/content/org";
import { SubscribeForm } from "./subscribe-form";
import { IysaWordmark } from "./iysa-logo";
import { BumiFooter, type TautanCincin, type DokFooter } from "./bumi-footer";
import type { NamaIkon } from "@/content/ikon-lucide";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const locale = await getLocale();
  const nav = await getTranslations("nav");
  const en = locale === "en";
  /* Kolom "Lainnya" tanpa tujuan yang sudah ada di "Jelajahi" (kalender &
     galeri foto dulu muncul dua kali). */
  const lainnya = secondaryNav.filter((i) => !footerNav.some((f) => f.path === i.path));
  /* Menu yang dilengkungkan di cakrawala bumi — SATU kapsul per tujuan
     (dulu "Kalender" & "Kalender event", "Galeri" & "Galeri foto" menunjuk
     halaman yang sama). Cincin atas = bagian utama, cincin bawah = halaman
     pendukung; kapsul akun (Masuk / Dashboard) disisipkan di tengah cincin
     bawah oleh BumiFooter karena bergantung pada sesi di peramban. */
  const kapsul = (key: string, path: string, ikon: NamaIkon): TautanCincin => ({ label: nav(key), path, ikon });
  const cincinMenu = {
    utama: [
      kapsul("profile", "/about", "atom"),
      kapsul("events", "/events", "trophy"),
      kapsul("calendarShort", "/calendar", "calendar-days"),
      kapsul("curation", "/curation", "badge-check"),
      kapsul("newsletter", "/newsletter", "newspaper"),
      kapsul("photos", "/gallery/photos", "camera"),
      kapsul("contact", "/contact", "mail"),
    ],
    sekunder: [
      kapsul("team", "/team", "users"),
      kapsul("expertTeam", "/team/experts", "graduation-cap"),
      kapsul("partners", "/partners", "handshake"),
      kapsul("faq", "/faq", "message-circle-question"),
      kapsul("affiliateEvents", "/events/affiliates", "heart-handshake"),
      kapsul("eventSites", "/events/sites", "globe"),
      kapsul("videos", "/gallery/videos", "clapperboard"),
    ],
  };
  const dok: DokFooter = {
    tagline: t("tagline"),
    namaLengkap: org.name,
    surel: org.email,
    wa: { nomor: primaryWhatsapp.number, tampil: primaryWhatsapp.display },
    peta: org.address.mapsUrl,
    alamat: addressLine,
    kota: org.address.city,
    sosial: org.social.map((x) => ({ label: x.label, url: x.url, handle: x.handle })),
    hakCipta: `© ${new Date().getFullYear()} ${org.shortName}. ${t("rights")}`,
    dibangun: t("builtBy"),
    label: {
      surel: en ? "Email" : "Surel",
      wa: "WhatsApp",
      lokasi: en ? "Office" : "Kantor",
      langganan: t("subscribe"),
      keAtas: en ? "Back to top" : "Ke atas",
      masuk: en ? "Sign in" : "Masuk",
      dashboard: "Dashboard",
      menu: en ? "Site menu" : "Menu situs",
      ikuti: en ? "Follow IYSA" : "Ikuti IYSA",
      kontak: t("contact"),
    },
  };

  // `relative z-30`: kaki halaman harus MENUTUPI lapisan lambang 3D yang
  // melayang di atas isi halaman (lapisannya z-20). Di perhentian terakhirnya,
  // tiga perempat badan lambang berada di atas garis ini dan seperempatnya
  // tersembunyi di baliknya — itu hanya mungkin kalau footer punya lapisan
  // lebih tinggi.
  return (
    // Busur atas: kaki halaman dibuka lengkung orbit selebar layar, dengan
    // cincin orbit hias berputar pelan di sudut kanan.
    <footer className="tema-navy relative isolate z-30 mt-24 overflow-hidden">
      {/* Ujung halaman: isi footer memudar keluar, digantikan cakrawala bumi. */}
      <BumiFooter cincin={cincinMenu} dok={dok} />
      <div className="isi-footer shell pb-14 [padding-top:var(--pt-footer,5rem)]">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Identitas */}
          <div className="md:col-span-3">
            {/* Lambang di kaki halaman lebih besar daripada di header (36px):
                di sini ia satu-satunya tanda merek di layar, bukan pendamping
                navigasi, dan di 36px meridian bola dunianya ikut terbaca. */}
            <IysaWordmark size={36} />
            <p className="mt-3 max-w-[34ch] font-serif text-[15px] leading-relaxed text-[var(--ink-muted)]">
              {t("tagline")}
            </p>
            <p className="eyebrow mt-5">{org.name}</p>
          </div>

          {/* Tautan */}
          <nav aria-label={t("explore")} className="md:col-span-2">
            <h2 className="eyebrow">{t("explore")}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {footerNav.map((item) => (
                <li key={item.key}>
                  <Link
                    prefetch={false}
                    href={item.path}
                    className="text-[15px] text-[var(--ink-muted)] transition-colors duration-[var(--gerak-cepat)] hover:text-[var(--teal)]"
                  >
                    {nav(item.key)}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={org.dashboardUrl}
                  className="text-[15px] font-medium text-[var(--teal)] underline decoration-1 underline-offset-2"
                >
                  {nav("dashboard")}
                </a>
              </li>
            </ul>
          </nav>

          {/* Lainnya.
              Bukan sekadar pelengkap: sampai kolom ini ada, empat halaman —
              kurasi, kalender event, galeri foto, dan event afiliasi — tidak
              bisa dijangkau dari mana pun di situs. Semuanya punya padanan di
              dropdown menu situs lama, yang ikut hilang saat menunya diratakan
              jadi satu tingkat. Mesin pencari masih menemukannya lewat
              sitemap; pengunjung tidak. */}
          <nav aria-label={nav("more")} className="md:col-span-2">
            <h2 className="eyebrow">{nav("more")}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {lainnya.map((item) => (
                <li key={item.path}>
                  <Link
                    prefetch={false}
                    href={item.path}
                    className="text-[15px] text-[var(--ink-muted)] transition-colors duration-[var(--gerak-cepat)] hover:text-[var(--teal)]"
                  >
                    {nav(item.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Kontak */}
          <div className="md:col-span-2">
            <h2 className="eyebrow">{t("contact")}</h2>
            <ul className="mt-4 flex flex-col gap-3 text-[15px] text-[var(--ink-muted)]">
              <li>
                <a
                  href={org.address.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="leading-relaxed transition-colors duration-[var(--gerak-cepat)] hover:text-[var(--teal)]"
                >
                  {addressLine}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${org.email}`}
                  className="break-all transition-colors duration-[var(--gerak-cepat)] hover:text-[var(--teal)]"
                >
                  {org.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${primaryWhatsapp.number}`}
                  target="_blank"
                  rel="noreferrer"
                  className="tnum transition-colors duration-[var(--gerak-cepat)] hover:text-[var(--teal)]"
                >
                  {primaryWhatsapp.display}
                </a>
              </li>
            </ul>
          </div>

          {/* Langganan + sosial */}
          <div className="md:col-span-3">
            <h2 className="eyebrow">{t("subscribe")}</h2>
            <div className="mt-4">
              <SubscribeForm compact />
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
              {org.social.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="kapsul inline-flex border border-[var(--line)] px-3 py-1 font-sans text-[12px] font-bold tracking-wide text-[var(--ink-faint)] transition-colors duration-[var(--gerak-cepat)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[var(--line)] pt-6 font-sans text-[12px] text-[var(--ink-faint)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {org.shortName}. {t("rights")}
          </p>
          <p>{t("builtBy")}</p>
        </div>
      </div>
    </footer>
  );
}
