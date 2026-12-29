// Efek menu seperti di game: bunyi kecil waktu ditunjuk, dipilih, dan dimulai, kilat di tombol yang ditekan, dan foto yang ikut bergeser sedikit mengikuti mouse. Gerakannya di gaya.css.
// Bunyinya dibuat langsung, tanpa berkas, jadi tidak menambah kuota. Mengikuti setelan Suara. Browser baru membolehkan bunyi sesudah layarnya pernah ditekan
const TENANG = matchMedia('(prefers-reduced-motion:reduce)'), MOUSE = matchMedia('(hover:hover) and (pointer:fine)'), BISA = '.mobil, #ubin [data-p], .pilihan .utama, #mulaiLatihan, .jeda .menu .tombol';
export function pasangEfek(A, nyala) {
  let C = null, lama = null; const siap = () => { try { C ??= new (window.AudioContext || window.webkitAudioContext)(); if (C.state === 'suspended') C.resume(); } catch { /* tanpa suara */ } };
  const nada = (f, ke, lama, keras, tunda = 0, bentuk = 'triangle') => { const t = C.currentTime + tunda, o = C.createOscillator(), g = C.createGain(); o.type = bentuk; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(ke, t + lama); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(keras, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + lama); o.connect(g).connect(C.destination); o.start(t); o.stop(t + lama + .02); };
  const BUNYI = { tunjuk: () => nada(1500, 1250, .045, .022), pilih: () => { nada(520, 540, .09, .06); nada(780, 800, .13, .06, .055); }, mulai: () => { nada(150, 48, .32, .2, 0, 'sine'); nada(520, 1040, .2, .05); nada(1040, 1060, .24, .045, .1); } };
  const bunyi = n => { if (nyala() && C && !A.hidden) try { BUNYI[n](); } catch { /* tanpa suara */ } };
  A.addEventListener('pointerdown', siap, true); A.addEventListener('keydown', siap, true);
  // ditunjuk mouse, atau didatangi dengan papan tik
  const tunjuk = e => { const b = e.target.closest?.(BISA); if (b && b !== lama) bunyi('tunjuk'); lama = b; }; A.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') tunjuk(e); }); A.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) tunjuk(e); });
  A.addEventListener('click', e => { const b = e.target.closest(BISA); if (!b) return; bunyi(b.matches('.utama') ? 'mulai' : 'pilih'); if (TENANG.matches) return; b.classList.remove('kilat'); void b.offsetWidth; b.classList.add('kilat'); setTimeout(() => b.classList.remove('kilat'), 460); }, true);
  const L = document.getElementById('latar'); A.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !MOUSE.matches || TENANG.matches || !L.offsetWidth) return; L.style.setProperty('--gx', (.5 - e.clientX / innerWidth).toFixed(3)); L.style.setProperty('--gy', (.5 - e.clientY / innerHeight).toFixed(3)); }, { passive: true });
  return { diam() { if (C?.state === 'running') setTimeout(() => { if (A.hidden) C.suspend(); }, 600); } };
}
