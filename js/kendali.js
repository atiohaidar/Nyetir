// Kendali: papan tik, layar sentuh, dan mouse. Hasilnya satu objek i untuk Mobil.satu().
export const HP = matchMedia('(pointer:coarse)').matches;
const el = id => document.getElementById(id);
// Papan tik: W A S D atau panah, Spasi rem tangan, V kamera, C lihat belakang, E klakson, R ulangi, Esc menu. Stik game: picu gas dan rem, tuas kiri setir.
export function buatKendali({ mobil, pindahGigi, saatMenu, saatKamera, saatUlang, saatKlakson }) {
  const tekan = new Set(), i = { gas: false, rem: false, kiri: false, kanan: false, setir: null, diam: false, belakang: false, auto: !HP }, KIRI = ['KeyA', 'ArrowLeft'], KANAN = ['KeyD', 'ArrowRight'], GAS = ['KeyW', 'ArrowUp'], REM = ['KeyS', 'ArrowDown'];
  const papan = v => { if (i.auto === v) return; i.auto = v; document.body.classList.toggle('auto', v); }; document.body.classList.toggle('auto', i.auto);
  const pedal = { gas: new Map(), rem: new Map() }; let aktif = false; const fisik = new Set();  // tombol yang sungguh sedang ditahan, juga waktu menu terbuka
  // dua tombol berlawanan ditekan bareng: yang terakhir ditekan yang menang, jadi pindah jari tidak bikin mobil diam
  const akhir = (A, B) => { let v = 0; for (const k of tekan) if (A.includes(k)) v = 1; else if (B.includes(k)) v = -1; return v; };
  // pedal di layar: makin ke atas jarinya makin dalam. Di tengah ke atas hampir penuh, di ujung bawah cuma ringan
  const dalam = (b, e) => { const r = b.getBoundingClientRect(); return Math.min(1, Math.max(.3, .25 + 1.2 * (r.bottom - e.clientY) / r.height)); }, injakan = n => Math.max(0, ...pedal[n].values());
  const hitung = () => { const j = akhir(GAS, REM), k = akhir(KIRI, KANAN); i.rem = j < 0 || injakan('rem') || false; i.gas = !i.rem && (j > 0 || injakan('gas') || false); i.diam = tekan.has('Space'); i.belakang = tekan.has('KeyC'); i.kiri = k > 0; i.kanan = k < 0; for (const [n, v] of [['gas', i.gas], ['rem', i.rem], ['kiri', i.kiri], ['kanan', i.kanan]]) el(n).classList.toggle('tekan', !!v); };
  let tadi = [], stik = false;
  const lepas = () => { if (tekan.has('KeyE')) saatKlakson(false); tekan.clear(); pedal.gas.clear(); pedal.rem.clear(); pegang = null; i.setir = null; hitung(); };
  addEventListener('keydown', e => {
    fisik.add(e.code); if (stik && !e.repeat) bukanStik();
    if (!aktif || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(Key[WASD]|Arrow.*|Space)$/.test(e.code)) { e.preventDefault(); papan(true); tekan.add(e.code); hitung(); return; }
    if (e.repeat) return; if (e.code === 'KeyC') { papan(true); tekan.add(e.code); hitung(); } else if (e.code === 'KeyE') { tekan.add(e.code); saatKlakson(true); } else if (e.code === 'KeyV') saatKamera(); else if (e.code === 'KeyR') saatUlang(); else if (e.code === 'Escape' || e.code === 'KeyM') saatMenu();
  });
  addEventListener('keyup', e => { fisik.delete(e.code); if (e.code === 'KeyE' && tekan.has(e.code)) saatKlakson(false); tekan.delete(e.code); hitung(); }); addEventListener('blur', () => { fisik.clear(); lepas(); }); document.addEventListener('visibilitychange', () => document.hidden && lepas());
  for (const n of ['gas', 'rem']) { const b = el(n); b.addEventListener('pointerdown', e => { e.preventDefault(); bukanStik(); if (HP) papan(false); b.setPointerCapture(e.pointerId); pedal[n].set(e.pointerId, dalam(b, e)); hitung(); }); b.addEventListener('pointermove', e => { if (pedal[n].has(e.pointerId)) { pedal[n].set(e.pointerId, dalam(b, e)); hitung(); } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { pedal[n].delete(e.pointerId); hitung(); }); }
  el('gigi').addEventListener('pointerdown', e => { const g = e.target.closest('button')?.dataset.g; if (g && HP) { e.preventDefault(); papan(false); pindahGigi(g); } });
  // setir: jari memutar lingkaran, putarannya sama dengan setir mobil
  const S = el('setir'); let pegang = null; const sudut = e => { const r = S.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  S.addEventListener('pointerdown', e => { if (pegang) return; e.preventDefault(); bukanStik(); S.setPointerCapture(e.pointerId); pegang = { id: e.pointerId, a: sudut(e) }; i.setir = mobil().s; });
  S.addEventListener('pointermove', e => { if (pegang?.id !== e.pointerId) return; const a = sudut(e); let d = a - pegang.a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; pegang.a = a; i.setir = Math.max(-(mobil().putaran ?? 1.75), Math.min(mobil().putaran ?? 1.75, i.setir - d / (2 * Math.PI))); });
  for (const t of ['pointerup', 'pointercancel']) S.addEventListener(t, e => { if (pegang?.id === e.pointerId) { pegang = null; i.setir = null; } });
  // stik game, dibaca tiap gambar
  function bukanStik() { if (!stik) return; stik = false; delete i.arah; delete i.pijak; hitung(); }
  function baca() {
    const g = [...(navigator.getGamepads?.() || [])].find(g => g?.connected && g.mapping === 'standard'); if (!g) return bukanStik();
    const x = -(g.axes[0] || 0), q = Math.max(0, Math.abs(x) - .12) / .88, gas = g.buttons[7]?.value || 0, rem = g.buttons[6]?.value || 0, b = [0, 1, 2, 3, 9, 8].map(n => !!g.buttons[n]?.pressed), baru = n => b[n] && !tadi[n];
    if (!stik && (Math.abs(x) > .3 || gas > .1 || rem > .1 || b.some((v, n) => baru(n)))) { stik = true; if (aktif) papan(true); }
    if (!aktif) { const k = [baru(4) || baru(1) ? 'batal' : '', baru(0) ? 'pilih' : '', g.buttons[13]?.pressed && !tadi.bawah ? 'bawah' : '', g.buttons[12]?.pressed && !tadi.atas ? 'atas' : '', baru(5) ? 'ulang' : ''].find(Boolean); tadi = b; tadi.bawah = g.buttons[13]?.pressed; tadi.atas = g.buttons[12]?.pressed; return k; }
    if (stik) { i.arah = Math.sign(x) * q ** 1.4; i.gas = gas > .04 && gas >= rem; i.rem = rem > .04 && rem > gas; i.pijak = Math.max(gas, rem); i.diam = b[0]; i.belakang = b[1]; }
    const t = tadi; tadi = b; if (b[2] !== !!t[2]) saatKlakson(b[2]); if (b[3] && !t[3]) saatKamera(); if (b[5] && !t[5]) saatUlang(); else if (b[4] && !t[4]) saatMenu();
  }
  document.addEventListener('contextmenu', e => { if (aktif) e.preventDefault(); });
  return { i, lepas, baca, nyala(v) { aktif = v; lepas(); if (v && i.auto) { for (const k of [...GAS, ...REM, ...KIRI, ...KANAN, 'KeyC']) if (fisik.has(k)) tekan.add(k); hitung(); } } };
}
