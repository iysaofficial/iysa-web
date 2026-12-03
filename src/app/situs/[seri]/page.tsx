import type { Metadata } from "next";
import { ambilSitus, kunciSeri, posterBaru, type Agenda, type Situs } from "@/lib/situs-afiliasi";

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
    openGraph: { type: "website", siteName: s.akronim, title: `${s.akronim} ${s.tahun}`, description, images: posterBaru(s.banner) ? [s.banner!] : undefined },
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
    ["about", "About"],
    s.kategori.length > 0 && ["categories", "Categories"],
    s.agenda.length > 0 && ["timeline", "Timeline"],
    s.paket.length > 0 && ["fees", "Fees"],
    s.awards.length > 0 && ["awards", "Awards"],
    s.pemenang.length > 0 && ["winners", "Winners"],
    s.adaFoto && ["gallery", "Gallery"],
    s.edisi.length > 0 && ["editions", "Editions"],
  ].filter(Boolean) as [string, string][];
  /* Baris menu desktop muat ±6 pilihan; sisanya tetap ada di menu ponsel. */
  const navDesktop = nav.length > 6 ? nav.filter(([h]) => h !== "fees" && h !== "awards") : nav;
  /* Seksi putih dan hitam berselang seperti NSPC, apa pun yang kosong di
     dasbor. Galeri dan formulir (embed dasbor) selalu di bidang putih. */
  const bidang: Record<string, string> = {};
  let gelap = true;
  for (const [id] of nav) {
    gelap = !gelap && id !== "gallery";
    bidang[id] = gelap ? "section gelap" : "section";
  }
  const wa = (s.whatsapp || WA).replace(/\D/g, "");
  const surel = s.surel || SUREL;
  /* Tahun dicetak miring sesudah nama, kecuali nama edisinya sudah memuatnya. */
  const judul = s.nama;
  const poster = posterBaru(s.banner);
  const tahunJudul = s.nama.includes(s.tahun) ? "" : s.tahun;
  const penyelenggara = s.lembaga?.nama ?? "Indonesian Young Scientist Association";
  const logoLembaga = [...(s.lembaga?.logo ? [{ nama: s.lembaga.nama, logo: s.lembaga.logo }] : []), ...s.mitra];
  const panduan = s.dipin && (
    <>
      <button type="button" data-iysa-panduan={s.akronim} data-iysa-tampil="guidebook">Guidebook {s.tahun}</button>
      <span className="butir" data-iysa-tampil="tanpa-guidebook">Guidebook {s.tahun} <small>Soon</small></span>
      {s.tnc && <button type="button" data-iysa-panduan={s.akronim} data-iysa-panduan-jenis="tnc">Terms &amp; Conditions</button>}
    </>
  );

  return (
    <>
      <header className="header gelap">
        <div className="shell header-row">
          <a href="#top" className="brand" aria-label={`${s.akronim} home`}>
            {s.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logo} alt={s.akronim} className="brand-event-logo" />
            ) : (
              <span className="brand-text"><strong>{s.akronim}</strong></span>
            )}
          </a>
          <nav className="nav" aria-label="Main">
            {panduan && <details className="turun" name="menu"><summary>Guidebook</summary><div className="turun-isi">{panduan}</div></details>}
            {navDesktop.map(([h, l]) => <a key={h} href={`#${h}`}>{l}</a>)}
            <a href="#contact">Contact</a>
          </nav>
          <div className="header-cta">
            {s.dipin && <a href="#registration" className="btn btn-primary btn-sm" data-iysa-tampil="dibuka">Register now</a>}
            <span className="btn btn-mati btn-sm hide-sm" aria-disabled="true" data-iysa-tampil={s.dipin ? "ditutup" : undefined}>{tutup}</span>
            <details className="mnav">
              <summary aria-label="Menu">
                <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M0 1h18M0 7h18M0 13h18" /></svg>
              </summary>
              <div className="turun-isi">
                {panduan}
                {nav.map(([h, l]) => <a key={h} href={`#${h}`}>{l}</a>)}
                <a href="#contact">Contact</a>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero gelap">
          <div className="shell">
            <div className="hero-top">
              <p className="label">{penyelenggara}</p>
              <p className="label">{s.tahun && `${s.tahun} edition`}</p>
            </div>
            <div className="hero-main">
              <div>
                <h1 className={`hero-title ${judul.length > 44 ? "panjang" : ""}`}>{judul} {tahunJudul && <em>{tahunJudul}</em>}</h1>
                <p className="hero-lead">An event affiliated with the Indonesian Young Scientist Association (IYSA).</p>
                <div className="hero-cta">
                  {s.dipin && <a href="#registration" className="btn btn-primary" data-iysa-tampil="dibuka">Register now</a>}
                  <span className="btn btn-mati" aria-disabled="true" data-iysa-tampil={s.dipin ? "ditutup" : undefined}>{tutup}</span>
                  {s.dipin && (
                    <button type="button" className="btn btn-line" data-iysa-panduan={s.akronim} data-iysa-tampil="guidebook">Guidebook</button>
                  )}
                  {s.kategori.length > 0
                    ? <a href="#categories" className="btn btn-line">See categories</a>
                    : s.tnc && <button type="button" className="btn btn-line" data-iysa-panduan={s.akronim} data-iysa-panduan-jenis="tnc">Terms &amp; Conditions</button>}
                </div>
              </div>
              <dl className="spec">
                {s.mulai && <div className="spec-row"><dt>Date</dt><dd>{rentang(s.mulai, s.selesai)}</dd></div>}
                {s.tutup && <div className="spec-row"><dt>Register by</dt><dd>{tgl(s.tutup)}</dd></div>}
                {s.jenjang.length > 0 && <div className="spec-row"><dt>Participants</dt><dd>{s.jenjang.map((j) => JENJANG[j] ?? j).join(", ")}</dd></div>}
                {s.kategori.length > 0 && <div className="spec-row"><dt>Categories</dt><dd>{s.kategori.length} fields</dd></div>}
                {MODA[s.moda] && <div className="spec-row"><dt>Format</dt><dd>{MODA[s.moda]}</dd></div>}
                {s.lokasi && <div className="spec-row"><dt>Venue</dt><dd>{s.lokasi}</dd></div>}
                <div className="spec-row"><dt>Affiliation</dt><dd>{penyelenggara}</dd></div>
                <div className="spec-status">
                  {s.dipin && <p className="status open" data-iysa-tampil="dibuka">Registration is open</p>}
                  <p className="status soon" data-iysa-tampil={s.dipin ? "ditutup" : undefined}>{tutup}</p>
                  {sisa !== null && <p className="countdown" data-iysa-tampil="dibuka"><b>{sisa}</b><span>day{sisa === 1 ? "" : "s"} until the registration deadline</span></p>}
                </div>
              </dl>
            </div>
          </div>
        </section>

        {logoLembaga.length > 0 && (
          <section className="penyelenggara">
            <div className="shell">
              <p className="label">Affiliated with</p>
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {logoLembaga.map((l) => <img key={l.logo} src={l.logo} alt={l.nama} />)}
              </div>
            </div>
          </section>
        )}

        <section id="about" className={bidang.about}>
          <div className="shell sec">
            <Kepala label="About" judul="The competition" />
            <div>
              <div className="about">
                <p className="about-lead">{s.latar[0] ?? `${tahunSekali(s)} (${s.akronim}) is an event affiliated with the Indonesian Young Scientist Association (IYSA).`}</p>
                {s.latar.slice(1).map((p, i) => <p key={i}>{p}</p>)}
              </div>
              {s.tujuan.length > 0 && (
                <>
                  <p className="label sub">Objectives</p>
                  <ol className="objectives">{s.tujuan.map((o, i) => <li key={i}><p>{o}</p></li>)}</ol>
                </>
              )}
              {poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`${poster}${poster.includes("/media/") ? "?w=1280" : ""}`} alt={`${tahunSekali(s)} poster`} className="poster" loading="lazy" />
              )}
            </div>
          </div>
        </section>

        {s.kategori.length > 0 && (
          <section id="categories" className={bidang.categories}>
            <div className="shell sec">
              <Kepala label="Categories" judul={`${s.kategori.length} fields`} />
              <ul className="cats">
                {s.kategori.map((k, i) => (
                  <li key={k.id} className="cat open">
                    <div className="cat-row">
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
          <section id="timeline" className={bidang.timeline}>
            <div className="shell sec">
              <Kepala label="Timeline" judul="Schedule" />
              <Jadwal agenda={s.agenda} />
            </div>
          </section>
        )}

        {s.paket.length > 0 && (
          <section id="fees" className={bidang.fees}>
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
          <section id="awards" className={bidang.awards}>
            <div className="shell sec">
              <Kepala label="Awards" judul="Recognition" />
              <ul className="awards">
                {s.awards.map((a, i) => <li key={i}><strong>{a.nama}</strong><span>{a.keterangan}</span></li>)}
              </ul>
            </div>
          </section>
        )}

        {s.pemenang.length > 0 && (
          <section id="winners" className={bidang.winners}>
            <div className="shell sec">
              <Kepala label="Results" judul="List of winners" />
              <ul className="awards pemenang">
                {s.pemenang.map((p) => (
                  <li key={p.tahun}>
                    <strong>{p.tahun}</strong>
                    <ul>{p.dokumen.map((d) => <li key={d.id} style={{ display: "block", padding: 0, border: 0 }}><a href={d.url} target="_blank" rel="noreferrer">{[d.judul, MODA[d.moda]].filter(Boolean).join(" · ")}</a></li>)}</ul>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {s.adaFoto && (
          <section id="gallery" className={bidang.gallery}>
            <div className="shell">
              <Kepala label="Gallery" judul="Moments" />
              <div data-iysa-dokumentasi={s.akronim.toLowerCase()} data-iysa-bahasa="en" style={{ marginTop: 32 }} />
            </div>
          </section>
        )}

        {s.edisi.length > 0 && (
          <section id="editions" className={bidang.editions}>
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

        <section className="pita">
          <div className="shell">
            <p className="label">Registration</p>
            {s.dipin && <h2 data-iysa-tampil="dibuka">{s.tutup >= kini ? `Register before ${tgl(s.tutup)}` : `${s.akronim} ${s.tahun} registration is open`}</h2>}
            <h2 data-iysa-tampil={s.dipin ? "ditutup" : undefined}>{tutup.replace("Registration", `${s.akronim} ${s.tahun} registration`)}</h2>
            <p className="note">The schedule, guidebook and registration form are published on this site. Questions are answered by the IYSA committee.</p>
            <div className="hero-cta">
              {s.dipin && <a href="#registration" className="btn btn-primary" data-iysa-tampil="dibuka">Register now</a>}
              <a href={`https://wa.me/${wa}`} className="btn btn-line">Contact us</a>
              <a href={`mailto:${surel}`} className="btn btn-line">Send an email</a>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="footer gelap">
        <div className="shell">
          <div className="footer-grid">
            <div>
              <p className="footer-name">{judul}</p>
              <p className="footer-org">Affiliated with {penyelenggara}.</p>
            </div>
            <nav className="footer-col" aria-label="Links">
              <p className="label">Links</p>
              {nav.slice(0, 5).map(([h, l]) => <a key={h} href={`#${h}`}>{l}</a>)}
              <a href="https://iysa.or.id">IYSA website</a>
            </nav>
            <div className="footer-col">
              <p className="label">Contact</p>
              <a href={`mailto:${surel}`}>{surel}</a>
              <a href={`https://wa.me/${wa}`}>+{wa}</a>
            </div>
            <div className="footer-col">
              <p className="label">Follow</p>
              <a href="https://www.instagram.com/iysa_official/">Instagram</a>
              <a href="https://www.linkedin.com/company/indonesian-young-scientist-association-iysa/">LinkedIn</a>
            </div>
          </div>
          <p className="footer-bottom">© {new Date().getFullYear()} {s.akronim} · Indonesian Young Scientist Association</p>
        </div>
      </footer>

      {/* Menu <details> menutup setelah pilihan diklik, klik di luar, atau Esc. */}
      <script dangerouslySetInnerHTML={{ __html: "(function(){function t(x){document.querySelectorAll('.header details[open]').forEach(function(d){if(d!==x)d.removeAttribute('open')})}document.addEventListener('click',function(e){var d=e.target.closest&&e.target.closest('.header details');t(d&&!e.target.closest('.turun-isi')?d:null)});document.addEventListener('keydown',function(e){if(e.key==='Escape')t(null)})})()" }} />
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
