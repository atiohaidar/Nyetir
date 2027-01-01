// Gambar mobil di layar pilihan mobil: aset/mobil/ertiga.webp, avanza.webp, motor.webp, dan truk.webp, latarnya tembus pandang. Bentuk, cat, dan bahannya sama persis dengan yang dipakai di game (js/ertiga.js, js/motor.js, dan js/truk-bentuk.js), cahayanya studio terang di berkas ini.
// Ulangi tiap bentuk atau cat mobilnya berubah, lalu node alat/versi.mjs. Butuh playwright:
//   node alat/foto-mobil.mjs            semuanya; atau sebut satu: node alat/foto-mobil.mjs avanza
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright'), KE = path.join(A, 'aset/mobil'), P = 9000 + process.pid % 900;
const W = 800, H = 420, MAKS = 55 * 1024, SEMUA = ['ertiga', 'avanza', 'motor', 'truk'], mau = process.argv[2] ? [process.argv[2]] : SEMUA; if (mau.some(j => !SEMUA.includes(j))) { console.error('Pilih ertiga, avanza, motor, atau truk'); process.exit(1); }
fs.mkdirSync(KE, { recursive: true }); const peta = fs.readFileSync(path.join(A, 'index.html'), 'utf8').match(/<script type="importmap">.*?<\/script>/s)[0], srv = spawn('node', [path.join(A, 'server.js'), P]); await new Promise(f => setTimeout(f, 900));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

// jalan di halaman: satu mobil di studio, dipotret dari depan kiri, kecuali Ertiga dari belakang kiri. Digambar dua kali lebih besar, lalu dikecilkan supaya tepinya halus
async function potret([jenis, W, H, MAKS]) {
  const T = await import('three'), { buatMobilPemain } = await import('./js/ertiga.js'), { Mobil } = await import('./js/gerak.js'), { spekMobil } = await import('./js/kendaraan.js');
  const truk = jenis === 'truk', motor = jenis === 'motor', r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), U = truk ? { P: 10.9, W: 2.45, belakang: 6.3 } : spekMobil(jenis).UKURAN; r.setSize(W * 2, H * 2, false); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.setClearColor(0, 0);
  // studio: ruangan terang dengan dua lampu kotak panjang di atas dan lantai abu, dipakai sebagai pantulan dan cahaya sekitar
  const S = new T.Scene(), kotak = (w, h, d, x, y, z, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); S.add(m); };
  kotak(40, 16, 40, 0, 7, 0, .34); kotak(40, .1, 40, 0, -.6, 0, .3); kotak(12, .1, 2.2, 1, 8, -4.5, 7); kotak(12, .1, 2.2, 1, 8, 3.5, 5); kotak(.1, 3.2, 9, 14, 3.2, -4, 2.6); kotak(26, 2.2, .1, 0, 3.6, -14, 9); kotak(40, .05, 7, 0, -.5, -9.5, 1.5);
  scene.environment = new T.PMREMGenerator(r).fromScene(S, .015, .1, 100).texture; const lampu = new T.DirectionalLight(0xffffff, 1.5); lampu.position.set(jenis === 'ertiga' ? -5 : 5, 9, -5); scene.add(lampu);
  let akar; if (truk) { // kepala dan ekornya lurus, roda depannya sedikit belok seperti di foto mobil
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { mekarkan } = await import('./maps/telyu/perkakas/jaring.js'), { siapkanTruk } = await import('./js/truk-bentuk.js'), M = siapkanTruk(await new GLTFLoader().parseAsync((await mekarkan(await fetch('./mobil/truk.bin'))).buffer, '')); M.tekuk(0); M.roda({ belok: [.3, .3] }); M.lampu({ rem: 0 }); akar = M.akar; akar.updateMatrixWorld(true); const B = new T.Box3().setFromObject(akar); Object.assign(U, { P: B.max.x - B.min.x, belakang: -B.min.x }); await new Promise(f => setTimeout(f, 1500));
  } else {
  const buat = motor ? (await import('./js/motor.js')).buatMotorPemain : buatMobilPemain, M = await buat({ jenis, renderer: r, scene, map: { cahaya: { pasca: true }, akar: scene }, mutu: 'ultra' }), m = new Mobil(0, 0, 0, 'P', jenis); m.s = motor ? .12 : .32; M.langkah(m); await M.mobil.userData.siap; M.mobil.updateMatrixWorld(true); M.spion?.(false);
  const [kiri, kanan] = m.sudutRoda(); M.roda[0].p.rotation.y = kiri; M.roda[1].p.rotation.y = kanan; M.mobil.traverse(o => { if (o.name === 'bayang' || o.name === 'tapak' || motor && /orang|helm/.test(o.material?.name || '')) o.visible = false; /* motornya saja, tanpa pengendara */ }); akar = M.mobil; }
  // bayangan lembut di lantai: kotak bundar yang memudar ke tepi
  const n = 256, d = new Uint8Array(n * n * 4), PX = U.P + 1.6, PZ = U.W + 1.6; for (let i = 0; i < n * n; i++) { const x = Math.abs((i % n + .5) / n - .5) * PX - U.P / 2 + .55, z = Math.abs(((i / n | 0) + .5) / n - .5) * PZ - U.W / 2 + .5, q = Math.hypot(Math.max(0, x), Math.max(0, z)) + Math.min(0, Math.max(x, z)); d[i * 4 + 3] = 205 * (1 - Math.min(1, Math.max(0, (q + .12) / .95))) ** 2.1; }
  const t = new T.DataTexture(d, n, n); t.magFilter = T.LinearFilter; t.needsUpdate = true; const L = new T.Mesh(new T.PlaneGeometry(PX, PZ).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); L.position.set(U.P / 2 - U.belakang, .004, 0); L.renderOrder = -1; scene.add(akar, L);
  // kedua mobil dipotret dari sudut dan jarak yang sama, jadi beda besarnya sungguhan. Truk 11 meter dipotret dari jauh supaya muat
  const k = new T.PerspectiveCamera(11, W / H, .5, 60), c = new T.Vector3(U.P / 2 - U.belakang + (truk ? .75 : 0), truk ? 1.72 : motor ? .55 : .76, 0), a = (jenis === 'ertiga' ? 146 : 36) * Math.PI / 180, D = truk ? 27 : motor ? 7.6 : 12.6; k.position.set(c.x + Math.cos(a) * D, truk ? 3.4 : 1.75, c.z - Math.sin(a) * D); k.lookAt(c); r.compile(scene, k); r.render(scene, k);
  const K = document.createElement('canvas'); K.width = W; K.height = H; const g = K.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(r.domElement, 0, 0, W, H); let u; for (let q = .9; q > .3; q -= .04) { u = K.toDataURL('image/webp', q); if (u.length * .75 < MAKS) break; } return u.split(',')[1];
}
try {
  for (const jenis of mau) {
    const p = await b.newPage(); p.setDefaultTimeout(300000); p.on('pageerror', e => console.log('galat', e.message)); p.on('console', m => { if (m.type() === 'error') console.log(m.type(), m.text().slice(0, 400)); });
    await p.route('**/studio.html', q => q.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html>${peta}` })); await p.goto(`http://localhost:${P}/studio.html`);
    const isi = Buffer.from(await p.evaluate(potret, [jenis, W, H, MAKS]), 'base64'); fs.writeFileSync(path.join(KE, jenis + '.webp'), isi); console.log(jenis, (isi.length / 1024).toFixed(1), 'KB'); await p.close();
  }
} finally { await b.close(); srv.kill(); }
