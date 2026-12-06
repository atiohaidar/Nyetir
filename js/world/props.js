/**
 * world/props.js
 * Shared reusable 3D environment props, road markings, obstacles, e-Drives sensor cones,
 * street lighting, tropical trees, perimeter wall & atmospheric distant Jakarta/BSD skyline.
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
    getBuildingFacadeTextures,
    getAsphaltStencilTexture,
    getYellowBoxTexture
} from '../textures/index.js';

export function createRoadBaseAndHelpers(addMesh, isNight, { roadW = 116, roadD = 78, roadX = 16, roadZ = -4 } = {}) {
    const outerGround = new THREE.Mesh(
        new THREE.PlaneGeometry(460, 460),
        new THREE.MeshStandardMaterial({ color: 0x3c5238, roughness: 0.96, metalness: 0.0 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.06;
    outerGround.receiveShadow = true;
    addMesh(outerGround);

    const repX = Math.max(8, Math.round(roadW / 9));
    const repY = Math.max(6, Math.round(roadD / 9));
    const asphaltTex = getAsphaltTextures(isNight, repX, repY);
    const roadMaterial = new THREE.MeshStandardMaterial({
        map: asphaltTex.map,
        roughnessMap: asphaltTex.roughnessMap,
        bumpMap: asphaltTex.bumpMap,
        bumpScale: isNight ? 0.016 : 0.025,
        roughness: isNight ? 0.60 : 0.93,
        metalness: isNight ? 0.16 : 0.02
    });
    const roadPlane = new THREE.Mesh(new THREE.PlaneGeometry(roadW, roadD), roadMaterial);
    roadPlane.rotation.x = -Math.PI / 2;
    roadPlane.position.set(roadX, 0, roadZ);
    roadPlane.receiveShadow = true;
    addMesh(roadPlane);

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

    const addAsphaltStencil = (label, x, yPhys, widthM = 5.4, heightM = 1.65, rotZ = 0, color = '#f8fafc') => {
        const mat = new THREE.MeshBasicMaterial({
            map: getAsphaltStencilTexture(label, color),
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(widthM, heightM), mat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = rotZ;
        m.position.set(x, 0.016, -yPhys);
        addMesh(m);
    };

    const addYellowBox = (x, yPhys, sizeW = 7.5, sizeH = 7.5) => {
        const mat = new THREE.MeshBasicMaterial({
            map: getYellowBoxTexture(),
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(sizeW, sizeH), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.015, -yPhys);
        addMesh(m);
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

    return { roadMaterial, paintWhite, paintYellow, addRoadLine, addZebraCross, addAsphaltStencil, addYellowBox, addSidewalk };
}

// =========================================================================
// OBSTACLE MESHES (Target Spot, Cones, e-Drives Sensor Poles, Curb, Wall)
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

/**
 * Traffic Cone / Patok Sensor Elektronik E-Drives SATPAS!
 * Jika withSensor=true, dilengkapi lampu LED hijau di puncak yang berubah MERAH kedip saat tersenggol!
 */
export function createTrafficConeMesh(withSensor = false) {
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

    if (withSensor) {
        // Tiang tipis + LED Vibration Sensor E-Drives (Hijau aman -> Merah saat kesenggol!)
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.28, 8), baseMat);
        pole.position.y = 0.82;
        group.add(pole);

        const ledMat = new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x10b981,
            emissiveIntensity: 2.6,
            roughness: 0.15
        });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), ledMat);
        led.position.y = 0.97;
        group.add(led);
        group.userData.sensorLedMat = ledMat;
    }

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
// SHARED INDONESIAN ARCHITECTURE & STREET PROPS
// =========================================================================

export function createIndonesianRuko(x, yPhys, shopName, accentColor, isNight, rotY = 0) {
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

    const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.3, 0.22, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.65 })
    );
    awning.position.set(0, 3.65, d / 2 + 0.95);
    awning.rotation.x = 0.08;
    group.add(awning);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.55, d + 0.3), sideMat);
    parapet.position.y = h + 0.25;
    group.add(parapet);

    return { group, frontMeta: { mat: frontMat, shopName, accentColor } };
}

export function createPerimeterFence(zPos, lenX, centerX) {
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

export function createCobraStreetLight(x, yPhys, rotY, isNight, withRealLight = false) {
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

export function createRealisticTropicalTree(x, yPhys, scale = 1.0, seed = 13) {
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

export function createRoadSign(type, x, yPhys, rotY = 0) {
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

export function createSecurityBooth(x, yPhys) {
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

export function buildDistantSkyline(addMesh) {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.92 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x8f969f, roughness: 0.88 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3a5439, roughness: 0.96 });
    const perimeterSides = [
        { x: 84,  z: -4,  w: 0.8, d: 146, hx: 86.2, hz: -4,  hw: 2.8, hd: 148 },
        { x: -48, z: -4,  w: 0.8, d: 146, hx: -50.2, hz: -4, hw: 2.8, hd: 148 },
        { x: 18,  z: 68,  w: 134, d: 0.8, hx: 18,  hz: 70.2, hw: 136, hd: 2.8 },
        { x: 18,  z: -76, w: 134, d: 0.8, hx: 18,  hz: -78.2, hw: 136, hd: 2.8 }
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

    const texA = getBuildingFacadeTextures(1, 2, 3, false);
    const texB = getBuildingFacadeTextures(3, 2, 2, false);
    const matA = new THREE.MeshStandardMaterial({ map: texA.map, color: 0xd0dce8, roughness: 0.95, metalness: 0.04 });
    const matB = new THREE.MeshStandardMaterial({ map: texB.map, color: 0xc2d0de, roughness: 0.95, metalness: 0.04 });
    const matMid = new THREE.MeshStandardMaterial({ color: 0xbac7d6, roughness: 0.96, metalness: 0.02 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b99a8, roughness: 0.94 });

    const towers = [
        { x: 158, y: 74,  w: 22, d: 18, h: 32 },
        { x: 170, y: 48,  w: 20, d: 18, h: 46 },
        { x: 176, y: 26,  w: 24, d: 18, h: 28 },
        { x: 178, y: -26, w: 22, d: 18, h: 38 },
        { x: 166, y: -52, w: 24, d: 18, h: 30 },
        { x: 150, y: -78, w: 20, d: 16, h: 24 },
        { x: 102, y: 126, w: 24, d: 18, h: 36 },
        { x: 54,  y: 136, w: 26, d: 18, h: 28 },
        { x: 4,   y: 132, w: 22, d: 18, h: 40 },
        { x: -46, y: 122, w: 22, d: 18, h: 26 },
        { x: 84,  y: -124, w: 24, d: 18, h: 30 },
        { x: 26,  y: -132, w: 24, d: 18, h: 26 },
        { x: -34, y: -122, w: 22, d: 18, h: 32 },
        { x: -132, y: 32,  w: 20, d: 24, h: 30 },
        { x: -128, y: -26, w: 20, d: 22, h: 26 }
    ];
    towers.forEach((t, i) => {
        const side = i % 3 === 0 ? matA : (i % 3 === 1 ? matB : matMid);
        const m = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), [side, side, roofMat, roofMat, side, side]);
        m.position.set(t.x, t.h / 2 - 0.1, -t.y);
        addMesh(m);
    });
}
