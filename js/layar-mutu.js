// Layar pilihan gambar milik game, beda dari layar pilihan di Maps Tel-U (maps/telyu/tampilan/grafis/layar.js, tidak dipakai di sini).
// Tampil sebelum map dan three.js diunduh, atau dari "Ubah gambar".
//   await tanya({ judul, ingat, contoh: './aset/mutu/', lanjut: async mutu => {} })     kunjungan pertama
// utuh: true kalau halamannya tidak membatasi titik gambar di layar besar.
//   await tanya({ judul, ingat, contoh, ubah: true })                                   null kalau kembali tanpa mengubah
// Warna, huruf, dan sudutnya dari gaya masing-masing halaman lewat --t-* di .tanya
import { MUTU, TINGKAT } from '../maps/telyu/tampilan/grafis/mutu.js';
import { periksa } from '../maps/telyu/tampilan/grafis/periksa.js';

const ISI = {
  super: 'Paling ringan, cocok untuk HP lama.',
  ringan: 'Lancar di kebanyakan perangkat.',
  tinggi: 'Bayangan halus dan rumput rapat.',
  ultra: 'Paling bagus. Perlu perangkat yang kuat.',
};
const KATA = {
  tunggu: 'Memeriksa perangkat ini sebentar…',
  berat: 'Di perangkat ini mungkin tersendat. Boleh dicoba, nanti bisa diubah.',
  bisa: 'Bisa diubah kapan saja.',
  buka: 'Sebentar, sedang dibuka…',
  gagal: 'Belum bisa dibuka. Periksa internetnya, lalu coba lagi.',
  ragu: { mutu: 'ringan', yakin: 'rendah', alasan: 'Perangkat ini belum bisa diperiksa, jadi dipilih yang ringan.' },
  buta: [
    'Gambar 3D tidak bisa dibuka',
    'Browser ini tidak mendukungnya, atau dukungannya sedang mati. Perbarui browsernya, atau coba lewat Chrome, Edge, Firefox, atau Safari terbaru.',
  ],
};
const GAYA = `.tanya{position:fixed;inset:0;z-index:20;background:var(--t-latar);color:var(--t-teks);font:500 16px/1.45 var(--t-huruf);display:grid;grid-template-columns:minmax(380px,470px) minmax(0,1fr);user-select:none;-webkit-user-select:none}
.tanya *{box-sizing:border-box}.tanya form{overflow:auto;display:flex;flex-direction:column;padding:max(40px,env(safe-area-inset-top)) 40px max(28px,env(safe-area-inset-bottom)) max(40px,env(safe-area-inset-left))}.tanya :is(h1,h2,p,fieldset){margin:0;padding:0;border:0;min-width:0}
.tanya h1{font:800 44px/1.05 var(--t-judul)}.tanya header{all:unset;display:block}.tanya header p{margin-top:10px;font-size:17px;color:var(--t-isi)}
.tanya fieldset{display:grid;gap:10px;margin:28px 0 0}.tanya legend{font:800 19px/1.3 var(--t-judul);padding:0;margin-bottom:10px}
.tanya label{position:relative;display:grid;grid-template-columns:22px minmax(0,1fr);gap:0 14px;align-items:start;padding:13px 16px 14px;border-radius:var(--t-sudut);background:var(--t-kartu);box-shadow:inset 0 0 0 1px var(--t-garis);cursor:pointer;touch-action:manipulation}
.tanya label:has(:checked){box-shadow:inset 0 0 0 2.5px var(--t-pilih)}.tanya label:has(:focus-visible){outline:3px solid var(--t-fokus);outline-offset:3px}
.tanya label::before{content:"";width:22px;height:22px;margin-top:2px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--t-isi)}.tanya label:has(:checked)::before{box-shadow:inset 0 0 0 7px var(--t-pilih)}
.tanya input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.tanya .isi{display:grid;gap:1px}.tanya .isi>b{font:800 20px/1.3 var(--t-judul)}.tanya .isi span{font-size:15px;line-height:1.4;color:var(--t-isi)}.tanya .unduh{font-size:14px!important;min-height:20px}
.tanya .cocok{position:absolute;top:13px;right:14px;font:700 13.5px/1.5 var(--t-judul);color:var(--t-cocok)!important;background:var(--t-cocok-latar);border-radius:6px;padding:2px 9px;white-space:nowrap;visibility:hidden}.tanya .ada .cocok{visibility:visible}
.tanya footer{margin-top:auto;padding-top:14px}.tanya .kata{min-height:3em;font-size:15px;color:var(--t-teks);display:flex;align-items:center;margin-bottom:10px}
.tanya .aksi{display:flex;gap:10px}.tanya button{flex:1;min-height:54px;padding:8px 22px;border-radius:var(--t-sudut);border:1px solid var(--t-garis);background:var(--t-kartu);color:var(--t-teks);font:800 18px/1.25 var(--t-judul);cursor:pointer}.tanya button[type=submit]{background:var(--t-tombol);color:var(--t-tombol-teks);border-color:var(--t-tombol)}.tanya button:disabled{opacity:.45;cursor:default}.tanya button:focus-visible{outline:3px solid var(--t-fokus);outline-offset:3px}
.tanya figure{position:relative;margin:0;overflow:hidden;background:var(--t-garis)}.tanya figure img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:46% 60%;visibility:hidden}.tanya figure img.tampak{visibility:visible}.tanya figcaption{position:absolute;right:16px;bottom:16px;padding:6px 14px;border-radius:8px;background:var(--t-latar);font:700 15px/1.4 var(--t-judul)}
@media(max-height:760px) and (min-height:521px) and (min-width:700px){.tanya form{padding-block:26px 20px}.tanya fieldset{margin-top:18px;gap:8px}.tanya label{padding-block:9px 10px}.tanya footer{padding-top:8px}}
@media(min-width:560px) and (max-height:520px){.tanya{grid-template-columns:minmax(400px,52%) minmax(0,1fr)}.tanya form{padding:max(10px,env(safe-area-inset-top)) 18px max(10px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left))}.tanya h1{font-size:20px;display:inline}.tanya header p{display:inline;margin-left:10px;font-size:14px}.tanya fieldset{margin-top:4px;gap:6px}.tanya legend{font-size:15px;margin-bottom:4px}.tanya label{padding:6px 12px 7px;grid-template-columns:18px minmax(0,1fr);gap:0 10px}.tanya label::before{width:18px;height:18px}.tanya label:has(:checked)::before{box-shadow:inset 0 0 0 6px var(--t-pilih)}.tanya .isi>b{font-size:17px}.tanya .isi span{font-size:13px;line-height:1.3}.tanya .unduh{position:absolute;top:auto;display:none}.tanya .cocok{top:6px;right:10px;font-size:12.5px}.tanya .kata{font-size:13px;line-height:1.3;min-height:2.6em;margin-bottom:6px}.tanya footer{position:sticky;bottom:calc(-1*max(10px,env(safe-area-inset-bottom)));margin-bottom:calc(-1*max(10px,env(safe-area-inset-bottom)));background:var(--t-latar);padding:4px 0 max(10px,env(safe-area-inset-bottom))}.tanya button{min-height:44px;font-size:17px}}
@media(min-width:560px) and (max-height:395px){.tanya fieldset{margin-top:0}.tanya label{padding-block:4px 5px}.tanya .kata{min-height:1.3em}}
@media(max-width:559px),(max-width:699px) and (min-height:521px){.tanya{grid-template-columns:minmax(0,1fr);grid-template-rows:clamp(120px,23dvh,300px) minmax(0,1fr)}.tanya figure{grid-row:1}.tanya figure img{object-position:46% 78%}.tanya form{padding:16px max(18px,env(safe-area-inset-right)) 0 max(18px,env(safe-area-inset-left))}.tanya h1{font-size:32px}.tanya header p{margin-top:4px;font-size:15px}.tanya fieldset{margin-top:14px;gap:8px}.tanya legend{font-size:17px;margin-bottom:7px}.tanya label{padding:9px 13px 10px}.tanya .isi span{font-size:14px}.tanya .cocok{top:10px;right:10px;font-size:12.5px}.tanya footer{position:sticky;bottom:0;background:var(--t-latar);padding:6px 0 max(14px,env(safe-area-inset-bottom))}.tanya .kata{font-size:14px;margin-bottom:6px;min-height:2.8em}.tanya figcaption{right:10px;bottom:10px;font-size:13px;padding:3px 10px}}`;
const el = (n, a = {}, ...anak) => {
  const e = document.createElement(n);
  for (const [k, v] of Object.entries(a)) k === 'class' ? (e.className = v) : e.setAttribute(k, v);
  e.append(...anak);
  return e;
};
const MB = b => [
  'Memakai kuota sekitar ',
  el('b', {}, (b / 1e6).toLocaleString('id-ID', { maximumFractionDigits: b < 1e7 ? 1 : 0 }) + ' MB'),
];

export function tanya({
  judul,
  ingat,
  contoh,
  ubah = false,
  lanjut = null,
  utuh = false,
  slogan = 'Pilih dulu gambarnya. Nanti bisa diubah kapan saja.',
}) {
  if (!document.getElementById('gayaTanya')) document.head.append(el('style', { id: 'gayaTanya' }, GAYA));
  const kata = el('p', { class: 'kata', role: 'status' }),
    pakai = el('button', { type: 'submit' }, ubah ? 'Pakai' : 'Lanjut'),
    kartu = {},
    besar = {},
    radio = {};
  for (const k of TINGKAT) {
    const m = MUTU[k];
    radio[k] = el('input', { type: 'radio', name: 'mutu', value: k, 'aria-describedby': `isi-${k}` });
    besar[k] = el('span', { class: 'unduh' });
    kartu[k] = el(
      'label',
      {},
      el('span', { class: 'isi' }, el('b', {}, m.nama), el('span', { id: `isi-${k}` }, ISI[k] || ''), besar[k]),
      el('span', { class: 'cocok' }, 'Disarankan'),
      radio[k],
    );
  }
  // contohnya: yang kecil dulu, lalu yang besar begitu sampai. Yang besar belum dibuat: yang kecil tetap dipakai
  const nama = el('figcaption', {}),
    foto = {},
    bingkai = el('figure', {}, nama);
  for (const k of TINGKAT) {
    foto[k] = el('img', { src: `${contoh}${k}.webp`, alt: '', decoding: 'async' });
    foto[k].onerror = e => {
      e.target.style.display = 'none';
    };
    bingkai.prepend(foto[k]);
  }
  const lihat = k => {
    for (const [q, i] of Object.entries(foto)) i.classList.toggle('tampak', q === k);
    nama.textContent = `Contoh gambar ${MUTU[k].nama}`;
    const i = foto[k];
    if (i.dataset.besar) return;
    i.dataset.besar = 1;
    const b = new Image();
    b.onload = () => {
      i.src = b.src;
    };
    b.src = `${contoh}${k}-besar.webp`;
  };
  const batal = el('button', { type: 'button' }, 'Kembali'),
    form = el(
      'form',
      {},
      el(
        'header',
        {},
        el('h1', { id: 'judulTanya' }, judul),
        el('p', {}, ubah ? 'Makin bagus gambarnya, makin berat untuk perangkatmu.' : slogan),
      ),
      el(
        'fieldset',
        {},
        el('legend', {}, ubah ? 'Mau yang mana?' : 'Mau kualitas gambar yang mana?'),
        ...Object.values(kartu),
      ),
      el('footer', {}, kata, el('div', { class: 'aksi' }, ...(ubah ? [batal] : []), pakai)),
    );
  const layar = el(
      'main',
      { class: 'tanya', 'aria-labelledby': 'judulTanya', ...(ubah && { role: 'dialog', 'aria-modal': 'true' }) },
      form,
      bingkai,
    ),
    urut = TINGKAT;
  let saran = null,
    disentuh = false,
    sibuk = false,
    putus = false;
  const kini = () => urut.find(k => radio[k].checked) || null;
  const segar = () => {
    const k = kini();
    lihat(k || 'tinggi');
    pakai.disabled = !k || sibuk;
    const t = putus
      ? KATA.gagal
      : sibuk
        ? KATA.buka
        : !saran
          ? KATA.tunggu
          : k && urut.indexOf(k) > urut.indexOf(saran.mutu)
            ? KATA.berat
            : !k || k === saran.mutu
              ? saran.alasan + (ubah ? '' : ' ' + KATA.bisa)
              : KATA.bisa;
    if (kata.textContent !== t) kata.textContent = t;
  };
  const buta = () => {
    bingkai.remove();
    layar.replaceChildren(
      el('form', { role: 'alert' }, el('h1', { id: 'judulTanya' }, KATA.buta[0]), el('p', {}, KATA.buta[1])),
    );
  };
  // tandanya selalu boleh muncul (tempatnya sudah disediakan), pilihannya hanya diisi kalau orangnya belum memilih
  const tandai = s => {
    if (!s?.mutu) return;
    saran = s;
    kartu[s.mutu].classList.add('ada');
    if (!disentuh && !kini()) radio[s.mutu].checked = true;
    segar();
  };
  form.addEventListener('change', () => {
    disentuh = true;
    segar();
  });
  form.addEventListener('pointerdown', e => {
    if (e.target.closest('label')) disentuh = true;
  });
  // jari digeser atau diangkat tanpa memilih: sarannya boleh diisi lagi
  for (const n of ['pointercancel', 'pointerup'])
    layar.addEventListener(n, () =>
      setTimeout(() => {
        if (!kini()) {
          disentuh = false;
          if (saran) tandai(saran);
        }
      }, 350),
    );

  const dulu = ubah ? document.activeElement : null,
    lain = [...document.body.children].filter(e => !e.inert && !/^(SCRIPT|STYLE)$/.test(e.tagName));
  lain.forEach(e => {
    e.inert = true;
  });
  document.body.append(layar);
  if (ubah && ingat.mutu) {
    radio[ingat.mutu].checked = true;
    disentuh = true;
    radio[ingat.mutu].focus({ preventScroll: true });
  }
  segar();
  fetch(`${contoh}ukuran.json`)
    .then(r => (r.ok ? r.json() : {}))
    .then(u => {
      for (const k of urut) if (u[k]) besar[k].replaceChildren(...MB(u[k]));
    })
    .catch(() => {});

  const janji = new Promise(selesai => {
    const tutup = v => {
      removeEventListener('keydown', tombol, true);
      lain.forEach(e => {
        e.inert = false;
      });
      layar.remove();
      dulu?.isConnected && dulu.focus?.({ preventScroll: true });
      selesai(v);
    };
    const tombol = e => {
      if (e.code === 'Escape' && ubah && !sibuk) {
        e.preventDefault();
        e.stopImmediatePropagation();
        tutup(null);
      }
    };
    addEventListener('keydown', tombol, true);
    batal.onclick = () => tutup(null);
    form.onsubmit = async e => {
      e.preventDefault();
      const v = kini();
      if (!v || sibuk) return;
      // sebagian browser mengingat berkas yang gagal, jadi mencoba lagi = memuat ulang. Pilihannya sudah disimpan
      if (putus) {
        ingat.pilih(v);
        const u = ingat.ulang();
        return u === location.href ? location.reload() : location.replace(u);
      }

      // memilih lagi yang sama di menu tidak mengubah apa-apa
      if (ubah && v === ingat.mutu) return tutup(null);
      sibuk = true;
      for (const r of Object.values(radio)) r.disabled = true;
      segar();
      ingat.pilih(v);
      try {
        await lanjut?.(v);
        tutup(v);
      } catch (g) {
        console.error(g);
        sibuk = false;
        putus = true;
        for (const r of Object.values(radio)) r.disabled = false;
        pakai.textContent = 'Coba lagi';
        segar();
      }
    };
  });
  // pemeriksaan jalan sendiri sesudah layarnya sempat tampil. Yang sudah pernah dan yakin tidak diulang, apalagi waktu map sedang terbuka
  (async () => {
    if (ubah && ingat.cocok) return tandai(ingat.cocok);
    await new Promise(f => {
      const t = setTimeout(f, 400);
      requestAnimationFrame(() =>
        setTimeout(() => {
          clearTimeout(t);
          f();
        }, 60),
      );
    });
    const selesai = () => sibuk || !layar.isConnected;
    if (selesai()) return;
    // paling lama 6 detik, dihitung hanya selama halamannya dilihat
    const macet = new Promise(f => {
      let n = 0;
      const j = setInterval(() => {
        if ((!document.hidden && ++n >= 12) || selesai()) {
          clearInterval(j);
          f(null);
        }
      }, 500);
    });
    let h = (await Promise.race([periksa({ utuh, batal: selesai, permainan: true }).catch(() => null), macet])) || KATA.ragu;
    if (selesai()) return;
    if (!h.mutu) {
      if (!ubah) return buta();
      h = KATA.ragu;
    }
    if (!ubah && h.mutu && h.yakin !== 'rendah') ingat.cocok = h;
    tandai(h);
  })();
  return janji;
}
// perlu ditanya? Tidak kalau sudah pernah memilih, kalau alamatnya menyebut ?mutu=, atau waktu diuji (?uji)
export const perlu = ingat => !ingat.mutu && !new URLSearchParams(location.search).has('uji');
