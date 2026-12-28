// Main bareng: sambungan langsung antar perangkat (WebRTC), tanpa server sendiri. Asalnya dari simulator drone.
// Perantara umum (relay Nostr, lewat lib/trystero.js, MIT) cuma dipakai supaya perangkat saling menemukan; isinya disandi dengan kode ruangan. Sesudah itu data jalan langsung antar perangkat. Tidak ada satu pun sambungan keluar sebelum buka() dipanggil.
//   J = await buka(kode, diri)   diri = keterangan sendiri { nama, warna, pelat, adegan, lihat }
//   J.id, J.diri, J.teman: Map id -> { id, diri, ping (ms), geser (jam dia - jam sini, ms), dengar (jam terakhir ada data) }
//   J.ubah({...}) kabarkan perubahan diri; J.kirim(jenis, isi, ke?) andal dan berurutan; J.kirimGerak(ke, buf) cepat, yang hilang dibiarkan; J.halangan: null, atau kenapa temannya tidak ketemu: 'internet' (HP-nya tidak tersambung), 'blokir' (jaringan ini menutup perantara atau sambungan langsung), 'langsung' (temannya ketemu, sambungannya gagal)
//   J.pada(nama, f): masuk, keluar, diri, penuh, gerak, halangan, dan jenis pesan apa pun; J.tutup()
import { soketTerbuka } from './kuota.js';
const APLIKASI = 'nyetir-bareng-5e27b0', kini = () => performance.now(), PESAN = new Set(['ajak', 'siap', 'mulai', 'finis', 'tabrak', 'minta', 'tempat']);
export const PERANTARA = ['wss://nos.lol', 'wss://relay.damus.io', 'wss://relay.primal.net', 'wss://relay.snort.social', 'wss://relay.nostr.net', 'wss://nostr.data.haus', 'wss://yabu.me'];
let pustaka = null; const muat = () => pustaka ||= window.Trystero ? Promise.resolve() : new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = new URL('../lib/trystero.js', import.meta.url).href; s.onload = () => ok(); s.onerror = () => { pustaka = null; s.remove(); gagal(new Error('pustaka tidak termuat')); }; document.head.append(s); });
export const kodeBaru = () => { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294000000); return String(a[0] % 1e6).padStart(6, '0'); };
export const kodeSah = s => { const k = String(s || '').replace(/\D/g, ''); return k.length === 6 ? k : ''; };

export async function buka(kode, diri, { maks = 4, aplikasi = APLIKASI, perantara = PERANTARA } = {}) {
  await muat(); const dengar = new Map(), kabarkan = (n, ...a) => { for (const f of dengar.get(n) || []) try { f(...a); } catch (e) { console.warn('jaring', n, e); } };
  const J = { kode, id: '', diri: { ...diri, masuk: Date.now() }, teman: new Map(), hidup: true, pada(n, f) { if (!dengar.has(n)) dengar.set(n, []); dengar.get(n).push(f); return J; } };
  const ruang = window.Trystero.joinRoom({ appId: aplikasi, password: kode, identity: 'none', relayConfig: { urls: perantara, warnOnRelayFailure: false } }, kode);
  const aDiri = ruang.makeAction('diri'), aAcara = ruang.makeAction('acara'), diam = p => p && p.catch && p.catch(() => { });
  // masuk hampir bersamaan: lamanya pesan di jalan bisa membalik urutannya di tiap layar, jadi nomornya yang dipakai. Yang pertama = admin, jadi semua layar harus sepakat
  const urut = J.urut = () => [{ id: J.id, diri: J.diri }, ...J.teman.values()].filter(q => q.diri).sort((a, b) => (Math.abs(a.diri.masuk - b.diri.masuk) > 400 ? a.diri.masuk - b.diri.masuk : 0) || (a.id < b.id ? -1 : 1));
  const kirimBuf = (q, b) => { const c = q.jalur; if (c && c.readyState === 'open' && c.bufferedAmount < 4096) try { c.send(b); } catch { } };
  // jam: yang bolak-baliknya paling cepat yang dipercaya. Sepuluh kali di detik pertama, lalu tiap 1,5 detik
  const ping = q => { if (!J.hidup || J.teman.get(q.id) !== q) return; const b = new DataView(new ArrayBuffer(9)); b.setUint8(0, 1); b.setFloat64(1, kini()); kirimBuf(q, b.buffer); setTimeout(ping, ++q.nPing < 10 ? 120 : 1500, q); };
  // sambungannya kadang belum ada waktu temannya baru muncul: dicoba lagi, karena tanpa jalur ini mobilnya tidak pernah kelihatan
  function jalurCepat(q, n = 0) {          // satu jalur tanpa urutan dan tanpa kirim ulang, dibuat dengan nomor yang sama di kedua sisi
    const pc = ruang.getPeers()[q.id]?.connection; if (!pc) { if (n < 60) setTimeout(() => { if (J.hidup && J.teman.get(q.id) === q) jalurCepat(q, n + 1); }, 500); return; } const c = pc.createDataChannel('gerak', { negotiated: true, id: 900, ordered: false, maxRetransmits: 0 }); c.binaryType = 'arraybuffer'; q.jalur = c;
    c.onopen = () => { q.nPing = 0; ping(q); }; c.onmessage = e => { if (!(e.data instanceof ArrayBuffer) || !e.data.byteLength) return; const v = new DataView(e.data), j = v.getUint8(0), n = v.byteLength, t = kini(); q.dengar = t;
      if (j === 1 && n === 9) { const b = new DataView(new ArrayBuffer(17)); b.setUint8(0, 2); b.setFloat64(1, v.getFloat64(1)); b.setFloat64(9, t); kirimBuf(q, b.buffer); }
      else if (j === 2 && n === 17) { const t0 = v.getFloat64(1), r = t - t0, g = v.getFloat64(9) - (t + t0) / 2; if (!(r >= 0 && r < 1e4) || !Number.isFinite(g)) return; if (q.jamSiap && Math.abs(g - q.geser) > (r + q.ping) / 2 + 25) q.contoh.length = 0; /* jamnya sempat berhenti (HP tidur): contoh yang lama tidak berlaku, dan kalau tetap dipakai mobilnya tidak kelihatan */ q.contoh.push([r, g]); if (q.contoh.length > 12) q.contoh.shift(); let m = q.contoh[0]; for (const s of q.contoh) if (s[0] < m[0]) m = s; q.geser = m[1]; q.ping = m[0]; q.jamSiap = true; }
      else if (j === 3) kabarkan('gerak', q, v, t); };
  }
  aDiri.onMessage((d, { peerId }) => { const q = J.teman.get(peerId); if (!q || !d || typeof d !== 'object') return; const baru = !q.diri; q.diri = { ...d, masuk: q.diri ? q.diri.masuk : Date.now() - Math.max(0, Number.isFinite(d.lama) ? d.lama : 0) }; // urutan datang memakai lamanya di ruangan, karena jam tiap HP bisa salah
    if (baru && urut().findIndex(s => s.id === J.id) >= maks) { kabarkan('penuh'); J.tutup(); return; } kabarkan(baru ? 'masuk' : 'diri', q); });
  aAcara.onMessage((d, { peerId }) => { const q = J.teman.get(peerId); if (q?.diri && Array.isArray(d) && PESAN.has(d[0])) { q.dengar = kini(); kabarkan(d[0], q, d[1] || {}); } });
  J.ubah = d => { Object.assign(J.diri, d); if (J.hidup && J.teman.size) diam(aDiri.send({ ...J.diri, lama: Date.now() - J.diri.masuk })); };
  J.kirim = (jenis, isi, ke) => { if (J.hidup && J.teman.size && (!ke || J.teman.has(ke))) diam(aAcara.send([jenis, isi], ke ? { target: ke } : undefined)); };
  J.kirimGerak = (ke, b) => { const q = J.teman.get(ke); if (q) kirimBuf(q, b); };
  J.tutup = () => { if (!J.hidup) return Promise.resolve(); J.hidup = false; removeEventListener('pagehide', J.tutup); J.teman.clear(); return Promise.resolve(ruang.leave()).catch(() => { }); };
  // ---------- jaringan yang memblokir (sering di Wi-Fi kampus dan kantor): dikabarkan, tidak didiamkan
  const gagal = new Set(), mulaiDi = kini(); let pernah = false, buta = false; J.halangan = null;
  const periksa = () => { if (!J.hidup) return clearInterval(jamPeriksa); if (soketTerbuka()) pernah = true; const macet = [...J.teman.values()].some(q => !q.jamSiap && kini() - q.sejak > 12000), ada = [...J.teman.values()].some(q => q.jamSiap), h = navigator.onLine === false ? 'internet' : gagal.size || macet ? 'langsung' : ada ? null : buta || !pernah && kini() - mulaiDi > 10000 ? 'blokir' : null; if (h !== J.halangan) { J.halangan = h; kabarkan('halangan', h); } }, jamPeriksa = setInterval(periksa, 1000);
  // sambungan langsung butuh UDP: kalau server STUN tidak pernah menjawab, jaringannya menutupnya. Yang dipakai server yang sama dengan pustakanya
  if (perantara === PERANTARA) (async () => { let p; try { p = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] }); let luar = false; p.onicecandidate = e => { if (/ typ srflx /.test(e.candidate?.candidate || '')) luar = true; }; p.createDataChannel('x'); await p.setLocalDescription(await p.createOffer()); for (let i = 0; i < 24 && !luar; i++) await new Promise(f => setTimeout(f, 500)); buta = !luar; } catch { /* tidak bisa diperiksa: tidak menuduh */ } finally { p?.close(); } })();
  // nomor diri harus sudah ada sebelum teman pertama masuk: susunan start memakainya
  const s = await ruang.getSelf(); J.id = s.peerId || s.id || '';
  ruang.onPeerJoin(({ peerId }) => { if (!J.hidup) return; gagal.delete(peerId); const q = { id: peerId, diri: null, ping: 0, geser: 0, contoh: [], sejak: kini(), dengar: kini(), jalur: null, nPing: 0 }; J.teman.set(peerId, q); try { jalurCepat(q); } catch (e) { console.warn('jaring', e); } diam(aDiri.send({ ...J.diri, lama: Date.now() - J.diri.masuk }, { target: peerId })); }, { replay: true });
  ruang.onPeerLeave(({ peerId }) => { const q = J.teman.get(peerId); if (!q) return; J.teman.delete(peerId); if (q.diri) kabarkan('keluar', q); });
  ruang.onError(e => { if (e?.code === 'peer-connect-failed' && !J.teman.has(e.peerId)) { gagal.add(e.peerId); setTimeout(() => gagal.delete(e.peerId), 45000); periksa(); } else if (e?.code === 'relay-failed') { buta = true; periksa(); } kabarkan('galat', e); }); addEventListener('pagehide', J.tutup); return J;
}

// ---------- QR: teks bita, koreksi M, versi 3 sampai 6 (paling panjang 106 huruf) ----------
const QV = { 3: [1, 44, 26], 4: [2, 32, 18], 5: [2, 43, 24], 6: [4, 27, 16] };
export function qr(teks) {
  const D = new TextEncoder().encode(teks), ver = [3, 4, 5, 6].find(v => QV[v][0] * QV[v][1] >= D.length + 2); if (!ver) return null; const [nb, nd, ne] = QV[ver], N = 17 + ver * 4, bit = []; const isi = (v, n) => { for (let i = n - 1; i >= 0; i--) bit.push(v >> i & 1); };
  isi(4, 4); isi(D.length, 8); for (const b of D) isi(b, 8); const K = nb * nd * 8; isi(0, Math.min(4, K - bit.length)); while (bit.length & 7) bit.push(0); for (let i = 0; bit.length < K; i++) isi(i & 1 ? 17 : 236, 8); const B = []; for (let i = 0; i < K; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = v << 1 | bit[i + j]; B.push(v); }
  const E = new Uint8Array(512), L = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { E[i] = E[i + 255] = x; L[x] = i; x = x << 1 ^ (x & 128 ? 285 : 0); } const kali = (a, b) => a && b ? E[L[a] + L[b]] : 0; let g = [1]; for (let i = 0; i < ne; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= kali(c, E[i]); }); g = h; }
  const bl = [], ec = []; for (let b = 0; b < nb; b++) { const d = B.slice(b * nd, b * nd + nd), r = [...d, ...Array(ne).fill(0)]; for (let i = 0; i < nd; i++) { const c = r[i]; if (c) for (let j = 0; j < g.length; j++) r[i + j] ^= kali(g[j], c); } bl.push(d); ec.push(r.slice(nd)); }
  const W = []; for (let i = 0; i < nd; i++) for (const b of bl) W.push(b[i]); for (let i = 0; i < ne; i++) for (const b of ec) W.push(b[i]);
  const M = Array.from({ length: N }, () => Array(N).fill(-1)), taruh = (y, x, v) => { if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = v; }; for (const [a, b] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) taruh(a + y, b + x, y >= 0 && y < 7 && x >= 0 && x < 7 && (y % 6 === 0 || x % 6 === 0 || y > 1 && y < 5 && x > 1 && x < 5) ? 1 : 0);
  const c = N - 7; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) M[c + y][c + x] = Math.max(Math.abs(x), Math.abs(y)) === 1 ? 0 : 1; for (let i = 8; i < N - 8; i++) M[6][i] = M[i][6] = i & 1 ? 0 : 1;
  const F = []; for (let i = 0; i < 9; i++) { F.push([8, i], [i, 8]); if (i < 8) F.push([8, N - 1 - i], [N - 1 - i, 8]); } for (const [y, x] of F) if (M[y][x] < 0) M[y][x] = 0; M[N - 8][8] = 1;
  const kosong = M.map(r => r.map(v => v < 0)); let k = 0; for (let x = N - 1, naik = true; x > 0; x -= 2, naik = !naik) { if (x === 6) x--; for (let i = 0; i < N; i++) { const y = naik ? N - 1 - i : i; for (const u of [x, x - 1]) if (kosong[y][u]) { M[y][u] = k < W.length * 8 ? W[k >> 3] >> 7 - (k & 7) & 1 : 0; k++; } } }
  const T = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + (x / 3 | 0)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2]; let baik = null, nb0 = 1e9;
  for (let m = 0; m < 8; m++) { const Q = M.map((r, y) => r.map((v, x) => kosong[y][x] && !T[m](y, x) ? v ^ 1 : v)); let f = m; let e = f << 10; for (let i = 14; i >= 10; i--) if (e >> i & 1) e ^= 0x537 << i - 10; f = (f << 10 | e) ^ 0x5412; const b = i => f >> i & 1;          // koreksi M = 00
    for (let i = 0; i < 6; i++) { Q[i][8] = b(i); Q[8][5 - i] = b(9 + i); } Q[7][8] = b(6); Q[8][8] = b(7); Q[8][7] = b(8); for (let i = 0; i < 8; i++) Q[8][N - 1 - i] = b(i); for (let i = 8; i < 15; i++) Q[N - 15 + i][8] = b(i);
    let s = 0, hitam = 0; for (const G of [Q, Q[0].map((_, x) => Q.map(r => r[x]))]) for (const r of G) { let n = 1; for (let i = 1; i <= N; i++) if (i < N && r[i] === r[i - 1]) n++; else { if (n > 4) s += n - 2; n = 1; } const t = r.join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { hitam += Q[y][x]; if (y && x && Q[y][x] === Q[y - 1][x] && Q[y][x] === Q[y][x - 1] && Q[y][x] === Q[y - 1][x - 1]) s += 3; } s += Math.floor(Math.abs(hitam / N / N - .5) * 20) * 10; if (s < nb0) { nb0 = s; baik = Q; } }
  return baik;
}
