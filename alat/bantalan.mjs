// Membuat maps/telyu/data/lereng/bantalan.js (tapak gedung yang harus datar, dipakai perkakas/lereng.js) dari denah gedung OpenStreetMap di koordinat denah.
//   node alat/bantalan.mjs denah.json        isi denah.json: [{ id, t: { building, name }, p: [[x, z], ...] }, ...]
// Gedung yang berdempetan diberi nomor grup yang sama: setinggi, supaya tidak ada undakan di sambungannya
import fs from 'node:fs'; import { NOL } from '../maps/telyu/perkakas/lereng.js';
const LUAS = 90, X = [-900, 110], Z = [-240, 560], DEMPET = 2, luas = P => Math.abs(P.reduce((s, [x, z], i) => { const [u, v] = P[(i + 1) % P.length]; return s + x * v - u * z; }, 0)) / 2;
const dalam = (P, x, z) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[j][1] > z) !== (P[i][1] > z) && x < P[j][0] + (z - P[j][1]) / (P[i][1] - P[j][1]) * (P[i][0] - P[j][0])) k = !k; return k; };
const keRuas = ([x, z], [a, b], [c, d]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - u * t, z - b - v * t); };
const jarak = (P, Q) => { let d = 1e9; for (const [A, B] of [[P, Q], [Q, P]]) for (const p of A) { if (dalam(B, ...p)) return 0; for (let i = 0; i < B.length; i++) d = Math.min(d, keRuas(p, B[i], B[(i + 1) % B.length])); } return d; };
const diNol = P => NOL.some(n => P.every(p => dalam(n.denah, ...p)));
let L = JSON.parse(fs.readFileSync(process.argv[2])).filter(q => q.t.building && q.t.building !== 'no').map(q => ({ nama: q.t.name || 'osm ' + q.id, P: q.p.at(-1)[0] === q.p[0][0] && q.p.at(-1)[1] === q.p[0][1] ? q.p.slice(0, -1) : q.p })).filter(q => luas(q.P) > LUAS && q.P.every(([x, z]) => x > X[0] && x < X[1] && z > Z[0] && z < Z[1]) && !diNol(q.P));
L.forEach((q, i) => { q.g = i; }); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) if (L[i].g !== L[j].g && jarak(L[i].P, L[j].P) < DEMPET) { const a = L[i].g, b = L[j].g; L.forEach(q => { if (q.g === a) q.g = b; }); }
const ramai = q => L.filter(o => o.g === q.g).length > 1;
const TUJUAN = new URL('../maps/telyu/data/lereng/bantalan.js', import.meta.url), tangan = fs.existsSync(TUJUAN) && /const TANGAN = \[[\s\S]*?\n?\];\n(?=\nexport)/.exec(fs.readFileSync(TUJUAN, 'utf8'))?.[0].trim() || 'const TANGAN = [];'; // yang ditulis tangan tidak ikut terhapus
fs.writeFileSync(TUJUAN, `// Dibuat alat/bantalan.mjs dari denah gedung © kontributor OpenStreetMap. Tapak gedung yang tanahnya datar (perkakas/lereng.js); tapak yang diatur dengan tangan ditulis di TANGAN\n${tangan}\n\nexport const TAPAK = [...TANGAN,\n${L.map(q => `  { nama: ${JSON.stringify(q.nama)}, denah: ${JSON.stringify(q.P.map(p => p.map(v => +v.toFixed(1))))}${ramai(q) ? `, grup: ${q.g}` : ''} },`).join('\n')}\n];\n`);
console.log(L.length, 'tapak; terbesar', L.map(q => [Math.round(luas(q.P)), q.nama]).sort((a, b) => b[0] - a[0]).slice(0, 8));
