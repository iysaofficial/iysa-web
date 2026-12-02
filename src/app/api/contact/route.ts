import { rateLimited, clientKey } from "@/lib/ratelimit";
import { BATAS, cariTopik, polaSurel, polaTelepon } from "@/content/kontak-topik";
import { kirimSurelKontak, penyediaSurel } from "./kirim-surel";

/**
 * POST /api/contact — formulir halaman Kontak (dirombak 2026-12-02).
 *
 * Respons:
 *   200 { ok: true }
 *   400 { error, fields: string[] }   isian wajib kosong/tidak sah
 *   429 { error }                     terlalu sering (5 / 10 menit / IP)
 *   503 { error }                     penyedia surel belum diset
 *   502 { error }                     penyedia menolak / jaringan
 *
 * Perlindungan spam (tanpa layanan pihak ketiga):
 *   - kolom jebakan `website` (tak terlihat manusia);
 *   - `lama` = milidetik sejak formulir tampil; < 2,5 dtk = bukan manusia;
 *   - pesan berisi > 4 tautan ditolak;
 *   - pembatas laju per IP (lib/ratelimit).
 * Bot yang tertangkap jebakan/waktu dijawab 200 PALSU — bot tidak belajar
 * bahwa ia ketahuan, dan tidak ada surel yang terkirim.
 */

const LABEL_ISIAN: Record<string, string> = {
  topik: "Topik",
  nama: "Nama",
  surel: "Surel",
  telepon: "WhatsApp/telepon",
  lembaga: "Sekolah/institusi",
  ajang: "Ajang & tahun",
  tim: "Tim / ketua / username",
  perihal: "Perihal",
};

const lolosHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: Request) {
  if (rateLimited(`contact:${clientKey(req)}`)) {
    return Response.json({ error: "terlalu sering" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return Response.json({ error: "badan permintaan bukan JSON" }, { status: 400 });
  }

  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

  /* Nama isian lama (name/email/subject/message) tetap diterima — tab yang
     dibuka sebelum situs diperbarui masih mengirim bentuk lama. */
  const topik = cariTopik(body.topic) ?? (body.topic === undefined ? cariTopik("other") : undefined);
  const nama = str(body.name, BATAS.nama);
  const surel = str(body.email, BATAS.surel);
  const telepon = str(body.phone, BATAS.telepon);
  const lembaga = str(body.institution, BATAS.lembaga);
  const ajang = str(body.event, BATAS.ajang);
  const tim = str(body.team, BATAS.tim);
  const perihal = str(body.subject, BATAS.perihal);
  const pesan = str(body.message, BATAS.pesan);

  const bad: string[] = [];
  if (!topik) bad.push("topic");
  if (!nama) bad.push("name");
  if (!polaSurel.test(surel)) bad.push("email");
  if (telepon && !polaTelepon.test(telepon)) bad.push("phone");
  if (topik?.ajang && !ajang) bad.push("event");
  if (topik?.lembaga && !lembaga) bad.push("institution");
  if (pesan.length < BATAS.pesanMin) bad.push("message");
  if ((pesan.match(/https?:\/\//gi) ?? []).length > 4) bad.push("message");
  if (bad.length) return Response.json({ error: "tidak lengkap", fields: [...new Set(bad)] }, { status: 400 });

  // Jebakan: diisi bot, atau formulir dikirim terlalu cepat untuk diketik manusia.
  const lama = typeof body.lama === "number" ? body.lama : Number(body.lama);
  if (str(body.website, 100) || (Number.isFinite(lama) && lama < 2500)) {
    return Response.json({ ok: true });
  }

  if (!penyediaSurel()) {
    console.error("[contact] BREVO_API_KEY / RESEND_API_KEY belum diset — pesan tidak terkirim");
    return Response.json({ error: "layanan surel belum dikonfigurasi" }, { status: 503 });
  }

  const bahasa = body.locale === "en" ? "en" : "id";
  const labelTopik = topik!.label.id;
  const baris: [string, string][] = [
    ["topik", labelTopik],
    ["nama", nama],
    ["surel", surel],
    ["telepon", telepon],
    ["lembaga", lembaga],
    ["ajang", ajang],
    ["tim", tim],
    ["perihal", perihal],
  ];
  const terisi = baris.filter(([, v]) => v);
  const ringkasPesan = pesan.replace(/\s+/g, " ").slice(0, 60);
  const subjek = `[Situs IYSA · ${labelTopik}] ${perihal || ringkasPesan}${ajang ? ` — ${ajang}` : ""}`.replace(/[\r\n]+/g, " ");
  const waktu = new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "full", timeStyle: "short" });

  const teks = [
    ...terisi.map(([k, v]) => `${LABEL_ISIAN[k].padEnd(24)}: ${v}`),
    "",
    "Pesan:",
    pesan,
    "",
    "—",
    `Dikirim dari formulir kontak situs IYSA (${bahasa.toUpperCase()}), ${waktu} WIB.`,
    "Balas surel ini untuk menjawab pengirim langsung.",
  ].join("\n");

  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#0e1726;font-size:14px;line-height:1.55">
<table cellpadding="6" style="border-collapse:collapse;margin-bottom:16px">${terisi
    .map(([k, v]) => `<tr><td style="color:#4a5568;vertical-align:top;white-space:nowrap">${lolosHtml(LABEL_ISIAN[k])}</td><td><strong>${lolosHtml(v)}</strong></td></tr>`)
    .join("")}</table>
<div style="border-left:3px solid #1f5fae;padding:4px 0 4px 14px;white-space:pre-wrap">${lolosHtml(pesan)}</div>
<p style="color:#6b7687;font-size:12px;margin-top:20px">Dikirim dari formulir kontak situs IYSA (${bahasa.toUpperCase()}), ${lolosHtml(waktu)} WIB. Balas surel ini untuk menjawab pengirim langsung.</p>
</body></html>`;

  const hasil = await kirimSurelKontak({ subjek, teks, html, balasKe: { email: surel, nama } });

  if (!hasil.ok) {
    console.error(`[contact] gagal (${hasil.alasan}): ${hasil.detail ?? ""}`);
    return Response.json({ error: "gagal mengirim" }, { status: hasil.alasan === "belum-diset" ? 503 : 502 });
  }

  console.info(`[contact] terkirim lewat ${hasil.penyedia}${hasil.id ? ` (${hasil.id})` : ""} · topik ${topik!.nilai}`);
  return Response.json({ ok: true });
}

