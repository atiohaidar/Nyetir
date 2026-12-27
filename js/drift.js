// Course drift: donat, angka delapan, drift tikungan, dan parkir drift. Isinya sopir contoh (masukan untuk Mobil sungguhan, bukan animasi), petunjuk selagi menyetir, penilaian, dan ulasannya. Dipakai lewat antarmuka yang sama dengan js/manuver.js.
// Tidak bergantung pada Three.js atau halaman, jadi bisa diuji di Node (uji/drift.mjs).
// Fisikanya tidak diubah dan tidak dibantu. Di aspal kering mesin 1.500 cc tidak kuat menahan drift (diukur: tidak ada sudut yang bertahan), jadi tiga latihan pertama memakai aspal yang dibasahi: licinnya BASAH kali aspal kering, sama untuk semua ban dan semua mobil.
// Kerangka tiap latihan: titik asal = tempat di TEMPAT, x = arah hidung mobil waktu mulai, y = kiri. Sudut buntut (derajat) positif = hidungnya lebih menghadap ke dalam belokan daripada arah jalannya
import { Mobil, LANGKAH } from './gerak.js'; import { rapikanJenis, spekMobil } from './kendaraan.js'; import { licin } from './tanah.js';
const G = 180 / Math.PI, jepit = (v, a, b) => Math.min(b, Math.max(a, v)), sudut = a => Math.atan2(Math.sin(a), Math.cos(a)), km = v => Math.abs(v) * 3.6;
const rangka = (ox, oy, t0) => { const c = Math.cos(t0), s = Math.sin(t0); return { t0, ke: (x, y) => [ox + x * c - y * s, oy + x * s + y * c], dari: (x, y) => [(x - ox) * c + (y - oy) * s, (y - oy) * c - (x - ox) * s] }; };
const koma = (v = 0, n = 1) => v.toFixed(n).replace('.', ','), der = v => Math.round(v) + '°', dtk = v => koma(v) + ' detik', meter = v => koma(v) + ' m', laju = v => Math.round(km(v)) + ' km/jam';
const keSetir = (d, { ATUR: A, MENTOK }) => A.putaran * Math.tan(jepit(d, -MENTOK, MENTOK)) / Math.tan(MENTOK);  // sudut roda depan (rad) menjadi putaran setir

// ---------- aspal basah: kotak berpojok bulat di kerangka latihannya. Pinggirnya berangsur setengah meter
export const BASAH = .55;
const kotakBasah = (R, [x0, y0, x1, y1], bulat = 4) => { const [x, y] = R.ke((x0 + x1) / 2, (y0 + y1) / 2); return { x, y, t: R.t0, c: Math.cos(R.t0), s: Math.sin(R.t0), p: (x1 - x0) / 2, l: (y1 - y0) / 2, bulat, gesek: BASAH }; };

// ---------- melihat mobilnya: r = 1 berbelok ke kiri, -1 ke kanan. Semua hasilnya seolah-olah berbelok ke kiri. d = jarak titik berat ke kerucut (cx, cy), vt = laju mengitarinya, kutub = letaknya terhadap kerucut
function lihat(m, R, r = 1, cx = 0, cy = 0) {
  const B = m.spek.BADAN.b, a = m.t - R.t0, c = Math.cos(a), s = Math.sin(a), vy = m.vl + m.w * B, V = Math.hypot(m.v, vy), [x0, y0] = R.dari(m.x, m.y), x = x0 + B * c, y = y0 + B * s, gx = x - cx, gy = y - cy, d = Math.hypot(gx, gy) || .01, vx = m.v * c - vy * s, vY = m.v * s + vy * c;
  return { r, V, x, y, a, b: V < 1 ? 0 : -Math.atan2(vy, m.v) * G * r, d, vr: (vx * gx + vY * gy) / d, vt: r * (vY * gx - vx * gy) / d, w: m.w * r, arah: Math.atan2(vY, vx), kutub: Math.atan2(gy, gx) };
}

// ---------- sopir contoh. Tangannya paling cepat 2,6 putaran per detik, masukannya sama dengan jari di HP
const sopirkan = pikir => R => { let s = 0; const d = { tahap: 1, gerak: false, selesai: false, lama: 0, ke(n) { d.tahap = n; d.lama = 0; }, langkah(m, h) { const [mau, i] = pikir(d, m, R, h); d.lama += h; s += jepit(jepit(mau, -m.spek.ATUR.putaran, m.spek.ATUR.putaran) - s, -2.6 * h, 2.6 * h); return { jari: true, setir: s, ...i }; } }; return d; };
// menahan buntutnya di tikungan: setir membalas buntutnya, gas menjaga lajunya
const luncurkan = (m, q, R, A = BUSUR) => { const e = q.d - R + q.vr * A.vr, V = Math.sqrt(A.v * BASAH * 9.81 * R), b = A.B + jepit(e * A.eb, -8, 14); return [keSetir(-q.b / G + (b - q.b) * A.ks + (q.vt / q.d + e * A.ke - q.w) * A.kw, m.spek), jepit(A.g0 + (V - q.V) * A.gv + (b - q.b) * A.gb - e * A.ge, 0, 1)]; };
// tangan sopirnya: dicari dengan coba-coba di map sungguhan sampai putarannya tetap di jarak yang sama walau awalnya bergeser satu meter
const BUSUR = { vr: .6, v: .88, B: 28, eb: 4, ks: .024, ke: .05, kw: .4, g0: .5, gv: .2, gb: .012, ge: .16 };
// Donat: berangkat dari diam, setir mentok, gas penuh terus. Ban belakang yang diputar mesin kehabisan pegangan, buntutnya keluar pelan-pelan, lalu setirnya tinggal dikembalikan ke tengah. Putarannya pelan (15 km/jam),
// dan buntutnya berubah cukup lambat untuk dituruti orang yang bereaksi setengah detik. Yang dimasuki sambil kencang tidak: diukur, terlambat seperlima detik saja sudah lepas
const DONAT = { mentok: 1.207, keluar: 11.76, B: 10.861, ramal: .353, k: .051, tengah: .289, gas: 1.242, laju: 3.262 }, DONAT2 = { mentok: 1.75, keluar: 7.467, B: 10.491, ramal: .198, k: .01, tengah: -.316, gas: 1.574, laju: 2.029 };  // DONAT2 = lingkaran kedua angka delapan, masuknya sambil berjalan pelan
function putari(d, m, q, h, D = DONAT) {
  if (!d.bagian) { d.bagian = 1; d.sapu = 0; d.lalu = q.b; d.naik = 0; } d.naik += ((q.b - d.lalu) / LANGKAH - d.naik) * LANGKAH * 10; d.lalu = q.b; const e = q.b + D.ramal * d.naik; if (d.bagian === 1) { if (e > D.keluar) d.bagian = 2; else return [D.mentok, 1]; }
  if (q.b > LUNCUR) d.sapu += Math.max(0, q.vt) / q.d * h * G; return [jepit(D.tengah - (e - D.B) * D.k, -1.3, 1.7), jepit(D.gas + (D.laju - q.V) * .4, .5, 1)];
}

const SOPIR = {
  donat: () => sopirkan((d, m, R, h) => { const q = lihat(m, R); if (d.tahap === 1) { if (d.lama < .9) return [DONAT.mentok, {}]; d.ke(2); d.gerak = true; } const [s, gas] = putari(d, m, q, h); if (d.tahap === 2 && d.bagian > 1) d.ke(3); if (d.tahap === 3 && d.lama > 1.6) d.ke(4); if (d.sapu >= 372) d.selesai = true; return [s, { gas }]; }),
  // sesudah lingkaran pertama gasnya dilepas dan setirnya mengikuti buntutnya sampai lurus, mobilnya menggelinding ke samping kerucut kedua, lalu digas lagi sambil belok kanan
  delapan: () => sopirkan((d, m, R, h) => {
    const [X, Y] = KEDUA, r = d.dua ? -1 : 1, q = lihat(m, R, r, d.dua ? X : 0, d.dua ? Y : 0); if (d.tahap === 1) { if (d.lama < .9) return [DONAT.mentok, {}]; d.ke(2); d.gerak = true; }
    if (d.tahap === 2 && d.sapu > SETENGAH + 5 && Math.abs(sudut(q.arah + CONTOH8.lepas)) < .1) { d.ke(3); d.dua = true; d.bagian = 0; return [0, {}]; }
    if (d.tahap === 3) { const e = tujuan(q, CONTOH8); if (Math.abs(q.b) > 14 && d.lama < 2) return [keSetir(q.b / G * r * -1, m.spek), {}]; if (e.sampai) d.ke(4); else return [jepit(e.tuju * 1.6, -1.2, 1.2), { gas: jepit(.25 + (CONTOH8.laju - q.V) * .5, 0, .6), rem: q.V > CONTOH8.laju + .6 ? .25 : 0 }]; }
    const [s, gas] = putari(d, m, q, h, d.dua ? DONAT2 : DONAT); if (d.tahap === 4 && d.sapu > 200) d.selesai = true; return [s * r, { gas }];
  }),
  // Avanza: gas penuh di tikungan membuang buntutnya, lalu gas dan setir menahannya. Ertiga: buntutnya cuma bisa dibuang rem tangan, dan sesudah tuasnya dilepas roda depannya yang menariknya lurus
  tikungan: jenis => sopirkan((d, m, R) => {
    const q = lihat(m, R, 1, 0, TIKUNG.R), T = TIKUNG[jenis], a = q.a * G; d.lalu ??= q.b; d.naik = (d.naik || 0) * .9 + (q.b - d.lalu) / LANGKAH * .1; d.lalu = q.b;
    if (d.tahap === 1) { if (R.dari(m.x, m.y)[0] < -.6) return [-q.a * 3 - q.y * .3, { gas: jepit((T.masuk / 3.6 - m.v) * .8 + .1, 0, 1) }]; d.ke(2); d.gerak = true; }
    if (d.tahap === 2) { if (jenis === 'avanza' ? q.b > 9 : q.b + d.naik * .15 > 22 || d.lama > 1.1) d.ke(3); else return jenis === 'avanza' ? [.8, { gas: 1 }] : [.7, { tangan: d.lama > .15 }]; }
    if (d.tahap === 3) { if (q.arah * G > T.keluar) d.ke(4); else if (jenis === 'avanza') { const [s, gas] = luncurkan(m, q, TIKUNG.R + 1, BUSUR); return [s, { gas }]; } else return [keSetir(-q.b * .3 / G, m.spek), {}]; }
    if (q.b < 6 && q.y > TIKUNG.gerbang[1] + 2.5) d.selesai = true; return [keSetir(jepit(-q.b / G + (Math.PI / 2 - q.a) * .6 - m.w * .15, -.6, .6), m.spek), { gas: q.b > 12 ? .1 : .5 }];
  }),
  parkir: () => sopirkan((d, m, R) => {
    const a = (m.t - R.t0) * G; if (d.tahap === 1) { if (R.dari(m.x, m.y)[0] < -.4) return [-a / G * 3 - R.dari(m.x, m.y)[1] * .2, { gas: 1 }]; d.ke(2); d.gerak = true; }
    if (d.tahap === 2) { if (a + m.w * G * .15 > 65) d.ke(3); else return [.9, { tangan: d.lama > .1 }]; } if (d.tahap === 3 && Math.hypot(m.v, m.vl) < 1.2) d.ke(4); if (d.tahap === 4 && Math.hypot(m.v, m.vl) < .05 && Math.abs(m.w) < .05) d.selesai = true; return [0, { tangan: true }];
  }),
};
const KEDUA = [12.8, -5], DELAPAN = { x: -.3, y: 5, lepas: .6 }, CONTOH8 = { x: -3, y: 5.979, lepas: .2, laju: 2.793 },  // kerucut kedua dari yang pertama (m), dan tempat mulai belok kanan dari kerucut kedua
  TIKUNG = { R: 10, gerbang: [19, 21], lebar: 24, avanza: { masuk: 20, keluar: 50 }, ertiga: { masuk: 30, keluar: 78 } };  // gerbang = tengah gerbang keluarnya, lebar = jarak kedua tiangnya

// ---------- tempatnya: halaman di belakang perpustakaan, beton rata tanpa mobil parkir. Dicari supaya sapuan mobilnya paling jauh dari rumput, pohon, dan tiang (uji/drift.mjs memeriksanya lagi di peta komputer dan HP)
const TEMPAT = { donat: [-236.5, -364, 90], delapan: [-239, -368, 100], tikungan: [-260, -372, 0], parkir: [-251.1, -377.35, 20] };
// mulai = tempat mobilnya menunggu, basah = aspal yang disiram (kerangka latihannya)
const BENTUK = {
  donat: { pelan: { 1: .4 }, mulai: [1.5, -6.4, 0], basah: [-13, -13, 13, 13], kerucut: [[0, 0]] },
  delapan: { pelan: { 1: .4, 3: .7 }, mulai: [1.5, -6.4, 0], basah: [-12, -15, 25, 12], kerucut: [[0, 0], KEDUA] },
  tikungan: { mulai: [-14, 0, 0], basah: [-1, -6, 31, 18], kerucut: [[3, 7], [TIKUNG.gerbang[0] - TIKUNG.lebar / 2, TIKUNG.gerbang[1]], [TIKUNG.gerbang[0] + TIKUNG.lebar / 2, TIKUNG.gerbang[1]]] },
  parkir: { pelan: { 4: .55 }, mulai: [-20, 0, 0], kerucut: [[0, 3.4], [0, -3.4]] },

};
// ke tempat mulai belok kanan di kerucut kedua: tuju = arahnya dari hidung (rad, kiri positif), sampai = sudah di sampingnya
const tujuan = (q, D = DELAPAN) => { const x = KEDUA[0] + D.x - q.x, y = KEDUA[1] + D.y - q.y; return { tuju: sudut(Math.atan2(y, Math.max(x, .5) + 1.5) - q.a), sampai: x < .3 + (q.auto ? 0 : q.jari ? q.V * .5 : 0) }; };
const PETAK = [8.4, 1.4, 18.4, 5.6];  // petak parkirnya (m): 10 x 4,2, dua kali lebih lega dari petak sungguhan karena masuknya sambil meluncur
const rataK = B => ({ ban: (x, y) => ({ z: 0, x: 0, y: 0, naik: false, gesek: licin(B, x, y), gulir: 1 }), tinggi: () => 0 }), DATAR = rangka(0, 0, 0);

// jalur contohnya di tanah rata, dari fisika yang sama. waktu 0 = manuvernya mulai. Tiap mobil punya contohnya sendiri, dihitung sekali
const LANGKAH_JALUR = Math.round(.05 / LANGKAH), simpan = {};
export function contohDrift(id, jenis) {
  jenis = rapikanJenis(jenis); const n0 = id + ' ' + jenis; if (simpan[n0]) return simpan[n0];
  const B = BENTUK[id], d = SOPIR[id](jenis)(DATAR), m = new Mobil(...B.mulai, 'D', jenis), K = rataK(B.basah && kotakBasah(DATAR, B.basah)), J = []; let t0 = null, n = 0, t = 0;
  for (; t < 60 && !d.selesai; t += LANGKAH) { const i = d.langkah(m, LANGKAH); if (d.gerak && t0 === null) t0 = t; if (n++ % LANGKAH_JALUR === 0) J.push({ x: m.x, y: m.y, t: m.t, v: m.v, b: lihat(m, DATAR).b, tahap: d.tahap, waktu: t }); m.satu(LANGKAH, i, K); }
  const akhir = { x: m.x, y: m.y, t: m.t, v: m.v, b: 0, tahap: d.tahap, waktu: t }; return simpan[n0] = { jalur: [...J, akhir].map(p => ({ ...p, waktu: p.waktu - (t0 || 0) })), lama: t, selesai: d.selesai };
}

// ---------- yang sama di keempatnya: mengukur buntut dan lajunya, mencatat jalurnya, dan mengurus yang keluar aspal, berhenti, atau kehabisan waktu
const P = (fase, teks, tombol, papan = teks) => ({ fase, teks, tombol, papan: [papan, tombol] });
// daftar putusan, yang paling pokok di atas: [ada?, judul kalau belum lulus, saran, peristiwa yang ditandai di gambar ulasannya]
const pilihPutusan = D => { const [, judul, saran, tanda] = D.find(q => q[0] && q[1]) || D.find(q => q[0]); return { judul, saran, tanda }; };
const ATURAN = { hp: .4, papan: .4 }, LUNCUR = 12, MELINTIR = 85;  // derajat: mulai dihitung meluncur, dan mulai dihitung melintir
const angka = {};
function acuan(id, jenis) {
  const n0 = id + ' ' + jenis; if (angka[n0]) return angka[n0]; angka[n0] = {}; const L = DRIFT[id].buat(null, false, jenis), d = L.contoh.sopir(), m = new Mobil(...L.contoh.mulai, L.contoh.gigi, jenis), K = rataK(L.basah); let h = {};
  for (let n = 0; n < 70 / LANGKAH && !h.selesai; n++) { if (n % 2 === 0) h = L.perbarui(m, n * LANGKAH); m.satu(LANGKAH, d.langkah(m, LANGKAH), K); }
  return angka[n0] = Object.fromEntries(h.selesai?.baris || []);
}
function latihan(id, jenis, { siap, batas, baris, putusan, jalan, judul, diam: bolehDiam = 6, penuh, pita }) {
  jenis = rapikanJenis(jenis); const B = BENTUK[id], R = rangka(TEMPAT[id][0], TEMPAT[id][1], TEMPAT[id][2] / G), C = contohDrift(id, jenis), mulai = [...R.ke(B.mulai[0], B.mulai[1]), R.t0 + B.mulai[2]], J = [];
  const q = { id, jenis, r: 1, cx: 0, cy: 0, f: 1, aksi: 1, b: 0, naik: 0, t: 0, dt: 0, puncak: 0, luncur: 0, jauhLuncur: 0, rata: 0, sambung: 0, putus: 0, dMaks: 0, terlama: 0, melintir: 0, senggol: 0, cepat: 0, tuasLama: 0, tanda: {} }; let t0 = 0, keluar = 0, henti = 0, tSampel = -1, lalu = null, bersalah = null, sedangLintir = false, jalanLama = 0;
  q.catat = (n, m) => { q.tanda[n] ??= { x: m.x, y: m.y, t: m.t, waktu: q.t }; };
  const ulasan = tanda => {
    const kamu = J.map(p => { const [x, y] = R.dari(p.x, p.y); return { x, y, t: p.t - R.t0, tahap: p.tahap, b: p.b, waktu: p.waktu }; }), contoh = C.jalur, titik = [['contoh', contoh], ['kamu', kamu]].flatMap(([milik, D]) => [2, 3, 4].flatMap(n => { const p = D.find(p => p.tahap === n); return p ? [{ milik, tahap: n, x: p.x, y: p.y, t: p.t }] : []; })), s = tanda && q.tanda[tanda], w0 = kamu.find(p => p.tahap > 1)?.waktu;
    return { contoh: contoh.map(({ x, y, t, tahap }) => ({ x, y, t, tahap })), kamu: kamu.map(({ x, y, t, tahap }) => ({ x, y, t, tahap })), lebar: 40, titik, jenisMobil: jenis, utuh: true, kerucut: B.kerucut, basah: B.basah, petak: B.petak,
      salah: s ? (([x, y]) => ({ x, y, t: s.t - R.t0, waktu: w0 == null ? null : s.waktu - w0 }))(R.dari(s.x, s.y)) : null,
      sudut: { pita, contoh: contoh.filter(p => p.waktu >= 0).map(p => [p.waktu, p.b]), kamu: w0 == null ? [] : kamu.filter(p => p.waktu >= w0).map(p => [p.waktu - w0, p.b]) } };
  };
  const semua = () => [...baris(q), ...(q.senggol ? [['Kerucut tersenggol', q.senggol + '', '0']] : [])].map(([n, v, c = acuan(id, jenis)[n]]) => c == null ? [n, v] : [n, v, c]);
  const nilai = paksa => { const p = pilihPutusan([...(paksa ? [paksa] : []), ...putusan(q)]); return { fase: 4, teks: p.judul || judul, tombol: '', papan: [p.judul || judul, ''], selesai: { lulus: !p.judul, judul: p.judul || judul, baris: semua(), saran: p.saran, ulasan: ulasan(p.judul && p.tanda) } }; };
  const L = {
    jenisMobil: jenis, mulai, gigi: 'P', gigiBebas: false, kamera: 'belakang', rangka: R, total: 4, kerucut: B.kerucut.map(p => R.ke(...p)), basah: B.basah ? kotakBasah(R, B.basah) : null, senggol() { q.senggol++; q.kena = true; }, penuh,
    garis: B.petak ? (([a, b, c, d]) => [[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]].map(g => g.map(p => R.ke(...p))))(B.petak) : undefined,
    ulasan: () => ulasan('keluar'), saran: () => pilihPutusan(putusan(q)).saran, ukur: () => ({ ...q, tanda: { ...q.tanda } }),
    contoh: { sopir: () => SOPIR[id](jenis)(R), mulai, gigi: 'D', lajuMulai: 0, pelan: { 2: .6, 3: .6, ...B.pelan }, lama: C.lama, asal: [...R.ke(0, 0), R.t0] },
    perbarui(m, t) {
      const dt = jepit(t - t0, 0, .1); t0 = t; Object.assign(q, lihat(m, R, q.r, q.cx, q.cy)); q.t = t; q.dt = dt; q.auto = m.auto; q.jari = !m.auto; q.setir = m.s * q.r; q.gas = m.gas; q.dMaks = Math.max(q.dMaks, q.d); q.catatDi = n => q.catat(n, m); q.stik = !!m.stik; q.belok = sudut(q.a); [q.gx, q.gy] = R.dari(m.x, m.y);
      if (lalu === null || lalu.r !== q.r) lalu = { b: q.b, r: q.r }; if (dt) q.naik += ((q.b - lalu.b) / dt - q.naik) * jepit(dt * 10, 0, 1); lalu.b = q.b; q.pb = q.b + jepit(q.naik, -150, 150) * .2; q.cepat = Math.max(q.cepat, q.V); if (q.V > 1) jalanLama += dt; if (m.tuas > .5) q.tuasLama += dt;
      q.meluncur = q.b > LUNCUR && q.b < MELINTIR && q.V > 1.8; if (q.meluncur) { q.luncur += dt; q.jauhLuncur += q.V * dt; q.rata += q.b * dt; q.sambung += dt; q.putus = 0; q.terlama = Math.max(q.terlama, q.sambung); q.puncak = Math.max(q.puncak, q.b); } else if ((q.putus += dt) > .35) q.sambung = 0;  // turun sebentar di bawah batas masih satu luncuran
      if (id !== 'parkir') { const l = Math.abs(q.b) > MELINTIR && q.V > 1.2 || m.v < -1.5; if (l && !sedangLintir) { q.melintir++; q.catat('melintir', m); } sedangLintir = l || sedangLintir && Math.abs(q.b) > 25 && q.V > 1; q.lintir = sedangLintir; }
      if (q.kena) { q.catat('kerucut', m); q.kena = false; }
      keluar = m.jenis && m.jenis.filter(j => j?.lunak).length > 1 ? keluar + dt : 0; henti = q.V < .3 && Math.abs(m.w) < .1 ? henti + dt : 0; q.henti = henti;
      const h = tenangkan(nasihat(m, t), t); if (t - tSampel >= .048 || !J.length) { tSampel = t; J.push({ x: m.x, y: m.y, t: m.t, v: m.v, b: q.b * q.r, tahap: q.aksi, waktu: t }); } return h;
    },
  };
  // tiap petunjuk tampil paling sedikit selama ini (detik), supaya sempat dibaca dan dituruti. Yang mendesak langsung menggantikannya
  let kini = null, sejak = -9; const tenangkan = (h, t) => { if (h.selesai || !kini || h.teks === kini.teks || t - sejak >= ATURAN[q.auto ? 'papan' : 'hp'] || /^(Melintir|Kerucutnya kena|Keluar dari)|^(Belok kiri, tarik|Lepas) rem/.test(h.teks)) { if (h.teks !== kini?.teks) sejak = t; return kini = h; } return { ...h, teks: kini.teks, tombol: kini.tombol, papan: kini.papan }; };
  function nasihat(m, t) {
    if (keluar > .25 && !bersalah) { bersalah = t; q.catat('keluar', m); } if (bersalah) return q.V < .4 || t - bersalah > 5 ? nilai([true, 'Keluar dari aspal', pilihPutusan(putusan(q)).judul ? pilihPutusan(putusan(q)).saran : 'Drift-nya sudah benar. Jaga jarak dari rumput, dan lepas gas lebih awal.', 'keluar']) : P(q.f, 'Keluar dari aspal, berhenti', 'Tahan [S]');
    if (!m.auto && m.gigi !== 'D' && Math.abs(m.v) < 1 && jalanLama < .5) return { fase: 1, teks: 'Injak rem, lalu pindah ke D', tombol: '', papan: siap };
    if (t > batas) return nilai(); if (jalanLama > 1.5 && henti > bolehDiam) return nilai();
    return jalan(q, m, { nilai });
  }
  return L;
}

// ---------- mengitari satu kerucut sambil meluncur, gas penuh terus. n = kerucut ke berapa. Fasenya: siap (setir mentok selagi diam), keluar (gas penuh sampai buntutnya keluar), tahan (setir kembali ke tengah)
const DEKAT = 12;  // meter dari kerucutnya
// Batas petunjuknya (derajat), dari sudut buntut yang diramal sekian detik ke depan, jadi masih sempat dituruti. HP: setirnya diputar jari, tidak ada yang membalas sendiri, jadi ramalannya lebih jauh dan setirnya dari awal sedikit ke arah luar. Papan tik: setirnya membalas sendiri begitu [A] dilepas
const TAHAN = { hp: { ramal: 1.05, keluar: -2.6, kurang: 17.5, lebih: 40, masuk: -7 }, papan: { ramal: .8, keluar: 24, kurang: 5.5, lebih: 43, masuk: 5.5 } };
const sisi = r => r > 0 ? ['kiri', 'kanan', '[A]', 'Lepas A', '[D]'] : ['kanan', 'kiri', '[D]', 'Lepas D', '[A]'];
function lingkaran(q, n, [f1, f2, f3]) {
  const [masuk, balas, A, lepasA, D] = sisi(q.r), T = TAHAN[q.auto ? 'papan' : 'hp'], S = q.sapu ||= [0, 0], pb = q.b + jepit(q.naik, -150, 150) * T.ramal, GAS = '[W] dan [Panah atas]', PUTAR = `Tahan ${A} dan [Panah ${masuk}] dan ${GAS}`; q.st ||= 'siap'; q.lamaSt = (q.lamaSt || 0) + q.dt; const ke = s => { q.st = s; q.lamaSt = 0; q.menggigit = false; };
  // yang dihitung: sejauh apa arah jalannya berputar dalam satu luncuran yang tidak putus, selama kerucutnya di sisi dalam dan dekat. Buntutnya kembali atau melintir = mulai dari nol lagi, dan yang dipakai yang terjauh
  const belok = q.arahTadi == null ? 0 : sudut(q.arah - q.arahTadi) * q.r * G; q.arahTadi = q.arah; if (q.meluncur) { if ((q.vt > 0 || n) && q.d < DEKAT + 4 * n) q.kitar = Math.max(0, (q.kitar || 0) + belok); } else if (!q.sambung) q.kitar = 0; S[n] = Math.max(S[n], q.kitar || 0);
  if (q.st === 'siap' && (q.V > .8 || q.gas > .3)) ke('keluar'); if (q.st === 'keluar') { if (q.b < -8) q.menggigit = true; if (pb > T.keluar && q.V > 1.5 && q.lamaSt > .6 && (q.menggigit || q.b > LUNCUR)) ke('tahan'); }  // menggigit: hidungnya sudah berputar ikut setir (sudutnya sempat negatif), jadi yang naik sesudahnya memang buntutnya
  if (q.st === 'tahan' && (q.lepas = q.b < 3 && q.lamaSt > 1.5 ? (q.lepas || 0) + q.dt : 0) > .5) { q.lepas = -9; q.catatDi?.('lepas'); }
  if (q.st === 'siap') return q.auto || Math.abs(q.setir) > 1.1 ? P(f1, `Setir tetap ${masuk}, gas penuh`, PUTAR, `Belok ${masuk}, gas penuh`) : P(f1, `Putar setir ke ${masuk} sampai mentok`, `Tahan ${A}`);
  if (q.st === 'keluar') return q.aksi = Math.max(q.aksi, f1), P(f1, `Gas penuh, belok ${masuk} sampai mentok`, PUTAR, `Belok ${masuk}, gas penuh`);
  const f = q.lamaSt > 1.6 ? f3 : f2, sudah = Math.floor((q.kitar || 0) / 90) * 90, kata = sudah ? `sudah ${sudah} derajat` : 'gas tetap penuh'; q.aksi = Math.max(q.aksi, f);
  if (pb > T.lebih) return P(f, `Setir ke ${balas} lagi, gas separuh`, `Tahan ${D} dan ${GAS}`, `Setir ke ${balas}, gas tetap penuh`);
  if (pb < T.masuk) return P(f, `Belok ${masuk} lagi, gas tetap penuh`, PUTAR, `Belok ${masuk} lagi, gas tetap penuh`);
  if (pb < T.kurang) return P(f, 'Luruskan setir, gas tetap penuh', PUTAR, `Belok ${masuk} lagi, gas tetap penuh`);
  return P(f, `Setir sedikit ke ${balas}, ${kata}`, `Lepas ${A}, tahan ${GAS}`, `${lepasA}, ${kata}`);
}
const alatGas = q => q.auto ? q.stik ? 'Tekan picunya sampai habis' : 'Tahan W dan panah atas bareng' : 'Injak gasnya penuh', PENUH = 360, SETENGAH = 180;
const lingkaranPutusan = (q, kurang, target) => { const k = q.r > 0 ? 'kiri' : 'kanan'; return [
  [q.melintir, 'Mobilnya melintir', q.auto ? `Buntutnya keluar terlalu jauh. Lepas ${k === 'kiri' ? 'A' : 'D'} lebih awal, dan tekan ${k === 'kiri' ? 'D' : 'A'} kalau masih keluar.` : `Buntutnya keluar terlalu jauh. Kembalikan setir ke tengah lebih awal, begitu buntutnya mulai keluar.`, 'melintir'],
  [kurang && q.luncur < .5 && q.cepat * 3.6 < 9, 'Buntutnya belum keluar', `Gasnya kurang dalam, paling cepat ${laju(q.cepat)}. ${alatGas(q)} selagi setirnya mentok ke ${k}.`],
  [kurang && q.luncur < .5, 'Buntutnya belum keluar', `Bannya masih mencengkeram. ${alatGas(q)} selagi setirnya mentok ke ${k}, sebelum mobilnya kencang.`],
  [kurang && q.dMaks > DEKAT, 'Menjauh dari kerucut', 'Putarannya melebar. Belok lebih dalam dulu, luruskan setirnya sesudah buntutnya keluar.', 'lepas'],
  [kurang && q.terlama < 2, 'Buntutnya cepat kembali', `Paling lama meluncur ${dtk(q.terlama)}. Gasnya jangan dikurangi, gas itulah yang menahan buntutnya di luar.`, 'lepas'],
  [kurang, target, `Sudah benar, tinggal lebih lama tanpa putus. ${q.auto ? `Tekan ${k === 'kiri' ? 'A' : 'D'} lagi` : 'Luruskan setirnya'} tiap kali buntutnya mulai kembali.`, 'lepas'],
  [q.senggol, null, 'Drift-nya jadi, tapi kerucutnya tersenggol. Kembalikan setir begitu buntutnya mulai keluar, supaya putarannya tidak bergeser.', 'kerucut'],  // kerucut di sini penanda tengah putaran, bukan batas
  [q.tanda.lepas, null, `Buntutnya sempat kembali. ${q.auto ? `Tekan ${k === 'kiri' ? 'A' : 'D'} lagi` : 'Kembalikan setirnya ke tengah'} sebelum mobilnya lurus, gasnya tetap penuh.`, 'lepas'],
  [q.puncak > 60, null, `Buntutnya sampai ${der(q.puncak)}, hampir melintir. Kembalikan setirnya sedikit lebih awal.`],
  [true, null, 'Sudah mirip contohnya. Lihat ke arah jalannya mobil, bukan ke kerucutnya.']]; };
const rataan = q => q.luncur > .3 ? der(q.rata / q.luncur) : '-', baris0 = q => [['Paling lama tanpa putus', dtk(q.terlama)], ['Rata-rata buntut keluar', rataan(q)], ['Melintir', q.melintir + ' kali']];
// melintir: percobaannya selesai di situ, begitu mobilnya pelan. Ulang dari awal lebih cepat daripada mencari tempatnya lagi
const berakhir = (q, nilai) => { if (q.melintir) return q.akhiri = (q.akhiri || 0) + q.dt, q.V < .6 || q.akhiri > 2.5 ? nilai() : P(q.aksi, 'Melintir, injak rem', 'Tahan [S]'); if (q.d > DEKAT + (q.dua ? 6 : 2) && q.st !== 'pindah') return nilai(); return null; };

const donat = (tingkat, ulang, jenis) => latihan('donat', jenis, {
  batas: 40, penuh: { gas: true }, pita: [LUNCUR, 45], siap: ['Belok kiri, gas penuh', 'Tahan [A] dan [Panah kiri] dan [W] dan [Panah atas]'], judul: 'Donat satu putaran',
  baris: q => [['Berputar tanpa putus', der(Math.min(PENUH, q.sapu?.[0] || 0))], ...baris0(q)],
  jalan(q, m, { nilai }) { const h = lingkaran(q, 0, [2, 3, 4]); return q.sapu[0] >= PENUH ? nilai() : berakhir(q, nilai) || h; },
  putusan: q => lingkaranPutusan(q, (q.sapu?.[0] || 0) < PENUH, 'Belum satu putaran'),
});
const delapan = (tingkat, ulang, jenis) => latihan('delapan', jenis, {
  batas: 60, penuh: { gas: true }, pita: [LUNCUR, 45], siap: ['Belok kiri, gas penuh', 'Tahan [A] dan [Panah kiri] dan [W] dan [Panah atas]'], judul: 'Angka delapan jadi',
  baris: q => [['Kerucut pertama', der(Math.min(SETENGAH, q.sapu?.[0] || 0))], ['Kerucut kedua', der(Math.min(SETENGAH, q.sapu?.[1] || 0))], ['Pindah sisi', q.pindahLama ? dtk(q.pindahLama) : '-'], ...baris0(q).slice(1)],
  jalan(q, m, { nilai }) {
    if (!q.dua) {
      const h = lingkaran(q, 0, [2, 2, 2]), akhir = berakhir(q, nilai); if (akhir) return akhir;
      if (q.sapu[0] < SETENGAH || Math.abs(sudut(q.arah + q.w * .35 + DELAPAN.lepas)) > .35) return q.sapu[0] >= SETENGAH && /^Setir sedikit/.test(h.teks) ? P(2, 'Setir sedikit ke kanan, tunggu arah kerucut kedua', h.tombol, 'Lepas A, tunggu arah kerucut kedua') : h;
      q.dua = true; q.r = -1; [q.cx, q.cy] = KEDUA; q.st = 'pindah'; q.pindahDi = q.t; q.aksi = 3; q.lebih = q.kurang = false; q.lepas = q.kitar = q.sambung = 0; return P(3, 'Lepas gas, luruskan setir', 'Lepas semuanya', 'Lepas semuanya, biarkan lurus');
    }
    // pindah: buntutnya dibiarkan kembali dulu, lalu hidungnya diarahkan ke sebelah kiri kerucut kedua supaya bisa langsung belok kanan mengitarinya
    if (q.st === 'pindah') {
      const e = tujuan(q), lama = q.t - q.pindahDi; q.aksi = 3; if (q.melintir) return berakhir(q, nilai); if (lama > 14) return nilai(); if (Math.abs(q.b) > 12 && q.V > 1.5 && lama < 2.5) return P(3, 'Lepas gas, luruskan setir', 'Lepas semuanya', 'Lepas semuanya, biarkan lurus');
      if (e.sampai) { q.st = 'keluar'; q.lamaSt = 0; } else { e.tuju -= q.w * q.r * .5; const k = e.tuju > 0, sedikit = q.jari && Math.abs(e.tuju) < .7 ? ' sedikit' : ''; if (Math.abs(e.tuju) < .2) return q.V > 2.4 ? P(3, 'Lepas gas, lurus ke kerucut kedua', 'Lepas [W]') : P(3, 'Gas pelan, lurus ke kerucut kedua', 'Ketuk [W]'); return q.V > 2.4 ? P(3, `Lepas gas, belok ${k ? 'kiri' : 'kanan'}${sedikit}`, `Lepas [W], tahan ${k ? '[A]' : '[D]'}`) : P(3, `Gas pelan, belok ${k ? 'kiri' : 'kanan'}${sedikit}`, `Tahan ${k ? '[A]' : '[D]'}, ketuk [W]`); }
    }
    const h = lingkaran(q, 1, [4, 4, 4]); if (!q.pindahLama && q.meluncur) q.pindahLama = q.t - q.pindahDi; return q.sapu[1] >= SETENGAH ? nilai() : berakhir(q, nilai) || h;
  },
  putusan: q => lingkaranPutusan(q, Math.min(...(q.sapu || [0, 0])) < SETENGAH, q.dua ? 'Kerucut kedua belum cukup' : 'Kerucut pertama belum cukup'),
});

// ---------- drift tikungan
// derajat, semuanya diramal sedikit ke depan supaya sempat dituruti. ramal dalam detik, kurang dan lebih = kapan buntutnya perlu dibuang lagi atau dibalas, hidung = kapan mulai diluruskan
const PETUNJUK = { tuas: 6, hp: { ramal: .92, keluar: 8, kurang: 10, lebih: 28, hidung: 34.5 }, papan: { ramal: .38, keluar: 7.2, kurang: 22, lebih: 23.7, hidung: 56 } };
const tikungan = (tingkat, ulang, jenis) => { jenis = rapikanJenis(jenis); const T = TIKUNG[jenis], gas = jenis === 'avanza', PERLU = gas ? 1.2 : .6, lama = q => gas ? q.terlama : q.luncur; return latihan('tikungan', jenis, {
  batas: 40, diam: 2.5, penuh: gas ? { gas: true } : { belok: true }, pita: [LUNCUR, gas ? 45 : 40], siap: [`Gas sampai ${T.masuk} km/jam`, 'Tahan [W]'], judul: 'Keluar tikungan sambil lurus',
  baris: q => [['Kecepatan masuk', q.masuk == null ? '-' : laju(q.masuk)], [gas ? 'Meluncur tanpa putus' : 'Meluncur', dtk(lama(q))], ['Jauhnya', meter(q.jauhLuncur)], ['Buntut paling jauh', der(q.puncak)], ['Arah waktu lewat gerbang', q.gerbang == null ? 'belum lewat' : `${der(Math.abs(q.gerbang))} dari lurus`]],
  jalan(q, m, { nilai }) {
    const a = q.arah * G, [gx, gy] = TIKUNG.gerbang; if (q.senggol) return nilai(); if (q.lintir) { q.gagalLintir = true; } if (q.gagalLintir) return q.V < .6 || (q.lamaLintir = (q.lamaLintir || 0) + q.dt) > 3 ? nilai() : P(q.f, 'Melintir, injak rem', 'Tahan [S]');
    if (q.gy > gy - 2.6 && q.gerbang == null && q.f > 1) { const x = q.gx + 2.6 * Math.cos(q.a); if (q.gy + 2.6 * Math.sin(q.a) > gy) { q.gerbang = q.belok * G - 90; q.lewat = Math.abs(x - gx) < TIKUNG.lebar / 2; q.bGerbang = q.b; if (!q.lewat) q.catat('gerbang', m); } }
    if (q.gerbang != null && (q.sudahLewat = (q.sudahLewat || 0) + q.dt) > .7) return nilai(); if (q.gx > 34 || q.gx < -20 || q.gy < -9) { q.catat('gerbang', m); return nilai(); }
    if (q.f === 1) {
      if (q.gx + q.V * .35 > 0) { q.f = q.aksi = 2; q.masuk = q.V; } else { const cepat = km(q.V + jepit(m.a, -2, 4) * .35); q.laju0 = cepat > T.masuk + (q.laju0 === 2 ? 2 : 6) ? 2 : cepat > T.masuk - (q.laju0 ? 4 : 0) ? 1 : 0;  // jarak antara naik dan turunnya lebar, supaya petunjuknya tidak berganti-ganti
      if (q.laju0 === 2) return P(1, 'Terlalu cepat, lepas gas', 'Lepas [W]'); if (Math.abs(q.belok) > .1 && q.V > 2) return P(1, `Luruskan, sedikit ke ${q.belok > 0 ? 'kanan' : 'kiri'}`, `Ketuk ${q.belok > 0 ? '[D]' : '[A]'}`); return q.laju0 && (q.gx + q.V < 0 || q.lamaCukup) ? (q.lamaCukup = true, P(1, 'Cukup, tahan lajunya', 'Ketuk [W]')) : P(1, `Gas sampai ${T.masuk} km/jam`, 'Tahan [W]'); }
    }
    q.sejak = (q.sejak || 0) + q.dt; const Z = PETUNJUK[q.auto ? 'papan' : 'hp'], pb = q.b + jepit(q.naik, -150, 150) * Z.ramal; if (q.f === 2) { if (gas ? pb > Z.keluar && q.sejak > .5 && q.b > -3 : q.pb > PETUNJUK.tuas || q.tuasLama > .95 || q.sejak > 2.4) { q.f = q.aksi = 3; } else if (a > 100) q.f = q.aksi = 4; }
    const hidung = (q.belok + q.w * .35) * G; q.di3 = q.f === 3 ? (q.di3 || 0) + q.dt : 0; if (q.f === 3 && (gas ? q.di3 > .3 && hidung > Z.hidung : hidung > 80 && q.pb < 14 || q.b < 8 && q.naik < 0) || q.sejak > 7) q.f = q.aksi = 4;
    if (q.f === 2) return gas ? P(2, 'Gas penuh, belok kiri', 'Tahan [A] dan [W] dan [Panah atas]') : P(2, 'Belok kiri, tarik rem tangan', 'Tahan [A] dan [Panah kiri] dan [Spasi]');
    if (q.f === 3) return gas ? pb < Z.kurang ? P(3, 'Belok kiri lagi, tahan gas', 'Tahan [A] dan [W] dan [Panah atas]') : pb > Z.lebih ? P(3, 'Setir ke kanan, tahan gas', 'Tahan [D] dan [W] dan [Panah atas]') : P(3, 'Luruskan setir, tahan gas', 'Lepas [A], tahan [W] dan [Panah atas]', 'Lepas A, tahan gas') : m.tuas > .2 ? P(3, 'Lepas rem tangan, setir ke kanan', 'Lepas [Spasi], tahan [D]') : q.b > 12 ? P(3, 'Setir ke kanan, gas pelan', 'Tahan [W]', 'Lepas A, gas pelan') : P(3, 'Belok kiri, gas pelan', 'Tahan [W] dan [A]');
    if (q.b > 12 || q.b > 4 && q.naik > 15) return P(4, gas ? 'Lepas gas, setir ke kanan' : 'Setir ke kanan, gas pelan', ...(gas ? q.pb > 20 ? ['Lepas [W], tahan [D]'] : ['Lepas semuanya', 'Lepas semuanya, setirnya balik sendiri'] : ['Tahan [W]', 'Lepas A, gas pelan'])); const e = 90 - (q.belok + q.w * .3) * G; return Math.abs(e) > 14 ? P(4, `Gas pelan, belok ${e > 0 ? 'kiri' : 'kanan'}`, `Tahan [W] dan ${e > 0 ? '[A]' : '[D]'}`) : P(4, 'Gas, keluar lewat gerbang', 'Tahan [W]');
  },
  putusan: q => [
    [q.senggol, 'Kerucutnya kena', 'Kerucutnya tersenggol. Lihat ke tengah gerbang, bukan ke kerucutnya.', 'kerucut'],
    [q.melintir, 'Mobilnya melintir', gas ? 'Buntutnya keluar terlalu jauh. Lepas gas dan putar balik setirnya lebih awal, sebelum mobilnya melintang.' : `Rem tangan ditarik ${dtk(q.tuasLama)}. Lepas lebih awal, begitu buntutnya mulai keluar.`, 'melintir'],
    [q.masuk == null, 'Belum sampai tikungan', `Gas dulu sampai ${T.masuk} km/jam, beloknya mulai di aspal yang basah.`],
    [lama(q) < PERLU && !gas && q.tuasLama < .4, 'Buntutnya belum meluncur', `Rem tangan cuma ditarik ${dtk(q.tuasLama)}. Tarik kira-kira satu detik selagi belok.`],
    [lama(q) < PERLU, gas && q.luncur > .4 ? 'Meluncurnya terlalu singkat' : 'Buntutnya belum meluncur', gas ? q.luncur > .4 ? `Baru tertahan ${dtk(q.terlama)}, perlunya ${dtk(PERLU)}. Gasnya jangan dilepas selagi buntutnya di luar.` : `Baru meluncur ${dtk(q.luncur)}. ${alatGas(q)} selagi belok, dan jangan dilepas sebelum buntutnya keluar.` : km(q.masuk) < T.masuk - 7 ? `Masuknya cuma ${laju(q.masuk)}. Gas sampai ${T.masuk} km/jam dulu.` : `Baru meluncur ${dtk(q.luncur)}. Belok lebih dalam selagi rem tangannya ditarik.`],
    [q.gerbang == null || !q.lewat, 'Tidak lewat gerbang', gas ? 'Keluarnya melebar. Masuk sedikit lebih pelan, atau belok lebih awal.' : 'Mobilnya tidak sampai gerbang. Begitu buntutnya kembali, langsung gas pelan ke tengah kedua kerucut.', 'gerbang'],
    [Math.abs(q.gerbang) > 35 || Math.abs(q.bGerbang) > 30, 'Keluarnya masih melintang', `Waktu lewat gerbang mobilnya miring ${der(Math.abs(q.gerbang))}. Lepas gas dan luruskan setir lebih awal.`, 'gerbang'],
    [km(q.masuk) > T.masuk + 8, null, `Masuknya ${laju(q.masuk)}, lebih dari yang perlu. Cukup ${T.masuk} km/jam.`],
    [q.puncak > 50, null, `Buntutnya sampai ${der(q.puncak)}, hampir melintir. ${gas ? 'Kurangi gas begitu lewat 30 derajat.' : 'Lepas rem tangannya sedikit lebih awal.'}`],
    [Math.abs(q.gerbang) > 18, null, `Waktu lewat gerbang masih miring ${der(Math.abs(q.gerbang))}. Luruskan setirnya sedikit lebih awal.`],
    [true, null, gas ? 'Sudah mirip contohnya. Coba tahan buntutnya sedikit lebih lama sebelum diluruskan.' : 'Sudah mirip contohnya. Begitu rem tangannya dilepas, gas pelan sambil setir ke kanan, supaya roda depannya menarik mobil lurus.']],
}); };

// ---------- parkir drift
BENTUK.parkir.petak = PETAK;
const parkir = (tingkat, ulang, jenis) => { jenis = rapikanJenis(jenis); const S = spekMobil(jenis), U = S.UKURAN, tengah = [(PETAK[0] + PETAK[2]) / 2, (PETAK[1] + PETAK[3]) / 2]; return latihan('parkir', jenis, {
  batas: 40, diam: .5, penuh: { belok: true }, pita: null, siap: ['Gas penuh sampai kerucut', 'Tahan [W]'], judul: 'Masuk petak sambil meluncur',
  baris: q => [['Kecepatan masuk', q.masuk == null ? '-' : laju(q.masuk)], ['Berputar', der(Math.abs(q.a) * G)], ['Meluncur', dtk(q.geser)], ['Meleset maju atau mundur', q.meleset ? meter(Math.abs(q.meleset[0])) : '-'], ['Meleset ke samping', q.meleset ? meter(Math.abs(q.meleset[1])) : '-'], ['Miring', q.miring == null ? '-' : der(q.miring)]],
  jalan(q, m, { nilai }) {
    if (q.f === 1) { if (m.tuas > .3 || q.gx + q.V * .42 > 0) { q.f = q.aksi = 2; q.masuk = q.V; q.tarik = null; } else { if (Math.abs(q.belok) > .08 && q.V > 2) return P(1, `Luruskan sedikit ke ${q.belok > 0 ? 'kanan' : 'kiri'}, gas tetap penuh`, `Tahan [W], ketuk ${q.belok > 0 ? '[D]' : '[A]'}`); return q.gx + q.V * 1.5 > 0 && q.V > 4 ? P(1, 'Gas tetap penuh, siap-siap di kerucut', 'Tahan [W]') : P(1, 'Gas penuh sampai kerucut', 'Tahan [W]'); } }
    if (q.f > 1 && Math.abs(q.b) > LUNCUR && q.V > 1.5) q.geser = (q.geser || 0) + q.dt;
    const a = Math.abs(q.a) * G; if (m.tuas > .5 && q.tarik == null) { q.tarik = q.gx; q.masuk = q.V; } if (q.f === 2 && a + Math.abs(m.w) * G * .3 > 75) q.f = q.aksi = 3; if (q.f === 3 && Math.hypot(m.v, m.vl) < 1.5) q.f = q.aksi = 4;
    if (q.f > 1 && Math.hypot(m.v, m.vl) < .15 && Math.abs(m.w) < .08) { const c = Math.cos(q.a), s = Math.sin(q.a), f = U.P / 2 - U.belakang, x = q.gx + f * c, y = q.gy + f * s; q.meleset = [x - tengah[0], y - tengah[1]]; q.miring = Math.abs(Math.asin(jepit(s, -1, 1))) * G; q.keluarGaris = Math.max(...[U.P / 2, -U.P / 2].flatMap(e => [U.W / 2, -U.W / 2].map(w => { const X = x + e * c - w * s, Y = y + e * s + w * c; return Math.max(PETAK[0] - X, X - PETAK[2], PETAK[1] - Y, Y - PETAK[3]); }))); if (q.keluarGaris > .15) q.catat('henti', m); return nilai(); }
    if (q.gx > 40) return nilai(); if (q.f === 2) return q.gx > 14 && q.tarik == null ? P(2, 'Kelewatan, berhenti', 'Tahan [S]') : P(2, 'Belok kiri, tarik rem tangan', 'Tahan [A] dan [Panah kiri] dan [Spasi]');
    return q.f === 3 ? P(3, 'Luruskan setir, tahan rem tangan', 'Lepas [A], tahan [Spasi]') : P(4, 'Tahan rem tangan sampai berhenti', 'Tahan [Spasi]');
  },
  putusan(q) {
    const [dx, dy] = q.meleset || [0, 0], a = Math.abs(q.a) * G, luar = q.keluarGaris > .15; return [
      [q.tarik == null, 'Rem tangan belum ditarik', 'Rem tangannya belum ditarik. Tarik tepat waktu lewat di antara dua kerucut, bareng dengan belok kiri.'],
      [q.senggol, 'Kerucutnya kena', 'Kerucutnya tersenggol. Lewat di tengah kedua kerucut, dan belok sesudahnya.', 'kerucut'],
      [!q.meleset, 'Belum berhenti di petak', 'Tahan rem tangannya sampai mobil benar-benar berhenti.'],
      [q.a < -.5, 'Beloknya ke kanan', 'Petaknya ada di kiri. Belok kiri waktu rem tangannya ditarik.', 'henti'],
      [q.masuk * 3.6 < 25, 'Masuknya terlalu pelan', `Masuknya cuma ${laju(q.masuk)}. Gas penuh dari awal, mobilnya harus meluncur masuk, bukan disetir masuk.`],
      [a < 130 || (q.geser || 0) < .5, 'Belum berbalik', `Berputarnya baru ${der(a)}. ${q.masuk * 3.6 < 33 ? 'Gas penuh dari awal, tenaga putarnya dari situ.' : q.auto ? 'Tekan A dan panah kiri bareng waktu rem tangannya ditarik.' : 'Putar setirnya lebih dalam waktu rem tangannya ditarik.'}`, 'henti'],
      [luar && Math.abs(dx) > 1.4, dx > 0 ? 'Kelewatan' : 'Kurang jauh', dx > 0 ? `Berhentinya ${meter(dx)} terlalu jauh. Tarik rem tangan ${q.tarik > .8 ? 'lebih awal, tepat di kerucut' : 'sedikit sebelum kerucut'}.` : `Berhentinya ${meter(-dx)} sebelum petak. ${q.masuk * 3.6 < 35 ? 'Gas penuh sampai kerucut, jangan dilepas lebih awal.' : 'Tarik rem tangan sedikit lebih lambat, tepat di kerucut.'}`, 'henti'],
      [luar, 'Bannya di luar garis', Math.abs(dy) > .7 ? `Meleset ${meter(Math.abs(dy))} ke samping. ${dy > 0 ? 'Beloknya sedikit lebih lambat.' : 'Mulai belok tepat waktu rem tangannya ditarik.'}` : `Mobilnya masih miring ${der(q.miring)}. Luruskan setirnya ${a > 180 ? 'lebih awal' : 'sedikit lebih lambat'}.`, 'henti'],
      [Math.abs(dx) > 1, null, `Masuk petak, tapi ${meter(Math.abs(dx))} ${dx > 0 ? 'terlalu maju. Tarik rem tangan sedikit lebih awal.' : 'terlalu pendek. Tarik rem tangan sedikit lebih lambat.'}`],
      [q.miring > 12, null, `Sudah masuk petak, mobilnya miring ${der(q.miring)}. Luruskan setirnya di setengah putaran.`],
      [true, null, 'Pas di petak. Lajunya yang membuat jaraknya selalu sama, jadi masuknya jangan diubah.']];
  },
}); };

// ---------- daftarnya. versi = yang berbeda tiap mobil. tanpa = mobil yang tidak bisa, dengan alasannya: menunya menawarkan mobil yang bisa
const HATI = 'Di jalan umum drift itu berbahaya dan melanggar hukum. Mobil asli butuh ruang jauh lebih luas dari yang terlihat, bannya cepat habis, dan matic yang dipaksa begini bisa kepanasan. Belajarnya di sirkuit atau lahan tertutup, bersama pelatih.';
const DEPAN = 'Ertiga penggerak depan. Begitu digas, roda depannya menarik mobil lurus lagi, jadi buntutnya tidak bisa ditahan di luar. Rem tangan cuma membuatnya meluncur sebentar.';
const pin = id => TEMPAT[id].slice(0, 2).map(Math.round), KAKI = 'Halaman belakang perpustakaan';
export const DRIFT = {
  donat: { id: 'donat', nama: 'Donat', tempat: KAKI, kelompok: 'drift', pin: pin('donat'), utuh: true, tanpa: { ertiga: DEPAN }, bisa: 'avanza', masuk: 'Aspal basah, putari satu kerucut', kamera: { sudut: 60, tunduk: 30, buka: 1, diam: true }, jalur: j => contohDrift('donat', j).jalur,
    langkah: [{ teks: 'Dari diam, putar setir ke kiri sampai mentok', tuts: ['A', '+', 'Panah kiri'] }, { teks: 'Gas penuh sampai buntutnya keluar', tuts: ['A', '+', 'Panah kiri', '+', 'W', '+', 'Panah atas'] }, { teks: 'Kembalikan setir, gas tetap penuh', tuts: ['Lepas', 'A', 'tahan', 'W', '+', 'Panah atas'] }, { teks: 'Tahan sampai satu putaran tanpa putus', tuts: ['W', '+', 'Panah atas', 'ketuk', 'A'] }], hati: HATI, buat: donat },
  delapan: { id: 'delapan', nama: 'Angka delapan', tempat: KAKI, kelompok: 'drift', pin: pin('delapan'), utuh: true, tanpa: { ertiga: DEPAN }, bisa: 'avanza', masuk: 'Aspal basah, dua kerucut berjarak 14 meter', kamera: { sudut: 110, tunduk: 30, buka: 1, diam: true }, jalur: j => contohDrift('delapan', j).jalur,
    langkah: [{ teks: 'Dari diam, putar setir ke kiri sampai mentok', tuts: ['A', '+', 'Panah kiri'] }, { teks: 'Gas penuh, tahan setengah putaran', tuts: ['W', '+', 'Panah atas', 'ketuk', 'A'] }, { teks: 'Lepas gas, pelan ke kerucut kedua', tuts: ['Lepas semuanya', 'lalu', 'W'] }, { teks: 'Belok kanan, gas penuh, setengah putaran lagi', tuts: ['D', '+', 'Panah kanan', '+', 'W', '+', 'Panah atas'] }], hati: HATI, buat: delapan },
  tikungan: { id: 'tikungan', nama: 'Drift tikungan', tempat: KAKI, kelompok: 'drift', pin: pin('tikungan'), kamera: { sudut: -50, tunduk: 20, luas: .8 }, jalur: j => contohDrift('tikungan', j).jalur, hati: HATI, buat: tikungan,
    versi: { avanza: { masuk: 'Masuk 20 km/jam, aspal basah', langkah: [{ teks: 'Gas sampai 20 km/jam', tuts: ['W'] }, { teks: 'Belok kiri, gas penuh sampai buntutnya keluar', tuts: ['A', '+', 'W', '+', 'Panah atas'] }, { teks: 'Kembalikan setir, tahan dengan gas', tuts: ['Lepas', 'A', 'tahan', 'W', '+', 'Panah atas'] }, { teks: 'Lepas gas, luruskan, keluar lewat gerbang', tuts: ['Lepas semuanya', 'lalu', 'W'] }] },
      ertiga: { masuk: 'Masuk 30 km/jam, pakai rem tangan', langkah: [{ teks: 'Gas sampai 30 km/jam', tuts: ['W'] }, { teks: 'Belok kiri sambil tarik rem tangan', tuts: ['A', '+', 'Panah kiri', '+', 'Spasi'] }, { teks: 'Lepas rem tangan, setir ikuti buntutnya', tuts: ['Lepas semuanya'] }, { teks: 'Gas pelan, keluar lewat gerbang', tuts: ['W'] }] } } },
  parkir: { id: 'parkir', nama: 'Parkir drift', tempat: KAKI, kelompok: 'drift', pin: pin('parkir'), masuk: 'Gas penuh 20 meter, aspal kering', kamera: { sudut: 0, tunduk: 20 }, jalur: j => contohDrift('parkir', j).jalur, buat: parkir,
    langkah: [{ teks: 'Gas penuh lurus sampai kerucut', tuts: ['W'] }, { teks: 'Belok kiri sambil tarik rem tangan', tuts: ['A', '+', 'Panah kiri', '+', 'Spasi'] }, { teks: 'Hampir berbalik: luruskan setir', tuts: ['Spasi', 'Lepas', 'A'] }, { teks: 'Tahan rem tangan sampai berhenti', tuts: ['Spasi'] }],
    hati: 'Jangan pernah dicoba di parkiran sungguhan. Meleset satu meter saja sudah kena mobil orang, atau orang yang sedang lewat. Ban yang tersangkut kanstin waktu melintang bisa membuat mobil terguling. Belajarnya di lahan kosong yang luas, dengan kerucut, bersama pelatih.' },
};
Object.assign(DRIFT.tikungan, DRIFT.tikungan.versi.avanza);  // yang ditanya tanpa menyebut mobilnya
// latihannya untuk satu mobil: langkah dan keterangannya bisa berbeda. jalurnya dari contoh mobil itu sendiri
export const versi = (l, jenis) => l.versi ? { ...l, ...l.versi[rapikanJenis(jenis)] } : l;
export { KEDUA, ATURAN, TEMPAT, BENTUK, TIKUNG, PETAK, TAHAN, PETUNJUK, DONAT, DONAT2, DELAPAN, CONTOH8 };
