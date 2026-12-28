// Kuota internet sejak halaman dibuka, untuk Info kinerja. Diukur, bukan diperkirakan:
//   unduhan   byte yang benar-benar lewat jaringan menurut browser (transferSize). Berkas dari simpanan browser terhitung 0
//   bareng    data main bareng: jalur antar HP (hitungan browser, getStats) ditambah isi pesan perantara (WebSocket)
// Bungkus kecil jaringan di bawahnya (TLS, IP) tidak dilaporkan browser, jadi tidak ikut. Dimuat sebelum lib/trystero.js supaya semua sambungannya tercatat
const K = { unduh: null, kirim: 0, terima: 0 }, rtc = new Map(), soket = new Set(), panjang = d => typeof d === 'string' ? new TextEncoder().encode(d).length : d?.byteLength ?? d?.size ?? 0;
export function pasangKuota(w = globalThis) {
  try { const catat = L => { for (const e of L) if (typeof e.transferSize === 'number') K.unduh = (K.unduh || 0) + e.transferSize; }; for (const type of ['navigation', 'resource']) new w.PerformanceObserver(l => catat(l.getEntries())).observe({ type, buffered: true }); } catch { /* browser lama: barisnya tidak ditampilkan */ }
  if (w.WebSocket) w.WebSocket = class extends w.WebSocket { constructor(...a) { super(...a); soket.add(this); this.addEventListener('close', () => soket.delete(this)); this.addEventListener('message', e => { K.terima += panjang(e.data); }); } send(d) { super.send(d); K.kirim += panjang(d); } };
  if (w.RTCPeerConnection) { let jam = 0; w.RTCPeerConnection = class extends w.RTCPeerConnection { constructor(...a) { super(...a); rtc.set(this, [0, 0]); jam ||= w.setInterval(ukur, 2000); } close() { baca(this); super.close(); } }; }
}
async function baca(p) { try { const s = [...(await p.getStats()).values()], t = s.filter(r => r.type === 'transport' && r.bytesSent >= 0), L = t.length ? t : s.filter(r => r.type === 'candidate-pair'), q = rtc.get(p), n = [0, 0]; for (const r of L) { n[0] += r.bytesSent || 0; n[1] += r.bytesReceived || 0; } q[0] = Math.max(q[0], n[0]); q[1] = Math.max(q[1], n[1]); } catch { /* sudah ditutup: angka terakhirnya dipakai */ } }
function ukur() { for (const p of rtc.keys()) { if (p.connectionState !== 'closed') baca(p); else { const q = rtc.get(p); K.kirim += q[0]; K.terima += q[1]; rtc.delete(p); } } }
export const soketTerbuka = () => [...soket].some(s => s.readyState === 1); // ada perantara yang tersambung (jaring.js: jaringan yang memblokir)
export const kuota = () => { let { unduh, kirim, terima } = K; for (const [a, b] of rtc.values()) { kirim += a; terima += b; } return { unduh, kirim, terima }; };
