/**
 * game.js — NYETIR 3.0
 * Koordinator Utama Simulasi Mengemudi & Parkir 3D Indonesia (60 FPS, Zero GLB, 100% RHD)
 */

import * as THREE from 'three';
import { CarPhysics, OBB, Vector2D } from './physics.js';
import { CarSound } from './sound.js';
import { LEVELS } from '../data/levels.js';
import { GameRenderer } from './renderer.js';
import { CameraManager } from './camera.js';
import { InputManager } from './input.js';
import { UIManager } from '../ui/ui.js';
import {
    getAsphaltTextures,
    getRukoStorefrontTexture,
    getSatpasBuildingFacadeTexture,
    getTrajectoryRibbonTexture
} from '../textures/index.js';
import {
    createPlayerCarVehicle,
    createTractorVehicle,
    createTrailerVehicle,
    createRealisticParkedCar,
    PAINT_SWATCHES
} from '../vehicles/index.js';
import {
    buildScenarioEnvironment,
    createTargetSpot,
    createTrafficConeMesh,
    createCurbObstacleMesh,
    createWheelStopperMesh,
    createConcreteWallOrPillarMesh,
    createPlanterObstacleMesh
} from '../world/maps/index.js';

let renderer, cameraManager, inputManager, uiManager, sound;
let physics = null;
let vehicleRefs = null;
let trailerRefs = null;

let selectedVehicleType = 'hatchback'; // 'hatchback' | 'mpv' | 'trailer'
let selectedPaintHex = PAINT_SWATCHES[0].hex;
let currentLevel = 1;
let levelCompleted = false;
let gameStarted = false;

let obstaclesPhysics = [];
let obstaclesMeshes = [];
let sceneryMeshes = [];
let dynamicLights = [];
let streetLampBulbs = [];
let streetLampHalos = [];
let rukoMaterials = [];
let satpasFacades = [];
let policeRotators = [];
let roadMaterial = null;
let targetSpot = null;

let trajectoryActive = true;
let trajectoryLine = null;
let mirrorsEnabled = true;

let lastTime = 0;
let _fpsFrames = 0;
let _fpsLastSample = 0;
let _jackknifeNotified = false;
const _steerAxisZ = new THREE.Vector3(0, 0, 1);
const _tempQuat = new THREE.Quaternion();

window.addEventListener('DOMContentLoaded', () => {
    if (window.lucide) lucide.createIcons();

    sound = new CarSound();
    renderer = new GameRenderer();
    cameraManager = new CameraManager();
    inputManager = new InputManager();
    uiManager = new UIManager();

    const canvas = document.getElementById('three-canvas');
    renderer.init(canvas);

    renderer.onTimeOfDayChange = (preset) => {
        applyTimeOfDayToWorld(preset);
        uiManager.updateTimeUI(preset);
    };

    initHandlers(canvas);
    initGameLevel(currentLevel);

    requestAnimationFrame(gameLoop);

    document.getElementById('btn-start').addEventListener('click', () => {
        sound.init();
        sound.setVehicleType(selectedVehicleType);
        gameStarted = true;
        cameraManager.showcaseActive = false;
        document.getElementById('start-overlay').classList.add('hidden');
        uiManager.setHudHidden(false);
        uiManager.showToast('W maju • S rem & otomatis mundur • Fokus di setir (A/D)', 'info', 3000);
    });
});

function initHandlers(canvas) {
    uiManager.init();
    uiManager.onResetLevel = () => initGameLevel(currentLevel);
    uiManager.onLevelSelect = (lvl) => {
        currentLevel = lvl;
        initGameLevel(currentLevel);
        uiManager.showToast(`Skenario ${lvl}: ${LEVELS[lvl].title}`, 'info');
    };
    uiManager.onVehicleSelect = (vType) => {
        selectedVehicleType = vType;
        sound.setVehicleType(vType);
        initGameLevel(currentLevel);
        uiManager.closeDrawer();
    };
    uiManager.onPaintSelect = (hex) => {
        selectedPaintHex = hex;
        if (vehicleRefs && vehicleRefs.bodyPaintMat) {
            vehicleRefs.bodyPaintMat.color.setHex(hex);
        }
    };
    uiManager.onCameraSelect = (mode) => {
        if (mode === 'cycle') cameraManager.cycle();
        else cameraManager.setMode(mode);
    };
    uiManager.onTimeCycle = () => {
        const order = ['day', 'golden', 'night'];
        const next = order[(order.indexOf(renderer.timeOfDay) + 1) % order.length];
        renderer.setTimeOfDay(next);
    };
    uiManager.onToggleTrajectory = () => {
        trajectoryActive = !trajectoryActive;
        uiManager.updateToggleButtons({ trajectoryActive, mirrorsEnabled, muted: sound.muted });
    };
    uiManager.onToggleMirrors = () => {
        mirrorsEnabled = !mirrorsEnabled;
        uiManager.updateToggleButtons({ trajectoryActive, mirrorsEnabled, muted: sound.muted });
    };
    uiManager.onToggleSound = () => {
        sound.init();
        sound.setMuted(!sound.muted);
        uiManager.updateToggleButtons({ trajectoryActive, mirrorsEnabled, muted: sound.muted });
    };
    uiManager.onToggleHud = () => uiManager.setHudHidden(!uiManager.isHudHidden);
    uiManager.onSignalLeft = () => physics && physics.toggleLeftSignal();
    uiManager.onSignalRight = () => physics && physics.toggleRightSignal();
    uiManager.onHazard = () => physics && physics.toggleHazard();
    uiManager.onToggleHeadlights = () => {
        if (!physics) return;
        physics.headlightsOn = !physics.headlightsOn;
        uiManager.showToast(physics.headlightsOn ? 'Lampu Utama: ON' : 'Lampu Utama: OFF', 'info', 1400);
    };

    cameraManager.onModeChange = (mode) => uiManager.updateCameraUI(mode);

    inputManager.cameraManagerRef = cameraManager;
    inputManager.onCameraCycle = () => cameraManager.cycle();
    inputManager.onResetLevel = () => initGameLevel(currentLevel);
    inputManager.onToggleHud = () => uiManager.setHudHidden(!uiManager.isHudHidden);
    inputManager.onToggleTrajectory = () => uiManager.onToggleTrajectory();
    inputManager.onToggleMenu = () => uiManager.toggleDrawer();
    inputManager.onToggleHeadlights = () => uiManager.onToggleHeadlights();
    inputManager.onSignalLeft = () => physics && physics.toggleLeftSignal();
    inputManager.onSignalRight = () => physics && physics.toggleRightSignal();
    inputManager.onHazard = () => physics && physics.toggleHazard();

    inputManager.init(
        canvas,
        document.querySelector('.wheel-container'),
        document.getElementById('steering-wheel-svg'),
        document.getElementById('mouse-steer-hud')
    );

    window.addEventListener('wheel', (e) => {
        if (!gameStarted) return;
        if (cameraManager.mode === 'chase') {
            cameraManager.chaseDistance = Math.max(3.8, Math.min(20.0, cameraManager.chaseDistance + e.deltaY * 0.005));
        } else if (cameraManager.mode === 'top') {
            cameraManager.topHeight = Math.max(9.0, Math.min(44.0, cameraManager.topHeight + e.deltaY * 0.012));
        }
    }, { passive: true });
}

function applyTimeOfDayToWorld(preset) {
    const isNight = preset === 'night';
    if (roadMaterial) {
        const tex = getAsphaltTextures(isNight, 13, 9);
        roadMaterial.map = tex.map;
        roadMaterial.roughnessMap = tex.roughnessMap;
        roadMaterial.bumpMap = tex.bumpMap;
        roadMaterial.bumpScale = isNight ? 0.016 : 0.025;
        roadMaterial.roughness = isNight ? 0.60 : 0.93;
        roadMaterial.metalness = isNight ? 0.16 : 0.02;
        roadMaterial.needsUpdate = true;
    }
    dynamicLights.forEach((l) => { l.intensity = isNight ? 18 : 0; });
    streetLampBulbs.forEach((mat) => { mat.emissiveIntensity = isNight ? 3.2 : 0.08; });
    streetLampHalos.forEach((sp) => { sp.visible = isNight; sp.material.opacity = isNight ? 0.82 : 0.0; });
    rukoMaterials.forEach((rm) => {
        rm.mat.map = getRukoStorefrontTexture(rm.shopName, rm.accentColor, isNight);
        rm.mat.emissive.setHex(0x000000);
        rm.mat.emissiveIntensity = 0.0;
        rm.mat.needsUpdate = true;
    });
    satpasFacades.forEach((mat) => {
        mat.map = getSatpasBuildingFacadeTexture(isNight);
        mat.needsUpdate = true;
    });
}

function initGameLevel(levelIndex) {
    const scene = renderer.scene;

    obstaclesMeshes.forEach(m => scene.remove(m));
    obstaclesMeshes = [];
    obstaclesPhysics = [];
    sceneryMeshes.forEach(m => scene.remove(m));
    sceneryMeshes = [];
    dynamicLights = [];
    streetLampBulbs = [];
    streetLampHalos = [];
    rukoMaterials = [];
    satpasFacades = [];
    policeRotators = [];

    if (targetSpot && targetSpot.mesh) scene.remove(targetSpot.mesh);
    if (vehicleRefs && vehicleRefs.carGroup) scene.remove(vehicleRefs.carGroup);
    if (trailerRefs && trailerRefs.trailerGroup) scene.remove(trailerRefs.trailerGroup);
    if (trajectoryLine) scene.remove(trajectoryLine);

    vehicleRefs = null;
    trailerRefs = null;
    trajectoryLine = null;
    levelCompleted = false;
    _jackknifeNotified = false;
    uiManager.hideModal();

    const levelData = LEVELS[levelIndex];
    const config = levelData[selectedVehicleType] || levelData.hatchback;
    uiManager.updateLevelInfo(levelData.title, levelData.subtitle, levelIndex);

    physics = new CarPhysics(config.playerStart.x, config.playerStart.y, config.playerStart.theta);
    physics.configureVehicleType(selectedVehicleType);
    physics.reset(config.playerStart.x, config.playerStart.y, config.playerStart.theta);
    physics.setRamp(config.ramp || null);
    inputManager.physicsRef = physics;

    physics.onConeKnocked = () => {
        sound.playConeKnock();
        cameraManager.triggerShake(0.08);
        uiManager.showToast(`Patok / Cone tersenggol roboh! (Total: ${physics.conesHit})`, 'warn', 2100);
    };
    physics.onImpact = ({ category, severity, dmgAdd }) => {
        if (category === 'curb') {
            sound.playCurbBump();
            cameraManager.triggerShake(0.12);
            uiManager.showToast('Ban menyentuh kanstin trotoar!', 'warn', 1700);
        } else if (category === 'stopper') {
            sound.playCurbBump();
            cameraManager.triggerShake(0.08);
            uiManager.showToast('Ban tepat di ganjalan ban (Wheel Stopper) ✓', 'info', 2000);
        } else if (severity === 'crash') {
            sound.playCollisionSound('crash');
            cameraManager.triggerShake(0.40);
            sound.stop();
            uiManager.showCrashScreen(physics.damage, () => initGameLevel(currentLevel));
        } else {
            sound.playCollisionSound('scrape');
            cameraManager.triggerShake(0.22);
            uiManager.showToast(`Bodi menyerempet! (-${dmgAdd}% kondisi bodi)`, 'danger', 2100);
        }
    };
    physics.onGearAutoSwitch = (g) => {
        sound.playGearShift();
        uiManager.updateGearUI(g);
    };

    sound.stop();

    const env = buildScenarioEnvironment(scene, levelIndex, config, renderer.timeOfDay);
    sceneryMeshes = env.sceneryMeshes;
    dynamicLights = env.dynamicLights;
    streetLampBulbs = env.streetLampBulbs;
    streetLampHalos = env.streetLampHalos;
    rukoMaterials = env.rukoMaterials;
    satpasFacades = env.satpasFacades || [];
    policeRotators = env.policeRotators || [];
    roadMaterial = env.roadMaterial;

    createTrajectoryLineMesh(scene);
    targetSpot = createTargetSpot(config.target, scene);

    config.obstacles.forEach((obs) => {
        let mesh;
        let category = obs.type;
        if (obs.type === 'car') {
            mesh = createRealisticParkedCar(obs.color, obs.variant || 'sedan', obs.plate || 'B 1234 XYZ');
        } else if (obs.type === 'cone') {
            mesh = createTrafficConeMesh(Boolean(obs.sensor));
        } else if (obs.type === 'curb') {
            mesh = createCurbObstacleMesh(obs.width, obs.length);
        } else if (obs.type === 'stopper') {
            mesh = createWheelStopperMesh(obs.width, obs.length);
        } else if (obs.type === 'pillar') {
            mesh = createConcreteWallOrPillarMesh(obs.width, obs.length, true);
            category = 'wall';
        } else if (obs.type === 'planter') {
            mesh = createPlanterObstacleMesh(obs.width, obs.length);
            category = 'wall';
        } else {
            mesh = createConcreteWallOrPillarMesh(obs.width, obs.length, false);
            category = 'wall';
        }

        mesh.position.set(obs.x, 0, -obs.y);
        mesh.rotation.y = obs.theta + Math.PI / 2;
        scene.add(mesh);
        obstaclesMeshes.push(mesh);

        obstaclesPhysics.push(new OBB(
            new Vector2D(obs.x, obs.y),
            obs.width,
            obs.length,
            obs.theta,
            obs.length / 2,
            { category, meshRef: mesh }
        ));
    });

    if (selectedVehicleType === 'trailer') {
        vehicleRefs = createTractorVehicle(physics, scene, selectedPaintHex);
        trailerRefs = createTrailerVehicle(physics, scene);
    } else {
        vehicleRefs = createPlayerCarVehicle(selectedVehicleType, physics, scene, selectedPaintHex);
    }

    syncVehicleTransforms(0);
    renderer.updateSunTarget(physics.x, -physics.y);
    uiManager.updateGearUI(physics.gear);
    uiManager.updateTimeUI(renderer.timeOfDay);
    uiManager.updateCameraUI(cameraManager.mode);
    uiManager.updateToggleButtons({ trajectoryActive, mirrorsEnabled, muted: sound.muted });
}

function gameLoop(timestamp) {
    requestAnimationFrame(gameLoop);

    if (lastTime === 0) {
        lastTime = timestamp;
        _fpsLastSample = timestamp;
        return;
    }
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    if (dt > 0.08) dt = 0.08;

    // Live FPS meter (updated 2× per second)
    _fpsFrames++;
    if (timestamp - _fpsLastSample >= 500) {
        const fps = Math.round((_fpsFrames * 1000) / (timestamp - _fpsLastSample));
        uiManager.updateFPS(fps);
        _fpsFrames = 0;
        _fpsLastSample = timestamp;
    }

    if (gameStarted && physics) {
        inputManager.update(physics);
        physics.update(dt, obstaclesPhysics);

        if (physics.hasTrailer && physics.isJackknifeWarning && !_jackknifeNotified) {
            _jackknifeNotified = true;
            uiManager.showToast('⚠ Sudut gandengan terlalu tajam (Jackknife)! Luruskan setir / maju.', 'danger', 2600);
        } else if (!physics.isJackknifeWarning) {
            _jackknifeNotified = false;
        }
    }

    const sensors = physics ? physics.readSensors(obstaclesPhysics) : [];
    let minSensorDist = 99;
    for (let i = 0; i < sensors.length; i++) {
        if (sensors[i].distance < minSensorDist) minSensorDist = sensors[i].distance;
    }

    if (gameStarted && physics) sound.update(dt, physics, minSensorDist);

    // Animasi Rotator Biru-Biru Mobil Patroli Polisi Satlantas (UU No. 22/2009!)
    if (policeRotators.length > 0) {
        const phase = Math.floor(timestamp / 180) % 2 === 0;
        for (let i = 0; i < policeRotators.length; i++) {
            const rot = policeRotators[i];
            const flip = (i % 2 === 0) ? phase : !phase;
            rot.leftMat.emissiveIntensity = flip ? 4.2 : 0.45;
            rot.rightMat.emissiveIntensity = flip ? 0.45 : 4.2;
        }
    }

    syncVehicleTransforms(dt);
    updateVehicleLights();
    updateTrajectoryVisual();

    if (physics) renderer.updateSunTarget(physics.x, -physics.y);
    cameraManager.update(renderer.camera, physics, vehicleRefs, dt);

    const parkStatus = evaluateParkStatus(dt);
    if (gameStarted && !levelCompleted && parkStatus.completed) {
        onParkingSuccess(parkStatus);
    }

    const showMirrors = gameStarted && mirrorsEnabled && cameraManager.mode !== 'top';
    const showBackupCam = gameStarted && physics && physics.gear === 'R' && !physics.isCrashed;

    if (physics) uiManager.updateDashboard(physics, sensors, parkStatus, { showMirrors, showBackupCam });

    const activeBackupCam = (physics && physics.hasTrailer && trailerRefs)
        ? trailerRefs.trailerBackupCam
        : (vehicleRefs ? vehicleRefs.backupCamera : null);

    renderer.render(
        vehicleRefs ? vehicleRefs.mirrorCameraL : null,
        vehicleRefs ? vehicleRefs.mirrorCameraR : null,
        activeBackupCam,
        { showMirrors, showBackupCam }
    );
}

function syncVehicleTransforms(dt) {
    if (!vehicleRefs || !physics) return;
    const { carGroup, chassisGroup, frontWheelL, frontWheelR, spinningWheels, steeringWheel } = vehicleRefs;

    carGroup.position.set(physics.x, physics.groundY || 0, -physics.y);
    carGroup.rotation.y = physics.theta + Math.PI / 2;

    if (chassisGroup) {
        chassisGroup.rotation.x = physics.pitch - (physics.rampPitch || 0);
        chassisGroup.rotation.z = physics.roll;
        chassisGroup.position.y = Math.max(-0.025, Math.min(0.045, physics.bumpY));
    }

    if (frontWheelL) frontWheelL.rotation.y = physics.leftWheelAngle;
    if (frontWheelR) frontWheelR.rotation.y = physics.rightWheelAngle;

    if (dt > 0 && spinningWheels) {
        for (let i = 0; i < spinningWheels.length; i++) {
            const w = spinningWheels[i];
            w.node.rotation.x += (physics.velocity / (w.radius || 0.32)) * dt * (w.dir || 1);
        }
    }

    if (steeringWheel && vehicleRefs.steeringInitQuat) {
        const steerRatio = physics.steerAngle / physics.maxSteerAngle;
        // Untuk setir lokal menghadap -Z (pengemudi melihat +Z), belok kiri (+steerRatio) = rotasi +Z!
        _tempQuat.setFromAxisAngle(_steerAxisZ, steerRatio * Math.PI * 1.45);
        steeringWheel.quaternion.copy(vehicleRefs.steeringInitQuat).multiply(_tempQuat);
    }

    if (physics.hasTrailer && trailerRefs) {
        const tg = trailerRefs.trailerGroup;
        tg.position.set(physics.trailerX, 0, -physics.trailerY);
        tg.rotation.y = physics.trailerTheta + Math.PI / 2;
        if (dt > 0) {
            const trSpeed = physics.velocity * Math.cos(physics.theta - physics.trailerTheta);
            const rotDelta = (trSpeed / 0.46) * dt;
            for (let i = 0; i < trailerRefs.wheels.length; i++) {
                trailerRefs.wheels[i].rotation.x += rotDelta;
            }
        }
    }
}

function updateVehicleLights() {
    if (!vehicleRefs || !physics) return;
    const lm = vehicleRefs.lightMats;
    const isNight = renderer.timeOfDay === 'night';

    const braking = physics.isBraking || physics.handbrake;
    const bMat = braking ? lm.brakeOn : lm.brakeOff;
    vehicleRefs.brakeLights.forEach((m) => { m.material = bMat; });
    if (trailerRefs) trailerRefs.brakeLights.forEach((m) => { m.material = bMat; });

    const revMat = physics.gear === 'R' ? lm.reverseOn : lm.reverseOff;
    vehicleRefs.reverseLights.forEach((m) => { m.material = revMat; });
    if (trailerRefs) trailerRefs.reverseLights.forEach((m) => { m.material = revMat; });

    const blinkL = (physics.leftSignal || physics.hazard) && physics.signalBlinkOn;
    const blinkR = (physics.rightSignal || physics.hazard) && physics.signalBlinkOn;
    const sMatL = blinkL ? lm.signalOn : lm.signalOff;
    const sMatR = blinkR ? lm.signalOn : lm.signalOff;
    vehicleRefs.leftSignals.forEach((m) => { m.material = sMatL; });
    vehicleRefs.rightSignals.forEach((m) => { m.material = sMatR; });
    if (trailerRefs) {
        trailerRefs.leftSignals.forEach((m) => { m.material = sMatL; });
        trailerRefs.rightSignals.forEach((m) => { m.material = sMatR; });
    }

    const hlMat = physics.headlightsOn ? lm.headlightOn : lm.headlightOff;
    vehicleRefs.headlightMeshes.forEach((m) => { m.material = hlMat; });
    const spotIntensity = physics.headlightsOn ? (isNight ? 36 : 2.0) : 0;
    vehicleRefs.spotLights.forEach((sp) => { sp.intensity = spotIntensity; });
}

function evaluateParkStatus(dt = 0) {
    if (!physics || !targetSpot) {
        return { inPosition: false, aligned: false, secured: false, completed: false, dist: 99, angleDiff: 99 };
    }

    const bodyCenterOffset = physics.length / 2 - physics.rearOverhang;
    const trailerCenterOffset = physics.trailerLength / 2 - physics.trailerRearOverhang; // 2.75m
    const refX = physics.hasTrailer
        ? physics.trailerX + trailerCenterOffset * Math.cos(physics.trailerTheta)
        : physics.x + bodyCenterOffset * Math.cos(physics.theta);
    const refY = physics.hasTrailer
        ? physics.trailerY + trailerCenterOffset * Math.sin(physics.trailerTheta)
        : physics.y + bodyCenterOffset * Math.sin(physics.theta);
    const refTheta = physics.hasTrailer ? physics.trailerTheta : physics.theta;

    const dist = Math.hypot(refX - targetSpot.x, refY - targetSpot.y);
    let angleDiff = Math.abs(refTheta - targetSpot.theta) % Math.PI;
    if (angleDiff > Math.PI / 2) angleDiff = Math.PI - angleDiff;

    const maxDist = physics.hasTrailer ? 1.1 : 0.80;
    const maxAng = physics.hasTrailer ? 0.18 : 0.14;

    const inPosition = dist < maxDist;
    const aligned = angleDiff < maxAng;
    const stopped = Math.abs(physics.velocity) < 0.06;

    if (inPosition && aligned && stopped && physics.hasMoved) {
        physics._parkHoldTime = (physics._parkHoldTime || 0) + dt;
    } else {
        physics._parkHoldTime = 0;
    }

    const secured = stopped && (physics._parkHoldTime >= 0.45 || physics.handbrake);

    return { inPosition, aligned, secured, dist, angleDiff, maxDist, maxAng, completed: inPosition && aligned && secured };
}

function onParkingSuccess(status) {
    levelCompleted = true;
    sound.stop();

    const posScore = Math.max(0, 1 - status.dist / status.maxDist);
    const angScore = Math.max(0, 1 - status.angleDiff / status.maxAng);
    const alignmentPct = Math.round((posScore * 0.6 + angScore * 0.4) * 100);

    let total = 100;
    total -= Math.round((100 - alignmentPct) * 0.25);
    total -= Math.round(physics.damage * 0.6);
    total -= physics.conesHit * 15;
    total -= physics.curbTouches * 4;
    total -= Math.max(0, physics.shuntCount - 3) * 4;
    if (!physics.usedSignal) total -= 5;
    total = Math.max(15, Math.min(100, total));

    const stars = total >= 88 && physics.conesHit === 0 && physics.damage === 0 ? 3 : total >= 65 ? 2 : 1;
    const mins = String(Math.floor(physics.elapsedTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(physics.elapsedTime % 60)).padStart(2, '0');
    const comment = stars === 3
        ? 'Rapi, mulus tanpa lecet, layak lulus ujian SIM A!'
        : stars === 2 ? 'Bagus! Kurangi koreksi dan hindari menyentuh patok.' : 'Berhasil masuk, tetap jaga jarak & patok.';

    uiManager.showWinScorecard(
        { total, stars, alignmentPct, damage: physics.damage, conesHit: physics.conesHit, shunts: physics.shuntCount, usedSignal: physics.usedSignal, timeText: `${mins}:${secs}`, comment },
        currentLevel,
        Object.keys(LEVELS).length,
        () => { currentLevel++; initGameLevel(currentLevel); },
        () => initGameLevel(currentLevel),
        () => { currentLevel = 1; initGameLevel(1); }
    );
}

function createTrajectoryLineMesh(scene) {
    const segs = 24;
    const verts = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const indices = [];
    for (let i = 0; i <= segs; i++) {
        const v = i / segs;
        uvs[i * 4] = 0; uvs[i * 4 + 1] = v;
        uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = v;
        if (i < segs) {
            const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
            indices.push(a, b, c, b, d, c);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    const material = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        map: getTrajectoryRibbonTexture(),
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3
    });
    trajectoryLine = new THREE.Mesh(geometry, material);
    trajectoryLine.frustumCulled = false;
    scene.add(trajectoryLine);
}

function updateTrajectoryVisual() {
    if (!trajectoryLine || !physics) return;
    if (!gameStarted || !trajectoryActive || (physics.gear !== 'D' && physics.gear !== 'R')) {
        trajectoryLine.visible = false;
        return;
    }

    const segs = 24;
    const stepDt = 0.085;
    let vx = physics.x, vy = physics.y, vtheta = physics.theta;
    let vtrX = physics.trailerX, vtrY = physics.trailerY, vtrTheta = physics.trailerTheta;
    const isRev = physics.gear === 'R';
    const vel = Math.abs(physics.velocity) < 0.35 ? (isRev ? -1.45 : 1.85) : physics.velocity;
    const halfW = (physics.hasTrailer ? physics.trailerWidth : physics.width) * 0.44;
    const anchorOffset = isRev
        ? (physics.hasTrailer ? -physics.trailerRearOverhang - 0.1 : -physics.rearOverhang - 0.1)
        : (physics.wheelbase + physics.frontOverhang + 0.1);

    const posAttr = trajectoryLine.geometry.attributes.position;
    for (let i = 0; i <= segs; i++) {
        let cx, cy, ang;
        if (physics.hasTrailer && isRev) {
            cx = vtrX + anchorOffset * Math.cos(vtrTheta);
            cy = vtrY + anchorOffset * Math.sin(vtrTheta);
            ang = vtrTheta;
        } else {
            cx = vx + anchorOffset * Math.cos(vtheta);
            cy = vy + anchorOffset * Math.sin(vtheta);
            ang = vtheta;
        }
        const perpX = -Math.sin(ang) * halfW;
        const perpY = Math.cos(ang) * halfW;
        const ySurf = physics.activeRamp ? physics._sampleRamp(cx, cy).y + 0.055 : 0.032;
        posAttr.setXYZ(i * 2,     cx + perpX, ySurf, -(cy + perpY));
        posAttr.setXYZ(i * 2 + 1, cx - perpX, ySurf, -(cy - perpY));

        if (physics.hasTrailer) {
            const omega = vel * Math.tan(physics.steerAngle) / physics.wheelbase;
            const vhx = vel * Math.cos(vtheta);
            const vhy = vel * Math.sin(vtheta);
            vtrTheta += ((-vhx * Math.sin(vtrTheta) + vhy * Math.cos(vtrTheta)) / physics.trailerDrawbar) * stepDt;
            vtheta += omega * stepDt;
            vx += vel * Math.cos(vtheta) * stepDt;
            vy += vel * Math.sin(vtheta) * stepDt;
            vtrX = vx - physics.trailerDrawbar * Math.cos(vtrTheta);
            vtrY = vy - physics.trailerDrawbar * Math.sin(vtrTheta);
        } else {
            vtheta += (vel * Math.tan(physics.steerAngle) / physics.wheelbase) * stepDt;
            vx += vel * Math.cos(vtheta) * stepDt;
            vy += vel * Math.sin(vtheta) * stepDt;
        }
    }
    posAttr.needsUpdate = true;
    trajectoryLine.material.color.setHex(isRev ? 0xf59e0b : 0x10b981);
    trajectoryLine.visible = true;
}
