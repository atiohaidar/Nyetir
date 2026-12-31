// Yang berat di laptop menyusul hanya sesudah lancar, satu per satu, dan berhenti waktu gambarnya diturunkan (js/susul.js). Jalankan: node uji/susul.mjs
import { buatSusul, TENANG, SESUDAH_TURUN } from '../js/susul.js';
let gagal = 0; const cek = (n, ok, t = '') => { if (!ok) gagal++; console.log(ok ? 'lulus' : 'GAGAL', n, '|', t); }, napas = () => new Promise(f => setTimeout(f, 0));
const peta = (isi = ['foto tanah', 'cahaya ruang', 'pohon foto']) => { const M = { diminta: 0, dihentikan: 0, selesai: null, sisaBerat: [...isi], perkaya(ya = true) { if (!ya) { M.dihentikan++; M.selesai?.(null); return Promise.resolve(null); } M.diminta++; return new Promise(f => { M.selesai = v => { M.selesai = null; if (v !== null) M.sisaBerat.shift(); f(v); }; }); } }; return M; };
const jalan = (S, detik, dt, utuh = true) => { for (let t = 0; t < detik; t += dt) S.bingkai(dt, utuh); }, tanpa = { hemat: () => false };
{ const M = peta(), S = buatSusul(M, tanpa); jalan(S, TENANG - 1, 1 / 60); const dini = M.diminta; jalan(S, 2, 1 / 60); cek('menunggu lancar dulu', dini === 0 && M.diminta === 1, `diminta sesudah ${TENANG} detik`);
  jalan(S, 60, 1 / 60); cek('satu per satu', M.diminta === 1, 'selama yang pertama belum selesai tidak ada yang lain'); M.selesai('foto tanah'); await napas(); jalan(S, TENANG + 1, 1 / 60); cek('yang berikutnya sesudah tenang lagi', M.diminta === 2);
  S.bingkai(1 / 60, false); await napas(); cek('dihentikan waktu mutunya turun', M.dihentikan === 1 && M.sisaBerat.length === 2, `sisa ${M.sisaBerat}`); jalan(S, SESUDAH_TURUN - 2, 1 / 60); const n = M.diminta; jalan(S, 4, 1 / 60); cek('sesudah turun lebih sabar', n === 2 && M.diminta === 3); }
{ const M = peta(), S = buatSusul(M, tanpa); jalan(S, 120, 1 / 30); cek('30 gambar per detik: tidak pernah diminta', M.diminta === 0); }
{ const M = peta(), S = buatSusul(M, { hemat: () => true }); jalan(S, 120, 1 / 60); cek('hemat data: tidak pernah diminta', M.diminta === 0); }
{ const M = peta([]), S = buatSusul(M, tanpa); jalan(S, 120, 1 / 60); cek('HP, Ringan, dan Super: tidak ada yang diminta', M.diminta === 0); }
console.log(gagal ? gagal + ' gagal' : 'semua lulus'); process.exit(gagal ? 1 : 0);
