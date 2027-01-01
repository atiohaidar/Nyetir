// Pemain tiruan untuk course drift (uji/drift.mjs): hanya membaca petunjuk di layar. Tiap kali petunjuknya berganti ia butuh waktu sendiri untuk bereaksi, jaraknya diacak antara lo dan hi detik.
// Ia tidak tahu angka sudutnya dan tidak belajar dari ulangan, jadi hasilnya = percobaan pertama orang yang patuh
import fs from 'node:fs'; import zlib from 'node:zlib';
import { Mobil, LANGKAH as H, otomatis } from '../js/gerak.js'; import { niatkan } from '../js/manuver.js'; import { Tabrakan, pakaiHP } from '../js/tabrak.js'; import { luaskan } from '../js/peta-luas.js'; import { pasangBenda } from '../js/benda.js';
const G = 180 / Math.PI, jepit = (v, a, b) => Math.min(b, Math.max(a, v));
export async function peta(hp) { const p = f => new URL('../maps/telyu/data/jalur/' + f, import.meta.url), buka = f => new Uint8Array(zlib.inflateSync(fs.readFileSync(p(f)))), D = JSON.parse(fs.readFileSync(p('mobil.json'))), c = hp ? pakaiHP : isi => isi, K = new Tabrakan(D, c(buka('mobil.bin'), D.lebar * D.tinggi)); pasangBenda(K, JSON.parse(fs.readFileSync(p('mobil/benda.json')))); luaskan(K, JSON.parse(fs.readFileSync(p('mobil/daftar.json'))), async n => c(buka(`mobil/${n}.bin`), 160000)); await K.luas.siap(-705, 212, 190); return K; }
// satu percobaan di map sungguhan, seperti putaran() di utama.js: menabrak benda padat = gagal. orang(h, m, t, L) = masukannya. teks = semua petunjuk yang tampil dan lamanya
export function main(l, jenis, orang, papan, map, B) {
  const L = l.buat(undefined, false, jenis), m = new Mobil(...L.mulai, papan ? 'P' : 'D', jenis); m.auto = papan; map.pasang([], L.kerucut); map.basah = B === undefined ? L.basah : B; let h = { teks: '', tombol: '' }, kena = 0, teks = [], jauh = 0;
  for (let n = 0; n < 90 / H && !h.selesai; n++) { if (n % 2 === 0) { h = L.perbarui(m, n * H, map); const k = papan ? h.papan[0] : h.teks; if (teks.at(-1)?.[0] !== k) teks.push([k, 0, h.papan[1]]); teks.at(-1)[1] += 2 * H; } const i = orang(h, m, n * H, L); m.satu(H, papan ? otomatis(m, niatkan(i, L), H) : i, map); if (map.tumbuk(m, H)) kena++; for (const _ of map.senggol(m)) L.senggol(); const [x, y] = L.rangka.dari(m.x, m.y); jauh = Math.max(jauh, Math.hypot(x, y)); if (kena) return { lulus: false, judul: 'Menabrak', saran: '', kena, teks, ukur: L.ukur(), L }; }
  return { ...h.selesai, kena, teks, ukur: L.ukur(), L };
}
const acak = b => { let s = b; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 5; k++) r(); return r; };
const tunda = (r, lo, hi, baca) => { const antre = []; let tadi = null, kini = null; return (h, m, t, L) => { const c = baca(h).join('|'); if (c !== tadi) { tadi = c; antre.push([t + lo + (hi - lo) * r(), baca(h)]); } while (antre.length && antre[0][0] <= t) kini = antre.shift()[1]; return kini; }; };
const KUNCI = [['[W]', 'gas'], ['[S]', 'rem'], ['[A]', 'kiri'], ['[D]', 'kanan'], ['[Spasi]', 'diam'], ['[Panah atas]', 'niat'], ['[Panah kiri]', 'niatBelok'], ['[Panah kanan]', 'niatBelok']];
// papan tik: menekan yang tertulis, melepas yang tidak tertulis. Ketukannya dua sampai tiga kali sedetik, tidak rapi. kalimat = yang dibaca kalimatnya: setir ke kiri atau kanan, belok kiri atau kanan = tombolnya ditekan juga
export function papan(benih, lo = .25, hi = .45, kalimat = false) {
  const r = acak(benih * 7919 + 11), baca = tunda(r, lo, hi, h => h.papan), T = .34 + .16 * r(), isi = .38 + .2 * r(), p = r();
  return (h, m, t, L) => { const q = baca(h, m, t, L), i = {}; if (!q) return i; const ketuk = (t + p) % T < T * isi;
    for (const b of (q[1] || '').split(/,| lalu /)) { const cara = /[Ll]epas/.test(b) ? 0 : /[Kk]etuk/.test(b) ? 1 : 2; for (const [k, n] of KUNCI) if (b.includes(k) && cara) i[n] = cara === 2 || ketuk; }
    if (kalimat && /(setir|belok|sedikit) ke kanan|belok kanan/i.test(q[0])) i.kanan = true; if (kalimat && /(setir|belok|sedikit) ke kiri|belok kiri/i.test(q[0])) i.kiri = true; return i; };
}
// HP: jempolnya di setir dan pedal. Sudut buntutnya dikira-kira (salah sampai seperempat) dan terlambat. tetap = membalas buntut selalu sejauh yang sama, tidak menurut besarnya
export function hp(benih, lo = .25, hi = .45, { tetap = false, galat = .25, kasar = 0 } = {}) {
  const r = acak(benih * 104729 + 7), baca = tunda(r, lo, hi, h => [h.teks]), kira = (.75 + .5 * r()) * (1 + galat * (2 * r() - 1)), dalam = .65 + .35 * r(), gasnya = .5 + .4 * r(), balas = .5 + .5 * r(), melenceng = (kasar + .08) * (2 * r() - 1), Q = []; let s = 0;
  return (h, m, t, L) => {
    const c = baca(h, m, t, L)?.[0], u = L.ukur(), A = m.spek.ATUR, i = { jari: true, setir: 0 }; Q.push([t, u.b * u.r]); while (Q.length > 1 && Q[1][0] <= t - (lo + hi) / 2) Q.shift(); if (!c) return i;
    const a = /kiri/.test(c) ? 1 : /kanan/.test(c) ? -1 : 0, ikut = A.putaran * Math.tan(jepit(-Q[0][1] / G * kira, -m.spek.MENTOK, m.spek.MENTOK)) / Math.tan(m.spek.MENTOK);
    const mau = /mentok/.test(c) || /^Setir tetap/.test(c) ? a * A.putaran * (.8 + .2 * dalam) : /ikuti/.test(c) ? ikut : /^Setir sedikit/.test(c) ? a * .7 * balas * .75 : /^Setir ke \w+ lagi/.test(c) ? a * balas * .8 : /setir ke/i.test(c) ? tetap ? a * balas : ikut : /sedikit/.test(c) ? a * (/^Luruskan/.test(c) ? .12 : .4 * dalam) : /^(Gas pelan|Lepas gas), belok/.test(c) ? a * .5 * dalam : /belok/i.test(c) ? a * dalam : /setir/i.test(c) ? melenceng : 0;  // petunjuknya tidak menyebut setir: jarinya diangkat, dan setirnya kembali ke tengah sendiri
   
    i.gas = /[Gg]as (tetap )?penuh|, (sudah|tunggu)/.test(c) ? 1 : /tahan gas|gas separuh/i.test(c) ? gasnya : /[Gg]as pelan/.test(c) ? .35 : /Gas sampai/.test(c) ? .9 : /Cukup, tahan/.test(c) ? .25 : /^Gas/.test(c) ? .5 : 0;
    i.tangan = /(tarik|tahan) rem tangan/i.test(c); i.rem = /rem$|berhenti$/.test(c) && !i.tangan ? 1 : 0; s += jepit(mau - s, -2 * H, 2 * H); i.setir = s; return i; };
}
