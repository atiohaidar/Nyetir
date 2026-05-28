/**
 * input.js
 * Modul Sensor & Pengelola Masukan Pemain (Keyboard, Pointer Lock Mouse, & Mobile Touch Drag)
 */

export class InputManager {
    constructor() {
        this.keys = {
            w: false, s: false, a: false, d: false,
            ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
            Space: false
        };

        this.physicsRef = null; // Referensi dinamis ke objek fisika mobil yang aktif
        
        // Callback peristiwa luar
        this.onGearChange = null;
        this.onCameraCycle = null;
        this.onResetLevel = null;
    }

    init(wheelContainer, wheelElement, steerHud) {
        // --- 1. KEYBOARD LISTENERS ---
        window.addEventListener('keydown', (e) => {
            if (e.key in this.keys) {
                this.keys[e.key] = true;
            } else if (e.key === 'ArrowUp') this.keys.w = true;
            else if (e.key === 'ArrowDown') this.keys.s = true;
            else if (e.key === 'ArrowLeft') this.keys.a = true;
            else if (e.key === 'ArrowRight') this.keys.d = true;
            else if (e.key === ' ' || e.key === 'Spacebar') {
                this.keys.Space = true;
                e.preventDefault();
            }

            // Pemuatan Gigi Transmisi
            const upperKey = e.key.toUpperCase();
            if (['P', 'R', 'N', 'D'].includes(upperKey) && this.onGearChange) {
                this.onGearChange(upperKey);
            }

            // Shortcut Kamera
            if (upperKey === 'C' && this.onCameraCycle) {
                this.onCameraCycle();
            }

            // Reset Level
            if (upperKey === 'R' && this.onResetLevel) {
                this.onResetLevel();
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.key in this.keys) {
                this.keys[e.key] = false;
            } else if (e.key === 'ArrowUp') this.keys.w = false;
            else if (e.key === 'ArrowDown') this.keys.s = false;
            else if (e.key === 'ArrowLeft') this.keys.a = false;
            else if (e.key === 'ArrowRight') this.keys.d = false;
            else if (e.key === ' ' || e.key === 'Spacebar') {
                this.keys.Space = false;
            }
        });

        // --- 2. KEMUDI HYBRID: MOUSE STEERING & MOBILE TOUCH ---
        let isDraggingWheel = false;
        let startDragAngle = 0;
        let startSteerAngle = 0;
        const mouseSteerSensitivity = 0.0016;

        function getAngle(clientX, clientY, rect) {
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            return Math.atan2(clientY - cy, clientX - cx);
        }

        const onStart = (e) => {
            const physics = this.physicsRef;
            if (!physics || physics.isCrashed) return;

            if (e.type === 'touchstart') {
                // Sentuhan Jari Mobile (Circular Drag)
                isDraggingWheel = true;
                physics.inputs.dragActive = true;

                const rect = wheelElement.getBoundingClientRect();
                const clientX = e.touches[0].clientX;
                const clientY = e.touches[0].clientY;
                
                startDragAngle = getAngle(clientX, clientY, rect);
                startSteerAngle = physics.steerAngle;
                
                e.preventDefault();
            } else if (e.type === 'mousedown') {
                // Pointer Lock Mouse Steering
                e.preventDefault();
                
                if (document.pointerLockElement === wheelContainer) {
                    document.exitPointerLock();
                } else {
                    wheelContainer.requestPointerLock = wheelContainer.requestPointerLock || wheelContainer.mozRequestPointerLock;
                    if (wheelContainer.requestPointerLock) {
                        wheelContainer.requestPointerLock();
                    }
                }
            }
        };

        const onMove = (e) => {
            const physics = this.physicsRef;
            if (!physics) return;

            // Pointer Lock Aktif
            if (document.pointerLockElement === wheelContainer) {
                const movementX = e.movementX || e.mozMovementX || 0;
                let targetSteer = physics.steerAngle - movementX * mouseSteerSensitivity;
                physics.steerAngle = Math.max(-physics.maxSteerAngle, Math.min(physics.maxSteerAngle, targetSteer));
                return;
            }

            // Circular Touch Drag Aktif (Mobile)
            if (isDraggingWheel && e.type === 'touchmove') {
                const rect = wheelElement.getBoundingClientRect();
                const clientX = e.touches[0].clientX;
                const clientY = e.touches[0].clientY;
                
                const currentAngle = getAngle(clientX, clientY, rect);
                let angleDiff = currentAngle - startDragAngle;
                
                if (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
                if (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

                const sensitivity = physics.maxSteerAngle / (Math.PI * 0.67);
                let targetSteer = startSteerAngle - angleDiff * sensitivity;
                
                physics.steerAngle = Math.max(-physics.maxSteerAngle, Math.min(physics.maxSteerAngle, targetSteer));
            }
        };

        const onEnd = (e) => {
            if (e.type === 'touchend' && isDraggingWheel) {
                isDraggingWheel = false;
                if (this.physicsRef) {
                    this.physicsRef.inputs.dragActive = false;
                }
            }
        };

        const onPointerLockChange = () => {
            const physics = this.physicsRef;
            if (document.pointerLockElement === wheelContainer) {
                if (physics) physics.inputs.dragActive = true;
                steerHud.classList.remove('hidden');
            } else {
                if (physics) physics.inputs.dragActive = false;
                steerHud.classList.add('hidden');
            }
        };

        wheelContainer.addEventListener('mousedown', onStart);
        wheelContainer.addEventListener('touchstart', onStart, { passive: false });

        window.addEventListener('mousemove', onMove);
        window.addEventListener('touchmove', onMove, { passive: false });

        window.addEventListener('mouseup', onEnd);
        window.addEventListener('touchend', onEnd);

        document.addEventListener('pointerlockchange', onPointerLockChange);
        document.addEventListener('mozpointerlockchange', onPointerLockChange);
    }

    update(physics) {
        if (!physics) return;
        physics.inputs.throttle = this.keys.w;
        physics.inputs.brake = this.keys.s;
        physics.inputs.left = this.keys.a;
        physics.inputs.right = this.keys.d;
        physics.handbrake = this.keys.Space;
    }
}
