// Info kinerja di layar waktu bermain (Setelan > Info kinerja). Semua angkanya terukur di perangkat ini; yang tidak disediakan browser tidak punya baris, bukan diisi perkiraan.
// Browser tidak memberi persen pemakaian CPU, suhu, atau pemakaian RAM perangkat, jadi ketiganya memang tidak ada.
//   const I = buatInfo(el('info'), () => dunia); I.nyala(true)      I.bingkai(ms) sesudah tiap gambar dunia, ms = kerja JavaScript gambar itu
import { kuota } from './kuota.js'; import { kerataan } from './irama.js';
const rb = n => Math.round(n).toLocaleString('id-ID'), k1 = n => n.toFixed(1).replace('.', ',');
const besar = n => n < 1e3 ? `${rb(n)} B` : n < 1e6 ? `${rb(n / 1e3)} KB` : `${k1(n / 1e6)} MB`; // ukuran seperti di hitungan kuota: 1 MB = 1.000.000 byte
// jarak = milidetik antar gambar; kerja dan kartu = milidetik. Baris yang datanya tidak ada dilewati
export function susunInfo({ jarak, irama, kerja, kartu, biaya, tingkat, render, memori, heap, inti, ram, namaKartu, namaMutu, gagal, kuota: Q }) {
  const jml = a => a.reduce((x, y) => x + y, 0), rata = a => jml(a) / a.length, B = [];
  if (jarak.length) B.push(['Gambar per detik', k1(1000 * jarak.length / jml(jarak))], ['Jeda terlama', `${rb(Math.max(...jarak))} ms`], ['Irama', `${rb(kerataan(jarak) * 100)}% rata${irama?.langkah > 1 ? `, dikunci ${rb(irama.hz / irama.langkah)}` : ''}`]);
  if (kerja.length) B.push(['Kerja prosesor', `${k1(rata(kerja))} ms, terlama ${k1(Math.max(...kerja))}`]);
  if (kartu?.length) B.push(['Kerja kartu grafis', `${k1(rata(kartu))} ms`]);
  if (biaya) B.push(['Mutu', namaMutu + (tingkat ? `, tingkat ${tingkat[0]} dari ${tingkat[1]}` : '')], ['Titik gambar', `${biaya.lebar} × ${biaya.tinggi} (${rb(biaya.skala * 100)}%)`]);
  if (render) B.push(['Segitiga', rb(render.segitiga)], ['Perintah gambar', rb(render.panggil)]);
  if (memori) B.push(['Tekstur, bentuk', `${rb(memori.textures)}, ${rb(memori.geometries)}`]);
  if (heap > 0) B.push(['Memori JavaScript', `${rb(heap / 1048576)} MB`]);
  if (Q) { if (Q.unduh !== null) B.push(['Kuota unduhan', besar(Q.unduh)]); B.push(['Kuota main bareng', Q.kirim + Q.terima ? `kirim ${besar(Q.kirim)}, terima ${besar(Q.terima)}` : '0']); }
  if (inti > 0) B.push(['Inti prosesor', rb(inti)]); if (ram > 0) B.push(['RAM menurut browser', `${String(ram).replace('.', ',')} GB`]);
  if (namaKartu) B.push(['Kartu grafis', namaKartu]); if (gagal?.size) B.push(['Bahan disederhanakan', [...gagal].join(', ')]); // shader yang ditolak kartu grafis ini (panas.js)
  return B;
}
// "ANGLE (ARM, Mali-G57, OpenGL ES 3.2)" -> "Mali-G57"
export const ringkasKartu = s => { const m = /^ANGLE \(([^,]*), (.*), [^,]*\)$/.exec(s || ''); return (m ? m[2] : s || '').replace(/ \(0x[0-9a-f]+\).*$/i, '').slice(0, 40); };

// saat(data) = dipanggil tiap detik dengan angka mentahnya, untuk perekam Mode developer. Jalan juga waktu tulisannya tidak ditampilkan
export function buatInfo(wadah, dunia, namaMutu, saat) {
  let hidup = false, tampak = false, merekam = false, jam = 0, akhir = 0, nama = null, r = null, sel = []; const jarak = [], kerja = []; let panggil = 0, segitiga = 0;
  function tulis() {
    const D = dunia(), G = D?.olah; if (!D) return; if (nama === null) { const g = D.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); nama = ringkasKartu(String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) || '')); }
    const b = G.biaya();
    const data = { jarak, irama: G.irama, kerja, kartu: G.waktuKartu(), biaya: b, namaMutu: namaMutu(b.mutu), tingkat: G.tingkat, detail: G.detail, render: kerja.length && segitiga ? { segitiga, panggil } : null, memori: D.renderer.info.memory, heap: performance.memory?.usedJSHeapSize, inti: navigator.hardwareConcurrency, ram: navigator.deviceMemory, namaKartu: nama, gagal: D.renderer.userData?.gagal, kuota: kuota() }; if (merekam) saat?.(data); if (!tampak) { jarak.length = kerja.length = 0; return; } const B = susunInfo(data);
    if (sel.length !== B.length) { wadah.replaceChildren(...B.map(() => { const d = document.createElement('div'); d.append(document.createElement('dt'), document.createElement('dd')); return d; })); sel = [...wadah.children].map(d => [...d.children]); }
    B.forEach(([a, v], i) => { if (sel[i][0].textContent !== a) sel[i][0].textContent = a; if (sel[i][1].textContent !== v) sel[i][1].textContent = v; }); jarak.length = kerja.length = 0;
  }
  // penghitung three.js biasanya dikosongkan tiap render(); selama info nyala dijumlah satu gambar penuh, termasuk bayangan dan spion
  const lepas = () => { if (r) { r.info.autoReset = true; r = null; } };
  return {
    get hidup() { return hidup; },
    nyala(v, rekam = false) { tampak = !!v; merekam = !!rekam; wadah.hidden = !v; v = tampak || merekam; if (v === hidup) return; hidup = v; jarak.length = kerja.length = 0; akhir = 0; if (v) jam = performance.now(); else lepas(); },
    jeda() { akhir = 0; jarak.length = kerja.length = 0; jam = performance.now(); }, // dari menu: waktu berhentinya bukan jeda gambar
    bingkai(ms) { if (!hidup) return; const t = performance.now() - ms /* awal gambarnya: lamanya hitungan tidak ikut tercampur ke jarak antar gambar */, R = dunia()?.renderer; if (akhir) jarak.push(t - akhir); akhir = t; kerja.push(ms);
      if (R) { if (r !== R) { lepas(); r = R; R.info.autoReset = false; } else { panggil = R.info.render.calls; segitiga = R.info.render.triangles; } R.info.reset(); } if (t - jam >= 1000) { jam = t; tulis(); } },
  };
}
