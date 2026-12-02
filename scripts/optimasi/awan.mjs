import sharp from "sharp";
const [masuk] = process.argv.slice(2);
const m = await sharp(masuk).metadata();
const sumber = m.hasAlpha ? sharp(masuk).extractChannel("alpha") : sharp(masuk).greyscale();
const info = await sumber.webp({ quality: 70, effort: 6 }).toFile("public/media/bumi/awan-1024.webp");
console.log("awan", m.hasAlpha, Math.round(info.size / 1024), "KB");
