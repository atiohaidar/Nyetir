// Studio film dari terminal, untuk AI dan orang. Panduan naskahnya: film/PANDUAN.md
//   node alat/film.mjs periksa naskah.json
//   node alat/film.mjs lihat   naskah.json [--keluar hasil] [--shot 1.0] [--gambar 6]
//   node alat/film.mjs pratinjau naskah.json [--keluar hasil] [--shot 1.0]      video cepat untuk menilai
//   node alat/film.mjs ekspor  naskah.json [--keluar hasil] [--shot 1.0] [--ukuran 0.5] [--mutu super|ringan|tinggi|ultra]      versi bagus
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), opsi = {}, sisa = []; for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) opsi[a.slice(2)] = process.argv[++i]; else sisa.push(a); }
const [perintah, berkas] = sisa, cara = 'Pakai: node alat/film.mjs periksa|lihat|pratinjau|ekspor naskah.json [--keluar map] [--shot 1.0] [--gambar 6] [--ukuran 0.5] [--mutu super|ringan|tinggi|ultra]. Panduan naskah: film/PANDUAN.md';
const keluar = (kode, pesan) => { console.error(pesan); process.exit(kode); };

// kampus tanpa gambar: jalan, tembok, benda, dan mobil parkirnya saja
export async function muatKampus() {
  const { Tabrakan } = await import('../js/tabrak.js'), { luaskan } = await import('../js/peta-luas.js'), { pasangBenda } = await import('../js/benda.js'), { PARKED } = await import('../maps/telyu/benda/mobil.js'), { siapkanJalan } = await import('../js/film/jalan.js');
  const p = f => path.join(A, 'maps/telyu/data/jalur', f), buka = f => new Uint8Array(zlib.inflateSync(fs.readFileSync(p(f)))), J = f => JSON.parse(fs.readFileSync(p(f))), K = new Tabrakan(J('mobil.json'), buka('mobil.bin')); pasangBenda(K, J('mobil/benda.json')); luaskan(K, J('mobil/daftar.json'), async n => buka(`mobil/${n}.bin`)); await K.luas.siap(-400, 220, 1000);
  const parkir = PARKED.map(m => ({ x: m.x - 11.85, y: 4.6 - m.z, t: m.angle - Math.PI / 2, panjang: m.length, lebar: m.width, tipe: m.type })); K.pasang(parkir); siapkanJalan(K); return { K, parkir };
}
export async function periksaFilm(isi, { K, parkir }) { const { bacaNaskah } = await import('../js/film/naskah.js'), { hitungAdegan, laporan } = await import('../js/film/periksa.js'), T = bacaNaskah(isi), H = T.naskah && T.naskah.adegan.map(a => hitungAdegan({ K, parkir, naskah: T.naskah, adegan: a })); return { ...laporan(T, H), H, T }; }

async function utama() {
  if (!['periksa', 'lihat', 'pratinjau', 'ekspor'].includes(perintah) || !berkas) keluar(2, cara); if (!fs.existsSync(berkas)) keluar(2, `Naskah ${berkas} tidak ada.`); const isi = fs.readFileSync(berkas, 'utf8');
  const L = await periksaFilm(isi, await muatKampus()); if (perintah === 'periksa' || !L.bisa) { console.log(L.teks); process.exit(L.bisa ? 0 : 1); }
  let playwright; try { playwright = createRequire(import.meta.url)('playwright'); } catch { try { playwright = createRequire(path.join(process.cwd(), 'x.js'))('playwright'); } catch { keluar(3, 'Playwright belum terpasang: npm i playwright && npx playwright install chromium. Atau pakai halaman film.html langsung di browser.'); } }
  const map = opsi.keluar || 'hasil-film'; fs.mkdirSync(map, { recursive: true }); const port = 8900 + process.pid % 900, s = spawn(process.execPath, [path.join(A, 'server.js'), port], { stdio: 'ignore' }), nama = path.basename(berkas).replace(/\.json$/, ''); let b = null, tik = null;
  try {
    await new Promise(r => setTimeout(r, 700)); const lunak = process.platform === 'linux' && !fs.existsSync('/dev/dri'), args = lunak ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu']; b = await playwright.chromium.launch({ args }).catch(() => playwright.chromium.launch({ args, channel: 'chrome' })); const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => console.error('galat halaman:', e.message));
    await p.goto(`http://localhost:${port}/film.html${opsi.mutu ? '?mutu=' + opsi.mutu : ''}`); await p.waitForFunction(() => window.FILM && document.body.dataset.status === 'siap', null, { timeout: 60000 }); let tadi = ''; tik = setInterval(async () => { const k = await p.textContent('#status').catch(() => ''); if (k && k !== tadi) console.error(tadi = k); }, 10000); const shot = opsi.shot ?? null;
    if (perintah === 'lihat') { const R = await p.evaluate(([n, o]) => FILM.lihat(n, o), [isi, { shot, gambar: +(opsi.gambar || 3) }]); const f = R.lembar.map((u, i) => { const g = path.join(map, `${nama}${shot != null ? '-' + shot : ''}-lembar${i + 1}.jpg`); fs.writeFileSync(g, Buffer.from(u.slice(u.indexOf(',') + 1), 'base64')); return g; }); console.log(R.teks + '\n\nGAMBAR (buka dan lihat):\n' + f.join('\n')); }
    else { const V = await p.evaluate(([c, n, o]) => FILM[c](n, o), [perintah, isi, { shot, ...(opsi.ukuran && { ukuran: +opsi.ukuran }) }]); const g = path.join(map, `${nama}${shot != null ? '-' + shot : ''}${perintah === 'pratinjau' ? '-pratinjau' : ''}.mp4`); fs.writeFileSync(g, Buffer.from(await p.evaluate(() => FILM.ambilVideo()), 'base64')); console.log(`VIDEO: ${g}\n${V.w}x${V.h}, ${V.detik.toFixed(1)} detik, mutu ${V.mutu}, ${(V.byte / 1e6).toFixed(1)} MB, ${V.kode}${V.suara ? '' : ', tanpa suara'}${V.dikecilkan ? '\nKomputer ini tidak punya kartu grafis, jadi setengah ukuran dan mutunya ${V.mutu}. Versi Ultra penuh: jalankan di komputer yang punya kartu grafis, atau paksa dengan --mutu ultra --ukuran 1 (bisa berjam-jam).' : ''}`); }
  } catch (e) { console.error('GAGAL: ' + e.message.replace(/^page\.evaluate: (Error: )?/, '').split('\n')[0]); process.exitCode = 1; } finally { clearInterval(tik); await b?.close(); s.kill(); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await utama();
