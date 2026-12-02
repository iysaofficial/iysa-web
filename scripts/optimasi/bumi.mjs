import sharp from "sharp";
const d = "public/media/bumi/";
const tugas = [
  ["earth_atmos_2048.jpg", "siang-2048.webp", 2048, 80], ["earth_atmos_2048.jpg", "siang-1024.webp", 1024, 80],
  ["earth_lights_2048.png", "malam-2048.webp", 2048, 75], ["earth_lights_2048.png", "malam-1024.webp", 1024, 75],
  ["earth_clouds_1024.png", "awan-1024.webp", 1024, 70], ["earth_normal_2048.jpg", "normal-1024.webp", 1024, 82],
];
for (const [a, b, w, q] of tugas) {
  const info = await sharp(d + a).resize({ width: w }).webp({ quality: q, effort: 6 }).toFile(d + b);
  console.log(b, Math.round(info.size / 1024) + " KB");
}
