// Memadatkan bentuk Avanza untuk permainan. Jalankan sesudah bodi.py, kabin.py, dan roda.py menulis ke folder yang sama: node alat/avanza/berkas.mjs <folder>
// Hasilnya mobil/avanza-ringan.bin (dengan "bayang", bentuk kasar untuk bayangan) dan mobil/avanza-lengkap.bin. Sesudahnya: node alat/lawan.mjs avanza
import path from 'node:path'; import { tulis, bacaGlb, bayang } from '../berkas-mobil.mjs';
const dari = process.argv[2]; if (!dari) { console.error('node alat/avanza/berkas.mjs <folder berisi bodi_*.glb, kabin_*.glb, roda_*.glb>'); process.exit(1); }
for (const mutu of ['ringan', 'lengkap']) { const D = ['bodi', 'kabin', 'roda'].flatMap(n => bacaGlb(path.join(dari, `${n}_${mutu}.glb`))); tulis(mutu === 'ringan' ? [...D, bayang(D)] : D, `avanza-${mutu}.bin`); }
