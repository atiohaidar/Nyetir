// Aspal yang disiram di latihan drift, supaya kelihatan persis di mana bannya licin: gelap, mengilap, dan ada genangan tipisnya. Licinnya sendiri di Tabrakan.ban (tepiBasah dan licin di js/tanah.js), dengan bentuk yang sama.
import * as T from 'three';
import { tepiBasah } from './tanah.js';
const PANJANG = 256, lembut = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
// derau halus yang tetap, supaya pinggirnya tidak lurus dan genangannya tidak seragam
const acak = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }, derau = (x, y) => { const i = Math.floor(x), j = Math.floor(y), p = lembut(x - i), q = lembut(y - j); return (acak(i, j) * (1 - p) + acak(i + 1, j) * p) * (1 - q) + (acak(i, j + 1) * (1 - p) + acak(i + 1, j + 1) * p) * q; };
export function bidangBasah(B, K) {
  const n = PANJANG, D = new Uint8Array(n * n * 4), P = B.p + .6, L = B.l + .6, ke = (u, v) => { const a = (u * 2 - 1) * P, b = (v * 2 - 1) * L; return [B.x + a * B.c - b * B.s, B.y + a * B.s + b * B.c]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [x, y] = ke((i + .5) / n, (j + .5) / n), kasar = derau(x * 1.3, y * 1.3) * .6 + derau(x * 3.1 + 9, y * 3.1) * .4, genang = lembut((derau(x * .42 + 5, y * .42) * .7 + derau(x * 1.1, y * 1.1 + 3) * .3 - .5) * 5), ada = lembut((-tepiBasah(B, x, y) + .25 - kasar * .5) / .35); D.set([0, 60 + 95 * (1 - genang) + 30 * kasar, 0, 255 * ada * (.62 + .2 * genang)], (j * n + i) * 4); }  // hijau = kekasaran, alfa = pekatnya
  const peta = new T.DataTexture(D, n, n); peta.magFilter = T.LinearFilter; peta.minFilter = T.LinearMipmapLinearFilter; peta.generateMipmaps = true; peta.anisotropy = 8; peta.needsUpdate = true;
  const g = new T.PlaneGeometry(2 * P, 2 * L, Math.ceil(P), Math.ceil(L)), a = g.attributes.position, uv = g.attributes.uv; g.setAttribute('normal', a.clone()); for (let i = 0; i < a.count; i++) { const [x, y] = ke(uv.getX(i), uv.getY(i)); a.setXYZ(i, x, K.tinggi(x, y) + .012, -y); g.attributes.normal.setXYZ(i, 0, 1, 0); }
  const b = new T.MeshStandardMaterial({ color: 0x23262a, roughness: 1, roughnessMap: peta, metalness: 0, map: null, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, envMapIntensity: 1.1 });
  b.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n diffuseColor.a *= texelRoughness.a;'); };  // alfanya dari peta yang sama
  const m = new T.Mesh(g, b); m.name = 'basah'; m.renderOrder = 2; m.receiveShadow = true; m.userData.lepas = () => { peta.dispose(); b.dispose(); }; return m;
}
