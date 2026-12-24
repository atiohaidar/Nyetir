// Pintu masuk: tanya dulu gambarnya, baru muat layar awal. Tidak mengimpor three.js.
import { mulaiDulu } from './pilihan.js';
import '../maps/tult/grafis/layar.js'; import '../maps/tult/grafis/pilihan.js'; import '../maps/tult/grafis/periksa.js'; import '../maps/tult/grafis/mutu.js'; // disebut di sini supaya diminta bersamaan, bukan berantai
mulaiDulu(async () => { document.getElementById('awal').hidden = false; await import('./utama.js'); }).catch(e => { console.error(e); document.getElementById('daftar').innerHTML = '<li>Belum bisa dibuka. Periksa internetnya, lalu muat ulang halaman ini.</li>'; document.getElementById('mulai').disabled = true; });
