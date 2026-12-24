// Pemain yang hanya menurut petunjuk di layar, dengan macam-macam reaksi: latihan harus bisa diselesaikan dari petunjuknya saja. Jalankan: node uji/patuh.mjs [mobil|truk]
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { Mobil, otomatis, LANGKAH as H } from '../js/gerak.js'; import { Tabrakan } from '../js/tabrak.js'; import { LATIHAN, untukPapan, MULAI_MUNDUR, MULAI_PARALEL } from '../js/latihan.js';
const p = f => new URL('../maps/tult/jalur/' + f, import.meta.url), D = JSON.parse(fs.readFileSync(p('mobil.json'))), B = new Uint8Array(zlib.inflateSync(fs.readFileSync(p('mobil.bin'))));
// tombol yang disebut petunjuk, kecuali yang disuruh dilepas
export const tombol = s => { if (/Lepas semua/.test(s) || /\[W\] maju, \[S\] mundur/.test(s)) return {}; const u = s.replace(/[Ll]epas (\[[WASD]\])/g, ''), a = k => u.includes(`[${k}]`); return { gas: a('W'), rem: a('S'), kiri: a('A'), kanan: a('D') }; };
// mulai = letak ban belakang (kerangka latihan) waktu berhenti di daerah hijau
export function mobil(id, { mulai, reaksi, lama = 45, rekam = null }) {
  const L = LATIHAN.find(l => l.id === id).buat(), P = new Tabrakan(D, B), R = L.rangka; P.pasang(L.mobil || [], L.kerucut); const m = new Mobil(...R.ke(...mulai), R.t0, 'D'); Object.assign(m, { batas: L.batas || 0, tunggu: L.tunggu || 0, auto: true }); const A = []; let t = 0, dulu = '';
  while (t < lama) { const h = L.perbarui(m, t + 3, P); if (h.selesai) return { ok: h.selesai.lulus, t, isi: h.selesai.judul + ' | ' + h.selesai.baris.map(b => b.join(' ')).join(', ') }; const q = untukPapan(h); if (rekam && q.teks !== dulu) rekam.push([t, dulu = q.teks, ...R.dari(m.x, m.y), m.t - R.t0, m.s, m.v]);
    A.push(q); const i = tombol(A[Math.max(0, A.length - 1 - Math.round(reaksi / H))].tombol || ''); m.satu(H, otomatis(m, i, H), P); const c = P.tumbuk(m, H); if (c) return { ok: false, t, isi: `kena ${c.jenis}: ${q.teks}` }; P.gerakkan(H); t += H; }
  return { ok: false, t, isi: 'waktu habis: ' + untukPapan(L.perbarui(m, t + 3, P)).teks };
}
// HP: mobil merayap sendiri, kakinya menahan di sekitar 2,5 km/jam, jari memutar 1,2 putaran per detik ke arah yang disebut petunjuk
export function mobilHP(id, { mulai, reaksi, lama = 90 }) {
  const L = LATIHAN.find(l => l.id === id).buat(), P = new Tabrakan(D, B), R = L.rangka; P.pasang(L.mobil || [], L.kerucut); const m = new Mobil(...R.ke(...mulai), R.t0, 'D'); Object.assign(m, { batas: L.batas || 0, tunggu: L.tunggu || 0, auto: false }); const A = []; let t = 0, s = 0;
  while (t < lama) { const h = L.perbarui(m, t + 3, P); if (h.selesai) return { ok: h.selesai.lulus, t, isi: h.selesai.judul + ' | ' + h.selesai.baris.map(b => b.join(' ')).join(', ') }; A.push(h.teks); const f = A[Math.max(0, A.length - 1 - Math.round(reaksi / H))], g = f.match(/pindah ke ([PRD])/i)?.[1]; if (g && m.v === 0) m.gigi = g;
    const mau = /ke kiri|buntut/.test(f) ? 1.75 : /ke kanan|sejajar|^Mundur pelan, rem/.test(f) ? -1.75 : 0; s += Math.max(-1.2 * H, Math.min(1.2 * H, mau - s)); const rem = !!g || /^Berhenti|^Putar/.test(f) || Math.abs(m.v) > .7 || /^Mundur lurus/.test(f) && R.dari(m.x, m.y)[1] - .74 < .55;
    m.satu(H, { rem, setir: s }, P); const c = P.tumbuk(m, H); if (c) return { ok: false, t, isi: `kena ${c.jenis}: ${h.teks}` }; P.gerakkan(H); t += H; }
  return { ok: false, t, isi: 'waktu habis: ' + L.perbarui(m, t + 3, P).teks };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let gagal = 0; const lapor = (n, ok, isi) => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', isi); }, mana = process.argv[2] || 'mobil truk';
  const kumpul = (n, h, boleh = 0) => { const b = h.filter(r => !r.ok), k = {}; for (const r of b) k[r.isi.slice(0, 70)] = (k[r.isi.slice(0, 70)] || 0) + 1; lapor(n, b.length <= boleh, `${h.length - b.length} dari ${h.length}` + Object.entries(k).map(([a, n]) => ` | ${n}x ${a}`).join('')); };
  if (mana.includes('mobil')) for (const [id, X, y] of [['paralel', MULAI_PARALEL, -3.45], ['mundur', MULAI_MUNDUR, 7]]) for (const reaksi of [.2, .3, .4, .5]) kumpul(`${id}, reaksi ${reaksi} detik, dari seluruh daerah hijau`, [0, 1, 2, 3, 4, 5].map(i => mobil(id, { mulai: [X[0] + (X[1] - X[0]) * i / 5, y], reaksi })));
  if (mana.includes('mobil')) for (const [id, X, y] of [['paralel', MULAI_PARALEL, -3.45], ['mundur', MULAI_MUNDUR, 7]]) kumpul(`${id}, HP, reaksi 0.3 dan 0.5 detik, dari seluruh daerah hijau`, [.3, .5].flatMap(reaksi => [0, 1, 2, 3].map(i => mobilHP(id, { mulai: [X[0] + (X[1] - X[0]) * i / 3, y], reaksi }))), 0);
  if (mana.includes('truk')) { const { main, patuh, acak } = await import('./latihan-truk.mjs');
    { // petunjuk belok siku harus sempat dibaca: tidak ada yang tampil kurang dari sedetik (Maju pelan di awal tidak dihitung: tombolnya sama dengan petunjuk berikutnya)
      const T = []; let t0 = 0, dulu = ''; main('truk-belok', (m, L, h, t) => { if (h.teks !== dulu) { if (dulu && dulu !== 'Maju pelan') T.push([dulu, t - t0]); dulu = h.teks; t0 = t; } return patuh(m, L, h, t); }, { reaksi: .4 }); const [n, d] = T.reduce((a, b) => b[1] < a[1] ? b : a); lapor('belok siku: petunjuk yang paling sebentar', d >= 1, `${d.toFixed(1)} detik: ${n}`); }
    for (const [id, R, boleh] of [['truk-belok', [.2, .3, .4, .5, .6, .7, .85, 1], 1], ['truk-petak', [.2, .3, .4, .5, .6, .7], 1]]) kumpul(`${id}, keyboard, reaksi ${R[0]} sampai ${R.at(-1)} detik`, R.flatMap(reaksi => [1, 2].map(n => { const r = acak(n * 31 + reaksi * 100); return main(id, patuh, { reaksi, lama: 160, geser: [(r() - .5) * .3, (r() - .5) * .2, (r() - .5) * .02] }); })), boleh);
    // HP: gas ditahan sampai kecepatan tertentu, jari memutar sekian putaran selama petunjuknya minta lalu diam, tidak mengikuti rumus apa pun
    const jari = (cepat, dalam, laju) => { let s = 0, dulu = 0, p = 0; return (m, L, h) => { const f = h.teks, g = f.match(/pindah ke ([PRD])/i)?.[1]; if (g || /^Berhenti/.test(f)) { if (g && m.v === 0) m.gigi = g; return { rem: true, setir: null }; } const maju = /^Maju|maju dulu/i.test(f), mau = maju ? 'D' : 'R'; if (m.gigi !== mau) { if (m.v === 0) m.gigi = mau; return { rem: true }; }
      const a = /(putar|[Ss]etir|sambil) ke kiri/.test(f) ? 1 : /(putar|setir|sambil) ke kanan/.test(f) ? -1 : 0; if (a !== dulu) { dulu = a; s = m.s; p = 0; } if (a && p < dalam) { p += cepat * H; s = Math.max(-2.25, Math.min(2.25, s + a * cepat * H)); } return { setir: a ? s : null, gas: Math.abs(m.v) < laju / 3.6 }; }; };
    for (const laju of [2, 3, 4]) kumpul(`truk-petak, HP, gas sampai ${laju} km/jam`, [.5, 1].flatMap(d => [[.9, .5], [1.2, .45], [1.5, .3]].map(([c, reaksi]) => main('truk-petak', jari(c, d, laju), { papan: false, reaksi, lama: 200 }))), 1);
    const belok = (cepat, laju) => { let s = 0, dulu = 0; return (m, L, h) => { const f = h.teks, g = f.match(/pindah ke ([PRD])/i)?.[1]; if (g) { if (m.v === 0) m.gigi = g; return { rem: true, setir: 0 }; } const rem = /^Berhenti|rem dulu/.test(f), a = /ke kiri|kiri dulu/.test(f) ? 1 : /kanan/.test(f) ? -1 : 0; if (a) s = Math.max(-2.25, Math.min(2.25, (a === dulu ? s : m.s) + a * cepat * H)); dulu = a; return { setir: a ? s : null, gas: !rem && m.v < laju / 3.6, rem }; }; };
    kumpul('truk-belok, HP, jari pelan, gas ditahan terus', [.8, 1.2].flatMap(c => [8, 20].flatMap(v => [.3, .5].map(reaksi => main('truk-belok', belok(c, v), { papan: false, reaksi })))));
  }
  { const m = new Mobil(0, 0, 0, 'D'); m.auto = true; let maks = 0, s = 0; for (let t = 0; t < 2; t += H) { m.satu(H, otomatis(m, t < 1 ? { kiri: 1 } : {}, H)); maks = Math.max(maks, Math.abs(m.s - s) / H); s = m.s; } lapor('setir waktu diam diputar secepat tangan orang', maks < 3, maks.toFixed(1) + ' putaran per detik'); }
  process.exitCode = gagal ? 1 : 0; console.log(gagal ? gagal + ' gagal' : 'semua lulus');
}
