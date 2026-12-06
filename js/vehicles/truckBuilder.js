/**
 * vehicles/truckBuilder.js
 * Truk Kontainer 40FT — Hino/Volvo Cab-Over RHD + Recessed Fifth-Wheel Kingpin + Tandem Dual Axles
 */

import * as THREE from 'three';
import { getContainerTextures, getLicensePlateTexture } from '../textures/index.js';
import {
    sharedMats,
    createRealisticWheelAssembly,
    createGroundAO,
    createLightMaterials,
    attachVehicleCameras,
    attachHeadlightBeams
} from './wheelKit.js';

export function createTractorVehicle(physics, scene, paintHex = 0xc41e2e) {
    const carGroup = new THREE.Group();
    const chassisGroup = new THREE.Group();
    carGroup.add(chassisGroup);

    const w = physics.width;      // 2.4
    const l = physics.length;     // 6.0
    const rearAxleZLocal = -l / 2 + physics.rearOverhang; // -2.0
    const centerZ = -rearAxleZLocal; // +2.0

    const cabMat = new THREE.MeshPhysicalMaterial({
        color: paintHex, metalness: 0.56, roughness: 0.24, clearcoat: 0.95, clearcoatRoughness: 0.08
    });
    const darkSteel = sharedMats.trim;
    const chromeMat = sharedMats.chrome;
    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x0c1626, metalness: 0.15, roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1.0
    });
    const lightMats = createLightMaterials();

    [-0.48, 0.48].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, l - 0.2), darkSteel);
        rail.position.set(rx, 0.54, centerZ);
        rail.castShadow = true;
        rail.receiveShadow = true;
        chassisGroup.add(rail);
    });

    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.5), chromeMat);
    catwalk.position.set(0, 0.70, 1.35);
    chassisGroup.add(catwalk);

    const tankGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.55, 16).rotateX(Math.PI / 2);
    [-1, 1].forEach((s) => {
        const tank = new THREE.Mesh(tankGeo, chromeMat);
        tank.position.set(s * (w / 2 - 0.30), 0.56, 1.65);
        tank.castShadow = true;
        chassisGroup.add(tank);
    });

    const cabZ = 3.78;
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 2.02, 2.28), cabMat);
    cabBody.position.set(0, 1.72, cabZ);
    cabBody.castShadow = true;
    cabBody.receiveShadow = true;
    chassisGroup.add(cabBody);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, 0.56, 1.42), cabMat);
    fairing.position.set(0, 2.94, cabZ - 0.18);
    fairing.rotation.x = 0.20;
    fairing.castShadow = true;
    chassisGroup.add(fairing);

    const frontZ = centerZ + l / 2;
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(w, 0.44, 0.28), darkSteel);
    bumper.position.set(0, 0.54, frontZ - 0.1);
    bumper.castShadow = true;
    chassisGroup.add(bumper);

    const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(w - 0.44, 0.94, 0.06), sharedMats.glossBlack);
    grilleBack.position.set(0, 1.30, frontZ - 0.10);
    chassisGroup.add(grilleBack);
    for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.54, 0.055, 0.08), chromeMat);
        bar.position.set(0, 0.98 + i * 0.21, frontZ - 0.08);
        chassisGroup.add(bar);
    }

    const ws = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, 0.86, 0.06), glassMat);
    ws.position.set(0, 2.22, frontZ - 0.09);
    ws.rotation.x = -0.10;
    chassisGroup.add(ws);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 0.16, 0.28), darkSteel);
    visor.position.set(0, 2.70, frontZ);
    visor.rotation.x = 0.25;
    chassisGroup.add(visor);

    [-1, 1].forEach((s) => {
        const sg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 1.15), glassMat);
        sg.position.set(s * (w / 2 - 0.03), 2.18, cabZ + 0.35);
        chassisGroup.add(sg);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.04, 0.04), darkSteel);
        arm.position.set(s * (w / 2 + 0.11), 2.26, cabZ + 0.95);
        chassisGroup.add(arm);

        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.16), darkSteel);
        housing.position.set(s * (w / 2 + 0.24), 2.08, cabZ + 0.95);
        chassisGroup.add(housing);

        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.5, 10), chromeMat);
        stack.position.set(s * (w / 2 - 0.24), 1.98, cabZ - 1.24);
        stack.castShadow = true;
        chassisGroup.add(stack);

        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 1.18), darkSteel);
        guard.position.set(s * (w / 2 - 0.30), 1.04, 0);
        chassisGroup.add(guard);
    });

    const hitch = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.14, 18), darkSteel);
    hitch.position.set(0, 0.78, 0);
    chassisGroup.add(hitch);

    const dash = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.38, 0.45), sharedMats.interiorDark);
    dash.position.set(0, 1.68, cabZ + 0.85);
    chassisGroup.add(dash);

    const truckSteer = new THREE.Group();
    truckSteer.position.set(-0.56, 1.92, cabZ + 0.56);
    truckSteer.rotation.x = -0.62;
    truckSteer.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 24), sharedMats.glossBlack));
    truckSteer.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.036, 0.025), sharedMats.dashAccent));
    chassisGroup.add(truckSteer);

    const headlightMeshes = [], brakeLights = [], reverseLights = [], leftSignals = [], rightSignals = [];
    [-1, 1].forEach((s) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.15, 0.06), lightMats.headlightOn);
        hl.position.set(s * (w / 2 - 0.36), 0.58, frontZ + 0.05);
        chassisGroup.add(hl);
        headlightMeshes.push(hl);

        const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.06), lightMats.signalOff);
        sigF.position.set(s * (w / 2 - 0.12), 0.58, frontZ + 0.05);
        chassisGroup.add(sigF);
        (s > 0 ? leftSignals : rightSignals).push(sigF);

        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.05), lightMats.brakeOff);
        bl.position.set(s * 0.72, 0.48, -physics.rearOverhang - 0.02);
        chassisGroup.add(bl);
        brakeLights.push(bl);
    });

    const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.48, 0.14),
        new THREE.MeshStandardMaterial({ map: getLicensePlateTexture('B 9040 TJU', '04·29'), roughness: 0.4 })
    );
    plate.position.set(0, 0.52, frontZ + 0.06);
    chassisGroup.add(plate);

    const wheelR = 0.48;
    const wheelsRoot = new THREE.Group();
    carGroup.add(wheelsRoot);
    const spinningWheels = [];

    const fl = createRealisticWheelAssembly(wheelR, 0.28, true, false);
    fl.pivot.position.set(w / 2 - 0.12, wheelR, physics.wheelbase);
    wheelsRoot.add(fl.pivot);
    spinningWheels.push({ node: fl.spinGroup, dir: 1, radius: wheelR });

    const fr = createRealisticWheelAssembly(wheelR, 0.28, true, false);
    fr.pivot.position.set(-(w / 2 - 0.12), wheelR, physics.wheelbase);
    wheelsRoot.add(fr.pivot);
    spinningWheels.push({ node: fr.spinGroup, dir: 1, radius: wheelR });

    [w / 2 - 0.10, w / 2 - 0.40, -(w / 2 - 0.10), -(w / 2 - 0.40)].forEach((wx) => {
        const rw = createRealisticWheelAssembly(wheelR, 0.26, true, false);
        rw.pivot.position.set(wx, wheelR, 0);
        wheelsRoot.add(rw.pivot);
        spinningWheels.push({ node: rw.spinGroup, dir: 1, radius: wheelR });
    });

    carGroup.add(createGroundAO(w + 0.9, l + 1.0, centerZ));

    const spotLights = attachHeadlightBeams(chassisGroup, w / 2 - 0.36, 0.62, frontZ + 0.08, 38);
    const cameras = attachVehicleCameras(chassisGroup, {
        mirrorX: w / 2 + 0.36,
        mirrorY: 2.08,
        mirrorZ: cabZ + 0.92,
        backupY: 0.74,
        backupZ: -physics.rearOverhang - 0.08
    });

    scene.add(carGroup);

    return {
        carGroup, chassisGroup, frontWheelL: fl.pivot, frontWheelR: fr.pivot, spinningWheels,
        steeringWheel: truckSteer, steeringAxis: 'z', steeringInitQuat: truckSteer.quaternion.clone(),
        bodyPaintMat: cabMat, lightMats, brakeLights, reverseLights, leftSignals, rightSignals,
        headlightMeshes, spotLights,
        cabinEyeLocal: new THREE.Vector3(-0.56, 2.28, cabZ + 0.36),
        hoodEyeLocal: new THREE.Vector3(0, 2.02, frontZ + 0.12),
        ...cameras
    };
}

export function createTrailerVehicle(physics, scene) {
    const trailerGroup = new THREE.Group();
    const w = physics.trailerWidth;  // 2.4
    const l = physics.trailerLength; // 8.5
    const h = 2.45;

    const rearOverhangTr = 1.5;
    const centerZ = l / 2 - rearOverhangTr; // +2.75m

    const cTex = getContainerTextures();
    const sideMat = new THREE.MeshStandardMaterial({ map: cTex.sideMap, bumpMap: cTex.bumpMap, bumpScale: 0.05, metalness: 0.38, roughness: 0.48 });
    const plainMat = new THREE.MeshStandardMaterial({ map: cTex.plainMap, bumpMap: cTex.bumpMap, bumpScale: 0.04, metalness: 0.38, roughness: 0.50 });
    const rearMat = new THREE.MeshStandardMaterial({ map: cTex.rearMap, metalness: 0.40, roughness: 0.46 });
    const steelMat = sharedMats.trim;
    const lightMats = createLightMaterials();

    const frame = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.26, l - 0.12), steelMat);
    frame.position.set(0, 0.92, centerZ);
    frame.castShadow = true;
    frame.receiveShadow = true;
    trailerGroup.add(frame);

    const container = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, l - 0.10),
        [sideMat, sideMat, plainMat, plainMat, plainMat, rearMat]
    );
    container.position.set(0, h / 2 + 1.05, centerZ);
    container.castShadow = true;
    container.receiveShadow = true;
    trailerGroup.add(container);

    const kingpin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 12), steelMat);
    kingpin.position.set(0, 0.78, physics.trailerDrawbar);
    trailerGroup.add(kingpin);

    [-1, 1].forEach((s) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.14), steelMat);
        leg.position.set(s * (w / 2 - 0.36), 0.52, 4.4);
        trailerGroup.add(leg);

        const sideGuard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 3.0), steelMat);
        sideGuard.position.set(s * (w / 2 - 0.04), 0.50, 2.2);
        trailerGroup.add(sideGuard);
    });

    const rearZ = -rearOverhangTr;
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.18, 0.14), steelMat);
    rearBumper.position.set(0, 0.58, rearZ - 0.04);
    trailerGroup.add(rearBumper);

    const brakeLights = [], reverseLights = [], leftSignals = [], rightSignals = [];
    [-1, 1].forEach((s) => {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.05), lightMats.brakeOff);
        bl.position.set(s * (w / 2 - 0.42), 0.80, rearZ - 0.06);
        trailerGroup.add(bl);
        brakeLights.push(bl);

        const rl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.05), lightMats.reverseOff);
        rl.position.set(s * (w / 2 - 0.70), 0.80, rearZ - 0.06);
        trailerGroup.add(rl);
        reverseLights.push(rl);

        const sl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.05), lightMats.signalOff);
        sl.position.set(s * (w / 2 - 0.16), 0.80, rearZ - 0.06);
        trailerGroup.add(sl);
        (s > 0 ? leftSignals : rightSignals).push(sl);
    });

    const trailerBackupCam = new THREE.PerspectiveCamera(102, 16 / 9, 0.15, 45);
    trailerBackupCam.position.set(0, 1.08, rearZ - 0.12);
    trailerBackupCam.rotation.set(-0.38, 0, 0);
    trailerGroup.add(trailerBackupCam);

    const wheelR = 0.46;
    const wheels = [];
    [0.55, -0.55].forEach((az) => {
        [w / 2 - 0.10, w / 2 - 0.40, -(w / 2 - 0.10), -(w / 2 - 0.40)].forEach((wx) => {
            const tw = createRealisticWheelAssembly(wheelR, 0.25, true, false);
            tw.pivot.position.set(wx, wheelR, az);
            trailerGroup.add(tw.pivot);
            wheels.push(tw.spinGroup);
        });
    });

    trailerGroup.add(createGroundAO(w + 0.9, l + 1.0, centerZ));
    scene.add(trailerGroup);

    return { trailerGroup, wheels, brakeLights, reverseLights, leftSignals, rightSignals, trailerBackupCam };
}
