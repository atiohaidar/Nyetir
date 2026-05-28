/**
 * renderer.js
 * Modul Manajemen WebGL & Rendering Three.js
 */

import * as THREE from 'three';
import { createStreetLight } from './assets3d.js';

export class GameRenderer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
    }

    init(canvas) {
        this.scene = new THREE.Scene();
        
        // Twilight slate blue yang cerah dan premium
        this.scene.background = new THREE.Color(0x1a1d2c);
        this.scene.fog = new THREE.FogExp2(0x1a1d2c, 0.01);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Kamera Perspective Utama
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);

        // Pencahayaan
        // 1. Ambient Light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
        this.scene.add(ambientLight);

        // 2. Directional Light
        const sunLight = new THREE.DirectionalLight(0xcce0ff, 1.2);
        sunLight.position.set(10, 40, 20);
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 1024;
        sunLight.shadow.mapSize.height = 1024;
        sunLight.shadow.bias = -0.001;
        this.scene.add(sunLight);

        // 3. Lampu Jalan Estetik
        createStreetLight(10, 8, 10, this.scene);
        createStreetLight(0, 8, 0, this.scene);
        createStreetLight(20, 8, 0, this.scene);

        // Window Resize Listener
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    render(mirrorCameraL, mirrorCameraR, carGroup) {
        if (!this.renderer || !this.scene) return;

        const canvasWidth = this.renderer.domElement.clientWidth;
        const canvasHeight = this.renderer.domElement.clientHeight;

        // Aktifkan pemotongan frame (Scissor Test)
        this.renderer.setScissorTest(true);

        // --- AREA 1: RENDER CAMERA UTAMA ---
        this.renderer.setViewport(0, 0, canvasWidth, canvasHeight);
        this.renderer.setScissor(0, 0, canvasWidth, canvasHeight);
        this.renderer.render(this.scene, this.camera);

        // --- AREA 2: RENDER SPION KIRI ---
        if (carGroup && mirrorCameraL) {
            const mirrorL = document.getElementById('mirror-left');
            if (mirrorL && !mirrorL.classList.contains('hidden')) {
                const rect = mirrorL.getBoundingClientRect();
                const sx = rect.left;
                const sy = canvasHeight - rect.bottom;
                const sw = rect.width;
                const sh = rect.height;

                this.renderer.setViewport(sx, sy, sw, sh);
                this.renderer.setScissor(sx, sy, sw, sh);
                this.renderer.render(this.scene, mirrorCameraL);
            }
        }

        // --- AREA 3: RENDER SPION KANAN ---
        if (carGroup && mirrorCameraR) {
            const mirrorR = document.getElementById('mirror-right');
            if (mirrorR && !mirrorR.classList.contains('hidden')) {
                const rect = mirrorR.getBoundingClientRect();
                const sx = rect.left;
                const sy = canvasHeight - rect.bottom;
                const sw = rect.width;
                const sh = rect.height;

                this.renderer.setViewport(sx, sy, sw, sh);
                this.renderer.setScissor(sx, sy, sw, sh);
                this.renderer.render(this.scene, mirrorCameraR);
            }
        }

        // Matikan kembali scissor test agar frame clearing selanjutnya bersih
        this.renderer.setScissorTest(false);
    }
}
