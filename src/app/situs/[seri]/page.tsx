import type { Metadata } from "next";
import { ambilSitus, kunciSeri, type Agenda, type Situs } from "@/lib/situs-afiliasi";

export const revalidate = 300;
export const generateStaticParams = () => [];

type P = { params: Promise<{ seri: string }> };
const EMBED = "https://api-dashboard.iysa.or.id/embed";
const WA = "6288213248890";
const SUREL = "youngscientist.iysa@gmail.com";

const JENJANG: Record<string, string> = {
  elementary: "Elementary school", secondary: "Junior & senior high school", university: "University", public: "Public",
};
const MODA: Record<string, string> = { online: "Online", offline: "On site", hybrid: "Online & on site" };

const tgl = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00+07:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
};
const rentang = (a: string, b: string) => (!a ? tgl(b) : !b || a === b ? tgl(a) : `${tgl(a)} – ${tgl(b)}`);
const hariIni = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
const tahunSekali = (s: Situs) => (s.nama.includes(s.tahun) ? s.nama : `${s.nama} ${s.tahun}`);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { seri } = await params;
  const s = await ambilSitus(seri);
  if (!s) return { title: "IYSA affiliated event", robots: { index: false } };
  const url = `https://${kunciSeri(s.akronim)}.iysa.or.id`;
  const description = s.latar[0]?.slice(0, 200) || `${tahunSekali(s)}, an affiliated event of the Indonesian Young Scientist Association (IYSA).`;
  return {
    metadataBase: new URL(url), title: s.nama.startsWith(s.akronim) ? s.nama : `${s.akronim} ${s.tahun} — ${s.nama}`, description,
    alternates: { canonical: "/" },
    icons: s.logo ? { icon: s.logo } : undefined,
    openGraph: { type: "website", siteName: s.akronim, title: `${s.akronim} ${s.tahun}`, description, images: s.banner ? [s.banner] : undefined },
  };
}

function Kepala({ label, judul, ket }: { label: string; judul: string; ket?: string }) {
  return (
    <header className="sec-head">
      <p className="label">{label}</p>
      <h2>{judul}</h2>
      {ket && <p className="sec-lead">{ket}</p>}
    </header>
  );
}

function Jadwal({ agenda }: { agenda: Agenda[] }) {
  const kini = hariIni();
  const berikut = agenda.findIndex((m) => m.tanggal >= kini);
  return (
    <ol className="sched">
      {agenda.map((m, i) => {
        const lewat = Boolean(m.tanggal && m.tanggal < kini);
        return (
          <li key={i} className={`${lewat ? "past" : ""} ${i === berikut ? "next" : ""}`}>
            <time dateTime={m.tanggal}>{tgl(m.tanggal)}</time>
            <div><strong>{m.judul.trim()}</strong>{m.lokasi && <span className="loc">{m.lokasi}</span>}</div>
            {i === berikut ? <span className="tag">Next</span> : <span />}
          </li>
        );
      })}
    </ol>
  );
}

export default async function SitusAfiliasi({ params }: P) {
  const { seri } = await params;
  const s = await ambilSitus(seri);
  if (!s) {
    return (
      <main className="siap">
        <p className="label">IYSA affiliated event</p>
        <h1>This event site is being prepared</h1>
        <a className="btn btn-primary" href="https://iysa.or.id">Visit IYSA</a>
      </main>
    );
  }

  const kini = hariIni();
  const selesai = Boolean(s.selesai && s.selesai < kini);
  /* Pendaftaran & guidebook: keputusan tampil dibaca peramban langsung dari
     dasbor (status.js), jadi togel berlaku seketika tanpa menunggu ISR. Seri
     yang belum di-pin tidak punya formulir, jadi selalu tampil tertutup. */
  const tutup = selesai || (s.tutup && s.tutup < kini) ? "Registration is closed" : "Registration opens soon";
  const sisa = s.dibuka && s.tutup >= kini ? Math.round((Date.parse(s.tutup) - Date.parse(kini)) / 86_400_000) : null;
  const nav = [
    s.latar.length > 0 && ["about", "About"],
    s.kategori.length > 0 && ["categories", "Categories"],
    s.agenda.length > 0 && ["timeline", "Timeline"],
    s.paket.length > 0 && ["fees", "Fees"],
    s.adaFoto && ["gallery", "Gallery"],
    s.edisi.length > 0 && ["editions", "Editions"],
    ["contact", "Contact"],
  ].filter(Boolean) as [string, string][];
  const wa = (s.whatsapp || WA).replace(/\D/g, "");
  const surel = s.surel || SUREL;
  /* Nama yang diawali akronim ("AIGC Singapore 2027 — …") tetap apa adanya. */
  const judul = s.nama;

  return (
    <>
      <header className="header">
        <div className="shell header-row">
          <a href="#top" className="brand" aria-label={`${s.akronim} home`}>
            {s.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logo} alt={s.akronim} className="brand-event-logo" />
            ) : (
              <span className="brand-text"><strong>{s.akronim}</strong><small>{s.tahun}</small></span>
            )}
          </a>
          <nav className="nav" aria-label="Main">
            {nav.map(([h, l]) => <a key={h} href={`#${h}`}>{l}</a>)}
          </nav>
          <div className="header-cta">
            {s.dipin && <button type="button" className="btn btn-line btn-sm hide-sm" data-iysa-panduan={s.akronim} data-iysa-tampil="guidebook">Guidebook</button>}
            {s.dipin && <a href="#registration" className="btn btn-primary btn-sm" data-iysa-tampil="dibuka">Register</a>}
            <a href="#contact" className="btn btn-primary btn-sm" data-iysa-tampil={s.dipin ? "ditutup" : undefined}>Ask us</a>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="shell">
            <div className="hero-top">
              <p className="label">IYSA affiliated event</p>
              <p className="label">{s.tahun && `${s.tahun} edition`}{MODA[s.moda] ? ` · ${MODA[s.moda]}` : ""}</p>
            </div>
            <div className="hero-main">
              <div>
                <h1 className={`hero-title ${judul.length > 34 ? "panjang" : ""}`}>{judul}</h1>
                <div className="hero-cta">
                  {s.dipin && <a href="#registration" className="btn btn-primary" data-iysa-tampil="dibuka">Register your team</a>}
                  {s.dipin && (
                    <button type="button" className="btn btn-line" data-iysa-panduan={s.akronim} data-iysa-tampil="guidebook">Read the guidebook</button>
                  )}
                  {s.tnc && (
                    <button type="button" className="btn btn-line" data-iysa-panduan={s.akronim} data-iysa-panduan-jenis="tnc">Terms &amp; Conditions</button>
                  )}
                  {s.agenda.length > 0 && <a href="#timeline" className="btn btn-line">See the schedule</a>}
                </div>
              </div>
              <div>
                {s.banner && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`${s.banner}${s.banner.includes("/media/") ? "?w=960" : ""}`} alt="" className="hero-poster" />
                )}
                <dl className="spec">
                  {s.mulai && <div className="spec-row"><dt>Competition</dt><dd>{rentang(s.mulai, s.selesai)}</dd></div>}
                  {s.tutup && <div className="spec-row"><dt>Register by</dt><dd>{tgl(s.tutup)}</dd></div>}
                  {MODA[s.moda] && <div className="spec-row"><dt>Format</dt><dd>{MODA[s.moda]}</dd></div>}
                  {s.lokasi && <div className="spec-row"><dt>Venue</dt><dd>{s.lokasi}</dd></div>}
                  {s.jenjang.length > 0 && <div className="spec-row"><dt>Open to</dt><dd>{s.jenjang.map((j) => JENJANG[j] ?? j).join(", ")}</dd></div>}
                  <div className="spec-status">
                    {s.dipin && <p className="status open" data-iysa-tampil="dibuka">Registration is open</p>}
                    <p className="status soon" data-iysa-tampil={s.dipin ? "ditutup" : undefined}>{tutup}</p>
                    {sisa !== null && <p className="countdown" data-iysa-tampil="dibuka"><b>{sisa}</b><span>day{sisa === 1 ? "" : "s"} until the registration deadline</span></p>}
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {s.latar.length > 0 && (
          <section id="about" className="section">
            <div className="shell sec">
              <Kepala label="About" judul="The competition" />
              <div>
                <div className="about">
                  <p className="about-lead">{s.latar[0]}</p>
                  {s.latar.slice(1).map((p, i) => <p key={i}>{p}</p>)}
                </div>
                {s.tujuan.length > 0 && (
                  <>
                    <p className="label sub">Objectives</p>
                    <ol className="objectives">{s.tujuan.map((o, i) => <li key={i}><p>{o}</p></li>)}</ol>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {s.kategori.length > 0 && (
          <section id="categories" className="section section-alt">
            <div className="shell sec">
              <Kepala label="Categories" judul={`${s.kategori.length} fields`} />
              <ul className="cats">
                {s.kategori.map((k, i) => (
                  <li key={k.id} className="cat open">
                    <div className="cat-row" style={{ gridTemplateColumns: "3em minmax(0,1fr)" }}>
                      <span className="cat-num">{String(i + 1).padStart(2, "0")}</span>
                      <span>
                        <span className="cat-title" role="heading" aria-level={3}>{k.nama.trim()}</span>
                        {k.keterangan?.trim() && <span className="cat-text">{k.keterangan.trim()}</span>}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {s.agenda.length > 0 && (
          <section id="timeline" className="section">
            <div className="shell sec">
              <Kepala label="Timeline" judul="Schedule" />
              <Jadwal agenda={s.agenda} />
            </div>
          </section>
        )}

        {s.paket.length > 0 && (
          <section id="fees" className="section section-alt">
            <div className="shell sec">
              <Kepala label="Fees" judul="Registration fees" />
              <div className="fees">
                {s.paket.map((p) => (
                  <div key={p.id} className="fee">
                    <p className="fee-name">{p.nama}</p>
                    {p.harga > 0 && (
                      <p className="price">
                        <span className="price-cur">{p.asal === "indonesian" ? "IDR" : "USD"}</span>
                        <span className="price-num" style={{ fontSize: 32 }}>{p.harga.toLocaleString(p.asal === "indonesian" ? "id-ID" : "en-US")}</span>
                      </p>
                    )}
                    <ul className="fee-benefits">{(p.manfaat ?? []).map((m, i) => <li key={i}>{m}</li>)}</ul>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {s.awards.length > 0 && (
          <section id="awards" className="section">
            <div className="shell sec">
              <Kepala label="Awards" judul="Recognition" />
              <ul className="awards">
                {s.awards.map((a, i) => <li key={i}><strong>{a.nama}</strong><span>{a.keterangan}</span></li>)}
              </ul>
            </div>
          </section>
        )}

        {s.adaFoto && (
          <section id="gallery" className="section section-alt">
            <div className="shell">
              <Kepala label="Gallery" judul="Moments" />
              <div data-iysa-dokumentasi={s.akronim.toLowerCase()} data-iysa-bahasa="en" style={{ marginTop: 32 }} />
            </div>
          </section>
        )}

        {s.edisi.length > 0 && (
          <section id="editions" className="section">
            <div className="shell sec">
              <Kepala label="Editions" judul="Previous editions" />
              <ul className="awards">
                {s.edisi.map((e) => (
                  <li key={e.tahun}><strong>{e.tahun}</strong><span>{[e.nama, e.mulai && rentang(e.mulai, e.selesai), e.lokasi].filter(Boolean).join(" · ")}</span></li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {s.dipin && (
          <section id="registration" className="section" data-iysa-tampil="dibuka">
            <div className="shell narrow">
              <Kepala label="Registration" judul="Register your team" />
              <div data-iysa-daftar={s.akronim.toLowerCase()} data-iysa-bahasa="en" className="form-wrap" style={{ marginTop: 32 }} />
            </div>
          </section>
        )}

        <section id="contact" className="section">
          <div className="shell sec">
            <Kepala label="Contact" judul="Questions" ket="The IYSA committee answers on WhatsApp and email." />
            <ul className="contact">
              {[["WhatsApp", `+${wa}`, `https://wa.me/${wa}`], ["Email", surel, `mailto:${surel}`], ["Instagram", "@iysa_official", "https://www.instagram.com/iysa_official/"]].map(([k, v, h]) => (
                <li key={k}><a href={h}><span className="label">{k}</span><span>{v}</span><span className="go" aria-hidden>↗</span></a></li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="shell">
          <p className="footer-name">{judul}</p>
          <p className="footer-org">
            Affiliated with <a href="https://iysa.or.id">{s.lembaga?.nama ?? "Indonesian Young Scientist Association"}</a>
          </p>
          <p className="footer-bottom">© {new Date().getFullYear()} Indonesian Young Scientist Association</p>
        </div>
      </footer>

      {s.dipin && (
        <>
          {/* Pemuat dasbor membaca atributnya lewat document.currentScript: harus <script> biasa. */}
          <script src={`${EMBED}/kurasi.js`} data-iysa-kurasi={s.akronim.toLowerCase()} defer />
          <script src={`${EMBED}/panduan.js`} defer />
          <script src={`${EMBED}/status.js`} data-iysa-seri={s.akronim} defer />
          <script src={`${EMBED}/daftar.js`} defer />
          {s.adaFoto && <script src={`${EMBED}/dokumentasi.js`} defer />}
        </>
      )}
    </>
  );
}
