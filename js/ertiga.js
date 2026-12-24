// Ertiga pemain: bentuk, bahan, roda, setir, lampu, mata sopir, dan kaca spion. Berkasnya ditulis alat/ertiga.mjs.
// Sumbu model: +X depan, +Y atas, +Z kanan (sisi sopir). Bentuk ringan dipasang dulu; di komputer bentuk lengkap menyusul, satu bagian tiap gambar.
import * as T from 'three';
import { mekarkan } from '../maps/tult/jaring.js';
import { UKURAN as U } from './gerak.js';
import { mutuKini } from './gambar.js';
const GANDAR = 1.4075, POROS = [1.3325, -1.4075], JEJAK = [.740, .745], MATA = [-.05, 1.345, .355], SETIR = [.540, .985, .355];

// ---------- berkas: lihat alat/ertiga.mjs
async function buka(alamat) {
  const r = await fetch(alamat); if (!r.ok) throw new Error('berkas mobil tidak ditemukan: ' + alamat); const B = await mekarkan(r), n = new DataView(B.buffer).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))); let o = 4 + n;
  const selisih = n => { const A = new Int16Array(n); let p = 0; for (let i = 0; i < n; i++) { const z = B[o + i] | B[o + n + i] << 8; A[i] = p = p + (z >>> 1 ^ -(z & 1)); } o += n * 2; return A; };
  return { nama: H.mesh.map(m => m[0]), satu(i) { // dipanggil berurutan
    const [, n, m, arah, warna, uv] = H.mesh[i], g = new T.BufferGeometry(), P = new Float32Array(n * 3), k = 1 / H.skala; for (let c = 0; c < 3; c++) { const A = selisih(n); for (let v = 0; v < n; v++) P[v * 3 + c] = A[v] * k; } g.setAttribute('position', new T.BufferAttribute(P, 3));
    if (arah) { const X = selisih(n), Y = selisih(n), N = new Int16Array(n * 4); for (let v = 0; v < n; v++) { let x = X[v] / 2047, y = Y[v] / 2047; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } const s = 32767 / Math.hypot(x, y, z); N[v * 4] = x * s; N[v * 4 + 1] = y * s; N[v * 4 + 2] = z * s; } g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); }
    if (warna) { const A = selisih(n), C = new Uint8Array(n * 4).fill(255); for (let v = 0; v < n; v++) C[v * 4] = C[v * 4 + 1] = C[v * 4 + 2] = A[v]; g.setAttribute('color', new T.BufferAttribute(C, 4, true)); }
    if (uv) { const X = selisih(n), Y = selisih(n), W = new Float32Array(n * 2); for (let v = 0; v < n; v++) { W[v * 2] = X[v] / 4096; W[v * 2 + 1] = Y[v] / 4096; } g.setAttribute('uv', new T.BufferAttribute(W, 2)); }
    const I = new (n > 65535 ? Uint32Array : Uint16Array)(m); let h = 0; for (let v = 0; v < m; v++) { const q = B[o + v] | B[o + m + v] << 8 | B[o + m * 2 + v] << 16; I[v] = h - q; if (!q) h++; } o += m * 3; g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; } };
}

// ---------- bahan menurut namanya. Bahan kecil yang tidak tembus pandang memakai satu palet: [warna sRGB, kasar, logam]
const PALET = [[[149, 150, 151], 133, 191], [[19, 19, 20], 15, 0], [[39, 39, 40], 148, 0], [[56, 56, 55], 219, 0], [[30, 30, 31], 128, 0], [[139, 142, 145], 41, 255], [[229, 229, 230], 107, 255], [[173, 173, 175], 102, 255], [[200, 201, 202], 97, 255], [[17, 17, 18], 8, 0],
  [[243, 244, 245], 26, 255], [[231, 232, 234], 20, 89], [[34, 34, 35], 102, 0], [[41, 41, 42], 224, 0], [[20, 20, 21], 255, 0], [[198, 186, 168], 158, 0], [[48, 48, 50], 184, 0], [[133, 122, 113], 148, 0], [[66, 68, 76], 122, 0]];
// bagian dalam cat, hitam kilap, plastik, karet, karet kaca, krom gelap, velg, cakram, perak, tepi kaca, | reflektor, bohlam, bingkai plat, kolong, gelap, krem, kabin gelap, jok tengah, jok tepi
const LAMPU = { lamp_low: [1, .93, .80, 6], lamp_turn: [1, .33, .008, 1.6], lamp_fog: [1, .95, .85, 4], lamp_tail: [1, .014, .010, .6], lamp_brake: [1, .014, .010, 2], lamp_reverse: [1, .98, .94, 4], lamp_stop3: [1, .006, .004, .5] };
async function buatBahan(aniso) {
  const palet = f => { const t = new T.DataTexture(new Uint8Array(PALET.flatMap(p => [...f(p), 255]).concat(Array(4 * (32 - PALET.length)).fill(0))), 32, 1); t.magFilter = t.minFilter = T.NearestFilter; t.needsUpdate = true; return t; }, warna = palet(p => p[0]), sifat = palet(p => [0, p[1], p[2]]); warna.colorSpace = T.SRGBColorSpace;
  const plat = await new T.TextureLoader().loadAsync('./mobil/plat.png'); plat.colorSpace = T.SRGBColorSpace; plat.flipY = false; plat.anisotropy = aniso;
  const B = {}, std = (n, w, logam, kasar, o = {}) => { B[n] = new T.MeshStandardMaterial({ metalness: logam, roughness: kasar, vertexColors: true, ...o }); B[n].color.setRGB(...w); }, kilap = (n, w, al, kasar, f0) => { B[n] = new T.MeshPhysicalMaterial({ metalness: 0, roughness: kasar, transparent: true, opacity: al }); B[n].color.setRGB(...w); B[n].specularColor.setRGB(f0, f0, f0); };
  B.paint = new T.MeshPhysicalMaterial({ metalness: 1, roughness: .36, clearcoat: 1, clearcoatRoughness: .03, vertexColors: true }); B.paint.color.setRGB(.685, .70, .71);
  std('trim', [1, 1, 1], 1, 1, { map: warna, metalnessMap: sifat, roughnessMap: sifat }); std('chrome', [.83, .84, .85], 1, .055); std('plate', [1, 1, 1], 0, .42, { map: plat });
  kilap('glass_clear', [.010, .014, .013], .74, .015, 2.4); kilap('glass_tint', [.006, .008, .008], .93, .015, 1.4); kilap('lens_clear', [.20, .21, .215], .17, .02, 7); kilap('lens_red', [.36, .003, .005], .90, .04, .8);
  std('lamp_low', [.86, .87, .88], .2, .12); std('lamp_turn', [.75, .21, .015], 0, .22); std('lamp_fog', [.32, .33, .34], .9, .16); std('lamp_tail', [.62, .006, .010], .85, .18); std('lamp_brake', [.62, .006, .010], .85, .18); std('lamp_reverse', [.82, .83, .84], .2, .16); std('lamp_stop3', [.55, .005, .009], .8, .18);
  B.lens_red.emissive.setRGB(1, .010, .006); B.lens_red.emissiveIntensity = 0; B.reflektor = B.lens_red.clone();  // lensa merah: lampu di atas, mata kucing bumper di bawah
  { const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const q = Math.hypot((i % n + .5) / n * 2 - 1, ((i / n | 0) + .5) / n * 2 - 1); d.fill(255 * Math.max(0, Math.exp(-3.2 * q * q) - .04) / .96, i * 4, i * 4 + 4); } const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; B.lamp_brake.emissiveMap = B.lamp_reverse.emissiveMap = t; }
  for (const n in B) B[n].name = n; for (const n in LAMPU) { B[n].emissive.setRGB(...LAMPU[n].slice(0, 3)); B[n].emissiveIntensity = 0; } return B;
}

// mata kucing di bumper tidak ikut menyala waktu mengerem, jadi segitiganya dipisah dari lensa lampu belakang
function pisah(g) { const I = g.index.array, P = g.attributes.position, A = [], C = []; for (let i = 0; i < I.length; i += 3) (P.getY(I[i]) > .7 ? A : C).push(I[i], I[i + 1], I[i + 2]); I.set(A); I.set(C, A.length); g.addGroup(0, A.length, 0); g.addGroup(A.length, C.length, 1); return g; }

// lampu rem dan mundur paling terang di bohlamnya: letak titik terhadap bohlam (tinggi, samping, jangkauan) dipakai untuk membaca gambar bulatan
const BOHLAM = { lamp_brake: [1.085, .685, .085], lamp_reverse: [.970, .631, .024] };
const siapkan = (nama, g) => { if (nama === 'lens_red') return pisah(g); const b = BOHLAM[nama]; if (b) { const P = g.attributes.position, W = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { W[i * 2] = .5 + (Math.abs(P.getZ(i)) - b[1]) / b[2] / 2; W[i * 2 + 1] = .5 + (P.getY(i) - b[0]) / b[2] / 2; } g.setAttribute('uv', new T.BufferAttribute(W, 2)); } return g; };

export async function buatErtiga({ renderer: r, scene, mutu }) {
  const [F, B] = await Promise.all([buka('./mobil/ertiga-ringan.bin'), buatBahan(mutu === 'ringan' ? 4 : 8)]);
  const mobil = new T.Group(), bodi = new T.Group(), setir = new T.Group(), roda = [], isi = new Map(); mobil.add(bodi); mobil.name = 'ertiga';
  const taruh = (nama, induk, g) => { const m = new T.Mesh(siapkan(nama, g), nama === 'lens_red' ? [B.lens_red, B.reflektor] : B[nama] || B.trim); m.name = nama; m.receiveShadow = true; m.userData.tanpaBayangan = nama !== 'wheel'; induk.add(m); (isi.get(nama) || isi.set(nama, []).get(nama)).push(m); return m; };
  // roda: p = sumbu belok dan pegas (rem ikut di sini), q = putaran. Urutannya sama dengan RODA di gerak.js
  for (const i of [0, 1, 2, 3]) { const p = new T.Group(), q = new T.Group(), b = i >> 1; p.position.set(POROS[b] + GANDAR, U.rodaR, (i & 1 ? 1 : -1) * JEJAK[b]); p.add(q); mobil.add(p); roda.push({ p, q, x: 0, z: 0, putar: 0 }); }
  { const a = new T.Vector3(-.9219821, .3872325, 0), k = new T.Group(); k.position.set(SETIR[0] + GANDAR, SETIR[1], SETIR[2]); k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(a.y, -a.x, 0), a)); k.add(setir); bodi.add(k); }
  const RUAS = { knuckle_F_L: 0, knuckle_F: 1, knuckle_R_L: 2, knuckle_R: 3 };
  F.nama.forEach((nama, i) => { const g = F.satu(i);
    if (nama === 'wheel') roda.forEach(({ q }, j) => { const m = taruh(nama, q, g); if (!(j & 1)) m.rotation.y = Math.PI; });
    else if (nama in RUAS) taruh(nama, roda[RUAS[nama]].p, g); else if (nama === 'steering_wheel') taruh(nama, setir, g);
    else if (nama === 'bayang') { const m = new T.Mesh(g, new T.MeshBasicMaterial()); m.name = nama; m.position.x = GANDAR; m.layers.set(9); bodi.add(m); } // cuma untuk peta bayangan, tidak ada kamera yang melihat lapis 9
    else taruh(nama, bodi, g).position.x = GANDAR; });
  // kaca menutup isi kabin, lensa menutup lampunya
  for (const n of ['glass_clear', 'glass_tint', 'lens_clear', 'lens_red']) isi.get(n)[0].renderOrder = 6;

  // gelap sentuh di bawah keempat ban: 1 gambar
  const n = 32, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = Math.abs((i % n + .5) / n * 2 - 1), y = Math.abs(((i / n | 0) + .5) / n * 2 - 1), q = Math.hypot(Math.max(0, x - .22), Math.max(0, y - .34)) / .66; d[i * 4 + 3] = 235 * Math.max(0, 1 - q) ** 2.2; }
  const tx = new T.DataTexture(d, n, n); tx.magFilter = tx.minFilter = T.LinearFilter; tx.needsUpdate = true; const tapak = new T.InstancedMesh(new T.PlaneGeometry(.72, .46).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }), 4); tapak.name = 'tapak'; tapak.renderOrder = 3; tapak.frustumCulled = false; mobil.add(tapak); const M = new T.Matrix4();
  // jarum putaran mesin dan laju di panel depan sopir: nol di 225 derajat, penuh di -45
  const jarum = [.27956, .43044].map(z => { const k = new T.Group(), g = new T.BoxGeometry(.056, .0022, .0006).translate(.024, 0, 0); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); k.position.set(.7488 + GANDAR, 1.0251, z); k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(.2873, .9578, 0), new T.Vector3(-.9578, .2873, 0))); const j = new T.Mesh(g, B.lamp_tail); j.userData.tanpaBayangan = true; k.add(j); k.visible = false; bodi.add(k); return { k, j }; }); let mesin = 800;

  // ---------- bentuk lengkap menyusul: bahannya sama, jadi yang diganti cuma titik-titiknya
  const jeda = () => new Promise(f => { const t = setTimeout(f, 200); requestAnimationFrame(() => { clearTimeout(t); f(); }); }); let siap; mobil.userData.siap = new Promise(f => { siap = f; }); let menyusul = mutu === 'ringan'; if (menyusul) siap();
  async function lengkapi() { try { const G = await buka('./mobil/ertiga-lengkap.bin'); for (let i = 0; i < G.nama.length; i++) { const g = G.satu(i); await jeda(); const daftar = isi.get(G.nama[i]), lama = daftar[0].geometry; siapkan(G.nama[i], g); daftar.forEach(m => { m.geometry = g; }); if (G.nama[i] !== 'wheel') lama.dispose(); } } catch (e) { console.warn('bentuk lengkap Ertiga gagal dimuat, memakai yang ringan:', e); } siap(); }

  const lampu = (n, ya) => { B[n].emissiveIntensity = ya ? LAMPU[n][3] : 0; };
  // tiap gambar: setir, lampu rem, dan lampu mundur menurut keadaan mobil. lamp_low, lamp_tail, lamp_turn, dan lamp_fog siap dipakai lewat lampu()
  function langkah(m) {
    toleh += (+(m.gigi === 'R' && (m.sisi === 1 || !m.sisi && m.s > .5)) - toleh) * .1; mundur = m.gigi === 'R';
    if (!menyusul) { menyusul = true; setTimeout(lengkapi, 300); }
    setir.rotation.z = m.s * 2 * Math.PI; const rem = m.tRem > 0 || m.gigi !== 'P' && m.rem > 1; lampu('lamp_brake', rem); lampu('lamp_stop3', rem); B.lens_red.emissiveIntensity = rem ? .38 : 0; lampu('lamp_reverse', m.gigi === 'R');
    // tiap roda berputar menurut jaraknya sendiri: waktu belok penuh roda depan luar menempuh jauh lebih panjang dari roda belakang dalam
    const t = mobil.rotation.y, c = Math.cos(t), s = Math.sin(t); for (const w of roda) { const { x, z } = w.p.position, X = mobil.position.x + x * c + z * s, Z = mobil.position.z - x * s + z * c, a = t + w.p.rotation.y, d = (X - w.x) * Math.cos(a) - (Z - w.z) * Math.sin(a); if (Math.abs(d) < 2) w.putar = (w.putar - d / U.rodaR) % (2 * Math.PI); w.x = X; w.z = Z; w.q.rotation.z = w.putar; }
    roda.forEach(({ p }, i) => tapak.setMatrixAt(i, M.makeTranslation(p.position.x, p.position.y - U.rodaR + .014, p.position.z))); tapak.instanceMatrix.needsUpdate = true;
    const u = Math.abs(m.v) * 3.6, top = [48, 88, 135, 185].find(t => u < t * .7) || 185; mesin += (Math.max(800 + m.gas * 1300 * Math.max(0, 1 - u / 30), u / top * 5600) - mesin) * .12; [mesin / 8000, u / 200].forEach((f, i) => { jarum[i].j.rotation.z = (225 - 270 * Math.min(1, f)) * Math.PI / 180; });
  }

  // ---------- mata sopir (setir kanan): duduk di badan mobil, tapi kaki langit tetap datar
  const v = new T.Vector3(); let toleh = 0, mundur = false;  // mundur ke kiri: kepala menoleh supaya spion kiri kelihatan
  function mata(tuju, lihat, geser) {
    bodi.updateWorldMatrix(true, false); tuju.set(MATA[0] + GANDAR, MATA[1], MATA[2]).applyMatrix4(bodi.matrixWorld);
    const a = geser.a + toleh * .6, b = -.105 - geser.b - toleh * .06; v.set(Math.cos(a), 0, -Math.sin(a)).transformDirection(mobil.matrixWorld).multiplyScalar(Math.cos(b)); lihat.set(tuju.x + v.x * 10, tuju.y + Math.sin(b) * 10, tuju.z + v.z * 10);
  }
  // ---------- kaca spion: gambar kecil dari arah belakang, cuma di pandangan sopir dan bukan di mutu ringan. Bergantian, satu cermin tiap tiga gambar
  const cermin = []; let giliran = 0;
  function buatCermin() {
    const satu = (P, w, h, letak, arah, fov) => { const x = P.map(p => p[2]), y = P.map(p => p[1]), x0 = Math.min(...x), y0 = Math.min(...y), dx = Math.max(...x) - x0, dy = Math.max(...y) - y0, rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }), g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(P.flatMap(p => [1 - (p[2] - x0) / dx, (p[1] - y0) / dy]), 2)); g.setIndex(T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[2], p[1])), []).flat());
      const q = new T.Mesh(g, new T.MeshBasicMaterial({ map: rt.texture, color: 0xd8dcda, side: T.DoubleSide, fog: false })), k = new T.PerspectiveCamera(fov, dx / dy, .12, 1200); q.position.x = GANDAR; q.visible = false; bodi.add(q); k.position.set(letak[0] + GANDAR, letak[1], letak[2]); k.lookAt(k.position.x + arah[0], k.position.y + arah[1], k.position.z + arah[2]); bodi.add(k); cermin.push({ q, k, rt }); };
    // spion pintu kanan: garis tepi kacanya di bidang x = .610 - .30 (z - .785)
    const R = [[.7985, 1.1715], [.825, 1.181], [.862, 1.185], [.90, 1.181], [.935, 1.166], [.960, 1.141], [.9705, 1.110], [.968, 1.075], [.957, 1.050], [.945, 1.0395], [.905, 1.0345], [.865, 1.034], [.838, 1.038], [.826, 1.045], [.793, 1.087], [.786, 1.105], [.7855, 1.1555]].map(([z, y]) => [.878 + (z - .878) * .93, 1.110 + (y - 1.110) * .93]).map(([z, y]) => [.610 - (z - .785) * .30 + .0075, y, z]);
    satu(R, 288, 240, [.56, 1.11, .90], [-1, -.09, .15], 26);
    const n = new T.Vector3(-.60, -.10, .22).normalize(), X = new T.Vector3(0, 1, 0).cross(n).normalize(), Y = n.clone().cross(X), D = [[-.088, .026], [.088, .029], [.097, .021], [.099, -.015], [.091, -.022], [-.088, -.025], [-.097, -.018], [-.095, .018]].map(([a, b]) => v.set(.5, 1.404, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(n, .0062).toArray());
    satu(D, 448, 128, [.45, 1.40, 0], [-1, -.07, 0], 9.5);
    satu(R.map(([x, y, z]) => [x, y, -z]), 288, 240, [.56, 1.11, -.90], [-1, -.09, -.15], 26);
  }
  // program bahan untuk gambar cermin disusun waktu layar muat masih menutup, supaya pindah ke pandangan sopir tidak tersendat
  function panaskan() { if (mutu === 'ringan') return; if (!cermin.length) buatCermin(); const lama = r.getRenderTarget(); r.setRenderTarget(cermin[0].rt); r.compile(mobil, cermin[0].k, scene); r.setRenderTarget(lama); }
  function spion(ada, map) {
    ada &&= mobil.visible; for (const { k } of jarum) k.visible = ada;
    // mutu yang dipakai sekarang, bukan waktu dimuat: memilih Ringan di tengah jalan langsung meringankan
    if ((mutuKini().dipakai || mutu) === 'ringan') ada = false; if (ada && !cermin.length) buatCermin(); if (!ada) { giliran = 0; cermin.forEach(c => { c.q.visible = false; }); return; }
    // dua gambar pertama dilewati: peta bayangannya belum jadi. Mundur: spion pintu lebih sering, karena itu yang dilihat sopir. Spion kiri cuma kalau kepala menoleh
    const n = giliran++ - 2, pintu = toleh > .5 ? 2 : 0, daftar = mundur ? [pintu, pintu, 1, pintu] : [pintu, 1], selang = mundur ? 2 : 3; if (n < 0) return; const i = n < 3 ? [1, 2, 0][n] : n % selang ? -1 : daftar[n / selang % daftar.length]; if (i < 0) return;
    const { q, k, rt } = cermin[i], lama = r.getRenderTarget(), tadi = cermin.map(c => c.q.visible), dalam = i === 1; cermin.forEach(c => { c.q.visible = false; }); mobil.visible = !dalam;
    k.updateWorldMatrix(true, false); k.matrixWorldInverse.copy(k.matrixWorld).invert(); map.susun(k); r.setRenderTarget(rt); r.render(scene, k); r.setRenderTarget(lama); mobil.visible = true; cermin.forEach((c, j) => { c.q.visible = tadi[j] || j === i; });
  }
  scene.add(mobil); return { mobil, bodi, roda, bahan: new Set(Object.values(B)), langkah, lampu, mata, spion, panaskan };
}
