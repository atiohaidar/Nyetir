// Kartu grafis yang menolak satu shader (di sebagian HP roda dan kisi depannya hilang tanpa pesan): bahannya harus diganti versi polos dan rodanya tetap tergambar. node uji/shader-gagal.mjs [super|ringan] [folder foto]
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const mutu = process.argv[2] || 'super', foto = process.argv[3], P = 8200 + Math.floor(Math.random() * 700), srv = spawn('node', [new URL('../server.js', import.meta.url).pathname, String(P)]); let ok = true, b; const lapor = (n, v, ket = '') => { ok &&= v; console.log(v ? 'lulus' : 'GAGAL', n, '|', ket); };
try {
  await new Promise(f => setTimeout(f, 700)); b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const coba = async rusak => {
    const c = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); p.setDefaultTimeout(110000);
    await p.addInitScript(([m, rusak]) => { localStorage['nyetir-mutu'] = m; if (rusak) { const f = WebGL2RenderingContext.prototype.shaderSource; WebGL2RenderingContext.prototype.shaderSource = function (s, t) { f.call(this, s, /void main/.test(t) && t.includes('vTrim') && t.includes('nomor == 38') ? t + '\nsengaja rusak' : t); }; } }, [mutu, rusak]);
    await p.goto(`http://localhost:${P}/?uji`); await p.waitForFunction(() => window.UJI); await p.click('[data-m=avanza]'); await p.waitForTimeout(400); p.evaluate(() => { UJI.mulai('bebas'); }).catch(() => {}); await p.waitForFunction(() => UJI.main); await p.waitForTimeout(1500); if (foto) await p.screenshot({ path: `${foto}/shader-${mutu}-${rusak ? 'rusak' : 'biasa'}.png` });
    const h = await p.evaluate(() => { const D = UJI.dunia, R = D.renderer, g = R.getContext(), roda = []; D.mobil.traverse(o => { if (o.name === 'wheel') roda.push(g.getProgramParameter(R.properties.get(o.material).currentProgram.program, g.LINK_STATUS)); }); return { roda, gagal: [...R.userData?.gagal || []] }; }); await c.close(); return h; };
  const [a, r] = await Promise.all([coba(false), coba(true)]);
  lapor('tanpa kerusakan tidak ada yang diganti', a.roda.length >= 4 && a.roda.every(Boolean) && !a.gagal.length, JSON.stringify(a)); lapor('shader ban ditolak, rodanya tetap ada', r.roda.length >= 4 && r.roda.every(Boolean) && r.gagal.join() === 'trim', JSON.stringify(r));
} catch (e) { lapor('jalan', false, String(e).slice(0, 300)); } finally { await b?.close(); srv.kill(); }
console.log(ok ? 'semua lulus' : 'ada yang gagal'); process.exit(ok ? 0 : 1);
