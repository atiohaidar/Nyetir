// Mutu gambar, penjaga kelancaran, kabur gerak, latar lembut, dan pantulan lingkungan di cat mobil.
// Gambarnya sendiri (teduh, pendar, sinar, nada warna) milik map: maps/telyu/tampilan/grafis/pasca.js. Di sini cuma diatur seberapa berat.
import * as T from 'three';
import { MUTU, baku } from '../maps/telyu/index.js';
import { buatSusul } from './susul.js';
import { I } from './pilihan.js';
import { hematkah, TINGKAT } from '../maps/telyu/tampilan/grafis/mutu.js';
import { buatIrama, buatDetak, tanggaHP } from './irama.js';
import { penjaga, pengukur, TANGGA } from '../maps/telyu/tampilan/grafis/lancar.js';

// ---------- tingkatnya sama dengan map: super, ringan, tinggi, ultra (maps/telyu/tampilan/grafis/mutu.js). Pilihannya diingat js/pilihan.js; dipilih = dikunci, tidak turun sendiri
export function pilihMutu(hp) { if (tetapUkuran?.mutu) return { mutu: tetapUkuran.mutu, dipilih: true, Q: MUTU[tetapUkuran.mutu] }; const mutu = I.mutu || baku(hp); return { mutu, dipilih: I.tetap, Q: MUTU[mutu] }; }
let saatTurun = null, tetapUkuran = null; export const padaTurun = f => { saatTurun = f; }; // f(mutu sekarang, mutu sebelumnya)
let aktif = null;
export const pakaiUkuran = v => { tetapUkuran = { ...tetapUkuran, ...v }; aktif?.ukur(); }; // studio film: kanvasnya { w, h } titik apa adanya dan mutunya { mutu } dipilih halamannya, tidak mengikuti jendela
// true = lebih berat dari waktu dimuat, jadi berkasnya belum ada: halamannya perlu dimuat ulang
// true = tadi turun ke mutu yang lebih ringan dari yang dimuat. Hitungan sederhananya baru dipakai sesudah halamannya dimuat ulang (utama.js), jadi sampai itu masih seberat semula di kartu grafis
export const perluRingan = () => !!aktif && !I.paksa && !!I.mutu && URUT.indexOf(I.mutu) < URUT.indexOf(aktif.muatAwal);
export function setMutu(v) { return aktif ? aktif.setMutu(v) : false; }
export const mutuKini = () => ({ pilihan: I.pilihan, dipakai: aktif?.mutu || null, skala: aktif?.skala || 1 });

// HP memakai pengatur sendiri (js/irama.js). Tingkat yang terakhir dipakai diingat, jadi kunjungan berikutnya tidak mulai dari yang terlalu berat
const INGAT = 'nyetir-lancar', LAMA = 6 * 3600e3, ingatLancar = mutu => { try { const q = JSON.parse(localStorage.getItem(INGAT)); return q?.mutu === mutu && q.i >= 0 ? Date.now() - q.kapan < LAMA ? q : { i: Math.min(q.i, 3) } : null; } catch { return null; } }; // sesudah enam jam HP-nya sudah dingin lagi
const TITIK = { ultra: 3.7e6, tinggi: 2.4e6, ringan: 1.6e6, super: 4e5 }; // batas titik gambar 3D

const URUT = TINGKAT; // dari yang paling ringan. super tidak ikut di Object.keys(MUTU)

export function buatGambar({ renderer: r, scene, kam, map, hp, pilihan, mobil }) {
  const g = r.getContext(), muatAwal = pilihan.mutu; let mutu = muatAwal, paksa = pilihan.dipilih, skala = 1;
  const olah = () => map.cahaya.pasca;
  function ukur() { if (tetapUkuran) { const { w, h } = tetapUkuran, P = olah(); r.setPixelRatio(1); r.setSize(w, h, false); if (P) P.skala = 1; kam.aspect = w / h; return kam.updateProjectionMatrix(); } const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, MUTU[mutu].rasio), P = olah(), s = skala * Math.min(1, Math.sqrt(TITIK[mutu] * (mutu === 'super' && muatAwal !== mutu ? .5 : 1) /* turun ke sini di tengah jalan: hitungannya belum yang sederhana */ / (W * H * k * k)));
    r.setPixelRatio(P ? k : k * s); r.setSize(W, H, false); if (P) P.skala = s; kam.aspect = W / H; kam.updateProjectionMatrix(); }

  // ---------- kabur gerak hanya di ultra: makin cepat makin terasa, dan kendaraan sendiri tetap tajam. Latar lembut hanya waktu permainan berhenti
  const kotak = [1.35, .9, 2.4, .92, 1.05], gerak = { benda: mobil, kotak, kuat: 0 }, latar = { kuat: 0, jarak: 8 }, opsi = { gerak, latar }, pMobil = new T.Vector3(1e9, 0, 0); let laju = 0, tuju = 0;
  function gambar(dt) {
    const v = dt > 0 ? pMobil.distanceTo(mobil.position) / dt : 0; laju += (Math.min(v, 40) - laju) * (1 - Math.exp(-dt * 4)); pMobil.copy(mobil.position);
    gerak.kuat = mutu === 'ultra' && dt > 0 && dt < .09 ? Math.min(1, Math.max(0, (laju - 4) / 7)) * .55 / 60 / Math.max(dt, .004) : 0;
    latar.kuat = Math.abs(latar.kuat - tuju) > .001 ? latar.kuat + (tuju - latar.kuat) * (1 - Math.exp(-Math.max(dt, .008) * 5)) : tuju; latar.jarak = kam.position.distanceTo(mobil.position);
    map.gambar(scene, kam, mutu === 'ultra' || latar.kuat > 0 ? opsi : null);
  }

  // ---------- penjaga kelancaran: komputer memakai pengatur bersama (maps/telyu/tampilan/grafis/lancar.js) dan iramanya dikunci rata kalau 60 tidak tercapai (buatDetak), HP mengatur iramanya sendiri di bawah
  let kecilkah = false; const contoh = [], jaga = hp ? null : penjaga({ mutu, kunci: paksa, ingat: 'nyetir-tingkat', permainan: true }), detak = hp ? null : buatDetak(), kartuKini = [], P = pengukur(g, ms => { if (kecilkah) return; kartuKini.push(ms); if (kartuKini.length > 60) kartuKini.shift(); contoh.push(ms); jaga?.kartu(ms); }); if (jaga) { skala = jaga.kini.skala; map.longgar?.(jaga.kini.rinci); }
  function ganti(baru) { if (baru === mutu) return; const ada = !!olah(); mutu = baru; if (MUTU[baru].pasca) map.olah(baru); else if (ada) map.hemat(); }
  function pindah(q) { const lama = mutu; ganti(q.mutu); if (skala !== q.skala || lama !== mutu) { skala = q.skala; ukur(); } if (q.rinci) map.longgar?.(q.rinci); if (mutu !== lama) { const turun = URUT.indexOf(mutu) < URUT.indexOf(lama); I.turunkan(mutu); if (turun && I.diturunkan) saatTurun?.(mutu, lama); } }
  const susul = jaga && buatSusul(map), penuh = TANGGA.findIndex(a => a[0] === muatAwal); // laptop: yang berat menyusul (susul.js), hanya selama gambarnya setajam mutu yang dimuat
  function hemat(dt) { if (irama) return ganjal(); if (jaga?.bingkai(dt, detak.sasaran)) { detak.pindah(); pindah(jaga.kini); } susul?.bingkai(dt, jaga.i <= penuh && !detak.terkunci); }

  // ---------- HP: iramanya dikunci rata dan bebannya disesuaikan (js/irama.js). Perubahannya dipasang tepat sebelum menggambar, jadi kanvasnya tidak pernah tampil kosong
  let irama = null, adaBaru = false, disimpan = '';
  function siapkanIrama(awal) { if (!hp) return; const kunci = paksa, q = awal && ingatLancar(mutu); irama = buatIrama({ tangga: tanggaHP(mutu, kunci), i: q ? q.i : hematkah(mutu) ? 2 : 0, tunggu: q?.tunggu }); irama.dari = mutu; adaBaru = true; }
  function ganjal() { if (!adaBaru) return; adaBaru = false; pindah(irama.kini); }
  function catat(ms) { const kg = contoh.length ? contoh.at(-1) : null; contoh.length = 0; if (!irama) return detak.selesai(ms, kg); if (irama.selesai(ms, kg)) adaBaru = true; else if (irama.mantap && irama.kini.mutu === irama.dari) { const t = irama.i + ',' + irama.tunggu; if (t !== disimpan) { disimpan = t; try { localStorage.setItem(INGAT, JSON.stringify({ mutu: irama.dari, i: irama.i, tunggu: irama.tunggu, kapan: Date.now() })); } catch { /* mode privat */ } } } }

  addEventListener('resize', ukur); siapkanIrama(true); if (irama) { adaBaru = false; skala = irama.kini.skala; map.longgar?.(irama.kini.rinci); } ukur();
  return aktif = {
    ukur, hemat, catat, rinci: v => map.longgar?.(v), /* untuk uji/ */ giliran: t => (irama || detak).giliran(t), get irama() { return irama || detak; }, get tingkat() { return irama ? [irama.i + 1, irama.banyak] : jaga && [jaga.i + 1, TANGGA.length]; }, get detail() { return (irama || jaga).kini.rinci || 1; }, waktuKartu: () => kartuKini.splice(0), gambar(dt) { P.mulai(); gambar(dt); P.selesai(); }, muatAwal, get mutu() { return mutu; }, get skala() { return skala; },
    kecil(v) { kecilkah = v; if (!v) { contoh.length = 0; return ukur(); } const P = olah(); if (P) P.skala = .2; else r.setPixelRatio(.2); }, // gladi (utama.js): yang dipanaskan prosesornya, jadi gambarnya cukup kecil
    fokus(v) { tuju = olah() ? v : 0; return !!olah(); },
    kotakMobil(...a) { a.forEach((v, i) => { kotak[i] = v; }); }, // kendaraan lain, misalnya truk
    pakaiMobil(o) { mobil = gerak.benda = o; pMobil.copy(o.position); }, // mobil pemain diganti
    // pilihan dari menu: yang lebih ringan atau sama berlaku langsung, yang lebih berat dari waktu dimuat menunggu muat ulang
    setMutu(v) { paksa = I.tetap; if (jaga ? jaga.pilih(v, paksa) : URUT.indexOf(v) <= URUT.indexOf(muatAwal)) { ganti(v); skala = 1; if (jaga) { map.longgar?.(jaga.kini.rinci); detak.ulang(); } ukur(); siapkanIrama(false); } contoh.length = 0; return URUT.indexOf(v) > URUT.indexOf(muatAwal); },
    biaya() { const u = olah()?.ukuran() || [r.domElement.width, r.domElement.height]; return { lebar: u[0], tinggi: u[1], mutu, skala }; },
  };
}

// Pantulan di sekitar mobil diambil satu sisi kubus per bingkai supaya tidak tersendat, lalu disaring sekali. Diulang tiap mobil pindah JARAK meter.
// Yang baru dicampur pelan ke gambar yang sedang dipakai selama ALIH bingkai, jadi pantulannya tidak melompat dan bahannya tidak perlu disusun ulang.
const ALIH = 30, JARAK = { ultra: 14, tinggi: 30, ringan: 1e9, super: 1e9 };
export function buatPantulan({ renderer: r, scene, map, mutu, bahan, sembunyi }) {
  const pm = new T.PMREMGenerator(r), cc = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter }), cu = new T.CubeCamera(.3, 260, cc), kini = new T.Vector3(1e9, 0, 0); let sisi = -1, hasil = null, baru = null, campur = null, tunda = 0;
  cu.coordinateSystem = r.coordinateSystem; cu.updateCoordinateSystem();
  function satu(i) { const k = cu.children[i], tutup = [...sembunyi, map.cahaya.rumput?.mesh, map.akar.getObjectByName('kota'), map.cahaya.langit].filter(o => o?.visible), l = { t: r.getRenderTarget(), n: r.toneMapping, b: scene.background }; scene.background = map.cahaya.env; /* langit untuk pantulan sama dengan yang menerangi benda lain */ tutup.forEach(o => { o.visible = false; }); cu.updateMatrixWorld(true); map.susun(k, 3); cc.texture.generateMipmaps = i === 5; r.toneMapping = T.NoToneMapping; r.setRenderTarget(cc, i); map.cahaya.senada(cc, () => r.render(scene, k)); r.setRenderTarget(l.t); r.toneMapping = l.n; scene.background = l.b; tutup.forEach(o => { o.visible = true; }); }
  // digambar 256, disaring jadi 128: daun yang lebih kecil dari satu titik pantulan jadi teduh yang halus, bukan goresan hitam putih di kaca. PMREM membaca ukurannya dari image[0]
  function saring() { const t = cc.texture, w = t.image[0].width; t.mapping = T.CubeReflectionMapping; t.image[0].width = 128; const h = pm.fromCubemap(t, hasil ? baru : null); t.image[0].width = w; if (hasil) { baru = h; return; }
    hasil = h; hasil.scissorTest = false; for (const b of bahan()) if (b.envMap !== hasil.texture) { b.envMap = hasil.texture; b.needsUpdate = true; } }
  // k = bagian gambar baru yang ditambahkan; 1/n, 1/(n-1), ... 1 memberi peralihan yang rata
  function alih(k) { if (!campur) { campur = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { a: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform sampler2D a; uniform float k; varying vec2 v; void main() { gl_FragColor = vec4( texture2D( a, v ).rgb, k ); }', transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); campur.frustumCulled = false; campur.kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
    campur.material.uniforms.a.value = baru.texture; campur.material.uniforms.k.value = k; const lama = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(hasil); r.render(campur, campur.kam); r.setRenderTarget(lama); r.autoClear = ac; }
  return {
    get peta() { return hasil?.texture || null; },
    // sekaligus: dipakai waktu layar muat masih menutup
    penuh(p) { kini.copy(p); cu.position.copy(p).setY(p.y + 1.1); for (let i = 0; i < 6; i++) satu(i); saring(); if (baru) alih(1); sisi = -1; },
    // tiap bingkai, sebelum map.ikut(kamera)
    langkah(p) { if (sisi < 0) { if (!hasil || kini.distanceTo(p) < JARAK[mutu]) return; kini.copy(p); cu.position.copy(p).setY(p.y + 1.1); sisi = 0; } if (sisi > 6) { alih(1 / (7 + ALIH - sisi)); if (++sisi === 7 + ALIH) sisi = -1; return; } if (map.bayangan.biaya().segitiga > 0 && tunda++ < 9) return; /* bergantian dengan bayangan */ tunda = 0; if (sisi < 6) satu(sisi++); else { saring(); sisi = 7; } },
  };
}
