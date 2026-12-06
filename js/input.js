/**
 * input.js
 * Pengelola Input Bebas Konflik (Keyboard, Right-Click Camera Orbit, Mouse Steering & Touch):
 * - W/S/A/D & Panah: Gas, Rem, Setir
 * - Spasi: Rem Tangan (Handbrake)
 * - 1/2/3/4 atau Shift/Ctrl: Pindah Gigi P - R - N - D (TIDAK LAGI BENTROK DENGAN A/D/RESET!)
 * - Q / E / Z: Lampu Sein Kiri / Kanan / Hazard
 * - L: Lampu Utama (Headlights)
 * - C: Ganti Kamera | V (Tahan): Tengok Belakang | Klik-Kanan Geser: Orbit / Tengok Kabin
 * - Backspace: Reset Mobil | H: Toggle HUD | T: Trajektori | M: Menu Garasi
 */

export class InputManager {
    constructor() {
        this.keys = {
            throttle: false,
            brake: false,
            left: false,
            right: false,
            handbrake: false,
            lookBack: false
        };

        this.physicsRef = null;
        this.cameraManagerRef = null;
        this.isOrbiting = false;
        this._lastMouseX = 0;
        this._lastMouseY = 0;

        // Callbacks
        this.onGearChange = null;
        this.onGearStep = null;
        this.onCameraCycle = null;
        this.onResetLevel = null;
        this.onToggleHud = null;
        this.onToggleTrajectory = null;
        this.onToggleMenu = null;
        this.onToggleHeadlights = null;
        this.onSignalLeft = null;
        this.onSignalRight = null;
        this.onHazard = null;
    }

    init(canvas, wheelContainer, wheelElement, steerHud) {
        const gearOrder = ['P', 'R', 'N', 'D'];

        // 1. KEYBOARD (Bebas Konflik 100%!)
        window.addEventListener('keydown', (e) => {
            // Abaikan jika fokus di input teks
            if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

            const key = e.key.toLowerCase();

            if (key === 'w' || e.key === 'ArrowUp') {
                this.keys.throttle = true;
                if (e.key === 'ArrowUp') e.preventDefault();
            } else if (key === 's' || e.key === 'ArrowDown') {
                this.keys.brake = true;
                if (e.key === 'ArrowDown') e.preventDefault();
            } else if (key === 'a' || e.key === 'ArrowLeft') {
                this.keys.left = true;
                if (e.key === 'ArrowLeft') e.preventDefault();
            } else if (key === 'd' || e.key === 'ArrowRight') {
                this.keys.right = true;
                if (e.key === 'ArrowRight') e.preventDefault();
            } else if (e.code === 'Space') {
                this.keys.handbrake = true;
                e.preventDefault();
            } else if (key === 'v') {
                this.keys.lookBack = true;
            }

            if (e.repeat) return;

            // Transmisi P - R - N - D via angka 1-4 atau Shift/Ctrl (zero conflict with WASD!)
            if (key === '1' && this.onGearChange) this.onGearChange('P');
            else if (key === '2' && this.onGearChange) this.onGearChange('R');
            else if (key === '3' && this.onGearChange) this.onGearChange('N');
            else if (key === '4' && this.onGearChange) this.onGearChange('D');
            else if (key === 'shift' && this.physicsRef && this.onGearChange) {
                const idx = gearOrder.indexOf(this.physicsRef.gear);
                if (idx < gearOrder.length - 1) this.onGearChange(gearOrder[idx + 1]);
            } else if (key === 'control' && this.physicsRef && this.onGearChange) {
                const idx = gearOrder.indexOf(this.physicsRef.gear);
                if (idx > 0) this.onGearChange(gearOrder[idx - 1]);
            }

            // Lampu Sein & Headlight
            if (key === 'q' && this.onSignalLeft) this.onSignalLeft();
            if (key === 'e' && this.onSignalRight) this.onSignalRight();
            if (key === 'z' && this.onHazard) this.onHazard();
            if (key === 'l' && this.onToggleHeadlights) this.onToggleHeadlights();

            // Kamera, Reset, HUD, Menu
            if (key === 'c' && this.onCameraCycle) this.onCameraCycle();
            if (e.key === 'Backspace' && this.onResetLevel) {
                e.preventDefault();
                this.onResetLevel();
            }
            if (key === 'h' && this.onToggleHud) this.onToggleHud();
            if (key === 't' && this.onToggleTrajectory) this.onToggleTrajectory();
            if (key === 'm' && this.onToggleMenu) this.onToggleMenu();
        });

        window.addEventListener('keyup', (e) => {
            const key = e.key.toLowerCase();
            if (key === 'w' || e.key === 'ArrowUp') this.keys.throttle = false;
            else if (key === 's' || e.key === 'ArrowDown') this.keys.brake = false;
            else if (key === 'a' || e.key === 'ArrowLeft') this.keys.left = false;
            else if (key === 'd' || e.key === 'ArrowRight') this.keys.right = false;
            else if (e.code === 'Space') this.keys.handbrake = false;
            else if (key === 'v') this.keys.lookBack = false;
        });

        // 2. RIGHT-CLICK ORBIT / CABIN LOOK-AROUND di Canvas 3D
        if (canvas) {
            canvas.addEventListener('contextmenu', (e) => e.preventDefault());
            canvas.addEventListener('mousedown', (e) => {
                if (e.button === 2 || e.button === 1) {
                    this.isOrbiting = true;
                    this._lastMouseX = e.clientX;
                    this._lastMouseY = e.clientY;
                }
            });
            window.addEventListener('mousemove', (e) => {
                if (this.isOrbiting && this.cameraManagerRef) {
                    const dx = e.clientX - this._lastMouseX;
                    const dy = e.clientY - this._lastMouseY;
                    this._lastMouseX = e.clientX;
                    this._lastMouseY = e.clientY;
                    this.cameraManagerRef.addOrbitDelta(dx, dy);
                }
            });
            window.addEventListener('mouseup', (e) => {
                if (e.button === 2 || e.button === 1) {
                    this.isOrbiting = false;
                }
            });
        }

        // 3. MOUSE STEERING & TOUCH WHEEL (Optional pada widget setir)
        if (wheelContainer && wheelElement) {
            let isDragging = false;
            let startAngle = 0;
            let startSteer = 0;
            const mouseSens = 0.0017;

            const getAngle = (cx, cy, rect) => Math.atan2(cy - (rect.top + rect.height / 2), cx - (rect.left + rect.width / 2));

            wheelContainer.addEventListener('mousedown', (e) => {
                if (e.button !== 0 || !this.physicsRef || this.physicsRef.isCrashed) return;
                e.preventDefault();
                if (document.pointerLockElement === wheelContainer) {
                    document.exitPointerLock();
                } else if (wheelContainer.requestPointerLock) {
                    wheelContainer.requestPointerLock();
                }
            });

            wheelContainer.addEventListener('touchstart', (e) => {
                if (!this.physicsRef || this.physicsRef.isCrashed) return;
                isDragging = true;
                this.physicsRef.inputs.dragActive = true;
                const rect = wheelElement.getBoundingClientRect();
                startAngle = getAngle(e.touches[0].clientX, e.touches[0].clientY, rect);
                startSteer = this.physicsRef.steerAngle;
                e.preventDefault();
            }, { passive: false });

            window.addEventListener('mousemove', (e) => {
                if (!this.physicsRef) return;
                if (document.pointerLockElement === wheelContainer) {
                    const mx = e.movementX || 0;
                    const next = this.physicsRef.steerAngle - mx * mouseSens;
                    this.physicsRef.steerAngle = Math.max(-this.physicsRef.maxSteerAngle, Math.min(this.physicsRef.maxSteerAngle, next));
                }
            });

            window.addEventListener('touchmove', (e) => {
                if (!isDragging || !this.physicsRef) return;
                const rect = wheelElement.getBoundingClientRect();
                let diff = getAngle(e.touches[0].clientX, e.touches[0].clientY, rect) - startAngle;
                if (diff > Math.PI) diff -= Math.PI * 2;
                if (diff < -Math.PI) diff += Math.PI * 2;
                const sens = this.physicsRef.maxSteerAngle / (Math.PI * 0.7);
                const next = startSteer - diff * sens;
                this.physicsRef.steerAngle = Math.max(-this.physicsRef.maxSteerAngle, Math.min(this.physicsRef.maxSteerAngle, next));
            }, { passive: false });

            window.addEventListener('touchend', () => {
                if (isDragging) {
                    isDragging = false;
                    if (this.physicsRef) this.physicsRef.inputs.dragActive = false;
                }
            });

            document.addEventListener('pointerlockchange', () => {
                const locked = document.pointerLockElement === wheelContainer;
                if (this.physicsRef) this.physicsRef.inputs.dragActive = locked;
                if (steerHud) steerHud.classList.toggle('hidden', !locked);
            });
        }
    }

    update(physics) {
        if (!physics) return;
        physics.inputs.throttle = this.keys.throttle;
        physics.inputs.brake = this.keys.brake;
        physics.inputs.left = this.keys.left;
        physics.inputs.right = this.keys.right;
        physics.handbrake = this.keys.handbrake;
        if (this.cameraManagerRef) {
            this.cameraManagerRef.lookBack = this.keys.lookBack;
        }
    }
}
