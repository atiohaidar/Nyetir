/**
 * game.js
 * Pengontrol Utama Game Simulasi Nyetir 3D (Modular)
 * Mengkoordinasikan sub-modul game: Fisika, Audio, Grafis, Kamera, Input, dan UI.
 */

import * as THREE from 'three';
import { CarPhysics, OBB, Vector2D } from './physics.js';
import { CarSound } from './sound.js';
import { LEVELS } from './levels.js';
import { 
    createRoadSystem, 
    createTargetSpot, 
    createParkedCarMesh, 
    createConcreteBarrierMesh, 
    createPlayerCarMesh,
    createTractorMesh,
    createTrailerMesh
} from './assets3d.js';
import { GameRenderer } from './renderer.js';
import { CameraManager } from './camera.js';
import { InputManager } from './input.js';
import { UIManager } from './ui.js';

// === STATE GAME ===
let renderer, cameraManager, inputManager, uiManager;
let physics, sound;
let carGroup;
let frontWheelL, frontWheelR, rearWheelL, rearWheelR;
let mirrorCameraL, mirrorCameraR;

// Tipe Kendaraan Aktif ('sedan' atau 'trailer')
let selectedVehicleType = 'sedan';

// Status Gandengan Trailer
let trailerGroup = null;
let trailerWheels = [];
let activeBrakeLights = [];

let currentLevel = 1;
let levelCompleted = false;

let obstaclesPhysics = [];
let obstaclesMeshes = [];
let targetSpot = null;
let sceneryMeshes = [];

let trajectoryActive = true;
let trajectoryLine = null;

let lastTime = 0;

// Bahan lampu rem statis untuk menghemat memori (GC optimization agar tidak ngelag!)
const materialBrakeOn = new THREE.MeshStandardMaterial({ 
    color: 0xff0000, 
    emissive: 0xff0000, 
    emissiveIntensity: 3.0 
});

const materialBrakeOff = new THREE.MeshStandardMaterial({ 
    color: 0x440000, 
    emissive: 0x110000, 
    emissiveIntensity: 0.5 
});


// === DELEGATE / KOORDINATOR UTAMA ===
window.addEventListener('DOMContentLoaded', () => {
    // Inisialisasi ikon Lucide statis bawaan awal
    if (window.lucide) {
        lucide.createIcons();
    }
    
    sound = new CarSound();
    renderer = new GameRenderer();
    cameraManager = new CameraManager();
    inputManager = new InputManager();
    uiManager = new UIManager();

    // Tombol Mulai (Start Overlay)
    document.getElementById('btn-start').addEventListener('click', () => {
        sound.init();
        document.getElementById('start-overlay').classList.add('hidden');
        
        initGameSystem();
        initGameLevel(currentLevel);
        
        requestAnimationFrame(gameLoop);
    });
});

function initGameSystem() {
    const canvas = document.getElementById('three-canvas');
    renderer.init(canvas);

    // Hubungkan event handler UIManager
    uiManager.init();
    uiManager.onResetLevel = () => resetLevel();
    uiManager.onLevelSelect = (lvl) => {
        currentLevel = lvl;
        initGameLevel(currentLevel);
    };

    // Hubungkan pemilihan jenis mobil di garasi visual
    uiManager.onVehicleSelect = (vehicleType) => {
        selectedVehicleType = vehicleType;
        initGameLevel(currentLevel);
    };

    // Hubungkan event handler InputManager
    inputManager.onGearChange = (gear) => changeGear(gear);
    inputManager.onCameraCycle = () => cameraManager.cycle();
    inputManager.onResetLevel = () => resetLevel();

    const wheelContainer = document.querySelector('.wheel-container');
    const wheelElement = document.getElementById('steering-wheel-svg');
    const steerHud = document.getElementById('mouse-steer-hud');

    // Inisialisasi input listeners
    inputManager.init(wheelContainer, wheelElement, steerHud);
    
    // Hubungkan tombol kamera di HUD
    document.getElementById('cam-chase').addEventListener('click', () => cameraManager.setMode('chase'));
    document.getElementById('cam-top').addEventListener('click', () => cameraManager.setMode('top'));
    document.getElementById('cam-cockpit').addEventListener('click', () => cameraManager.setMode('cockpit'));

    // Hubungkan tombol zoom kamera di HUD
    document.getElementById('btn-zoom-in').addEventListener('click', () => {
        if (cameraManager.mode === 'chase') {
            cameraManager.chaseDistance = Math.max(4.0, cameraManager.chaseDistance - 1.5);
        } else if (cameraManager.mode === 'top') {
            cameraManager.topHeight = Math.max(8.0, cameraManager.topHeight - 3.0);
        }
    });

    document.getElementById('btn-zoom-out').addEventListener('click', () => {
        if (cameraManager.mode === 'chase') {
            cameraManager.chaseDistance = Math.min(22.0, cameraManager.chaseDistance + 1.5);
        } else if (cameraManager.mode === 'top') {
            cameraManager.topHeight = Math.min(42.0, cameraManager.topHeight + 3.0);
        }
    });

    // Hubungkan scroll wheel untuk zoom kamera
    window.addEventListener('wheel', (e) => {
        if (cameraManager.mode === 'chase') {
            cameraManager.chaseDistance = Math.max(4.0, Math.min(22.0, cameraManager.chaseDistance + e.deltaY * 0.006));
        } else if (cameraManager.mode === 'top') {
            cameraManager.topHeight = Math.max(8.0, Math.min(42.0, cameraManager.topHeight + e.deltaY * 0.012));
        }
    }, { passive: true });

    // Hubungkan tombol bantuan trajektori
    document.getElementById('btn-toggle-trajectory').addEventListener('click', () => {
        trajectoryActive = !trajectoryActive;
        const btn = document.getElementById('btn-toggle-trajectory');
        if (trajectoryActive) {
            btn.innerHTML = '<i data-lucide="route" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 6px;"></i> TRAJEKTORI: AKTIF';
            btn.style.color = "var(--accent)";
            btn.classList.add('active');
        } else {
            btn.innerHTML = '<i data-lucide="route" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 6px;"></i> TRAJEKTORI: MATI';
            btn.style.color = "var(--panel-muted)";
            btn.classList.remove('active');
        }
        if (window.lucide) lucide.createIcons();
    });

    // Hubungkan tombol pintas keyboard 'H' dan tombol float pojok kanan atas untuk Toggle HUD
    let isHudHidden = false;
    const toggleHud = () => {
        isHudHidden = !isHudHidden;
        const dashboard = document.getElementById('ui-dashboard');
        const steerHud = document.getElementById('mouse-steer-hud');
        
        if (isHudHidden) {
            dashboard.classList.add('hidden-hud');
            if (steerHud) steerHud.classList.add('hidden-hud');
            document.getElementById('btn-toggle-hud-float').innerHTML = '<i data-lucide="eye" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 6px;"></i> Show HUD (H)';
        } else {
            dashboard.classList.remove('hidden-hud');
            if (steerHud && document.pointerLockElement) steerHud.classList.remove('hidden-hud');
            document.getElementById('btn-toggle-hud-float').innerHTML = '<i data-lucide="eye-off" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 6px;"></i> Toggle HUD (H)';
        }
        if (window.lucide) lucide.createIcons();
    };

    document.getElementById('btn-toggle-hud-float').addEventListener('click', toggleHud);
    window.addEventListener('keydown', (e) => {
        if (e.key === 'h' || e.key === 'H') {
            toggleHud();
        }
    });

    // Hubungkan klik tuas transmisi manual
    const gearButtons = document.querySelectorAll('.btn-gear');
    gearButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            changeGear(btn.getAttribute('data-gear'));
        });
    });

    // Jalankan inisialisasi ikon Lucide setelah elemen game-system terbuat
    if (window.lucide) {
        lucide.createIcons();
    }
}

function initGameLevel(levelIndex) {
    const scene = renderer.scene;

    // 1. Bersihkan Objek Level Sebelumnya dari visual scene ThreeJS
    obstaclesPhysics = [];
    obstaclesMeshes.forEach(mesh => scene.remove(mesh));
    obstaclesMeshes = [];
    sceneryMeshes.forEach(mesh => scene.remove(mesh));
    sceneryMeshes = [];
    if (targetSpot && targetSpot.mesh) scene.remove(targetSpot.mesh);
    if (carGroup) scene.remove(carGroup);
    
    // Bersihkan sasis trailer sebelumnya jika ada
    if (trailerGroup) scene.remove(trailerGroup);
    trailerGroup = null;
    trailerWheels = [];

    // Bersihkan garis trajektori sebelumnya jika ada
    if (trajectoryLine) scene.remove(trajectoryLine);
    trajectoryLine = null;

    levelCompleted = false;
    uiManager.hideModal();

    const levelData = LEVELS[levelIndex];
    uiManager.updateLevelTitle(levelData.title);
    const config = levelData[selectedVehicleType];

    // 2. Inisialisasi Ulang Fisika & Audio
    physics = new CarPhysics(config.playerStart.x, config.playerStart.y, config.playerStart.theta);
    physics.configureVehicleType(selectedVehicleType);
    physics.reset(config.playerStart.x, config.playerStart.y, config.playerStart.theta);
    
    // Daftarkan referensi aktif fisika ke input manager
    inputManager.physicsRef = physics;
    
    sound.stop();

    // 3. Buat Jalan Raya
    createRoadSystem(scene, sceneryMeshes);

    // Buat Garis Bantu Trajektori Proyeksi
    createTrajectoryLineMesh(scene);

    // 4. Buat Area Target Parkir (Garis Putih Marka)
    targetSpot = createTargetSpot(config.target, scene);

    // 5. Buat Rintangan (Walls, Parked Cars, Barricades)
    config.obstacles.forEach((obs) => {
        let mesh;
        if (obs.type === 'car') {
            mesh = createParkedCarMesh(obs.color);
        } else if (obs.type === 'barrier') {
            mesh = createConcreteBarrierMesh(obs.width, obs.length, obs.color);
        }
        
        // Selaraskan axis ThreeJS
        mesh.position.set(obs.x, 0, -obs.y);
        mesh.rotation.y = obs.theta + Math.PI / 2;
        scene.add(mesh);
        obstaclesMeshes.push(mesh);

        // Pasangkan OBB ke sistem Fisika
        const obb = new OBB(new Vector2D(obs.x, obs.y), obs.width, obs.length, obs.theta, obs.length / 2);
        obstaclesPhysics.push(obb);
    });

    // 6. Buat Visual Mobil Pemain 3D
    activeBrakeLights = [];
    if (selectedVehicleType === 'sedan') {
        const carRefs = createPlayerCarMesh(physics, scene);
        carGroup = carRefs.carGroup;
        frontWheelL = carRefs.frontWheelL;
        frontWheelR = carRefs.frontWheelR;
        rearWheelL = carRefs.rearWheelL;
        rearWheelR = carRefs.rearWheelR;
        mirrorCameraL = carRefs.mirrorCameraL;
        mirrorCameraR = carRefs.mirrorCameraR;
        activeBrakeLights = carRefs.brakeLights || [];
    } else {
        // Truk semi-cab
        const carRefs = createTractorMesh(physics, scene);
        carGroup = carRefs.carGroup;
        frontWheelL = carRefs.frontWheelL;
        frontWheelR = carRefs.frontWheelR;
        rearWheelL = carRefs.rearWheelL;
        rearWheelR = carRefs.rearWheelR;
        mirrorCameraL = carRefs.mirrorCameraL;
        mirrorCameraR = carRefs.mirrorCameraR;
        activeBrakeLights = carRefs.brakeLights || [];

        // Trailer gandeng kontainer
        const trailerRefs = createTrailerMesh(physics, scene);
        trailerGroup = trailerRefs.trailerGroup;
        trailerWheels = trailerRefs.wheels;
        if (trailerRefs.brakeLights) {
            activeBrakeLights = activeBrakeLights.concat(trailerRefs.brakeLights);
        }
    }

    changeGear('D');
}

function changeGear(g) {
    if (!physics || physics.isCrashed) return;
    
    // Mencegah kerusakan transmisi saat melaju cepat
    if (Math.abs(physics.velocity) > 0.6 && ((physics.gear === 'D' && g === 'R') || (physics.gear === 'R' && g === 'D') || g === 'P')) {
        console.warn("Rem mobil terlebih dahulu sebelum memindahkan gigi!");
        return;
    }

    physics.gear = g;
    uiManager.updateGearUI(g);
}

function resetLevel() {
    const levelData = LEVELS[currentLevel];
    const config = levelData[selectedVehicleType];
    physics.reset(config.playerStart.x, config.playerStart.y, config.playerStart.theta);
    sound.stop();
    uiManager.hideModal();
    levelCompleted = false;
    changeGear('D');
}

// === GAME LOOP UTAMA ===
function gameLoop(timestamp) {
    requestAnimationFrame(gameLoop);

    if (lastTime === 0) {
        lastTime = timestamp;
        return;
    }

    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    if (dt > 0.1) dt = 0.1;

    // 1. Proses masukan keyboard ke struktur fisika
    inputManager.update(physics);

    // 2. Perbarui Fisika Mobil & Trailer
    physics.update(dt, obstaclesPhysics);

    // 3. Baca Sensor Parkir Radar & Bunyi
    const sensors = physics.readSensors(obstaclesPhysics);
    let minSensorDist = 99.0;
    let minSensorIndex = 0; // Deteksi sensor paling dekat untuk crash localization
    
    sensors.forEach((s, i) => {
        if (s.distance < minSensorDist) {
            minSensorDist = s.distance;
            minSensorIndex = i;
        }
    });

    // Update Suara Prosedural
    sound.update(dt, physics.velocity, physics.gear, minSensorDist);

    // Deteksi kecelakaan keras (Crash)
    if (physics.isCrashed && !levelCompleted) {
        sound.playCollisionSound();
        sound.stop();
        uiManager.showCrashScreen(physics.damage, minSensorIndex, () => resetLevel(), physics.isJackknifed);
    }

    // 4. Singkronkan Posisi Mesh Mobil 3D
    if (carGroup && physics) {
        carGroup.position.x = physics.x;
        carGroup.position.z = -physics.y;
        carGroup.rotation.y = physics.theta + Math.PI / 2;

        // Visualisasi Ban Berputar
        const speed = physics.velocity;
        const wheelCircumference = 2 * Math.PI * 0.35;
        const rotationDelta = (speed / wheelCircumference) * dt * Math.PI * 2;

        frontWheelL.children[0].rotation.x += rotationDelta;
        frontWheelR.children[0].rotation.x += rotationDelta;
        rearWheelL.rotation.x += rotationDelta;
        rearWheelR.rotation.x += rotationDelta;

        // Ban Depan Berbelok
        frontWheelL.rotation.y = physics.steerAngle;
        frontWheelR.rotation.y = physics.steerAngle;
    }

    // --- SINKRONISASI VISUAL GANDENGAN TRAILER ---
    if (physics.hasTrailer && trailerGroup) {
        trailerGroup.position.x = physics.trailerX;
        trailerGroup.position.z = -physics.trailerY;
        trailerGroup.rotation.y = physics.trailerTheta + Math.PI / 2;

        // Gulir putaran ban trailer
        const speedTrailer = physics.velocity * Math.cos(physics.theta - physics.trailerTheta);
        const wheelCircumference = 2 * Math.PI * 0.35;
        const rotationDeltaTrailer = (speedTrailer / wheelCircumference) * dt * Math.PI * 2;

        trailerWheels.forEach(wheel => {
            wheel.rotation.x += rotationDeltaTrailer;
        });
    }

    // Pembaruan Lampu Rem Instan Bebas CPU Overhead
    const brakeMat = (physics.inputs.brake || physics.handbrake) ? materialBrakeOn : materialBrakeOff;
    activeBrakeLights.forEach(light => {
        if (light) light.material = brakeMat;
    });

    // Pembaruan Proyeksi Garis Bantu Trajektori Real-time
    if (trajectoryLine) {
        if (trajectoryActive && (physics.gear === 'D' || physics.gear === 'R')) {
            const pts = getTrajectoryPoints(physics, 30, 0.08);
            const posAttr = trajectoryLine.geometry.attributes.position;
            for (let i = 0; i < 30; i++) {
                posAttr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
            }
            // Isi sisa Buffer agar tidak acak
            for (let i = 30; i < 40; i++) {
                posAttr.setXYZ(i, pts[29].x, pts[29].y, pts[29].z);
            }
            posAttr.needsUpdate = true;
            trajectoryLine.visible = true;
        } else {
            trajectoryLine.visible = false;
        }
    }

    // 5. Update Posisi Kamera Utama
    cameraManager.update(renderer.camera, physics, carGroup);

    // 6. Deteksi Kemenangan Parkir (Perfect Parked)
    checkWinCondition();

    // 7. Perbarui Dasbor Tampilan HUD
    uiManager.updateDashboard(physics, sensors);

    // 8. Render Dunia 3D (Utama & Dual Mirror Viewports)
    renderer.render(mirrorCameraL, mirrorCameraR, carGroup);
}

function checkWinCondition() {
    if (levelCompleted) return;

    // Deteksi acuan parkir berdasarkan pusat visual badan kendaraan (Center Aligned)
    // Sedan: Pusat visual berjarak +1.3m dari poros roda belakang (x, y)
    // Trailer: Pusat visual kontainer berjarak +1.75m dari poros roda belakang trailer (trailerX, trailerY)
    const targetRefX = physics.hasTrailer 
        ? physics.trailerX + 1.75 * Math.cos(physics.trailerTheta) 
        : physics.x + 1.3 * Math.cos(physics.theta);
    const targetRefY = physics.hasTrailer 
        ? physics.trailerY + 1.75 * Math.sin(physics.trailerTheta) 
        : physics.y + 1.3 * Math.sin(physics.theta);
    const targetRefTheta = physics.hasTrailer ? physics.trailerTheta : physics.theta;

    const distToTarget = Math.sqrt(
        Math.pow(targetRefX - targetSpot.x, 2) + 
        Math.pow(targetRefY - targetSpot.y, 2)
    );

    // Selisih sudut radian
    let angleDiff = Math.abs(targetRefTheta - targetSpot.theta) % Math.PI;
    if (angleDiff > Math.PI / 2) {
        angleDiff = Math.PI - angleDiff;
    }

    // Trailer menuntut keakuratan tinggi di dalam slot
    const maxDistTolerance = physics.hasTrailer ? 0.95 : 0.7; // Toleransi parkir trailer sedikit lebih lebar karena panjang
    const maxAngleTolerance = physics.hasTrailer ? 0.16 : 0.12;

    if (distToTarget < maxDistTolerance && angleDiff < maxAngleTolerance && Math.abs(physics.velocity) < 0.01 && (physics.gear === 'P' || physics.handbrake)) {
        levelCompleted = true;
        sound.stop();
        
        uiManager.showWinScreen(
            currentLevel,
            Object.keys(LEVELS).length,
            () => {
                // Next level callback
                currentLevel++;
                const lvlButtons = document.querySelectorAll('.btn-level');
                lvlButtons.forEach(btn => {
                    btn.classList.remove('active');
                    if (parseInt(btn.getAttribute('data-level')) === currentLevel) {
                        btn.classList.add('active');
                    }
                });
                initGameLevel(currentLevel);
            },
            () => {
                // Restart from Level 1 callback
                currentLevel = 1;
                const lvlButtons = document.querySelectorAll('.btn-level');
                lvlButtons.forEach(btn => {
                    btn.classList.remove('active');
                    if (parseInt(btn.getAttribute('data-level')) === 1) {
                        btn.classList.add('active');
                    }
                });
                initGameLevel(1);
            }
        );
    }
}

function createTrajectoryLineMesh(scene) {
    const maxPoints = 40;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(maxPoints * 3);
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    // Material neon cyan berpendar premium
    const material = new THREE.LineBasicMaterial({
        color: 0x00f2fe,
        linewidth: 4, // Linewidth diabaikan oleh WebGL bawaan, tetapi berguna jika didukung browser
        transparent: true,
        opacity: 0.65
    });
    
    trajectoryLine = new THREE.Line(geometry, material);
    trajectoryLine.frustumCulled = false; // Mencegah terpotong kamera
    scene.add(trajectoryLine);
}

function getTrajectoryPoints(physics, steps = 30, stepDt = 0.08) {
    const points = [];
    
    let vx = physics.x;
    let vy = physics.y;
    let vtheta = physics.theta;
    let vtrailerX = physics.trailerX;
    let vtrailerY = physics.trailerY;
    let vtrailerTheta = physics.trailerTheta;
    
    // Tentukan arah jalannya trajektori proyeksi berdasarkan gigi transmisi aktif
    let vel = physics.velocity;
    if (Math.abs(vel) < 0.1) {
        vel = physics.gear === 'R' ? -1.5 : 2.0; // Kecepatan bayangan agar garis bantu tetap muncul saat diam
    }

    const steer = physics.steerAngle;
    const wb = physics.wheelbase;
    const drawbar = physics.trailerDrawbar;
    const hitch = physics.hitchOffset;

    for (let i = 0; i < steps; i++) {
        if (physics.hasTrailer) {
            // Kalkulasi pergerakan bayangan Truk + Trailer
            let omega = vel * Math.tan(steer) / wb;
            let vhx = vel * Math.cos(vtheta) + omega * hitch * Math.sin(vtheta);
            let vhy = vel * Math.sin(vtheta) - omega * hitch * Math.cos(vtheta);
            
            let dThetaTr = (-vhx * Math.sin(vtrailerTheta) + vhy * Math.cos(vtrailerTheta)) / drawbar;
            vtrailerTheta += dThetaTr * stepDt;
            
            const turningRadiusRate = Math.tan(steer) / wb;
            vtheta += vel * turningRadiusRate * stepDt;
            
            vx += vel * Math.cos(vtheta) * stepDt;
            vy += vel * Math.sin(vtheta) * stepDt;
            
            const hx = vx - hitch * Math.cos(vtheta);
            const hy = vy - hitch * Math.sin(vtheta);
            vtrailerX = hx - drawbar * Math.cos(vtrailerTheta);
            vtrailerY = hy - drawbar * Math.sin(vtrailerTheta);

            // Titik acuan adalah pusat visual bodi kontainer trailer (+1.75m dari as roda belakang trailer)
            points.push(new THREE.Vector3(
                vtrailerX + 1.75 * Math.cos(vtrailerTheta),
                0.015,
                -(vtrailerY + 1.75 * Math.sin(vtrailerTheta))
            ));
        } else {
            // Kalkulasi pergerakan bayangan Sedan
            const turningRadiusRate = Math.tan(steer) / wb;
            vtheta += vel * turningRadiusRate * stepDt;
            
            vx += vel * Math.cos(vtheta) * stepDt;
            vy += vel * Math.sin(vtheta) * stepDt;
            
            // Titik acuan adalah pusat visual bodi sedan (+1.3m dari as roda belakang)
            points.push(new THREE.Vector3(
                vx + 1.3 * Math.cos(vtheta),
                0.015,
                -(vy + 1.3 * Math.sin(vtheta))
            ));
        }
    }
    
    return points;
}

