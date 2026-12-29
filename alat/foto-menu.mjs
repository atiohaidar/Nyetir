// Foto layar depan: aset/menu/<pilihan>-<kendaraan>.{avif,webp} dan kotak kecilnya (-k). Dipotret dari gamenya, jadi ulangi kalau kendaraan atau kampusnya berubah:
//   node alat/foto-menu.mjs                 semua kendaraan
//   node alat/foto-menu.mjs motor truk      kendaraan yang disebut saja
//   node alat/foto-menu.mjs motor bareng    satu pilihan saja
// Butuh playwright, dan Python dengan Pillow 11.3 ke atas untuk menulis AVIF
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright'), KE = path.join(A, 'aset/menu'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'menu-')); fs.mkdirSync(KE, { recursive: true });
const SEMUA = ['ertiga', 'avanza', 'motor', 'truk'], a = process.argv.slice(2), siapa = SEMUA.filter(j => a.includes(j)), apa = ['bebas', 'belajar', 'balapan', 'bareng'].filter(p => a.includes(p));
// kamera dari kendaraannya: [arah (0 = dari depan, 180 = dari belakang), jarak, tinggi, sudut pandang, tinggi yang dilihat, geser supaya kendaraannya di kanan], dalam ukuran mobil. balik = kendaraannya diputar menghadap kamera, latarnya tetap menara TULT
const besar = j => j === 'truk' ? 1.9 : j === 'motor' ? .72 : 1, FOTO = {
  bebas: j => j === 'truk' ? { latihan: 'truk-bebas', kam: [-26, 4.47, .79, 56, 1, -1.16] } /* trailernya tidak ikut diputar, jadi truk dipotret dari depan */ : ({ latihan: 'bebas', balik: j !== 'ertiga', /* Ertiga membelakangi kamera, buntutnya yang kelihatan */ kam: [158, 6.2, .8, 46, 1.75 / Math.sqrt(besar(j)), -1.7] }),
  belajar: j => j === 'truk' ? { latihan: 'truk-petak', kam: [58, 6.6, 3, 50, .5, -1.6] } : j === 'motor' ? { latihan: 'motor-slalom', kam: [150, 5.4, 2.4, 46, .9, -1.5] } : { latihan: 'mundur', kam: [62, 7.6, 3.4, 44, .5, -1.9] },
  balapan: () => ({ latihan: 'balap-keliling', kam: [-24, 6.6, 1.1, 48, 1.3, -1.8] }), bareng: () => ({ latihan: 'balap-keliling', kam: [-48, 7.4, 1.5, 50, 1, -1.9] }) };
const P = 9600 + process.pid % 300, srv = spawn('node', [A + '/server.js', P]); await new Promise(f => setTimeout(f, 900)); const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const j of siapa.length ? siapa : SEMUA) {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.setDefaultTimeout(600000); p.on('pageerror', e => console.log('galat', e.message)); let kini = '';
    for (const n of (apa.length ? apa : Object.keys(FOTO)).filter(n => j !== 'truk' || !/balapan|bareng/.test(n))) {
      const { latihan, balik, kam } = FOTO[n](j), J = besar(j);
      if (kini !== latihan) { await p.goto(`http://localhost:${P}/?uji&dev&mutu=tinggi`); await p.waitForFunction(() => window.UJI); await p.evaluate(j => document.querySelector(`[data-m=${j}]`).click(), j); await p.waitForTimeout(700); await p.evaluate(i => { UJI.mulai(i); }, latihan); await p.waitForFunction(() => UJI.main && UJI.dunia, null, { polling: 500 }); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('menu').click()); await p.waitForTimeout(9000); kini = latihan; } // 9 detik: langit dan mobil lengkap menyusul
      const png = await p.evaluate(([[az, D, h, fov, ly, g], balik]) => { const d = UJI.dunia, k = d.kam, M = UJI.m, r = M.t, a = r + az * Math.PI / 180, X = M.x + Math.cos(r) * 1.2, Z = -(M.y + Math.sin(r) * 1.2), O = M.kepala ? null : d.mobil;
        if (balik && O) { O.rotation.y += Math.PI; O.position.set(X + Math.cos(r) * 1.2, O.position.y, Z - Math.sin(r) * 1.2); }
        const cx = X + Math.cos(a) * D, cz = Z - Math.sin(a) * D, f = [X - cx, Z - cz], l = Math.hypot(...f), R = [-f[1] / l, f[0] / l]; k.near = .1; /* kamera truk memotong yang dekat */ k.fov = fov; k.aspect = 16 / 9; k.updateProjectionMatrix(); k.position.set(cx, h, cz); k.up.set(0, 1, 0); k.lookAt(X + R[0] * g, ly, Z + R[1] * g); k.updateMatrixWorld(true); d.gambar(0); d.gambar(0);
        const c = document.createElement('canvas'); c.width = 1600; c.height = 900; c.getContext('2d').drawImage(document.querySelector('#kanvas'), 0, 0, 1600, 900); return c.toDataURL('image/png').split(',')[1]; }, [[kam[0], kam[1] * J, kam[2] * (balik ? 1 : J), kam[3], kam[4] * J, kam[5] * J], !!balik]);
      const f = path.join(T, `${n}-${j}.png`); fs.writeFileSync(f, Buffer.from(png, 'base64'));
      // besar: lebar 1280, paling besar sekitar 90 KB. Kecil: kotak 220 px di sekitar kendaraannya
      console.log(execFileSync('python3', ['-c', `
import sys,os
from PIL import Image,ImageEnhance
f,o=sys.argv[1:]
a=Image.open(f).convert('RGB');a=ImageEnhance.Contrast(ImageEnhance.Color(a).enhance(1.22)).enhance(1.06)
g=a.resize((1280,720),Image.LANCZOS)
for q in range(50,20,-4):
    g.save(o+'.avif',quality=q,speed=2)
    if os.path.getsize(o+'.avif')<88000: break
for q in range(66,20,-6):
    g.save(o+'.webp',quality=q,method=6)
    if os.path.getsize(o+'.webp')<130000: break
k=a.crop((690,130,1460,900)).resize((220,220),Image.LANCZOS);k.save(o+'-k.avif',quality=46,speed=2);k.save(o+'-k.webp',quality=60,method=6)
print(os.path.basename(o),*[os.path.getsize(o+x)//1024 for x in ('.avif','.webp','-k.avif','-k.webp')],'KB')`, f, path.join(KE, `${n}-${j}`)]).toString().trim());
    } await p.close();
  }
} finally { await b.close(); srv.kill(); fs.rmSync(T, { recursive: true, force: true }); }
