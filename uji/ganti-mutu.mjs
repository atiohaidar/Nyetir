// Kualitas gambar diganti sambil main: naik melebihi yang dimuat = halaman dimuat ulang sendiri dan perjalanannya diteruskan di tempat yang sama, sesudah itu turun naik langsung tanpa muat ulang. Jalankan: node uji/ganti-mutu.mjs
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright'), P = 7600 + process.pid % 200, srv = spawn('node', [A + '/server.js', P]); await new Promise(f => setTimeout(f, 700));
let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); };
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const p = await (await b.newContext({ viewport: { width: 480, height: 270 } })).newPage(); p.setDefaultTimeout(240000); p.on('pageerror', e => lapor('tanpa galat', false, e.message)); let muat = 0; p.on('load', () => muat++);
  await p.addInitScript(() => { if (!localStorage['nyetir-mutu']) localStorage['nyetir-mutu'] = 'super'; }); await p.goto(`http://localhost:${P}/?uji`); await p.waitForFunction(() => window.UJI); p.evaluate(() => { UJI.mulai('bebas'); }); await p.waitForFunction(() => UJI.main);
  const pilih = async v => { await p.evaluate(() => { document.getElementById('menu').click(); document.querySelector('[data-a=mutu]').click(); }); await p.waitForSelector('.tanya input, .tanya [data-mutu], .tanya button'); await p.evaluate(v => { const q = document.querySelector(`.tanya input[value=${v}]`) || document.querySelector(`.tanya [data-mutu=${v}]`); q.click(); q.form?.requestSubmit(); }, v); };
  const kini = () => p.evaluate(() => ({ mutu: UJI.dunia.olah?.mutu, x: UJI.m.x, y: UJI.m.y, info: document.getElementById('info').textContent }));
  await p.evaluate(() => { UJI.m.x += 6; }); const A0 = await kini(); lapor('mulai di super ringan', A0.mutu === 'super', A0.mutu);
  await p.evaluate(() => { window.LAMA = 1; }); await pilih('ringan'); await p.waitForFunction(() => !window.LAMA && window.UJI?.main); const A1 = await kini();
  lapor('naik: dimuat ulang sendiri dan mutunya sungguh naik', muat === 2 && A1.mutu === 'ringan', `${muat} kali dimuat, ${A1.mutu}`); lapor('diteruskan di tempat yang tadi', Math.hypot(A1.x - A0.x, A1.y - A0.y) < 1.5, `${Math.hypot(A1.x - A0.x, A1.y - A0.y).toFixed(2)} m`);
  for (const v of ['super', 'ringan']) { await pilih(v); await p.waitForFunction(v => UJI.dunia.olah.mutu === v, v); lapor(`pindah ke ${v} langsung`, muat === 2 && await p.isVisible('#dialog [data-a=mutu]') && !await p.$('#dialog [data-a=muatUlang]'), 'tanpa dimuat ulang'); await p.click('#dialog [data-a=terus]', { force: true }).catch(() => {}); await p.waitForFunction(() => UJI.main); }
  await p.reload(); await p.waitForFunction(() => window.UJI); lapor('sesudah itu membuka seperti biasa', await p.isVisible('#awal'), 'layar depan');
} catch (e) { lapor('jalan sampai selesai', false, e.message.slice(0, 300)); } finally { await b.close(); srv.kill(); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exitCode = gagal ? 1 : 0;
