// Lemari film: semua film yang pernah dibuat di browser ini, riwayat tiap film, dan video terakhirnya. Disimpan di IndexedDB, tidak dikirim ke mana pun. Tanpa three.js.
const VERSI = 40, LEMARI = 'nyetir-film';
const judulDari = teks => { try { return String(JSON.parse(teks).judul || '').trim(); } catch { return /"judul"\s*:\s*"([^"]{1,80})"/.exec(teks)?.[1].trim() || ''; } };
const ikat = r => new Promise((ya, tidak) => { r.onsuccess = () => ya(r.result); r.onerror = () => tidak(r.error); });
// mode privat atau penyimpanan dimatikan: tetap jalan, tapi hanya selama halamannya terbuka
function buatGudang() {
  const ingat = { proyek: new Map(), video: new Map() }; let db = null, tetap = true; const buka = () => db ||= (async () => { const r = indexedDB.open(LEMARI, 1); r.onupgradeneeded = () => { r.result.createObjectStore('proyek', { keyPath: 'id' }); r.result.createObjectStore('video', { keyPath: 'id' }); }; return ikat(r); })();
  const pakai = async (rak, cara, f, cadangan) => { if (tetap) try { const t = (await buka()).transaction(rak, cara), selesai = new Promise((ya, tidak) => { t.oncomplete = ya; t.onabort = () => tidak(t.error); }), h = await ikat(f(t.objectStore(rak))); await selesai; return h; } catch (e) { if (e?.name === 'QuotaExceededError') throw e; console.warn('lemari film:', e); tetap = false; } return cadangan(ingat[rak]); };
  return { get tetap() { return tetap; }, semua: rak => pakai(rak, 'readonly', s => s.getAll(), m => [...m.values()]), ambil: (rak, id) => pakai(rak, 'readonly', s => s.get(id), m => m.get(id)), taruh: (rak, v) => pakai(rak, 'readwrite', s => s.put(v), m => { m.set(v.id, v); }), buang: (rak, id) => pakai(rak, 'readwrite', s => s.delete(id), m => { m.delete(id); }) };
}
export function buatLemari() {
  const G = buatGudang(); let antre = Promise.resolve(); const giliran = f => { const p = antre.then(f); antre = p.catch(() => {}); return p; }; // satu per satu, supaya simpanan yang lama tidak menimpa yang baru
  const baru = (naskah, kenapa = 'dibuat') => { const t = Date.now(); return { id: `${t.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`, nama: judulDari(naskah) || 'Film tanpa judul', dibuat: t, ubah: t, naskah, gambar: null, versi: [{ t, kenapa, naskah }] }; };
  const catat = (p, naskah, kenapa) => { if (p.versi.at(-1)?.naskah !== naskah) p.versi = [...p.versi, { t: Date.now(), kenapa, naskah }].slice(-VERSI); };
  return {
    gudang: G, selesai: () => antre,
    daftar: () => giliran(async () => (await G.semua('proyek')).sort((a, b) => b.ubah - a.ubah)), ambil: id => giliran(() => G.ambil('proyek', id)),
    // naskah yang sama persis dengan film yang sudah ada tidak dibuatkan film kembar
    buat: (naskah, { kembar = false } = {}) => giliran(async () => { const ada = !kembar && (await G.semua('proyek')).find(p => p.naskah === naskah); if (ada) return ada; const p = baru(naskah); await G.taruh('proyek', p); return p; }),
    // kenapa = ada: naskahnya juga masuk riwayat. Tanpa itu hanya simpanan otomatis sambil mengetik
    simpan: (id, naskah, kenapa = null) => giliran(async () => { const p = await G.ambil('proyek', id); if (!p) return null; if (p.naskah !== naskah) { p.naskah = naskah; p.ubah = Date.now(); p.nama = judulDari(naskah) || p.nama; } if (kenapa) catat(p, naskah, kenapa); await G.taruh('proyek', p); return p; }),
    sampul: (id, gambar) => giliran(async () => { const p = await G.ambil('proyek', id); if (p) { p.gambar = gambar; await G.taruh('proyek', p); } }),
    // kembali ke versi lama: yang sekarang dicatat dulu, jadi selalu bisa dibatalkan
    kembali: (id, no) => giliran(async () => { const p = await G.ambil('proyek', id), v = p?.versi[no]; if (!v) throw Error(`versi ${no} tidak ada; yang ada 0 sampai ${(p?.versi.length || 0) - 1}`); catat(p, p.naskah, 'sebelum kembali'); catat(p, v.naskah, 'kembali ke versi lama'); p.naskah = v.naskah; p.ubah = Date.now(); p.nama = judulDari(v.naskah) || p.nama; await G.taruh('proyek', p); return p; }),
    hapus: id => giliran(async () => { await G.buang('proyek', id); await G.buang('video', id); }),
    video: id => giliran(() => G.ambil('video', id)), simpanVideo: (id, v) => giliran(() => G.taruh('video', { id, ...v })),
  };
}
// ringkasan bedanya dua naskah, untuk daftar riwayat: "0.1.kamera, raka.warna"
export function beda(a, b) { let A, B; try { A = JSON.parse(a); B = JSON.parse(b); } catch { return ''; } const H = [], jalan = (x, y, p) => { if (H.length > 3 || JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y) && !(Array.isArray(x) && (x.length !== y.length || typeof x[0] !== 'object'))) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) jalan(x[k], y[k], ['adegan', 'shot', 'pemain', 'gerak'].includes(k) ? p : [...p, k]); return; } H.push(p.join('.') || 'susunannya'); }; jalan(A, B, []); return H.slice(0, 3).join(', ') + (H.length > 3 ? ', dan lainnya' : ''); }
const SITUS = 'https://atiohaidar.github.io/Nyetir/';
// berkas yang dibagikan: naskah biasa yang langsung bisa dijalankan, ditambah keterangan supaya AI yang baru melihatnya tahu harus apa
export const CARA = `Naskah film untuk Studio film Nyetir. Di browser: buka ${SITUS}film.html, tekan Buka berkas, atau jalankan await FILM.lihat(naskah) di konsolnya. Di repo Nyetir: node alat/film.mjs lihat berkas.json. Panduan lengkap: ${SITUS}film/PANDUAN.md`;
export function jadiBerkas(teks) { let N; try { N = JSON.parse(teks); } catch { return teks; } const { cara: _, ...isi } = N; return JSON.stringify({ cara: CARA, ...isi }, null, 2) + '\n'; }
export const pesanAI = teks => `Ini naskah film untuk Studio film Nyetir, studio film mobil 3D yang jalan di browser. Bacalah panduannya dulu: ${SITUS}film/PANDUAN.md (rinciannya di ${SITUS}film/rinci/alat.md dan berkas lain di folder itu).\n\nCara menjalankannya: buka ${SITUS}film.html di browser yang bisa kamu kendalikan, lalu jalankan di konsolnya await FILM.lihat(naskah), lihat gambar di FILM.lembar, dan baca FILM.ringkas. Ubah sepotong dengan FILM.ubah('0.1.kamera=orang'). Kalau sudah pas, FILM.ekspor(). Kalau kamu tidak bisa mengendalikan browser, balas dengan naskah JSON utuh yang sudah diubah, supaya bisa kutempel sendiri.\n\nYang kuminta: (tulis di sini)\n\n\`\`\`json\n${teks.trim()}\n\`\`\`\n`;
// teks dari berkas atau tempelan: JSON saja, atau pesan yang di dalamnya ada blok json
export const bacaBerkas = t => (/```(?:json)?\s*\n([\s\S]*?)```/.exec(t)?.[1] ?? t).replace(/^\uFEFF/, '').trim();
