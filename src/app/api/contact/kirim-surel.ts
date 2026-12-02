import { org } from "@/content/org";

/**
 * Pengirim surel KHUSUS formulir kontak (2026-12-02).
 *
 * ── Kenapa tidak memakai lib/mail.ts ───────────────────────────────────
 * lib/mail.ts hanya mengenal Resend dan WAJIB `MAIL_TO`. Di Vercel kedua
 * variabel itu tidak pernah diisi (`vercel env ls` kosong, halaman /status
 * produksi: "Surel (Resend) belum diset"), jadi SETIAP pesan dari formulir
 * kontak dijawab 503 dan pengunjung hanya melihat "Gagal mengirim".
 *
 * Di sini:
 *  - Brevo didahulukan (`BREVO_API_KEY`): akun yang sama dengan surel sistem
 *    dasbor, pengirim `noreply@iysa.or.id` sudah terverifikasi di sana.
 *    Resend (`RESEND_API_KEY`) tetap jalan sebagai cadangan.
 *  - Penerima bawaan = surel resmi organisasi (org.email) bila `MAIL_TO`
 *    kosong — penerima "normal" formulir ini, bukan alamat tebakan.
 * lib/mail.ts sengaja tidak diubah: ia dipakai juga oleh langganan
 * newsletter dan halaman /status.
 */

export type HasilKirim =
  | { ok: true; penyedia: "brevo" | "resend"; id?: string }
  | { ok: false; alasan: "belum-diset" | "ditolak" | "jaringan"; detail?: string };

export function penyediaSurel(): "brevo" | "resend" | null {
  if (process.env.BREVO_API_KEY) return "brevo";
  if (process.env.RESEND_API_KEY) return "resend";
  return null;
}

export const penerimaKontak = () => process.env.CONTACT_MAIL_TO || process.env.MAIL_TO || org.email;

/** "Nama <alamat>" atau "alamat" → { name, email }. */
function uraiPengirim(s: string): { name: string; email: string } {
  const m = s.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1] || "IYSA", email: m[2] } : { name: "IYSA", email: s.trim() };
}

export async function kirimSurelKontak(input: {
  subjek: string;
  teks: string;
  html: string;
  balasKe: { email: string; nama: string };
}): Promise<HasilKirim> {
  const penyedia = penyediaSurel();
  if (!penyedia) return { ok: false, alasan: "belum-diset" };
  const ke = penerimaKontak();

  try {
    if (penyedia === "brevo") {
      const dari = uraiPengirim(process.env.CONTACT_MAIL_FROM || process.env.MAIL_FROM || "Situs IYSA <noreply@iysa.or.id>");
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY!, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender: dari,
          to: [{ email: ke }],
          replyTo: { email: input.balasKe.email, name: input.balasKe.nama },
          subject: input.subjek,
          textContent: input.teks,
          htmlContent: input.html,
          tags: ["formulir-kontak-situs"],
        }),
        signal: AbortSignal.timeout(10000),
      });
      const isi = await res.text();
      if (!res.ok) return { ok: false, alasan: "ditolak", detail: `${res.status} ${isi}`.slice(0, 300) };
      let id: string | undefined;
      try { id = (JSON.parse(isi) as { messageId?: string }).messageId; } catch { /* abaikan */ }
      return { ok: true, penyedia, id };
    }

    const dari = process.env.CONTACT_MAIL_FROM || process.env.MAIL_FROM || "IYSA <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: dari,
        to: [ke],
        subject: input.subjek,
        text: input.teks,
        html: input.html,
        reply_to: `${input.balasKe.nama.replace(/[<>"]/g, "")} <${input.balasKe.email}>`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const isi = await res.text();
    if (!res.ok) return { ok: false, alasan: "ditolak", detail: `${res.status} ${isi}`.slice(0, 300) };
    let id: string | undefined;
    try { id = (JSON.parse(isi) as { id?: string }).id; } catch { /* abaikan */ }
    return { ok: true, penyedia, id };
  } catch (err) {
    return { ok: false, alasan: "jaringan", detail: (err as Error).message };
  }
}
