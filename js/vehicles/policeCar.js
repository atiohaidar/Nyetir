/**
 * vehicles/policeCar.js
 * Mobil Patroli Satlantas Polri — 100% Sesuai Kenyataan Indonesia!
 * - Livery resmi terbaru Kakorlantas: Arctic White + Strip Biru Polantas + Panah Putih (tanpa merah)
 * - Plat Dinas Resmi TNKB Polri: Dasar Hitam + Bingkai Kuning + Lambang Polri + Kode Polda (1204-VII)
 * - Lightbar Rotator BIRU-BIRU sesuai UU No. 22 Tahun 2009 Pasal 59 Ayat (5) (Biru = khusus Polri!)
 */

import * as THREE from 'three';
import {
    getPoliceSideLiveryTexture,
    getPoliceHoodTexture,
    getPolicePlateTexture
} from '../textures/index.js';
import { sharedMats, createRealisticWheelAssembly, createGroundAO } from './wheelKit.js';
import { buildCompleteLoftedCar } from './carBuilder.js';

export function createPolicePatrolCar(variant = 'sedan', unitCode = '1204', poldaCode = 'VII') {
    const specKey = variant === 'mpv' ? 'mpv' : 'sedan';
    const group = new THREE.Group();

    const plateCode = `${unitCode}-${poldaCode}`;
    const built = buildCompleteLoftedCar(specKey, 0xf8fafc, {
        isPlayer: false,
        customPlateTex: getPolicePlateTexture(plateCode)
    });
    const spec = built.spec;
    group.add(built.bodyGroup);

    const halfW = spec.width / 2;
    const isMPV = specKey === 'mpv';
    const roofY = isMPV ? 1.66 : 1.39;

    // 1. Livery Samping Resmi Polantas (Putih + Biru + Panah Putih!)
    const sideMat = new THREE.MeshStandardMaterial({
        map: getPoliceSideLiveryTexture(unitCode),
        roughness: 0.28,
        metalness: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -2
    });
    const liveryLen = isMPV ? 2.55 : 2.35;
    const liveryH = isMPV ? 0.44 : 0.38;
    const liveryY = isMPV ? 0.68 : 0.56;

    [-1, 1].forEach((s) => {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(liveryLen, liveryH), sideMat);
        panel.position.set(s * (halfW + 0.022), liveryY, -0.05);
        panel.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(panel);
    });

    // 2. Stiker POLISI di Kap Mesin Depan
    const hoodMat = new THREE.MeshStandardMaterial({
        map: getPoliceHoodTexture(),
        transparent: true,
        roughness: 0.3,
        polygonOffset: true,
        polygonOffsetFactor: -2
    });
    const hoodDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.58), hoodMat);
    hoodDecal.rotation.x = -Math.PI / 2 + 0.11;
    hoodDecal.position.set(0, isMPV ? 1.05 : 0.89, isMPV ? 1.56 : 1.50);
    group.add(hoodDecal);

    // 3. Lightbar Rotator LED BIRU-BIRU Resmi Polri (UU No. 22/2009 Pasal 59 Ayat 5!)
    const barZ = isMPV ? 0.12 : -0.08;
    const barY = roofY + 0.085;
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.05, 0.22), sharedMats.glossBlack);
    barBase.position.set(0, barY, barZ);
    group.add(barBase);

    const barCenter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.22), sharedMats.chrome);
    barCenter.position.set(0, barY + 0.06, barZ);
    group.add(barCenter);

    const blueLeftMat = new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: 0x3b82f6,
        emissiveIntensity: 3.4,
        roughness: 0.12
    });
    const blueRightMat = new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: 0x60a5fa,
        emissiveIntensity: 0.6,
        roughness: 0.12
    });

    const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.21), blueLeftMat);
    lensL.position.set(0.34, barY + 0.06, barZ);
    group.add(lensL);

    const lensR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.21), blueRightMat);
    lensR.position.set(-0.34, barY + 0.06, barZ);
    group.add(lensR);

    // 4. 4 Roda Radial Alloy + Contact Shadow
    const wx = spec.width / 2 - 0.06;
    const rearZ = -spec.length / 2 + spec.rearOverhang;
    const frontZ = rearZ + spec.wheelbase;
    [frontZ, rearZ].forEach((wz) => {
        [-1, 1].forEach((s) => {
            const w = createRealisticWheelAssembly(spec.wheelR, spec.wheelW, false, false);
            w.pivot.position.set(s * wx, spec.wheelR, wz);
            group.add(w.pivot);
        });
    });

    group.add(createGroundAO(spec.width + 0.80, spec.length + 0.80, 0));

    return {
        group,
        rotator: { leftMat: blueLeftMat, rightMat: blueRightMat }
    };
}
