/**
 * environment.js — NYETIR 3.0
 * Lingkungan Lapangan Nyata Khas Indonesia (Open-Air, Proporsional, & 60 FPS Optimized!):
 * - Skenario 1: Boulevard Ruko / Cafe 2-Lantai modern (BSD / PIK style) + trotoar kanstin menerus
 * - Skenario 2: Parkiran Outdoor Mall dengan Kanopi/Carport Baja + Pulau Tanaman + Paviliun Mall
 * - Skenario 3: Lapangan Terbuka Ujian Praktik SIM A (Satpas Polri) dengan Tenda Penguji & Gapura
 * - Skenario 4: Gang Perumahan Minimalis Indonesia (Rumah Beratap Genteng Miring, Pagar, Pot Warga)
 * - Skenario 5: Kawasan Gudang Logistik (Gudang Atap Pelana, Dermaga Loading Dock, Palet & Kontainer)
 * - Distant Atmospheric Skyline (jauh di horizon, tidak mengurung layar!)
 */

import * as THREE from 'three';
import {
    getAsphaltTextures,
    getConcreteTextures,
    getCurbTextures,
    getHazardStripeTexture,
    getParkingTargetTexture,
    getPavingTextures,
    getRoadSignTexture,
    getContactShadowTexture,
    getLightHaloTexture,
    getRukoStorefrontTexture,
    getBuildingFacadeTextures
} from './textures.js?v=3';

export function buildScenarioEnvironment(scene, levelId, scenarioConfig, timeOfDay = 'golden') {
    const sceneryMeshes = [];
    const dynamicLights = [];
    const streetLampBulbs = [];
    const streetLampHalos = [];
    const rukoMaterials = [];
    const isNight = timeOfDay === 'night';

    const addMesh = (obj) => {
        scene.add(obj);
        sceneryMeshes.push(obj);
        return obj;
    };

    // 1. Hamparan Tanah Hijau & Lanskap Terbuka Luas (440m × 440m)
    const outerGround = new THREE.Mesh(
        new THREE.PlaneGeometry(440, 440),
        new THREE.MeshStandardMaterial({ color: 0x3c5238, roughness: 0.96, metalness: 0.0 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.06;
    outerGround.receiveShadow = true;
    addMesh(outerGround);

    // 2. Hamparan Aspal Utama Seamless fBm PBR (110m × 76m)
    const asphaltTex = getAsphaltTextures(isNight, 13, 9);
    const roadMaterial = new THREE.MeshStandardMaterial({
        map: asphaltTex.map,
        roughnessMap: asphaltTex.roughnessMap,
        bumpMap: asphaltTex.bumpMap,
        bumpScale: isNight ? 0.016 : 0.025,
        roughness: isNight ? 0.60 : 0.93,
        metalness: isNight ? 0.16 : 0.02
    });
    const roadPlane = new THREE.Mesh(new THREE.PlaneGeometry(116, 78), roadMaterial);
    roadPlane.rotation.x = -Math.PI / 2;
    roadPlane.position.set(16, 0, -4);
    roadPlane.receiveShadow = true;
    addMesh(roadPlane);

    // Helper Marka Jalan
    const paintWhite = new THREE.MeshStandardMaterial({
        color: 0xebeef2, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -1
    });
    const paintYellow = new THREE.MeshStandardMaterial({
        color: 0xeab308, roughness: 0.76, polygonOffset: true, polygonOffsetFactor: -1
    });

    const addRoadLine = (x, yPhys, w, len, theta = 0, mat = paintWhite) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(len, w), mat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = theta;
        m.position.set(x, 0.012, -yPhys);
        m.receiveShadow = true;
        addMesh(m);
    };

    const addZebraCross = (x, yCenter, lanesW = 8.4) => {
        for (let z = -lanesW / 2; z <= lanesW / 2; z += 1.05) {
            addRoadLine(x, yCenter + z, 0.44, 2.6, 0, paintWhite);
        }
    };

    const addSidewalk = (x, yPhys, widthAlongY, lengthAlongX) => {
        const group = new THREE.Group();
        group.position.set(x, 0, -yPhys);

        const pav = getPavingTextures(Math.max(2, Math.round(lengthAlongX / 2.2)), Math.max(1, Math.round(widthAlongY / 2.2)));
        const slab = new THREE.Mesh(
            new THREE.BoxGeometry(lengthAlongX, 0.15, widthAlongY),
            new THREE.MeshStandardMaterial({ map: pav.map, bumpMap: pav.bumpMap, bumpScale: 0.025, roughness: 0.88 })
        );
        slab.position.y = 0.075;
        slab.receiveShadow = true;
        group.add(slab);

        const curbTex = getCurbTextures(Math.max(2, Math.round(lengthAlongX / 1.6)));
        const curbMat = new THREE.MeshStandardMaterial({ map: curbTex.map, bumpMap: curbTex.bumpMap, bumpScale: 0.02, roughness: 0.84 });
        const curbF = new THREE.Mesh(new THREE.BoxGeometry(lengthAlongX, 0.16, 0.24), curbMat);
        curbF.position.set(0, 0.08, -widthAlongY / 2 + 0.12);
        curbF.receiveShadow = true;
        group.add(curbF);

        const curbB = curbF.clone();
        curbB.position.z = widthAlongY / 2 - 0.12;
        group.add(curbB);

        addMesh(group);
    };

    // =====================================================================
    // ARSITEKTUR KHUSUS PER SKENARIO (100% REALISTIS & BERBEDA TIAP LEVEL!)
    // =====================================================================
    let lampCoords = [];
    let treeCoords = [];

    if (levelId === 1) {
        // SKENARIO 1: Boulevard Ruko / Cafe 2-Lantai (Parkir Paralel Tepi Jalan)
        for (let dx = -24; dx <= 54; dx += 4.5) addRoadLine(dx, 6.2, 0.14, 2.2, 0, paintWhite);
        addRoadLine(15, 11.4, 0.15, 90, 0, paintYellow);
        addZebraCross(-9.5, 6.2, 7.6);
        addZebraCross(28.0, 6.2, 7.6);
        addSidewalk(15, -4.4, 4.8, 92);
        addSidewalk(15, 14.5, 4.4, 92);

        // Deretan Ruko / Cafe 2-Lantai di belakang trotoar kanan (yPhys = -10.6)
        const shops = [
            { x: -10, name: 'KOPI NUSANTARA', accent: '#3b281c' },
            { x: 2,   name: 'BAKERY & CAFE',  accent: '#7c2d12' },
            { x: 14,  name: 'MINIMARKET 24J', accent: '#1e3a8a' },
            { x: 26,  name: 'APOTEK SEHAT',   accent: '#065f46' },
            { x: 38,  name: 'RESTO PADANG',   accent: '#991b1b' }
        ];
        shops.forEach((sh) => {
            const r = createIndonesianRuko(sh.x, -11.2, sh.name, sh.accent, isNight, Math.PI);
            addMesh(r.group);
            rukoMaterials.push(r.frontMeta);
        });

        // Deretan Ruko seberang boulevard (yPhys = 21.2)
        [
            { x: -6, name: 'OPTIK MODERN', accent: '#1e293b' },
            { x: 10, name: 'BANK MANDIRI', accent: '#0f3d7a' },
            { x: 26, name: 'FITNESS CLUB', accent: '#374151' }
        ].forEach((sh) => {
            const r = createIndonesianRuko(sh.x, 21.2, sh.name, sh.accent, isNight, 0);
            addMesh(r.group);
            rukoMaterials.push(r.frontMeta);
        });

        addMesh(createRoadSign('P', 19.5, -2.5, Math.PI));
        addMesh(createRoadSign('20', -13.0, -2.5, Math.PI));
        addMesh(createSecurityBooth(-22, -4.4));

        lampCoords = [[-12, -3.1, 0], [8, -3.1, 0], [28, -3.1, 0], [2, 14.6, Math.PI], [24, 14.6, Math.PI]];
        treeCoords = [[-16, -5.6], [-4, -5.6], [11, -5.6], [23, -5.6], [35, -5.6], [-10, 15.8], [12, 15.8], [32, 15.8]];

    } else if (levelId === 2) {
        // SKENARIO 2: Parkiran Outdoor Mall dengan Kanopi Carport & Pulau Taman
        addRoadLine(14, 10.5, 0.14, 72, 0, paintWhite);
        for (let bx = 2; bx <= 26; bx += 2.65) addRoadLine(bx, 2.8, 0.10, 5.2, Math.PI / 2, paintWhite);
        addZebraCross(-6.5, 10.5, 6.2);
        addSidewalk(14, -2.6, 4.2, 76);
        addSidewalk(14, 17.5, 4.2, 76);

        // Kanopi Carport Parkiran Mall modern (di atas deretan mobil parkir!)
        addMesh(createMallParkingCanopy(11.2, 2.6, 20.5));

        // Paviliun Pintu Masuk Mall modern di belakang trotoar (yPhys = -10.5)
        addMesh(createMallEntranceBuilding(12, -11.5));

        addMesh(createRoadSign('P', 2.2, -0.9, Math.PI));
        addMesh(createRoadSign('20', -8, 15.6, 0));

        lampCoords = [[-8, -2.0, 0], [26, -2.0, 0], [0, 16.5, Math.PI], [22, 16.5, Math.PI]];
        treeCoords = [[-14, -4.2], [30, -4.2], [-10, 18.6], [8, 18.6], [26, 18.6]];

    } else if (levelId === 3) {
        // SKENARIO 3: Lapangan Terbuka Ujian Praktik SIM A (Satpas Polri!)
        addRoadLine(22, 4.2, 0.15, 70, 0, paintYellow);
        addRoadLine(22, -4.2, 0.15, 70, 0, paintYellow);
        for (let dx = -6; dx <= 54; dx += 4) addRoadLine(dx, 0, 0.10, 1.5, 0, paintWhite);
        addSidewalk(22, -8.8, 4.0, 82);
        addSidewalk(22, 8.8, 4.0, 82);

        // Tenda Penguji Satpas Biru + Meja Penguji di pinggir lintasan!
        addMesh(createSatpasTent(8, -9.2));
        addMesh(createSatpasTent(28, -9.2));
        addMesh(createRoadSign('SATPAS', -5, -7.1, Math.PI));
        addMesh(createRoadSign('20', -5, 7.1, 0));

        // Pagar keliling lapangan Satpas (terbuka, terang, luas!)
        addMesh(createPerimeterFence(-13.2, 92, 20));
        addMesh(createPerimeterFence(13.2, 92, 20));

        lampCoords = [[-6, -7.8, 0], [18, -7.8, 0], [42, -7.8, 0]];
        treeCoords = [[-12, -11.2], [0, -11.2], [18, -11.2], [38, -11.2], [-8, 11.2], [14, 11.2], [34, 11.2]];

    } else if (levelId === 4) {
        // SKENARIO 4: Gang Perumahan Minimalis Indonesia (Rumah Beratap Genteng Miring!)
        addSidewalk(10, -5.8, 3.2, 54);
        addSidewalk(-10, 11.8, 3.2, 34);
        addMesh(createRoadSign('20', -3, -4.3, Math.PI));

        // Deretan Rumah Minimalis 2-Lantai beratap genteng miring khas perumahan Indonesia!
        [
            { x: -4,  y: -11.5, roof: 0x7c2d12, wall: 0xebe5dc, rot: Math.PI },
            { x: 10,  y: -11.5, roof: 0x334155, wall: 0xe2e8f0, rot: Math.PI },
            { x: 24,  y: -11.5, roof: 0x7c2d12, wall: 0xf1ece1, rot: Math.PI },
            { x: -10, y: 17.5,  roof: 0x334155, wall: 0xe5e0d8, rot: 0 },
            { x: 4,   y: 17.5,  roof: 0x7c2d12, wall: 0xf1f5f9, rot: 0 },
            { x: 32,  y: 8.0,   roof: 0x475569, wall: 0xe8e2d8, rot: -Math.PI / 2 }
        ].forEach((h) => addMesh(createIndonesianHouse(h.x, h.y, h.wall, h.roof, h.rot)));

        lampCoords = [[-4, -4.8, 0], [16, -4.8, 0], [8, 10.6, Math.PI]];
        treeCoords = [[-12, -6.2], [4, -6.2], [28, -6.2], [-14, 12.6], [10, 12.6]];

    } else {
        // SKENARIO 5: Kawasan Pergudangan & Loading Dock Logistik
        addRoadLine(16, 10.5, 0.16, 80, 0, paintYellow);
        addRoadLine(16, -2.8, 0.16, 80, 0, paintYellow);
        addSidewalk(16, -5.8, 4.2, 82);
        addSidewalk(16, 17.5, 4.2, 82);

        // Gudang Logistik Atap Pelana + 3 Pintu Loading Dock
        addMesh(createWarehouseDock(scenarioConfig.target.x, scenarioConfig.target.y - 4.8));

        // Tumpukan kontainer & palet di sudut lapangan gudang
        addMesh(createStackedYardContainers(-18, -10.5));
        addMesh(createRoadSign('20', -8, -3.8, Math.PI));
        addMesh(createPerimeterFence(19.6, 88, 16));

        lampCoords = [[-10, -4.6, 0], [34, -4.6, 0], [0, 16.4, Math.PI], [28, 16.4, Math.PI]];
        treeCoords = [[-16, 18.6], [14, 18.6], [40, 18.6]];
    }

    // 3. Pasang Lampu PJU Lengkung (Maks 3 PointLight aktif agar 60 FPS locked di malam hari!)
    lampCoords.forEach(([lx, lyPhys, rotY], idx) => {
        const lampObj = createCobraStreetLight(lx, lyPhys, rotY, isNight, idx < 3);
        addMesh(lampObj.group);
        if (lampObj.light) dynamicLights.push(lampObj.light);
        if (lampObj.bulbMat) streetLampBulbs.push(lampObj.bulbMat);
        if (lampObj.haloSprite) streetLampHalos.push(lampObj.haloSprite);
    });

    // 4. Pasang Pohon Tropis Rindang (100% natural, castShadow hanya pohon terdekat)
    treeCoords.forEach(([tx, tyPhys], i) => {
        addMesh(createRealisticTropicalTree(tx, tyPhys, 0.92 + (i % 3) * 0.16, i * 19 + 7));
    });

    // 5. Distant City Horizon Silhouettes (jauh 75-115m di latar belakang -> rasa dunia luas & lapang!)
    buildDistantSkyline(addMesh);

    return {
        sceneryMeshes,
        dynamicLights,
        roadMaterial,
        streetLampBulbs,
        streetLampHalos,
        rukoMaterials
    };
}

// =========================================================================
// OBSTACLE MESHES (Target Spot, Traffic Cone, Curb, Wheel Stopper, Wall, Planter)
// =========================================================================

export function createTargetSpot(t, scene) {
    const group = new THREE.Group();
    group.position.set(t.x, 0.018, -t.y);
    group.rotation.y = t.theta + Math.PI / 2;

    const mat = new THREE.MeshBasicMaterial({
        map: getParkingTargetTexture(),
        transparent: true,
        opacity: 0.90,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(t.width, t.length), mat);
    plane.rotation.x = -Math.PI / 2;
    group.add(plane);

    scene.add(group);
    return { x: t.x, y: t.y, width: t.width, length: t.length, theta: t.theta, mesh: group, decalMat: mat };
}

export function createTrafficConeMesh() {
    const group = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38, metalness: 0.05 });
    const refMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xf1f5f9, emissiveIntensity: 0.35, roughness: 0.22 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.36), baseMat);
    base.position.y = 0.0225;
    base.castShadow = true;
    group.add(base);

    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.145, 0.68, 14), orangeMat);
    cone.position.y = 0.38;
    cone.castShadow = true;
    group.add(cone);

    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, 0.11, 14), refMat);
    band1.position.y = 0.50;
    group.add(band1);

    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.124, 0.09, 14), refMat);
    band2.position.y = 0.31;
    group.add(band2);

    const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.56),
        new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.45, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.012;
    group.add(sh);

    return group;
}

export function createCurbObstacleMesh(width, length) {
    const group = new THREE.Group();
    const curbTex = getCurbTextures(Math.max(1, Math.round(length / 1.5)));
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.16, length),
        new THREE.MeshStandardMaterial({ map: curbTex.map, bumpMap: curbTex.bumpMap, bumpScale: 0.02, roughness: 0.85 })
    );
    mesh.position.y = 0.08;
    mesh.receiveShadow = true;
    group.add(mesh);
    return group;
}

export function createWheelStopperMesh(width, length) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.13, length),
        new THREE.MeshStandardMaterial({ map: getHazardStripeTexture(2, 1), roughness: 0.72 })
    );
    mesh.position.y = 0.065;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return group;
}

export function createConcreteWallOrPillarMesh(width, length, isPillar = false) {
    const group = new THREE.Group();
    const height = isPillar ? 3.2 : 1.15;
    const cTex = getConcreteTextures(Math.max(1, Math.round(length / 2)), 1);
    const main = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, length),
        new THREE.MeshStandardMaterial({ map: cTex.map, bumpMap: cTex.bumpMap, bumpScale: 0.02, roughness: 0.88 })
    );
    main.position.y = height / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    const band = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.025, 0.34, length + 0.025),
        new THREE.MeshStandardMaterial({ map: getHazardStripeTexture(Math.max(1, Math.round(Math.max(width, length))), 1), roughness: 0.65 })
    );
    band.position.y = isPillar ? 0.65 : 0.42;
    group.add(band);

    if (!isPillar) {
        const cap = new THREE.Mesh(
            new THREE.BoxGeometry(width + 0.06, 0.08, length + 0.06),
            new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 })
        );
        cap.position.y = height + 0.04;
        group.add(cap);
    }
    return group;
}

export function createPlanterObstacleMesh(width, length) {
    const group = new THREE.Group();
    const pot = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.52, length),
        new THREE.MeshStandardMaterial({ color: 0x948777, roughness: 0.9 })
    );
    pot.position.y = 0.26;
    pot.castShadow = true;
    pot.receiveShadow = true;
    group.add(pot);

    const leaf1 = new THREE.MeshStandardMaterial({ color: 0x265932, roughness: 0.86 });
    const leaf2 = new THREE.MeshStandardMaterial({ color: 0x3b7642, roughness: 0.84 });
    const cnt = Math.max(2, Math.round(Math.max(width, length) / 0.55));
    for (let i = 0; i < cnt; i++) {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.30, 1), i % 2 === 0 ? leaf1 : leaf2);
        b.position.set((i % 2 === 0 ? 0.05 : -0.05), 0.66, ((i / (cnt - 1)) - 0.5) * (length - 0.45));
        b.scale.set(1.0, 0.78, 1.0);
        b.castShadow = true;
        group.add(b);
    }
    return group;
}

// =========================================================================
// INDONESIAN ARCHITECTURAL PROPS (Ruko, Mall Canopy, Satpas Tent, Rumah Minimalis, Gudang)
// =========================================================================

function createIndonesianRuko(x, yPhys, shopName, accentColor, isNight, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const sideMat = new THREE.MeshStandardMaterial({ color: 0xd8d3cb, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const frontMat = new THREE.MeshStandardMaterial({
        map: getRukoStorefrontTexture(shopName, accentColor, isNight),
        roughness: 0.42,
        metalness: 0.12
    });

    const w = 10.6, h = 8.4, d = 7.5;
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        [sideMat, sideMat, roofMat, roofMat, frontMat, sideMat]
    );
    body.position.y = h / 2;
    body.receiveShadow = true;
    group.add(body);

    // Kanopi teras depan toko (awning kayu/besi gelap khas ruko modern!)
    const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.3, 0.22, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 })
    );
    awning.position.set(0, 3.65, d / 2 + 0.95);
    awning.rotation.x = 0.08;
    group.add(awning);

    // Parapet atap rapi
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3), sideMat);
    parapet.position.y = h + 0.25;
    group.add(parapet);

    return { group, frontMeta: { mat: frontMat, shopName, accentColor } };
}

function createMallParkingCanopy(x, yPhys, lengthX) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, roughness: 0.45, metalness: 0.25, transparent: true, opacity: 0.88
    });

    // Atap kanopi miring ringan di atas deretan parkir mall
    const roof = new THREE.Mesh(new THREE.BoxGeometry(lengthX, 0.14, 5.4), roofMat);
    roof.position.set(0, 3.45, 0);
    roof.rotation.x = -0.06;
    roof.castShadow = true;
    group.add(roof);

    // Balok baja memanjang
    const beam = new THREE.Mesh(new THREE.BoxGeometry(lengthX, 0.22, 0.22), steelMat);
    beam.position.set(0, 3.30, 2.1);
    group.add(beam);

    // Tiang penyangga belakang (di luar slot parkir supaya tidak menghalangi mobil!)
    for (let px = -lengthX / 2 + 1.5; px <= lengthX / 2 - 1.5; px += 5.5) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.35, 0.22), steelMat);
        post.position.set(px, 1.675, 2.35);
        post.castShadow = true;
        group.add(post);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 4.2), steelMat);
        arm.position.set(px, 3.30, 0.3);
        group.add(arm);
    }
    return group;
}

function createMallEntranceBuilding(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe5e2dc, roughness: 0.82 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162b40, roughness: 0.08, metalness: 0.25, clearcoat: 1.0 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });

    const main = new THREE.Mesh(new THREE.BoxGeometry(36, 9.5, 10), wallMat);
    main.position.y = 4.75;
    main.receiveShadow = true;
    group.add(main);

    const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(16, 7.2, 0.3), glassMat);
    atriumGlass.position.set(0, 4.0, -5.05);
    group.add(atriumGlass);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.45, 4.2), accentMat);
    canopy.position.set(0, 4.2, -6.8);
    group.add(canopy);

    return group;
}

function createSatpasTent(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.3 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 });

    // 4 Tiang tenda penguji Satpas
    [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), poleMat);
        p.position.set(px, 1.3, pz);
        p.castShadow = true;
        group.add(p);
    });

    // Atap piramida tenda biru Satpas
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.25, 4), canopyMat);
    roof.position.y = 3.22;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    group.add(roof);

    // Meja penguji di bawah tenda
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.78, 0.85), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }));
    table.position.y = 0.39;
    group.add(table);

    return group;
}

function createIndonesianHouse(x, yPhys, wallHex, roofHex, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.86 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.80 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162436, roughness: 0.10, metalness: 0.25, clearcoat: 0.8 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });

    // Badan rumah 2 lantai minimalis (lebar 10.5m, dalam 7.2m, tinggi 6.2m)
    const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 6.2, 7.2), wallMat);
    body.position.y = 3.1;
    body.receiveShadow = true;
    group.add(body);

    // Pilar aksen batu alam & listplang horizontal lantai 2
    const stonePillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 0.24), stoneMat);
    stonePillar.position.set(-1.3, 3.1, 3.65);
    group.add(stonePillar);
    const band = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.24, 7.45), trimMat);
    band.position.y = 3.15;
    group.add(band);

    // Atap genteng limasan miring dengan overhang lisplang khas perumahan Indonesia!
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.7, 4), roofMat);
    roof.position.y = 7.55;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1.0, 0.88);
    group.add(roof);

    // Jendela lantai 1 & 2 dengan bingkai kusen putih + kaca reflektif
    [-3.1, 2.7].forEach((wx) => {
        [4.65, 1.85].forEach((wy) => {
            const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 0.14), frameMat);
            frame.position.set(wx, wy, 3.60);
            group.add(frame);
            const pane = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.32, 0.17), glassMat);
            pane.position.set(wx, wy, 3.61);
            group.add(pane);
            const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.35, 0.19), frameMat);
            mullion.position.set(wx, wy, 3.62);
            group.add(mullion);
        });
    });

    // Pintu kayu utama + kusen + lampu teras hangat
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.34, 0.14), frameMat);
    doorFrame.position.set(0.35, 1.17, 3.60);
    group.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.22, 0.16), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.74 }));
    door.position.set(0.35, 1.11, 3.62);
    group.add(door);

    // Kanopi carport depan rumah bertiang baja
    const carport = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 3.5), trimMat);
    carport.position.set(2.5, 2.88, 5.25);
    group.add(carport);
    [0.2, 4.8].forEach((cx) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.88, 0.14), trimMat);
        post.position.set(cx, 1.44, 6.85);
        group.add(post);
    });

    // Pagar rendah minimalis depan rumah
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.05, 0.22), wallMat);
    lowWall.position.set(-2.9, 0.525, 6.85);
    group.add(lowWall);

    return group;
}

function createWarehouseDock(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const concrete = getConcreteTextures(4, 2);
    const wallMat = new THREE.MeshStandardMaterial({ map: concrete.map, bumpMap: concrete.bumpMap, roughness: 0.88 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.48 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.55 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: getHazardStripeTexture(2, 1), roughness: 0.6 });

    const building = new THREE.Mesh(new THREE.BoxGeometry(28, 7.2, 11), wallMat);
    building.position.set(0, 3.6, 5.5);
    building.receiveShadow = true;
    group.add(building);

    // Atap pelana baja gudang 2-sisi presisi + bubungan atap
    const slopeGeo = new THREE.BoxGeometry(28.6, 0.22, 6.4);
    const slopeF = new THREE.Mesh(slopeGeo, roofMat);
    slopeF.position.set(0, 7.85, 2.75);
    slopeF.rotation.x = -0.24;
    group.add(slopeF);
    const slopeB = new THREE.Mesh(slopeGeo, roofMat);
    slopeB.position.set(0, 7.85, 8.25);
    slopeB.rotation.x = 0.24;
    group.add(slopeB);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(28.7, 0.26, 0.38), doorMat);
    ridge.position.set(0, 8.62, 5.5);
    group.add(ridge);

    [-7.8, 0, 7.8].forEach((dx) => {
        const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 0.2), doorMat);
        door.position.set(dx, 2.8, -0.04);
        group.add(door);

        const dockBump = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 0.45), hazardMat);
        dockBump.position.set(dx, 0.5, -0.1);
        group.add(dockBump);
    });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.28, 3.0), doorMat);
    canopy.position.set(0, 5.1, -1.2);
    group.add(canopy);

    return group;
}

function createStackedYardContainers(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    const colors = [0x991b1b, 0x065f46, 0x1e3a8a];
    [
        [0, 1.25, 0, colors[0]],
        [0, 3.75, 0.2, colors[1]],
        [3.1, 1.25, -0.4, colors[2]]
    ].forEach(([cx, cy, cz, col]) => {
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(2.45, 2.5, 6.2),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.35 })
        );
        m.position.set(cx, cy, cz);
        group.add(m);
    });
    return group;
}

function createPerimeterFence(zPos, lenX, centerX) {
    const fGroup = new THREE.Group();
    fGroup.position.set(centerX, 0, zPos);
    const baseWallMat = new THREE.MeshStandardMaterial({ color: 0x949ba3, roughness: 0.9 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.65, roughness: 0.4 });

    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.72, 0.26), baseWallMat);
    lowWall.position.y = 0.36;
    fGroup.add(lowWall);

    [1.12, 1.58].forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(lenX, 0.05, 0.05), ironMat);
        rail.position.y = ry;
        fGroup.add(rail);
    });

    const pillarGeo = new THREE.BoxGeometry(0.38, 1.78, 0.38);
    for (let px = -lenX / 2; px <= lenX / 2; px += 7) {
        const p = new THREE.Mesh(pillarGeo, baseWallMat);
        p.position.set(px, 0.89, 0);
        fGroup.add(p);
    }
    return fGroup;
}

function createCobraStreetLight(x, yPhys, rotY, isNight, withRealLight = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.78, roughness: 0.32 });
    const h = 6.8;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, h, 8), poleMat);
    pole.position.y = h / 2;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.85, 6), poleMat);
    arm.rotation.x = Math.PI / 2 - 0.18;
    arm.position.set(0, h - 0.08, -0.88);
    group.add(arm);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.66), poleMat);
    housing.position.set(0, h + 0.06, -1.78);
    group.add(housing);

    const bulbMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0xfff3c4 : 0xdbeafe,
        emissive: 0xffcc70,
        emissiveIntensity: isNight ? 3.2 : 0.08
    });
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.45), bulbMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(0, h - 0.005, -1.78);
    group.add(bulb);

    const haloSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: getLightHaloTexture(),
        color: 0xffd28a,
        transparent: true,
        opacity: isNight ? 0.82 : 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    }));
    haloSprite.scale.set(2.3, 2.3, 1);
    haloSprite.position.set(0, h - 0.1, -1.78);
    haloSprite.visible = isNight;
    group.add(haloSprite);

    let light = null;
    if (withRealLight) {
        light = new THREE.PointLight(0xffc978, isNight ? 18 : 0, 28, 1.6);
        light.position.set(0, h - 0.22, -1.78);
        group.add(light);
    }
    return { group, light, bulbMat, haloSprite };
}

function createRealisticTropicalTree(x, yPhys, scale = 1.0, seed = 13) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.scale.setScalar(scale);

    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.20, 1.12), new THREE.MeshStandardMaterial({ color: 0x7a7e85, roughness: 0.92 }));
    planter.position.y = 0.10;
    group.add(planter);

    const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3d2d, roughness: 0.96 });
    const leafMats = [
        new THREE.MeshStandardMaterial({ color: 0x264c2b, roughness: 0.96, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x336236, roughness: 0.94, flatShading: true }),
        new THREE.MeshStandardMaterial({ color: 0x427541, roughness: 0.92, flatShading: true })
    ];

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.18, 2.55, 7), barkMat);
    trunk.position.y = 1.35;
    trunk.castShadow = true;
    group.add(trunk);

    const sRand = (n) => {
        const v = Math.sin(seed * 91.3 + n * 47.7) * 43758.5453;
        return v - Math.floor(v);
    };
    const clusterGeo = new THREE.DodecahedronGeometry(1.0, 1);
    for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + sRand(i) * 0.6;
        const rad = i < 3 ? (0.18 + sRand(i + 20) * 0.32) : (0.68 + sRand(i + 40) * 0.72);
        const yOff = i < 3 ? (3.75 + sRand(i + 60) * 0.45) : (2.85 + sRand(i + 80) * 0.85);
        const r = 0.56 + sRand(i + 100) * 0.42;

        const leaf = new THREE.Mesh(clusterGeo, leafMats[i % leafMats.length]);
        leaf.position.set(Math.cos(angle) * rad, yOff, Math.sin(angle) * rad);
        leaf.rotation.set(sRand(i + 10) * 2, sRand(i + 30) * 2, sRand(i + 50) * 2);
        leaf.scale.set(r * 1.15, r * 0.58, r * 1.15);
        leaf.castShadow = i < 3;
        group.add(leaf);
    }

    return group;
}

function createRoadSign(type, x, yPhys, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.038, 2.55, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
    );
    pole.position.set(0, 1.275, -0.055);
    group.add(pole);

    const boardSize = type === 'SATPAS' ? 1.05 : 0.65;
    const backMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });
    const faceMat = new THREE.MeshStandardMaterial({ map: getRoadSignTexture(type), roughness: 0.32 });
    const board = new THREE.Mesh(
        new THREE.BoxGeometry(boardSize, boardSize, 0.04),
        [backMat, backMat, backMat, backMat, faceMat, backMat]
    );
    board.position.set(0, 2.45, 0);
    group.add(board);
    return group;
}

function createSecurityBooth(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.35, 2.1), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.82 }));
    body.position.y = 1.175;
    group.add(body);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.88, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 }));
    win.position.y = 1.62;
    group.add(win);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.20, 2.7), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 }));
    roof.position.y = 2.45;
    group.add(roof);
    return group;
}

function buildDistantSkyline(addMesh) {
    // 1. Clean Architectural Estate Perimeter Wall + Low Continuous Foliage Hedge (HANYA 8 mesh -> 60 FPS locked!)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.92 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x8f969f, roughness: 0.88 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3a5439, roughness: 0.96 });
    const perimeterSides = [
        { x: 76,  z: -4,  w: 0.8, d: 132, hx: 78.2, hz: -4,  hw: 2.8, hd: 134 },
        { x: -46, z: -4,  w: 0.8, d: 132, hx: -48.2, hz: -4, hw: 2.8, hd: 134 },
        { x: 15,  z: 62,  w: 124, d: 0.8, hx: 15,  hz: 64.2, hw: 126, hd: 2.8 },
        { x: 15,  z: -70, w: 124, d: 0.8, hx: 15,  hz: -72.2, hw: 126, hd: 2.8 }
    ];
    perimeterSides.forEach((s) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(s.w, 2.4, s.d), wallMat);
        wall.position.set(s.x, 1.2, s.z);
        addMesh(wall);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.18, 0.18, s.d + 0.18), capMat);
        cap.position.set(s.x, 2.48, s.z);
        addMesh(cap);

        const hedge = new THREE.Mesh(new THREE.BoxGeometry(s.hw, 3.6, s.hd), hedgeMat);
        hedge.position.set(s.hx, 1.8, s.hz);
        addMesh(hedge);
    });

    // 2. Soft Atmospheric Jakarta/BSD Distant Skyline Cluster (lembut & menyatu dengan kabut horizon!)
    const texA = getBuildingFacadeTextures(1, 2, 3, false);
    const texB = getBuildingFacadeTextures(3, 2, 2, false);
    const matA = new THREE.MeshStandardMaterial({ map: texA.map, color: 0xd0dce8, roughness: 0.95, metalness: 0.04 });
    const matB = new THREE.MeshStandardMaterial({ map: texB.map, color: 0xc2d0de, roughness: 0.95, metalness: 0.04 });
    const matMid = new THREE.MeshStandardMaterial({ color: 0xbac7d6, roughness: 0.96, metalness: 0.02 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b99a8, roughness: 0.94 });

    const towers = [
        // Kluster CBD Timur (samping kanan-kiri vanishing point, tidak memblokir tepat tengah jalan!)
        { x: 152, y: 74,  w: 22, d: 18, h: 32 },
        { x: 164, y: 48,  w: 20, d: 18, h: 46 },
        { x: 170, y: 26,  w: 24, d: 18, h: 28 },
        { x: 174, y: -26, w: 22, d: 18, h: 38 },
        { x: 162, y: -52, w: 24, d: 18, h: 30 },
        { x: 146, y: -78, w: 20, d: 16, h: 24 },
        // Kluster Utara & Selatan (apartemen & gedung perkantoran jauh)
        { x: 102, y: 122, w: 24, d: 18, h: 36 },
        { x: 54,  y: 132, w: 26, d: 18, h: 28 },
        { x: 4,   y: 128, w: 22, d: 18, h: 40 },
        { x: -46, y: 118, w: 22, d: 18, h: 26 },
        { x: 84,  y: -120, w: 24, d: 18, h: 30 },
        { x: 26,  y: -128, w: 24, d: 18, h: 26 },
        { x: -34, y: -118, w: 22, d: 18, h: 32 },
        // Kluster Barat
        { x: -130, y: 32,  w: 20, d: 24, h: 30 },
        { x: -126, y: -26, w: 20, d: 22, h: 26 }
    ];
    towers.forEach((t, i) => {
        const side = i % 3 === 0 ? matA : (i % 3 === 1 ? matB : matMid);
        const m = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), [side, side, roofMat, roofMat, side, side]);
        m.position.set(t.x, t.h / 2 - 0.1, -t.y);
        addMesh(m);
    });
}
