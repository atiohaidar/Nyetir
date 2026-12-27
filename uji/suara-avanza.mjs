// Suara mesin Avanza (js/suara.js, aset/suara/avanza): putaran yang menyambung rata, nada yang pas dengan rpm, tanpa lompatan, terang dan keras yang merata, stater, Ertiga dan truk yang tidak berubah, ganti mobil, dan berkas yang gagal dimuat.
// Dihitung lewat OfflineAudioContext, jadi yang diuji angka, bukan enak tidaknya didengar. Butuh playwright. Jalankan: node uji/suara-avanza.mjs
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright'), P = 9000 + process.pid % 900, srv = spawn('node', [path.join(A, 'server.js'), P]);
let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }; await new Promise(f => setTimeout(f, 900));
const D = path.join(A, 'aset/suara/avanza'), info = JSON.parse(fs.readFileSync(path.join(D, 'info.json'))), KB = fs.readdirSync(D).reduce((s, n) => s + fs.statSync(path.join(D, n)).size, 0) / 1024;
lapor('ukuran unduhan', KB <= 250 && info.loops.every(l => fs.existsSync(path.join(D, l.file))), `${KB.toFixed(0)} KB, ${info.loops.length} putaran dan stater`);
for (const g of [0, 1]) { const R = info.loops.filter(l => (l.gas ?? g) === g).map(l => l.rpm).sort((a, b) => a - b), geser = Math.max(...R.slice(1).map((r, i) => Math.sqrt(r / R[i]) * 1.08), 6500 / R.at(-1)); lapor(`nada digeser paling jauh, gas ${g ? 'dibuka' : 'dilepas'}`, geser <= 1.35, geser.toFixed(2) + ' kali'); }
const b = await chromium.launch();
try {
  const p = await b.newPage(); p.on('pageerror', e => lapor('tanpa galat', false, e.message)); let diminta = []; p.on('request', r => { if (r.url().includes('/avanza/')) diminta.push(r.url()); });
  await p.route('**/kosong.html', r => r.fulfill({ contentType: 'text/html', body: '<html></html>' })); await p.goto(`http://localhost:${P}/kosong.html`);
  await p.evaluate(async () => {
    const { CarSound } = await import('/js/suara.js'), Asli = window.AudioContext, SR = 48000, db = v => 20 * Math.log10(v + 1e-9);
    // main(detik, f, atur): f(t) = isi update() tiap 1/60 detik; atur.saat = [[detik, fungsi(suara)]]
    window.main = async (detik, f, { tipe = 'avanza', kamera = 'belakang', saat = [], keadaan = () => 'running', siap = true } = {}) => {
      let C; window.AudioContext = function () { return C = new OfflineAudioContext(1, detik * SR, SR); }; const c = new CarSound(); c.init(); window.AudioContext = Asli; Object.defineProperty(C, 'state', { get: () => keadaan(C.currentTime) }); C.resumeAsli = C.resume.bind(C); C.resume = () => {};
      c.setVehicleType(tipe); c.setCamera(kamera); for (let i = 0; siap && i < 500 && !(c.samplesReady && (tipe !== 'avanza' || c.av || c._avGagal)); i++) await new Promise(f => setTimeout(f, 20));
      const langkah = t => { while (saat.length && saat[0][0] <= t) saat.shift()[1](c); const q = f(t); if (q) c.update(1 / 60, { idleRpm: 780, maxRpm: 6500, gear: 'D', speed: 0, gearIndex: 0, throttleAmount: 0, ...q }); };
      for (let i = 1; i / 60 < detik - .01; i++) { const t = Math.ceil(i / 60 * SR / 128) * 128 / SR; C.suspend(t).then(() => { langkah(t); C.resumeAsli(); }); } langkah(0); const x = (await C.startRendering()).getChannelData(0); return { x, c };
    };
    window.keras = (x, a, b) => { let s = 0; const i = Math.round(a * SR), j = Math.round(b * SR); for (let n = i; n < j; n++) s += x[n] * x[n]; return db(Math.sqrt(s / (j - i))); };
    window.puncak = x => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return m; };
    window.lompat = (x, a, b, w = .32) => { let m = 0, l = null; for (let t = a; t + w < b; t += .1) { const k = keras(x, t, t + w); if (l !== null) m = Math.max(m, Math.abs(k - l)); l = k; } return m; };
    window.nada = (x, f, a, w) => { let c = 0, s = 0; const n = Math.round(w * SR), i = Math.round(a * SR); for (let k = 0; k < n; k++) { const h = .5 - .5 * Math.cos(2 * Math.PI * k / n), q = 2 * Math.PI * f * k / SR; c += x[i + k] * h * Math.cos(q); s += x[i + k] * h * Math.sin(q); } return db(Math.hypot(c, s) * 4 / n / Math.SQRT2); };
    // klik = sampel yang melompat jauh di atas sekitarnya: selisih ketiga dibanding rata-ratanya di 20 ms
    window.klik = (x, a, b) => { let m = 0; const n = 960; for (let i = Math.round(a * SR); i + n < b * SR; i += n) { let s = 0, q = 0; for (let k = i + 3; k < i + n; k++) { const d = Math.abs(x[k] - 3 * x[k - 1] + 3 * x[k - 2] - x[k - 3]); s += d * d; q = Math.max(q, d); } m = Math.max(m, q / Math.sqrt(s / n + 1e-14)); } return m; };
  });
  // sambungan: bantalan sebelum dan sesudah putaran harus sama dengan ujung lainnya
  const sambung = await p.evaluate(async info => { const C = new OfflineAudioContext(1, 1, 48000), H = []; for (const l of info.loops) { const d = await C.decodeAudioData(await (await fetch('/aset/suara/avanza/' + l.file)).arrayBuffer()), x = d.getChannelData(0), a = Math.round(info.pad * 48000), n = l.dur * 48000; let e = 0, s = 0; for (let i = -2400; i < 2400; i++) { const u = x[a + i], v = x[a + Math.round(n) + i]; e += (u - v) ** 2; s += u * u; } H.push([l.file, 10 * Math.log10(e / s), Math.abs(n - Math.round(n)), d.duration - l.dur - 2 * info.pad]); } return H; }, info);
  lapor('tiap putaran menyambung rata', sambung.every(([, e, n, d]) => e < -15 && n < 1e-3 && Math.abs(d) < .02), 'selisih di sambungan ' + sambung.map(s => s[1].toFixed(0)).join(' ') + ' dB');
  // tenaga nada tinggi 3 milidetik tepat di sambungan, dibanding di denyut pembakaran lain dari putaran yang sama
  const detak = await p.evaluate(async () => { const { c } = await main(.1, () => ({ rpm: 780 })), { info, putar, awal } = c.isiAvanza; return info.loops.map((l, i) => { const x = putar[i].getChannelData(0), a = Math.round(awal[i] * 48000), n = Math.round(l.dur * 48000), k = Math.round(l.rpm / 30 * l.dur), y = j => x[a + ((j % n) + n) % n], H = []; for (let q = 0; q < k; q++) { const t = Math.round(q * n / k); let s = 0; for (let j = t - 72; j < t + 72; j++) s += (y(j) - 3 * y(j - 1) + 3 * y(j - 2) - y(j - 3)) ** 2; H.push(10 * Math.log10(s + 1e-15)); } const [d, ...L] = H; return d - L.sort((u, v) => u - v)[Math.floor(L.length / 2)]; }); });
  lapor('tidak ada detak di sambungan', detak.every(v => v < 3.2), detak.map(f => f.toFixed(1)).join(' ') + ' dB di atas denyut lain');
  diminta = [];

  for (const gas of [0, 1]) {
    const s = await p.evaluate(async gas => { const { x } = await main(14, t => ({ rpm: 750 * (6500 / 750) ** Math.min(1, t / 13), throttleAmount: gas })); return { puncak: puncak(x), lompat: lompat(x, .6, 13), klik: klik(x, .5, 13.5), awal: keras(x, .6, 1.6), akhir: keras(x, 12.5, 13.5) }; }, gas);
    lapor(`750 ke 6500 rpm, gas ${gas ? 'dibuka' : 'dilepas'}`, s.puncak < .7 && s.puncak > .03 && s.lompat < 2 && s.klik < 14 && s.akhir > s.awal - 1, `puncak ${s.puncak.toFixed(2)}, lompatan ${s.lompat.toFixed(1)} dB, klik ${s.klik.toFixed(1)}, ${s.awal.toFixed(0)} > ${s.akhir.toFixed(0)} dB`);
  }
  // tepat di tengah dua putaran keduanya berbunyi: nada pembakarannya harus pas, dan kerasnya tidak naik turun
  for (const gas of [0, 1]) {
    const H = []; const R = info.loops.filter(l => (l.gas ?? gas) === gas).map(l => l.rpm).sort((a, b) => a - b), T = R.slice(1).map((r, i) => Math.sqrt(r * R[i]));
    for (const rpm of T) H.push(await p.evaluate(async ([rpm, gas]) => { const { x } = await main(4, () => ({ rpm, throttleAmount: gas })), f = rpm / 30, K = []; for (let t = .8; t < 3.4; t += .2) K.push(nada(x, f, t, .4)); return [Math.max(...K) - Math.min(...K), nada(x, f, .8, 2.4) - nada(x, f * 1.09, .8, 2.4)]; }, [rpm, gas]));
    lapor(`di antara dua putaran tidak saling meniadakan, gas ${gas ? 'dibuka' : 'dilepas'}`, H.every(([a, b]) => a < 4 && b > 12), 'naik turun ' + H.map(h => h[0].toFixed(1)).join(' ') + ' dB, nada pas ' + H.map(h => h[1].toFixed(0)).join(' ') + ' dB');
  }
  // Keras tiap pita, keras menurut telinga (k), dan keras di speaker HP (hp: hanya di atas 400 Hz), di putaran tetap
  await p.evaluate(() => { window.pita = (x, a = 48000, n = 65536) => { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[a + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n));
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const q = re[i]; re[i] = re[j]; re[j] = q; } }
    for (let L = 2; L <= n; L <<= 1) for (let k = 0; k < L / 2; k++) { const c = Math.cos(2 * Math.PI * k / L), s = -Math.sin(2 * Math.PI * k / L); for (let i = k; i < n; i += L) { const j = i + L / 2, u = re[j] * c - im[j] * s, v = re[j] * s + im[j] * c; re[j] = re[i] - u; im[j] = im[i] - v; re[i] += u; im[i] += v; } }
    const T = [200, 400, 800, 1600, 3000, 6000], B = [0, 0, 0, 0, 0]; let K = 0, H = 0; for (let i = 1; i < n / 2; i++) { const f = i * 48000 / n, e = re[i] ** 2 + im[i] ** 2, w = e * (f * f / (f * f + 3600)) ** 2 * (1 + (f / 1500) ** 2 * 1.585) / (1 + (f / 1500) ** 2), q = (f / 400) ** 4; K += w; H += w * (q / (1 + q)) ** 2; for (let j = 0; j < 5; j++) if (f >= T[j] && f < T[j + 1]) B[j] += e; } const d = v => 10 * Math.log10(v * 16 / 3 / n / n + 1e-15); return { b: B.map(d), k: d(K), hp: d(H) }; }; });
  const ukur = (tipe, gas, R) => p.evaluate(async ([tipe, gas, R]) => { const H = []; for (const rpm of R) H.push(pita((await main(2.6, () => ({ rpm, throttleAmount: gas }), { tipe })).x)); return H; }, [tipe, gas, R]);
  const f1 = v => v.toFixed(1), RP = [800, 1000, 1150, 1400, 1800, 2200, 3000, 4000];
  for (const gas of [0, .3]) {
    const A = await ukur('avanza', gas, RP), E = await ukur('mpv', gas, RP), D = gas ? (await ukur('avanza', 0, [800]))[0] : A[0], geser = [1, 2].map(i => Math.max(...A[i].b.map((v, j) => Math.abs(v - D.b[j])))), turun = Math.max(...A.slice(1).map((a, i) => A[i].k - a.k));
    if (!gas) lapor('terang suaranya tidak melompat dari diam ke 1150 rpm', geser[1] < 2.5 && geser[0] < 3.5, `pita yang paling berubah ${f1(geser[0])} dB di 1000, ${f1(geser[1])} dB di 1150 rpm`);
    lapor(`di speaker HP tidak mengecil waktu jalan, gas ${gas}`, A.every((a, i) => a.hp > D.hp - 1.5 && a.hp > E[i].hp - 4), `diam ${f1(D.hp)}, jalan ${A.slice(1).map(a => f1(a.hp)).join(' ')} dB; dibanding Ertiga ${A.map((a, i) => f1(a.hp - E[i].hp)).join(' ')}`);
    lapor(`makin tinggi putarannya makin keras, gas ${gas}`, turun < .8, A.map(a => f1(a.k)).join(' ') + ' dB');
  }
  // Ertiga dan truk harus tetap seperti sebelum ada Avanza. Angka acuannya (dB: rms, rms selisih antar sampel) diukur dari js/suara.js sebelum itu
  const LAMA = { mpv: [[780, 0, -27.50, -50.90], [780, 1, -27.51, -45.78], [2200, 0, -24.44, -48.79], [2200, 1, -23.73, -43.46], [5000, 0, -26.85, -52.16], [5000, 1, -22.09, -40.10]], trailer: [[650, 0, -22.78, -53.95], [650, 1, -21.89, -49.47], [1400, 0, -22.21, -51.67], [1400, 1, -20.49, -47.63], [2200, 0, -18.98, -51.68], [2200, 1, -19.98, -47.12]] };
  for (const tipe in LAMA) { const e = await p.evaluate(async ([tipe, L]) => { let m = 0; for (const [rpm, gas, a, b] of L) { const { x } = await main(3, () => ({ rpm, throttleAmount: gas, speed: 8 }), { tipe }); m = Math.max(m, Math.abs(keras(x, 1, 2.8) - a), Math.abs(keras(x.map((v, i) => i ? v - x[i - 1] : 0), 1, 2.8) - b)); } return m; }, [tipe, LAMA[tipe]]); lapor(`${tipe === 'mpv' ? 'Ertiga' : 'truk'} tidak berubah`, e < .5, `beda paling besar ${e.toFixed(2)} dB dari yang lama`); }

  const pindah = await p.evaluate(async () => { const { x } = await main(8, t => { const q = t % 2 / 2; return { rpm: 3000 + q * 2900, throttleAmount: 1, gearIndex: Math.floor(t / 2), shifting: t > 1 && t % 2 < .24, speed: 5 + t * 3 }; }); return { klik: klik(x, .5, 7.9), puncak: puncak(x), lompat: lompat(x, .6, 7.9) }; });
  lapor('gas penuh dengan pindah gigi', pindah.klik < 14 && pindah.puncak < .7 && pindah.lompat < 5, `klik ${pindah.klik.toFixed(1)}, puncak ${pindah.puncak.toFixed(2)}, lompatan ${pindah.lompat.toFixed(1)} dB`);
  const tempat = await p.evaluate(async () => { const f = () => ({ rpm: 3000, throttleAmount: 1 }), tinggi = x => { let s = 0; for (let i = 48000; i < 96000; i++) s += (x[i] - x[i - 1]) ** 2; return 10 * Math.log10(s); }; return [tinggi((await main(2, f)).x), tinggi((await main(2, f, { kamera: 'dalam' })).x)]; });
  lapor('di dalam kabin lebih redup', tempat[0] - tempat[1] > 5, `nada tinggi turun ${(tempat[0] - tempat[1]).toFixed(0)} dB`);

  const S = await p.evaluate(async () => {
    const diam = () => ({ rpm: 780 }), minta = [[0, c => c.stater()]], H = {}; let r;
    r = await main(4, diam, { saat: [...minta] }); H.ada = [keras(r.x, .3, .7), keras(r.x, 2.5, 3.5), lompat(r.x, .2, 3.8), klik(r.x, .1, 3.8), puncak(r.x)]; H.lepas = r.c._stater === null;
    const tanpa = (await main(4, diam)).x; H.beda = (() => { let e = 0, s = 0; for (let i = 0; i < 48000; i++) { e += (r.x[i] - tanpa[i]) ** 2; s += tanpa[i] ** 2; } return e / s; })();
    r = await main(3, t => t < .4 ? { rpm: 780 } : { rpm: 2500, throttleAmount: 1 }, { saat: [...minta] }); H.gas = keras(r.x, .55, .8) - keras(r.x, 2, 2.8);
    r = await main(2, diam, { saat: [[0, c => { c.setMuted(true); c.stater(); }]] }); H.mati = r.c._stater === null && r.c._staterMinta === 0 && r.c._hidup === undefined;
    r = await main(4, diam, { saat: [...minta], keadaan: t => t < 2 ? 'suspended' : 'running' }); H.kunci = r.c._hidup === undefined;
    r = await main(2, t => t < .4 ? diam() : null, { saat: [...minta, [.4, c => c.stop()]] }); H.henti = keras(r.x, 1, 2);
    r = await main(1, diam, { tipe: 'mpv', saat: [...minta] }); H.lain = r.c._hidup === undefined; return H;
  });
  lapor('stater terdengar lalu mesin menyala', S.beda > .5 && S.lepas && S.ada[0] > -45 && S.ada[2] < 5 && S.ada[3] < 16 && S.ada[4] < .7 && Math.abs(S.ada[0] - S.ada[1]) < 8, `stater ${S.ada[0].toFixed(0)} dB, diam ${S.ada[1].toFixed(0)} dB, lompatan ${S.ada[2].toFixed(1)} dB, klik ${S.ada[3].toFixed(1)}`);
  lapor('digas selagi stater: mesin langsung bunyi', S.gas > -5, S.gas.toFixed(1) + ' dB dibanding biasanya'); lapor('stater diam kalau suara mati, audio terkunci lama, atau mobil lain', S.mati && S.kunci && S.lain, [S.mati, S.kunci, S.lain].join(' ')); lapor('stater ikut berhenti', S.henti < -80, S.henti.toFixed(0) + ' dB');

  diminta = []; const G = await p.evaluate(async () => {
    const f = () => ({ rpm: 2000, throttleAmount: .5 }), T = async (tipe, saat) => { const r = await main(5, f, { tipe, saat }); return { x: r.x, c: r.c }; };
    const lurus = await T('mpv', []), polos = { av: lurus.c.av, isi: lurus.c.isiAvanza }; window.sebelum = 1;
    const bolak = await T('avanza', [[1, c => { window.lama = c.av.map(a => a.src); c.setVehicleType('mpv'); }], [2, c => c.setVehicleType('avanza')], [3, c => c.setVehicleType('mpv')]]);
    const turbo = await T('avanza', []); return { polos: polos.av === null && polos.isi === null, balik: Math.abs(keras(bolak.x, 4, 5) - keras(lurus.x, 4, 5)), lompat: klik(bolak.x, .5, 4.9), av: bolak.c.av, diesel: !!bolak.c.sampleSources.diam, tanpaDiesel: turbo.c.sampleSources.diam === null, dorong: turbo.c._boost, buang: lama.length };
  });
  lapor('ganti mobil sambil jalan', G.balik < 1 && G.lompat < 16 && G.av === null && G.diesel, `beda ${G.balik.toFixed(2)} dB, klik ${G.lompat.toFixed(1)}`); lapor('tanpa diesel dan turbo', G.tanpaDiesel && G.dorong === 0, 'sumber diesel dilepas'); lapor('mobil lain tidak memegang isinya', G.polos, 'av dan isiAvanza kosong');
  const p2 = await b.newPage(); let n = 0; p2.on('request', r => { if (r.url().includes('/avanza/')) n++; }); await p2.route('**/kosong.html', r => r.fulfill({ contentType: 'text/html', body: '<html></html>' })); await p2.goto(`http://localhost:${P}/kosong.html`);
  await p2.evaluate(async () => { const { CarSound } = await import('/js/suara.js'); window.c = new CarSound(); c.init(); c.setVehicleType('mpv'); }); await new Promise(f => setTimeout(f, 700)); const n0 = n; await p2.evaluate(() => c.setVehicleType('avanza')); await p2.waitForFunction(() => c.av, null, { timeout: 10000 }); await p2.close();
  lapor('dimuat hanya kalau dipilih', n0 === 0 && n === info.loops.length + 2, `${n0} lalu ${n} berkas`);
  // unduhan menggantung: sesi pertama diam 4 detik lalu mesin lama, sesi berikutnya langsung mesin lama
  await p.route('**/avanza/info.json', () => {}); const M = await p.evaluate(async () => { const { x } = await main(9, () => ({ rpm: 2000, throttleAmount: .5 }), { siap: false, saat: [[6, c => { c.stop(); c.setVehicleType('avanza'); }]] }); return [keras(x, 1, 3.8), keras(x, 5, 6), keras(x, 6.5, 8.5)]; }); await p.unroute('**/avanza/info.json');
  lapor('unduhan menggantung: hanya sekali menunggu', M[0] < -60 && M[1] > -45 && M[2] > -45, M.map(v => v.toFixed(0)).join(' ') + ' dB');
  await p.route('**/avanza/naik-3900.mp3', r => r.abort()); const F = await p.evaluate(async () => { const r = await main(3, () => ({ rpm: 2000, throttleAmount: .5 })); return { gagal: r.c._avGagal, av: r.c.av, keras: keras(r.x, 1.5, 3) }; });
  lapor('berkas gagal: memakai mesin yang lama', F.gagal && F.av === null && F.keras > -45, F.keras.toFixed(0) + ' dB');
} finally { await b.close(); srv.kill(); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
