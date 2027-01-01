// Yang beda dari bentuk tiap mobil pemain: berkasnya, letak bagiannya, catnya, dan kaca spionnya. Pemuatnya satu untuk semua (ertiga.js); angka gerak dan ukuran luarnya di kendaraan.js.
// Sumbu model: +X depan, +Y atas, +Z kanan (sisi sopir), meter, asal di tengah mobil. GANDAR = jarak asal ke gandar belakang, karena mobil berputar di gandar belakangnya.
import * as T from 'three';
import { rapikanJenis } from './kendaraan.js';
const v = new T.Vector3();

const ERTIGA = {
  berkas: 'ertiga', lawan: 'lawan', GANDAR: 1.4075, POROS: [1.3325, -1.4075], JEJAK: [.740, .745], MATA: [.085, 1.340, .330], SETIR: [.508, .962, .338], sumbuSetir: [-.965422, .260664],
  // jarum putaran mesin, lalu jarum laju: letak porosnya, arah atas mukanya, [panjang, geser]
  jarum: { letak: [[.8797, .9877, .243], [.8797, .9877, .424]], atas: [.4027, .9153], ukuran: [.056, .024] },
  // lampu rem dan mundur paling terang di bohlamnya: letak titik terhadap bohlam (tinggi, samping, jangkauan) dipakai untuk membaca gambar bulatan
  bohlam: { lamp_brake: [1.085, .685, .085], lamp_reverse: [.955, .640, .024] }, mundur: { pusat: '.640, vLensa.y - .955', geser: '.045, .010', besar: '.092, .062' },
  // ukuran sel bentuk luar di mutu Super ringan: titik yang jatuh di sel yang sama disatukan
  rapat: { paint: .03, trim: .04, wheel: .035, chrome: .03, kabin: .07, lens_clear: .03, lamp_tail: .02 },
  cat: { warna: [.45, .47, .495], metalness: 1, roughness: .56, clearcoat: .8, clearcoatRoughness: .05 }, // lapis beningnya sudah tua dan berdebu
  baret: true, pelat: 'mobil', haluskan: true, kotak: [1.35, .9, 2.4, .92, 1.05],  // kotak = badan mobil dari gandar belakang (tengah x, tinggi, lalu setengah ukurannya), untuk kabur gerak
  // kaca spion di mutu ringan sebelum cerminnya jadi: bagian mana, dan titik tengahnya [y, z]
  kaca: { tengah: ['kabin', [1.380, .036], (p, z, nomor, nx) => nomor === 10 && Math.abs(p.z - .036) <= .12 && Math.abs(p.y - 1.38) <= .035 && p.x >= .40 && p.x <= .53 && nx <= -.7], pintu: ['chrome', [1.110, .878], (p, z, nomor, nx) => z >= .78 && z <= .975 && p.y >= 1.03 && p.y <= 1.19 && Math.abs(p.x - .610 + (z - .785) * .30) <= .02 && nx <= -.6] },
  cermin() {
    // spion pintu kanan: garis tepi kacanya di bidang x = .610 - .30 (z - .785)
    const R = [[.7985, 1.1715], [.825, 1.181], [.862, 1.185], [.90, 1.181], [.935, 1.166], [.960, 1.141], [.9705, 1.110], [.968, 1.075], [.957, 1.050], [.945, 1.0395], [.905, 1.0345], [.865, 1.034], [.838, 1.038], [.826, 1.045], [.793, 1.087], [.786, 1.105], [.7855, 1.1555]].map(([z, y]) => [.878 + (z - .878) * .93, 1.110 + (y - 1.110) * .93]).map(([z, y]) => [.610 - (z - .785) * .30 + .0075, y, z]);
    const n = new T.Vector3(-.60, -.10, .22).normalize(), X = new T.Vector3(0, 1, 0).cross(n).normalize(), Y = n.clone().cross(X), D = [[-.0985, .0215], [-.093, .0243], [.0945, .0268], [.1002, .0240], [.1035, -.0190], [.0985, -.0255], [-.0925, -.0258], [-.0982, -.0235], [-.1008, .0140]].map(([a, b]) => v.set(.462, 1.380, .036).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(n, .0062).toArray());
    return { pintu: R, letak: [.56, 1.11, .90], tengah: D, letakTengah: [.42, 1.37, .036] };
  },
};

// Avanza: bentuknya dibuat alat/avanza/ dari foto mobil aslinya. Angkanya dari nilai_bodi.json dan nilai_kabin.json yang ditulis alat itu
const AVANZA = {
  berkas: 'avanza', lawan: 'lawan-avanza', GANDAR: 1.3275, POROS: [1.3275, -1.3275], JEJAK: [.7025, .7075], MATA: [.035, 1.352, .335], SETIR: [.435, 1.014, .335], sumbuSetir: [-.9135455, .4067366],
  jarum: { letak: [[.79566, .97004, .3922], [.79566, .97004, .2778]], atas: [.42507, .90516], ukuran: [.048, .020] },  // laju di kiri, putaran di kanan
  // isi lampunya bergambar (alat/avanza/lampu.py); nyala = kuat cahayanya, karena terang tiap titiknya sudah ada di gambar
  bohlam: {}, lampu: 'avanza-lampu', nyala: { lamp_low: 2.4, lamp_turn: 3, lamp_tail: 1.6, lamp_brake: 2.4, lamp_reverse: .55, lens_red: .04 }, mundur: { pusat: '.6694, vLensa.y - 1.0354', geser: '0., 0.', besar: '.056, .056', kuat: .16 },
  rapat: { paint: .03, trim: .02, wheel: .03, chrome: .012, kabin: .07, gandar: .05, lens_clear: .03, lamp_low: .03, lamp_tail: .02 },  // cincin hidung, bilah kisi, dan hurufnya tipis: sel sebesar punya Ertiga merusaknya
  cat: { warna: [.0036, .0042, .0066], metalness: 0, roughness: .5, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: .02 },  // hitam kilap, sedikit kebiruan
  // bahan yang beda dari Ertiga: kaca depan gelap memantul tajam, mika belakang merah bening, isi lampu putih karena warnanya dari gambar. hangat = warna pantulan jalan di cat, kacaKasar = kasar terkecil pantulan kaca gelap
  bahan: { glass_clear: { warna: [.006, .009, .015], opacity: .955, roughness: .04, f0: 1.2 }, glass_tint: { warna: [.004, .006, .009], opacity: .97, f0: 1.2 }, lens_clear: { warna: [.12, .15, .20], opacity: .15, f0: 4 }, lens_red: { warna: [.16, .001, .002], opacity: .26, f0: 1.1 }, lamp_low: { warna: [.98, 1.06, 1.18], metalness: .70, roughness: .17 }, lamp_turn: { warna: [1, 1, 1], metalness: .45, roughness: .16 }, lamp_reverse: { warna: [1, 1, 1], metalness: .85, roughness: .10 }, lamp_tail: { warna: [1, 1, 1], metalness: .50, roughness: .20 }, lamp_brake: { warna: [1, 1, 1], metalness: .50, roughness: .20 }, lamp_fog: { warna: [1, 1, 1], metalness: 0, roughness: .30 }, lamp_stop3: { warna: [.16, .003, .004], metalness: .3 } },
  hangat: '1.03, 1.0, .95', kacaKasar: '.09',
  baret: false, debu: ' * .10', pelat: 'avanza', haluskan: false, kotak: [1.23, .92, 2.25, .94, 1.05],
  kaca: { tengah: ['kabin', [1.432, .020], (p, z, nomor, nx) => nomor === 10 && Math.abs(p.z - .020) <= .125 && Math.abs(p.y - 1.432) <= .035 && p.x >= .36 && p.x <= .48 && nx <= -.7], pintu: ['trim', [1.155, .884], (p, z, nomor, nx) => nomor === 48 && z >= .78 && z <= .985 && p.y >= 1.09 && p.y <= 1.22 && p.x >= .62 && p.x <= .71 && nx <= -.6] },
  cermin() {
    const R = [[.6425, 1.1608, .9762], [.6434, 1.1878, .9729], [.646, 1.2, .9628], [.6506, 1.2079, .9453], [.6579, 1.2123, .9169], [.6751, 1.2136, .8511], [.6824, 1.2098, .8227], [.687, 1.201, .8052], [.6896, 1.1863, .7951], [.6905, 1.1532, .7918], [.6896, 1.1205, .7951], [.687, 1.1065, .8052], [.6824, 1.0992, .8227], [.6751, 1.0977, .8511], [.6579, 1.1044, .9169], [.6506, 1.1111, .9453], [.646, 1.1204, .9628], [.6434, 1.1335, .9729]].map(([x, y, z]) => [x - .0035, 1.155 + (y - 1.155) * .96, .884 + (z - .884) * .96]);
    const D = [[.38556, 1.40175, -.08056], [.46141, 1.40175, .12169], [.46111, 1.43164, .12821], [.45738, 1.46053, .12534], [.38014, 1.46053, -.08066], [.38105, 1.43164, -.08527]];
    return { pintu: R, letak: [.60, 1.155, .90], tengah: D, letakTengah: [.39, 1.42, .020] };
  },
};
// Motor: bentuk dan bahannya di motor.js. MATA dan TUNDUK = letak mata pengendara dan sudut pandangnya ke bawah (rad); kap = kamera depan
const MOTOR = { berkas: 'motor', lawan: 'lawan-motor', pelat: 'motor', MATA: [.60, 1.40, 0], TUNDUK: -.33, kap: [1.5, 0, 1.12], kotak: [.6, .75, 1.1, .45, .9] };
export const RUPA = { ertiga: ERTIGA, avanza: AVANZA, motor: MOTOR }, rupaMobil = jenis => RUPA[rapikanJenis(jenis)];
