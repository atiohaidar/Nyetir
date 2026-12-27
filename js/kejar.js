// Kamera kejar di belakang mobil. Tidak bergantung pada Three.js, jadi bisa diukur di Node (uji/rasa.mjs). Koordinat gerak: x utara, y barat, tinggi ke atas.
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), lembut = q => { q = jepit(q, 0, 1); return q * q * (3 - 2 * q); };
// Pegas teredam kritis, jawaban persisnya: tidak pernah lewat dari tujuannya, dan hasilnya sama di 30 maupun 144 gambar per detik. w = kecekatan (1 per detik); tertinggal 2/w detik dari tujuan yang bergerak
export function pegasKritis(x, v, tuju, w, dt) { const d = x - tuju, b = v + w * d, e = Math.exp(-w * dt); return [tuju + (d + b * dt) * e, (v - w * b * dt) * e]; }
export const pegasArah = (x, v, tuju, w, dt) => pegasKritis(x, v, x + Math.atan2(Math.sin(tuju - x), Math.cos(tuju - x)), w, dt);

const DEKAT = [4.7, .7];  /* motor lebih kecil: kameranya lebih dekat, dan titik yang dilihatnya di tengah motor */ export const JAUH = 6.3, TUNDUK = .27;
export function buatKejar(K, tenang = false) {
  const Q = { mundur: 0, tMundur: 0, potong: 0, pusing: 0 }, V = {};
  // satu sifat kamera yang punya pegasnya sendiri
  const ikut = (n, tuju, w, dt, mulai, arah = false) => { if (mulai || Q[n] == null) { Q[n] = tuju; V[n] = 0; } else [Q[n], V[n]] = (arah ? pegasArah : pegasKritis)(Q[n], V[n], tuju, w, dt); return Q[n]; };
  // jarak bebas ke arah kamera. Batang pohon dan tiang (kiri dan kanannya kosong, lebarnya kurang dari semeter) dilewati saja: dianggap tembok, kameranya melompat maju beberapa meter tiap lewat pohon
  const penuh = (x, y) => K.petak(x, y) === 2, sempit = (x, y, c, n) => { for (const w of [.5, -.5]) for (let u = -.5; u <= 1; u += .25) if (penuh(x + c * u - n * w, y + n * u + c * w)) return false; return true; };
  // tembok setebal setengah meter dihitung penuh, yang lebih tipis makin sedikit pengaruhnya
  const jarakBebas = (x, y, a, D) => { const c = -Math.cos(a), n = -Math.sin(a); let tebal = 0, dekat = 99, lewat = false; if (K.petak) for (let d = 1.2; d < D + .6; d += .1) { if (!penuh(x + c * d, y + n * d)) { tebal = 0; lewat = false; continue; } if (!tebal) lewat = sempit(x + c * d, y + n * d, c, n); tebal += .1; if (lewat && tebal < 1) continue; dekat = Math.min(dekat, d - tebal + 8 * Math.max(0, 1 - tebal / .5) ** 2); if (tebal > .5) break; } return dekat; };
  // s = letak mobil yang sudah dihaluskan antar langkah. Hasil: mata dan titik yang dilihat [x, y, tinggi], dan sudut lebar
  function langkah(m, s, dt, { mulai = false, parkir = false, z = 0, belakang = false, geser = { a: 0, b: 0, z: 1 }, aspek = 1 } = {}) {
    const c = Math.cos(s.t), n = Math.sin(s.t), v = m.v, laju = Math.abs(v), cepat = lembut(laju / 14), maju = lembut((v - 1) / 4), P = (nama, tuju, w, arah) => ikut(nama, tuju, w, dt, mulai, arah);
    // mundur: sesudah hampir setengah detik kamera naik sedikit supaya tanah di belakang mobil kelihatan. Kiri tetap kiri, jadi setirnya tidak perlu dibalik di kepala
    Q.tMundur = mulai ? (v < -.12 ? 1 : 0) : v < -.3 ? Math.min(.8, Q.tMundur + dt) : v > .3 ? Math.max(0, Q.tMundur - dt * 2) : Q.tMundur; const k = P('mundur', Q.tMundur > .45 ? 1 : 0, 3);
    // arah: tertinggal dari hidung mobil, jadi mobilnya yang kelihatan berputar dan dunianya menyusul dengan tenang. Kamera yang ikut tiap ketukan A dan D membuat pusing. Kalau buntut meluncur, kamera ikut arah luncurnya
    const luncur = Math.atan2(m.vl, Math.max(1, laju)) * .55 * maju, A0 = P('arah', s.t + luncur, 4.4 - .4 * cepat, true) + (belakang ? Math.PI : 0) + geser.a;
    const lirik = P('lirik', belakang ? 0 : jepit(m.w * .17, -.1, .1) * maju, 2.2);  // menengok ke dalam tikungan, mobilnya bergeser ke sisi luar layar
    const tunduk = P('tunduk', TUNDUK + (parkir ? .1 : 0) * (1 - cepat) - .06 * cepat + .2 * k, 3.2), jauh = P('jauh', (m.spek?.REBAH ? DEKAT[0] : JAUH) + 1.1 * cepat + 1.1 * k + jepit((m.a || 0) * .15, -.7, .55) * lembut(laju / 2), 4.2), depan = P('depan', (m.spek?.REBAH ? DEKAT[1] : 1.5) - (m.spek?.REBAH ? .5 : 1.2) * k, 3.2), tinggi = P('tinggi', z, 2.5 + 55 * Math.max(0, Math.abs(z - (Q.tinggi ?? z)) - .05));  // tanah yang tidak rata (5 cm ke bawah) tidak sampai ke kamera, tanjakan tetap diikuti
    const B = jepit((belakang ? .3 : tunduk) + geser.b, .06, 1.5), x = s.x + c * depan, y = s.y + n * depan, D = jauh * aspek * geser.z, C = Math.cos(B);
    // mobil berputar kencang (J-turn): kamera yang terhalang tembok tetap serendah 31 derajat, supaya jalan keluarnya kelihatan waktu setir dibalas. Biasanya ia naik ke atas atap
    Q.pusing = mulai ? 0 : Math.abs(m.w) > .8 ? 1 : Math.max(0, Q.pusing - dt / 1.2); const rendah = P('rendah', +(Q.pusing > 0), 7);
    // kalau terhalang tembok: maju sambil naik ke atas mobil dalam seperenam detik, lalu mundur lagi pelan-pelan
    const bebas = jarakBebas(x, y, A0, D * C), dekat = [.12, .25, .4, .6].reduce((q, g) => Math.min(q, jarakBebas(x, y, A0 + g, D * C) + g * 5, jarakBebas(x, y, A0 - g, D * C) + g * 5), bebas), potong = Math.max(0, D * C - Math.max(.9, dekat - .6));  // tembok di samping sudah terasa sebelum kamera sampai ke sana
    [Q.potong, V.potong] = mulai ? [potong, 0] : pegasKritis(Q.potong, V.potong, potong, potong > Q.potong ? 13 : 2.6, dt); let E = D - Q.potong / C;
    if (K.petak) for (const isi = q => [[q, 0], [-q, 0], [0, q], [0, -q]].filter(([u, v]) => K.petak(x - Math.cos(A0) * C * E + u, y - Math.sin(A0) * C * E + v) === 2).length; E > 1 && isi(.2) === 4 && isi(.5) > 1;) E -= .15;  // jaga-jaga: jangan pernah di dalam bangunan. Batang pohon dan tiang tidak dihitung: dari dalamnya tidak kelihatan apa-apa, sedangkan lompatannya kelihatan
    const h = tinggi + 1.05;
    const X = x - Math.cos(A0) * C * E, Y = y - Math.sin(A0) * C * E; let H = h + Math.sin(B) * D + Q.potong * .3; H += (Math.min(H, h + Math.max(1.25, C * E * (.6 + 2 * Math.max(0, geser.b)))) - H) * rendah; const lantai = K.tinggi(X, Y) + .5, atap = K.atap ? K.atap(X, Y) : 1e9; if (H > atap) H = atap; if (H < lantai) H = lantai;
    const lc = Math.cos(lirik), ls = Math.sin(lirik), dx = x - X, dy = y - Y; return { mata: [X, Y, H], lihat: [X + dx * lc - dy * ls, Y + dx * ls + dy * lc, h], fov: 50 + (tenang ? 0 : 12 * lembut(laju / 17)), arah: A0, jauh: E, lirik };
  }
  return { langkah, Q };
}
