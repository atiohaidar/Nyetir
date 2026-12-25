// Mutu gambar, penjaga kelancaran, kabur gerak, latar lembut, dan pantulan lingkungan di cat mobil.
// Gambarnya sendiri (teduh, pendar, sinar, nada warna) milik map: maps/tult/grafis/pasca.js. Di sini cuma diatur seberapa berat.
import * as T from 'three';
import { MUTU, baku } from '../maps/tult/index.js';
import { I } from './pilihan.js';
import { buatIrama, tanggaHP } from './irama.js';

// ---------- tingkatnya sama dengan map: ringan, tinggi, ultra (maps/tult/grafis/mutu.js). Pilihannya diingat js/pilihan.js; dipilih = dikunci, tidak turun sendiri
export function pilihMutu(hp) { const mutu = I.mutu || baku(hp); return { mutu, dipilih: I.tetap, Q: MUTU[mutu] }; }
let saatTurun = null; export const padaTurun = f => { saatTurun = f; }; // f(mutu sekarang, mutu sebelumnya)
let aktif = null;
// true = bayangan, rumput, dan gambarnya baru lengkap sesudah halaman dimuat ulang
export function setMutu(v) { return aktif ? aktif.setMutu(v) : false; }
export const mutuKini = () => ({ pilihan: I.pilihan, dipakai: aktif?.mutu || null, skala: aktif?.skala || 1 });

// [mutu, skala, perkiraan biaya]. Turun sampai SETENGAH kalau tidak dapat 60 bingkai; lebih rendah dari itu hanya kalau 35 pun tidak dapat
const TANGGA = [['ultra', 1, 1.7], ['ultra', .85, 1.32], ['tinggi', 1, 1], ['tinggi', .86, .79], ['tinggi', .74, .63], ['tinggi', .62, .49], ['ringan', 1, .40], ['ringan', .86, .32], ['ringan', .72, .25], ['ringan', .6, .20]], SETENGAH = 5;
// HP memakai pengatur sendiri (js/irama.js). Tingkat yang terakhir dipakai diingat, jadi kunjungan berikutnya tidak mulai dari yang terlalu berat
const INGAT = 'nyetir-lancar', LAMA = 6 * 3600e3, ingatLancar = mutu => { try { const q = JSON.parse(localStorage.getItem(INGAT)); return q?.mutu === mutu && q.i >= 0 ? Date.now() - q.kapan < LAMA ? q : { i: Math.min(q.i, 3) } : null; } catch { return null; } }; // sesudah enam jam HP-nya sudah dingin lagi
const TITIK = { ultra: 3.7e6, tinggi: 2.4e6, ringan: 1.6e6 }; // batas titik gambar 3D

export function buatGambar({ renderer: r, scene, kam, map, hp, pilihan, mobil }) {
  const g = r.getContext(), muatAwal = pilihan.mutu; let mutu = muatAwal, paksa = pilihan.dipilih, tingkat = TANGGA.findIndex(a => a[0] === mutu), skala = 1;
  const olah = () => map.cahaya.pasca, atas = tingkat;
  function ukur() { const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, MUTU[mutu].rasio), P = olah(), s = skala * Math.min(1, Math.sqrt(TITIK[mutu] / (W * H * k * k)));
    r.setPixelRatio(P ? k : k * s); r.setSize(W, H, false); if (P) P.skala = s; kam.aspect = W / H; kam.updateProjectionMatrix(); }

  // ---------- kabur gerak hanya di ultra: makin cepat makin terasa, dan kendaraan sendiri tetap tajam. Latar lembut hanya waktu permainan berhenti
  const kotak = [1.35, .9, 2.4, .92, 1.05], gerak = { benda: mobil, kotak, kuat: 0 }, latar = { kuat: 0, jarak: 8 }, opsi = { gerak, latar }, pMobil = new T.Vector3(1e9, 0, 0); let laju = 0, tuju = 0;
  function gambar(dt) {
    const v = dt > 0 ? pMobil.distanceTo(mobil.position) / dt : 0; laju += (Math.min(v, 40) - laju) * (1 - Math.exp(-dt * 4)); pMobil.copy(mobil.position);
    gerak.kuat = mutu === 'ultra' && dt > 0 && dt < .09 ? Math.min(1, Math.max(0, (laju - 4) / 7)) * .55 / 60 / Math.max(dt, .004) : 0;
    latar.kuat = Math.abs(latar.kuat - tuju) > .001 ? latar.kuat + (tuju - latar.kuat) * (1 - Math.exp(-Math.max(dt, .008) * 5)) : tuju; latar.jarak = kam.position.distanceTo(mobil.position);
    map.gambar(scene, kam, mutu === 'ultra' || latar.kuat > 0 ? opsi : null);
  }

  // ---------- penjaga kelancaran: waktu kartu grafis diukur di detik pertama, lalu diawasi terus. Turun cepat, naik pelan, gagal naik = menunggu dua kali lebih lama
  const tq = g.getExtension('EXT_disjoint_timer_query_webgl2'), antre = [], contoh = [], bingkai = []; let berjalan = null, lewat = 0, tenang = 0, tunggu = 6, naikPada = -1e9, detik = 0, tahan = 0;
  const mulaiUkur = () => { if (!tq || antre.length > 3) return; berjalan = g.createQuery(); g.beginQuery(tq.TIME_ELAPSED_EXT, berjalan); };
  const selesaiUkur = () => { if (berjalan) { g.endQuery(tq.TIME_ELAPSED_EXT); antre.push(berjalan); berjalan = null; } while (antre.length && g.getQueryParameter(antre[0], g.QUERY_RESULT_AVAILABLE)) { const q = antre.shift(); if (!g.getParameter(tq.GPU_DISJOINT_EXT)) { const ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; if (ms > 0) contoh.push(ms); } g.deleteQuery(q); } };
  const tengah = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  function ganti(baru) { if (baru === mutu) return; const ada = !!olah(); mutu = baru; if (MUTU[baru].pasca) map.olah(baru); else if (ada) map.hemat(); }
  function pindah(i) { if (i === tingkat) return; const naik = i < tingkat, lama = mutu; tingkat = i; ganti(TANGGA[i][0]); skala = TANGGA[i][1]; ukur(); contoh.length = bingkai.length = 0; tahan = 12; tenang = 0; if (naik) naikPada = detik; if (mutu !== lama) { I.turunkan(mutu); if (!naik && I.diturunkan) saatTurun?.(mutu, lama); } }
  // tidak naik melewati mutu waktu dimuat, dan tidak kembali dari ringan ke tinggi di tengah jalan karena semua bahannya harus disusun ulang
  const boleh = i => i >= atas && i < TANGGA.length && (!paksa || TANGGA[i][0] === mutu) && !(mutu === 'ringan' && TANGGA[i][0] !== 'ringan');
  function hemat(dt) { if (irama) return ganjal(); detik += dt; if (lewat < 15) { lewat++; contoh.length = 0; return; } if (tahan > 0) { tahan--; contoh.length = 0; return; } bingkai.push(dt * 1000); if (bingkai.length < 40 && !(bingkai.length >= 16 && tengah(bingkai) > 45)) return;
    const f = tengah(bingkai), ms = contoh.length >= 8 ? tengah(contoh) : null, kerja = ms ?? f; bingkai.length = contoh.length = 0;
    // tanpa pengukur, waktu bingkai menempel di jeda layar (16,7 ms), jadi ambangnya sedikit di atasnya
    const terlalu = ms ? ms > 15.5 && f > 18 : f > 19.5, berat = hp ? f > 37 : ms ? ms > 27 : f > 29, cukup = hp ? 32 : 27; // HP dan laptop lama cukup 30 bingkai
    let i = tingkat;
    if (terlalu && (!hp && tingkat < SETENGAH || berat)) { do { let j = i + 1; while (j < TANGGA.length && !boleh(j)) j++; if (j >= TANGGA.length) break; i = j; } while (kerja * TANGGA[i][2] / TANGGA[tingkat][2] > (i >= SETENGAH ? cukup : 15)); if (detik - naikPada < 12) tunggu = Math.min(240, tunggu * 2); pindah(i); return; }
    if (ms ? ms < 10 : f < 17.6) tenang += f * 40 / 1000; else tenang = 0; let j = tingkat - 1; while (j >= 0 && !boleh(j)) j--; if (j < 0 || tenang < tunggu) return; if (ms && ms * TANGGA[j][2] / TANGGA[tingkat][2] > 13) { tenang = 0; return; } pindah(j); }


  // ---------- HP: iramanya dikunci rata dan bebannya disesuaikan (js/irama.js). Perubahannya dipasang tepat sebelum menggambar, jadi kanvasnya tidak pernah tampil kosong
  let irama = null, adaBaru = false, disimpan = '';
  function siapkanIrama(awal) { if (!hp) return; const kunci = paksa || mutu === 'ringan', q = awal && ingatLancar(mutu); irama = buatIrama({ tangga: tanggaHP(mutu, kunci), i: q ? q.i : mutu === 'ringan' ? 2 : 0, tunggu: q?.tunggu }); irama.dari = mutu; adaBaru = true; }
  function ganjal() { if (!adaBaru) return; adaBaru = false; const q = irama.kini, lama = mutu; ganti(q.mutu); if (skala !== q.skala || lama !== mutu) { skala = q.skala; ukur(); } map.longgar?.(q.rinci); if (mutu !== lama) { I.turunkan(mutu); if (I.diturunkan) saatTurun?.(mutu, lama); } }
  function catat(ms) { if (!irama) return; const kg = contoh.length ? contoh.at(-1) : null; contoh.length = 0; if (irama.selesai(ms, kg)) adaBaru = true; else if (irama.mantap && irama.kini.mutu === irama.dari) { const t = irama.i + ',' + irama.tunggu; if (t !== disimpan) { disimpan = t; try { localStorage.setItem(INGAT, JSON.stringify({ mutu: irama.dari, i: irama.i, tunggu: irama.tunggu, kapan: Date.now() })); } catch { /* mode privat */ } } } }

  addEventListener('resize', ukur); siapkanIrama(true); if (irama) { adaBaru = false; skala = irama.kini.skala; map.longgar?.(irama.kini.rinci); } ukur();
  return aktif = {
    ukur, hemat, catat, giliran: t => irama ? irama.giliran(t) : true, get irama() { return irama; }, gambar(dt) { mulaiUkur(); gambar(dt); selesaiUkur(); }, get mutu() { return mutu; }, get skala() { return skala; },
    fokus(v) { tuju = olah() ? v : 0; return !!olah(); },
    kotakMobil(...a) { a.forEach((v, i) => { kotak[i] = v; }); }, // kendaraan lain, misalnya truk
    // pilihan dari menu: yang lebih ringan atau sama berlaku langsung, yang lebih berat dari waktu dimuat menunggu muat ulang
    setMutu(v) { paksa = I.tetap; const i = TANGGA.findIndex(a => a[0] === v); if (i >= atas) { tingkat = i; ganti(TANGGA[i][0]); skala = 1; ukur(); siapkanIrama(false); } contoh.length = bingkai.length = 0; tenang = 0; tunggu = 6; lewat = 0; return v !== muatAwal; },
    biaya() { const u = olah()?.ukuran() || [r.domElement.width, r.domElement.height]; return { lebar: u[0], tinggi: u[1], mutu, skala }; },
  };
}

// Pantulan di sekitar mobil diambil satu sisi kubus per bingkai supaya tidak tersendat, lalu disaring sekali. Diulang tiap mobil pindah JARAK meter.
// Yang baru dicampur pelan ke gambar yang sedang dipakai selama ALIH bingkai, jadi pantulannya tidak melompat dan bahannya tidak perlu disusun ulang.
const ALIH = 30, JARAK = { ultra: 14, tinggi: 30, ringan: 1e9 };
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
