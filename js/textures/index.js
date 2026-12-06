/**
 * textures.js
 * Procedural PBR Texture Suite v2 (Canvas2D -> THREE.CanvasTexture)
 * - Seamless Tileable Periodic fBm Noise untuk Aspal Kering & Basah (Zero Leopard-Spot!)
 * - Fasad Gedung Modern Indonesia 1024px (Albedo + Roughness Map kaca reflektif)
 * - Kontainer 40FT terpisah (Samping Logo, Atap Polos, Pintu Ganda Belakang)
 * - Kanstin Hitam-Putih, Paving Block, Beton, Hazard, Plat Nomor, Rambu, Cloud Sky, & Light Halo
 */

import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, anisotropy = 8, clamp = false } = {}) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = anisotropy;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

// Seamless periodic 2D value noise (100% tileable without seams!)
function makeTileableNoise(gridSize, seed) {
    const rand = seededRandom(seed);
    const grid = new Float32Array(gridSize * gridSize);
    for (let i = 0; i < grid.length; i++) grid[i] = rand();

    return (u, v) => {
        const gx = ((u % 1) + 1) % 1 * gridSize;
        const gy = ((v % 1) + 1) % 1 * gridSize;
        const x0 = Math.floor(gx) % gridSize;
        const y0 = Math.floor(gy) % gridSize;
        const x1 = (x0 + 1) % gridSize;
        const y1 = (y0 + 1) % gridSize;
        const fx = gx - Math.floor(gx);
        const fy = gy - Math.floor(gy);
        const sx = fx * fx * (3 - 2 * fx);
        const sy = fy * fy * (3 - 2 * fy);

        const n00 = grid[y0 * gridSize + x0];
        const n10 = grid[y0 * gridSize + x1];
        const n01 = grid[y1 * gridSize + x0];
        const n11 = grid[y1 * gridSize + x1];

        const nx0 = n00 + (n10 - n00) * sx;
        const nx1 = n01 + (n11 - n01) * sx;
        return nx0 + (nx1 - nx0) * sy;
    };
}

/**
 * Tekstur Aspal PBR Realistis v2 — Seamless fBm Puddles & Fine Mineral Aggregate!
 */
export function getAsphaltTextures(isWet = false, repeatX = 14, repeatY = 11) {
    const key = `asphalt_v2_${isWet ? 'wet' : 'dry'}_${repeatX}_${repeatY}`;
    if (cache.has(key)) return cache.get(key);

    const size = 512;
    const rand = seededRandom(4207);
    const nLow = makeTileableNoise(4, 101);
    const nMid = makeTileableNoise(10, 202);
    const nHigh = makeTileableNoise(24, 303);

    const aCanvas = makeCanvas(size, size);
    const rCanvas = makeCanvas(size, size);
    const bCanvas = makeCanvas(size, size);
    const aCtx = aCanvas.getContext('2d');
    const rCtx = rCanvas.getContext('2d');
    const bCtx = bCanvas.getContext('2d');

    const aImg = aCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const bImg = bCtx.createImageData(size, size);
    const ad = aImg.data, rd = rImg.data, bd = bImg.data;

    for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
            const u = x / size;
            const idx = (y * size + x) * 4;

            // Multi-octave tileable fBm (halus & natural, tidak pernah pola bintik!)
            const fbm = nLow(u, v) * 0.55 + nMid(u, v) * 0.30 + nHigh(u, v) * 0.15;
            const micro = (rand() - 0.5) * 26;
            const glint = rand() > 0.975 ? 24 : (rand() < 0.025 ? -16 : 0);

            if (isWet) {
                // Smooth realistic rain-slicked sheen: broad damp sheets + subtle wet puddles
                const puddle = Math.max(0, Math.min(1, (fbm - 0.44) * 3.4));
                const base = 24 + fbm * 16 - puddle * 9 + micro * 0.55 + glint * 0.5;
                ad[idx]     = Math.max(10, Math.min(255, base));
                ad[idx + 1] = Math.max(11, Math.min(255, base + 1));
                ad[idx + 2] = Math.max(14, Math.min(255, base + 4));
                ad[idx + 3] = 255;

                // Roughness: wet puddle = 0.08 (20), damp asphalt = 0.42 (108)
                const rVal = Math.max(18, Math.min(165, 118 - puddle * 94 + micro * 0.45));
                rd[idx] = rd[idx + 1] = rd[idx + 2] = rVal;
                rd[idx + 3] = 255;

                const bVal = Math.max(0, Math.min(255, 128 + (micro + glint) * (1 - puddle * 0.85) * 1.9));
                bd[idx] = bd[idx + 1] = bd[idx + 2] = bVal;
                bd[idx + 3] = 255;
            } else {
                const base = 44 + fbm * 18 + micro * 0.72 + glint;
                ad[idx]     = Math.max(18, Math.min(255, base));
                ad[idx + 1] = Math.max(19, Math.min(255, base + 1));
                ad[idx + 2] = Math.max(21, Math.min(255, base + 3));
                ad[idx + 3] = 255;

                const rVal = Math.max(155, Math.min(248, 214 - fbm * 26 + micro * 0.6));
                rd[idx] = rd[idx + 1] = rd[idx + 2] = rVal;
                rd[idx + 3] = 255;

                const bVal = Math.max(0, Math.min(255, 128 + (micro + glint) * 2.1));
                bd[idx] = bd[idx + 1] = bd[idx + 2] = bVal;
                bd[idx + 3] = 255;
            }
        }
    }

    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    // Subtle hairline tar seams
    aCtx.strokeStyle = isWet ? 'rgba(8,10,14,0.4)' : 'rgba(18,20,24,0.45)';
    aCtx.lineWidth = 1.1;
    for (let c = 0; c < 3; c++) {
        let cx = rand() * size, cy = rand() * size;
        aCtx.beginPath();
        aCtx.moveTo(cx, cy);
        for (let s = 0; s < 10; s++) {
            cx += (rand() - 0.5) * 42;
            cy += (rand() - 0.5) * 42;
            aCtx.lineTo(cx, cy);
        }
        aCtx.stroke();
    }

    const res = {
        map: finalizeTexture(aCanvas, { repeatX, repeatY, srgb: true }),
        roughnessMap: finalizeTexture(rCanvas, { repeatX, repeatY, srgb: false }),
        bumpMap: finalizeTexture(bCanvas, { repeatX, repeatY, srgb: false })
    };
    cache.set(key, res);
    return res;
}

/**
 * Tekstur Kanstin (Curb) Belang Hitam-Putih Khas Indonesia
 */
export function getCurbTextures(repeatX = 12) {
    const key = `curb_${repeatX}`;
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 128;
    const rand = seededRandom(1102);
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const bumpCanvas = makeCanvas(w, h);
    const bCtx = bumpCanvas.getContext('2d');

    const stripeW = w / 2;
    ctx.fillStyle = '#dadbd6';
    ctx.fillRect(0, 0, stripeW, h);
    ctx.fillStyle = '#22252a';
    ctx.fillRect(stripeW, 0, stripeW, h);

    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(stripeW - 3, 0, 6, h);
    ctx.fillRect(0, 0, 3, h);

    const grime = ctx.createLinearGradient(0, h, 0, 0);
    grime.addColorStop(0, 'rgba(18,16,14,0.45)');
    grime.addColorStop(0.35, 'rgba(18,16,14,0.08)');
    grime.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = grime;
    ctx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(stripeW - 3, 0, 6, h);

    for (let i = 0; i < 1800; i++) {
        const x = rand() * w, y = rand() * h;
        const a = rand() * 0.13;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
        ctx.fillRect(x, y, 2, 2);
    }

    const res = {
        map: finalizeTexture(canvas, { repeatX, repeatY: 1, srgb: true }),
        bumpMap: finalizeTexture(bumpCanvas, { repeatX, repeatY: 1, srgb: false })
    };
    cache.set(key, res);
    return res;
}

/**
 * Tekstur Paving Block Trotoar
 */
export function getPavingTextures(repeatX = 16, repeatY = 2) {
    const key = `paving_${repeatX}_${repeatY}`;
    if (cache.has(key)) return cache.get(key);

    const size = 256;
    const rand = seededRandom(8841);
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const bumpCanvas = makeCanvas(size, size);
    const bCtx = bumpCanvas.getContext('2d');

    ctx.fillStyle = '#52565c';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#2a2a2a';
    bCtx.fillRect(0, 0, size, size);

    const rows = 8, cols = 4;
    const bw = size / cols, bh = size / rows;

    for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw / 2);
        for (let c = -1; c <= cols; c++) {
            const x = c * bw + offset;
            const y = r * bh;
            const tone = 114 + Math.floor(rand() * 26);
            const warm = Math.floor((rand() - 0.5) * 10);
            ctx.fillStyle = `rgb(${tone + warm}, ${tone}, ${tone - 4})`;
            ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);

            const bv = 155 + Math.floor(rand() * 28);
            bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
            bCtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        }
    }

    for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }

    const res = {
        map: finalizeTexture(canvas, { repeatX, repeatY, srgb: true }),
        bumpMap: finalizeTexture(bumpCanvas, { repeatX, repeatY, srgb: false })
    };
    cache.set(key, res);
    return res;
}

/**
 * Tekstur Beton Arsitektur (Pilar Mall, Tembok, Dermaga)
 */
export function getConcreteTextures(repeatX = 2, repeatY = 2) {
    const key = `concrete_${repeatX}_${repeatY}`;
    if (cache.has(key)) return cache.get(key);

    const size = 256;
    const rand = seededRandom(5513);
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const bump = makeCanvas(size, size);
    const bCtx = bump.getContext('2d');

    ctx.fillStyle = '#92969c';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 32; i++) {
        const x = rand() * size, y = rand() * size, rad = 18 + rand() * 52;
        const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
        const c = 122 + Math.floor(rand() * 38);
        g.addColorStop(0, `rgba(${c},${c},${c + 2},0.2)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Panel seam lines
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size / 2 - 1);
    ctx.strokeRect(1, size / 2, size - 2, size / 2 - 1);

    for (let i = 0; i < 2400; i++) {
        const x = rand() * size, y = rand() * size;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y, 2, 2);
        bCtx.fillStyle = rand() > 0.5 ? 'rgba(170,170,170,0.35)' : 'rgba(85,85,85,0.35)';
        bCtx.fillRect(x, y, 2, 2);
    }

    const res = {
        map: finalizeTexture(canvas, { repeatX, repeatY, srgb: true }),
        bumpMap: finalizeTexture(bump, { repeatX, repeatY, srgb: false })
    };
    cache.set(key, res);
    return res;
}

/**
 * Strip Hazard Kuning-Hitam Diagonal
 */
export function getHazardStripeTexture(repeatX = 2, repeatY = 1) {
    const key = `hazard_${repeatX}_${repeatY}`;
    if (cache.has(key)) return cache.get(key);

    const size = 256;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#18181b';
    const stripe = 32;
    for (let i = -size; i < size * 2; i += stripe * 2) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + stripe, 0);
        ctx.lineTo(i + stripe - size, size);
        ctx.lineTo(i - size, size);
        ctx.closePath();
        ctx.fill();
    }

    const rand = seededRandom(7742);
    for (let i = 0; i < 650; i++) {
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(rand() * size, rand() * size, 3, 2);
    }

    const tex = finalizeTexture(canvas, { repeatX, repeatY, srgb: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Kontainer Baja Bergelombang 3-Sisi: Side (Logo), Plain (Atap/Depan), & Rear Doors!
 */
export function getContainerTextures() {
    const key = 'container_v2_set';
    if (cache.has(key)) return cache.get(key);

    // 1. Sisi Samping (Bergelombang + Logo Logistik + DOT Stripe)
    const w = 1024, h = 512;
    const sideC = makeCanvas(w, h);
    const sCtx = sideC.getContext('2d');
    const bumpC = makeCanvas(w, h);
    const bCtx = bumpC.getContext('2d');

    const drawCorrugation = (ctx, bc, baseColor) => {
        ctx.fillStyle = baseColor;
        ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 18) {
            const g = ctx.createLinearGradient(x, 0, x + 18, 0);
            g.addColorStop(0, 'rgba(0,0,0,0.24)');
            g.addColorStop(0.35, 'rgba(255,255,255,0.12)');
            g.addColorStop(0.75, 'rgba(0,0,0,0.18)');
            g.addColorStop(1, 'rgba(255,255,255,0.04)');
            ctx.fillStyle = g;
            ctx.fillRect(x, 28, 18, h - 56);

            if (bc) {
                const bg = bc.createLinearGradient(x, 0, x + 18, 0);
                bg.addColorStop(0, '#303030');
                bg.addColorStop(0.4, '#e0e0e0');
                bg.addColorStop(0.85, '#404040');
                bg.addColorStop(1, '#303030');
                bc.fillStyle = bg;
                bc.fillRect(x, 28, 18, h - 56);
            }
        }
        ctx.fillStyle = '#16316e';
        ctx.fillRect(0, 0, w, 30);
        ctx.fillRect(0, h - 30, w, 30);
    };

    drawCorrugation(sCtx, bCtx, '#1d469e');
    sCtx.fillStyle = 'rgba(255,255,255,0.92)';
    sCtx.font = 'bold 62px Outfit, sans-serif';
    sCtx.fillText('NUSANTARA CARGO', 120, 232);
    sCtx.fillStyle = '#facc15';
    sCtx.fillRect(120, 252, 420, 10);
    sCtx.fillStyle = 'rgba(255,255,255,0.78)';
    sCtx.font = '600 22px monospace';
    sCtx.fillText('ISO 40FT  •  IDN-LOGISTICS  •  MAX GROSS 30,480 KG', 120, 302);
    for (let x = 24; x < w - 24; x += 64) {
        sCtx.fillStyle = ((x - 24) / 64) % 2 === 0 ? '#ef4444' : '#f8fafc';
        sCtx.fillRect(x, h - 24, 52, 11);
    }

    // 2. Atap & Depan Polos (tanpa tulisan terbalik di atap!)
    const plainC = makeCanvas(w, h);
    drawCorrugation(plainC.getContext('2d'), null, '#1a3f8f');

    // 3. Pintu Belakang Kontainer (Twin Doors + 4 Locking Bars + Reflektor)
    const rearC = makeCanvas(512, 512);
    const rCtx = rearC.getContext('2d');
    rCtx.fillStyle = '#1b4294';
    rCtx.fillRect(0, 0, 512, 512);
    // Steel frame border
    rCtx.strokeStyle = '#11295e';
    rCtx.lineWidth = 24;
    rCtx.strokeRect(12, 12, 488, 488);
    // Center rubber door split
    rCtx.fillStyle = '#0f172a';
    rCtx.fillRect(252, 20, 8, 472);
    // 4 vertical steel locking rods + handles
    [82, 185, 327, 430].forEach((rx) => {
        rCtx.fillStyle = '#cbd5e1';
        rCtx.fillRect(rx - 5, 24, 10, 464);
        rCtx.fillStyle = '#64748b';
        rCtx.fillRect(rx - 14, 340, 28, 12);
    });
    // Container serial code top right
    rCtx.fillStyle = '#f8fafc';
    rCtx.font = 'bold 20px monospace';
    rCtx.fillText('NSCR 408291 4', 280, 74);
    rCtx.fillText('45G1', 280, 104);
    // Reflective red-white bottom bar
    for (let x = 30; x < 480; x += 48) {
        rCtx.fillStyle = ((x - 30) / 48) % 2 === 0 ? '#ef4444' : '#f8fafc';
        rCtx.fillRect(x, 458, 38, 16);
    }

    const res = {
        sideMap: finalizeTexture(sideC, { srgb: true, clamp: true }),
        plainMap: finalizeTexture(plainC, { srgb: true, clamp: true }),
        rearMap: finalizeTexture(rearC, { srgb: true, clamp: true }),
        bumpMap: finalizeTexture(bumpC, { srgb: false, clamp: true })
    };
    cache.set(key, res);
    return res;
}

/**
 * Plat Nomor Indonesia Realistis
 */
export function getLicensePlateTexture(plateText = 'B 458 NYT', expiry = '08·29') {
    const key = `plate_${plateText}`;
    if (cache.has(key)) return cache.get(key);

    const w = 256, h = 84;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, w / 2, 34);

    ctx.font = '700 16px monospace';
    ctx.fillText(expiry, w / 2, 65);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Marka Target Parkir Realistis di Atas Aspal
 */
export function getParkingTargetTexture() {
    const key = 'parking_target_decal';
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 1024;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fillRect(22, 22, w - 44, h - 44);

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 22;
    const cLen = 90;
    [
        [24, 24, 1, 1],
        [w - 24, 24, -1, 1],
        [24, h - 24, 1, -1],
        [w - 24, h - 24, -1, -1]
    ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx + dx * cLen, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * cLen);
        ctx.stroke();
    });

    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.font = '800 220px Outfit, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', w / 2, h / 2 - 20);

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 55, h / 2 + 150);
    ctx.lineTo(w / 2, h / 2 + 105);
    ctx.lineTo(w / 2 + 55, h / 2 + 150);
    ctx.stroke();

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Real Alpha-Channel Soft Rounded-Rect Contact AO Shadow (ZERO white box bug!)
 */
export function getContactShadowTexture() {
    const key = 'contact_shadow_ao_v2';
    if (cache.has(key)) return cache.get(key);

    const w = 256, h = 512;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Multi-pass soft car-shaped contact shadow (gelap di tengah bawah bodi, pudar lembut ke pinggir!)
    const layers = [
        { rx: 56, ry: 175, blur: 36, alpha: 0.55 },
        { rx: 46, ry: 158, blur: 18, alpha: 0.65 },
        { rx: 38, ry: 138, blur: 8,  alpha: 0.45 }
    ];
    layers.forEach((l) => {
        ctx.save();
        ctx.filter = `blur(${l.blur}px)`;
        ctx.fillStyle = `rgba(0, 0, 0, ${l.alpha})`;
        ctx.beginPath();
        ctx.roundRect(w / 2 - l.rx, h / 2 - l.ry, l.rx * 2, l.ry * 2, 34);
        ctx.fill();
        ctx.restore();
    });

    const tex = finalizeTexture(canvas, { srgb: false, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Fasad Gedung Modern Indonesia 1024px (Albedo + Roughness Map kaca reflektif + Emissive malam!)
 * Didesain untuk di-tile secara proporsional dengan dimensi gedung agar skala jendela 100% realistis!
 */
export function getBuildingFacadeTextures(variant = 0, repeatX = 2, repeatY = 2, isNight = false) {
    const key = `facade_v2_${variant}_${repeatX}_${repeatY}_${isNight ? 'n' : 'd'}`;
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 512;
    const rand = seededRandom(300 + variant * 131);
    const aCanvas = makeCanvas(w, h);
    const rCanvas = makeCanvas(w, h);
    const eCanvas = makeCanvas(w, h);
    const aCtx = aCanvas.getContext('2d');
    const rCtx = rCanvas.getContext('2d');
    const eCtx = eCanvas.getContext('2d');

    const palettes = [
        { wall: '#d8d4cc', pier: '#b7b2a8', sill: '#78756e', glassTop: '#243447', glassBot: '#0f172a' }, // Modern Ruko/Office Warm Concrete
        { wall: '#c7cfd9', pier: '#9aa5b4', sill: '#475569', glassTop: '#1e3a5f', glassBot: '#0b1628' }, // Jakarta Glass-Concrete Tower
        { wall: '#cfc5b8', pier: '#a89b8a', sill: '#57534e', glassTop: '#263544', glassBot: '#111827' }, // Commercial Plaza / Apartment
        { wall: '#adb8c7', pier: '#7e8c9e', sill: '#334155', glassTop: '#1b3654', glassBot: '#0c1829' }  // Modern Mall / Office
    ];
    const p = palettes[variant % palettes.length];

    // Base matte concrete wall
    aCtx.fillStyle = p.wall;
    aCtx.fillRect(0, 0, w, h);
    rCtx.fillStyle = '#dcdcdc'; // matte concrete
    rCtx.fillRect(0, 0, w, h);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, w, h);

    // 4 stories × 4 realistic human-scale window bays per tile (~12m × 12m tile!)
    const floors = 4;
    const bays = 4;
    const fh = h / floors;
    const bw = w / bays;

    for (let f = 0; f < floors; f++) {
        const y = f * fh;

        // Horizontal concrete slab ledge + subtle under-shadow
        aCtx.fillStyle = p.pier;
        aCtx.fillRect(0, y, w, 16);
        aCtx.fillStyle = 'rgba(0,0,0,0.18)';
        aCtx.fillRect(0, y + 16, w, 6);

        for (let b = 0; b < bays; b++) {
            const x = b * bw;

            // Vertical structural column pier
            aCtx.fillStyle = p.pier;
            aCtx.fillRect(x, y, 14, fh);

            const wx = x + 20;
            const wy = y + 26;
            const ww = bw - 34;
            const wh = fh - 40;

            // Recessed window shadow
            aCtx.fillStyle = '#1e2430';
            aCtx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

            // Glass gradient (real reflection + interior blind hints)
            const g = aCtx.createLinearGradient(wx, wy, wx, wy + wh);
            const lit = isNight && rand() > 0.56;
            if (lit) {
                const warmTone = rand() > 0.4 ? '#fde68a' : '#fed7aa';
                g.addColorStop(0, warmTone);
                g.addColorStop(1, '#b45309');
                eCtx.fillStyle = rand() > 0.4 ? 'rgba(255, 224, 150, 0.85)' : 'rgba(255, 198, 120, 0.72)';
                eCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
            } else {
                g.addColorStop(0, p.glassTop);
                g.addColorStop(0.55, p.glassBot);
                g.addColorStop(1, '#090e17');
            }
            aCtx.fillStyle = g;
            aCtx.fillRect(wx, wy, ww, wh);

            // Subtle interior curtains/blinds on upper half of glass
            if (!lit && rand() > 0.4) {
                aCtx.fillStyle = 'rgba(255,255,255,0.06)';
                aCtx.fillRect(wx + 2, wy + 2, ww - 4, wh * (0.25 + rand() * 0.25));
            }

            // Glass is glossy in roughnessMap! (dark = smooth reflective glass!)
            rCtx.fillStyle = '#1c1c1c';
            rCtx.fillRect(wx, wy, ww, wh);

            // Aluminum mullions (window frames)
            aCtx.strokeStyle = p.sill;
            aCtx.lineWidth = 3;
            aCtx.strokeRect(wx, wy, ww, wh);
            aCtx.beginPath();
            aCtx.moveTo(wx + ww / 2, wy);
            aCtx.lineTo(wx + ww / 2, wy + wh);
            aCtx.moveTo(wx, wy + wh * 0.68);
            aCtx.lineTo(wx + ww, wy + wh * 0.68);
            aCtx.stroke();

            // Window sill
            aCtx.fillStyle = p.sill;
            aCtx.fillRect(wx - 4, wy + wh + 1, ww + 8, 5);
        }
    }

    // Subtle concrete weathering speckles
    for (let i = 0; i < 2000; i++) {
        aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
        aCtx.fillRect(rand() * w, rand() * h, 2, 2);
    }

    const res = {
        map: finalizeTexture(aCanvas, { repeatX, repeatY, srgb: true }),
        roughnessMap: finalizeTexture(rCanvas, { repeatX, repeatY, srgb: false }),
        emissiveMap: finalizeTexture(eCanvas, { repeatX, repeatY, srgb: true })
    };
    cache.set(key, res);
    return res;
}

/**
 * Tekstur Awan Tipis Realistis untuk Langit Siang & Sore
 */
export function getCloudDomeTexture() {
    const key = 'sky_clouds_tex';
    if (cache.has(key)) return cache.get(key);

    const size = 512;
    const n1 = makeTileableNoise(5, 701);
    const n2 = makeTileableNoise(12, 709);
    const n3 = makeTileableNoise(26, 719);

    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
        const v = y / size;
        for (let x = 0; x < size; x++) {
            const u = x / size;
            const idx = (y * size + x) * 4;
            const fbm = n1(u, v) * 0.56 + n2(u, v) * 0.30 + n3(u, v) * 0.14;
            // Soft wispy cloud threshold
            const c = Math.max(0, Math.min(1, (fbm - 0.50) * 3.1));
            const alpha = Math.pow(c, 1.35) * 190;
            // Fade near edges so dome blends softly into horizon
            const distCenter = Math.hypot(u - 0.5, v - 0.5) * 2;
            const edgeFade = Math.max(0, Math.min(1, 1 - Math.pow(distCenter, 2.2)));
            d[idx] = 255;
            d[idx + 1] = 252;
            d[idx + 2] = 248;
            d[idx + 3] = Math.round(alpha * edgeFade);
        }
    }
    ctx.putImageData(img, 0, 0);
    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Tekstur Soft Radial Glow Halo untuk Lampu PJU Malam Hari
 */
export function getLightHaloTexture() {
    const key = 'light_halo_glow';
    if (cache.has(key)) return cache.get(key);

    const size = 128;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255, 240, 200, 0.95)');
    g.addColorStop(0.22, 'rgba(255, 210, 130, 0.45)');
    g.addColorStop(0.6, 'rgba(255, 175, 80, 0.12)');
    g.addColorStop(1.0, 'rgba(255, 160, 60, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Tekstur AR Park Assist Trajectory Ribbon (garis tepi jalur ban + fade-out halus)
 */
export function getTrajectoryRibbonTexture() {
    const key = 'ar_trajectory_ribbon';
    if (cache.has(key)) return cache.get(key);

    const w = 256, h = 512;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Soft center fill fading smoothly toward the far end (y = 0 = far, y = h = near)
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.24)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(18, 0, w - 36, h);

    // Crisp dashed wheel-track rails on left & right edges
    const edgeGrad = ctx.createLinearGradient(0, h, 0, 0);
    edgeGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
    edgeGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.72)');
    edgeGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = edgeGrad;
    for (let y = 16; y < h; y += 44) {
        ctx.fillRect(8, y, 12, 28);
        ctx.fillRect(w - 20, y, 12, 28);
    }

    // Subtle distance cross-ticks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    [130, 260, 390].forEach((y) => ctx.fillRect(26, y, w - 52, 4));

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Tekstur Fasad Ruko / Kafe 2-Lantai Khas Indonesia (BSD / PIK / Jaksel)
 */
export function getRukoStorefrontTexture(shopName = 'KOPI NUSANTARA', accentColor = '#1e3a5f', isNight = false) {
    const key = `ruko_${shopName}_${isNight ? 'n' : 'd'}`;
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 512;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    // Warm cream modern plaster upper facade
    ctx.fillStyle = '#e5e0d8';
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical architectural grooves on upper floor
    ctx.fillStyle = '#d4cec4';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 3, 240);

    // 2nd Floor Recessed Modern Windows + Balcony Rail
    ctx.fillStyle = isNight ? '#fde68a' : '#1e2f42';
    ctx.fillRect(36, 42, 195, 142);
    ctx.fillRect(280, 42, 195, 142);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 42, 195, 142);
    ctx.strokeRect(280, 42, 195, 142);
    // Mullions
    ctx.beginPath();
    ctx.moveTo(133, 42); ctx.lineTo(133, 184);
    ctx.moveTo(377, 42); ctx.lineTo(377, 184);
    ctx.stroke();

    // Signboard fascia band (middle)
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 218, w, 74);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 34px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shopName, w / 2, 256);

    // Ground floor large glass storefront & entrance door
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 292, w, 220);

    const gGlass = ctx.createLinearGradient(0, 308, 0, 504);
    if (isNight) {
        gGlass.addColorStop(0, '#fef08a');
        gGlass.addColorStop(1, '#ca8a04');
    } else {
        gGlass.addColorStop(0, '#2a3d52');
        gGlass.addColorStop(0.6, '#172330');
        gGlass.addColorStop(1, '#0e1621');
    }
    ctx.fillStyle = gGlass;
    ctx.fillRect(22, 308, 286, 194);
    ctx.fillRect(326, 308, 164, 194);

    // Glass reflection diagonal streak
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(45, 308); ctx.lineTo(115, 308); ctx.lineTo(65, 502); ctx.lineTo(22, 502);
    ctx.closePath();
    ctx.fill();

    // Door handle bar
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(342, 392, 8, 44);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Tekstur Rambu Lalu Lintas Indonesia
 */
export function getRoadSignTexture(type = 'P') {
    const key = `sign_${type}`;
    if (cache.has(key)) return cache.get(key);

    const size = 256;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');

    if (type === 'P') {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14;
        ctx.strokeRect(14, 14, size - 28, size - 28);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 165px Outfit, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', size / 2, size / 2 + 6);
    } else if (type === '20') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 122, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 108, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 105px Outfit, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('20', size / 2, size / 2 + 4);
    } else if (type === 'SATPAS') {
        ctx.fillStyle = '#0f3d7a';
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 10;
        ctx.strokeRect(10, 10, size - 20, size - 20);
        ctx.fillStyle = '#facc15';
        ctx.font = '800 36px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('UJIAN SIM A', size / 2, 88);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 26px Outfit, sans-serif';
        ctx.fillText('SATPAS PRAKTIK', size / 2, 144);
        ctx.font = '600 19px Outfit, sans-serif';
        ctx.fillStyle = '#93c5fd';
        ctx.fillText('UTAMAKAN SELAMAT', size / 2, 196);
    } else {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 14;
        ctx.strokeRect(14, 14, size - 28, size - 28);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 64px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(type, size / 2, size / 2);
    }

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Tekstur Layar Speedometer Digital OEM di dalam Kabin RHD
 */
export function getCockpitGaugeTexture() {
    const key = 'cockpit_gauge_oem';
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 160;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#080e18';
    ctx.fillRect(0, 0, w, h);

    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 240);
    bg.addColorStop(0, '#0f2744');
    bg.addColorStop(1, '#060a12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    [115, 397].forEach((cx, idx) => {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, 88, 56, Math.PI * 0.78, Math.PI * 2.22);
        ctx.stroke();

        ctx.strokeStyle = idx === 0 ? '#38bdf8' : '#10b981';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(cx, 88, 56, Math.PI * 0.78, Math.PI * (idx === 0 ? 1.25 : 1.05));
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '700 22px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(idx === 0 ? '1.1' : '0', cx, 94);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 11px sans-serif';
        ctx.fillText(idx === 0 ? 'x1000 RPM' : 'KM/H', cx, 114);
    });

    ctx.fillStyle = '#0c1b2e';
    ctx.fillRect(198, 28, 116, 104);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(198, 28, 116, 104);

    ctx.fillStyle = '#10b981';
    ctx.font = '700 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY • ECO', w / 2, 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px monospace';
    ctx.fillText('P R N D', w / 2, 92);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px monospace';
    ctx.fillText('ODO 12,480 KM', w / 2, 118);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Tekstur Layar Head Unit Infotainment (Navigasi Peta Indonesia + Musik)
 */
export function getCockpitNavTexture() {
    const key = 'cockpit_nav_oem';
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 288;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0d1522';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#070b13';
    ctx.fillRect(0, 0, 62, h);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('14:25', 31, 32);
    ['#10b981', '#3b82f6', '#f59e0b'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.roundRect(15, 72 + i * 62, 32, 32, 8);
        ctx.fill();
    });

    ctx.fillStyle = '#132033';
    ctx.fillRect(68, 10, 290, 268);

    ctx.strokeStyle = '#24364f';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(68, 120); ctx.lineTo(358, 120);
    ctx.moveTo(68, 210); ctx.lineTo(358, 210);
    ctx.moveTo(155, 10); ctx.lineTo(155, 278);
    ctx.moveTo(275, 10); ctx.lineTo(275, 278);
    ctx.stroke();

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(155, 260);
    ctx.lineTo(155, 120);
    ctx.lineTo(275, 120);
    ctx.lineTo(275, 45);
    ctx.stroke();

    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.roundRect(78, 20, 270, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('↱ 150m Jl. Boulevard BSD', 94, 48);

    ctx.fillStyle = '#162235';
    ctx.beginPath();
    ctx.roundRect(368, 10, 134, 150, 12);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('NYETIR AUDIO', 380, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('Lo-Fi Jakarta', 380, 68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12px sans-serif';
    ctx.fillText('FM 98.7 • Stereo', 380, 92);

    ctx.fillStyle = '#162235';
    ctx.beginPath();
    ctx.roundRect(368, 170, 134, 108, 12);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px sans-serif';
    ctx.fillText('AUTO CLIMATE', 380, 198);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 32px monospace';
    ctx.fillText('22°C', 380, 245);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}


/**
 * Livery Samping Mobil Patroli Satlantas Polri Terbaru (Keputusan Kakorlantas):
 * Putih terang (Arctic White) + Strip Biru Polantas + Grafis Panah Putih Menyala (tanpa merah!)
 */
export function getPoliceSideLiveryTexture(unitCode = '1204') {
    const key = `police_side_v2_${unitCode}`;
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 128;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    // Strip biru tua resmi Polantas + list tipis perak/putih
    ctx.fillStyle = '#0f3d91';
    ctx.fillRect(0, 56, w, 46);
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(0, 50, w, 4);

    // Grafis tanda panah putih menyala di sisi kanan & kiri (makna petunjuk/perintah Permenhub!)
    ctx.fillStyle = '#ffffff';
    [32, 66, 412, 446].forEach((ax) => {
        ctx.beginPath();
        ctx.moveTo(ax, 64);
        ctx.lineTo(ax + 18, 64);
        ctx.lineTo(ax + 30, 79);
        ctx.lineTo(ax + 18, 94);
        ctx.lineTo(ax, 94);
        ctx.lineTo(ax + 12, 79);
        ctx.closePath();
        ctx.fill();
    });

    // Tulisan POLISI tegas di atas strip biru
    ctx.fillStyle = '#0f3d91';
    ctx.font = '800 36px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLISI', w * 0.44, 27);

    // Subtext POLANTAS / SATLANTAS di dalam strip biru
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px Inter, Arial, sans-serif';
    ctx.fillText(`POLANTAS • UNIT ${unitCode}`, w * 0.50, 79);

    // Emblem perisai Polri emas-biru
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(w * 0.78, 27, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f3d91';
    ctx.beginPath();
    ctx.arc(w * 0.78, 27, 9, 0, Math.PI * 2);
    ctx.fill();

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Stiker Kap Mesin Mobil Polisi (Biru Polantas + Panah Putih + POLISI)
 */
export function getPoliceHoodTexture() {
    const key = 'police_hood_v2';
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 256;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0f3d91';
    ctx.fillRect(36, 154, w - 72, 32);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(52, 167, w - 104, 6);

    ctx.fillStyle = '#0f3d91';
    ctx.font = '800 84px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLISI', w / 2, 92);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Plat Nomor Dinas Resmi Polri (TNKB Polri):
 * Dasar HITAM + Bingkai KUNING + Lambang Polri Emas di sisi kiri + Nomor Putih (contoh: 1204-VII)
 */
export function getPolicePlateTexture(code = '1204-VII') {
    const key = `police_plate_${code}`;
    if (cache.has(key)) return cache.get(key);

    const w = 256, h = 80;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, w, h);

    // Bingkai garis kuning khas TNKB Polri
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // Lambang perisai Polri di sisi kiri plat
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(34, 18);
    ctx.lineTo(50, 24);
    ctx.lineTo(46, 52);
    ctx.lineTo(34, 62);
    ctx.lineTo(22, 52);
    ctx.lineTo(18, 24);
    ctx.closePath();
    ctx.fill();

    // Nomor dinas putih tegas
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, w * 0.58, h * 0.52);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Fasad Gedung Utama SATPAS / Monitoring Center E-Drives Polri
 */
export function getSatpasBuildingFacadeTexture(isNight = false) {
    const key = `satpas_facade_${isNight ? 'n' : 'd'}`;
    if (cache.has(key)) return cache.get(key);

    const w = 1024, h = 512;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e8eaee';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#0c2a5b';
    ctx.fillRect(0, 0, w, 92);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 88, w, 8);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 38px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SATPAS POLRI • PELAYANAN & UJIAN SIM A', w / 2, 46);

    const winGrad = ctx.createLinearGradient(0, 120, 0, 265);
    if (isNight) {
        winGrad.addColorStop(0, '#93c5fd');
        winGrad.addColorStop(1, '#1e3a8a');
    } else {
        winGrad.addColorStop(0, '#1e3a5f');
        winGrad.addColorStop(1, '#0f172a');
    }
    ctx.fillStyle = winGrad;
    ctx.fillRect(48, 122, w - 96, 138);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 122, w - 96, 138);
    for (let x = 200; x < w - 100; x += 156) {
        ctx.beginPath(); ctx.moveTo(x, 122); ctx.lineTo(x, 260); ctx.stroke();
    }

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(280, 272, 464, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px monospace';
    ctx.fillText('E-DRIVES MONITORING CENTER • LIVE SENSOR', w / 2, 289);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 318, w, 194);

    [72, 340, 684].forEach((bx, idx) => {
        const bw = idx === 1 ? 304 : 228;
        ctx.fillStyle = isNight ? '#fef08a' : '#182638';
        ctx.fillRect(bx, 336, bw, 168);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 5;
        ctx.strokeRect(bx, 336, bw, 168);
    });

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 42, 336); ctx.lineTo(w / 2 - 42, 504);
    ctx.moveTo(w / 2 + 42, 336); ctx.lineTo(w / 2 + 42, 504);
    ctx.stroke();

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Spanduk Gapura Masuk Arena SATPAS SIM A
 */
export function getSatpasGapuraBannerTexture() {
    const key = 'satpas_gapura_banner';
    if (cache.has(key)) return cache.get(key);

    const w = 1024, h = 192;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0b244e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = '#facc15';
    ctx.font = '700 28px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KORLANTAS POLRI • SATPAS UJIAN PRAKTIK', w / 2, 62);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 56px Inter, Arial, sans-serif';
    ctx.fillText('ARENA SIM A  (E-DRIVES)', w / 2, 134);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Papan LED Digital E-Drives di pinggir lintasan SATPAS
 */
export function getEDrivesBoardTexture() {
    const key = 'satpas_edrives_led';
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 256;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#0f2744';
    ctx.fillRect(20, 20, w - 40, 46);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SATPAS E-DRIVES TELEMETRY', w / 2, 50);

    ctx.fillStyle = '#10b981';
    ctx.font = '800 42px monospace';
    ctx.fillText('SENSOR AKTIF', w / 2, 128);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 20px monospace';
    ctx.fillText('1. JALUR SEMPIT  •  2. ZIG-ZAG', w / 2, 184);
    ctx.fillText('3. PARKIR SERI   •  4. TANJAKAN', w / 2, 218);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Marka Tulisan Cat Aspal (START, STOP, ZIG-ZAG, JALUR SEMPIT, PARKIR SERI, TANJAKAN)
 */
export function getAsphaltStencilTexture(label, color = '#f8fafc') {
    const key = `stencil_${label}_${color}`;
    if (cache.has(key)) return cache.get(key);

    const w = 512, h = 160;
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = color;
    ctx.font = '800 72px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.88;
    ctx.fillText(label, w / 2, h / 2);

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}

/**
 * Marka Yellow Box Junction Resmi Satpas / Persimpangan Indonesia
 */
export function getYellowBoxTexture() {
    const key = 'yellow_box_junction';
    if (cache.has(key)) return cache.get(key);

    const size = 512;
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(234, 179, 8, 0.88)';
    ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, size - 24, size - 24);

    ctx.lineWidth = 12;
    ctx.beginPath();
    for (let i = -size; i < size * 2; i += 84) {
        ctx.moveTo(i, 16);
        ctx.lineTo(i + size - 32, size - 16);
        ctx.moveTo(i + size - 32, 16);
        ctx.lineTo(i, size - 16);
    }
    ctx.stroke();

    const tex = finalizeTexture(canvas, { srgb: true, clamp: true });
    cache.set(key, tex);
    return tex;
}
