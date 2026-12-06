/**
 * camera.js v2
 * Manajemen Kamera 4 Mode (Chase Orbit, Cabin 3D + Tengok, Hood Cam, Drone Top-Down)
 * - Unobstructed Hero Showcase Turntable di Start Screen (selalu di sisi jalan menghadap Ferrari!)
 * - Proper Long-Distance Elevated Chase Cam khusus Truk Kontainer 40FT (tidak lagi menabrak atap kontainer!)
 */

import * as THREE from 'three';

export class CameraManager {
    constructor() {
        this.mode = 'chase'; // 'chase' | 'cabin' | 'hood' | 'top'
        this.chaseDistance = 6.6;
        this.topHeight = 17.5;

        this.orbitYaw = 0;
        this.orbitPitch = 0.28;
        this.cabinLookYaw = 0;
        this.lookBack = false;

        this.shakeIntensity = 0;
        this.showcaseActive = true;
        this._showcaseTime = 0;

        this._tempEye = new THREE.Vector3();
        this._tempLook = new THREE.Vector3();
        this.onModeChange = null;
    }

    setMode(mode) {
        this.mode = mode;
        this.orbitYaw = 0;
        this.cabinLookYaw = 0;
        if (this.onModeChange) this.onModeChange(mode);
    }

    cycle() {
        const order = ['chase', 'cabin', 'hood', 'top'];
        const next = order[(order.indexOf(this.mode) + 1) % order.length];
        this.setMode(next);
    }

    triggerShake(amount = 0.25) {
        this.shakeIntensity = Math.min(0.55, this.shakeIntensity + amount);
    }

    addOrbitDelta(dx, dy) {
        if (this.mode === 'chase') {
            this.orbitYaw -= dx * 0.006;
            this.orbitPitch = Math.max(0.08, Math.min(1.15, this.orbitPitch + dy * 0.005));
        } else if (this.mode === 'cabin') {
            this.cabinLookYaw = Math.max(-1.65, Math.min(1.65, this.cabinLookYaw - dx * 0.006));
        }
    }

    update(camera, physics, vehicleRefs, dt = 0.016) {
        if (!vehicleRefs || !vehicleRefs.carGroup || !physics) return;
        const carGroup = vehicleRefs.carGroup;

        // 1. Live 3D Showcase Camera di Start Screen:
        //    Ferrari 458 tampil 100% utuh di sisi KANAN layar, teks NYETIR 2.0 bersih di sisi KIRI!
        if (this.showcaseActive) {
            this._showcaseTime += dt;
            const sway = Math.sin(this._showcaseTime * 0.35) * 0.22;
            const angle = -0.68 + sway;
            const carMidX = physics.x + Math.cos(physics.theta) * 1.3;
            const carMidZ = -physics.y - Math.sin(physics.theta) * 1.3;
            const r = 5.25;

            camera.position.set(
                carMidX + Math.cos(angle) * r,
                1.44 + Math.sin(this._showcaseTime * 0.25) * 0.10,
                carMidZ + Math.sin(angle) * r
            );
            // Arahkan lookAt sedikit ke kiri-belakang sehingga Ferrari bergeser elegan ke kanan viewport!
            camera.lookAt(carMidX - 1.15, 0.72, carMidZ + 0.55);
            return;
        }

        const cos = Math.cos(physics.theta);
        const sin = Math.sin(physics.theta);

        let shakeX = 0, shakeY = 0;
        if (this.shakeIntensity > 0.002) {
            shakeX = (Math.random() - 0.5) * this.shakeIntensity;
            shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.65;
            this.shakeIntensity *= Math.max(0, 1 - dt * 11);
        } else {
            this.shakeIntensity = 0;
        }

        if (this.mode === 'chase') {
            let focusX, focusZ, dist, pitch, lookY;
            if (physics.hasTrailer) {
                // Fokus di titik tengah antara kepala truk & ekor kontainer, jarak 17.5m + tinggi 5.8m!
                const midX = (physics.x + physics.trailerX) * 0.5;
                const midY = (physics.y + physics.trailerY) * 0.5;
                focusX = midX;
                focusZ = -midY;
                dist = Math.max(this.chaseDistance + 9.5, 16.5);
                pitch = Math.max(this.orbitPitch, 0.36);
                lookY = 1.95;
            } else {
                focusX = physics.x + cos * 1.25;
                focusZ = -physics.y - sin * 1.25;
                dist = this.chaseDistance;
                pitch = this.orbitPitch;
                lookY = 0.72;
            }

            const baseYaw = physics.theta + Math.PI + this.orbitYaw + (this.lookBack ? Math.PI : 0);
            const horiz = Math.cos(pitch) * dist;
            const elevY = physics.groundY || 0;
            const height = Math.max(1.3, Math.sin(pitch) * dist + (physics.hasTrailer ? 1.1 : 0.5)) + elevY;

            const targetX = focusX + Math.cos(baseYaw) * horiz;
            const targetZ = focusZ - Math.sin(baseYaw) * horiz;

            const lerp = Math.min(1, dt * 8.0);
            camera.position.x += (targetX - camera.position.x) * lerp + shakeX;
            camera.position.y += (height - camera.position.y) * lerp + shakeY;
            camera.position.z += (targetZ - camera.position.z) * lerp;

            camera.lookAt(focusX + cos * (physics.hasTrailer ? 2.6 : 1.4), lookY + elevY, focusZ - sin * (physics.hasTrailer ? 2.6 : 1.4));

        } else if (this.mode === 'cabin') {
            const eyeLocal = vehicleRefs.cabinEyeLocal || new THREE.Vector3(0.35, 1.11, 1.35);
            const chassis = vehicleRefs.chassisGroup || carGroup;
            chassis.updateMatrixWorld(true);

            this._tempEye.copy(eyeLocal);
            chassis.localToWorld(this._tempEye);
            camera.position.set(this._tempEye.x + shakeX * 0.35, this._tempEye.y + shakeY * 0.35, this._tempEye.z);

            const yaw = this.lookBack ? Math.PI : this.cabinLookYaw;
            const lookLocal = new THREE.Vector3(
                eyeLocal.x + Math.sin(yaw) * 14,
                eyeLocal.y - (this.lookBack ? 0.30 : 0.42),
                eyeLocal.z + Math.cos(yaw) * 14
            );
            this._tempLook.copy(lookLocal);
            chassis.localToWorld(this._tempLook);
            camera.lookAt(this._tempLook);

        } else if (this.mode === 'hood') {
            const hoodLocal = vehicleRefs.hoodEyeLocal || new THREE.Vector3(0, 1.07, 2.38);
            const chassis = vehicleRefs.chassisGroup || carGroup;
            chassis.updateMatrixWorld(true);

            this._tempEye.copy(hoodLocal);
            chassis.localToWorld(this._tempEye);
            camera.position.set(this._tempEye.x + shakeX * 0.35, this._tempEye.y + shakeY * 0.35, this._tempEye.z);

            const lookLocal = new THREE.Vector3(0, hoodLocal.y - 0.72, hoodLocal.z + (this.lookBack ? -14 : 14));
            this._tempLook.copy(lookLocal);
            chassis.localToWorld(this._tempLook);
            camera.lookAt(this._tempLook);

        } else if (this.mode === 'top') {
            const centerX = physics.hasTrailer
                ? (physics.x + physics.trailerX) * 0.5
                : physics.x + cos * 1.2;
            const centerZ = physics.hasTrailer
                ? -(physics.y + physics.trailerY) * 0.5
                : -(physics.y + sin * 1.2);
            const h = physics.hasTrailer ? Math.max(this.topHeight, 26) : this.topHeight;

            const lerp = Math.min(1, dt * 8);
            camera.position.x += (centerX - camera.position.x) * lerp;
            camera.position.z += (centerZ - camera.position.z) * lerp;
            camera.position.y += (h - camera.position.y) * lerp;
            camera.rotation.set(-Math.PI / 2, 0, physics.theta - Math.PI / 2);
        }
    }
}
