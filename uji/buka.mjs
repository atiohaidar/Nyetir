// Game sungguhan dibuka di browser dengan peta yang ada: jalan bebas di HP (Super dan Ringan) dan di laptop (Ringan, Tinggi, Ultra). Gagal kalau ada galat halaman, shader, berkas yang tidak ketemu, atau bagian berat yang ikut terunduh.
// Di Tinggi bagian berat yang menyusul (js/susul.js) lalu diminta satu per satu, supaya berkas dan shadernya juga terperiksa. Selagi itu gambarnya tidak dilukis, karena kartu grafis tiruan terlalu lambat.
// Butuh playwright. Kalau tidak ada, tes ini dilewati. Jalankan: node uji/buka.mjs [super|ringan|laptop|tinggi|ultra ...]      POTRET=folder = simpan gambarnya
import { spawn } from 'node:child_process'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
let chromium; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log('dilewati: playwright tidak ada, gamenya belum dibuka di browser'); process.exit(0); }
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = 9000 + process.pid % 900, srv = spawn(process.execPath, [path.join(A, 'server.js'), PORT]), HP = { viewport: { width: 640, height: 320 }, hasTouch: true, isMobile: true }, PC = { viewport: { width: 640, height: 360 } };
const CARA = { super: [HP, 'super'], ringan: [HP, 'ringan'], laptop: [PC, 'ringan'], tinggi: [PC, 'tinggi'], ultra: [PC, 'ultra'] }, BERAT = /\/data\/(pohon|rekaman|pembuka)\/|\/bahan\/1k\/|\/panggang\/(ruang-|tanah\.webp)/, pilih = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(CARA);
let gagal = 0; const lapor = (n, ok, t) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); }; await new Promise(f => setTimeout(f, 900));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const n of pilih) {
    const [layar, mutu] = CARA[n], c = await b.newContext(layar), p = await c.newPage(), salah = [], berat = []; let bita = 0; p.setDefaultTimeout(240000);
    p.on('pageerror', e => salah.push(e.message)); p.on('response', async r => { const u = r.url(); if (r.status() >= 400) salah.push(r.status() + ' ' + u); if (BERAT.test(u)) berat.push(u.split('/').pop()); bita += +(r.headers()['content-length'] || 0) || (await r.body().catch(() => '')).length; });
    p.on('console', m => { if (m.type() === 'error' || /gagal dimuat|ditolak kartu grafis|THREE\.WebGLProgram/.test(m.text())) salah.push(m.text().slice(0, 400)); });
    try {
      const t0 = Date.now(); await p.goto(`http://localhost:${PORT}/?uji&mutu=${mutu}`); await p.waitForFunction(() => window.UJI); await p.evaluate(() => { UJI.mulai('bebas'); }); await p.waitForFunction(() => window.UJI?.main); const lama = (Date.now() - t0) / 1000; await p.waitForTimeout(6000);
      const q = await p.evaluate(() => { const D = UJI.dunia, I = D.renderer.info; return { gagal: [...(D.renderer.userData?.gagal || [])], program: I.programs.length, bentuk: I.memory.geometries, tekstur: I.memory.textures, susunan: D.map.susunan, sisa: D.map.sisaBerat, parkir: D.map.mobilParkir.length }; });
      if (process.env.POTRET) await p.screenshot({ path: path.join(process.env.POTRET, `buka-${n}.png`) });
      lapor(`dibuka: ${n}`, !salah.length && !q.gagal.length && !berat.length && q.parkir > 0 && q.susunan === (layar === HP ? 'hp' : 'lengkap'), `${lama.toFixed(0)} detik di mesin uji, ${(bita / 1e6).toFixed(1)} MB sebelum dimampatkan, ${JSON.stringify(q)} ${[...new Set([...salah, ...berat.map(f => 'berat: ' + f)])].slice(0, 6).join('; ')}`);
      if (n === 'tinggi') {
        const t1 = Date.now(), dulu = berat.length, isi = await p.evaluate(async () => { const L = UJI.dunia.renderer.getContext(); for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) L[f] = () => {}; const M = UJI.dunia.map, o = []; for (let i = 0; i < 9 && M.sisaBerat.length; i++) { const nm = await M.perkaya(); if (nm) o.push(nm); else await new Promise(f => setTimeout(f, 3000)); } return o; }); await p.waitForTimeout(6000);
        const q = await p.evaluate(() => ({ sisa: UJI.dunia.map.sisaBerat, gagal: [...(UJI.dunia.renderer.userData?.gagal || [])] }));
        lapor('bagian berat menyusul: tinggi', isi.length > 0 && !q.sisa.length && !q.gagal.length && !salah.length && berat.length > dulu, `${isi.join(', ')}, ${berat.length - dulu} berkas, ${((Date.now() - t1) / 1000).toFixed(0)} detik ${JSON.stringify(q)} ${[...new Set(salah)].slice(0, 6).join('; ')}`);
      }
    } catch (e) { lapor(`dibuka: ${n}`, false, e.message.slice(0, 300) + ' ' + [...new Set(salah)].slice(0, 6).join('; ')); }
    await c.close();
  }
} finally { await b.close(); srv.kill(); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
