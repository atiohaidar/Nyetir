/**
 * vehicles/carBuilder.js
 * Parametric multi-station lofted Indonesian cars (City Hatchback, Family MPV/SUV, Modern Sedan)
 * + Right-Hand Drive (RHD / Setir Kanan) 3D cockpit.
 */

import * as THREE from 'three';
import {
    getLicensePlateTexture,
    getCockpitGaugeTexture,
    getCockpitNavTexture
} from '../textures/index.js';
import {
    sharedMats,
    createRealisticWheelAssembly,
    createGroundAO,
    createLightMaterials,
    attachVehicleCameras,
    attachHeadlightBeams
} from './wheelKit.js';
export { PAINT_SWATCHES } from './wheelKit.js';

// =========================================================================
// PARAMETRIC AUTOMOTIVE LOFTED MESH BUILDER (Smooth Curved Car Body!)
// =========================================================================

/**
 * Membangun mesh bodi mobil melengkung mulus dari daftar station longitudinal (depan +Z ke belakang -Z).
 * Setiap station: { z, wBot, wBelt, wRoof, yBot, yBelt, yRoof }
 * Menghasilkan 2 mesh presisi:
 *   1. lowerBodyGeo (bawah -> beltline dengan lengkungan bumper, fender, & kap mesin)
 *   2. greenhouseGeo (beltline -> atap menyempit elegan / tumblehome!)
 */
function buildLoftedCarGeometries(stations) {
    // Helper membuat quad strip tertutup dari array cross-section rings
    function loftRings(rings, closeCaps = true) {
        const ringLen = rings[0].length;
        const positions = [];
        const indices = [];

        for (let r = 0; r < rings.length; r++) {
            for (let p = 0; p < ringLen; p++) {
                const pt = rings[r][p];
                positions.push(pt[0], pt[1], pt[2]);
            }
        }

        for (let r = 0; r < rings.length - 1; r++) {
            for (let p = 0; p < ringLen; p++) {
                const nextP = (p + 1) % ringLen;
                const a = r * ringLen + p;
                const b = r * ringLen + nextP;
                const c = (r + 1) * ringLen + p;
                const d = (r + 1) * ringLen + nextP;
                // Outward CCW winding order (solid glossy exterior shell!)
                indices.push(a, b, c, b, d, c);
            }
        }

        if (closeCaps) {
            // Front cap (ring 0, facing +Z)
            const firstRing = rings[0];
            let fx = 0, fy = 0, fz = 0;
            firstRing.forEach(pt => { fx += pt[0]; fy += pt[1]; fz += pt[2]; });
            const fIdx = positions.length / 3;
            positions.push(fx / ringLen, fy / ringLen, fz / ringLen);
            for (let p = 0; p < ringLen; p++) {
                indices.push(fIdx, (p + 1) % ringLen, p);
            }

            // Rear cap (last ring, facing -Z)
            const lastOff = (rings.length - 1) * ringLen;
            const lastRing = rings[rings.length - 1];
            let rx = 0, ry = 0, rz = 0;
            lastRing.forEach(pt => { rx += pt[0]; ry += pt[1]; rz += pt[2]; });
            const rIdx = positions.length / 3;
            positions.push(rx / ringLen, ry / ringLen, rz / ringLen);
            for (let p = 0; p < ringLen; p++) {
                indices.push(rIdx, lastOff + p, lastOff + (p + 1) % ringLen);
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        return geo;
    }

    // 1. Lower Body Rings (8 titik melengkung per potongan: bawah, rocker, bahu/fender, beltline, kap atas)
    const lowerRings = stations.map((s) => {
        const yMid = s.yBot + (s.yBelt - s.yBot) * 0.45;
        const yShoulder = s.yBelt - 0.05;
        const wMid = Math.max(s.wBot, s.wBelt) * 1.02;
        const wDeck = s.wBelt * 0.88;
        const yDeck = s.yBelt + (s.yDeckBoost || 0.025);
        return [
            [-s.wBot * 0.86, s.yBot, s.z],
            [-wMid,          yMid, s.z],
            [-s.wBelt,       yShoulder, s.z],
            [-wDeck,         yDeck, s.z],
            [ wDeck,         yDeck, s.z],
            [ s.wBelt,       yShoulder, s.z],
            [ wMid,          yMid, s.z],
            [ s.wBot * 0.86, s.yBot, s.z]
        ];
    });

    // 2. Greenhouse Cabin Rings (hanya pada station yang memiliki kaca kabin)
    const cabinStations = stations.filter(s => s.hasCabin);
    const glassRings = cabinStations.map((s) => {
        const yBase = s.yBelt - 0.02;
        const yMid = yBase + (s.yRoof - yBase) * 0.55;
        const wBase = s.wBelt * 0.89;
        const wMid = (wBase + s.wRoof) * 0.52;
        const yCrown = s.yRoof + 0.025;
        return [
            [-wBase,        yBase, s.z],
            [-wMid,         yMid, s.z],
            [-s.wRoof,      s.yRoof, s.z],
            [-s.wRoof * 0.5, yCrown, s.z],
            [ s.wRoof * 0.5, yCrown, s.z],
            [ s.wRoof,      s.yRoof, s.z],
            [ wMid,         yMid, s.z],
            [ wBase,        yBase, s.z]
        ];
    });

    // 3. Roof Cap Strip (dicat sewarna bodi mobil di bagian atap saja!)
    const roofStations = cabinStations.filter(s => s.isRoof);
    const roofRings = roofStations.map((s) => {
        const yEdge = s.yRoof - 0.015;
        const yTop = s.yRoof + 0.042;
        const wR = s.wRoof * 1.03;
        return [
            [-wR,       yEdge, s.z],
            [-wR * 0.6, yTop, s.z],
            [ wR * 0.6, yTop, s.z],
            [ wR,       yEdge, s.z]
        ];
    });

    return {
        lowerGeo: loftRings(lowerRings, true),
        glassGeo: loftRings(glassRings, true),
        roofGeo: roofRings.length >= 2 ? loftRings(roofRings, true) : null
    };
}

// Preset Profil Station untuk 3 Bentuk Mobil Indonesia Nyata (semua berpusat di z = 0)
const BODY_SPECS = {
    // 1. City Hatchback Indonesia (ala Honda Brio RS / Toyota Yaris â€” L = 4.02m, W = 1.72m)
    hatchback: {
        width: 1.72,
        length: 4.02,
        wheelbase: 2.48,
        rearOverhang: 0.76,
        wheelR: 0.32,
        wheelW: 0.21,
        plate: 'B 1824 KJA',
        cabinEye: new THREE.Vector3(-0.35, 1.24, 1.15), // RHD SETIR KANAN (-X), pandangan lega di atas setir!
        hoodEye:  new THREE.Vector3(0, 1.04, 2.10),
        mirrorPos: { x: 0.96, y: 0.96, z: 1.66 },
        stations: [
            { z:  2.01, wBot: 0.66, wBelt: 0.62, yBot: 0.22, yBelt: 0.56, yDeckBoost: 0.00 },
            { z:  1.86, wBot: 0.80, wBelt: 0.76, yBot: 0.17, yBelt: 0.73, yDeckBoost: 0.02 },
            { z:  1.48, wBot: 0.84, wBelt: 0.82, yBot: 0.16, yBelt: 0.84, yDeckBoost: 0.03 },
            { z:  0.96, wBot: 0.85, wBelt: 0.83, yBot: 0.16, yBelt: 0.89, yDeckBoost: 0.02, hasCabin: true, wRoof: 0.68, yRoof: 0.91 },
            { z:  0.24, wBot: 0.85, wBelt: 0.84, yBot: 0.16, yBelt: 0.91, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.63, yRoof: 1.42 },
            { z: -0.52, wBot: 0.85, wBelt: 0.84, yBot: 0.16, yBelt: 0.94, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.62, yRoof: 1.43 },
            { z: -1.30, wBot: 0.84, wBelt: 0.82, yBot: 0.18, yBelt: 0.97, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.60, yRoof: 1.37 },
            { z: -1.80, wBot: 0.81, wBelt: 0.79, yBot: 0.21, yBelt: 0.96, yDeckBoost: 0.02, hasCabin: true, wRoof: 0.65, yRoof: 0.98 },
            { z: -1.96, wBot: 0.75, wBelt: 0.73, yBot: 0.25, yBelt: 0.88, yDeckBoost: 0.01 },
            { z: -2.01, wBot: 0.66, wBelt: 0.64, yBot: 0.28, yBelt: 0.78, yDeckBoost: 0.00 }
        ]
    },
    // 2. Family MPV / SUV Indonesia (ala Innova Zenix / Xpander â€” L = 4.58m, W = 1.84m)
    mpv: {
        width: 1.84,
        length: 4.58,
        wheelbase: 2.75,
        rearOverhang: 0.90,
        wheelR: 0.34,
        wheelW: 0.22,
        plate: 'B 2409 ZNX',
        hasRoofRails: true,
        cabinEye: new THREE.Vector3(-0.39, 1.44, 1.32), // Posisi mata MPV RHD tinggi & lega!
        hoodEye:  new THREE.Vector3(0, 1.18, 2.40),
        mirrorPos: { x: 1.04, y: 1.12, z: 1.92 },
        stations: [
            { z:  2.29, wBot: 0.74, wBelt: 0.72, yBot: 0.28, yBelt: 0.82, yDeckBoost: 0.01 },
            { z:  2.14, wBot: 0.86, wBelt: 0.84, yBot: 0.24, yBelt: 0.96, yDeckBoost: 0.02 },
            { z:  1.66, wBot: 0.91, wBelt: 0.89, yBot: 0.23, yBelt: 1.03, yDeckBoost: 0.03 },
            { z:  1.10, wBot: 0.92, wBelt: 0.90, yBot: 0.23, yBelt: 1.07, yDeckBoost: 0.02, hasCabin: true, wRoof: 0.74, yRoof: 1.09 },
            { z:  0.52, wBot: 0.92, wBelt: 0.90, yBot: 0.23, yBelt: 1.08, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.70, yRoof: 1.66 },
            { z: -0.55, wBot: 0.92, wBelt: 0.90, yBot: 0.23, yBelt: 1.10, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.69, yRoof: 1.68 },
            { z: -1.62, wBot: 0.91, wBelt: 0.89, yBot: 0.24, yBelt: 1.12, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.67, yRoof: 1.62 },
            { z: -2.06, wBot: 0.88, wBelt: 0.86, yBot: 0.26, yBelt: 1.12, yDeckBoost: 0.02, hasCabin: true, wRoof: 0.72, yRoof: 1.14 },
            { z: -2.23, wBot: 0.82, wBelt: 0.80, yBot: 0.30, yBelt: 1.04, yDeckBoost: 0.01 },
            { z: -2.29, wBot: 0.72, wBelt: 0.70, yBot: 0.34, yBelt: 0.92, yDeckBoost: 0.00 }
        ]
    },
    // 3. Modern Sedan Indonesia (ala Honda Civic / Toyota Camry â€” L = 4.54m, W = 1.80m)
    sedan: {
        width: 1.80,
        length: 4.54,
        wheelbase: 2.70,
        rearOverhang: 0.92,
        wheelR: 0.32,
        wheelW: 0.22,
        plate: 'B 7710 RFS',
        cabinEye: new THREE.Vector3(-0.37, 1.08, 1.32),
        hoodEye:  new THREE.Vector3(0, 0.98, 2.34),
        mirrorPos: { x: 1.00, y: 0.94, z: 1.84 },
        stations: [
            { z:  2.27, wBot: 0.72, wBelt: 0.68, yBot: 0.22, yBelt: 0.66, yDeckBoost: 0.01 },
            { z:  2.12, wBot: 0.84, wBelt: 0.81, yBot: 0.18, yBelt: 0.80, yDeckBoost: 0.02 },
            { z:  1.62, wBot: 0.89, wBelt: 0.87, yBot: 0.18, yBelt: 0.88, yDeckBoost: 0.03 },
            { z:  1.02, wBot: 0.90, wBelt: 0.88, yBot: 0.18, yBelt: 0.92, yDeckBoost: 0.02, hasCabin: true, wRoof: 0.72, yRoof: 0.94 },
            { z:  0.38, wBot: 0.90, wBelt: 0.88, yBot: 0.18, yBelt: 0.93, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.66, yRoof: 1.39 },
            { z: -0.78, wBot: 0.90, wBelt: 0.88, yBot: 0.18, yBelt: 0.95, yDeckBoost: 0.01, hasCabin: true, isRoof: true, wRoof: 0.64, yRoof: 1.38 },
            { z: -1.56, wBot: 0.88, wBelt: 0.86, yBot: 0.19, yBelt: 0.96, yDeckBoost: 0.02, hasCabin: true, wRoof: 0.70, yRoof: 0.98 },
            { z: -2.08, wBot: 0.85, wBelt: 0.83, yBot: 0.22, yBelt: 0.93, yDeckBoost: 0.02 },
            { z: -2.22, wBot: 0.79, wBelt: 0.77, yBot: 0.26, yBelt: 0.86, yDeckBoost: 0.01 },
            { z: -2.27, wBot: 0.68, wBelt: 0.66, yBot: 0.30, yBelt: 0.76, yDeckBoost: 0.00 }
        ]
    }
};

// Cache lofted geometries agar semua mobil berbagi buffer GPU (ZERO GC & super cepat!)
const loftCache = new Map();
function getLoftedGeos(type) {
    if (!loftCache.has(type)) {
        loftCache.set(type, buildLoftedCarGeometries(BODY_SPECS[type].stations));
    }
    return loftCache.get(type);
}

/**
 * Membangun 3D Interior Cockpit SETIR KANAN (RHD Indonesia!) di dalam mobil pemain:
 * - Dashboard melengkung, Meter Cluster menyala, Head Unit tengah, Setir 3D Kanan berputar,
 * - A-pillars kiri & kanan, Spion Tengah (Interior Rearview Mirror), Jok Depan & Sandaran Kepala!
 */
function buildRHDInterior(parentGroup, spec, bodyCenterZ) {
    const interior = new THREE.Group();
    const isMPV = spec.length > 4.55;
    const dashY = isMPV ? 1.00 : 0.84;
    const dashZ = bodyCenterZ + (isMPV ? 0.88 : 0.72);
    const w = spec.width - 0.34;

    // Dashboard utama
    const dash = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, 0.42), sharedMats.interiorDark);
    dash.position.set(0, dashY, dashZ);
    interior.add(dash);

    // Visor Meter Cluster di sisi KANAN (-X = RHD Indonesia!)
    const hoodCluster = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.24), sharedMats.interiorDark);
    hoodCluster.position.set(-0.36, dashY + 0.14, dashZ - 0.04);
    interior.add(hoodCluster);

    // Layar Speedometer Digital OEM menyala di depan pengemudi kanan
    const gaugeScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.095),
        new THREE.MeshBasicMaterial({ map: getCockpitGaugeTexture() })
    );
    gaugeScreen.position.set(-0.36, dashY + 0.135, dashZ - 0.168);
    gaugeScreen.rotation.y = Math.PI;
    interior.add(gaugeScreen);

    // Center Infotainment Touchscreen (Floating OEM Tablet dengan Peta Jakarta/BSD!)
    const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.16, 0.022), sharedMats.glossBlack);
    screenFrame.position.set(0.02, dashY + 0.165, dashZ - 0.05);
    interior.add(screenFrame);
    const screenFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.245, 0.136),
        new THREE.MeshBasicMaterial({ map: getCockpitNavTexture() })
    );
    screenFace.position.set(0.02, dashY + 0.165, dashZ - 0.064);
    screenFace.rotation.y = Math.PI;
    interior.add(screenFace);

    // Center Console & Gear Shifter
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.30, 0.95), sharedMats.interiorDark);
    consoleBox.position.set(0, dashY - 0.20, dashZ - 0.55);
    interior.add(consoleBox);

    // A-Pillars ramping mengikuti sudut kaca depan (tidak menutupi spion kanan!)
    const pillarH = isMPV ? 0.66 : 0.58;
    [-1, 1].forEach((s) => {
        const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.032, pillarH, 0.044), sharedMats.interiorDark);
        aPillar.position.set(s * (w / 2 + 0.02), dashY + 0.34, dashZ - 0.12);
        aPillar.rotation.x = -0.82;
        aPillar.rotation.z = s * 0.22;
        interior.add(aPillar);
    });

    // Spion Tengah kompak bertangkai rapi menempel di bawah plafon atap (tidak menembus atap!)
    const roofInnerY = dashY + (isMPV ? 0.61 : 0.54);
    const rvmStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.035, 8), sharedMats.trim);
    rvmStalk.position.set(0, roofInnerY, dashZ - 0.30);
    interior.add(rvmStalk);
    const rvm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.016), sharedMats.glossBlack);
    rvm.position.set(0, roofInnerY - 0.024, dashZ - 0.28);
    interior.add(rvm);

    // Setir 3D Sporty di KANAN (-X = RHD Indonesia!) yang ikut berputar 900Â°!
    const steerGroup = new THREE.Group();
    steerGroup.position.set(-0.36, dashY + 0.08, dashZ - 0.22);
    steerGroup.rotation.x = -0.32;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.017, 10, 28), sharedMats.glossBlack);
    steerGroup.add(rim);
    const topMark = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.036), sharedMats.caliper);
    topMark.position.set(0, 0.155, 0);
    steerGroup.add(topMark);
    const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.028, 0.020), sharedMats.dashAccent);
    steerGroup.add(spokeH);
    const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.14, 0.020), sharedMats.dashAccent);
    spokeV.position.set(0, -0.070, 0);
    steerGroup.add(spokeV);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.054, 0.036, 16).rotateX(Math.PI / 2), sharedMats.interiorDark);
    steerGroup.add(hub);

    interior.add(steerGroup);

    // 2 Jok Depan + Sandaran Kepala (terlihat dari luar melalui kaca!)
    [-0.36, 0.36].forEach((sx) => {
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.12), sharedMats.seatFabric);
        seatBack.position.set(sx, dashY - 0.02, dashZ - 0.92);
        seatBack.rotation.x = -0.18;
        interior.add(seatBack);

        const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.10), sharedMats.seatFabric);
        headrest.position.set(sx, dashY + 0.34, dashZ - 0.97);
        interior.add(headrest);
    });

    parentGroup.add(interior);
    return steerGroup;
}

// =========================================================================
// CORE LOFTED CAR SHELL BUILDER (Dipakai untuk Player Car & Parked Cars!)
// =========================================================================

export function buildCompleteLoftedCar(type, paintHex, { isPlayer = false, plateText = null, customPlateTex = null } = {}) {
    const spec = BODY_SPECS[type] || BODY_SPECS.hatchback;
    const geos = getLoftedGeos(type);
    const group = new THREE.Group();

    const bodyPaintMat = new THREE.MeshPhysicalMaterial({
        color: paintHex,
        metalness: 0.56,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.055
    });

    // Kaca film 60% khas mobil Indonesia (elegan gelap reflektif, siluet interior tetap kelihatan halus!)
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x0b1524,
        metalness: 0.20,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: isPlayer,
        opacity: isPlayer ? 0.68 : 1.0
    });

    // 1. Sculpted Lower Body, Tapered Glass Greenhouse, & Painted Roof Cap
    const lowerMesh = new THREE.Mesh(geos.lowerGeo, bodyPaintMat);
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    group.add(lowerMesh);

    const glassMesh = new THREE.Mesh(geos.glassGeo, glassMat);
    glassMesh.castShadow = !isPlayer;
    glassMesh.receiveShadow = true;
    group.add(glassMesh);

    if (geos.roofGeo) {
        const roofMesh = new THREE.Mesh(geos.roofGeo, bodyPaintMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        group.add(roofMesh);
    }

    const halfL = spec.length / 2;
    const halfW = spec.width / 2;
    const isMPV = type === 'mpv';
    const isHatch = type === 'hatchback';

    // 2. Recessed Undertray Floor & Sculpted Rear Diffuser (tidak menyembul di sudut bumper!)
    const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(spec.width - 0.36, 0.08, spec.length - 0.78), sharedMats.trim);
    lowerSkirt.position.set(0, isMPV ? 0.24 : 0.20, 0);
    group.add(lowerSkirt);

    // Side rocker sill trim antara roda depan & belakang
    const rockerLen = spec.wheelbase - spec.wheelR * 2.25;
    const rockerCenterZ = (-halfL + spec.rearOverhang) + spec.wheelbase * 0.5;
    [-1, 1].forEach((s) => {
        const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, rockerLen), sharedMats.trim);
        rocker.position.set(s * (halfW - 0.04), isMPV ? 0.24 : 0.20, rockerCenterZ);
        group.add(rocker);
    });

    // Sculpted Matte-Black Rear Bumper Diffuser Inset
    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.58, 0.11, 0.08), sharedMats.trim);
    rearDiffuser.position.set(0, isMPV ? 0.36 : 0.31, -halfL + 0.02);
    group.add(rearDiffuser);

    // Roof Spoiler + 3rd Brake Light (HMSL) + Shark Fin Antenna
    const roofY = isMPV ? 1.66 : (isHatch ? 1.43 : 1.39);
    const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 4), bodyPaintMat);
    sharkFin.position.set(0, roofY + 0.07, isMPV ? -1.25 : (isHatch ? -0.92 : -0.58));
    sharkFin.rotation.x = -0.35;
    group.add(sharkFin);

    if (isHatch || isMPV) {
        const spoiler = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.64, 0.036, 0.14), bodyPaintMat);
        spoiler.position.set(0, roofY + 0.015, isMPV ? -1.64 : -1.22);
        spoiler.rotation.x = 0.06;
        spoiler.castShadow = true;
        group.add(spoiler);
    }

    if (spec.hasRoofRails) {
        [-1, 1].forEach((s) => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.95), sharedMats.chrome);
            rail.position.set(s * 0.62, roofY + 0.05, -0.52);
            group.add(rail);
        });
    }

    // 3. Flush Exact-Vertex Body-Colored A-Pillar, Wide C-Pillar, Roof Side Rails & Gloss B-Pillar
    //    (Menggunakan prisma 6-sisi presisi menempel pas pada kurva kaca & atap -> ZERO sudut menonjol!)
    const beltY = isMPV ? 1.09 : 0.92;
    const cabinSt = spec.stations.filter(s => s.hasCabin);
    const roofSt = cabinSt.filter(s => s.isRoof);
    const cStart = cabinSt[0];
    const rFront = roofSt[0];
    const rRear = roofSt[roofSt.length - 1];
    const cEnd = cabinSt[cabinSt.length - 1];

    const addFlushQuadPillar = (side, pBotF, pBotR, pTopR, pTopF, mat, outset = 0.016, depth = 0.045) => {
        // 4 outer vertices & 4 inner vertices creating a clean solid automotive pillar flush on the greenhouse!
        const o = [pBotF, pBotR, pTopR, pTopF].map(([x, y, z]) => [side * (x + outset), y, z]);
        const inn = [pBotF, pBotR, pTopR, pTopF].map(([x, y, z]) => [side * Math.max(0.02, x - depth), y, z]);
        const pts = [...o, ...inn];
        const pos = [];
        pts.forEach(p => pos.push(p[0], p[1], p[2]));
        // Outer, inner, front, rear, top, bottom quads (double-sided safe winding via flat/side)
        const idx = side > 0
            ? [0, 1, 2, 0, 2, 3,  4, 6, 5, 4, 7, 6,  0, 3, 7, 0, 7, 4,  1, 5, 6, 1, 6, 2,  3, 2, 6, 3, 6, 7,  0, 4, 5, 0, 5, 1]
            : [0, 2, 1, 0, 3, 2,  4, 5, 6, 4, 6, 7,  0, 7, 3, 0, 4, 7,  1, 6, 5, 1, 2, 6,  3, 6, 2, 3, 7, 6,  0, 5, 4, 0, 1, 5];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
    };

    const lerpNum = (a, b, t) => a + (b - a) * t;
    [-1, 1].forEach((s) => {
        const wBotF = cStart.wBelt * 0.89;
        const wBotR = cEnd.wBelt * 0.89;
        const wTopF = rFront.wRoof * 1.00;
        const wTopR = rRear.wRoof * 1.00;

        // 1) Flush Painted A-Pillar (tepat mengikuti sudut kaca depan!)
        addFlushQuadPillar(
            s,
            [wBotF, cStart.yBelt - 0.01, cStart.z - 0.02],
            [wBotF, cStart.yBelt - 0.01, cStart.z - 0.14],
            [wTopF, rFront.yRoof + 0.01, rFront.z - 0.08],
            [wTopF, rFront.yRoof + 0.01, rFront.z + 0.02],
            bodyPaintMat, 0.014, 0.05
        );

        // 2) Flush Painted Roof Side Cant Rail (menyambung mulus A-pillar ke C-pillar!)
        addFlushQuadPillar(
            s,
            [wTopF * 1.02, rFront.yRoof - 0.035, rFront.z],
            [wTopR * 1.02, rRear.yRoof - 0.035,  rRear.z],
            [wTopR,        rRear.yRoof + 0.015,  rRear.z],
            [wTopF,        rFront.yRoof + 0.015, rFront.z],
            bodyPaintMat, 0.016, 0.05
        );

        // 3) Flush Painted Wide C-Pillar (siluet Hatchback / MPV / Sedan modern yang mulus & solid!)
        const cBotWidth = isHatch ? 0.34 : (isMPV ? 0.30 : 0.42);
        const cTopWidth = isHatch ? 0.24 : (isMPV ? 0.20 : 0.26);
        addFlushQuadPillar(
            s,
            [wBotR, cEnd.yBelt - 0.01, cEnd.z + cBotWidth],
            [wBotR, cEnd.yBelt - 0.01, cEnd.z + 0.02],
            [wTopR, rRear.yRoof + 0.01, rRear.z - 0.01],
            [wTopR, rRear.yRoof + 0.01, rRear.z + cTopWidth],
            bodyPaintMat, 0.014, 0.055
        );

        // 4) Flush Gloss-Black B-Pillar (membagi kaca pintu depan & belakang rapi!)
        const bZ = isMPV ? -0.04 : -0.10;
        const tB = Math.max(0, Math.min(1, (rFront.z - bZ) / Math.max(0.1, rFront.z - rRear.z)));
        const yTopB = lerpNum(rFront.yRoof, rRear.yRoof, tB);
        const wTopB = lerpNum(wTopF, wTopR, tB);
        addFlushQuadPillar(
            s,
            [halfW * 0.89, beltY - 0.01, bZ + 0.055],
            [halfW * 0.89, beltY - 0.01, bZ - 0.055],
            [wTopB,        yTopB,        bZ - 0.055],
            [wTopB,        yTopB,        bZ + 0.055],
            sharedMats.glossBlack, 0.012, 0.035
        );

        // Chrome side window beltline strip
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.020, Math.abs(cStart.z - cEnd.z) * 0.84), sharedMats.chrome);
        strip.position.set(s * (halfW * 0.91), beltY + 0.008, (cStart.z + cEnd.z) * 0.5);
        group.add(strip);

        // Body-colored aerodynamic door handles (depan & belakang)
        const dh1 = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.026, 0.14), bodyPaintMat);
        dh1.position.set(s * (halfW + 0.012), beltY - 0.13, 0.18);
        group.add(dh1);
        const dh2 = dh1.clone();
        dh2.position.z = -0.68;
        group.add(dh2);

        // Aerodynamic Side Mirrors on stalks
        const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.042), sharedMats.trim);
        stalk.position.set(s * (halfW + 0.02), beltY + 0.03, isMPV ? 0.72 : 0.60);
        group.add(stalk);
        const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.085, 0.10), bodyPaintMat);
        mirrorCap.position.set(s * (halfW + 0.10), beltY + 0.05, isMPV ? 0.71 : 0.59);
        mirrorCap.castShadow = true;
        group.add(mirrorCap);
    });

    // 4. Deep Pitch-Black Wheel Wells + Sculpted Fender Arch Flares (ZERO cat putih terlihat di dalam lengkung roda!)
    const rearZ = -halfL + spec.rearOverhang;
    const frontZ = rearZ + spec.wheelbase;
    const wellMat = new THREE.MeshBasicMaterial({ color: 0x090b0f });
    const wellDiskGeo = new THREE.CircleGeometry(spec.wheelR + 0.044, 22, 0, Math.PI);
    const flareGeo = new THREE.TorusGeometry(spec.wheelR + 0.048, 0.026, 8, 22, Math.PI).rotateY(Math.PI / 2);

    [frontZ, rearZ].forEach((wz) => {
        [-1, 1].forEach((s) => {
            const wellDisk = new THREE.Mesh(wellDiskGeo, wellMat);
            wellDisk.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
            wellDisk.position.set(s * (halfW + 0.014), spec.wheelR - 0.02, wz);
            group.add(wellDisk);

            const flare = new THREE.Mesh(flareGeo, sharedMats.trim);
            flare.position.set(s * (halfW + 0.016), spec.wheelR - 0.02, wz);
            group.add(flare);
        });
    });

    // 5. Sculpted Front Fascia: Recessed Grille, Full-Visibility Wraparound LED Headlights + DRL + Fog Lamps!
    const lightMats = createLightMaterials();
    const brakeLights = [], reverseLights = [], leftSignals = [], rightSignals = [], headlightMeshes = [];

    const s0 = spec.stations[0];
    const s1 = spec.stations[1];
    const noseZ = s0.z; // Frontmost surface (+halfL)
    const grilleY = isMPV ? 0.56 : 0.44;
    const grilleH = isMPV ? 0.24 : 0.17;

    // Gloss-black hexagonal-feel front grille sitting flush on noseZ
    const grille = new THREE.Mesh(new THREE.BoxGeometry(s0.wBelt * 1.15, grilleH, 0.05), sharedMats.glossBlack);
    grille.position.set(0, grilleY, noseZ - 0.005);
    group.add(grille);

    // Chrome top wing bar spanning grille cleanly
    const wingBar = new THREE.Mesh(new THREE.BoxGeometry(s0.wBelt * 1.48, 0.022, 0.055), sharedMats.chrome);
    wingBar.position.set(0, grilleY + grilleH * 0.5 + 0.01, noseZ - 0.002);
    group.add(wingBar);

    const barCount = isMPV ? 3 : 2;
    for (let i = 0; i < barCount; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(s0.wBelt * 1.06, 0.015, 0.058), sharedMats.chrome);
        bar.position.set(0, grilleY - grilleH * 0.26 + i * (grilleH * 0.28), noseZ);
        group.add(bar);
    }

    // Center Emblem
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 16).rotateX(Math.PI / 2), sharedMats.chrome);
    emblem.position.set(0, grilleY + grilleH * 0.16, noseZ + 0.026);
    group.add(emblem);

    // Lower bumper sporty intake
    const intake = new THREE.Mesh(new THREE.BoxGeometry(s0.wBot * 1.38, 0.085, 0.05), sharedMats.trim);
    intake.position.set(0, isMPV ? 0.34 : 0.27, noseZ - 0.008);
    group.add(intake);

    // Exact-Contour 2-Segment Wraparound LED Headlights (depan + tikungan sudut fender s0 -> s1, ZERO clipping!)
    const addBendLamp = (side, yOffBot, yOffTop, outZ, outX, mat) => {
        // 3 stations: Inner (edge of grille) -> Corner (outer edge of s0) -> Side wrap (outer shoulder of s1)
        const x0 = side * (s0.wBelt * 0.52);
        const x1 = side * (s0.wBelt * 0.98 + outX);
        const x2 = side * (s1.wBelt * 1.03 + outX);

        const z0 = s0.z + outZ;
        const z1 = s0.z + outZ * 0.7;
        const z2 = s1.z + 0.01;

        const y0B = s0.yBelt + yOffBot, y0T = s0.yBelt + yOffTop;
        const y2B = s1.yBelt + yOffBot - 0.04, y2T = s1.yBelt + yOffTop - 0.03;

        const pos = [
            x0, y0B, z0,  x1, y0B + 0.01, z1,  x2, y2B, z2,
            x0, y0T, z0,  x1, y0T + 0.01, z1,  x2, y2T, z2
        ];
        const idx = side > 0
            ? [0, 1, 4, 0, 4, 3,  1, 2, 5, 1, 5, 4]
            : [0, 4, 1, 0, 3, 4,  1, 5, 2, 1, 4, 5];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        const mesh = new THREE.Mesh(geo, mat);
        group.add(mesh);
        return mesh;
    };

    const hlAngle = Math.atan2(s1.wBelt - s0.wBelt, s0.z - s1.z) * 0.65;
    [-1, 1].forEach((s) => {
        // Gloss-black swept headlamp bezel hugging exact nose-to-fender corner
        addBendLamp(s, -0.10, 0.015, 0.014, 0.012, sharedMats.glossBlack);
        // Bright crisp LED projector headlamp bar
        const hlLens = addBendLamp(s, -0.072, -0.012, 0.022, 0.020, lightMats.headlightOn);
        headlightMeshes.push(hlLens);
        // Razor-sharp white LED DRL signature strip along lower brow
        addBendLamp(s, -0.092, -0.076, 0.024, 0.022, lightMats.headlightOn);

        // Outer amber wraparound corner turn signal tucked neatly at s1 outer corner
        const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.036, 0.085), lightMats.signalOff);
        sigF.position.set(s * (s1.wBelt * 1.035), s1.yBelt - 0.06, s1.z - 0.02);
        group.add(sigF);
        (s > 0 ? leftSignals : rightSignals).push(sigF);

        // Lower Bumper Fog Lamp Housing + Bright Lens
        const fogBezel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.068, 0.05), sharedMats.glossBlack);
        fogBezel.position.set(s * (s0.wBot * 0.78), isMPV ? 0.39 : 0.31, noseZ - 0.012);
        fogBezel.rotation.y = s * (hlAngle * 0.85);
        group.add(fogBezel);

        const fogBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 12).rotateX(Math.PI / 2), lightMats.headlightOff);
        fogBulb.position.set(s * (s0.wBot * 0.78), isMPV ? 0.39 : 0.31, noseZ + 0.009);
        fogBulb.rotation.y = s * (hlAngle * 0.85);
        group.add(fogBulb);
    });

    // Sculpted Modern C-Shaped Rear LED Taillight Cluster + Smoked Housing + Chrome Garnish + Reflectors!
    const tlY = isMPV ? 0.90 : 0.78;
    const rearTrim = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.78, 0.052, 0.065), sharedMats.glossBlack);
    rearTrim.position.set(0, tlY, -halfL + 0.02);
    group.add(rearTrim);

    const rearChrome = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.54, 0.016, 0.072), sharedMats.chrome);
    rearChrome.position.set(0, tlY - 0.028, -halfL + 0.015);
    group.add(rearChrome);

    // Center Rear Emblem
    const rearEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 14).rotateX(Math.PI / 2), sharedMats.chrome);
    rearEmblem.position.set(0, tlY + 0.055, -halfL + 0.02);
    group.add(rearEmblem);

    // Rear Wiper Blade on Hatchback & MPV
    if (isHatch || isMPV) {
        const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.018, 0.022), sharedMats.glossBlack);
        wiper.position.set(0.06, isMPV ? 1.15 : 1.01, -halfL + 0.22);
        wiper.rotation.z = 0.08;
        group.add(wiper);
    }

    [-1, 1].forEach((s) => {
        // Smoked gloss-black outer tail lamp housing
        const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.145, 0.078), sharedMats.glossBlack);
        tlHousing.position.set(s * (halfW * 0.60), tlY + 0.015, -halfL + 0.042);
        tlHousing.rotation.y = -s * 0.18;
        group.add(tlHousing);

        // Crisp glowing red LED tail/brake bar
        const brakeBar = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.085, 0.062), lightMats.brakeOff);
        brakeBar.position.set(s * (halfW * 0.60), tlY + 0.035, -halfL + 0.022);
        brakeBar.rotation.y = -s * 0.18;
        group.add(brakeBar);
        brakeLights.push(brakeBar);

        // Recessed crisp white reverse strip tucked neatly inside tail lamp cluster
        const revLens = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.064), lightMats.reverseOff);
        revLens.position.set(s * (halfW * 0.48), tlY - 0.028, -halfL + 0.018);
        revLens.rotation.y = -s * 0.14;
        group.add(revLens);
        reverseLights.push(revLens);

        // Amber outer turn signal
        const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.036, 0.064), lightMats.signalOff);
        sigR.position.set(s * (halfW * 0.72), tlY - 0.028, -halfL + 0.052);
        sigR.rotation.y = -s * 0.24;
        group.add(sigR);
        (s > 0 ? leftSignals : rightSignals).push(sigR);

        // Lower red bumper reflector strip
        const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.03), lightMats.brakeOff);
        reflector.position.set(s * (halfW * 0.62), isMPV ? 0.44 : 0.37, -halfL + 0.015);
        reflector.rotation.y = -s * 0.15;
        group.add(reflector);
    });

    // Chrome Exhaust Tip
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12).rotateX(Math.PI / 2), sharedMats.chrome);
    exhaust.position.set(-halfW * 0.52, isMPV ? 0.30 : 0.24, -halfL + 0.02);
    group.add(exhaust);

    // Indonesian License Plates (Putih sipil atau TNKB Dinas Polri!)
    const pMat = new THREE.MeshStandardMaterial({
        map: customPlateTex || getLicensePlateTexture(plateText || spec.plate, '08·29'),
        roughness: 0.35, metalness: 0.10
    });
    const pFront = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.12), pMat);
    pFront.position.set(0, isMPV ? 0.44 : 0.36, halfL + 0.02);
    group.add(pFront);
    const pRear = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.12), pMat);
    pRear.position.set(0, isMPV ? 0.62 : 0.54, -halfL - 0.01);
    pRear.rotation.y = Math.PI;
    group.add(pRear);

    return {
        bodyGroup: group,
        spec,
        bodyPaintMat,
        lightMats,
        brakeLights,
        reverseLights,
        leftSignals,
        rightSignals,
        headlightMeshes
    };
}

// =========================================================================
// PUBLIC API: PLAYER VEHICLES ('hatchback' | 'mpv' | 'trailer') & PARKED CARS
// =========================================================================

export function createPlayerCarVehicle(type, physics, scene, paintHex = 0xf1f4f8) {
    const specKey = type === 'mpv' ? 'mpv' : 'hatchback';
    const carGroup = new THREE.Group();
    const chassisGroup = new THREE.Group();
    carGroup.add(chassisGroup);

    const built = buildCompleteLoftedCar(specKey, paintHex, { isPlayer: true });
    const spec = built.spec;
    // Geser bodi sehingga as roda belakang tepat di z = 0!
    const bodyCenterZ = spec.length / 2 - spec.rearOverhang;
    built.bodyGroup.position.z = bodyCenterZ;
    chassisGroup.add(built.bodyGroup);

    // Bangun 3D Interior Cockpit SETIR KANAN (RHD Indonesia!)
    const steeringWheel = buildRHDInterior(chassisGroup, spec, bodyCenterZ);

    // 4 Roda Rounded Tire + 5-Spoke Alloy + Stationary Calipers (terpasang di carGroup agar menapak aspal!)
    const wheelsRoot = new THREE.Group();
    carGroup.add(wheelsRoot);
    const wx = spec.width / 2 - 0.06;
    const fl = createRealisticWheelAssembly(spec.wheelR, spec.wheelW, false, true);
    fl.pivot.position.set(wx, spec.wheelR, spec.wheelbase);
    wheelsRoot.add(fl.pivot);

    const fr = createRealisticWheelAssembly(spec.wheelR, spec.wheelW, false, true);
    fr.pivot.position.set(-wx, spec.wheelR, spec.wheelbase);
    wheelsRoot.add(fr.pivot);

    const rl = createRealisticWheelAssembly(spec.wheelR, spec.wheelW, false, true);
    rl.pivot.position.set(wx, spec.wheelR, 0);
    wheelsRoot.add(rl.pivot);

    const rr = createRealisticWheelAssembly(spec.wheelR, spec.wheelW, false, true);
    rr.pivot.position.set(-wx, spec.wheelR, 0);
    wheelsRoot.add(rr.pivot);

    // Alpha Soft Contact AO Shadow
    carGroup.add(createGroundAO(spec.width + 0.85, spec.length + 0.85, bodyCenterZ));

    const frontBumperZ = bodyCenterZ + spec.length / 2;
    const rearBumperZ = bodyCenterZ - spec.length / 2;
    const spotLights = attachHeadlightBeams(chassisGroup, spec.width * 0.34, specKey === 'mpv' ? 0.78 : 0.65, frontBumperZ + 0.05, 34);
    const cameras = attachVehicleCameras(chassisGroup, {
        mirrorX: spec.mirrorPos.x,
        mirrorY: spec.mirrorPos.y,
        mirrorZ: spec.mirrorPos.z,
        backupY: specKey === 'mpv' ? 0.82 : 0.72,
        backupZ: rearBumperZ - 0.06
    });

    scene.add(carGroup);

    return {
        carGroup,
        chassisGroup,
        frontWheelL: fl.pivot,
        frontWheelR: fr.pivot,
        spinningWheels: [
            { node: fl.spinGroup, dir: 1, radius: spec.wheelR },
            { node: fr.spinGroup, dir: 1, radius: spec.wheelR },
            { node: rl.spinGroup, dir: 1, radius: spec.wheelR },
            { node: rr.spinGroup, dir: 1, radius: spec.wheelR }
        ],
        steeringWheel,
        steeringAxis: 'z',
        steeringInitQuat: steeringWheel.quaternion.clone(),
        bodyPaintMat: built.bodyPaintMat,
        lightMats: built.lightMats,
        brakeLights: built.brakeLights,
        reverseLights: built.reverseLights,
        leftSignals: built.leftSignals,
        rightSignals: built.rightSignals,
        headlightMeshes: built.headlightMeshes,
        spotLights,
        cabinEyeLocal: spec.cabinEye.clone(),
        hoodEyeLocal: spec.hoodEye.clone(),
        ...cameras
    };
}

/**
 * Mobil Parkir Realistis â€” Menggunakan Lofted Builder yang SAMA (100% serasi & super ringan ~2k tris!)
 */
export function createRealisticParkedCar(colorHex, variant = 'sedan', plateText = 'B 1842 KJA') {
    const specKey = variant === 'suv' || variant === 'mpv' ? 'mpv' : (variant === 'hatchback' ? 'hatchback' : 'sedan');
    const group = new THREE.Group();
    const built = buildCompleteLoftedCar(specKey, colorHex, { isPlayer: false, plateText });
    const spec = built.spec;
    group.add(built.bodyGroup);

    // 4 Roda stasioner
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
    return group;
}
