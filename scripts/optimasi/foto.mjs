/**
 * Encode ulang foto WebP di public/media (sekali jalan, aman diulang):
 * lebar maksimal per folder, kualitas 72. Berkas hanya ditimpa bila hasilnya
 * ≥10% lebih kecil. Jalankan: node scripts/optimasi/foto.mjs
 */
import sharp from "sharp";
import { readdir, stat, writeFile } from "node:fs/promises";
const FOLDER = { allimg: 600, team: 600, poster: 640, newsletter: 640, "national-affiliation": 480, "international-affiliation": 480, "logo-afiliasi": 400 };
let hemat = 0;
for (const [folder, lebar] of Object.entries(FOLDER)) {
  const d = `public/media/${folder}/`;
  for (const f of await readdir(d).catch(() => [])) {
    if (!/\.webp$/i.test(f)) continue;
    const lama = (await stat(d + f)).size;
    const buf = await sharp(d + f).resize({ width: lebar, withoutEnlargement: true }).webp({ quality: 72, effort: 6 }).toBuffer();
    if (buf.length < lama * 0.9) {
      await writeFile(d + f, buf);
      hemat += lama - buf.length;
    }
  }
}
console.log("hemat", Math.round(hemat / 1024), "KB");
