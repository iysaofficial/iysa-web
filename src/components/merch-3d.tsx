"use client";

import { useEffect, useRef, useState } from "react";
import type * as T3 from "three";

/**
 * Pratinjau 3D merchandise di situs resmi (2026-12-01) — data `mockup` yang
 * sama dengan dasbor (Divisi Publikasi mengatur sablon & posisinya di menu
 * Merch), dirender dengan cara yang sama dengan `PratinjauMerch3D` dasbor:
 *
 *  - kaos: sablon depan/belakang ditempel sebagai decal di model kaos
 *    (threejs-t-shirt, MIT), putih kertas dijadikan transparan;
 *  - tumbler: desain dilukis di UV botol termos (UmangRank, CC BY 4.0),
 *    `penuh` = melingkar seluruh badan.
 *  Model & lisensinya di public/merch-3d/.
 *
 * Tambahan untuk situs: satu putaran perkenalan saat model siap (sablon
 * belakang langsung terlihat), lalu berhenti di depan; seret untuk memutar,
 * tombol sudut, putar otomatis. three.js dimuat malas di dalam efek, jadi
 * tidak ikut bundel halaman.
 */
export type CetakKaos = { cx: number; cy: number; w: number; h: number };
export type MockupMerch = {
  jenis: "kaos" | "tumbler";
  depan_url?: string | null;
  belakang_url?: string | null;
  tekstur_url?: string | null;
  cetak_depan?: CetakKaos | null;
  cetak_belakang?: CetakKaos | null;
  penuh?: boolean;
  warna_kain?: string | null;
};

export const ada3D = (m: MockupMerch | null | undefined): m is MockupMerch =>
  !!m && (m.jenis === "tumbler" ? !!m.tekstur_url : !!(m.depan_url || m.belakang_url));

const DASAR = "/merch-3d/";
const KAOS = { W: 0.4, leherDepan: 0.214, leherBelakang: 0.255 };
const CETAK_BAWAAN = { depan: { cx: 0.5, cy: 0.3, w: 0.46, h: 0.25 }, belakang: { cx: 0.5, cy: 0.58, w: 0.7, h: 0.8 } };
const SUDUT = { depan: 0, samping: Math.PI / 2.6, belakang: Math.PI } as const;
type Sudut = keyof typeof SUDUT;

const muatGambar = (src: string) =>
  new Promise<HTMLImageElement>((ok, gagal) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => gagal(new Error(src));
    i.src = src;
  });

export function Merch3D({ mockup, label }: { mockup: MockupMerch; label: { depan: string; samping: string; belakang: string; putar: string; memuat: string; gagal: string; seret: string } }) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const kendali = useRef<{ keSudut: (s: Sudut) => void; putar: (v: boolean) => void } | null>(null);
  const [status, setStatus] = useState<"muat" | "siap" | "gagal">("muat");
  const [sudut, setSudut] = useState<Sudut | null>("depan");
  const [putar, setPutar] = useState(false);
  const kunci = JSON.stringify(mockup);

  useEffect(() => {
    const canvas = kanvas.current!;
    let hidup = true;
    let raf = 0;
    let bersih = () => {};

    (async () => {
      const [THREE, { OrbitControls }, { RoomEnvironment }, { GLTFLoader }, { DecalGeometry }] = await Promise.all([
        import("three"),
        import("three/examples/jsm/controls/OrbitControls.js"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
        import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/geometries/DecalGeometry.js"),
      ]);
      if (!hidup) return;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 0.95;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.45;
      const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 500);
      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.autoRotateSpeed = 2.2;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa3b8, 0.35));
      const sun = new THREE.DirectionalLight(0xffffff, 1.5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 6;
      sun.shadow.bias = -0.0005;
      scene.add(sun, sun.target);
      const rim = new THREE.DirectionalLight(0xeef1ff, 1.8);
      scene.add(rim);
      const lantai = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.16 }));
      lantai.rotation.x = -Math.PI / 2;
      lantai.receiveShadow = true;
      scene.add(lantai);

      const muatModel = (nama: "kaos" | "botol") => new GLTFLoader().loadAsync(`${DASAR}${nama}.glb`).then((g) => g.scene);

      /* Putih kertas → transparan, supaya sablon menyatu dengan kain. */
      const kunciPutih = (img: HTMLImageElement) => {
        const cv = document.createElement("canvas");
        cv.width = img.width;
        cv.height = img.height;
        const ctx = cv.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, cv.width, cv.height);
        const p = d.data;
        for (let i = 0; i < p.length; i += 4) {
          const a = 1 - Math.min(p[i], p[i + 1], p[i + 2]) / 255;
          if (p[i + 3] < 250) continue;
          if (a < 0.03) { p[i + 3] = 0; continue; }
          for (let c = 0; c < 3; c++) p[i + c] = Math.max(0, Math.min(255, (p[i + c] - 255 * (1 - a)) / a));
          p[i + 3] = Math.round(a * 255);
        }
        ctx.putImageData(d, 0, 0);
        const t = new THREE.CanvasTexture(cv);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return t;
      };

      const decal = (mesh: T3.Mesh, c: CetakKaos, sisi: "depan" | "belakang", tex: T3.Texture) => {
        const depan = sisi === "depan";
        const x = (depan ? 1 : -1) * (c.cx - 0.5) * KAOS.W;
        const y = (depan ? KAOS.leherDepan : KAOS.leherBelakang) - c.cy * KAOS.W;
        const ray = new THREE.Raycaster(new THREE.Vector3(x, y, depan ? 1 : -1), new THREE.Vector3(0, 0, depan ? -1 : 1));
        const hit = ray.intersectObject(mesh, false)[0];
        const titik = hit ? hit.point : new THREE.Vector3(x, y, depan ? 0.13 : -0.12);
        const geo = new DecalGeometry(mesh, titik, new THREE.Euler(0, depan ? 0 : Math.PI, 0), new THREE.Vector3(c.w * KAOS.W, c.h * KAOS.W, 0.2));
        const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.85 });
        const d = new THREE.Mesh(geo, m);
        d.receiveShadow = true;
        d.renderOrder = 1;
        return d;
      };

      const buatKaos = async () => {
        const [g, gd, gb] = await Promise.all([
          muatModel("kaos"),
          mockup.depan_url ? muatGambar(mockup.depan_url) : Promise.resolve(null),
          mockup.belakang_url ? muatGambar(mockup.belakang_url) : Promise.resolve(null),
        ]);
        let kain: T3.Mesh | null = null;
        g.traverse((o) => { if ((o as T3.Mesh).isMesh) kain = o as T3.Mesh; });
        if (!kain) throw new Error("model");
        const k = kain as T3.Mesh;
        const mat = (k.material as T3.MeshStandardMaterial).clone();
        mat.color.set(mockup.warna_kain || "#f3f3f0");
        mat.roughness = 0.9;
        k.material = mat;
        k.castShadow = k.receiveShadow = true;
        g.updateMatrixWorld(true);
        const grup = new THREE.Group();
        grup.add(g);
        if (gd) grup.add(decal(k, mockup.cetak_depan ?? CETAK_BAWAAN.depan, "depan", kunciPutih(gd)));
        if (gb) grup.add(decal(k, mockup.cetak_belakang ?? CETAK_BAWAAN.belakang, "belakang", kunciPutih(gb)));
        grup.position.y = 0.36;
        return grup;
      };

      const buatTumbler = async () => {
        const [g, img, gelap] = await Promise.all([
          muatModel("botol"),
          mockup.tekstur_url ? muatGambar(mockup.tekstur_url) : Promise.resolve(null),
          muatGambar(`${DASAR}botol-gelap.png`),
        ]);
        const S = 2048, U_PUTAR = 0.715, U_DEPAN = 0.531;
        const vDariY = (y: number) => 0.07497 * y - 0.03317;
        const cv = document.createElement("canvas");
        cv.width = cv.height = S;
        const ctx = cv.getContext("2d")!;
        let warna = "#e8eaf0";
        if (img) {
          const cc = document.createElement("canvas");
          cc.width = cc.height = 1;
          const c1 = cc.getContext("2d")!;
          c1.drawImage(img, 2, 2, 6, 6, 0, 0, 1, 1);
          const [r, gg, b] = c1.getImageData(0, 0, 1, 1).data;
          warna = `rgb(${r},${gg},${b})`;
        }
        ctx.fillStyle = warna;
        ctx.fillRect(0, 0, S, S);
        ctx.drawImage(gelap, 0, 0, S, S);
        if (img) {
          const top = vDariY(1.6) * S, tinggi = (vDariY(8.0) - vDariY(1.6)) * S, keliling = U_PUTAR * S;
          const lebar = mockup.penuh ? keliling : img.width * (tinggi / img.height);
          let x0 = U_DEPAN * S - lebar / 2;
          if (mockup.penuh) x0 += keliling * 0.2;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, top - 2, keliling, tinggi + 4);
          ctx.clip();
          ctx.translate(0, top + tinggi);
          ctx.scale(1, -1);
          for (const geser of [-keliling, 0, keliling]) ctx.drawImage(img, x0 + geser, 0, lebar, tinggi);
          ctx.restore();
        }
        const tex = new THREE.CanvasTexture(cv);
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        g.traverse((o) => {
          const me = o as T3.Mesh;
          if (!me.isMesh) return;
          const mat = (me.material as T3.MeshStandardMaterial).clone();
          mat.map = tex;
          mat.needsUpdate = true;
          me.material = mat;
          me.castShadow = me.receiveShadow = true;
        });
        g.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(g);
        g.scale.multiplyScalar(0.26 / (box.max.y - box.min.y));
        g.updateMatrixWorld(true);
        const box2 = new THREE.Box3().setFromObject(g);
        const c = box2.getCenter(new THREE.Vector3());
        g.position.set(-c.x, -box2.min.y, -c.z);
        const grup = new THREE.Group();
        grup.add(g);
        return grup;
      };

      /* Sasaran sudut: satu nilai, atau antrean (putaran perkenalan). */
      let antrean: number[] = [];
      const kurangGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;
      kendali.current = {
        keSudut: (s) => { antrean = [SUDUT[s]]; controls.autoRotate = false; },
        putar: (v) => { controls.autoRotate = v && !kurangGerak; if (v) antrean = []; },
      };
      controls.addEventListener("start", () => { antrean = []; setSudut(null); });

      const bingkai = (obj: T3.Object3D) => {
        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        const c = box.getCenter(new THREE.Vector3());
        controls.target.copy(c);
        const r = Math.max(size.y, size.x * 0.85) * 0.5;
        const jarak = (r / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.3;
        camera.position.set(c.x, c.y + size.y * 0.08, c.z + jarak);
        controls.minDistance = jarak * 0.45;
        controls.maxDistance = jarak * 2.2;
        sun.position.set(c.x + jarak * 0.75, c.y + jarak * 0.9, c.z + jarak * 0.6);
        sun.target.position.copy(c);
        const sc = sun.shadow.camera;
        const e = Math.max(size.x, size.y, size.z) * 1.2;
        sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 0.01; sc.far = jarak * 4;
        sc.updateProjectionMatrix();
        rim.position.set(c.x - jarak, c.y + jarak * 0.3, c.z - jarak);
        controls.update();
      };

      (mockup.jenis === "kaos" ? buatKaos() : buatTumbler())
        .then((obj) => {
          if (!hidup) return;
          scene.add(obj);
          bingkai(obj);
          setStatus("siap");
          /* Putaran perkenalan: depan → belakang → depan. */
          if (!kurangGerak) window.setTimeout(() => { if (hidup) antrean = [SUDUT.belakang * 0.999, Math.PI * 1.999 - Math.PI, 0]; }, 500);
        })
        .catch(() => hidup && setStatus("gagal"));

      const ukur = () => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
          renderer.setSize(w, h, false);
          camera.aspect = w / Math.max(1, h);
          camera.updateProjectionMatrix();
        }
      };
      const loop = () => {
        ukur();
        if (antrean.length) {
          const tuju = antrean[0];
          const off = camera.position.clone().sub(controls.target);
          const sph = new THREE.Spherical().setFromVector3(off);
          let dlt = tuju - sph.theta;
          dlt = Math.atan2(Math.sin(dlt), Math.cos(dlt));
          if (Math.abs(dlt) < 0.01 || kurangGerak) { sph.theta = tuju; antrean.shift(); } else sph.theta += dlt * 0.06;
          camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));
        }
        controls.update();
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      loop();

      bersih = () => {
        cancelAnimationFrame(raf);
        controls.dispose();
        scene.traverse((o) => {
          const me = o as T3.Mesh;
          if (me.isMesh) {
            me.geometry?.dispose();
            (Array.isArray(me.material) ? me.material : [me.material]).forEach((x) => {
              (x as T3.MeshStandardMaterial).map?.dispose();
              x.dispose();
            });
          }
        });
        pmrem.dispose();
        renderer.dispose();
      };
    })().catch(() => hidup && setStatus("gagal"));

    return () => {
      hidup = false;
      bersih();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci]);

  const tombol = (s: Sudut, teks: string) => (
    <button
      type="button"
      aria-pressed={sudut === s}
      onClick={() => { setSudut(s); setPutar(false); kendali.current?.keSudut(s); }}
      className={sudut === s ? "is-aktif" : ""}
    >
      {teks}
    </button>
  );

  return (
    <div className="merch-3d" data-status={status}>
      <canvas ref={kanvas} aria-label={label.seret} />
      {status !== "siap" && <p className="merch-3d-status">{status === "muat" ? label.memuat : label.gagal}</p>}
      {status === "siap" && <span className="merch-3d-petunjuk" aria-hidden>⟲ {label.seret}</span>}
      <div className="merch-3d-sudut" role="group">
        {tombol("depan", label.depan)}
        {tombol("samping", label.samping)}
        {tombol("belakang", label.belakang)}
        <button
          type="button"
          aria-pressed={putar}
          className={putar ? "is-aktif" : ""}
          onClick={() => { const v = !putar; setPutar(v); if (v) setSudut(null); kendali.current?.putar(v); }}
        >
          {label.putar}
        </button>
      </div>
    </div>
  );
}
