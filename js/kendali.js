// Kendali: papan tik, layar sentuh, dan mouse. Hasilnya satu objek i untuk Mobil.satu().
export const HP = matchMedia('(pointer:coarse)').matches;
const el = id => document.getElementById(id);
export function buatKendali({ mobil, pindahGigi, saatMenu, saatKamera }) {
  const tekan = new Set(), i = { gas: false, rem: false, kiri: false, kanan: false, setir: null };
  const pedal = { gas: new Set(), rem: new Set() }; let aktif = false, remTerakhir = -1e9;
  const hitung = () => { const t = (...k) => k.some(q => tekan.has(q)); i.gas = t('KeyW', 'ArrowUp') || pedal.gas.size > 0; i.rem = t('KeyS', 'ArrowDown', 'Space') || pedal.rem.size > 0; i.kiri = t('KeyA', 'ArrowLeft'); i.kanan = t('KeyD', 'ArrowRight'); if (i.rem) { i.gas = false; remTerakhir = performance.now(); } for (const [n, v] of [['gas', i.gas], ['rem', i.rem], ['kiri', i.kiri], ['kanan', i.kanan]]) el(n).classList.toggle('tekan', !!v); };
  const lepas = () => { tekan.clear(); pedal.gas.clear(); pedal.rem.clear(); pegang = null; i.setir = null; hitung(); };
  addEventListener('keydown', e => {
    if (!aktif || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(Key[WASD]|Arrow.*|Space)$/.test(e.code)) { e.preventDefault(); tekan.add(e.code); hitung(); return; }
    if (e.repeat) return; const g = { KeyE: 'D', KeyQ: 'R', KeyN: 'N', KeyP: 'P' }[e.code]; if (g) pindahGigi(g); else if (e.code === 'KeyC') saatKamera(); else if (e.code === 'Escape' || e.code === 'KeyM') saatMenu();
  });
  addEventListener('keyup', e => { tekan.delete(e.code); hitung(); }); addEventListener('blur', lepas); document.addEventListener('visibilitychange', () => document.hidden && lepas());
  for (const n of ['gas', 'rem']) { const b = el(n); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); pedal[n].add(e.pointerId); hitung(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { pedal[n].delete(e.pointerId); hitung(); }); }
  el('gigi').addEventListener('pointerdown', e => { const g = e.target.closest('button')?.dataset.g; if (g) { e.preventDefault(); pindahGigi(g); } });
  el('gigi').addEventListener('click', e => { if (e.detail === 0) { const g = e.target.closest('button')?.dataset.g; if (g) pindahGigi(g); } }); // Enter di tombol
  // setir: jari memutar lingkaran, putarannya sama dengan setir mobil
  const S = el('setir'); let pegang = null; const sudut = e => { const r = S.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  S.addEventListener('pointerdown', e => { if (pegang) return; e.preventDefault(); S.setPointerCapture(e.pointerId); pegang = { id: e.pointerId, a: sudut(e) }; i.setir = mobil().s; });
  S.addEventListener('pointermove', e => { if (pegang?.id !== e.pointerId) return; const a = sudut(e); let d = a - pegang.a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; pegang.a = a; i.setir = Math.max(-1.75, Math.min(1.75, i.setir - d / (2 * Math.PI))); });
  for (const t of ['pointerup', 'pointercancel']) S.addEventListener(t, e => { if (pegang?.id === e.pointerId) { pegang = null; i.setir = null; } });
  document.addEventListener('contextmenu', e => { if (aktif) e.preventDefault(); });
  return { i, lepas, baruRem: () => i.rem || performance.now() - remTerakhir < 1500, // mouse tidak bisa menahan dua tombol
    nyala(v) { aktif = v; lepas(); } };
}
