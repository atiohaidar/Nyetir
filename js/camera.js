/**
 * camera.js
 * Modul Manajemen Kamera Visual Utama (Chase, Top-Down, Cabin Cam)
 */

import * as THREE from 'three';

export class CameraManager {
    constructor() {
        this.mode = 'chase'; // 'chase', 'top', 'cockpit'
        this.chaseDistance = 7.5; // Jarak Chase Cam dinamis (bisa di-scroll)
        this.topHeight = 16.0;    // Tinggi Top-down Cam dinamis (bisa di-scroll)
    }

    setMode(mode) {
        this.mode = mode;
        
        document.getElementById('cam-chase').classList.remove('active');
        document.getElementById('cam-top').classList.remove('active');
        document.getElementById('cam-cockpit').classList.remove('active');

        if (mode === 'chase') document.getElementById('cam-chase').classList.add('active');
        else if (mode === 'top') document.getElementById('cam-top').classList.add('active');
        else if (mode === 'cockpit') document.getElementById('cam-cockpit').classList.add('active');
    }

    cycle() {
        if (this.mode === 'chase') this.setMode('top');
        else if (this.mode === 'top') this.setMode('cockpit');
        else this.setMode('chase');
    }

    update(camera, physics, carGroup) {
        if (!carGroup || !physics) return;

        const cos = Math.cos(physics.theta);
        const sin = Math.sin(physics.theta);

        if (this.mode === 'chase') {
            // Chase Cam: Kamera di belakang, agak ke atas, menatap mobil (dengan Z negatif)
            const targetCamX = physics.x - cos * this.chaseDistance;
            const targetCamZ = -physics.y + sin * this.chaseDistance;
            const targetCamY = this.chaseDistance * 0.49; // Proporsional terhadap jarak

            // Smooth Lerp untuk pergerakan kamera mulus
            camera.position.x += (targetCamX - camera.position.x) * 0.08;
            camera.position.z += (targetCamZ - camera.position.z) * 0.08;
            camera.position.y += (targetCamY - camera.position.y) * 0.08;

            // Kamera melihat sedikit ke depan moncong mobil (dengan Z negatif)
            const lookTarget = new THREE.Vector3(physics.x + cos * 1.5, 0.4, -physics.y - sin * 1.5);
            camera.lookAt(lookTarget);

        } else if (this.mode === 'top') {
            // Top-Down: Tegak lurus di atas mobil
            const targetCamX = physics.x;
            const targetCamZ = -physics.y;
            const targetCamY = this.topHeight; // Tinggi dinamis di atas langit

            camera.position.x += (targetCamX - camera.position.x) * 0.1;
            camera.position.z += (targetCamZ - camera.position.z) * 0.1;
            camera.position.y += (targetCamY - camera.position.y) * 0.1;

            // Arahkan tegak lurus ke mobil, diputar agar arah depan mobil menghadap ke atas layar
            camera.rotation.set(-Math.PI / 2, 0, physics.theta - Math.PI / 2);

        } else if (this.mode === 'cockpit') {
            // Cockpit / Cabin Cam: Kamera berada di atas kap mesin menghadap depan
            const targetCamX = physics.x + cos * 0.8;
            const targetCamZ = -physics.y - sin * 0.8;
            const targetCamY = 1.05; // Tinggi kabin

            camera.position.set(targetCamX, targetCamY, targetCamZ);

            // Arah kamera lurus ke mana mobil menghadap
            const lookTarget = new THREE.Vector3(physics.x + cos * 10, 0.85, -physics.y - sin * 10);
            camera.lookAt(lookTarget);
        }
    }
}
