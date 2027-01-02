// Letak matahari yang dipakai map. Bawaannya pagi: di timur agak ke utara, bayangan jatuh ke barat.
// Game boleh memilih sore (matahari di barat, bayangan ke timur) lewat sore(), tapi HARUS sebelum modul grafis lain dimuat:
// arahnya ditanam ke teks shader waktu inti.js dibaca. Tingginya tetap 29 derajat, jadi panjang bayangan dan jangkauan
// peta bayangannya sama dengan pagi. Cahaya panggang (tampilan/panggang/) cuma cahaya lingkungan, jadi tidak ikut berubah.
//   import { sore } from './matahari.js'; sore();   sebelum import map lain
export const MATAHARI = { sore: false, dibaca: false };
export function sore() {
  if (MATAHARI.dibaca) console.warn('matahari sore dipilih sesudah inti.js dibaca: arahnya tetap pagi sampai halaman dimuat ulang');
  MATAHARI.sore = true;
}
