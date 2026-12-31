// Pintu masuk: tanya dulu gambarnya, baru muat layar awal. Tidak mengimpor three.js.
import { mulaiDulu } from './pilihan.js';
import { pasangKuota } from './kuota.js'; pasangKuota(); // sebelum apa pun membuka sambungan
import '../maps/telyu/tampilan/grafis/layar.js'; import '../maps/telyu/tampilan/grafis/pilihan.js'; import '../maps/telyu/tampilan/grafis/periksa.js'; import '../maps/telyu/tampilan/grafis/mutu.js'; // disebut di sini supaya diminta bersamaan, bukan berantai
// tombol yang ditekan sebelum layar awalnya siap diingat (index.html), lalu ditekan sesudahnya
mulaiDulu(async () => { const A = document.getElementById('awal'); A.hidden = false; await import('./utama.js'); A.removeEventListener('click', window.ingatTekan); if (window.tadiTekan?.isConnected) window.tadiTekan.click(); }).catch(e => { console.error(e); const k = document.getElementById('kabarAwal'); k.textContent = 'Belum bisa dibuka. Periksa internetnya, lalu muat ulang halaman ini.'; k.hidden = false; document.querySelectorAll('#awal button').forEach(b => { b.disabled = true; }); });
