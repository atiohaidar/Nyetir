// Contoh sungguhan sebelum latihan manuver: mobil yang sama, di tempat yang sama, dikendarai sopir contoh dari manuver.js lewat fisika yang sama. Bukan rekaman dan bukan animasi.
// Di sini: masukannya tiap langkah, waktu yang melambat di tahap yang penting, dan kamera dari atas samping. Tidak memakai Three.js atau halaman, jadi bisa diuji di Node (uji/contoh.mjs). Tampilannya di js/demo-layar.js
import { spekMobil } from './kendaraan.js'; import { jalurContoh } from './manuver.js'; import { versi } from './drift.js'; import { pegasKritis } from './kejar.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), tengah = ({ UKURAN: U }) => U.P / 2 - U.belakang, RAD = Math.PI / 180;  // mobilnya = L.jenisMobil
const BACA = 3;  // detik paling sedikit untuk satu tahap: membaca satu kalimat sambil melihat tuas atau pedalnya bergerak
const HENTI = 1.2;  // detik diam sesudah contohnya berhenti, sebelum kartunya muncul

// jalur contohnya di tanah rata: latihan drift membawa hitungannya sendiri
const jalurnya = (l, jenis) => l.jalur ? l.jalur(jenis) : jalurContoh(l.id, jenis), kameranya = l => l.kamera || KAMERA_CONTOH[l.id];
// jalur contoh di tempat aslinya: tengah badan mobil [x, y], arah, tahap, dan bagian yang selip (arah jalannya tidak searah hidungnya)
export function tapakContoh(l, L) {
  const [ox, oy, t0] = L.contoh.asal, c = Math.cos(t0), s = Math.sin(t0), J = jalurnya(l, L.jenisMobil), TENGAH = tengah(spekMobil(L.jenisMobil));
  return Object.assign(J.map((p, i) => { const x = p.x + TENGAH * Math.cos(p.t), y = p.y + TENGAH * Math.sin(p.t), a = J[Math.max(0, i - 1)], b = J[Math.min(J.length - 1, i + 1)], v = Math.hypot(b.x - a.x, b.y - a.y); return { x: ox + x * c - y * s, y: oy + x * s + y * c, t: p.t + t0, tahap: p.tahap, waktu: p.waktu, selip: v > .1 && Math.abs(Math.sin(Math.atan2(b.y - a.y, b.x - a.x) - p.t)) > .16 }; }), { jenisMobil: L.jenisMobil });
}

// Seberapa lambat tiap tahap diputar: menurut contohnya (pelan), dan lebih lambat lagi kalau tahapnya terlalu singkat untuk dibaca. Dua yang ujungnya (ancang-ancang dan keluar) tetap waktu asli, kecuali latihannya meminta lain
export function lambat(l, L) { const J = jalurnya(l, L.jenisMobil), P = L.contoh.pelan || {}, awal = n => J.find(p => p.tahap === n)?.waktu; return { 1: P[1] || 1, 2: Math.min(P[2] || 1, (awal(3) - awal(2)) / BACA), 3: Math.min(P[3] || 1, (awal(4) - awal(3)) / BACA), 4: P[4] || 1 }; }

// Kamera: arahnya tetap, jadi yang kelihatan berputar mobilnya, bukan dunianya. Yang berubah pelan cuma geser dan jaraknya, supaya mobil dan tempat manuvernya selalu utuh di layar.
// sudut = dari arah jalannya mobil (derajat, positif = kamera di kiri belakangnya), tunduk = derajat. Ketiganya dari belakang arah jalannya, jadi kiri di layar = kiri sopirnya (kecuali J-turn, yang mundur menghadap kamera), dan letaknya dicari supaya tidak ada pohon atau tembok di antaranya, juga di belakang kartu di layar kecil (uji/contoh.mjs)
export const KAMERA_CONTOH = { putar: { sudut: 30, tunduk: 14 }, jturn: { sudut: 30, tunduk: 18 }, buntut: { sudut: -20, tunduk: 13, luas: .4 } };
const FOV = 42, RUANG = { kiri: -.74, kanan: .74, atas: .5, bawah: -.52 }, RUANG_HP = { kiri: -.7, kanan: .42, atas: .5, bawah: -.6 };  // bagian layar yang dipakai: di atas ada tulisan, di bawah pedal, dan di HP ada setir besar di kanan
// Selama ancang-ancang kameranya dekat di mobilnya; makin dekat ke tempat manuvernya, tempat itu makin masuk ke layar. Sesudah manuvernya mulai, tempatnya utuh di layar dan kameranya hampir diam. luas = seberapa penuh tempatnya masuk ke layar (1 = utuh): yang jalurnya panjang diikuti dari dekat, supaya mobilnya tetap besar, dan jalur utuhnya baru kelihatan sesudah contohnya selesai.
// tenang = gerak dikurangi: kameranya diam, dan berpindah sekaligus tiap mobilnya keluar dari potongan jalurnya
export const arahLihat = (l, L) => [L.contoh.asal[2] + (l.id === 'jturn' ? Math.PI : 0) - kameranya(l).sudut * RAD, kameranya(l).tunduk * RAD];
export function kameraContoh(l, L, K, { tenang = false, hp = false } = {}) {
  const S0 = spekMobil(L.jenisMobil), U = S0.UKURAN, TENGAH = tengah(S0), awal = hp ? RUANG_HP : RUANG, ruang = { ...awal }; let kartu = null, g = 0;
  const { buka = .25, luas = 1, diam: utuh = false } = kameranya(l), T = tapakContoh(l, L), [ox, oy, t0] = L.contoh.asal, [A, B] = arahLihat(l, L), cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B), z0 = K?.tinggi(ox, oy) || 0;
  // sumbu kamera: ke depan (d), ke kanan (k), ke atas (a)
  const d = [cA * cB, sA * cB, -sB], k = [sA, -cA, 0], a = [cA * sB, sA * sB, cB], kali = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], TAN = Math.tan(FOV * RAD / 2);
  const sudutMobil = (x, y, t) => { const c = Math.cos(t), s = Math.sin(t), O = []; for (const f of [U.P / 2, -U.P / 2]) for (const w of [U.W / 2, -U.W / 2]) for (const h of [0, 1.7]) O.push([x + f * c - w * s - ox, y + f * s + w * c - oy, h]); return O; };
  const empat = T.find(p => p.tahap === 4), U1 = T.at(-1), di = p => Math.hypot(p.x - empat.x, p.y - empat.y), titik = P => P.map(p => [kali(p, k), kali(p, a), kali(p, d)]), badan = P => titik(P.filter((p, i) => i % 4 === 0 || i === P.length - 1).flatMap(p => sudutMobil(p.x, p.y, p.t))), zona = badan(T.filter(p => p.tahap > 1 && (p.tahap < 4 || di(p) < 7)));
  // gerak dikurangi: seluruh perjalanannya dari diam sampai berhenti lagi (R), dipotong di awal manuvernya dan tiap kira-kira 10 m. Tiap potongan satu kamera diam
  const R = [], potongan = []; if (tenang) {
    const x0 = L.contoh.mulai[0] + TENGAH * Math.cos(t0), y0 = L.contoh.mulai[1] + TENGAH * Math.sin(t0), n = Math.ceil(Math.hypot(T[0].x - x0, T[0].y - y0) / .5); for (let i = 0; i < n; i++) R.push({ x: x0 + (T[0].x - x0) * i / n, y: y0 + (T[0].y - y0) * i / n, t: t0, tahap: 1 });
    R.push(...T.map(p => ({ ...p }))); for (let i = 1; i < 9; i++) R.push({ x: U1.x + i / 2 * Math.cos(U1.t), y: U1.y + i / 2 * Math.sin(U1.t), t: U1.t, tahap: 4 });
    let m = 0; R.forEach((p, i) => { if (i) m += Math.hypot(p.x - R[i - 1].x, p.y - R[i - 1].y); p.m = m; }); const awal = R.find(p => p.tahap > 1).m, bab = p => { const [a, b, geser] = p.m < awal ? [0, awal, 0] : [awal, m, 99], n = Math.max(1, Math.round((b - a) / 10)); return geser + Math.min(n - 1, Math.floor((p.m - a) / (b - a) * n)); };
    R.forEach((p, i) => { const b = bab(p), q = potongan.at(-1); if (q?.b === b) q.D.push(p); else potongan.push({ b, D: i ? [R[i - 1], p] : [p] }); p.no = potongan.length - 1; }); for (const q of potongan) q.Q = badan(q.D); }
  const S = [0, 0, 0], V = [0, 0, 0]; let mulai = true, dekat = 0, lewat = false, maks = 0, di0 = 0, no = 0;
  const ancang = Math.hypot(L.contoh.mulai[0] - ox, L.contoh.mulai[1] - oy), isi = zona.map(q => [...q]);
  // jarak paling dekat yang masih memuat semua titiknya, dan titik tengahnya: dihitung langsung, tanpa coba-coba. Paling jauh `maks`: di layar kecil sisa ruang di samping kartunya sempit, dan kamera yang mundur mengejarnya masuk ke pohon atau gedung
  function bingkai(P, aspek, maks, batas = ruang) {
    const kr = TAN * aspek * batas.kanan, kl = TAN * aspek * batas.kiri, ka = TAN * batas.atas, kb = TAN * batas.bawah; let R = -1e9, r = 1e9, N = -1e9, n = 1e9, dekat = 1e9;
    for (const Q of P) for (const [x, y, z] of Q) { R = Math.max(R, x - kr * z); r = Math.min(r, x - kl * z); N = Math.max(N, y - ka * z); n = Math.min(n, y - kb * z); dekat = Math.min(dekat, z); }
    const cukup = Math.max((R - r) / (kr - kl), (N - n) / (ka - kb), 9 - Math.max(0, dekat)), D = Math.min(cukup, maks); return [((R - kr * D) + (r - kl * D)) / 2, ((N - ka * D) + (n - kb * D)) / 2, D];
  }
  const hasil = { mata: [0, 0, 0], lihat: [0, 0, 0], fov: FOV, jauh: 0, sisi: 0 }, kini = [isi, null], tetap = tenang ? [zona, potongan.at(-1).Q] : [zona];
  // contohnya selesai: tempat manuver dan mobilnya dibawa pelan-pelan ke bagian layar yang tidak tertutup kartu (kanan = tepi kanannya, -1 sampai 1). sekarang = langsung di sana, untuk yang dilewati
  const akhir = (kanan, sekarang) => { const baru = !kartu; kartu ||= { kiri: -.88, kanan, atas: .62, bawah: -.72 }; if (sekarang || tenang && baru) { mulai = true; g = 1; } };
  return Object.assign((s, dt, aspek) => {
    const x = s.x + TENGAH * Math.cos(s.t), y = s.y + TENGAH * Math.sin(s.t); if (kartu) { g = Math.min(1, g + dt / 1.6); const q = g * g * (3 - 2 * g); for (const n in ruang) ruang[n] = awal[n] + (kartu[n] - awal[n]) * q; }
    if (!tenang) { const M = kini[1] = titik(sudutMobil(x, y, s.t)), [a, b, c] = M[0]; const r = jepit(1 - (Math.hypot(s.x - ox, s.y - oy) - 3) / (ancang - 3), 0, 1); dekat = Math.max(dekat, buka + (luas - buka) * r * r * (3 - 2 * r)); const e = Math.hypot(x - empat.x, y - empat.y); if (r > .99 && e < 2.5 && !utuh) lewat = true;
      const u = lewat ? jepit((e - 6) / 16, 0, 1) : 0, w0 = dekat * (1 - .7 * u * u * (3 - 2 * u)), w = w0 + (1 - w0) * g * g * (3 - 2 * g);
      for (let i = 0; i < zona.length; i++) { const q = zona[i], o = isi[i]; o[0] = a + (q[0] - a) * w; o[1] = b + (q[1] - b) * w; o[2] = c + (q[2] - c) * w; } }  // mobilnya sudah keluar dari tempat manuvernya: kameranya ikut
    else if (!kartu) { let d = 1e9, n = di0; for (let i = di0; i < Math.min(R.length, di0 + 40); i++) { const e = Math.hypot(R[i].x - x, R[i].y - y); if (e < d - 1e-6) { d = e; n = i; } } di0 = n; if (R[n].no !== no) { no = R[n].no; mulai = true; } }
    if (kartu && !maks) maks = Math.max(mulai ? 0 : S[2], bingkai(tetap, aspek, 1e9, awal)[2]) * 1.15; const tuju = bingkai(!tenang ? kini : kartu ? tetap : [potongan[no].Q], aspek, maks || 1e9);
    for (let i = 0; i < 3; i++) if (mulai) { S[i] = tuju[i]; V[i] = 0; } else [S[i], V[i]] = pegasKritis(S[i], V[i], tuju[i], 2.4, dt); mulai = false;
    const dalam = Math.max(4, S[2] + (x - ox) * d[0] + (y - oy) * d[1]);  // yang dilihat selalu di depan kamera, sejauh mobilnya: kameranya boleh melewati titik asal
    for (let i = 0; i < 3; i++) { hasil.mata[i] = [ox, oy, z0][i] + k[i] * S[0] + a[i] * S[1] - d[i] * S[2]; hasil.lihat[i] = hasil.mata[i] + d[i] * dalam; }
    hasil.jauh = Math.hypot(x - hasil.mata[0], y - hasil.mata[1], z0 + .8 - hasil.mata[2]); hasil.sisi = ((x - hasil.mata[0]) * k[0] + (y - hasil.mata[1]) * k[1]) / Math.max(1, hasil.jauh); return hasil;
  }, { akhir });
}

// Satu pemutaran. langkah(m, h) = masukan untuk m.satu, sekali tiap langkah fisika. waktu(dt) = detik permainan untuk dt detik di layar
export function buatDemo(l, L) {
  l = versi(l, L.jenisMobil); const sopir = L.contoh.sopir(), P = lambat(l, L); let kala = 1, diam = 0;
  const D = { l, i: { gas: 0, setir: 0 }, get tamat() { return sopir.selesai; }, get tahap() { return sopir.tahap; }, get kala() { return kala; }, usai: false, kamera: 'samping', jalan: 0,
    waktu(dt) { kala += (P[sopir.selesai ? 4 : sopir.tahap] - kala) * (1 - Math.exp(-dt * 7)); return dt * kala; },
    langkah(m, h) {
      if (!sopir.selesai) { D.jalan += h; return D.i = sopir.langkah(m, h); }
      if (m.v === 0 && (diam += h) > HENTI) D.usai = true; return D.i = { jari: true, setir: D.i.setir * Math.exp(-h * 6), rem: .75 };  // contohnya selesai: berhenti baik-baik
    },
    get teks() { return l.langkah[sopir.tahap - 1].teks; } };
  return D;
}
