// Mengambil peta kampus dari maps-telyu, patokannya. Satu perintah untuk semuanya:
//
//   node alat/ambil-peta.mjs                              dari folder ../maps-telyu kalau ada, kalau tidak dari GitHub (cabang main)
//   node alat/ambil-peta.mjs ../maps-telyu --cabang coba   dari folder atau alamat git lain, cabang lain
//
//   --periksa      dihitung dan dites saja, tidak dipasang        --paksa       hitung ulang dan tes semuanya walaupun tidak ada yang berubah
//   --serentak 2   banyaknya tes yang jalan bersamaan             --simpan      folder sementaranya tidak dihapus
//
// Yang diambil hanya isi commit; perubahan yang belum di-commit tidak ikut. maps/telyu/ jadi sama persis dengan patokan, kecuali peta tabrakan milik game (MILIK).
// Semuanya dikerjakan di salinan sementara. Yang asli baru diganti kalau semua tes lolos. Repo maps-telyu hanya dibaca. Asalnya dicatat di maps/asal.json.
// Butuh Node 22.15 ke atas, git, tar, dan: npm i --no-save @napi-rs/canvas (ditambah playwright supaya gamenya ikut dibuka di browser)
import crypto from 'node:crypto'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';

const GAME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ALAMAT = 'https://github.com/Masjid-Syamsul-Ulum/maps-telyu', PETA = 'maps/telyu', JALUR = 'data/jalur', CATATAN = 'maps/asal.json';
const MILIK = ['mobil.bin', 'mobil.json', 'mobil'].map(f => `${JALUR}/${f}`);                                      // di dalam maps/telyu/, tidak pernah diambil dari patokan
const HASIL = ['js/sirkuit.js', 'js/rute-patroli.js', 'js/peta-patroli.js', 'index.html', CATATAN];                    // di luar maps/telyu/, ikut dipasang
const HITUNG = ['mobil', 'ubin', 'benda', 'hp', 'sirkuit', 'patroli', 'peta-patroli'], ALAT = ['petak', 'lantai', ...HITUNG].map(f => `alat/${f}.mjs`);

const arg = process.argv.slice(2), nilai = n => { const i = arg.indexOf(n); return i < 0 ? null : arg.splice(i, 2)[1]; }, ada = n => { const i = arg.indexOf(n); return i >= 0 && !!arg.splice(i, 1); };
const cabang = nilai('--cabang'), serentak = Math.max(1, +(nilai('--serentak') || 2)), periksa = ada('--periksa'), paksa = ada('--paksa'), simpan = ada('--simpan');
if (arg.length > 1 || arg[0]?.startsWith('-')) { console.error('Tidak dikenal: ' + arg.join(' ') + '\nnode alat/ambil-peta.mjs [folder atau alamat maps-telyu] [--cabang x] [--periksa] [--paksa] [--serentak n] [--simpan]'); process.exit(2); }
const mulai = Date.now(), lama = t => { const s = Math.round((Date.now() - t) / 1000); return s < 60 ? `${s} detik` : `${Math.floor(s / 60)} menit ${s % 60} detik`; }, tulis = (...a) => console.log(...a), judul = t => tulis(`\n${t}`);

const KERJA = fs.mkdtempSync(path.join(os.tmpdir(), 'nyetir-peta-')), salinan = path.join(KERJA, 'game'), patokan = path.join(KERJA, 'patokan'); let sedang = null;
const bersih = () => { if (!simpan) fs.rmSync(KERJA, { recursive: true, force: true }); }; for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { sedang?.forEach(c => c.kill()); bersih(); process.exit(130); });
class Batal extends Error {}
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const jalankan = (berkas, isi = [], { di = salinan, batas = 900 } = {}) => new Promise(f => { let o = ''; const c = spawn(process.execPath, [berkas, ...isi], { cwd: di, timeout: batas * 1000 }); (sedang ||= new Set()).add(c); for (const s of [c.stdout, c.stderr]) s.on('data', d => { o += d; }); c.on('close', (k, sinyal) => { sedang.delete(c); f({ kode: k ?? 1, isi: o + (sinyal ? `\ndihentikan (${sinyal}), batasnya ${batas} detik` : '') }); }); });
const semua = (d, awal = '') => fs.readdirSync(path.join(d, awal), { withFileTypes: true }).flatMap(e => e.isDirectory() ? semua(d, awal + e.name + '/') : [awal + e.name]).sort(), milik = f => MILIK.some(m => f === m || f.startsWith(m + '/'));
const sidikBerkas = (akar, daftar) => { const h = crypto.createHash('sha1'); for (const f of daftar) h.update(f + '\0').update(fs.readFileSync(path.join(akar, f))).update('\0'); return h.digest('hex').slice(0, 16); };
const MB = v => (v / 1e6).toFixed(2).replace('.', ',') + ' MB', persen = (a, b) => { const p = (b / a - 1) * 100; return `${p >= 0 ? '+' : ''}${p.toFixed(1).replace('.', ',')}%`; };

// ---------- 1. isi maps/telyu/ dari patokan
function ambil() {
  const dekat = path.resolve(GAME, '../maps-telyu'), asal = arg[0] || (fs.existsSync(path.join(dekat, PETA)) ? dekat : ALAMAT); fs.mkdirSync(patokan); let repo = asal, ref = 'HEAD', kotor = false;
  if (fs.existsSync(asal)) {
    repo = path.resolve(asal); if (cabang) { ref = [cabang, `origin/${cabang}`].find(r => { try { git('-C', repo, 'rev-parse', '--verify', '--quiet', r + '^{commit}'); return true; } catch { return false; } }); if (!ref) throw new Batal(`cabang ${cabang} tidak ada di ${repo}`); }
    else kotor = !!git('-C', repo, 'status', '--porcelain', '--', PETA);
  } else { repo = path.join(KERJA, 'klon'); git('clone', '--quiet', '--depth', '1', '--single-branch', ...(cabang ? ['--branch', cabang] : []), '--', asal, repo); }
  const [commit, tanggal, pesan] = git('-C', repo, 'log', '-1', '--format=%H%n%cI%n%s', ref).split('\n'), tar = path.join(KERJA, 'peta.tar'); git('-C', repo, 'archive', '--format=tar', '-o', tar, commit, PETA); execFileSync('tar', ['-xf', tar, '-C', patokan]); fs.rmSync(tar);
  if (!fs.existsSync(path.join(patokan, PETA, 'index.js'))) throw new Batal(`${asal} bukan maps-telyu: ${PETA}/index.js tidak ada`); for (const m of MILIK) fs.rmSync(path.join(patokan, PETA, m), { recursive: true, force: true });
  tulis(`Patokan: ${commit.slice(0, 7)} "${pesan}" (${tanggal.slice(0, 10)})`); if (kotor) tulis('Perhatian: di foldernya ada perubahan peta yang belum di-commit. Itu tidak ikut diambil.');
  return { commit, tanggal, cabang: cabang || (ref === 'HEAD' ? git('-C', repo, 'rev-parse', '--abbrev-ref', 'HEAD') : ref) };
}

async function kerja() {
  judul('1. Mengambil peta'); const asal = ambil(), catatan = fs.existsSync(path.join(GAME, CATATAN)) ? JSON.parse(fs.readFileSync(path.join(GAME, CATATAN))) : null;
  const baru = semua(path.join(patokan, PETA)), dulu = semua(path.join(GAME, PETA)).filter(f => !milik(f)), sama = new Set(dulu.filter(f => fs.existsSync(path.join(patokan, PETA, f)) && fs.readFileSync(path.join(GAME, PETA, f)).equals(fs.readFileSync(path.join(patokan, PETA, f))))), punya = new Set(dulu), masih = new Set(baru);
  const tambah = baru.filter(f => !punya.has(f)), ubah = dulu.filter(f => masih.has(f) && !sama.has(f)), hapus = dulu.filter(f => !masih.has(f)), alat = sidikBerkas(GAME, ALAT);
  tulis(`Berkas: ${tambah.length} baru, ${ubah.length} berubah, ${hapus.length} dihapus, ${sama.size} tetap`); const jenis = {}; for (const f of [...tambah, ...ubah, ...hapus]) { const k = f.split('/').slice(0, 2).join('/'); jenis[k] = (jenis[k] || 0) + 1; } if (Object.keys(jenis).length) tulis('  ' + Object.entries(jenis).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ${n}`).join(', '));
  if (!tambah.length && !ubah.length && !hapus.length && catatan?.commit === asal.commit && catatan.alat === alat && !paksa) return tulis('\nPeta di game sudah sama dengan patokan. Tidak ada yang dikerjakan.');

  // salinan game dengan peta barunya
  fs.mkdirSync(salinan); for (const f of fs.readdirSync(GAME)) if (!['.git', 'node_modules', 'maps'].includes(f)) fs.cpSync(path.join(GAME, f), path.join(salinan, f), { recursive: true });
  const pustaka = path.join(GAME, 'node_modules'); if (fs.existsSync(pustaka)) fs.symlinkSync(fs.realpathSync(pustaka), path.join(salinan, 'node_modules')); fs.mkdirSync(path.join(salinan, 'maps')); fs.renameSync(path.join(patokan, PETA), path.join(salinan, PETA));
  for (const m of MILIK) if (fs.existsSync(path.join(GAME, PETA, m))) fs.cpSync(path.join(GAME, PETA, m), path.join(salinan, PETA, m), { recursive: true });

  judul('2. Yang berubah'); const sidik = async akar => { const o = {}; for (const n of ['laptop', 'hp']) { const r = await jalankan(path.join(akar, 'alat/sidik-peta.mjs'), [n], { di: akar }); if (r.kode) throw new Batal(`peta tidak bisa dibangun (${n}):\n${r.isi.slice(-1500)}`); o[n] = JSON.parse(r.isi.trim().split('\n').at(-1)); } return o; };
  const kini = await sidik(salinan), tersimpan = catatan && catatan.berkas === sidikBerkas(path.join(GAME, PETA), dulu) && catatan.sidik; let lalu = tersimpan || null; if (!lalu) try { lalu = await sidik(GAME); } catch (e) { tulis('Peta yang lama tidak bisa dibaca, jadi semuanya dihitung ulang.'); }
  const beda = k => !lalu || ['laptop', 'hp'].some(n => lalu[n][k] !== kini[n][k]), sebab = [beda('padat') && 'bentuk atau letak benda yang bisa ditabrak', beda('jalan') && 'garis jalan, parkir, atau basemen', beda('lereng') && 'tanjakan', (!catatan || catatan.alat !== alat) && 'alat hitungnya (atau belum pernah dicatat)', paksa && 'diminta (--paksa)'].filter(Boolean), hitung = sebab.length > 0;
  tulis(hitung ? 'Peta tabrakan dihitung ulang karena berubah: ' + sebab.join('; ') : 'Hanya warna, tekstur, atau benda yang tidak bisa ditabrak. Peta tabrakan, balapan, dan patroli tidak dihitung ulang.');
  if (lalu) { tulis('Beban seluruh peta (tanpa bagian berat Tinggi dan Ultra):'); for (const [n, nama] of [['hp', 'HP'], ['laptop', 'laptop']]) { const a = lalu[n], b = kini[n]; tulis(`  ${nama}: segitiga ${(a.segitiga / 1e6).toFixed(2)} -> ${(b.segitiga / 1e6).toFixed(2)} juta (${persen(a.segitiga, b.segitiga)}), memori bentuk ${MB(a.bita)} -> ${MB(b.bita)} (${persen(a.bita, b.bita)}), unduhan ${MB(a.unduhan)} -> ${MB(b.unduhan)} (${persen(a.unduhan, b.unduhan)})`); for (const [k, v] of [['segitiga', 'segitiganya'], ['bita', 'memorinya'], ['unduhan', 'unduhannya']]) if (n === 'hp' && b[k] > a[k] * 1.03) tulis(`  PERHATIAN: di HP ${v} naik lebih dari 3%`); } }

  if (hitung) {
    judul('3. Menghitung ulang'); for (const a of HITUNG) { const t = Date.now(), r = await jalankan(`alat/${a}.mjs`); if (r.kode) throw new Batal(`alat/${a}.mjs gagal:\n${r.isi.slice(-2000)}`); tulis(`  ${a}: ${lama(t)}`); for (const b of r.isi.split('\n')) if (/PERINGATAN|terhalang: \S/.test(b)) tulis('    ' + b.slice(0, 300)); }
    judul('4. Yang bergeser di permainan'); const r = await jalankan('alat/geser.mjs', [GAME, salinan]); tulis(r.kode ? 'Tidak bisa dibandingkan: ' + r.isi.slice(-500) : r.isi.trim().split('\n').map(b => '  ' + b).join('\n'));
  }
  const isi = semua(path.join(salinan, PETA)).filter(f => !milik(f)); fs.writeFileSync(path.join(salinan, CATATAN), JSON.stringify({ '//': 'Ditulis alat/ambil-peta.mjs, jangan diubah dengan tangan', dari: ALAMAT, ...asal, berkas: sidikBerkas(path.join(salinan, PETA), isi), alat, sidik: kini }, null, 2) + '\n');
  { const r = await jalankan('alat/versi.mjs'); if (r.kode) throw new Batal('alat/versi.mjs gagal:\n' + r.isi.slice(-1500)); }

  judul('5. Tes'); const daftar = fs.readFileSync(path.join(salinan, 'uji/daftar.txt'), 'utf8').split('\n').map(b => b.trim()).filter(b => b && !b.startsWith('#')).map(b => { const w = b.split(/\s+/), peta = w.at(-1) === 'peta'; if (peta) w.pop(); return { w, peta }; }).filter(t => hitung || t.peta), antre = [...daftar], rusak = [];
  await Promise.all(Array.from({ length: serentak }, async () => { for (let t; (t = antre.shift());) { const t0 = Date.now(), r = await jalankan(`uji/${t.w[0]}`, t.w.slice(1)), akhir = r.isi.trim().split('\n').at(-1) || ''; tulis(`  ${r.kode ? 'GAGAL' : /^dilewati/.test(akhir) ? 'LEWAT' : 'lolos'} ${t.w.join(' ')} (${lama(t0)})${/^dilewati/.test(akhir) ? ' ' + akhir : ''}`); if (r.kode) { rusak.push(t); const G = r.isi.split('\n').filter(b => /GAGAL|Error|gagal/.test(b)); tulis((G.length ? G : r.isi.trim().split('\n')).slice(-8).map(b => '      ' + b.slice(0, 400)).join('\n')); } } }));
  if (rusak.length) throw new Batal(`${rusak.length} dari ${daftar.length} tes gagal: ${rusak.map(t => t.w.join(' ')).join(', ')}`);
  if (periksa) return tulis(`\nSemua lolos, ${lama(mulai)}. Tidak dipasang karena --periksa.`);

  judul('6. Memasang'); // disalin dulu ke sebelahnya, lalu ditukar: kalau terputus di tengah menyalin, peta lamanya utuh
  const tujuan = path.join(GAME, PETA), siap = tujuan + '.baru', cadangan = tujuan + '.lama', luar = HASIL.filter(f => fs.existsSync(path.join(salinan, f))), asli = new Map(luar.map(f => [f, fs.existsSync(path.join(GAME, f)) ? fs.readFileSync(path.join(GAME, f)) : null])); fs.rmSync(siap, { recursive: true, force: true }); fs.rmSync(cadangan, { recursive: true, force: true }); fs.cpSync(path.join(salinan, PETA), siap, { recursive: true });
  try { fs.renameSync(tujuan, cadangan); fs.renameSync(siap, tujuan); for (const f of luar) fs.copyFileSync(path.join(salinan, f), path.join(GAME, f)); }
  catch (e) { if (fs.existsSync(cadangan)) { fs.rmSync(tujuan, { recursive: true, force: true }); fs.renameSync(cadangan, tujuan); } for (const [f, b] of asli) b ? fs.writeFileSync(path.join(GAME, f), b) : fs.rmSync(path.join(GAME, f), { force: true }); throw e; }
  fs.rmSync(cadangan, { recursive: true, force: true }); tulis(`Selesai dalam ${lama(mulai)}. Peta di game sekarang maps-telyu ${asal.commit.slice(0, 7)}. Belum di-commit.`); if (ubah.length || tambah.length) tulis('Kalau warnanya jelas berubah, perbarui gambar contoh mutu: node alat/pratinjau.mjs');
}
kerja().catch(e => { console.error(`\nTIDAK DIPASANG. Peta lama tidak berubah.\n${e instanceof Batal ? e.message : e.stderr?.toString() || e.stack}`); process.exitCode = 1; }).finally(bersih);
