// Memori HP: keliling bolak-balik antar daerah tidak boleh menumpuk. Butuh playwright. Jalankan: node uji/memori.mjs
// Daerah yang sudah jauh dibuang (maps/telyu/tempat/daerah.js). Kalau ada daftar yang masih memegangnya, tiap putaran bertambah belasan MB sampai HP-nya kehabisan.
import { spawn } from 'node:child_process'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('dilewati: playwright tidak ada, memorinya belum diukur'); process.exit(0); }
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), P = 9000 + process.pid % 900, srv = spawn('node', [path.join(A, 'server.js'), P]);
let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }; await new Promise(f => setTimeout(f, 900));
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
try {
  const p = await (await b.newContext({ viewport: { width: 640, height: 320 }, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(300000); p.on('pageerror', e => lapor('tanpa galat', false, e.message));
  await p.goto(`http://localhost:${P}/?uji&mutu=ringan`); await p.waitForFunction(() => window.UJI); await p.evaluate(() => { UJI.mulai('bebas'); }); await p.waitForFunction('window.UJI?.main');
  // gambarnya sendiri tidak perlu, jadi kartu grafis tiruannya dilewati
  await p.evaluate(() => { UJI.m.satu = () => {}; for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) UJI.dunia.renderer.getContext()[n] = () => {}; window.pernah = []; });
  const pergi = (x, z) => p.evaluate(async ([x, z]) => { const m = UJI.m, D = UJI.dunia, tidur = t => new Promise(f => setTimeout(f, t)), [a, c] = [m.x, m.y]; for (let i = 1; i <= 6; i++) { m.x = a + (x - a) * i / 6; m.y = c + (-z - c) * i / 6; await tidur(120); } await D.map.siap(x, z); await tidur(1500); for (const g of D.map.benda.daerah.children) if (!g.name.startsWith('siluet') && !pernah.some(w => w.deref() === g)) pernah.push(new WeakRef(g)); }, [x, z]);
  const ukur = () => p.evaluate(async () => { for (let i = 0; i < 4; i++) { gc(); await new Promise(f => setTimeout(f, 150)); } const ada = new Set(UJI.dunia.map.benda.daerah.children); return { MB: performance.memory.usedJSHeapSize / 1e6, gambar: UJI.dunia.renderer.info.memory.textures, tinggal: pernah.map(w => w.deref()).filter(g => g && !ada.has(g)).map(g => g.name), banyak: pernah.length }; });
  const T = []; for (let n = 0; n < 5; n++) { await pergi(-410, 307); await pergi(0, 0); T.push(await ukur()); }
  const [, a, , , c] = T; /* putaran pertama pemanasan: kode yang baru disusun masih menambah beberapa MB, lalu datar */ lapor('daerah yang dibuang benar-benar hilang', c.banyak > 8 && !c.tinggal.length, `${c.banyak} daerah pernah dimuat, tertinggal: ${c.tinggal.join(' ') || 'tidak ada'}`);
  lapor('memori rata sesudah pemanasan', c.MB - a.MB < 6, T.map(t => t.MB.toFixed(0) + ' MB').join(' > ')); lapor('jumlah gambar rata', c.gambar <= a.gambar, T.map(t => t.gambar).join(' > '));
} finally { await b.close(); srv.kill(); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
