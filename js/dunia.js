// Pemandangan: map Tel-U, Ertiga, mobil dan kerucut latihan, garis bantu, dan kamera.
// Koordinat gerak (x, y) menjadi (x, 0, -y) di Three.js.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { muat } from '../maps/tult/index.js';
import { cars, PARKED } from '../maps/tult/cars.js';
import { mekarkan } from '../maps/tult/jaring.js';
import { UKURAN as U, BADAN } from './gerak.js';
import { muatTabrakan } from './tabrak.js';
import { pilihMutu, pasangMampat, buatGambar, buatPantulan } from './gambar.js';
import { buatErtiga } from './ertiga.js';
const NOL = [11.85, 4.6];  // titik nol map di koordinat denahnya
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const ambil = async (alamat) => new GLTFLoader().parseAsync((await mekarkan(await fetch(alamat))).buffer, '');

export async function buatDunia({ kanvas, hp, tahap }) {
  const pilihan = pilihMutu(hp), mutu = pilihan.mutu; pasangMampat();
  const r = new T.WebGLRenderer({ canvas: kanvas, antialias: pilihan.langsung, powerPreference: 'high-performance' }), scene = new T.Scene(), kam = new T.PerspectiveCamera(50, 1, .1, 3200);
  const map = await muat({ scene, renderer: r, hp, mutu, tahap });
  tahap('Menyiapkan mobil…');
  const [K, ertiga, lain] = await Promise.all([muatTabrakan('./maps/tult/jalur/'), buatErtiga({ renderer: r, scene, mutu }), ambil('./maps/tult/cars.bin')]);
  const parkir = PARKED.map(m => ({ x: m.x - NOL[0], y: NOL[1] - m.z, t: m.angle - Math.PI / 2, panjang: m.length, lebar: m.width, tipe: m.type }));
  const { mobil, bodi, roda, bahan } = ertiga; map.cahaya.bayangBenda(mobil); map.bayangan.bergerak(mobil);

  // ---------- pantulan di cat mobil (gambar.js), dibagi dengan mobil latihan
  let cermin = null, truk = null, pakaiTruk = false; const tersembunyi = []; const pantulan = () => { cermin ||= buatPantulan({ renderer: r, scene, map, mutu, sembunyi: tersembunyi, bahan: () => { map.benda.mobil.userData.pasangEnv?.(cermin.peta || scene.environment, 1.25); isiLatihan?.userData.pasangEnv?.(cermin.peta || scene.environment, 1.25); return bahan; } }); cermin.penuh(mobil.position); ertiga.panaskan(); };

  // ---------- garis di jalan
  const lapis = new T.Group(); scene.add(lapis); tersembunyi.push(mobil, lapis); let isiLatihan = null, kerucut = [], tetap = null, lepasBayang = null;
  const cat = (warna, al, urut = 4) => new T.MeshBasicMaterial({ color: warna, transparent: true, opacity: al, side: T.DoubleSide, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const KUNING = cat(0xf5c518, .95), HIJAU = cat(0x5e8c7c, .55), PUTIH = cat(0xfcfcfa, .9);
  const bidang = (titik, segi, bahan) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(titik.flatMap(([x, y]) => [x, K.tinggi(x, y) + .03, -y]), 3)); g.setIndex(segi); const m = new T.Mesh(g, bahan); m.renderOrder = 4; return m; };
  const pita = (a, b, l, bahan) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * l / 2, ny = (b[0] - a[0]) / d * l / 2; return bidang([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], [0, 1, 2, 0, 2, 3], bahan); };
  const panah = (x, y, t) => { const c = Math.cos(t), s = Math.sin(t), p = (f, w) => [x + f * c - w * s, y + f * s + w * c]; return bidang([p(.7, 0), p(0, .7), p(-.35, .7), p(.35, 0), p(-.35, -.7), p(0, -.7)], [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5], PUTIH); };
  // jalur ban belakang kalau setir ditahan di posisi sekarang
  const N = 25, jalur = new T.BufferGeometry(); jalur.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 4 * 3), 3)); { const I = []; for (const o of [0, N * 2]) for (let i = 0; i < N - 1; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } jalur.setIndex(I); }
  const garisJalur = new T.Mesh(jalur, PUTIH); garisJalur.frustumCulled = false; garisJalur.renderOrder = 5; lapis.add(garisJalur);
  function gambarJalur(m) { const p = jalur.attributes.position, arah = m.gigi === 'R' ? -1 : 1, k = Math.tan(m.delta) / U.L, dari = arah > 0 ? U.L + U.depan : 0; let n = 0;
    for (const w of [U.jejakBelakang / 2, -U.jejakBelakang / 2]) for (let i = 0; i < N; i++) { const d = dari + i / (N - 1) * 5.5, t = m.t + arah * d * k, s = Math.abs(k) < 1e-5 ? null : 1 / k, x = s ? m.x + (Math.sin(t) - Math.sin(m.t)) * s : m.x + arah * d * Math.cos(m.t), y = s ? m.y - (Math.cos(t) - Math.cos(m.t)) * s : m.y + arah * d * Math.sin(m.t); for (const e of [.07, -.07]) { const X = x - Math.sin(t) * (w + e), Y = y + Math.cos(t) * (w + e); p.setXYZ(n++, X, K.tinggi(X, Y) + .035, -Y); } } p.needsUpdate = true; }

  const bahanKerucut = [new T.MeshStandardMaterial({ color: 0xd9481c, roughness: .6 }), new T.MeshStandardMaterial({ color: 0xf2f2ee, roughness: .5 }), new T.MeshStandardMaterial({ color: 0x1d1d1b, roughness: .8 })];
  const buatKerucut = (x, y) => { const g = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(.03, .14, .66, 20), bahanKerucut[0]), b = new T.Mesh(new T.CylinderGeometry(.075, .1, .15, 20), bahanKerucut[1]), c = new T.Mesh(new T.BoxGeometry(.36, .035, .36), bahanKerucut[2]); a.position.y = .36; b.position.y = .4; c.position.y = .018; b.scale.setScalar(1.02); g.add(a, b, c); g.traverse(o => { o.castShadow = o.receiveShadow = true; }); g.position.set(x, K.tinggi(x, y), -y); return g; };

  function pasang(L) {
    K.mobil.forEach((k, i) => { if (k.digambar && i < PARKED.length) { const p = parkir[i]; Object.assign(k, { x: p.x, y: p.y, t: p.t, miring: 0, angguk: 0 }); pindahkan(k, i); } }); L1 = L;
    if (tetap) { lapis.remove(tetap); tetap.traverse(o => o.geometry?.dispose()); } lepasBayang?.(); if (isiLatihan) { map.akar.remove(isiLatihan); isiLatihan.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); if (o.name === 'mobil_bayangan') o.material.map.dispose(); }); isiLatihan = null; }
    tetap = new T.Group(); lapis.add(tetap); kerucut = [];
    if (L.petak) { const [a, b, c, d] = L.petak; for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) tetap.add(pita(p, q, .1, KUNING)); }
    if (L.zona) tetap.add(bidang(L.zona, [0, 1, 2, 0, 2, 3], HIJAU));
    for (const [a, b] of L.garis || []) tetap.add(pita(a, b, .3, KUNING));
    for (const p of L.panah || []) tetap.add(panah(...p));
    if (L.rute) for (let i = 3; i < L.rute.length - 1; i += 2) { const [a, b] = [L.rute[i], L.rute[i + 1]]; tetap.add(panah(...a, Math.atan2(b[1] - a[1], b[0] - a[0]))); }
    if (L.pandu && truk) tetap.add(truk.pandu(L.pandu));
    for (const [x, y] of L.kerucut || []) { const g = buatKerucut(x, y); tetap.add(g); kerucut.push(g); }
    if (L.mobil) { isiLatihan = cars(T, { gltf: lain, daftar: L.mobil.map(m => ({ type: m.tipe, warna: m.warna, x: m.x + NOL[0], z: NOL[1] - m.y, y: K.tinggi(m.x, m.y), angle: m.t + Math.PI / 2, length: m.panjang, width: m.lebar, debu: m.debu })) }); isiLatihan.name = 'mobillatihan'; isiLatihan.userData.pasangEnv?.(cermin?.peta || scene.environment, 1.25); map.akar.add(isiLatihan); }
    { const a = map.bayangan.tambah(tetap), b = isiLatihan && map.bayangan.tambah(isiLatihan); lepasBayang = () => { a(); b?.(); }; }
    K.pasang([...parkir, ...(L.mobil || [])], L.kerucut); r.shadowMap.needsUpdate = true;
  }
  // mobil parkir yang terdorong: gambarnya mengikuti hitungan benturan
  const O = new T.Object3D(), BENTUK = new T.Vector3(1, 1, 1); let bayang = 0;
  function pindahkan(k, i) {
    const map1 = i < PARKED.length, daftar = map1 ? PARKED : L1.mobil, d = daftar[map1 ? i : i - PARKED.length], jenis = map1 ? d.type : d.tipe, no = daftar.slice(0, map1 ? i : i - PARKED.length).filter(q => (q.type || q.tipe) === jenis).length, G = map1 ? map.benda.mobil : isiLatihan, dasar = map1 ? d.y || 0 : K.tinggi(k.x, k.y);
    const pasangkan = (m, n) => { if (!map.geser(m, n, O.matrix)) { m.setMatrixAt(n, O.matrix); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); } };
    for (const m of [...G.children]) {
      if (m.name === 'mobil_bayangan') { O.position.set(k.x + NOL[0], dasar + .012, NOL[1] - k.y); O.rotation.set(0, k.t + Math.PI / 2, 0); O.scale.set(k.l * 2 / 1.72, 1, k.p * 2 / 4.3); O.updateMatrix(); pasangkan(m, map1 ? i : i - PARKED.length); }
      else if ((m.name === 'mobil_' + jenis || m.name === 'mobil_' + jenis + '_kaca') && (!map1 || m.count !== undefined && asli.has(m))) { O.position.set(k.x + NOL[0], dasar, NOL[1] - k.y); O.rotation.set(-k.angguk, k.t + Math.PI / 2, -k.miring, 'YXZ'); O.scale.set(...(map1 && d.skala || BENTUK.toArray())); O.updateMatrix(); pasangkan(m, no); }
    }
    k.digambar = true;
  }
  let L1 = null, fokusNo = 0; const asli = new Set(); { const ada = new Set(); for (const m of map.benda.mobil.children) if (!ada.has(m.name)) { ada.add(m.name); asli.add(m); } }
  function gambarMobil(m, s, dt) { // s = keadaan yang sudah dihaluskan antar langkah
    if (m.z == null) m.pegas(0, K); const z = m.ban, dasar = (z[0] + z[1] + z[2] + z[3]) / 4; mobil.position.set(s.x, dasar, -s.y); mobil.rotation.set(0, s.t, 0);
    bodi.position.y = m.z - BADAN.b * m.angguk - dasar; bodi.rotation.set(m.miring, 0, m.angguk);
    const [kiri, kanan] = m.sudutRoda(); roda[0].p.rotation.y = kiri; roda[1].p.rotation.y = kanan; roda.forEach((w, i) => { w.p.position.y = U.rodaR + z[i] - dasar; }); ertiga.langkah(m); sekitar(dt); // putaran roda dihitung di ertiga.js
  }
  // mobil parkir yang terdorong dan kerucut yang jatuh, untuk semua kendaraan
  function sekitar(dt) {
    let gerak = false; K.mobil.forEach((k, i) => { if (k.bangun) { pindahkan(k, i); gerak = true; } }); if (gerak) bayang = .2; else if (bayang > 0 && (bayang -= dt) <= 0) r.shadowMap.needsUpdate = true; // bayangan pohon dan mobil dihitung ulang sesudah semuanya diam
    K.kerucut.forEach((k, i) => { const g = kerucut[i]; if (!g || !k.jatuh) return; const q = k.rebah * Math.PI / 2 * .93, tanda = k.x + k.y * 7 + q; if (tanda !== g.userData.tanda) { g.userData.tanda = tanda; map.bayangan.goyang(); } g.position.set(k.x, K.tinggi(k.x, k.y) + Math.sin(q) * .13, -k.y); g.quaternion.setFromAxisAngle(new T.Vector3(-k.ay, 0, -k.ax).normalize(), -q); });
  }

  // ---------- kamera. belakang = kamera kejar seperti GTA dan Need For Speed, depan = dari kap mesin, dalam = mata sopir, samping = tempat latihan tetap di layar, atas
  const tuju = new T.Vector3(), lihat = new T.Vector3(), geser = { a: 0, b: 0, z: 1, t: 0 }, halus = (v, t, r, dt) => v + (t - v) * (1 - Math.exp(-r * dt)), putarKe = (v, t, r, dt) => v + Math.atan2(Math.sin(t - v), Math.cos(t - v)) * (1 - Math.exp(-r * dt));
  const Q = { arah: 0, tunduk: .3, jauh: 7, maju: 0, tinggi: 0, mundur: 0, fov: 50, tMundur: 0 }; const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches; let mulai = true, guncang = 0, jenisTadi = '', sopir = false;
  function kamera(jenis, m, s, L, dt, belakang = false) {
    const c = Math.cos(s.t), n = Math.sin(s.t), laju = Math.abs(m.v), aspek = Math.min(1.25, Math.max(1, 1.5 / kam.aspect)), sudutLebar = Math.min(1, laju / 25);
    if (belakang && (jenis === 'samping' || jenis === 'atas')) jenis = 'belakang'; if (jenis !== jenisTadi) { mulai = true; jenisTadi = jenis; } if (mulai) { Q.tMundur = Q.mundur = m.v < -.12 ? 1 : 0; }
    // sesudah digeser, pandangan kembali sendiri begitu mobil jalan lagi
    geser.t += dt; if (!jari.size && geser.t > 1.5 && laju > 1.2 && jenis !== 'samping' && jenis !== 'atas') { geser.a = halus(geser.a, 0, 2.2, dt); geser.b = halus(geser.b, 0, 2.2, dt); }
    let fov = 50, tepat = false; sopir = jenis === 'dalam' && !belakang;
    if (sopir) { ertiga.mata(tuju, lihat, geser); fov = 60; tepat = true; }
    else if (jenis === 'depan' || jenis === 'dalam') {
      const [x, y, h] = belakang ? [-.95, 0, 1.35] : [2.4, 0, 1.42], X = s.x + x * c, Y = s.y + x * n, a = s.t + (belakang ? Math.PI : 0) + geser.a, z = mobil.position.y; fov = 58 + 10 * sudutLebar * !tenang; tepat = true;
      tuju.set(X, z + h, -Y); lihat.set(X + Math.cos(a) * 10, z + h - (belakang ? 2.4 : .9) - geser.b * 6 + (m.angguk || 0) * 5, -(Y + Math.sin(a) * 10));
    } else if (jenis === 'belakang') {
      // mundur: naik dan menjauh supaya tanah di belakang mobil kelihatan. Kiri tetap kiri, jadi setirnya tidak perlu dibalik di kepala
      Q.tMundur = m.v < -.12 ? Math.min(.6, Q.tMundur + dt) : m.v > .12 ? Math.max(0, Q.tMundur - dt * 2) : Q.tMundur; const r = Q.tMundur > .2 ? 1 : 0, cepat = Math.min(1, laju / 9), arahLaju = m.v > 3 ? Math.atan2(m.vl + m.w * 1.4, m.v) * .55 : 0;
      const pel = mulai ? 1e3 : 1; Q.mundur = halus(Q.mundur, r, 2.6 * pel, dt || .1); const k = Q.mundur * Q.mundur * (3 - 2 * Q.mundur);
      Q.arah = putarKe(Q.arah, s.t + arahLaju, (3.4 + 2.2 * cepat) * pel, dt || .1); Q.tunduk = halus(Q.tunduk, (L.petak ? .38 : .28) - .08 * cepat + .3 * k, 3 * pel, dt || .1);
      Q.jauh = halus(Q.jauh, 6.6 + .5 * cepat + 2 * k + jepit(m.a * .16, -.7, .8), 3 * pel, dt || .1); Q.maju = halus(Q.maju, 1.5 - 2.4 * k, 3 * pel, dt || .1); Q.tinggi = halus(Q.tinggi, mobil.position.y, 8 * pel, dt || .1);
      const lihatBelakang = belakang ? Math.PI : 0, A = Q.arah + lihatBelakang + geser.a, B = jepit((belakang ? .3 : Q.tunduk) + geser.b, .06, 1.5), D = Q.jauh * aspek * geser.z, X = s.x + c * Q.maju, Y = s.y + n * Q.maju, h = Q.tinggi + 1.05;
      lihat.set(X, h, -Y); tuju.set(X - Math.cos(A) * Math.cos(B) * D, h + Math.sin(B) * D, -(Y - Math.sin(A) * Math.cos(B) * D)); const lantai = K.tinggi(tuju.x, -tuju.z) + .5; if (tuju.y < lantai) tuju.y = lantai; fov = 50 + 12 * sudutLebar * !tenang; tepat = true;
    } else {
      const tx = s.x + c * 1.4, ty = s.y + n * 1.4; let d, tinggi, pusat, a;
      if (jenis === 'samping' && L.rangka) { const q = L.tatap || [0, 2.5], [bx, by] = L.rangka.ke(...q), f = L.sudutKamera; pusat = [(tx + bx) / 2, (ty + by) / 2]; a = L.rangka.t0 + f.a; d = f.d + Math.min(6, Math.hypot(tx - bx, ty - by) * .35); tinggi = f.t; }
      else { pusat = [tx, ty]; a = L.rangka ? L.rangka.t0 + (L.sudutKamera?.a ?? 0) : s.t; d = 21; tinggi = 1.5; }
      Q.arah = mulai ? a : putarKe(Q.arah, a, 3.2, dt); const A = Q.arah + geser.a, B = jepit(tinggi + geser.b, .12, 1.54), D = d * aspek * geser.z, h = K.tinggi(...pusat);
      lihat.set(pusat[0], h + .7, -pusat[1]); tuju.set(pusat[0] - Math.cos(A) * Math.cos(B) * D, h + .7 + Math.sin(B) * D, -(pusat[1] - Math.sin(A) * Math.cos(B) * D));
    }
    kamera.p ||= new T.Vector3(); kamera.l ||= new T.Vector3(); const k = mulai || tepat ? 1 : 1 - Math.exp(-dt * 6); kamera.p.lerp(tuju, k); kamera.l.lerp(lihat, k); Q.fov = mulai ? fov : halus(Q.fov, fov, 2.5, dt); mulai = false;
    if (Math.abs(kam.fov - Q.fov) > .02) { kam.fov = Q.fov; kam.updateProjectionMatrix(); }
    kam.position.copy(kamera.p); if (guncang > .001) { const g = guncang; guncang *= Math.exp(-dt * 7); kam.position.x += Math.sin(performance.now() * .061) * g; kam.position.y += Math.sin(performance.now() * .083) * g; } kam.up.set(0, 1, 0); kam.lookAt(kamera.l);
  }
  // ---------- truk: dimuat waktu pertama kali dipilih. Kalau truk yang dipakai, gambar, garis, dan kameranya dari truk-dunia.js
  async function kendaraan(jenis) {
    if (jenis === 'truk' && !truk) { tahap('Menyiapkan truk…'); const { buatTruk } = await import('./truk-dunia.js'); truk = await buatTruk({ renderer: r, scene, map, K, kam, hp, ambil, lapis, putih: PUTIH, hijau: HIJAU, geser, tenang, disentuh: () => jari.size > 0, guncangan: dt => { const g = guncang; guncang *= Math.exp(-dt * 7); return g; } }); tersembunyi.push(truk.akar); for (const b of truk.bahan) { bahan.add(b); if (cermin?.peta) { b.envMap = cermin.peta; b.needsUpdate = true; } } }
    pakaiTruk = jenis === 'truk'; mobil.visible = !pakaiTruk; map.bayangan.bergerak(mobil, !pakaiTruk); truk?.nyala(pakaiTruk); if (pakaiTruk) garisJalur.visible = false;
  }
  let jari = new Map(), jepitan = 0;
  kanvas.addEventListener('pointerdown', e => { kanvas.setPointerCapture(e.pointerId); jari.set(e.pointerId, [e.clientX, e.clientY]); jepitan = 0; });
  kanvas.addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j) return; geser.t = 0; if (jari.size === 1) { geser.a -= (e.clientX - j[0]) * .006; geser.b += (e.clientY - j[1]) * .005; geser.b = Math.max(-1.2, Math.min(1.2, geser.b)); } j[0] = e.clientX; j[1] = e.clientY; if (jari.size === 2) { const [p, q] = [...jari.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (jepitan) geser.z = Math.max(.6, Math.min(1.8, geser.z * jepitan / d)); jepitan = d; } });
  for (const t of ['pointerup', 'pointercancel']) kanvas.addEventListener(t, e => { jari.delete(e.pointerId); jepitan = 0; });
  kanvas.addEventListener('wheel', e => { e.preventDefault(); geser.z = Math.max(.6, Math.min(1.8, geser.z * Math.exp(e.deltaY * .001))); }, { passive: false });

  const G = buatGambar({ renderer: r, scene, kam, hp, pilihan, mobil, surya: map.cahaya.matahari });
  return { K, map, renderer: r, scene, kam, mobil, pasang, pantulan, get truk() { return truk; },
    async kendaraan(jenis) { await kendaraan(jenis); G.kotakMobil(...(pakaiTruk ? truk.kotak : [1.35, .9, 2.4, .92, 1.05])); },
    gambarMobil(m, s, dt) { if (!pakaiTruk) return gambarMobil(m, s, dt); truk.gambarMobil(m, s); const p = truk.posisi; mobil.position.set(p.x, p.z, -p.y); mobil.rotation.set(0, s.t, 0); sekitar(dt); },
    gambarJalur: m => (pakaiTruk ? truk.gambarJalur : gambarJalur)(m), kamera: (...a) => (pakaiTruk ? truk.kamera : kamera)(...a), bantu: v => { garisJalur.visible = v && !pakaiTruk; truk?.bantu(v); },
    guncangkan(v) { if (!tenang) guncang = Math.max(guncang, Math.min(.16, v)); },
    segar() { geser.a = geser.b = 0; geser.z = 1; mulai = true; truk?.segar(); },
    // penjaga kelancaran dan tahap gambar akhir ada di gambar.js
    hemat: G.hemat, setMutu: G.setMutu, gambarAkhir: G,
    gambar(dt) { cermin?.langkah(mobil.position); if (pakaiTruk) truk.sebelum(dt); else ertiga.spion(sopir, map); map.ikut(kam, dt, 1, mobil.position); G.gambar(dt); if (pakaiTruk) truk.sesudah(); },
    // latar kabur lembut untuk layar hasil: fokus(1) sesudah permainan berhenti, fokus(0) waktu mulai lagi
    fokus(v) { if (!G.fokus(v)) return; const no = fokusNo = (fokusNo || 0) + 1; if (!v) return; let t0 = performance.now(), n = 0; const satu = t => { if (no !== fokusNo || n++ > 70) return; const dt = Math.min(.05, Math.max(.001, (t - t0) / 1000)); t0 = t; this.gambar(dt); requestAnimationFrame(satu); }; requestAnimationFrame(satu); },
    get mutu() { return G.mutu; }, biaya: () => ({ ...map.bayangan.biaya(), ...G.biaya() }),
    get rasio() { return G.skala; } };
}
