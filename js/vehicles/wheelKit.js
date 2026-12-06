/**
 * vehicles/wheelKit.js
 * Shared automotive materials, rounded LatheGeometry tires, 5-spoke radial alloy rims,
 * soft contact AO shadow, light material presets, headlight beams & camera mounts.
 */

import * as THREE from 'three';
import { getContactShadowTexture } from '../textures/index.js';

export const PAINT_SWATCHES = [
    { id: 'pearl',   name: 'Platinum White Pearl', hex: 0xf1f4f8 },
    { id: 'silver',  name: 'Metallic Silver',      hex: 0xa3adb8 },
    { id: 'crimson', name: 'Rallye Red',           hex: 0xc41e2e },
    { id: 'steel',   name: 'Modern Steel Grey',    hex: 0x47515e },
    { id: 'cobalt',  name: 'Deep Ocean Blue',      hex: 0x1d4b8f },
    { id: 'black',   name: 'Crystal Black',        hex: 0x1a1d24 }
];

export const sharedMats = {
    tire: new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.88, metalness: 0.04 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.90, roughness: 0.16 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x1b1f27, metalness: 0.55, roughness: 0.35 }),
    rotor: new THREE.MeshStandardMaterial({ color: 0xa1a8b3, metalness: 0.85, roughness: 0.34 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xc81e1e, metalness: 0.5, roughness: 0.35 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x171a21, roughness: 0.74, metalness: 0.14 }),
    glossBlack: new THREE.MeshStandardMaterial({ color: 0x0d1017, roughness: 0.14, metalness: 0.25 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8edf3, metalness: 0.95, roughness: 0.08 }),
    interiorDark: new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.85 }),
    seatFabric: new THREE.MeshStandardMaterial({ color: 0x2b303b, roughness: 0.90 }),
    dashAccent: new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.45, metalness: 0.35 })
};

const tireGeoCache = new Map();
export function getRoundedTireGeo(radius, width) {
    const key = `${radius.toFixed(2)}_${width.toFixed(2)}`;
    if (tireGeoCache.has(key)) return tireGeoCache.get(key);

    const hw = width / 2;
    const innerR = radius * 0.62;
    const pts = [
        new THREE.Vector2(innerR, -hw * 0.92),
        new THREE.Vector2(radius * 0.84, -hw),
        new THREE.Vector2(radius * 0.96, -hw * 0.94),
        new THREE.Vector2(radius,        -hw * 0.78),
        new THREE.Vector2(radius,         hw * 0.78),
        new THREE.Vector2(radius * 0.96,  hw * 0.94),
        new THREE.Vector2(radius * 0.84,  hw),
        new THREE.Vector2(innerR,         hw * 0.92)
    ];
    const geo = new THREE.LatheGeometry(pts, 24);
    geo.rotateZ(Math.PI / 2);
    tireGeoCache.set(key, geo);
    return geo;
}

export function createRealisticWheelAssembly(radius, width, isTruck = false, isPlayer = false) {
    const pivot = new THREE.Group();
    const spinGroup = new THREE.Group();
    pivot.add(spinGroup);

    const tire = new THREE.Mesh(getRoundedTireGeo(radius, width), sharedMats.tire);
    tire.castShadow = true;
    tire.receiveShadow = true;
    spinGroup.add(tire);

    const rimR = radius * (isTruck ? 0.58 : 0.65);
    const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(rimR, rimR, width * 0.86, 18).rotateZ(Math.PI / 2),
        sharedMats.rimDark
    );
    spinGroup.add(barrel);

    if (!isTruck) {
        const rotor = new THREE.Mesh(
            new THREE.CylinderGeometry(rimR * 0.74, rimR * 0.74, width * 0.45, 16).rotateZ(Math.PI / 2),
            sharedMats.rotor
        );
        spinGroup.add(rotor);

        if (isPlayer) {
            const cal = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, rimR * 0.34, rimR * 0.24), sharedMats.caliper);
            cal.position.set(0, rimR * 0.22, -rimR * 0.46);
            pivot.add(cal);
        }
    }

    // 5-Spoke Radial Machined Alloy Rim (rotasi +a sejajar jari-jari -> 100% simetris!)
    const spokes = isTruck ? 6 : 5;
    const spokeGeo = new THREE.BoxGeometry(0.022, rimR * 0.86, 0.032);
    for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        const sL = new THREE.Mesh(spokeGeo, sharedMats.rim);
        sL.position.set(width / 2 - 0.015, Math.cos(a) * rimR * 0.43, Math.sin(a) * rimR * 0.43);
        sL.rotation.x = a;
        spinGroup.add(sL);

        const sR = sL.clone();
        sR.position.x = -(width / 2 - 0.015);
        spinGroup.add(sR);
    }

    const lipGeo = new THREE.TorusGeometry(rimR * 0.94, 0.016, 8, 22).rotateY(Math.PI / 2);
    const lipL = new THREE.Mesh(lipGeo, sharedMats.rim);
    lipL.position.x = width / 2 - 0.012;
    spinGroup.add(lipL);
    const lipR = lipL.clone();
    lipR.position.x = -(width / 2 - 0.012);
    spinGroup.add(lipR);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, width * 0.98, 12).rotateZ(Math.PI / 2), sharedMats.rim);
    spinGroup.add(hub);

    return { pivot, spinGroup };
}

export function createGroundAO(width, length, centerZ) {
    const mat = new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.014, centerZ);
    return mesh;
}

export function createLightMaterials() {
    return {
        brakeOff: new THREE.MeshStandardMaterial({ color: 0x7a0d0d, emissive: 0x3b0404, emissiveIntensity: 0.35, roughness: 0.18 }),
        brakeOn: new THREE.MeshStandardMaterial({ color: 0xff1e1e, emissive: 0xff1515, emissiveIntensity: 3.4, roughness: 0.12 }),
        reverseOff: new THREE.MeshStandardMaterial({ color: 0xd1d7e0, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.22 }),
        reverseOn: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fafc, emissiveIntensity: 3.0, roughness: 0.10 }),
        signalOff: new THREE.MeshStandardMaterial({ color: 0x7c4a06, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.24 }),
        signalOn: new THREE.MeshStandardMaterial({ color: 0xffa800, emissive: 0xff9200, emissiveIntensity: 3.5, roughness: 0.14 }),
        headlightOn: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8e7, emissiveIntensity: 2.8, roughness: 0.08 }),
        headlightOff: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xe0f2fe, emissiveIntensity: 0.45, roughness: 0.12 })
    };
}

export function attachVehicleCameras(chassisGroup, cfg) {
    const mirrorCameraL = new THREE.PerspectiveCamera(44, 2.0, 0.15, 130);
    mirrorCameraL.position.set(cfg.mirrorX, cfg.mirrorY, cfg.mirrorZ);
    mirrorCameraL.rotation.set(-0.07, -0.14, 0);
    chassisGroup.add(mirrorCameraL);

    const mirrorCameraR = new THREE.PerspectiveCamera(44, 2.0, 0.15, 130);
    mirrorCameraR.position.set(-cfg.mirrorX, cfg.mirrorY, cfg.mirrorZ);
    mirrorCameraR.rotation.set(-0.07, 0.14, 0);
    chassisGroup.add(mirrorCameraR);

    const backupCamera = new THREE.PerspectiveCamera(96, 16 / 9, 0.12, 45);
    backupCamera.position.set(0, cfg.backupY, cfg.backupZ);
    backupCamera.rotation.set(-0.34, 0, 0);
    chassisGroup.add(backupCamera);

    return { mirrorCameraL, mirrorCameraR, backupCamera };
}

export function attachHeadlightBeams(chassisGroup, xOffset, yPos, zPos, range = 32) {
    const spots = [];
    [-1, 1].forEach((side) => {
        const spot = new THREE.SpotLight(0xfff7e6, 0, range, Math.PI / 4.6, 0.55, 1.35);
        spot.position.set(side * xOffset, yPos, zPos);
        const target = new THREE.Object3D();
        target.position.set(side * (xOffset * 1.15), 0, zPos + 15);
        spot.target = target;
        chassisGroup.add(spot);
        chassisGroup.add(target);
        spots.push(spot);
    });
    return spots;
}
