// Remote DJI: paket kabelnya, lalu remote tiruan menyetir di halaman sungguhan, di laptop (Web Serial) dan di HP (aplikasi Remote Kabel). Butuh playwright. Jalankan: node uji/remote.mjs [laptop|hp]
import { spawn } from 'node:child_process'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
globalThis.window ??= globalThis; const { paket, pengurai, baca, bacaDorong, dariRemote } = await import('../js/remote.js');
let gagal = 0; const lapor = (n, ok, isi = '') => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }, dekat = (a, b, t = .01) => Math.abs(a - b) <= t;
// ---------- paket
const u16 = (a, i, v) => { const n = Math.round(1024 + 660 * v); a[i] = n & 255; a[i + 1] = n >> 8; };
const stikP = o => { const a = new Array(25).fill(0); ['geser', 'maju', 'naik', 'putar', 'gimbal'].forEach((k, i) => u16(a, 2 + 3 * i, o[k] || 0)); return paket(1, a); }, tombolP = (sakelar, t = 0) => { const a = new Array(45).fill(0); a[16] = 2; a[17] = sakelar; a[18] = t; if (sakelar === 0) a[16] = 0; return paket(0x27, a); };
{ const r = { saklar: false, mode: 1, gimbal: 0, maju: 0 }, dapat = [], urai = pengurai(p => dapat.push(baca(p, r))), A = [...stikP({ geser: .5, naik: -1, gimbal: 1 })], B = [...tombolP(0x20, 0x20)], rusak = [...A]; rusak[15] ^= 9; const semua = [1, 0x55, 7, ...rusak, ...A, ...B]; for (let i = 0; i < semua.length; i += 7) urai(Uint8Array.from(semua.slice(i, i + 7)));
  lapor('paket terpotong dan rusak', dapat.length === 2 && dekat(r.geser, .5) && dekat(r.naik, -1) && r.foto === 1, `${dapat.length} paket utuh`); const q = dariRemote(r); lapor('stik jadi masukan mobil', dekat(q.setir, -.48, .02) && q.rem === 1 && q.gas === 0 && q.pelan && q.tombol[0] && q.tengok === 1);
  const s = { ...r, saklar: false }; baca(tombolP(0), s); lapor('remote tanpa sakelar tidak dianggap ngebut', !dariRemote(s).niat); baca(tombolP(0x10), s); baca(tombolP(0), s); lapor('sakelar pindah ke S = ngebut', dariRemote(s).niat);
  const d = new Array(15).fill(0); [0, 0, .5, 0, 0].forEach((v, i) => u16(d, 2 * i, v)); d[11] = 0x40; const p = paket(5, d); lapor('kabar dorongan lewat kabel HP', bacaDorong(p, s) && dekat(s.naik, .5) && s.pulang === 1); }
// ---------- halaman
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function halaman(hp, P) {
  const n = hp ? 'HP' : 'laptop', srv = spawn('node', [path.join(A, 'server.js'), P]); await new Promise(f => setTimeout(f, 900));
  try {
    const p = await (await b.newContext(hp ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : { viewport: { width: 1000, height: 640 } })).newPage(); p.setDefaultTimeout(100000); p.on('pageerror', e => lapor(n + ' tanpa galat', false, e.message));
    await p.addInitScript(([hp, stik, tombol]) => {
      const T = window.TIRUAN = { hidup: true, stik, tombol, dibuka: 0 };
      if (hp) { window.RemoteKabel = { ambil: () => T.hidup && T.stik ? btoa(String.fromCharCode(...T.stik, ...T.tombol)) : '', cari() {} }; return; }
      let isi; const port = { getInfo: () => ({ usbVendorId: 0x2CA3 }), async open() { T.dibuka++; this.readable = new ReadableStream({ start(c) { isi = c; } }); this.writable = new WritableStream({ write(q) { if (T.hidup && T.stik) isi.enqueue(Uint8Array.from(q[10] === 1 ? T.stik : q[10] === 0x27 ? T.tombol : [])); } }); }, async close() {} };
      const S = new EventTarget(); S.getPorts = async () => []; S.requestPort = async () => port; Object.defineProperty(navigator, 'serial', { value: S });
    }, [hp, [...stikP({})], [...tombolP(0x10)]]);
    const R = (o = {}, sakelar = 0x10, t = 0) => p.evaluate(([s, t]) => { TIRUAN.stik = s; TIRUAN.tombol = t; }, [[...stikP(o)], [...tombolP(sakelar, t)]]), lihat = () => p.evaluate(() => ({ v: UJI.m.v, s: UJI.m.s, gigi: UJI.m.gigi, main: UJI.main, hidup: UJI.remote.hidup, ...UJI.kendali.i })), tunggu = t => p.waitForTimeout(t);
    // menunggu keadaannya tercapai, bukan sekian detik: tanpa kartu grafis permainannya berjalan lebih lambat dari jam
    const sampai = async syarat => { await p.waitForFunction(q => { const i = UJI.kendali.i, m = UJI.m; return (0, eval)('(i,m)=>' + q)(i, m); }, syarat, { timeout: 15000 }).catch(() => {}); return lihat(); };
    await p.goto(`http://localhost:${P}/?uji&mutu=ringan`); await p.waitForSelector('#daftar button', { state: 'attached' });
    if (!hp) { if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-awal.png' }); await p.click('#remote'); } await p.waitForFunction(() => window.UJI?.remote.hidup); lapor(n + ' tersambung', await p.evaluate(() => document.getElementById('remote').hidden && /tersambung/.test(document.getElementById('kabarRemote').textContent)));
    const bebas = await p.evaluate(() => { const B = [...document.querySelectorAll('#daftar button')], i = B.findIndex(b => /bebas/i.test(b.textContent)); B[i < 0 ? 0 : i].click(); document.getElementById('mulai').click(); return i; }); await p.waitForFunction('window.UJI?.main');
    // gambarnya tidak perlu, jadi kartu grafis tiruannya dilewati
    if (!process.env.FOTO) await p.evaluate(() => { for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) UJI.dunia.renderer.getContext()[n] = () => {}; });
    let a, c; await tunggu(400); a = await lihat(); lapor(n + ' stik diam = mobil diam', Math.abs(a.v) < .05);
    await R({ naik: .5 }); a = await sampai('m.v > 1.5'); lapor(n + ' stik kiri naik = gas, sedalam stiknya', a.v > 1.5 && a.gas && dekat(a.pijak, .457, .02) && a.gigi === 'D', `${(a.v * 3.6).toFixed(0)} km/jam, pijak ${a.pijak.toFixed(2)}`);
    await R({ naik: .4, geser: .4 }); a = await sampai('m.s < -.1'); await R({ naik: .4, geser: -.4 }); c = await sampai('m.s > .1'); lapor(n + ' stik kanan = setir', a.s < -.03 && c.s > .03, `ke kanan ${a.s.toFixed(2)}, ke kiri ${c.s.toFixed(2)}`);
    await R({ naik: -1 }); a = await sampai('i.rem'); lapor(n + ' stik kiri turun = rem', a.rem && !a.gas && a.pijak > .9); a = await sampai('m.v < -.5'); lapor(n + ' ditahan sesudah berhenti = mundur', a.v < -.3 && a.gigi === 'R', `${(a.v * 3.6).toFixed(0)} km/jam`);
    await R({}, 0x10, 0x20); await tunggu(300); a = await lihat(); lapor(n + ' tombol foto = rem tangan', a.diam === true); await R(); await tunggu(300); a = await lihat(); lapor(n + ' foto dilepas', !a.diam);
    await R({ gimbal: .7 }); await tunggu(300); a = await lihat(); lapor(n + ' roda = menoleh', a.tengok > .6); if (process.env.FOTO) { await tunggu(1500); await p.screenshot({ path: `${process.env.FOTO}-${n}.png` }); }
    await R({ naik: 1 }, 0); a = await sampai('i.niat'); lapor(n + ' sakelar S = niat', a.niat === true); await R({ naik: -1 }); await sampai('m.v < .5'); await R({ naik: 1 }, 0x20); await sampai('m.v > 1.8'); await tunggu(3000); a = await lihat(); lapor(n + ' sakelar C = pelan', a.v > 1.8 && a.v < 3.1, `${(a.v * 3.6).toFixed(0)} km/jam dengan stik mentok`);
    if (hp) { const S = () => p.evaluate(() => getComputedStyle(document.querySelector('.pedal')).visibility); c = await S(); await R(); await tunggu(200); await p.touchscreen.tap(420, 200); await tunggu(200); lapor('HP tombol layar sembunyi, disentuh muncul lagi', c === 'hidden' && await S() === 'visible'); }
    await R({ naik: .5 }); await tunggu(500); await p.evaluate(() => { TIRUAN.hidup = false; }); await tunggu(900); a = await lihat(); lapor(n + ' kabel lepas = gas lepas', !a.hidup && !a.gas && a.arah === undefined && a.tengok === 0); await p.evaluate(() => { TIRUAN.hidup = true; }); await tunggu(900); a = await lihat(); lapor(n + ' tersambung lagi', a.hidup && a.gas);
    await R({}, 0x10, 0x40); await tunggu(300); c = await p.textContent('#pesan'); lapor(n + ' tombol rekam = ganti kamera', /Kamera/.test(c), c); await R(); await tunggu(200);
    await R({}, 0x10, 0x02); await tunggu(400); a = await lihat(); lapor(n + ' tombol jeda = menu', !a.main && await p.isVisible('#dialog')); if (process.env.FOTO) await p.screenshot({ path: `${process.env.FOTO}-${n}-menu.png` });
    await R(); await tunggu(200); await R({ naik: -1 }); await tunggu(200); await R(); await tunggu(150); lapor(n + ' stik memilih di menu', await p.evaluate(() => document.activeElement.dataset.a === 'ulang')); await R({ naik: 1 }); await tunggu(200); await R(); await tunggu(150); await R({}, 0x10, 0x20); await tunggu(300); a = await lihat(); lapor(n + ' foto = pilih, main lagi', a.main);
    await R(); await tunggu(1500); await R({}, 0x10, 0x80); await tunggu(500); await p.waitForFunction('UJI.main'); await R(); await tunggu(400); a = await lihat(); lapor(n + ' tombol pulang = taruh lagi', a.main && Math.abs(a.v) < .3, bebas < 0 ? 'ulang dari awal' : 'di jalan');
  } finally { srv.kill(); }
}
const mau = process.argv[2], P = 9000 + process.pid % 800; try { await Promise.all([mau !== 'hp' && halaman(false, P), mau !== 'laptop' && halaman(true, P + 1)]); } catch (e) { lapor('jalan sampai selesai', false, e.message.slice(0, 300)); } finally { await b.close(); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exitCode = gagal ? 1 : 0;
