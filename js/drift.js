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
// mengitari kerucut tanpa selip, dan mengitarinya sambil meluncur (setir membalas buntutnya, gas menjaga lajunya)
const giring = (m, q, R, V) => { const e = q.d - R, mau = q.kutub + q.r * (Math.PI / 2 + jepit(e * .28, -1.2, 1.2)), k = (Math.abs(e) < 4 ? 1 / R : 0) + sudut(mau - q.arah) * q.r * .55; return [keSetir(Math.atan(m.spek.UKURAN.L * k) * 1.05, m.spek), jepit(.3 + (V - q.V) * .4, 0, 1)]; };
const luncurkan = (m, q, R, A = LINGKAR) => { const e = q.d - R + q.vr * A.vr, V = Math.sqrt(A.v * BASAH * 9.81 * R), b = A.B + jepit(e * A.eb, -8, 14); return [keSetir(-q.b / G + (b - q.b) * A.ks + (q.vt / q.d + e * A.ke - q.w) * A.kw, m.spek), jepit(A.g0 + (V - q.V) * A.gv + (b - q.b) * A.gb - e * A.ge, 0, 1)]; };
// tangan sopirnya: dicari dengan coba-coba di map sungguhan sampai putarannya tetap di jarak yang sama walau awalnya bergeser satu meter
const LINGKAR = { vr: .63, v: .66, B: 38.3, eb: 8.88, ks: .0202, ke: .0745, kw: .346, g0: .374, gv: .534, gb: .0063, ge: .194 }, BUSUR = { vr: .6, v: .88, B: 28, eb: 4, ks: .024, ke: .05, kw: .4, g0: .5, gv: .2, gb: .012, ge: .16 };
// satu lingkaran: menggelinding pelan, digas penuh sampai buntutnya keluar, lalu ditahan
const BANTING = { setir: .8, gas: 1, sampai: 5 };
const JARI = { giring: 7.33, laju: 3.8, luncur: 4.93 };
function putari(d, m, q, h) {
  if (!d.bagian) { d.bagian = 1; d.sapu = 0; } if (d.bagian === 1) { const [s, gas] = giring(m, q, JARI.giring, JARI.laju); if (q.V > JARI.laju - .4 && q.d < JARI.giring + 1 && q.vt > q.V * .9) d.bagian = 2; else return [s, gas]; }
  if (d.bagian === 2) { if (q.b > BANTING.sampai) d.bagian = 3; else return [BANTING.setir, BANTING.gas]; } if (q.b > 12) d.sapu += q.vt / q.d * h * G; return luncurkan(m, q, JARI.luncur);
}

const SOPIR = {
  donat: () => sopirkan((d, m, R, h) => { const q = lihat(m, R), [s, gas] = putari(d, m, q, h); if (d.tahap === 1 && d.bagian > 1) { d.ke(2); d.gerak = true; } if (d.tahap === 2 && d.bagian > 2) d.ke(3); if (d.tahap === 3 && d.lama > 1.6) d.ke(4); if (d.sapu >= 365) d.selesai = true; return [s, { gas }]; }),
  // sesudah lingkaran pertama gasnya dilepas dan setirnya dibuang ke kanan: buntutnya terayun lurus, mobilnya menggelinding ke kerucut kedua, lalu digas lagi
  delapan: () => sopirkan((d, m, R, h) => { const r = d.dua ? -1 : 1, q = lihat(m, R, r, d.dua ? JARAK8 : 0), [s, gas] = putari(d, m, q, h); if (d.tahap === 1 && d.bagian > 1) { d.ke(2); d.gerak = true; } if (d.tahap === 2 && d.sapu > 200 && Math.abs(sudut(q.kutub + .8)) < .15) { d.ke(3); d.dua = true; d.bagian = 0; } if (d.tahap === 3 && d.bagian > 1) d.ke(4); if (d.tahap === 4 && d.sapu > 200) d.selesai = true; return [s * r, { gas }]; }),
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
const JARAK8 = 16, TIKUNG = { R: 10, gerbang: [19, 21], lebar: 24, avanza: { masuk: 20, keluar: 50 }, ertiga: { masuk: 30, keluar: 78 } };  // gerbang = tengah gerbang keluarnya, lebar = jarak kedua tiangnya

// ---------- tempatnya: halaman di belakang perpustakaan, beton rata tanpa mobil parkir. Dicari supaya sapuan mobilnya paling jauh dari rumput, pohon, dan tiang (uji/drift.mjs memeriksanya lagi di peta komputer dan HP)
const TEMPAT = { donat: [-241.5, -364.5, 90], delapan: [-242, -366, 80], tikungan: [-257, -373.5, 0], parkir: [-251.1, -377.35, 20] };
// mulai = tempat mobilnya menunggu, basah = aspal yang disiram (kerangka latihannya)
const BENTUK = {
  donat: { pelan: { 1: .75 }, mulai: [-8.8, -9.5, 0], basah: [-15, -15, 15, 15], kerucut: [[0, 0]] },
  delapan: { pelan: { 1: .75, 3: .8 }, mulai: [-8.8, -7.4, 0], basah: [-14, -14, JARAK8 + 14, 14], kerucut: [[0, 0], [JARAK8, 0]] },
  tikungan: { mulai: [-14, 0, 0], basah: [-1, -6, 31, 18], kerucut: [[3, 7], [TIKUNG.gerbang[0] - TIKUNG.lebar / 2, TIKUNG.gerbang[1]], [TIKUNG.gerbang[0] + TIKUNG.lebar / 2, TIKUNG.gerbang[1]]] },
  parkir: { pelan: { 4: .55 }, mulai: [-20, 0, 0], kerucut: [[0, 3.4], [0, -3.4]] },

};
const PETAK = [8.8, 1.7, 17.2, 5.3];  // petak parkirnya (m): 8,4 x 3,6, lebih lega dari petak sungguhan karena masuknya sambil meluncur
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
const LUNCUR = 12, MELINTIR = 85;  // derajat: mulai dihitung meluncur, dan mulai dihitung melintir
const angka = {};
function acuan(id, jenis) {
  const n0 = id + ' ' + jenis; if (angka[n0]) return angka[n0]; angka[n0] = {}; const L = DRIFT[id].buat(null, false, jenis), d = L.contoh.sopir(), m = new Mobil(...L.contoh.mulai, L.contoh.gigi, jenis), K = rataK(L.basah); let h = {};
  for (let n = 0; n < 70 / LANGKAH && !h.selesai; n++) { if (n % 2 === 0) h = L.perbarui(m, n * LANGKAH); m.satu(LANGKAH, d.langkah(m, LANGKAH), K); }
  return angka[n0] = Object.fromEntries(h.selesai?.baris || []);
}
function latihan(id, jenis, { siap, batas, baris, putusan, jalan, judul, diam: bolehDiam = 6, penuh, pita }) {
  jenis = rapikanJenis(jenis); const B = BENTUK[id], R = rangka(TEMPAT[id][0], TEMPAT[id][1], TEMPAT[id][2] / G), C = contohDrift(id, jenis), mulai = [...R.ke(B.mulai[0], B.mulai[1]), R.t0 + B.mulai[2]], J = [];
  const q = { id, jenis, r: 1, cx: 0, cy: 0, f: 1, aksi: 1, b: 0, naik: 0, t: 0, dt: 0, puncak: 0, luncur: 0, jauhLuncur: 0, rata: 0, sambung: 0, terlama: 0, melintir: 0, senggol: 0, cepat: 0, tuasLama: 0, tanda: {} }; let t0 = 0, keluar = 0, henti = 0, tSampel = -1, lalu = null, bersalah = null, sedangLintir = false, jalanLama = 0;
  q.catat = (n, m) => { q.tanda[n] ??= { x: m.x, y: m.y, t: m.t, waktu: q.t }; };
  const ulasan = tanda => {
    const kamu = J.map(p => { const [x, y] = R.dari(p.x, p.y); return { x, y, t: p.t - R.t0, tahap: p.tahap, b: p.b, waktu: p.waktu }; }), contoh = C.jalur, titik = [['contoh', contoh], ['kamu', kamu]].flatMap(([milik, D]) => [2, 3, 4].flatMap(n => { const p = D.find(p => p.tahap === n); return p ? [{ milik, tahap: n, x: p.x, y: p.y, t: p.t }] : []; })), s = tanda && q.tanda[tanda], w0 = kamu.find(p => p.tahap > 1)?.waktu;
    return { contoh: contoh.map(({ x, y, t, tahap }) => ({ x, y, t, tahap })), kamu: kamu.map(({ x, y, t, tahap }) => ({ x, y, t, tahap })), lebar: 40, titik, jenisMobil: jenis, utuh: true, kerucut: B.kerucut, basah: B.basah, petak: B.petak,
      salah: s ? (([x, y]) => ({ x, y, t: s.t - R.t0, waktu: w0 == null ? null : s.waktu - w0 }))(R.dari(s.x, s.y)) : null,
      sudut: { pita, contoh: contoh.filter(p => p.waktu >= 0).map(p => [p.waktu, p.b]), kamu: w0 == null ? [] : kamu.filter(p => p.waktu >= w0).map(p => [p.waktu - w0, p.b]) } };
  };
  const semua = () => [...baris(q), ...(q.senggol ? [['Kerucut tersenggol', q.senggol + '', '0']] : [])].map(([n, v, c = acuan(id, jenis)[n]]) => c == null ? [n, v] : [n, v, c]);
  const nilai = paksa => { const p = pilihPutusan([...(paksa ? [paksa] : []), ...putusan(q)]); return { fase: 4, teks: p.judul || judul, tombol: '', papan: [p.judul || judul, ''], selesai: { lulus: !p.judul, judul: p.judul || judul, baris: semua(), saran: p.saran, ulasan: ulasan(p.tanda) } }; };
  const L = {
    jenisMobil: jenis, mulai, gigi: 'P', gigiBebas: false, kamera: 'belakang', rangka: R, total: 4, kerucut: B.kerucut.map(p => R.ke(...p)), basah: B.basah ? kotakBasah(R, B.basah) : null, senggol() { q.senggol++; q.kena = true; }, penuh,
    garis: B.petak ? (([a, b, c, d]) => [[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]].map(g => g.map(p => R.ke(...p))))(B.petak) : undefined,
    ulasan: () => ulasan('keluar'), saran: () => pilihPutusan(putusan(q)).saran, ukur: () => ({ ...q, tanda: { ...q.tanda } }),
    contoh: { sopir: () => SOPIR[id](jenis)(R), mulai, gigi: 'D', lajuMulai: 0, pelan: { 2: .6, 3: .6, ...B.pelan }, lama: C.lama, asal: [...R.ke(0, 0), R.t0] },
    perbarui(m, t) {
      const dt = jepit(t - t0, 0, .1); t0 = t; Object.assign(q, lihat(m, R, q.r, q.cx, q.cy)); q.t = t; q.dt = dt; q.auto = m.auto; q.stik = !!m.stik; q.belok = sudut(q.a); [q.gx, q.gy] = R.dari(m.x, m.y);
      if (lalu === null || lalu.r !== q.r) lalu = { b: q.b, r: q.r }; if (dt) q.naik += ((q.b - lalu.b) / dt - q.naik) * jepit(dt * 10, 0, 1); lalu.b = q.b; q.pb = q.b + jepit(q.naik, -150, 150) * .2; q.cepat = Math.max(q.cepat, q.V); if (q.V > 1) jalanLama += dt; if (m.tuas > .5) q.tuasLama += dt;
      q.meluncur = q.b > LUNCUR && q.b < MELINTIR && q.V > 1.8; if (q.meluncur) { q.luncur += dt; q.jauhLuncur += q.V * dt; q.rata += q.b * dt; q.sambung += dt; q.terlama = Math.max(q.terlama, q.sambung); q.puncak = Math.max(q.puncak, q.b); } else q.sambung = 0;
      if (id !== 'parkir') { const l = Math.abs(q.b) > MELINTIR && q.V > 1.2 || m.v < -1.5; if (l && !sedangLintir) { q.melintir++; q.catat('melintir', m); } sedangLintir = l || sedangLintir && Math.abs(q.b) > 25 && q.V > 1; q.lintir = sedangLintir; }
      if (q.kena) { q.catat('kerucut', m); q.kena = false; }
      keluar = m.jenis && m.jenis.filter(j => j?.lunak).length > 1 ? keluar + dt : 0; henti = q.V < .3 && Math.abs(m.w) < .1 ? henti + dt : 0; q.henti = henti;
      const h = nasihat(m, t); if (t - tSampel >= .048 || !J.length) { tSampel = t; J.push({ x: m.x, y: m.y, t: m.t, v: m.v, b: q.b * q.r, tahap: q.aksi, waktu: t }); } return h;
    },
  };
  function nasihat(m, t) {
    if (keluar > .25 && !bersalah) { bersalah = t; q.catat('keluar', m); } if (bersalah) return q.V < .4 || t - bersalah > 5 ? nilai([true, 'Keluar dari aspal', pilihPutusan(putusan(q)).judul ? pilihPutusan(putusan(q)).saran : 'Drift-nya sudah benar. Jaga jarak dari rumput, dan lepas gas lebih awal.', 'keluar']) : P(q.f, 'Keluar dari aspal, berhenti', 'Tahan [S]');
    if (!m.auto && m.gigi !== 'D' && Math.abs(m.v) < 1 && jalanLama < .5) return { fase: 1, teks: 'Injak rem, lalu pindah ke D', tombol: '', papan: siap };
    if (t > batas) return nilai(); if (jalanLama > 1.5 && henti > bolehDiam) return nilai();
    return jalan(q, m, { nilai });
  }
  return L;
}

// ---------- mengitari satu kerucut sambil meluncur. n = kerucut ke berapa. Fasenya: giring (pelan, bannya menggelinding), keluar (gas penuh sampai buntutnya keluar), tahan
const PINDAH = { x: -4.8, y: 3.6, tunggu: 360, lurus: .46 };  // tempat mulai belok kanan, dari kerucut kedua (m). Pindahnya menunggu sampai mobilnya kira-kira menuju ke sana (rad), paling lama segini (derajat)
const DEKAT = 13;  // meter dari kerucutnya
const TAHAN = { kurang: 20, lebih: 45, lihat: .2 };  // derajat: di bawahnya buntutnya hampir kembali, di atasnya hampir melintir. lihat = sejauh ini ke depan (detik), karena orang butuh waktu untuk bereaksi
const sisi = r => r > 0 ? ['kiri', 'kanan', '[A]', '[D]', 'Panah kiri'] : ['kanan', 'kiri', '[D]', '[A]', 'Panah kanan'];
function lingkaran(q, m, n, target, [f1, f2, f3]) {
  const [masuk, balas, A] = sisi(q.r), S = q.sapu ||= [0, 0]; q.st ||= 'maju'; q.lamaSt = (q.lamaSt || 0) + q.dt; const ke = s => { if (q.st !== s) { q.st = s; q.lamaSt = 0; } }, pb = q.b + jepit(q.naik, -150, 150) * TAHAN.lihat;
  // yang dihitung putaran mobilnya selagi buntutnya di luar, di dekat kerucutnya
  if (q.meluncur && q.d < DEKAT) S[n] += Math.max(0, q.w) * q.dt * G;
  if (q.st === 'maju') { if (q.V > 2.8 && q.d < DEKAT) ke('keluar'); } else if (q.V < 1.4) ke('maju'); else if (q.st === 'keluar') { if (pb > TAHAN.kurang) ke('tahan'); else if (q.d > DEKAT) ke('maju'); }
  else if ((q.lepas = q.b < 4 ? (q.lepas || 0) + q.dt : 0) > .5) { if (S[n] < target) q.catat('lepas', m); ke(q.d > DEKAT ? 'maju' : 'keluar'); }
  if (q.lintir && q.V > 1.4) return P(f1, 'Melintir, lepas gas', 'Lepas semuanya');
  // terlalu jauh: arahkan hidungnya ke kerucut
  if (q.d > DEKAT && q.st === 'maju') { const e = sudut(q.kutub + Math.PI - q.a); q.aksi = Math.max(q.aksi, f1); if (q.V > 4 && Math.abs(e) > .35) return P(f1, `Kejauhan, lepas gas, belok ${e > 0 ? 'kiri' : 'kanan'}`, `Lepas [W], tahan ${e > 0 ? '[A]' : '[D]'}`); return P(f1, Math.abs(e) < .35 ? 'Gas, lurus ke kerucut' : `Gas pelan, belok ${e > 0 ? 'kiri' : 'kanan'} ke kerucut`, Math.abs(e) < .35 ? 'Tahan [W]' : `Tahan [W] dan ${e > 0 ? '[A]' : '[D]'}`); }
  if (q.st === 'maju') return P(f1, q.t < 4 && !n ? 'Gas pelan, lurus' : `Gas pelan, belok ${masuk}`, q.t < 4 && !n ? 'Tahan [W]' : `Tahan [W] dan ${A}`);
  if (q.st === 'keluar') { q.aksi = Math.max(q.aksi, Math.min(f2, f1 + 1)); return P(Math.min(f2, f1 + 1), `Gas penuh, belok ${masuk}`, `Tahan ${A} dan [W] dan [Panah atas]`); }
  const f = q.lamaSt > 1.6 ? f3 : f2, sudah = Math.floor(S[n] / 60) * 60; q.aksi = Math.max(q.aksi, f);
  if (pb > (q.lebih ? TAHAN.lebih - 10 : TAHAN.lebih)) { q.lebih = true; return P(f, `Lepas gas, setir ke ${balas}`, 'Lepas semuanya'); } q.lebih = false;
  if (pb < (q.kurang ? TAHAN.kurang + 3 : TAHAN.kurang)) { q.kurang = true; return P(f, `Belok ${masuk} lagi, tahan gas`, `Tahan ${A} dan [W] dan [Panah atas]`); } q.kurang = false;
  return q.lamaSt < 1.2 || !sudah ? P(f, `Setir ke ${balas}, tahan gas`, `Lepas ${A}, tahan [W] dan [Panah atas]`) : P(f, `Tahan gasnya, sudah ${sudah} derajat`, `Lepas ${A}, tahan [W] dan [Panah atas]`);
}
const alatGas = q => q.auto ? q.stik ? 'Tekan picunya sampai habis' : 'Tahan W dan panah atas bareng' : 'Injak gasnya penuh', PENUH = 360, SETENGAH = 120;
const lingkaranPutusan = (q, kurang, target) => [
  [q.senggol, 'Kerucutnya kena', 'Kerucutnya tersenggol. Mulai sedikit lebih jauh, kira-kira satu setengah panjang mobil dari kerucutnya.', 'kerucut'],
  [kurang && q.luncur < .5 && q.cepat * 3.6 < 14, 'Buntutnya belum keluar', `Gasnya kurang dalam, paling cepat ${laju(q.cepat)}. ${alatGas(q)} selagi setirnya belok.`],
  [kurang && q.luncur < .5, 'Buntutnya belum keluar', `Bannya masih mencengkeram. ${alatGas(q)} selagi setirnya belok dalam.`],
  [kurang && q.melintir, 'Mobilnya melintir', `Melintir ${q.melintir} kali. Begitu buntutnya keluar, setir langsung diputar balik dan gasnya dikurangi sedikit.`, 'melintir'],
  [kurang && q.terlama < 2, 'Buntutnya cepat kembali', `Paling lama meluncur ${dtk(q.terlama)}. Jangan lepas gas sepenuhnya, gas itulah yang menahan buntutnya di luar.`, 'lepas'],
  [kurang, target, 'Sudah benar, tinggal lebih lama. Jaga gasnya, dan belok sedikit ke dalam tiap kali buntutnya mulai kembali.', 'lepas'],
  [q.melintir, null, `Sempat melintir ${q.melintir} kali. Putar balik setirnya lebih awal, begitu buntutnya mulai keluar.`, 'melintir'],
  [q.tanda.lepas, null, 'Buntutnya sempat kembali. Tambah gas dan belok sedikit ke dalam sebelum mobilnya lurus.', 'lepas'],
  [true, null, 'Sudah mirip contohnya. Lihat ke arah jalannya mobil, bukan ke kerucutnya.']];
const rataan = q => q.luncur > .3 ? der(q.rata / q.luncur) : '-', baris0 = q => [['Rata-rata buntut keluar', rataan(q)], ['Paling lama tanpa putus', dtk(q.terlama)], ['Melintir', q.melintir + ' kali'], ...(q.id === 'donat' ? [['Waktu', dtk(q.t)]] : [])];

const donat = (tingkat, ulang, jenis) => latihan('donat', jenis, {
  batas: 50, penuh: { gas: true }, pita: [LUNCUR, 45], siap: ['Gas pelan, lurus', 'Tahan [W]'], judul: 'Donat satu putaran',
  baris: q => [['Berputar sambil meluncur', der(Math.min(PENUH, q.sapu?.[0] || 0))], ...baris0(q)],
  jalan(q, m, { nilai }) { const h = lingkaran(q, m, 0, PENUH, [1, 3, 4]); return q.sapu[0] >= PENUH ? nilai() : h; },
  putusan: q => lingkaranPutusan(q, (q.sapu?.[0] || 0) < PENUH, 'Belum satu putaran'),
});
const delapan = (tingkat, ulang, jenis) => latihan('delapan', jenis, {
  batas: 75, penuh: { gas: true }, pita: [LUNCUR, 45], siap: ['Gas pelan, lurus', 'Tahan [W]'], judul: 'Angka delapan jadi',
  baris: q => [['Kerucut pertama', der(Math.min(SETENGAH, q.sapu?.[0] || 0))], ['Kerucut kedua', der(Math.min(SETENGAH, q.sapu?.[1] || 0))], ...baris0(q)],
  jalan(q, m, { nilai }) {
    if (!q.dua) { const h = lingkaran(q, m, 0, SETENGAH, [1, 2, 2]); const lurus = Math.abs(sudut(Math.atan2(PINDAH.y - q.gy, JARAK8 + PINDAH.x - q.gx) - q.arah)); if (q.sapu[0] < SETENGAH || q.sapu[0] < SETENGAH + PINDAH.tunggu && lurus > PINDAH.lurus) return q.sapu[0] >= SETENGAH && h.teks.startsWith('Tahan gasnya') ? P(2, 'Tahan gasnya sampai ke arah kerucut kedua', h.tombol) : h; q.dua = true; q.r = -1; q.cx = JARAK8; q.st = 'pindah'; q.pindahDi = q.t; q.aksi = 3; q.lebih = q.kurang = false; q.lepas = 0; return P(3, 'Lepas gas, luruskan', 'Lepas semuanya'); }
    // pindah: buntutnya dibiarkan kembali dulu, lalu hidungnya diarahkan ke sebelah kiri kerucut kedua supaya bisa langsung belok kanan mengitarinya
    if (q.st === 'pindah') {
      const [x, y] = [q.gx, q.gy], dx = JARAK8 + PINDAH.x - x, dy = PINDAH.y - y, tuju = sudut(Math.atan2(dy, dx) - q.a), d = Math.hypot(dx, dy); q.aksi = 3; if (Math.abs(q.b) > 12 && q.V > 2 && q.t - q.pindahDi < 2.5) return P(3, 'Lepas gas, luruskan', 'Lepas semuanya');
      if (d < 4.5 || q.d < 10 && q.t - q.pindahDi > 2.5 || q.t - q.pindahDi > 12) { q.st = 'maju'; q.lamaSt = 0; } else if (q.V > 5 && Math.abs(tuju) < .25) return P(3, 'Lepas gas, lurus ke kerucut kedua', 'Lepas [W]'); else return Math.abs(tuju) < .25 ? P(3, 'Gas, lurus ke kerucut kedua', 'Tahan [W]') : P(3, `Gas pelan, belok ${tuju > 0 ? 'kiri' : 'kanan'}`, `${q.V > 4 ? 'Lepas [W], tahan' : 'Tahan [W] dan'} ${tuju > 0 ? '[A]' : '[D]'}`);
    }
    const h = lingkaran(q, m, 1, SETENGAH, [3, 4, 4]); return q.sapu[1] >= SETENGAH ? nilai() : h;
  },
  putusan: q => lingkaranPutusan(q, Math.min(...(q.sapu || [0, 0])) < SETENGAH, q.dua ? 'Kerucut kedua belum cukup' : 'Kerucut pertama belum cukup'),
});

// ---------- drift tikungan
const PETUNJUK = { keluar: 7, tuas: 6, hidung: 48, lebih: 32 };  // derajat, semuanya diramal sedikit ke depan supaya sempat dituruti
const tikungan = (tingkat, ulang, jenis) => { jenis = rapikanJenis(jenis); const T = TIKUNG[jenis], gas = jenis === 'avanza', PERLU = gas ? .8 : .6; return latihan('tikungan', jenis, {
  batas: 40, diam: 2.5, penuh: gas ? { gas: true } : { belok: true }, pita: [LUNCUR, gas ? 45 : 40], siap: [`Gas sampai ${T.masuk} km/jam`, 'Tahan [W]'], judul: 'Keluar tikungan sambil lurus',
  baris: q => [['Kecepatan masuk', q.masuk == null ? '-' : laju(q.masuk)], ['Meluncur', dtk(q.luncur)], ['Jauhnya', meter(q.jauhLuncur)], ['Buntut paling jauh', der(q.puncak)], ['Arah waktu lewat gerbang', q.gerbang == null ? 'belum lewat' : `${der(Math.abs(q.gerbang))} dari lurus`]],
  jalan(q, m, { nilai }) {
    const a = q.arah * G, [gx, gy] = TIKUNG.gerbang; if (q.senggol) return nilai(); if (q.lintir) { q.gagalLintir = true; } if (q.gagalLintir) return q.V < .6 || (q.lamaLintir = (q.lamaLintir || 0) + q.dt) > 3 ? nilai() : P(q.f, 'Melintir, injak rem', 'Tahan [S]');
    if (q.gy > gy - 2.6 && q.gerbang == null && q.f > 1) { const x = q.gx + 2.6 * Math.cos(q.a); if (q.gy + 2.6 * Math.sin(q.a) > gy) { q.gerbang = q.belok * G - 90; q.lewat = Math.abs(x - gx) < TIKUNG.lebar / 2; q.bGerbang = q.b; if (!q.lewat) q.catat('gerbang', m); } }
    if (q.gerbang != null && (q.sudahLewat = (q.sudahLewat || 0) + q.dt) > .7) return nilai(); if (q.gx > 34 || q.gx < -20 || q.gy < -9) { q.catat('gerbang', m); return nilai(); }
    if (q.f === 1) {
      if (q.gx + q.V * .35 > 0) { q.f = q.aksi = 2; q.masuk = q.V; } else { const cepat = km(q.V + jepit(m.a, -2, 4) * .35); if (cepat > T.masuk + 5) return P(1, 'Terlalu cepat, lepas gas', 'Lepas [W]'); if (Math.abs(q.belok) > .1 && q.V > 2) return P(1, `Luruskan, sedikit ke ${q.belok > 0 ? 'kanan' : 'kiri'}`, `Ketuk ${q.belok > 0 ? '[D]' : '[A]'}`); return cepat >= T.masuk ? P(1, 'Cukup, tahan lajunya', 'Ketuk [W]') : P(1, `Gas sampai ${T.masuk} km/jam`, 'Tahan [W]'); }
    }
    q.sejak = (q.sejak || 0) + q.dt; if (q.f === 2) { if (gas ? q.pb > PETUNJUK.keluar : q.pb > PETUNJUK.tuas || q.tuasLama > .95 || q.sejak > 2.4) { q.f = q.aksi = 3; } else if (a > 100) q.f = q.aksi = 4; }
    const hidung = (q.belok + q.w * .35) * G; q.di3 = q.f === 3 ? (q.di3 || 0) + q.dt : 0; if (q.f === 3 && (gas ? q.di3 > .3 && (hidung > PETUNJUK.hidung || q.pb > PETUNJUK.lebih) : hidung > 80 && q.pb < 14 || q.b < 8 && q.naik < 0) || q.sejak > 5) q.f = q.aksi = 4;
    if (q.f === 2) return gas ? P(2, 'Gas penuh, belok kiri', 'Tahan [A] dan [W] dan [Panah atas]') : P(2, 'Belok kiri, tarik rem tangan', 'Tahan [A] dan [Panah kiri] dan [Spasi]');
    if (q.f === 3) return gas ? q.pb < 12 ? P(3, 'Belok kiri lagi, tahan gas', 'Tahan [A] dan [W] dan [Panah atas]') : P(3, 'Setir ke kanan, tahan gas', 'Lepas [A], tahan [W] dan [Panah atas]') : m.tuas > .2 ? P(3, 'Lepas rem tangan, setir ke kanan', 'Lepas [Spasi], tahan [D]') : q.b > 12 ? P(3, 'Setir ke kanan, ikuti buntutnya', 'Lepas semuanya') : P(3, 'Belok kiri, gas pelan', 'Tahan [W] dan [A]');
    if (q.b > 12 || q.b > 4 && q.naik > 15) return P(4, gas ? 'Lepas gas, setir ke kanan' : 'Setir ke kanan, ikuti buntutnya', q.pb > 20 ? 'Lepas [W], tahan [D]' : 'Lepas semuanya'); const e = 90 - (q.belok + q.w * .3) * G; return Math.abs(e) > 14 ? P(4, `Gas pelan, belok ${e > 0 ? 'kiri' : 'kanan'}`, `Tahan [W] dan ${e > 0 ? '[A]' : '[D]'}`) : P(4, 'Gas, keluar lewat gerbang', 'Tahan [W]');
  },
  putusan: q => [
    [q.senggol, 'Kerucutnya kena', 'Kerucutnya tersenggol. Lihat ke tengah gerbang, bukan ke kerucutnya.', 'kerucut'],
    [q.melintir, 'Mobilnya melintir', gas ? 'Buntutnya keluar terlalu jauh. Lepas gas dan putar balik setirnya lebih awal, sebelum mobilnya melintang.' : `Rem tangan ditarik ${dtk(q.tuasLama)}. Lepas lebih awal, begitu buntutnya mulai keluar.`, 'melintir'],
    [q.masuk == null, 'Belum sampai tikungan', `Gas dulu sampai ${T.masuk} km/jam, beloknya mulai di aspal yang basah.`],
    [q.luncur < PERLU && !gas && q.tuasLama < .4, 'Buntutnya belum meluncur', `Rem tangan cuma ditarik ${dtk(q.tuasLama)}. Tarik kira-kira satu detik selagi belok.`],
    [q.luncur < PERLU, 'Buntutnya belum meluncur', gas ? `Baru meluncur ${dtk(q.luncur)}. ${alatGas(q)} selagi belok, dan jangan dilepas sebelum buntutnya keluar.` : km(q.masuk) < T.masuk - 7 ? `Masuknya cuma ${laju(q.masuk)}. Gas sampai ${T.masuk} km/jam dulu.` : `Baru meluncur ${dtk(q.luncur)}. Belok lebih dalam selagi rem tangannya ditarik.`],
    [q.gerbang == null || !q.lewat, 'Tidak lewat gerbang', gas ? 'Keluarnya melebar. Masuk sedikit lebih pelan, atau belok lebih awal.' : 'Mobilnya tidak sampai gerbang. Begitu buntutnya kembali, langsung gas pelan ke tengah kedua kerucut.', 'gerbang'],
    [Math.abs(q.gerbang) > 35 || Math.abs(q.bGerbang) > 30, 'Keluarnya masih melintang', `Waktu lewat gerbang mobilnya miring ${der(Math.abs(q.gerbang))}. Lepas gas dan luruskan setir lebih awal.`, 'gerbang'],
    [km(q.masuk) > T.masuk + 8, null, `Masuknya ${laju(q.masuk)}, lebih dari yang perlu. Cukup ${T.masuk} km/jam.`],
    [q.puncak > 50, null, `Buntutnya sampai ${der(q.puncak)}, hampir melintir. ${gas ? 'Kurangi gas begitu lewat 30 derajat.' : 'Lepas rem tangannya sedikit lebih awal.'}`],
    [Math.abs(q.gerbang) > 18, null, `Waktu lewat gerbang masih miring ${der(Math.abs(q.gerbang))}. Luruskan setirnya sedikit lebih awal.`],
    [true, null, 'Sudah mirip contohnya. Coba tahan buntutnya sedikit lebih lama sebelum diluruskan.']],
}); };

// ---------- parkir drift
BENTUK.parkir.petak = PETAK;
const parkir = (tingkat, ulang, jenis) => { jenis = rapikanJenis(jenis); const S = spekMobil(jenis), U = S.UKURAN, tengah = [(PETAK[0] + PETAK[2]) / 2, (PETAK[1] + PETAK[3]) / 2]; return latihan('parkir', jenis, {
  batas: 40, diam: .5, penuh: { belok: true }, pita: null, siap: ['Gas penuh sampai kerucut', 'Tahan [W]'], judul: 'Masuk petak sambil meluncur',
  baris: q => [['Kecepatan masuk', q.masuk == null ? '-' : laju(q.masuk)], ['Berputar', der(Math.abs(q.a) * G)], ['Meleset maju atau mundur', q.meleset ? meter(Math.abs(q.meleset[0])) : '-'], ['Meleset ke samping', q.meleset ? meter(Math.abs(q.meleset[1])) : '-'], ['Miring', q.miring == null ? '-' : der(q.miring)]],
  jalan(q, m, { nilai }) {
    if (q.f === 1) { if (m.tuas > .3 || q.gx + q.V * .37 > 0) { q.f = q.aksi = 2; q.masuk = q.V; q.tarik = null; } else { if (Math.abs(q.belok) > .08 && q.V > 2) return P(1, `Luruskan, sedikit ke ${q.belok > 0 ? 'kanan' : 'kiri'}`, `Ketuk ${q.belok > 0 ? '[D]' : '[A]'}`); return P(1, 'Gas penuh sampai kerucut', 'Tahan [W]'); } }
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
      [luar && a < 130, 'Belum berbalik', `Berputarnya baru ${der(a)}. ${q.masuk * 3.6 < 33 ? 'Gas penuh dari awal, tenaga putarnya dari situ.' : q.auto ? 'Tekan A dan panah kiri bareng waktu rem tangannya ditarik.' : 'Putar setirnya lebih dalam waktu rem tangannya ditarik.'}`, 'henti'],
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
  donat: { id: 'donat', nama: 'Donat', tempat: KAKI, kelompok: 'drift', pin: pin('donat'), utuh: true, tanpa: { ertiga: DEPAN }, bisa: 'avanza', masuk: 'Aspal basah, putari satu kerucut', kamera: { sudut: 90, tunduk: 30, buka: 1, diam: true }, jalur: j => contohDrift('donat', j).jalur,
    langkah: [{ teks: 'Gas pelan ke samping kerucut, 12 km/jam', tuts: ['W'] }, { teks: 'Belok kiri, gas penuh sampai buntutnya keluar', tuts: ['A', '+', 'W', '+', 'Panah atas'] }, { teks: 'Setir ke kanan, ikuti buntutnya', tuts: ['W', '+', 'Panah atas', 'Lepas', 'A'] }, { teks: 'Atur gasnya sampai satu putaran', tuts: ['W', '+', 'Panah atas', 'ketuk', 'A'] }], hati: HATI, buat: donat },
  delapan: { id: 'delapan', nama: 'Angka delapan', tempat: KAKI, kelompok: 'drift', pin: pin('delapan'), utuh: true, tanpa: { ertiga: DEPAN }, bisa: 'avanza', masuk: 'Aspal basah, dua kerucut berjarak 16 meter', kamera: { sudut: 80, tunduk: 30, buka: 1, diam: true }, jalur: j => contohDrift('delapan', j).jalur,
    langkah: [{ teks: 'Gas pelan ke samping kerucut pertama', tuts: ['W'] }, { teks: 'Belok kiri, gas penuh, meluncur mengitarinya', tuts: ['A', '+', 'W', '+', 'Panah atas'] }, { teks: 'Lepas gas, belok kanan ke kerucut kedua', tuts: ['Lepas', 'W', 'tahan', 'D'] }, { teks: 'Gas penuh lagi, sekarang belok kanan', tuts: ['D', '+', 'W', '+', 'Panah atas'] }], hati: HATI, buat: delapan },
  tikungan: { id: 'tikungan', nama: 'Drift tikungan', tempat: KAKI, kelompok: 'drift', pin: pin('tikungan'), kamera: { sudut: -50, tunduk: 20, luas: .8 }, jalur: j => contohDrift('tikungan', j).jalur, hati: HATI, buat: tikungan,
    versi: { avanza: { masuk: 'Masuk 20 km/jam, aspal basah', langkah: [{ teks: 'Gas sampai 20 km/jam', tuts: ['W'] }, { teks: 'Belok kiri, gas penuh sampai buntutnya keluar', tuts: ['A', '+', 'W', '+', 'Panah atas'] }, { teks: 'Setir ke kanan, tahan dengan gas', tuts: ['Lepas', 'A', 'tahan', 'W', '+', 'Panah atas'] }, { teks: 'Lepas gas, luruskan, keluar lewat gerbang', tuts: ['Lepas semuanya', 'lalu', 'W'] }] },
      ertiga: { masuk: 'Masuk 30 km/jam, pakai rem tangan', langkah: [{ teks: 'Gas sampai 30 km/jam', tuts: ['W'] }, { teks: 'Belok kiri sambil tarik rem tangan', tuts: ['A', '+', 'Panah kiri', '+', 'Spasi'] }, { teks: 'Lepas rem tangan, setir ikuti buntutnya', tuts: ['Lepas semuanya'] }, { teks: 'Gas pelan, keluar lewat gerbang', tuts: ['W'] }] } } },
  parkir: { id: 'parkir', nama: 'Parkir drift', tempat: KAKI, kelompok: 'drift', pin: pin('parkir'), masuk: 'Gas penuh 20 meter, aspal kering', kamera: { sudut: 0, tunduk: 20 }, jalur: j => contohDrift('parkir', j).jalur, buat: parkir,
    langkah: [{ teks: 'Gas penuh lurus sampai kerucut', tuts: ['W'] }, { teks: 'Belok kiri sambil tarik rem tangan', tuts: ['A', '+', 'Panah kiri', '+', 'Spasi'] }, { teks: 'Hampir berbalik: luruskan setir', tuts: ['Spasi', 'Lepas', 'A'] }, { teks: 'Tahan rem tangan sampai berhenti', tuts: ['Spasi'] }],
    hati: 'Jangan pernah dicoba di parkiran sungguhan. Meleset satu meter saja sudah kena mobil orang, atau orang yang sedang lewat. Ban yang tersangkut kanstin waktu melintang bisa membuat mobil terguling. Belajarnya di lahan kosong yang luas, dengan kerucut, bersama pelatih.' },
};
Object.assign(DRIFT.tikungan, DRIFT.tikungan.versi.avanza);  // yang ditanya tanpa menyebut mobilnya
// latihannya untuk satu mobil: langkah dan keterangannya bisa berbeda. jalurnya dari contoh mobil itu sendiri
export const versi = (l, jenis) => l.versi ? { ...l, ...l.versi[rapikanJenis(jenis)] } : l;
export { TEMPAT, BENTUK, TIKUNG, PETAK, PINDAH, TAHAN, PETUNJUK, BANTING, JARI };
