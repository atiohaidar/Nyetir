/**
 * world/satpasProps.js
 * Arsitektur & Fasilitas Resmi Lapangan SATPAS SIM A Korlantas Polri (E-Drives):
 * - Gedung Utama SATPAS + Ruang Monitoring Center kaca panoramik
 * - Gapura Masuk "SATPAS POLRI • ARENA SIM A (E-DRIVES)"
 * - Papan LED Digital E-Drives Telemetry
 * - Tenda Penguji Biru Satpas + Meja Penguji
 * - Jembatan Uji Tanjakan 3D (Hill-Start Ramp ~12°, tinggi 1.4m, kotak STOP kuning tengah tanjakan!)
 */

import * as THREE from 'three';
import {
    getSatpasBuildingFacadeTexture,
    getSatpasGapuraBannerTexture,
    getEDrivesBoardTexture,
    getConcreteTextures,
    getHazardStripeTexture,
    getAsphaltStencilTexture
} from '../textures/index.js';

export function createSatpasMainBuilding(x, yPhys, isNight = false, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const sideMat = new THREE.MeshStandardMaterial({ color: 0xe2e6ec, roughness: 0.85 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x0c2a5b, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.4, roughness: 0.35 });
    const frontMat = new THREE.MeshStandardMaterial({
        map: getSatpasBuildingFacadeTexture(isNight),
        roughness: 0.42,
        metalness: 0.12
    });

    const w = 28, h = 10.2, d = 10.5;
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        [sideMat, sideMat, navyMat, sideMat, frontMat, sideMat]
    );
    body.position.y = h / 2;
    body.receiveShadow = true;
    group.add(body);

    // Kanopi teras depan lobi SATPAS + 4 pilar masuk
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.38, 3.6), navyMat);
    canopy.position.set(0, 4.15, d / 2 + 1.6);
    group.add(canopy);
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.10, 3.7), goldMat);
    goldTrim.position.set(0, 4.38, d / 2 + 1.6);
    group.add(goldTrim);

    [-5.4, -2.0, 2.0, 5.4].forEach((px) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.0, 0.42), sideMat);
        col.position.set(px, 2.0, d / 2 + 3.0);
        group.add(col);
    });

    // Atap limasan miring khas gedung pemerintahan Indonesia
    const roof = new THREE.Mesh(new THREE.ConeGeometry(16.5, 2.8, 4), navyMat);
    roof.position.y = h + 1.4;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.30, 1.0, 0.54);
    group.add(roof);

    return { group, facadeMat: frontMat };
}

export function createSatpasGapura(x, yPhys, spanW = 12.0, rotY = Math.PI / 2) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.82 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x0b244e, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.45, roughness: 0.35 });

    [-spanW / 2, spanW / 2].forEach((px) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 1.1), navyMat);
        base.position.set(px, 0.6, 0);
        group.add(base);

        const col = new THREE.Mesh(new THREE.BoxGeometry(0.76, 4.4, 0.76), pillarMat);
        col.position.set(px, 3.3, 0);
        col.castShadow = true;
        group.add(col);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 0.95), goldMat);
        cap.position.set(px, 5.55, 0);
        group.add(cap);
    });

    // Balok spanduk atas Gapura menghadap kedua sisi!
    const bannerMat = new THREE.MeshStandardMaterial({
        map: getSatpasGapuraBannerTexture(),
        roughness: 0.35
    });
    const beam = new THREE.Mesh(
        new THREE.BoxGeometry(spanW + 1.2, 1.55, 0.52),
        [navyMat, navyMat, navyMat, navyMat, bannerMat, bannerMat]
    );
    beam.position.set(0, 5.1, 0);
    beam.castShadow = true;
    group.add(beam);

    return group;
}

export function createEDrivesScoreboard(x, yPhys, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.38 });
    [-1.4, 1.4].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 3.8, 8), steelMat);
        post.position.set(px, 1.9, 0);
        group.add(post);
    });

    const screenMat = new THREE.MeshStandardMaterial({
        map: getEDrivesBoardTexture(),
        emissiveMap: getEDrivesBoardTexture(),
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
        roughness: 0.25
    });
    const board = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.9, 0.22),
        [steelMat, steelMat, steelMat, steelMat, screenMat, steelMat]
    );
    board.position.set(0, 3.25, 0);
    board.castShadow = true;
    group.add(board);

    return group;
}

export function createSatpasTent(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });

    [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), poleMat);
        p.position.set(px, 1.3, pz);
        p.castShadow = true;
        group.add(p);
    });

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.25, 4), canopyMat);
    roof.position.y = 3.22;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.78, 0.85), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }));
    table.position.y = 0.39;
    group.add(table);

    return group;
}

/**
 * Jembatan Uji Tanjakan & Turunan SATPAS SIM A (3D Hill-Start Ramp!)
 * rampCfg: { xStart, climbLen, flatLen, descendLen, yCenter, width, height }
 * Mobil naik dari xStart -> puncak datar -> turun lagi, lengkap dengan garis STOP kuning di tengah tanjakan!
 */
export function createSatpasHillRamp(rampCfg) {
    const { xStart, climbLen, flatLen, descendLen, yCenter, width, height } = rampCfg;
    const group = new THREE.Group();

    const concrete = getConcreteTextures(4, 2);
    const deckMat = new THREE.MeshStandardMaterial({ map: concrete.map, bumpMap: concrete.bumpMap, bumpScale: 0.03, roughness: 0.88 });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.45 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: getHazardStripeTexture(3, 1), roughness: 0.65 });

    const x1 = xStart;
    const x2 = x1 + climbLen;
    const x3 = x2 + flatLen;
    const x4 = x3 + descendLen;
    const zCenter = -yCenter;

    // 1. Prisma Beton Solid Jembatan (Extrude 2D profil trapesium sepanjang lebar Z!)
    const shape = new THREE.Shape();
    shape.moveTo(x1, 0);
    shape.lineTo(x2, height);
    shape.lineTo(x3, height);
    shape.lineTo(x4, 0);
    shape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    extrudeGeo.translate(0, 0, zCenter - width / 2);
    const rampBody = new THREE.Mesh(extrudeGeo, [sideMat, deckMat]);
    rampBody.castShadow = true;
    rampBody.receiveShadow = true;
    group.add(rampBody);

    // 2. Permukaan Aspal/Beton Atas & Tanjakan (agar halus & tidak z-fight)
    const slopeAng = Math.atan2(height, climbLen);
    const slopeHyp = Math.hypot(climbLen, height);
    const descAng = Math.atan2(height, descendLen);
    const descHyp = Math.hypot(descendLen, height);

    const climbDeck = new THREE.Mesh(new THREE.BoxGeometry(slopeHyp, 0.06, width - 0.16), deckMat);
    climbDeck.position.set((x1 + x2) * 0.5, height * 0.5 + 0.01, zCenter);
    climbDeck.rotation.z = slopeAng;
    climbDeck.receiveShadow = true;
    group.add(climbDeck);

    const flatDeck = new THREE.Mesh(new THREE.BoxGeometry(flatLen, 0.06, width - 0.16), deckMat);
    flatDeck.position.set((x2 + x3) * 0.5, height + 0.01, zCenter);
    flatDeck.receiveShadow = true;
    group.add(flatDeck);

    const descDeck = new THREE.Mesh(new THREE.BoxGeometry(descHyp, 0.06, width - 0.16), deckMat);
    descDeck.position.set((x3 + x4) * 0.5, height * 0.5 + 0.01, zCenter);
    descDeck.rotation.z = -descAng;
    descDeck.receiveShadow = true;
    group.add(descDeck);

    // 3. Kotak STOP Kuning di Tengah Tanjakan (Materi Uji Stop & Go!)
    const stopMat = new THREE.MeshBasicMaterial({
        map: getAsphaltStencilTexture('STOP', '#facc15'),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3
    });
    const stopDecal = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2), stopMat);
    stopDecal.position.set(x1 + climbLen * 0.55, height * 0.55 + 0.065, zCenter);
    stopDecal.rotation.order = 'ZYX';
    stopDecal.rotation.z = slopeAng;
    stopDecal.rotation.x = -Math.PI / 2;
    stopDecal.rotation.y = 0;
    stopDecal.rotateZ(-Math.PI / 2);
    group.add(stopDecal);

    // 4. Pagar Pengaman Baja Kuning Kiri & Kanan Jembatan
    [-width / 2 + 0.08, width / 2 - 0.08].forEach((zOff) => {
        const curbTop = new THREE.Mesh(new THREE.BoxGeometry(flatLen, 0.22, 0.18), hazardMat);
        curbTop.position.set((x2 + x3) * 0.5, height + 0.12, zCenter + zOff);
        group.add(curbTop);

        const railTop = new THREE.Mesh(new THREE.BoxGeometry(flatLen + 0.4, 0.07, 0.07), railMat);
        railTop.position.set((x2 + x3) * 0.5, height + 0.85, zCenter + zOff);
        group.add(railTop);

        [x2, (x2 + x3) * 0.5, x3].forEach((px) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.88, 0.09), railMat);
            post.position.set(px, height + 0.44, zCenter + zOff);
            group.add(post);
        });
    });

    return group;
}
