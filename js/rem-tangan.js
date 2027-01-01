// Rem tangan: tuas, kabel ke dua teromol belakang, dan putaran roda belakang. Dipakai Mobil.satu() di gerak.js, berlaku untuk penggerak depan dan belakang.
// torsi = gaya rem di tapak ban waktu tuas penuh (N, dua ban). Untuk mengunci harus melebihi gesek ban belakang, 5,4 kN waktu Ertiga kosong. Menahan mobil bermuatan penuh (1,8 ton) di tanjakan 30 persen saja sudah perlu 5,3 kN, jadi tarikan tangan yang kuat kira-kira segini
// naik dan lepas = detik dari turun ke penuh dan sebaliknya. roda = berat dua roda belakang kalau putarannya dihitung sebagai gerak lurus: inersia / jari-jari kuadrat (kg). Semuanya perkiraan. Ini punya Ertiga; mobil lain membawa tuasnya sendiri di m.spek.TUAS (kendaraan.js)
export const TUAS = { torsi: 8800, naik: .2, lepas: .1, roda: 20 };
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

export const tarikTuas = (m, h, i) => { const T = m.spek?.TUAS || TUAS; return m.tuas = i.tangan || i.diam ? Math.min(1, m.tuas + h / T.naik) : Math.max(0, m.tuas - h / T.lepas); };

// Satu gandar selama rodanya tidak menggelinding begitu saja. Belakang: tuas ditarik, baru dilepas, atau roda itu yang didorong mesin. Depan: ban yang diputar mesin di tempat (burnout) karena mobilnya ditahan ban belakang.
// roda = nama angka laju tapaknya di mobil, tuas = 0 sampai 1, berat = kelembaman putarnya (kg), D = batas gesek dua ban (N), kaku = gaya per selip, luncur = gesek waktu menggelincir dibanding batasnya, dorong = gaya mesin di roda (N), kaki = rem kaki di gandar ini (N), tetap = roda ini digerakkan mesin.
// Ban melawan arah gesernya terhadap jalan: ke depan sejauh beda laju mobil dan laju tapak roda, ke samping sejauh vl. Satu lengkung untuk keduanya, jadi yang habis untuk mengerem atau mendorong tidak ada lagi untuk menahan buntut.
// Hasil: maju = gaya ke mobil (N), kunci = rodanya berhenti, lentur = kelenturan ke samping untuk hitungan implisit (null kalau terkunci), sisa = batas gaya ke samping (N). null = roda sudah menggelinding lagi
export function gandar(m, h, { roda = 'putarB', tuas = m.tuas, berat = (m.spek?.TUAS || TUAS).roda, v = m.v, vl = m.vl, D, kaku, luncur, dorong = 0, kaki = 0, tetap = false }) {
  if (!tuas && !tetap && m[roda] == null) return null;
  const q0 = m[roda] ?? v, dasar = q => Math.max(Math.abs(v), Math.abs(q), 1), M = berat;
  const C = (Math.PI - Math.asin(luncur)) / 1.5, k = Math.max(1, kaku) / C / Math.max(1, D), gaya = p => D * Math.sin(C * Math.atan(k * p));  // lengkungnya turun ke gesek luncur waktu selipnya penuh
  // ABS tidak bisa melepas kabel rem tangan, tapi rem kakinya mengendur selama roda ini menggelincir
  const rem = tuas * (m.spek?.TUAS || TUAS).torsi + kaki * (Math.abs(v) > 1.5 ? jepit(2 - Math.abs(v - q0) / dasar(q0) / .15, 0, 1) : 1);
  // laju roda di akhir langkah, implisit: gaya bannya sendiri ikut meredam, jadi tenang walau rodanya ringan. Kekakuannya dicocokkan beberapa kali
  let q = q0, K = 0, kunci = false;
  for (let n = 0; n < 5; n++) { const s = Math.hypot(v - q, vl), p = s / dasar(q); K = p > 1e-5 ? gaya(p) / s : kaku / dasar(q); const z = M * q0 + h * (K * v + dorong), r = h * rem; kunci = Math.abs(z) <= r; const baru = kunci ? 0 : (z - Math.sign(z) * r) / (M + h * K); if (n < 4) q = kunci ? 0 : (q + baru) / 2; else q = baru; }
  m[roda] = q; if (!tuas && !tetap && Math.abs(v - q) < .03 * Math.abs(v) + .03) m[roda] = null;
  const u = Math.hypot(v, vl);
  if (kunci) { // diam: menahan sampai batas geseknya atau sampai teromolnya selip. Meluncur: melawan arah luncur, sebesar gesek luncur
    if (Math.abs(v) < 1e-6) return { maju: 0, tahan: Math.min(D, Math.max(0, rem - Math.abs(dorong))), kunci, lentur: null, sisa: D };
    const g = luncur * D, maju = -Math.sign(v) * g * (u > .05 ? Math.abs(v) / u : 1); return { maju, tahan: 0, kunci, lentur: null, sisa: u < .5 ? Math.sqrt(D * D - maju * maju) : g * Math.abs(vl) / u + 40 }; }  // hampir berhenti: bannya mulai memegang lagi, sebatas sisa lingkaran geseknya
  const s = Math.hypot(v - q, vl), maju = s ? gaya(s / dasar(q)) * (q - v) / s : 0; return { maju, tahan: 0, kunci, lentur: 1 / (Math.max(K, 1) * h), /* kedua ban terangkat dari tanah: K nol, dan tanpa batas ini hitungannya jadi tak hingga lalu mobilnya hilang */ sisa: Math.sqrt(Math.max(0, D * D - maju * maju)) };  // dibaca dari lengkungnya di laju roda yang jadi, bukan dari K tebakan terakhir, jadi tidak pernah melebihi D
}

// untuk gambar: putaran roda belakang dibanding jalan yang ditempuhnya. 1 = menggelinding, 0 = terkunci
const banding = (q, v) => q == null ? 1 : jepit(q / (Math.abs(v) < .3 ? .3 * (Math.sign(v) || 1) : v), -8, 8);
export const putaranBelakang = m => banding(m.putarB, m.v);
