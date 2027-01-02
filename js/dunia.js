// Pemandangan: map Tel-U, mobil pemain (Ertiga atau Avanza), mobil dan kerucut latihan, garis bantu, dan kamera.
// Koordinat gerak (x, y) menjadi (x, 0, -y) di Three.js.
import { sandarTanah, tinggiTanah } from './landai.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { muat } from '../maps/telyu/index.js';
import { cars, PARKED } from '../maps/telyu/benda/mobil.js';
import { KOTAK } from '../maps/telyu/tempat/basemen/denah.js'; import { mekarkan } from '../maps/telyu/perkakas/jaring.js';
import { muatTabrakan } from './tabrak.js';
import { muatLuas } from './peta-luas.js'; import { gambarBenda } from './benda-gambar.js';
import { buatPembatas } from './pembatas.js';
import { pilihMutu, buatGambar, buatPantulan } from './gambar.js';
import { buatMobilPemain } from './ertiga.js'; import { buatMotorPemain } from './motor.js'; import { spekMobil } from './kendaraan.js';
import { buatAsap } from './asap.js'; import { bidangBasah } from './basah.js';
import { buatPembuka, SAMPAI } from './pembuka.js'; import { buatPanduan } from './panduan.js';
import { buatKejar } from './kejar.js'; import { buatTenang, ayunMobil, tinggiKap, anggukKap } from './tenang.js';
const NOL = [11.85, 4.6];  // titik nol map di koordinat denahnya
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
const ambil = async (alamat) => new GLTFLoader().parseAsync((await mekarkan(await fetch(alamat))).buffer, '');

// bentuk gedung selalu lengkap di laptop, supaya peta tabrakannya cukup satu (alat/petak.mjs memakai pilihan yang sama). Hemat data: tanpa yang berat, dan cahayanya memakai yang sederhana sejak awal
const rincian = () => ({ gedung: 'selalu', ...(navigator.connection?.saveData && { tanah: false, ruang: false, pohon: false }) });
// jenis = yang dipakai dulu ('ertiga', 'avanza', atau 'truk'; 'film' = tanpa mobil pemain, dipakai studio film). Yang lain baru dimuat waktu dipilih
// sore = cahaya sore dari studio film (js/film/cahaya.js): petanya sama, cahayanya diwarnai ulang di shader dan arah mataharinya tetap. Harus dipilih sebelum dunia dibuat
export async function buatDunia({ kanvas, hp, tahap, jenis = 'ertiga', sore = false }) {
  const suasana = sore ? await import('./film/cahaya.js' + new URL(import.meta.url).search) : null; suasana?.titipkan(); // sebelum shader pertama disusun
  const pilihan = pilihMutu(hp), mutu = pilihan.mutu; // tepi halus diurus pengolahan akhir map kalau ada, jadi kanvasnya tidak perlu antialias lagi
  const r = new T.WebGLRenderer({ canvas: kanvas, antialias: !pilihan.Q.pasca && !pilihan.Q.enteng, powerPreference: 'high-performance' }), scene = new T.Scene(), kam = new T.PerspectiveCamera(50, 1, .15, 3200);
  r.debug.checkShaderErrors = new URLSearchParams(location.search).has('uji'); // memeriksa kesalahan shader memaksa halaman menunggu kartu grafis
  // urutan bawaan Three.js, ditambah satu hal: di bahan yang sama, benda berulang dan benda tunggal tidak berselang-seling. Tiap selingan memaksa Three.js mencari ulang program bahannya
  const ulang = o => o.isInstancedMesh ? o.instanceColor ? 2 : 1 : 0; r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || ulang(a.object) - ulang(b.object) || a.z - b.z || a.id - b.id);
  const map = await muat({ scene, renderer: r, hp, mutu, bergerak: true, tahap, permainan: true, kendaraan: true, rincian: rincian() });
  tahap('Menyiapkan mobil…');
  const muatMobil = jenis => (jenis === 'motor' ? buatMotorPemain : buatMobilPemain)({ jenis, renderer: r, scene, map, mutu }).catch(e => { e.mobil = true; throw e; }); // mobil = yang gagal cuma berkas mobilnya, lihat gagalMobil di utama.js
  // langsung pakai truk: mobilnya belum diunduh, tempatnya diisi benda kosong sampai pemain memilih mobil
  const kosong = () => ({ jenis: 'ertiga', mobil: new T.Group(), bodi: null, roda: [], spion() {}, panaskan() {}, bingkai() {} }), [K, awal, lain] = await Promise.all([muatTabrakan('./maps/telyu/data/jalur/', hp), jenis === 'truk' || jenis === 'film' ? null : muatMobil(jenis), map.bentukMobil()]);
  const luas = await muatLuas(K, './maps/telyu/data/jalur/', hp); await luas.siap(0, 0);
  let cahaya = null; try { cahaya = suasana?.buatCahaya({ scene, map, K, mutu: pilihan.Q }) || null; cahaya?.pilih('sore'); } catch (e) { console.warn('cahaya sore tidak bisa dipasang, tetap pagi:', e); cahaya = null; } const bersuasana = f => (cahaya ? cahaya.dengan(f) : f());
  const parkir = PARKED.map(m => ({ x: m.x - NOL[0], y: NOL[1] - m.z, t: m.angle - Math.PI / 2, panjang: m.length, lebar: m.width, tipe: m.type }));
  // aktif = mobil yang sedang dipakai pemain (hasil buatMobilPemain), punya = semua yang sudah dimuat. Yang tidak dipakai disembunyikan: tidak digambar dan tidak berbayang
  const bahan = new Set(), punya = {}, tersembunyi = []; let aktif = null, mobil = null, bodi = null, roda = null, U = null, BADAN = null; const kenaBasemen = a => a.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) map.kenaBasemen(m, { dalam: /^(kabin|panel)$/.test(m.name) }); });
  function terima(M) { punya[M.jenis] = M; for (const b of M.bahan) { bahan.add(b); if (cermin?.peta) { b.envMap = cermin.peta; b.needsUpdate = true; } } const c = M.cat = [...M.bahan].find(b => b.name === 'paint'); M.asli = { warna: c.color.clone(), metalness: c.metalness, roughness: c.roughness }; M.tenang = buatTenang(ayunMobil(M.jenis)); M.gelap = map.bayangan.sentuh(M.mobil, M.sentuh); M.gelap.userData.y = M.gelap.position.y; map.cahaya.air?.kendaraan.add(M.mobil); kenaBasemen(M.mobil); tersembunyi.push(M.mobil); M.mobil.visible = false; }
  const tampilkan = ya => { aktif.mobil.visible = ya; aktif.spion(false); map.bayangan.bergerak(aktif.mobil, ya); };
  function pakai(M, ya = true) { if (aktif === M) return tampilkan(ya); if (aktif) { tampilkan(false); M.mobil.position.copy(aktif.mobil.position); M.mobil.rotation.copy(aktif.mobil.rotation); } aktif = M; ({ mobil, bodi, roda } = M); ({ UKURAN: U, BADAN } = spekMobil(M.jenis)); tampilkan(ya); }

  // ---------- pantulan di cat mobil (gambar.js), dibagi dengan mobil latihan
  let cermin = null, truk = null, lawan = null, pakaiTruk = false; const pantulan = () => { cermin ||= buatPantulan({ renderer: r, scene, map, mutu, sembunyi: tersembunyi, bahan: () => { isiLatihan?.userData.pasangEnv?.(cermin.peta || scene.environment, 1); return bahan; } }); cermin.penuh(mobil.position); aktif.panaskan(); }; if (awal) terima(awal); pakai(awal || kosong(), !!awal);

  // ---------- garis di jalan
  const lapis = new T.Group(); scene.add(lapis); tersembunyi.push(lapis); let isiLatihan = null, kerucut = [], tetap = null, panduan = null, lepasBayang = null;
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
  const batas = buatPembatas({ K, akar: scene, bayangan: map.bayangan, kerucut: bahanKerucut, enteng: !!pilihan.Q.enteng });
  const buatKerucut = (x, y) => { const g = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(.03, .14, .66, 20), bahanKerucut[0]), b = new T.Mesh(new T.CylinderGeometry(.075, .1, .15, 20), bahanKerucut[1]), c = new T.Mesh(new T.BoxGeometry(.36, .035, .36), bahanKerucut[2]); a.position.y = .36; b.position.y = .4; c.position.y = .018; b.scale.setScalar(1.02); g.add(a, b, c); g.traverse(o => { o.castShadow = o.receiveShadow = true; }); g.position.set(x, K.tinggi(x, y), -y); return g; };

  // balapan tidak memakai mobil dan motor parkir, supaya jalannya lega dan gambarnya ringan
  let banyakParkir = 0; const ringan = gambarBenda(T, { K, map });
  function pasang(L) {
    K.mobil.forEach((k, i) => { if (k.digambar && i < banyakParkir) { const p = parkir[i]; Object.assign(k, { x: p.x, y: p.y, t: p.t, miring: 0, angguk: 0 }); pindahkan(k, i); } }); L1 = L; K.benda.ulang(); banyakParkir = L.balap ? 0 : parkir.length; map.sederhana(!!L.balap); K.tanpaParkir(!!L.balap);
    if (panduan) { lapis.remove(panduan); panduan.children.forEach(o => o.isMesh && o.geometry.dispose()); } if (tetap) { lapis.remove(tetap); tetap.traverse(o => { o.geometry?.dispose(); o.userData.lepas?.(); }); } lepasBayang?.(); if (isiLatihan) { map.akar.remove(isiLatihan); isiLatihan.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); if (o.name === 'mobil_bayangan') o.material.map.dispose(); }); isiLatihan = null; }
    tetap = new T.Group(); lapis.add(tetap); kerucut = []; panduan = L.tapak ? buatPanduan(L.tapak, K) : null; if (panduan) lapis.add(panduan);
    if (L.petak) { const [a, b, c, d] = L.petak; for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) tetap.add(pita(p, q, .1, KUNING)); }
    if (L.basah) tetap.add(bidangBasah(L.basah, K));
    if (L.zona) tetap.add(bidang(L.zona, [0, 1, 2, 0, 2, 3], HIJAU));
    for (const [a, b] of L.garis || []) tetap.add(pita(a, b, .3, KUNING));
    for (const p of L.panah || []) tetap.add(panah(...p));
    if (L.rute) for (let i = 3; i < L.rute.length - 1; i += 2) { const [a, b] = [L.rute[i], L.rute[i + 1]]; tetap.add(panah(...a, Math.atan2(b[1] - a[1], b[0] - a[0]))); }
    if (L.pandu && truk) tetap.add(truk.pandu(L.pandu));
    for (const [x, y] of L.kerucut || []) { const g = buatKerucut(x, y); tetap.add(g); kerucut.push(g); }
    if (L.mobil) { isiLatihan = cars(T, { gltf: lain, daftar: L.mobil.map(m => ({ type: m.tipe, warna: m.warna, x: m.x + NOL[0], z: NOL[1] - m.y, y: K.tinggi(m.x, m.y), angle: m.t + Math.PI / 2, length: m.panjang, width: m.lebar, debu: m.debu })) }); isiLatihan.name = 'mobillatihan'; isiLatihan.userData.pasangEnv?.(cermin?.peta || scene.environment, 1); map.akar.add(isiLatihan); }
    { const a = map.bayangan.tambah(tetap), b = isiLatihan && map.bayangan.tambah(isiLatihan); lepasBayang = () => { a(); b?.(); }; }
    K.pasang([...parkir.slice(0, banyakParkir), ...(L.mobil || []), ...(L.pembatas || [])], L.kerucut); K.basah = L.basah || null; if (L.lawan) K.mobil.push(...L.lawan.map(q => q.k)); lawan?.pasang(L.lawan ? L : null); batas.pasang();
  }
  // mobil parkir yang terdorong: gambarnya mengikuti hitungan benturan
  const O = new T.Object3D(), BENTUK = new T.Vector3(1, 1, 1); let bayang = 0;
  function pindahkan(k, i) {
    { const n = i - banyakParkir - (L1.mobil?.length || 0); if (n >= 0) return lawan?.geser(k, n); } // pembatas balapan
    const map1 = i < banyakParkir, daftar = map1 ? PARKED : L1.mobil, d = daftar[map1 ? i : i - banyakParkir], jenis = map1 ? d.type : d.tipe, no = daftar.slice(0, map1 ? i : i - banyakParkir).filter(q => (q.type || q.tipe) === jenis).length, G = map1 ? map.benda.mobil : isiLatihan, dasar = map1 ? (d.y || 0) + tinggiTanah(k.x, k.y) : K.tinggi(k.x, k.y), [naik, samping] = sandarTanah(k.x, k.y, k.t);
    const pasangkan = (m, n) => { if (!map.geser(m, n, O.matrix)) { m.setMatrixAt(n, O.matrix); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); } };
    for (const m of [...G.children]) {
      if (m.name === 'mobil_bayangan') {
        O.position.set(k.x + NOL[0], dasar + .012, NOL[1] - k.y); O.rotation.set(-naik, k.t + Math.PI / 2, -samping, 'YXZ'); O.scale.set(k.l * 2 / 1.72, 1, k.p * 2 / 4.3); O.updateMatrix(); pasangkan(m, map1 ? i : i - banyakParkir); }
      else if ((m.name === 'mobil_' + jenis || m.name === 'mobil_' + jenis + '_kaca') && (!map1 || m.count !== undefined && asli.has(m))) { O.position.set(k.x + NOL[0], dasar, NOL[1] - k.y); O.rotation.set(-k.angguk - naik, k.t + Math.PI / 2, -k.miring - samping, 'YXZ'); O.scale.set(...(map1 && d.skala || BENTUK.toArray())); O.updateMatrix(); pasangkan(m, no); }
    }
    k.digambar = true;
  }
  // balapan: rutenya sudah diketahui, jadi bagian kampus yang didatangi 4,5 dan 9 detik lagi dimuat dari sekarang
  const rute = () => { if (!L1?.balap) return null; const J = L1.lintasan, v = Math.max(8, L1.aku.v), n = Math.ceil(map.depan / 4.5); return Array.from({ length: n }, (_, i) => { const d = map.depan * (i + 1) / n; const [x, y] = J.titik(L1.aku.f + v * d / J.d, 0); return [x, -y]; }); };
  let L1 = null, fokusNo = 0; const asli = new Set(); { const ada = new Set(); for (const m of map.benda.mobil.children) if (!ada.has(m.name)) { ada.add(m.name); asli.add(m); } }
  let badan = null;  // badan = letak badan tanpa getaran jalan, dipakai waktu dilihat dari kursi sopir
  const asap = buatAsap(scene, r, hp || !map.cahaya.pasca);
  const rata4 = a => (a[0] + a[1] + a[2] + a[3]) / 4;  // setinggi apa mobilnya terangkat: bayangannya tetap di tanah
  function gambarMobil(m, s, dt) { // s = keadaan yang sudah dihaluskan antar langkah
    if (m.z == null) m.pegas(0, K); const z = m.ban, dasar = (z[0] + z[1] + z[2] + z[3]) / 4; mobil.position.set(s.x, dasar, -s.y); mobil.rotation.set(0, s.t, 0);
    { const g = aktif.gelap, [naik, samping] = sandarTanah(s.x, s.y, s.t); g.rotation.set(samping, 0, naik); g.position.y = g.userData.y + (g.position.x - U.L / 2) * naik - rata4(m.angkat); } /* gelap di bawah mobil sejajar tanahnya */ bodi.position.y = m.z - BADAN.b * m.angguk - dasar; bodi.rotation.set(m.miring, 0, m.angguk); badan = aktif.tenang(m, m, dt, mulai);
    const [kiri, kanan] = m.sudutRoda(); roda[0].p.rotation.y = kiri; roda[1].p.rotation.y = kanan; roda.forEach((w, i) => { w.p.position.y = U.rodaR + z[i] - dasar; }); aktif.langkah(m); asap.langkah(m, dt); sekitar(dt); // putaran roda dihitung di ertiga.js
  }
  // mobil parkir yang terdorong dan kerucut yang jatuh, untuk semua kendaraan
  function sekitar(dt) {
    let gerak = ringan.langkah(kam.position.x, -kam.position.z); K.mobil.forEach((k, i) => { if (k.bangun) { pindahkan(k, i); gerak = true; } }); if (gerak) bayang = .2; else if (bayang > 0 && (bayang -= dt) <= 0) map.bayangan.goyang(); // bayangan pohon dan mobil dihitung ulang sesudah semuanya diam
    K.kerucut.forEach((k, i) => { const g = kerucut[i]; if (!g || !k.jatuh) return; const q = k.rebah * Math.PI / 2 * .93, tanda = k.x + k.y * 7 + q; if (tanda !== g.userData.tanda) { g.userData.tanda = tanda; map.bayangan.goyang(); } g.position.set(k.x, K.tinggi(k.x, k.y) + Math.sin(q) * .13, -k.y); g.quaternion.setFromAxisAngle(new T.Vector3(-k.ay, 0, -k.ax).normalize(), -q); });
  }

  // ---------- kamera. belakang = kamera kejar seperti GTA dan Need For Speed, depan = dari kap mesin, dalam = mata sopir, samping = tempat latihan tetap di layar, atas
  const tuju = new T.Vector3(), lihat = new T.Vector3(), geser = { a: 0, b: 0, z: 1, t: 0, k: 0 }, halus = (v, t, r, dt) => v + (t - v) * (1 - Math.exp(-r * dt)), putarKe = (v, t, r, dt) => v + Math.atan2(Math.sin(t - v), Math.cos(t - v)) * (1 - Math.exp(-r * dt));
  const Q = { arah: 0, fov: 50 }, kapTinggi = tinggiKap(), kapAngguk = anggukKap(), tenang = matchMedia('(prefers-reduced-motion: reduce)').matches, kejar = buatKejar(K, tenang); K.tenang = tenang; let mulai = true, guncang = 0, jenisTadi = '', sopir = false;
  function kamera(jenis, m, s, L, dt, belakang = false, tengok = 0) {  // tengok = roda remote DJI, -1 sampai 1: kanan positif, mentok = ke belakang
    { const k = mulai ? 0 : halus(geser.k, -tengok * Math.PI, 9, dt); geser.a += k - geser.k; geser.k = k; }
    const c = Math.cos(s.t), n = Math.sin(s.t), laju = Math.abs(m.v), aspek = Math.min(1.25, Math.max(1, 1.5 / kam.aspect)), sudutLebar = Math.min(1, laju / 25);
    if ((belakang || K.gelap(s.x, s.y) > 0) && (jenis === 'samping' || jenis === 'atas')) jenis = 'belakang'; /* di basemen tidak ada tempat untuk kamera tinggi */ if (jenis !== jenisTadi) { mulai = true; jenisTadi = jenis; }
    // sesudah digeser, pandangan kembali sendiri begitu mobil jalan lagi
    geser.t += dt; if (!jari.size && geser.t > 1.5 && laju > 1.2 && jenis !== 'samping' && jenis !== 'atas') { geser.a = halus(geser.a, geser.k, 2.2, dt); geser.b = halus(geser.b, 0, 2.2, dt); }
    let fov = 50, tepat = false; sopir = jenis === 'dalam' && !belakang;
    if (sopir) { bodi.position.y = badan.z - BADAN.b * badan.angguk - mobil.position.y; bodi.rotation.set(badan.miring, 0, badan.angguk); aktif.mata(tuju, lihat, geser); fov = 69; tepat = true; }
    else if (jenis === 'depan' || jenis === 'dalam') {
      const [x, y, h] = belakang ? [-.95, 0, 1.35] : aktif.R.kap || [2.4, 0, 1.42], X = s.x + x * c, Y = s.y + x * n, a = s.t + (belakang ? Math.PI : 0) + geser.a, z = kapTinggi(mobil.position.y, dt, mulai), angguk = kapAngguk(m.angguk || 0, dt, mulai); fov = 58 + 10 * sudutLebar * !tenang; tepat = true;
      tuju.set(X, z + h, -Y); lihat.set(X + Math.cos(a) * 10, z + h - (belakang ? 2.4 : .9) - geser.b * 6 + angguk * 5, -(Y + Math.sin(a) * 10));
    } else if (jenis === 'belakang') {
      const p = kejar.langkah(m, s, dt, { mulai, parkir: !!L.petak, z: mobil.position.y, belakang, geser, aspek }); tuju.set(p.mata[0], p.mata[2], -p.mata[1]); lihat.set(p.lihat[0], p.lihat[2], -p.lihat[1]); fov = p.fov; tepat = true;
    } else {
      const tx = s.x + c * 1.4, ty = s.y + n * 1.4; let d, tinggi, pusat, a;
      if (jenis === 'samping' && L.rangka && L.sudutKamera) { const q = L.tatap || [0, 2.5], [bx, by] = L.rangka.ke(...q), f = L.sudutKamera; pusat = [(tx + bx) / 2, (ty + by) / 2]; a = L.rangka.t0 + f.a; d = f.d + Math.min(6, Math.hypot(tx - bx, ty - by) * .35); tinggi = f.t; }
      else { pusat = [tx, ty]; a = L.rangka ? L.rangka.t0 + (L.sudutKamera?.a ?? 0) : s.t; d = 21; tinggi = 1.5; }
      Q.arah = mulai ? a : putarKe(Q.arah, a, 3.2, dt); const A = Q.arah + geser.a, B = jepit(tinggi + geser.b, .12, 1.54), D = d * aspek * geser.z, h = K.tinggi(...pusat);
      lihat.set(pusat[0], h + .7, -pusat[1]); tuju.set(pusat[0] - Math.cos(A) * Math.cos(B) * D, h + .7 + Math.sin(B) * D, -(pusat[1] - Math.sin(A) * Math.cos(B) * D));
    }
    kamera.p ||= new T.Vector3(); kamera.l ||= new T.Vector3(); const k = mulai || tepat ? 1 : 1 - Math.exp(-dt * 6); kamera.p.lerp(tuju, k); kamera.l.lerp(lihat, k); Q.fov = mulai ? fov : halus(Q.fov, fov, 2.5, dt); mulai = false;
    const dekat = sopir ? .08 : .15; if (Math.abs(kam.fov - Q.fov) > .02 || kam.near !== dekat) { kam.near = dekat; kam.fov = Q.fov; kam.updateProjectionMatrix(); }
    kam.position.copy(kamera.p); if (guncang > .001) { const g = guncang; guncang *= Math.exp(-dt * 7); kam.position.x += Math.sin(performance.now() * .061) * g; kam.position.y += Math.sin(performance.now() * .083) * g; } kam.up.set(0, 1, 0); kam.lookAt(kamera.l);
    if (m.rebah && !tenang && !belakang) kam.rotateZ(jepit(m.rebah, -1, 1) * (tepat && jenis !== 'belakang' ? .45 : jenis === 'belakang' ? .06 : 0));  // motor rebah: kaki langit ikut miring sebagian, seperti kepala pengendara yang tetap berusaha tegak
  }
  // kamera yang sudah dihitung di luar (contoh sebelum latihan, js/demo.js): dipasang apa adanya, tanpa guncangan. Kamera biasa mulai dari awal lagi sesudahnya
  // bebas = giliran pemain: pandangannya boleh digeser jari atau roda remote mengelilingi yang sedang dilihat, seperti kamera samping di latihan lain
  function pandang(p, bebas = false, dt = 0, tengok = 0) {
    sopir = false; jenisTadi = ''; mulai = true; guncang = 0; if (Math.abs(kam.fov - p.fov) > .02 || kam.near !== .15) { kam.fov = p.fov; kam.near = .15; kam.updateProjectionMatrix(); } let u = p.mata.map((v, i) => v - p.lihat[i]);
    if (bebas) { const k = halus(geser.k, -tengok * Math.PI, 9, dt); geser.a += k - geser.k; geser.k = k; if (geser.a || geser.b || geser.z !== 1) { const D = Math.hypot(...u), a = Math.atan2(u[1], u[0]) + geser.a, b = jepit(Math.asin(u[2] / D) + geser.b, .12, 1.54); u = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)].map(v => v * D * geser.z); } }
    kam.position.set(p.lihat[0] + u[0], p.lihat[2] + u[2], -(p.lihat[1] + u[1])); kam.up.set(0, 1, 0); kam.lookAt(lihat.set(p.lihat[0], p.lihat[2], -p.lihat[1]));
  }
  // ---------- mobil pemain yang lain dan truk: dimuat waktu pertama kali dipilih. Kalau truk yang dipakai, gambar, garis, dan kameranya dari truk-dunia.js
  async function kendaraan(jenis) {
    if (jenis === 'truk' && !truk) { tahap('Menyiapkan truk…'); const { buatTruk } = await import('./truk-dunia.js'); truk = await buatTruk({ renderer: r, scene, map, K, kam, hp, ambil, lapis, putih: PUTIH, hijau: HIJAU, geser, tenang, disentuh: () => jari.size > 0, guncangan: dt => { const g = guncang; guncang *= Math.exp(-dt * 7); return g; } }).catch(e => { e.mobil = true; throw e; }); tersembunyi.push(truk.akar); for (const b of truk.bahan) { bahan.add(b); if (cermin?.peta) { b.envMap = cermin.peta; b.needsUpdate = true; } } }
    if (jenis !== 'truk' && !punya[jenis]) { tahap('Menyiapkan mobil…'); terima(await muatMobil(jenis)); if (cermin) punya[jenis].panaskan(); }
    pakaiTruk = jenis === 'truk'; K.ambang(pakaiTruk); pakai(pakaiTruk ? aktif : punya[jenis], !pakaiTruk); G.pakaiMobil(mobil); truk?.nyala(pakaiTruk); if (pakaiTruk) garisJalur.visible = false;
  }
  // balapan: mobil lawan, pembatas, dan garis balapnya dimuat waktu pertama kali dipilih
  async function siapkanBalap(L) { if (!lawan) { tahap('Menyiapkan lawan…'); const { buatLawan } = await import('./lawan.js'); lawan = await buatLawan({ scene, map, K, hp, mutu, bahan, pantulan: () => cermin?.peta, banyak: L?.banyak }); tersembunyi.push(lawan.akar); kenaBasemen(lawan.akar); } await lawan.siapkan(L); }
  let jari = new Map(), jepitan = 0;
  kanvas.addEventListener('pointerdown', e => { kanvas.setPointerCapture(e.pointerId); jari.set(e.pointerId, [e.clientX, e.clientY]); jepitan = 0; });
  kanvas.addEventListener('pointermove', e => { const j = jari.get(e.pointerId); if (!j) return; geser.t = 0; if (jari.size === 1) { geser.a -= (e.clientX - j[0]) * .006; geser.b += (e.clientY - j[1]) * .005; geser.b = Math.max(-1.2, Math.min(1.2, geser.b)); } j[0] = e.clientX; j[1] = e.clientY; if (jari.size === 2) { const [p, q] = [...jari.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (jepitan) geser.z = Math.max(.6, Math.min(1.8, geser.z * jepitan / d)); jepitan = d; } });
  for (const t of ['pointerup', 'pointercancel']) kanvas.addEventListener(t, e => { jari.delete(e.pointerId); jepitan = 0; });
  kanvas.addEventListener('wheel', e => { e.preventDefault(); geser.z = Math.max(.6, Math.min(1.8, geser.z * Math.exp(e.deltaY * .001))); }, { passive: false });

  // selagi layar muat menutup: daerah di sekitar tempat latihan, lalu semua shader dan unggahan. Pantulan di cat diambil dulu, karena sesudah itu bahan mobil berganti shader
  const siapDaerah = map.siap; let dipantulkan = 0;
  // ---------- kamera pembuka balapan. Dipanggil sesudah kamera(): kamera pemain itulah tujuan akhirnya. t = detik ke start (minus). Hasil: letak nama tiap mobil di layar, atau null kalau sudah selesai
  let pembuka = null; const titik = new T.Vector3(), mata = new T.Vector3(), NAMA_START = 1.4;
  function bukaBalap(m, s, t) {
    if (tenang || !L1?.balap || t >= SAMPAI) { pembuka = null; return null; }
    const para = [{ nama: 'Kamu', hex: L1.hexKu, x: s.x, y: s.y, t: s.t }, ...L1.lawan.map(q => ({ nama: q.nama, hex: q.hex, x: q.kini.x, y: q.kini.y, t: q.kini.t }))]; if (pembuka?.L !== L1) pembuka = { L: L1, jalan: buatPembuka(para.map(q => [q.x, q.y, q.t]), (x, y) => K.tinggi(x, y)) };
    const p = pembuka.jalan(t, { mata: [kamera.p.x, -kamera.p.z, kamera.p.y], lihat: [kamera.l.x, -kamera.l.z, kamera.l.y], fov: Q.fov }); kam.position.set(p.mata[0], p.mata[2], -p.mata[1]); kam.lookAt(lihat.set(p.lihat[0], p.lihat[2], -p.lihat[1])); kam.fov = p.fov; kam.updateProjectionMatrix(); kam.updateMatrixWorld(); mata.copy(kam.position);
    const kanan = new T.Vector3().setFromMatrixColumn(kam.matrixWorld, 0), N = para.map(q => { titik.set(q.x + NAMA_START * Math.cos(q.t), K.tinggi(q.x, q.y) + 2.05, -(q.y + NAMA_START * Math.sin(q.t))); const jauh = titik.distanceTo(mata), sisi = titik.clone().sub(mata).dot(kanan) / Math.max(1, jauh); titik.project(kam); return { nama: q.nama, hex: q.hex, x: (titik.x + 1) / 2, y: (1 - titik.y) / 2, ada: titik.z < 1 && Math.abs(titik.x) < .98 && Math.abs(titik.y) < .9, jauh, sisi }; });
    N.sisa = p.sisa; N.biasa = Math.hypot(kamera.p.x - s.x - NAMA_START * Math.cos(s.t), kamera.p.z + s.y + NAMA_START * Math.sin(s.t), kamera.p.y - K.tinggi(s.x, s.y) - 2.05); /* jarak kamera pemain: patokan suara biasa */ return N;
  }
  // main bareng: letak nama tiap teman di layar (0 sampai 1). Yang di luar layar atau di belakang kamera: sisi = -1 kiri, 1 kanan
  const namaTeman = () => (L1?.lawan || []).map(q => { if (!q.id || !q.tampil) return null; const { x, y, t } = q.kini; titik.set(x + NAMA_START * Math.cos(t), (q.m.ban[0] + q.m.ban[3]) / 2 + 2.05, -(y + NAMA_START * Math.sin(t))); const jauh = titik.distanceTo(mobil.position); titik.applyMatrix4(kam.matrixWorldInverse); const belakang = titik.z > -.3, kanan = titik.x > 0 ? 1 : -1; titik.applyMatrix4(kam.projectionMatrix); return { nama: q.nama, hex: q.hex, jauh, x: (titik.x + 1) / 2, y: (1 - titik.y) / 2, sisi: belakang || Math.abs(titik.x) > .97 ? belakang ? kanan : Math.sign(titik.x) : 0 }; });
  // cat mobil pemain. null = warna aslinya; bareng = warna yang sama dengan yang dilihat teman
  const warnai = cat => { for (const { cat: c, asli } of Object.values(punya)) { if (cat) c.color.setRGB(...cat); else c.color.copy(asli.warna); c.metalness = cat ? 0 : asli.metalness; c.roughness = cat ? .3 : asli.roughness; } };
  map.siap = async (x, z) => { await Promise.race([siapDaerah(x, z, 170), new Promise(f => setTimeout(f, 12000))]); if (!dipantulkan) { dipantulkan = 1; kam.position.set(x, 3, z); map.ikut(kam); await map.panaskan(map.akar); pantulan(); } await map.panaskan(); ringan.siap(); };

  // isi basemen TULT cuma kelihatan dari mulut rampnya. Di Super ringan tidak digambar kalau kameranya jauh di atas tanah
  let isiBasemen; const [bx0, bz0, bx1, bz1] = KOTAK; function sembunyikanBasemen() { if (!pilihan.Q.enteng) return; isiBasemen ??= map.akar.getObjectByName('basemendalam') || null; if (!isiBasemen) return; const x = kam.position.x + NOL[0], z = kam.position.z + NOL[1]; isiBasemen.visible = Math.hypot(Math.max(bx0 - x, 0, x - bx1), Math.max(bz0 - z, 0, z - bz1)) < 30; }

  const G = buatGambar({ renderer: r, scene, kam, map, hp, pilihan, mobil });
  // yang dipakai panggung studio film (js/film/panggung.js)
  const film = { ambil, lapis, PUTIH, HIJAU, geser, bahan, tersembunyi, kenaBasemen, parkir, sekitar, siapDaerah, luas, batas, G, pantulan, get cermin() { return cermin; }, get lawan() { return lawan; } };
  return { K, map, film, renderer: r, scene, kam, get mobil() { return mobil; }, asap, pasang, siapkanBalap, pantulan: () => { if (dipantulkan === 1) dipantulkan = 2; else pantulan(); }, /* panggilan pertama sudah dikerjakan map.siap */ get truk() { return truk; },
    async kendaraan(jenis) { await kendaraan(jenis); G.kotakMobil(...(pakaiTruk ? truk.kotak : aktif.R.kotak)); },
    gambarMobil(m, s, dt) { if (!pakaiTruk) { gambarMobil(m, s, dt); if (L1.lawan) lawan.langkah(L1, s.a ?? 1, dt, kam, m, r.getRenderTarget()?.height || r.domElement.height); return; } truk.gambarMobil(m, s, dt); if (L1.lawan) lawan.langkah(L1, s.a ?? 1, dt, kam, m, r.domElement.height); const p = truk.posisi; mobil.position.set(p.x, p.z, -p.y); mobil.rotation.set(0, s.t, 0); sekitar(dt); },
    gambarJalur: m => (pakaiTruk ? truk.gambarJalur : gambarJalur)(m), kamera: (...a) => (pakaiTruk ? truk.kamera : kamera)(...a), pandang, get panduan() { return panduan?.userData; }, bantu: (v, contoh = false) => { garisJalur.visible = v && !contoh && !pakaiTruk && !L1.balap; if (panduan) panduan.visible = v; truk?.bantu(v); lawan?.bantu(v); },
    pembuka: bukaBalap, namaTeman, warnai, pelatLawan: a => lawan?.pelat(a),
    guncangkan(v) { if (!tenang) guncang = Math.max(guncang, Math.min(.16, v)); },
    segar() { geser.a = geser.b = geser.k = 0; geser.z = 1; mulai = true; asap.bersih(); truk?.segar(); },
    // penjaga kelancaran dan tahap gambar akhir ada di gambar.js
    hemat(dt) { sembunyikanBasemen(); G.hemat(dt); }, giliran: G.giliran, catat: G.catat, setMutu: G.setMutu, olah: G,
    gambar(dt) { const panggil0 = r.info.render.frame; if (!K.gelap(mobil.position.x, -mobil.position.z)) cermin?.langkah(mobil.position); /* di basemen pantulannya dihitung bahannya sendiri */ /* pantulan di cat mobil tetap diambil di cahaya pagi: bahan mobilnya sendiri yang diwarnai sore */ bersuasana(() => { if (pakaiTruk) truk.sebelum(dt); else aktif.spion(sopir, kam, dt); if (map.cahaya.air) map.cahaya.air.tahan = r.info.render.frame !== panggil0; map.ikut(kam, dt, mobil.position, rute()); luas.ikut(mobil.position.x, mobil.position.z); batas.langkah(kam.position.x, kam.position.z); G.gambar(dt); if (pakaiTruk) truk.sesudah(); else aktif.bingkai(); }); },
    // latar kabur lembut untuk layar hasil: fokus(1) sesudah permainan berhenti, fokus(0) waktu mulai lagi
    fokus(v) { if (!G.fokus(v)) return; const no = fokusNo = (fokusNo || 0) + 1; if (!v) return; let t0 = performance.now(), n = 0; const satu = t => { if (no !== fokusNo || n++ > 70) return; const dt = Math.min(.05, Math.max(.001, (t - t0) / 1000)); t0 = t; this.gambar(dt); requestAnimationFrame(satu); }; requestAnimationFrame(satu); },
    get mutu() { return G.mutu; }, biaya: () => ({ ...map.bayangan.biaya(), ...G.biaya() }),
    get rasio() { return G.skala; } };
}
