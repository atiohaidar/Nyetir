// Main bareng: siapa ada di mana, mobil siapa dihitung di mana, dan kapan balapannya mulai. Tanpa layar, tanpa three.js, dan tanpa WebRTC: J = sambungan (jaring.js) atau tiruannya di uji/bareng.mjs.
//   Tiap perangkat menghitung mobilnya sendiri. Mobil teman dijalankan di sini juga (rekan.js) dan diluruskan oleh kabar yang datang 30 kali sedetik.
//   adegan = tempat bermain: -1 tidak di jalan (layar awal, latihan parkir), 0 jalan bebas, 1 sampai 255 = nomor satu balapan. Yang kelihatan dan bisa ditabrak cuma yang seadegan.
//   Admin = yang paling lama di ruangan (J.urut() yang pertama): yang membuatnya, dan kalau ia keluar, yang masuk sesudahnya. Cuma admin yang memilih balapan atau jalan bebas; yang lain mengikuti apa yang sedang jalan (ikut()), jadi seruangan selalu bertemu.
//   tuju = adegan yang sedang dimuat, dikabarkan sebelum sampai di sana. Masuk selagi balapan jalan: menggantikan kursi bot (susul), mulai di dekat pemain yang paling belakang.
//   Pengurus balapan = yang menjalankan bot dan memberi aba-aba mulai: pemain pertama di susunan start yang masih hadir. Kalau ia keluar atau membuka aplikasi lain, bot-botnya diteruskan pemain berikutnya dari tempatnya terakhir.
import { TELAT, TANDA, BITA, Rekan, tulis, baca, rapat } from './rekan.js'; import { LANGKAH } from './gerak.js'; import { rapikanJenis, spekMobil } from './kendaraan.js'; import { SIRKUIT } from './sirkuit.js'; import { buatBalapan, lawanDariNomor, TINGKAT } from './balap.js';
export const MAKS = 4, KIRIM = 1000 / 30, KEPALA = 12, SIAP = 5600, TUNGGU = 20000, SUNYI = 3000;  // SIAP = ms dari aba-aba sampai "Mulai", TUNGGU = paling lama menunggu yang masih memuat, SUNYI = ms tanpa kabar sampai botnya diteruskan orang lain
export const CAT = [{ nama: 'Merah', hex: '#C2402F', cat: [.42, .014, .016] }, { nama: 'Biru', hex: '#2F6FD0', cat: [.016, .10, .42] }, { nama: 'Kuning', hex: '#EDB21C', cat: [.72, .40, .012] }, { nama: 'Putih', hex: '#F4F4F0', cat: [.80, .80, .78] }];
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
export const rapikanNama = t => String(t ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim(), namaDari = d => d?.nama || CAT[d?.warna]?.nama || CAT[0].nama;

export function buatArena(J, { jam: jamAsli = () => performance.now(), saat = {}, acak = Math.random } = {}) {
  let adegan = -1, aku = null, jam = jamAsli(), kirimDi = -1e9, tembus = 0, lomba = null, hidup = true, bangunDi = jam, petaKu = null;
  const kabari = (n, ...a) => saat[n]?.(...a), hadir = q => q.diri && q.diri.lihat !== false, kawan = () => [...J.teman.values()].filter(q => q.diri);
  // tiga kursi mobil teman di jalan bebas. Kotak benturannya tetap itu-itu juga; yang berganti pengisinya
  const kursi = Array.from({ length: MAKS - 1 }, () => { const r = new Rekan(); return { nama: '', pelat: '', warna: 0, cat: CAT[0].cat, no: 0, jenisMobil: 'ertiga', rekan: r, m: r.m, k: r.k, kini: r.kini, lalu: r.lalu, tampil: false, id: null }; });
  const dudukkan = () => { for (const s of kursi) if (s.id && J.teman.get(s.id)?.diri?.adegan !== 0) { s.id = null; s.tampil = false; s.rekan.ada = false; s.rekan.sentuh.clear(); s.rekan.waktuKabar = -1e9; s.rekan.jauhkan(); } for (const q of kawan()) { if (q.diri.adegan !== 0) continue; const s = kursi.find(s => s.id === q.id) || kursi.find(s => !s.id); if (!s) continue; s.id = q.id; if (s.rekan.gantiMobil(q.diri.jenisMobil)) s.m = s.rekan.m; s.jenisMobil = q.diri.jenisMobil; s.nama = namaDari(q.diri); s.pelat = q.diri.pelat || ''; s.warna = q.diri.warna; s.cat = CAT[q.diri.warna].cat; s.hex = CAT[q.diri.warna].hex; if (!hadir(q)) { s.rekan.ada = false; s.rekan.jauhkan(); } } };

  // jenis mobil ikut di diri tiap pemain (jenisMobil), jadi tidak perlu ikut di tiap kabar gerak. Yang tidak mengirimnya (versi lama) atau mengirim nama aneh = Ertiga
  const jenisDari = id => id === J.id ? rapikanJenis(aku?.jenisMobil || J.diri?.jenisMobil) : rapikanJenis(J.teman.get(id)?.diri?.jenisMobil);
  const samakanMobil = q => { for (const s of lomba?.L?.lawan || []) if (s.id === q.id) { s.jenisMobil = q.diri.jenisMobil; if (s.rekan.gantiMobil(q.diri.jenisMobil)) s.m = s.rekan.m; } };

  // ---------- admin, dan mengikuti yang sedang jalan
  const admin = () => J.urut()[0]?.id ?? J.id, akuAdmin = () => admin() === J.id, tujuan = q => q.diri.tuju ?? q.diri.adegan; let tadi = -1, beda = 0, minta = 0, mintaDi = -1e9, tempat = null;
  const menuju = v => { if ((J.diri.tuju ?? null) !== v) J.ubah({ tuju: v }); };
  // yang sedang dimainkan di ruangan, atau -1. Diikuti yang lebih dulu masuk; yang datang belakangan cuma dilihat kalau aku sendiri sedang di menu
  function kegiatan() { if (akuAdmin()) return -1; const U = J.urut(), no = U.findIndex(q => q.id === J.id), q = U.find((q, i) => i < no && tujuan(q) >= 0) || tujuan({ diri: J.diri }) < 0 && U.find((q, i) => i > no && tujuan(q) >= 0); return q ? tujuan(q) : -1; }
  // dipanggil berkala (bareng.js). Yang keluar ke menu atas kemauannya sendiri tidak ditarik lagi sampai kegiatannya berganti; paksa = ia menekan tombol ikut
  function ikut(paksa = false) {
    const g = kegiatan(), aku = tujuan({ diri: J.diri }), kini = jamAsli(); if (g < 0 || g === aku) { if (g < 0 || !minta) tadi = g; beda = 0; minta = 0; return; } if (!paksa && aku < 0 && g === tadi && !minta) return; if (J.diri.lihat === false) return;
    beda ||= kini; if (!paksa && kini - beda < 600) return; if (g > 0) { minta = g; if (paksa || kini - mintaDi > 2500) { mintaDi = kini; J.kirim('minta', { seri: g }); } return; }
    if (minta || !tempat || kini - tempat.kapan > 2e4) { minta = 0; if (kini - mintaDi > 2500) { mintaDi = kini; tempat = null; J.kirim('minta', { seri: 0 }); if (!paksa) return; } } if (kabari('ikut')) { tadi = 0; beda = 0; }
  }

  // ---------- balapan
  // giliran = sudah berapa kali pengurusnya berganti, ikut di tiap kabar gerak. Dua orang sempat sama-sama merasa jadi pengurus (sambungannya putus sebentar): yang gilirannya lebih baru yang dipakai, jadi yang baru kembali tidak menarik botnya mundur
  const bisaUrus = id => { const b = lomba, q = J.teman.get(id); return id === J.id ? b.siap.has(id) && !b.akuHilang : !!q && b.siap.has(id) && !b.pergi.has(id) && hadir(q) && !(b.mulai && jamAsli() > b.mulai && jamAsli() - Math.max(q.dengar, bangunDi) > SUNYI); };
  const pengurus = () => { const b = lomba; if (!b) return null; if (b.urus && bisaUrus(b.urus)) return b.urus; const q = b.kursi.find(q => q.id && bisaUrus(q.id)); if (q && b.urus) b.giliran = b.giliran % 250 + 1; if (q) b.urus = q.id; return q?.id || null; };
  const klaim = (id, n) => { const b = lomba; if (!b || !n || id === b.urus && n === b.giliran || !b.kursi.some(q => q.id === id)) return; const no = i => b.kursi.findIndex(q => q.id === i); if (n > b.giliran || n === b.giliran && no(id) < no(b.urus)) { b.urus = id; b.giliran = n; } };
  function ajak(id, tingkat) {
    if (!akuAdmin()) return false; const U = J.urut().filter(q => q.id === J.id || hadir(q)).slice(0, MAKS), bebas = CAT.map((_, i) => i).filter(i => !U.some(q => q.diri.warna === i)); for (let i = U.length - 1; i > 0; i--) { const k = Math.floor(acak() * (i + 1)); [U[i], U[k]] = [U[k], U[i]]; }
    const dulu = lomba?.seri || Math.floor(acak() * 255), d = { seri: dulu % 255 + 1, id, tingkat, kursi: [...U.map(q => ({ id: q.id, nama: namaDari(q.diri), pelat: q.diri.pelat || '', warna: q.diri.warna })), ...bebas.map((w, i) => ({ id: null, nama: 'Bot ' + CAT[w].nama, pelat: 'BOT ' + (i + 1), warna: w }))].slice(0, MAKS) }; J.kirim('ajak', d); terimaAjakan(J.id, d); return true;
  }
  const sahkan = d => { if (!d || !Number.isInteger(d.seri) || d.seri < 1 || d.seri > 255 || !SIRKUIT.some(s => s.id === d.id) || !Object.hasOwn(TINGKAT, d.tingkat) || !Array.isArray(d.kursi) || d.kursi.length !== MAKS) return null; const K = d.kursi.map(q => ({ id: typeof q?.id === 'string' ? q.id.slice(0, 64) : null, nama: rapikanNama(q?.nama) || 'Bot', pelat: String(q?.pelat || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 11), warna: Math.min(CAT.length - 1, Math.max(0, q?.warna | 0)) })), orang = K.filter(q => q.id).map(q => q.id); return new Set(orang).size === orang.length && orang.includes(J.id) ? { seri: d.seri, id: d.id, tingkat: d.tingkat, kursi: K, susul: d.susul && typeof d.susul === 'object' ? { f: Number.isFinite(d.susul.f) ? d.susul.f : null, giliran: Number.isInteger(d.susul.giliran) ? jepit(d.susul.giliran, 1, 250) : 1, siap: Array.isArray(d.susul.siap) ? orang.filter(id => d.susul.siap.includes(id) && id !== J.id) : [] } : null } : null; };
  function terimaAjakan(dari, isi) {
    const d = sahkan(isi); if (!d) return;
    // ajakan cuma dari admin. Tempat menyusul datang dari pengurus balapan yang memang sedang kuminta
    if (d.susul ? d.seri !== minta && d.seri !== adegan : dari !== admin()) return;
    lomba = { ...d, dari, no: d.kursi.findIndex(q => q.id === J.id), siap: new Set(d.susul?.siap), pergi: new Set(), calon: new Map(), urus: d.susul ? dari : null, giliran: d.susul?.giliran || 1, mulai: 0, dibuat: jamAsli(), pertamaSiap: 0, akuHilang: false, L: null, tamat: new Map() }; minta = 0; tadi = d.seri; menuju(d.seri); kabari('ajakan', d, dari);
  }

  // ---------- menyusul balapan yang sudah jalan
  // kursinya sendiri kalau tadi sudah ikut, kalau tidak kursi bot, lalu kursi yang ditinggal orangnya. calon = kursi yang sudah dijanjikan ke orang yang masih memuat; botnya jalan terus sampai ia siap
  const kosong = (b, i) => i !== b.no && (!b.kursi[i].id || b.pergi.has(b.kursi[i].id) || b.kursi[i].id !== J.id && !J.teman.has(b.kursi[i].id));
  function tawari(q, d) {
    const b = lomba; if (!b?.L || d?.seri !== b.seri || pengurus() !== J.id || b.kursi.every((k, i) => !k.id || b.pergi.has(k.id) || b.tamat.has(i))) return; const janji = i => { const c = b.calon.get(i); return c && c.id !== q.id && J.teman.has(c.id) && jamAsli() - c.kapan < 9e4; }, no = [k => k.id === q.id, k => !k.id, k => k.id !== q.id].map(f => b.kursi.findIndex((k, i) => f(k) && (k.id === q.id || kosong(b, i)) && !janji(i))).find(i => i >= 0); if (no === undefined) return;
    b.calon.set(no, { id: q.id, kapan: jamAsli() }); const f = [b.L.aku, ...b.L.lawan.filter(r => r.id && !r.keluar && r.id !== q.id)].filter(r => !r.tamat).map(r => r.f);
    J.kirim('ajak', { seri: b.seri, id: b.id, tingkat: b.tingkat, kursi: b.kursi.map((k, i) => i === no ? { id: q.id, nama: namaDari(q.diri), pelat: q.diri.pelat || '', warna: q.diri.warna } : k), susul: { f: b.mulai && jamAsli() > b.mulai && f.length ? Math.min(...f) : null, giliran: b.giliran, siap: [...b.siap].filter(id => !b.pergi.has(id)) } }, q.id);
  }
  // ia sudah sampai: kursi itu sekarang miliknya, di semua layar. Bot lain yang catnya sama bertukar warna dengannya
  function duduki(b, q, no) {
    if (!Number.isInteger(no) || no < 0 || no >= MAKS || !kosong(b, no)) return false; const lama = b.kursi[no], isi = i => ({ ...b.kursi[i], hex: CAT[b.kursi[i].warna].hex, cat: CAT[b.kursi[i].warna].cat }); b.kursi[no] = { id: q.id, nama: namaDari(q.diri), pelat: q.diri.pelat || '', warna: q.diri.warna }; b.calon.delete(no); b.tamat.delete(no); b.pergi.delete(lama.id);
    const kembar = b.kursi.findIndex((k, i) => i !== no && !k.id && k.warna === q.diri.warna); if (kembar >= 0) { b.kursi[kembar] = { ...b.kursi[kembar], warna: lama.warna, nama: 'Bot ' + CAT[lama.warna].nama }; b.L?.catBot(kembar, isi(kembar)); } b.L?.duduki(no, { ...isi(no), jenisMobil: jenisDari(q.id) }); kabari('kursi'); return true;
  }
  const mulaikan = (b, w) => { b.tunda = null; if (Math.abs(w - jamAsli()) < 9e5 && (!b.mulai || w < b.mulai)) b.mulai = w; };
  const abaAba = () => { const b = lomba, t = b?.tunda; /* jam pengirimnya belum disamakan: tunggu sebentar */ if (t && t.q.jamSiap) mulaikan(b, t.waktu - t.q.geser); else if (t && jamAsli() - t.sejak > 3000) mulaikan(b, jamAsli() + SIAP); if (!b || b.tunda || b.mulai || pengurus() !== J.id) return; const kini = jamAsli(), belum = b.kursi.some(q => q.id && !b.siap.has(q.id) && !b.pergi.has(q.id) && (q.id === J.id || J.teman.has(q.id))); if (belum && kini - b.pertamaSiap < TUNGGU) return; b.mulai = kini + SIAP; J.kirim('mulai', { seri: b.seri, waktu: b.mulai }); };
  // dari sudut balapannya (balap.js): jam bersama, mobil mana yang dihitung di sini, dan kabar yang dikirim
  const sudut = b => ({ no: b.no, kursi: b.kursi.map((q, i) => ({ ...q, hex: CAT[q.warna].hex, cat: CAT[q.warna].cat, jenisMobil: q.id ? jenisDari(q.id) : lawanDariNomor(b.seri)[i % 3] })), seri: b.seri, buat: (isi, jenis) => new Rekan(isi, jenis),
    get jam() { return jam; }, get punyaku() { return pengurus() === J.id; }, lepas: () => A.lepas(), sesudah: (m, h, L) => A.sesudah(m, h, L),
    waktu(h, awal) { return b.mulai ? Math.max(awal, (jam - b.mulai) / 1000) : awal; }, maju(h, m) { aku = m; jam += h * 1000; },
    ada: id => !b.pergi.has(id), tampil: q => !b.pergi.has(q.id) && (!q.id || hadir(J.teman.get(q.id) || {})) && q.rekan.ada && (!b.mulai || jam < b.mulai || jam - q.rekan.dengar < TELAT.hilang),
    finis(no, tamat) { if (!b.tamat.has(no)) { b.tamat.set(no, tamat); J.kirim('finis', { seri: b.seri, no, tamat }); } }, tamat: no => b.tamat.get(no) || 0, susul: b.susul,
    get menunggu() { return !b.mulai; }, get semuaTamat() { return b.kursi.every((q, i) => !q.id || b.pergi.has(q.id) || b.tamat.has(i)); } });

  // ---------- kabar gerak
  const buf = new ArrayBuffer(KEPALA + BITA * MAKS), W = new DataView(buf);
  const bekas = (ke, no) => { let t = 0; for (const s of lawan()) if (s.rekan && !s.milik && (lomba && adegan ? pemilikMobil(s) === ke : s.id === ke) && s.rekan.baruKena(no, jam)) t |= 1 << s.no; return t; };
  const pemilikMobil = s => s.id || pengurus(), lawan = () => adegan > 0 ? lomba?.L?.lawan || [] : adegan === 0 ? kursi : [];
  function kirimGerak() {
    if (adegan < 0 || !aku) return; const b = adegan > 0 && lomba?.L, L = b ? [{ no: lomba.no, m: aku, f: b.aku.f, tembus: tembus > 0 }, ...b.lawan.filter(q => q.milik)] : [{ no: 0, m: aku, f: 0, tembus: tembus > 0 }];
    for (const q of J.teman.values()) { if (!q.diri || q.diri.adegan !== adegan || !hadir(q)) continue; W.setUint8(0, 3); W.setUint8(1, L.length); W.setUint8(2, adegan); W.setUint8(3, b && pengurus() === J.id ? lomba.giliran : 0); W.setFloat64(4, jam); L.forEach((c, i) => tulis(W, KEPALA + i * BITA, c.no, c.m, (c.tembus ? TANDA.tembus : 0) | (c.m.tuas > .5 ? TANDA.tangan : 0) | (c.m.niat > .5 ? TANDA.niat : 0), bekas(q.id, c.no), c.f)); J.kirimGerak(q.id, buf.slice(0, KEPALA + L.length * BITA)); }
  }
  function terimaGerak(q, v, kini) {
    if (!q.diri || !q.jamSiap || v.byteLength < KEPALA) return; const n = v.getUint8(1), ad = v.getUint8(2); if (ad !== adegan || !n || n > MAKS || v.byteLength !== KEPALA + n * BITA) return; const ts = v.getFloat64(4) - q.geser; if (!Number.isFinite(ts) || ts > kini + 500 || ts < kini - 3000) return;
    if (petaKu && kini - 100 - jam > 4) A.bingkai(kini - 100, petaKu); if (adegan) klaim(q.id, v.getUint8(3)); for (let i = 0; i < n; i++) { const c = baca(v, KEPALA + i * BITA); if (!c) continue; const s = adegan ? lomba?.L?.lawan.find(s => s.no === c.no && !s.milik && pemilikMobil(s) === q.id) : i ? null : kursi.find(s => s.id === q.id); if (!s) continue; if (adegan) s.fKabar = c.f; s.rekan.terima(c, ts, kini); s.m = s.rekan.m; }
  }
  const kabarkanBenturan = () => { for (const s of lawan()) if (!s.milik) s.rekan.kabarkan(jam, (no, waktu, J3) => { const ke = pemilikMobil(s); if (ke && ke !== J.id) J.kirim('tabrak', { adegan, no: s.no, dari: no, waktu, J: J3.map(Math.round) }, ke); }); };
  function terimaTabrak(q, d) { if (!aku || !q.jamSiap || d?.adegan !== adegan || !Array.isArray(d.J) || d.J.length !== 3 || !Number.isFinite(d.waktu)) return; const s = lawan().find(s => !s.milik && (adegan ? s.no === d.dari && pemilikMobil(s) === q.id : s.id === q.id)); if (!s || !s.rekan.ada) return; const noKu = adegan ? lomba.no : 0, m = d.no === noKu ? tembus > 0 ? null : aku : adegan ? lomba.L?.lawan.find(r => r.no === d.no && r.milik)?.m : null; if (m && s.rekan.didorong(d.no, d.waktu - q.geser, d.J.map(Number), m, jam) && m === aku) kabari('kena', Math.hypot(d.J[0], d.J[1]) / (aku.spek || spekMobil()).ATUR.massa); }

  J.pada('masuk', q => { q.diri = rapikanDiri(q.diri); { const b = lomba; /* sambungannya sempat putus, tapi ia masih di balapan yang sama */ if (b && q.diri.adegan === b.seri && b.kursi.some(k => k.id === q.id)) { b.pergi.delete(q.id); b.siap.add(q.id); if (b.mulai) J.kirim('mulai', { seri: b.seri, waktu: b.mulai }, q.id); for (const [no, tamat] of b.tamat) if (b.kursi[no].id !== q.id) J.kirim('finis', { seri: b.seri, no, tamat }, q.id); } } if (lomba?.susul && adegan === lomba.seri) J.kirim('siap', { seri: lomba.seri, no: lomba.no }, q.id); samakanMobil(q); pilihWarna(); dudukkan(); kabari('daftar'); kabari('masuk', q); }).pada('keluar', q => { hilang(q.id); dudukkan(); kabari('daftar'); kabari('keluar', q); })
    .pada('diri', q => { q.diri = rapikanDiri(q.diri); samakanMobil(q); pilihWarna(); const b = lomba; if (b) { if (b.siap.has(q.id) && q.diri.adegan !== b.seri) hilang(q.id); } dudukkan(); kabari('daftar'); })
    .pada('gerak', terimaGerak).pada('tabrak', terimaTabrak).pada('ajak', (q, d) => terimaAjakan(q.id, d))
    .pada('siap', (q, d) => { const b = lomba; if (b && d?.seri === b.seri && !b.kursi.some(k => k.id === q.id) && !duduki(b, q, d.no)) return tawari(q, d); if (b && d?.seri === b.seri) { b.siap.add(q.id); b.pergi.delete(q.id); if (b.mulai && pengurus() === J.id) { J.kirim('mulai', { seri: b.seri, waktu: b.mulai }, q.id); for (const [no, tamat] of b.tamat) if (b.kursi[no].id !== q.id) J.kirim('finis', { seri: b.seri, no, tamat }, q.id); } } })
    .pada('minta', (q, d) => { if (d?.seri === 0) { if (adegan === 0 && aku) J.kirim('tempat', { x: aku.x, y: aku.y, t: aku.t }, q.id); } else tawari(q, d); })
    .pada('tempat', (q, d) => { if ([d?.x, d?.y, d?.t].every(v => Number.isFinite(v) && Math.abs(v) < 5000)) tempat = { x: d.x, y: d.y, t: d.t, kapan: jamAsli() }; })
    .pada('mulai', (q, d) => { const b = lomba; if (b && d?.seri === b.seri && Number.isFinite(d.waktu) && b.kursi.some(k => k.id === q.id)) { if (q.jamSiap) mulaikan(b, d.waktu - q.geser); else if (!b.mulai) b.tunda = { q, waktu: d.waktu, sejak: jamAsli() }; } })
    .pada('finis', (q, d) => { const b = lomba; if (b && d?.seri === b.seri && b.kursi[d.no] && d.no !== b.no && Number.isFinite(d.tamat) && d.tamat > 5 && !b.tamat.has(d.no) && (b.kursi[d.no].id === q.id || q.id === pengurus() || !b.kursi[d.no].id)) b.tamat.set(d.no, d.tamat); });
  const hilang = id => { if (lomba) lomba.pergi.add(id); };
  const rapikanDiri = d => ({ ...d, nama: typeof d.nama === 'string' ? rapikanNama(d.nama) : '', warna: Number.isInteger(d.warna) ? Math.min(CAT.length - 1, Math.max(0, d.warna)) : 0, pelat: (typeof d.pelat === 'string' ? d.pelat : '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 11), adegan: Number.isInteger(d.adegan) ? d.adegan : -1, tuju: Number.isInteger(d.tuju) ? d.tuju : null, lihat: d.lihat !== false, jenisMobil: rapikanJenis(d.jenisMobil) });
  // warna yang sama: yang datang belakangan mengalah
  function pilihWarna() { const U = J.urut(), k = U.findIndex(q => q.id === J.id); if (k < 0) return; const dulu = U.slice(0, k).map(q => q.diri.warna); if (!dulu.includes(J.diri.warna)) return; const semua = U.map(q => q.diri.warna), n = CAT.map((_, i) => i), w = n.find(i => !semua.includes(i)) ?? n.find(i => !dulu.includes(i)); if (w !== undefined) { J.ubah({ warna: w }); kabari('warna', w); } }

  const A = { J, kursi, get adegan() { return adegan; }, get jam() { return jam; }, get lomba() { return lomba; }, get tembus() { return tembus > 0; }, get hidup() { return hidup; }, kawan, lawan, ajak, pengurus, ikut, menuju,
    get admin() { return akuAdmin(); }, get namaAdmin() { return namaDari(J.urut()[0]?.diri); }, get kegiatan() { return kegiatan(); }, get menunggu() { return minta > 0; }, /* tempat temanku di jalan bebas, untuk mulai di dekatnya */ get tempat() { return tempat && jamAsli() - tempat.kapan < 12e4 ? tempat : null; },
    get warna() { return CAT[J.diri.warna] || CAT[0]; },
    // balapan yang diajakkan, dengan susunan startnya
    balapan(jenis = J.diri?.jenisMobil) { const b = lomba; return b.L = buatBalapan(b.id, b.tingkat, sudut(b), false, rapikanJenis(jenis)); },
    // m mulai ada di jalan. Balapan: yang lain diberi tahu bahwa di sini sudah siap
    masuk(m, L) { if (L.balap ? lomba?.L !== L : lomba && !lomba.L) return; /* selagi memuat datang ajakan yang lebih baru */ aku = m; jam = bangunDi = jamAsli(); const b = lomba, n = L.balap ? b.seri : 0; if (!n) lomba = null; adegan = n; tembus = n ? 0 : .8; J.ubah({ adegan: n, tuju: null, lihat: true, jenisMobil: rapikanJenis(m.jenisMobil) }); dudukkan(); if (n) { b.siap.add(J.id); b.pertamaSiap = jam; J.kirim('siap', { seri: b.seri, no: b.no }); abaAba(); } },
    keluar(tuju = null) { if (adegan < 0 && !lomba) return menuju(tuju); adegan = -1; aku = null; lomba = null; J.ubah({ adegan: -1, tuju }); dudukkan(); },
    ganti(m) { aku = m; const j = rapikanJenis(m.jenisMobil); if (adegan >= 0 && rapikanJenis(J.diri.jenisMobil) !== j) J.ubah({ jenisMobil: j }); }, lepas() { tembus = .8; for (const s of lawan()) if (s.rekan && !s.milik) { s.rekan.baru = true; s.rekan.jauhkan(); } },
    lihat(ya) { if (!ya && lomba) lomba.akuHilang = true; if (ya && lomba) lomba.akuHilang = false; if (J.diri.lihat !== ya) J.ubah({ lihat: ya }); if (ya) { jam = bangunDi = jamAsli(); if (adegan >= 0) A.lepas(); } },
    // tiap gambar, sebelum langkah fisikanya. awal = jam pada langkah pertama nanti. Perangkat yang tersendat ketinggalan dari jam bersama: mobil teman dikejar sampai waktu yang sekarang
    bingkai(awal, K) { petaKu = K; const d = awal - jam; if (d > 4) for (const s of lawan()) { if (s.milik || !s.rekan.ada) continue; if (d > 1500) s.rekan.ada = false; else { const n = Math.min(60, Math.round(d / 1000 / LANGKAH)); for (let i = 1; i <= n; i++) s.rekan.langkah(LANGKAH, K, jam + d * i / n, false); } } if (d > 1000) bangunDi = jamAsli(); if (Math.abs(d) > .001) jam = awal; abaAba(); },
    // jalan bebas: satu langkah semua mobil teman, sesudah mobilku dihitung
    langkah(m, h, K) {
      aku = m; jam += h * 1000; for (const s of kursi) { if (!s.id) continue; const r = s.rekan; if (r.k.kena) r.kena(0, jam); r.langkah(h, K, jam, Math.hypot(r.m.x - m.x, r.m.y - m.y) < 150); s.m = r.m; s.kini = r.kini; s.lalu = r.lalu; s.tampil = r.ada && jam - r.dengar < TELAT.hilang; }
      A.sesudah(m, h, kursi);
    },
    sesudah(m, h, L) { if (tembus > 0 && (tembus -= h) <= 0 && L.some(s => s.rekan?.ada && !s.milik && s.tampil && rapat(m, s.rekan.letak()))) tembus = h; if (tembus > 0) { for (const s of L) if (s.rekan && !s.milik) s.rekan.jauhkan(); } else for (const s of L) if (s.rekan?.baru && !s.milik && s.rekan.ada && !s.rekan.tembus && jam - s.rekan.dengar < TELAT.tembus) { const p = s.rekan.letak(); if (!rapat(m, p, 0) && !L.some(b => b.milik && rapat(b.m, p, 0))) s.rekan.baru = false; } kabarkanBenturan(); },
    // sesudah langkah fisika satu gambar
    kabar() { const kini = jamAsli(); if (kini - kirimDi < KIRIM - 4) return; kirimDi = kini - kirimDi > 200 ? kini : kirimDi + KIRIM; kirimGerak(); },
    ubah(d) { J.ubah(d); }, tutup() { hidup = false; adegan = -1; lomba = null; aku = null; for (const s of kursi) { s.id = null; s.tampil = false; s.rekan.ada = false; s.rekan.jauhkan(); } return J.tutup(); } };
  return A;
}
