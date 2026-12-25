// Truk di pemandangan: model, garis jalur ekor, kamera, dan dua spion. Dimuat dunia.js hanya kalau pemain memilih truk.
// Koordinat gerak (x, y) menjadi (x, 0, -y) di Three.js, sama dengan dunia.js.
import * as T from 'three';
import { siapkanTruk } from './truk-bentuk.js';
import { KEPALA as U, ATUR_TRUK as A0, setirTahan } from './truk.js';
import { pegasArah, pegasKritis } from './kejar.js'; import { buatTenang, AYUN_TRUK, tinggiTruk } from './tenang.js';
import { mutuKini, pilihMutu } from './gambar.js';
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), halus = (v, t, r, dt) => v + (t - v) * (1 - Math.exp(-r * dt)), putarKe = (v, t, r, dt) => v + Math.atan2(Math.sin(t - v), Math.cos(t - v)) * (1 - Math.exp(-r * dt));
const sudut = a => Math.atan2(Math.sin(a), Math.cos(a)), LANGIT = new T.Color(.62, .74, .9);

export async function buatTruk({ renderer: r, scene, map, K, kam, hp, ambil, lapis, putih, hijau, geser, disentuh, guncangan, tenang }) {
  const M = siapkanTruk(await ambil((hp ? './mobil/truk-ringan.bin' : './mobil/truk.bin') + new URL(import.meta.url).search), { hp, halus: (mutuKini().dipakai || pilihMutu(hp).mutu) !== 'ringan' && !hp }), { akar, kepala, ekor } = M; scene.add(akar); kepala.rotation.order = ekor.rotation.order = 'YXZ';
  akar.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.userData.tanpaBayangan = /kaca|lampu|spion|selang/.test(o.name + o.material.name) || o.material.transparent; } });
  const gelap = [map.bayangan.sentuh(kepala, { gelap: .7 }), map.bayangan.sentuh(ekor, { gelap: .55 })];
  const bahan = Object.values(M.bahan).filter(b => (!b.transparent || !hp) && !/^lampu/.test(b.name));

  // gelap di tapak tiap ban: 1 gambar untuk kedelapan tapaknya. Mutu ringan cukup dengan gelap di bawah badannya
  let tapak = null; const M4 = new T.Matrix4(); if (!hp) { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = Math.abs((i % n + .5) / n * 2 - 1), y = Math.abs(((i / n | 0) + .5) / n * 2 - 1), q = Math.hypot(Math.max(0, x - .2), Math.max(0, y - .5)) / .6; d[i * 4 + 3] = 225 * Math.max(0, 1 - q) ** 2; }
    const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; tapak = new T.InstancedMesh(new T.PlaneGeometry(1.25, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), 8); tapak.name = 'gelapsentuh'; tapak.renderOrder = 3; tapak.frustumCulled = false; akar.add(tapak); }
  // [bagian, roda, samping, lebar]: ban depan tunggal, yang lain ganda
  const TAPAK = [...M.rodaDepan.map(q => [kepala, q, q.position.z, .5]), ...M.rodaBelakang.map(q => [kepala, q, q.position.z, .86]), ...M.rodaEkor.flatMap(q => [[ekor, q, -.93, .86], [ekor, q, .93, .86]])];
  // gelap di bawah badan mengikuti tanah di kaki bannya, bukan badannya: waktu mengerem badan menunduk dan ujung lembarannya tenggelam di aspal
  function gelapkan(pinY) { const rata = Q => (Q[0].position.y + Q[1].position.y) / 2 - U.rodaR, a = rata(M.rodaBelakang), b = rata(M.rodaDepan), c = rata(M.rodaEkor), xe = (M.rodaEkor[0].position.x + M.rodaEkor[1].position.x) / 2;
    for (const [q, y0, y1, x1] of [[gelap[0], a, b, U.L], [gelap[1], pinY, c, xe]]) { const k = (y1 - y0) / x1; q.position.y = y0 + k * q.position.x + .022; q.rotation.z = Math.atan(k); }
    if (!tapak) return; kepala.updateMatrix(); ekor.updateMatrix(); TAPAK.forEach(([g, q, z, w], i) => tapak.setMatrixAt(i, M4.makeTranslation(q.position.x, q.position.y - U.rodaR + .016, z).premultiply(g.matrix).scale(skalaTapak.set(1, 1, w)))); tapak.instanceMatrix.needsUpdate = true; }
  const skalaTapak = new T.Vector3();

  // ---------- letak badan, roda, lampu
  // rebah: kepala bergeser ke samping karena berputar di titik beratnya, dan ekor tetap tersambung di piring roda kelima. Selama masih tegak tidak mengubah apa-apa
  const PASAK = new T.Vector3(), LENGAN = new T.Vector3(), PIN = 1.25;
  function rebahkan(a, e, t) { const w = b => { const q = jepit((Math.abs(b.miring) - .1) / .5, 0, 1); return q * q * (3 - 2 * q); }, wa = w(a), q = Math.max(wa, w(e)), tegak = q < .5; for (const g of gelap) g.visible = tegak; if (tapak) tapak.visible = tegak; if (!q) return;
    const g = a.h * Math.sin(a.miring) * wa; kepala.position.x -= Math.sin(t) * g; kepala.position.z -= Math.cos(t) * g; kepala.updateMatrix(); PASAK.set(U.pin, PIN, 0).applyMatrix4(kepala.matrix).sub(LENGAN.set(0, PIN, 0).applyEuler(ekor.rotation)); ekor.position.x += (PASAK.x - ekor.position.x) * q; ekor.position.z += (PASAK.z - ekor.position.z) * q; }
  const putar = [0, 0, 0, 0]; let pakai = false, tadi = null; const P = { x: 0, y: 0, t: 0, te: 0, z: 0, dx: 0, dy: 0 };
  const tenangkan = buatTenang(AYUN_TRUK); let badan = null;  // badan = letak kabin tanpa getaran jalan, dipakai waktu dilihat dari kursi sopir
  function gambarMobil(m, s, dt = 0) {
    if (m.kepala.z == null) m.pegas(0, K);
    const g = m.gambar(), a = g.kepala, e = g.ekor, te = s.te ?? s.t - m.bengkok, tegak = b => b.z - b.b * b.angguk + b.h * (1 - Math.cos(b.miring)), ya = tegak(a), ye = tegak(e);  // badan miring di titik beratnya (b.h di atas jalan), bukan di garis jalan. Tanpa ini truk yang rebah digambar 2 m di bawah aspal
    kepala.position.set(s.x, ya, -s.y); kepala.rotation.set(a.miring, s.t, a.angguk); M.tekuk(sudut(te - s.t)); ekor.position.y = ye; ekor.rotation.set(e.miring, te, e.angguk); rebahkan(a, e, s.t); badan = tenangkan(a, m, dt, mulai); badan.tegak = badan.z - a.b * badan.angguk + a.h * (1 - Math.cos(badan.miring));
    // tiap roda berputar menurut jarak yang ditempuhnya sendiri
    const c = Math.cos(s.t), n = Math.sin(s.t), ce = Math.cos(te), ne = Math.sin(te), px = s.x + U.pin * c, py = s.y + U.pin * n, w = U.jejakBelakang / 2, titik = [[s.x + U.L * c, s.y + U.L * n, s.t + m.delta], [s.x - w * n, s.y + w * c, s.t], [s.x + w * n, s.y - w * c, s.t], [px - m.L2 * ce, py - m.L2 * ne, te]];
    titik.forEach(([x, y, t], i) => { if (tadi) { const d = (x - tadi[i][0]) * Math.cos(t) + (y - tadi[i][1]) * Math.sin(t); if (Math.abs(d) < 2) putar[i] += d / U.rodaR; } }); tadi = titik;
    M.roda({ belok: m.sudutRoda(), depan: putar[0], belakang: [putar[1], putar[2]], ekor: putar[3], setirRad: m.s * 2 * Math.PI });
    const naik = (j, b, y0) => U.rodaR + jepit((m.ban[j] - y0 - m.roda[j].f * b.angguk - m.roda[j].w * Math.sin(b.miring)) / Math.max(.5, Math.cos(b.miring)), -.16, .22);  /* sejauh pegasnya: waktu badannya terangkat rodanya menggantung, tidak tertinggal di aspal */ M.rodaDepan.forEach((q, i) => { q.position.y = naik(i, a, ya); }); M.rodaBelakang.forEach((q, i) => { q.position.y = naik(2 + i, a, ya); }); M.rodaEkor.forEach((q, i) => { q.position.y = (naik(4 + 2 * i, e, ye) + naik(5 + 2 * i, e, ye)) / 2; });
    gelapkan((m.ban[2] + m.ban[3]) / 2 - ye); M.lampu({ rem: m.kaki > .05 || m.tekanan > .15 ? 2 : 0, mundur: m.gigi === 'R' ? 1 : 0 }); Object.assign(P, { x: s.x, y: s.y, t: s.t, te, z: ya, dx: m.x - s.x, dy: m.y - s.y });
  }

  // ---------- jalur ban: maju = ban kepala kalau setirnya ditahan. Mundur = ban ekor kalau tombolnya dilepas, dengan bantuan setir yang sama dengan di permainan
  const N = 36, bentuk = new T.BufferGeometry(); bentuk.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 4 * 3), 3)); { const I = []; for (const o of [0, N * 2]) for (let i = 0; i < N - 1; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } bentuk.setIndex(I); }
  const garis = new T.Mesh(bentuk, putih); garis.frustumCulled = false; garis.renderOrder = 5; garis.visible = false; lapis.add(garis); let bantu = true;
  function ramalan(m) { // titik tengah gandar sepanjang jalur: [x, y, arah]
    const mundur = m.gigi === 'R', ds = .1, bantuan = mundur && m.bantu !== false && !m.jari, tahan = g => setirTahan({ bengkok: g, L2: m.L2, tujuan: m.tujuan }), lebih = m.s - setirTahan(m), O = []; let { x, y, t, te } = P; const mulai = mundur ? m.E.belakang - m.L2 : U.L + U.depan, panjang = mundur ? 8 : 7;
    for (let d = 0; d <= mulai + panjang; d += ds) { if (d >= mulai) O.push(mundur ? [x + U.pin * Math.cos(t) - m.L2 * Math.cos(te), y + U.pin * Math.sin(t) - m.L2 * Math.sin(te), te] : [x, y, t]); const v = mundur ? -ds : ds, g = sudut(t - te), s = bantuan ? jepit(tahan(g) + lebih * Math.exp(-d / 2.5), -A0.putaran, A0.putaran) : m.s, w = v * Math.tan(A0.kunci) * s / A0.putaran / U.L; if (Math.abs(sudut(g)) > 1.4) break; x += v * Math.cos(t + w / 2); y += v * Math.sin(t + w / 2); te += (v * Math.sin(g) + w * U.pin * Math.cos(g)) / m.L2; t += w; }
    return O; }
  function gambarJalur(m) { const O = ramalan(m), p = bentuk.attributes.position, w = (m.gigi === 'R' ? m.E.jejak / 2 : U.jejakBelakang / 2) + .1; garis.visible = pakai && bantu && O.length > 1; if (!garis.visible) return; let n = 0;
    for (const s of [w, -w]) for (let i = 0; i < N; i++) { const f = i / (N - 1) * (O.length - 1), a = O[f | 0], b = O[Math.min(O.length - 1, (f | 0) + 1)], q = f % 1, x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, t = a[2] + (b[2] - a[2]) * q; for (const e of [.09, -.09]) { const X = x - Math.sin(t) * (s + e), Y = y + Math.cos(t) * (s + e); p.setXYZ(n++, X, K.tinggi(X, Y) + .035, -Y); } } p.needsUpdate = true; }
  // jalur hijau: letak tengah gandar ekor yang ideal, putus-putus supaya jalannya tetap kelihatan
  const pandu = titik => { const g = new T.Group(); for (let i = 0; i < titik.length - 1; i++) { const [a, b] = [titik[i], titik[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d * .14, ny = (b[0] - a[0]) / d * .14, q = .72, B = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [B[0] - nx, B[1] - ny], [B[0] + nx, B[1] + ny]].flatMap(([x, y]) => [x, K.tinggi(x, y) + .032, -y]), 3)); h.setIndex([0, 1, 2, 0, 2, 3]); const o = new T.Mesh(h, hijau); o.renderOrder = 4; g.add(o); } return g; };

  // ---------- kamera
  const tuju = new T.Vector3(), lihat = new T.Vector3(), pos = new T.Vector3(), arahPos = new T.Vector3(), Q = { arah: 0, tunduk: .3, jauh: 16, maju: 0, tinggi: 0, mundur: 0, tMundur: 0, fov: 50, samping: 0, vArah: 0, lirik: 0, vLirik: 0 }; let mulai = true, jenisTadi = '', kabin = false;
  const naikTruk = tinggiTruk(); function kamera(jenis, m, s, L, dt, belakang = false) {
    const { x, y, t, te, z } = P, c = Math.cos(t), n = Math.sin(t), ce = Math.cos(te), ne = Math.sin(te), laju = Math.abs(m.v), aspek = jepit(1.5 / kam.aspect, 1, 1.25), cepat = Math.min(1, laju / 9), px = x + U.pin * c, py = y + U.pin * n, tx = (x + (U.L + U.depan) * c + px - m.E.belakang * ce) / 2, ty = (y + (U.L + U.depan) * n + py - m.E.belakang * ne) / 2, bengkok = sudut(t - te);
    if (belakang && (jenis === 'samping' || jenis === 'atas')) jenis = 'belakang'; if (jenis !== jenisTadi) { mulai = true; jenisTadi = jenis; }
    geser.t += dt; if (!disentuh() && geser.t > 1.5 && laju > 1.2 && jenis !== 'samping' && jenis !== 'atas') { geser.a = halus(geser.a, 0, 2.2, dt); geser.b = halus(geser.b, 0, 2.2, dt); }
    if (mulai) Q.tMundur = Q.mundur = m.gigi === 'R' || L.mundur ? 1 : 0; Q.tMundur = m.v < -.12 ? Math.min(.6, Q.tMundur + dt) : m.v > .12 ? Math.max(0, Q.tMundur - dt * 2) : Q.tMundur; const pel = mulai ? 1e3 : 1, h = dt || .1; Q.mundur = halus(Q.mundur, Q.tMundur > .2 ? 1 : 0, 2.2 * pel, h); const k = Q.mundur * Q.mundur * (3 - 2 * Q.mundur);
    let fov = 50, tepat = true; kabin = jenis === 'depan';
    if (kabin) { // mata sopir di kursi kanan. C: menoleh ke jendela kanan
      if (Math.abs(badan.miring) < .1) { kepala.position.y = badan.tegak; kepala.rotation.set(badan.miring, t, badan.angguk); } M.mata.getWorldPosition(tuju); Q.samping = mulai ? +belakang : halus(Q.samping, +belakang, 9, h); const a = t + geser.a + .1 - Q.samping * 1.4; fov = 68; tuju.y += .02; lihat.set(tuju.x + Math.cos(a) * 10, tuju.y - 2.2 - Q.samping * .6 - geser.b * 6, tuju.z - Math.sin(a) * 10);
    } else if (jenis === 'belakang') {
      // seluruh rangkaian di layar. Mundur: lebih tinggi, supaya jalur ekor dan pinggirannya kelihatan
      if (mulai) { Q.arah = t - bengkok * (.5 + .3 * k); Q.vArah = Q.lirik = Q.vLirik = 0; } else { [Q.arah, Q.vArah] = pegasArah(Q.arah, Q.vArah, t - bengkok * (.5 + .3 * k), 4.4, h); [Q.lirik, Q.vLirik] = pegasKritis(Q.lirik, Q.vLirik, belakang ? 0 : jepit(m.w * .17, -.06, .06) * jepit((m.v - 1) / 3, 0, 1), 3.5, h); }  // pegas dan lirikan yang sama dengan kamera mobil
      Q.tunduk = halus(Q.tunduk, L.tunduk ?? .5 - .12 * cepat + .22 * k, 2.6 * pel, h); Q.jauh = halus(Q.jauh, L.jauh ?? 19 + 1.5 * cepat + .5 * k, 2.6 * pel, h); Q.maju = halus(Q.maju, 3.2 - 5.4 * k, 2.6 * pel, h); Q.tinggi = naikTruk(z, h, mulai);  // seperti kamera mobil: getaran badan tidak sampai ke kamera, tanjakan dan kanstin tetap diikuti
     
      const A = Q.arah + geser.a + (belakang ? Math.PI : 0), B = jepit((belakang ? .3 : Q.tunduk) + geser.b, .06, 1.5), D = Q.jauh * aspek * geser.z, X = tx + c * Q.maju * (Q.maju > 0) + ce * Math.min(0, Q.maju), Y = ty + n * Q.maju * (Q.maju > 0) + ne * Math.min(0, Q.maju), H = Q.tinggi + 2.2 - .9 * k;
      lihat.set(X, H, -Y); tuju.set(X - Math.cos(A) * Math.cos(B) * D, H + Math.sin(B) * D, -(Y - Math.sin(A) * Math.cos(B) * D)); tuju.y = Math.max(tuju.y, K.tinggi(tuju.x, -tuju.z) + .6); { const a = X - tuju.x, b = Y + tuju.z, lc = Math.cos(Q.lirik), ls = Math.sin(Q.lirik); lihat.x = tuju.x + a * lc - b * ls; lihat.z = tuju.z - (a * ls + b * lc); } fov = 50 + 6 * cepat * !tenang;
    } else { tepat = false; let d, tinggi, pusat, a;
      if (jenis === 'samping' && L.rangka) { const [bx, by] = L.rangka.ke(...(L.tatap || [0, 0])), f = L.sudutKamera; pusat = [(tx + bx) / 2, (ty + by) / 2]; a = L.rangka.t0 + f.a; d = f.d + jepit(Math.hypot(tx - bx, ty - by) * .5, 0, 11); tinggi = f.t; }
      else { pusat = [tx, ty]; a = L.rangka ? L.rangka.t0 + (L.sudutKamera?.a ?? 0) : t - bengkok / 2; d = 30; tinggi = 1.5; }
      Q.arah = mulai ? a : putarKe(Q.arah, a, 3.2, dt); const A = Q.arah + geser.a, B = jepit(tinggi + geser.b, .12, 1.54), D = d * aspek * geser.z, H = K.tinggi(...pusat) + 1; lihat.set(pusat[0], H, -pusat[1]); tuju.set(pusat[0] - Math.cos(A) * Math.cos(B) * D, H + Math.sin(B) * D, -(pusat[1] - Math.sin(A) * Math.cos(B) * D)); }
    const f = mulai || tepat ? 1 : 1 - Math.exp(-dt * 6); pos.lerp(tuju, f); arahPos.lerp(lihat, f); Q.fov = mulai || kabin ? fov : halus(Q.fov, fov, 2.5, dt); mulai = false; const dekat = kabin ? .06 : potongDepan(m);
    if (Math.abs(kam.fov - Q.fov) > .02 || kam.near !== dekat) { kam.fov = Q.fov; kam.near = dekat; kam.updateProjectionMatrix(); }
    kam.position.copy(pos); const g = guncangan(dt); if (g > .001) { kam.position.x += Math.sin(performance.now() * .061) * g; kam.position.y += Math.sin(performance.now() * .083) * g; } kam.up.set(0, 1, 0); kam.lookAt(arahPos); pasangSpion(kabin || jenis === 'belakang' && (m.gigi === 'R' || L.mundur && m.gigi === 'P'), m);
  }

  // Kamera luar sering berdiri di dalam pohon. Semua yang lebih dekat ke kamera daripada truknya dan daripada jalan di bawah layar tidak digambar
  const arahLihat = new T.Vector3(); function potongDepan(m) {
    arahLihat.subVectors(arahPos, pos).normalize(); let d = 1e9; for (const [x, y] of [...m.pojok(), ...m.pojokEkor()]) for (const z of [P.z, P.z + 4.1]) d = Math.min(d, (x - P.dx - pos.x) * arahLihat.x + (z - pos.y) * arahLihat.y + (-(y - P.dy) - pos.z) * arahLihat.z);
    const a = Math.asin(-arahLihat.y) + Q.fov * Math.PI / 360, H = pos.y - P.z - .5, jalan = a > .05 ? H * Math.cos(Q.fov * Math.PI / 360) / Math.sin(Math.min(a, Math.PI / 2)) : 1e9;
    return Math.round(jepit(Math.min(d - .8, jalan * .94), .1, 40) * 5) / 5 || .1; }

  // ---------- spion: tiap bingkai hanya satu sisi yang digambar ulang, lalu ditaruh di bingkai .spion di layar
  const kiri = document.getElementById('spionkiri'), kanan = document.getElementById('spionkanan'), sS = new T.Scene(), oS = new T.OrthographicCamera(0, 1, 1, 0, -1, 1); let nyala = false, giliran = 0, jeda = 0, ukuranTadi = '', baru = 0;
  const spion = [[kiri, 'kiri'], [kanan, 'kanan']].map(([el, sisi]) => { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: hp ? 0 : 4 }), q = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: rt.texture, depthTest: false, depthWrite: false })); q.frustumCulled = false; sS.add(q); return { el, sisi, rt, q, biasa: q.material, olah: null, kam: new T.PerspectiveCamera(30, 1.6, 1.2, 110) }; });
  function pasangSpion(v, m) { if (v !== nyala) { nyala = v; kiri.hidden = kanan.hidden = !v; ukuranTadi = ''; baru = 2; } if (!v) return;
    for (const s of spion) { const f = m.spion(s.sisi), [x, y] = m.titik(2.7, s.sisi === 'kiri' ? 1.55 : -1.55), h = 2.2; /* sejajar belakang kabin, supaya yang kelihatan ekornya dan bukan pintu sendiri */ s.kam.position.set(x - P.dx, P.z + h, -(y - P.dy)); const a = f.arah; s.kam.lookAt(x - P.dx + Math.cos(a) * 10, P.z + h - 1.75, -(y - P.dy + Math.sin(a) * 10)); } }
  function tata() { const kunci = innerWidth + 'x' + innerHeight + r.getPixelRatio(); if (kunci === ukuranTadi) return; const R = spion.map(s => s.el.getBoundingClientRect()); if (!R[0].width) return; ukuranTadi = kunci; oS.right = innerWidth; oS.top = innerHeight; oS.updateProjectionMatrix();
    spion.forEach((s, i) => { const b = R[i], w = b.width - 4, h = b.height - 4, x = b.left + 2, y = innerHeight - b.bottom + 2, u = 10, S = new T.Shape(); S.moveTo(x + u, y); S.lineTo(x + w - u, y); S.quadraticCurveTo(x + w, y, x + w, y + u); S.lineTo(x + w, y + h - u); S.quadraticCurveTo(x + w, y + h, x + w - u, y + h); S.lineTo(x + u, y + h); S.quadraticCurveTo(x, y + h, x, y + h - u); S.lineTo(x, y + u); S.quadraticCurveTo(x, y, x + u, y);
      const g = new T.ShapeGeometry(S, 6), p = g.attributes.position, v = g.attributes.uv; for (let j = 0; j < p.count; j++) v.setXY(j, 1 - (p.getX(j) - x) / w, (p.getY(j) - y) / h); s.q.geometry.dispose(); s.q.geometry = g; const q = Math.min(r.getPixelRatio(), hp ? 1 : 1.5); s.rt.setSize(Math.round(w * q), Math.round(h * q)); s.kam.aspect = w / h; s.kam.updateProjectionMatrix(); }); baru = 2; }
  // yang tidak kelihatan di cermin sekecil ini tidak digambar: serasah, semak, benda kecil, dan kabinnya sendiri
  const KECIL = /^(serasah|tikar|perdu|perdulingkar|kecildekat|keciljauh|gelang|menjari\d*|pohonjauh|bunga\w*)$/, lewati = () => { const O = [kepala]; if (map.cahaya.rumput) O.push(map.cahaya.rumput.mesh); map.akar.traverse(o => { if (o.isMesh && KECIL.test(o.name)) O.push(o); }); return O; };
  const warna = new T.Color(); let kecil = [], hitung = 0; function satu(s) { if (hitung++ % 120 === 0) kecil = lewati(); const l = r.getRenderTarget(), al = r.getClearAlpha(); r.getClearColor(warna); r.setClearColor(LANGIT, 1); s.kam.updateMatrixWorld(true); map.susun(s.kam, 2); const v = kecil.map(o => o.visible); for (const o of kecil) o.visible = false; r.setRenderTarget(s.rt); map.cahaya.senada(s.rt, () => r.render(scene, s.kam)); kecil.forEach((o, i) => { o.visible = v[i]; }); r.setRenderTarget(l); r.setClearColor(warna, al); }
  return { M, akar, bahan, gambarMobil, gambarJalur, pandu, kamera, bantu: v => { bantu = v; if (!v) garis.visible = false; }, get posisi() { return P; }, kotak: [-.7, 2, 5.7, 2.1, 1.5], segar() { mulai = true; tadi = null; },
    nyala(v) { pakai = v; akar.visible = v; map.bayangan.bergerak(akar, v); if (!v) { garis.visible = false; nyala = false; kiri.hidden = kanan.hidden = true; kam.near = .1; kam.updateProjectionMatrix(); } },
    sebelum(dt) { if (!nyala) return; tata(); if (!ukuranTadi) return; if (baru) { for (const s of spion) satu(s); baru = 0; return; } jeda += dt; if (jeda < (hp ? .06 : .012)) return; jeda = 0; satu(spion[giliran ^= 1]); },
    // cermin ditaruh di atas gambar yang sudah jadi, dengan nada warna yang sama dengan gambarnya
    sesudah() { if (!nyala || !ukuranTadi) return; const P = map.cahaya.pasca, a = r.autoClear; for (const s of spion) if (s.olah !== P) { s.olah = P; s.q.material = P ? P.bahanLayar(s.rt.texture) : s.biasa; } r.autoClear = false; r.setRenderTarget(null); r.render(sS, oS); r.autoClear = a; } };
}
