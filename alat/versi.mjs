// Memberi nomor versi ke gaya dan kode di index.html, supaya browser tidak memakai campuran berkas lama dan baru. Jalankan sebelum commit: node alat/versi.mjs
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), f = path.join(A, 'index.html'), isi = n => fs.readFileSync(path.join(A, n));
const kode = [...fs.readdirSync(path.join(A, 'js')).filter(n => n.endsWith('.js')).map(n => 'js/' + n), ...['maps/tult', 'maps/tult/grafis', 'maps/tult/panggang'].flatMap(d => fs.readdirSync(path.join(A, d)).filter(n => n.endsWith('.js')).map(n => d + '/' + n))];
const H = crypto.createHash('sha1'); for (const n of [...kode, 'gaya.css', 'maps/tult/jalur/mobil.bin']) H.update(isi(n)); const v = H.digest('hex').slice(0, 8);
const peta = { three: './lib/three.module.min.js', 'three/addons/': './lib/addons/' }; for (const n of kode) peta['./' + n] = `./${n}?v=${v}`;
let s = isi('index.html').toString(); s = s.replace(/<script type="importmap">.*?<\/script>/s, `<script type="importmap">${JSON.stringify({ imports: peta })}</script>`).replace(/gaya\.css(\?v=\w+)?"/, `gaya.css?v=${v}"`).replace(/js\/mulai\.js(\?v=\w+)?"><\/script>/, `js/mulai.js?v=${v}"></script>`); fs.writeFileSync(f, s); console.log(v);
