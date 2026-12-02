/**
 * Titik fokus wajah foto latar etalase edisi -> src/content/generated/fokus-foto.json
 * (dibaca src/lib/fokus-foto.ts). Jalankan ulang bila foto dokumentasi di dasbor berganti.
 *
 * Butuh peramban: jalankan di container Playwright (host tanpa pustaka Chromium):
 *   docker run --rm --network host -v "$PWD:/w" -w /w mcr.microsoft.com/playwright:v1.59.0-noble \
 *     sh -c "npm i --no-save playwright@1.59.0 >/dev/null && node scripts/fokus-wajah.cjs"
 * Pendeteksi: MediaPipe BlazeFace (jarak pendek) per petak 2x2 supaya wajah kecil ikut.
 * Foto tanpa wajah terdeteksi (panggung jauh) tidak masuk; isi manual dengan
 * "sumber": "manual" di JSON — isian manual tidak ditimpa saat skrip dijalankan ulang.
 */
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  // Daftar foto: semua `foto` + `foto_seri` dari API publik _seri.
  const seri = (await (await fetch('https://api-dashboard.iysa.or.id/api/public/v1/_seri')).json()).data.seri;
  const urls = [...new Set(seri.flatMap((x) => [x.foto, x.foto_seri]).filter(Boolean))];
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ type: 'module', content: `
    import { FilesetResolver, FaceDetector } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
    const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    window.det = await FaceDetector.createFromOptions(vision, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate: 'CPU' }, minDetectionConfidence: 0.45, runningMode: 'IMAGE' });
    window.siap = true;` });
  await p.waitForFunction(() => window.siap, null, { timeout: 120000 });
  const hasil = {};
  for (const u of urls) {
    try {
      const r = await fetch(u + '?w=960'); const buf = Buffer.from(await r.arrayBuffer());
      const ct = r.headers.get('content-type') || 'image/webp';
      const out = await p.evaluate(async ([data]) => {
        const img = new Image(); img.src = data; await img.decode();
        const W = img.naturalWidth, H = img.naturalHeight;
        // deteksi di beberapa potongan (petak 2x2 + utuh) supaya wajah kecil ikut tertangkap
        const kotak = [];
        const tiles = [[0,0,1,1]];
        for (const [cx,cy] of [[0,0],[0.5,0],[0,0.5],[0.5,0.5],[0.25,0.25]]) tiles.push([cx,cy,0.5,0.5]);
        for (const [tx,ty,tw,th] of tiles) {
          const c = document.createElement('canvas'); c.width = Math.round(W*tw*(tw<1?2:1)); c.height = Math.round(H*th*(th<1?2:1));
          c.getContext('2d').drawImage(img, tx*W, ty*H, tw*W, th*H, 0, 0, c.width, c.height);
          const res = window.det.detect(c);
          for (const d of res.detections) {
            const bb = d.boundingBox; const s = c.width / (tw*W);
            kotak.push({ x: (tx*W + bb.originX/s)/W, y: (ty*H + bb.originY/s)/H, w: bb.width/s/W, h: bb.height/s/H, sk: d.categories[0].score });
          }
        }
        return { W, H, kotak };
      }, [`data:${ct};base64,${buf.toString('base64')}`]);
      // gabung kotak tumpang tindih
      const k = [];
      for (const a of out.kotak.sort((a,b)=>b.sk-a.sk)) {
        if (!k.some(b => Math.abs((a.x+a.w/2)-(b.x+b.w/2)) < Math.max(a.w,b.w)*0.6 && Math.abs((a.y+a.h/2)-(b.y+b.h/2)) < Math.max(a.h,b.h)*0.6)) k.push(a);
      }
      hasil[u] = { W: out.W, H: out.H, wajah: k.map(a => ({ x: +a.x.toFixed(3), y: +a.y.toFixed(3), w: +a.w.toFixed(3), h: +a.h.toFixed(3), sk: +a.sk.toFixed(2) })) };
      process.stdout.write(`${k.length} `);
    } catch (e) { hasil[u] = { galat: String(e).slice(0, 80) }; process.stdout.write('x '); }
  }
  // Titik fokus: wajah terbesar + wajah sekitarnya (<= 0,25 lebar), rata-rata berbobot luas x skor.
  const KELUAR = process.argv[2] || 'src/content/generated/fokus-foto.json';
  const lama = fs.existsSync(KELUAR) ? JSON.parse(fs.readFileSync(KELUAR, 'utf8')) : {};
  const out = {};
  for (const [u, r] of Object.entries(hasil)) {
    const k = (u.match(/\/media\/(.+)$/) || [])[1] || u;
    if (lama[k] && lama[k].sumber === 'manual') { out[k] = lama[k]; continue; } // isian manual dipertahankan
    const w = (r.wajah || []).sort((a, b) => b.w * b.h * b.sk - a.w * a.h * a.sk);
    if (!w.length) continue;
    const j = w[0], cx = j.x + j.w / 2;
    const g = w.filter((a) => Math.abs(a.x + a.w / 2 - cx) <= 0.25 && a.w * a.h >= 0.25 * j.w * j.h);
    const tb = g.reduce((s, a) => s + a.w * a.h * a.sk, 0);
    const rata = (f) => +(g.reduce((s, a) => s + f(a) * a.w * a.h * a.sk, 0) / tb).toFixed(3);
    out[k] = { x: rata((a) => a.x + a.w / 2), y: rata((a) => a.y + a.h / 2), sumber: `wajah:${g.length}` };
  }
  fs.writeFileSync(KELUAR, JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 1) + '\n');
  console.log(`\n${Object.keys(out).length} dari ${urls.length} foto bertitik fokus -> ${KELUAR}`);
  await b.close();
})();
