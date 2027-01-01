// Teknik badan dan kaki pengendara motor: dari keadaan motornya (gerak.js) ke sikap badan yang benar. Tanpa three.js, jadi bisa diuji sendiri. Digambar motor.js, keterangannya ditampilkan utama.js.
// Jalan raya: badan segaris motor, dua lutut menjepit tangki, kaki di pijakan. Rebah dalam: gaya sirkuit, pinggul bergeser ke dalam dan lutut dalam membuka. Belok pelan (putar balik): badannya ke sisi luar, motornya yang miring.
const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), lembut = q => { q = jepit(q, 0, 1); return q * q * (3 - 2 * q); };
export const DIAM = { geser: 0, miring: 0, tunduk: 0, tengok: 0, bukaKiri: 0, bukaKanan: 0, turunKiri: 0, turunKanan: 0, ujungKiri: 0, ujungKanan: 0 };
export const KATA = {
  berhenti: 'Berhenti: kaki kiri turun, kaki kanan tetap di rem belakang', mundur: 'Mundur: dua kaki menapak bergantian mendorong motornya', rem: 'Mengerem: lutut menjepit tangki, badan tegak, lengan tetap lentur',
  pelan: 'Belok pelan: badan ke sisi luar, motornya yang miring, lihat ke arah tujuan', tikungan: 'Menikung: lihat ke ujung tikungan, dua lutut menjepit tangki', dalam: 'Tikungan dalam, gaya sirkuit: badan dan lutut dalam membuka, lutut luar menahan di tangki',
};
// geser = pinggul ke kiri (m), miring = badan rebah ke kiri dibanding motornya (rad), tunduk = badan ke depan (rad), tengok = kepala ke kiri (rad), buka = lutut menjauhi tangki (rad), turun = kaki menapak di tanah (0 sampai 1), ujung = ujung sepatu turun (rad): kanan rem belakang, kiri gigi
export function sikap(m, jarak = 0) {
  const o = { ...DIAM, teknik: null }; if (m.jatuh > 0) return o;
  const v = Math.abs(m.v), r = m.rebah || 0, a = Math.abs(r), ke = Math.sign(r), dalam = lembut((a - .38) / .28), rem = m.gigi !== 'P' && m.v > .8 ? lembut((m.rem - 1.5) / 3) : 0, belok = m.v > .7 ? m.delta || 0 : 0, pelan = lembut((Math.abs(belok) - .1) / .15) * (1 - lembut((v - 5) / 2.5)) * (1 - dalam), k = Math.sign(belok);
  o.geser = .085 * dalam * ke - .06 * pelan * k; o.miring = .2 * dalam * ke - .2 * pelan * k; o.tengok = jepit(1.6 * r * lembut(a / .2) * (1 - pelan) + 1.5 * belok * pelan, -.75, .75);
  const buka = .95 * dalam, jepitan = -.07 * Math.max(lembut(a / .3), rem, pelan); o.bukaKiri = ke > 0 && buka ? buka : jepitan; o.bukaKanan = ke < 0 && buka ? buka : jepitan;
  o.tunduk = .1 * lembut(((m.a || 0) - 2.5) / 3) - .09 * rem + .06 * dalam - .16 * lembut((m.jungkit || 0) / .3);
  o.ujungKanan = .22 * Math.max(rem, m.tuas || 0); o.ujungKiri = m.tPindah > 0 && v > 1 ? -.22 : 0;
  if (v < .45 && m.gigi !== 'R' && !(m.gas > .3)) { o.turunKiri = 1; o.ujungKanan = .16; o.teknik = 'berhenti'; }
  else if (m.gigi === 'R' && m.v < .3) { const f = Math.sin(jarak * 5); o.turunKiri = .8 + .2 * f; o.turunKanan = .8 - .2 * f; o.teknik = m.v < -.2 ? 'mundur' : null; }
  else if (dalam > .5) o.teknik = 'dalam'; else if (rem > .6 && v > 3) o.teknik = 'rem'; else if (pelan > .6) o.teknik = 'pelan'; else if (a > .2 && v > 6) o.teknik = 'tikungan';
  return o;
}
// keterangan di layar: tiap teknik sekali saja, sesudah ditahan sebentar, dan berjarak supaya sempat dibaca
export function buatPelatih() { const sudah = new Set(); let kini = null, lama = 0, jeda = 0; return (m, dt) => { jeda -= dt; const t = sikap(m).teknik; if (t !== kini) { kini = t; lama = 0; } lama += dt; if (!t || sudah.has(t) || jeda > 0 || lama < .35 || t === 'berhenti' && !m.pernahJalan) { if (Math.abs(m.v) > 3) m.pernahJalan = true; return null; } sudah.add(t); jeda = 5; return KATA[t]; }; }
