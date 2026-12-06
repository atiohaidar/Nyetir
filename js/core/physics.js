/**
 * physics.js
 * Modul Fisika Realitas Lapangan:
 * - True Ackermann Steering Geometry (inner vs outer front wheel angles)
 * - Automatic Transmission Idle Creep (jalan merayap halus di D & R saat rem dilepas!)
 * - Brake-to-Shift Interlock (mencegah perpindahan P/R/D mendadak saat melaju)
 * - Dynamic Suspension (Pitch nose-dive saat rem, Squat saat gas, Body Roll saat belok, Curb bump)
 * - Graded Obstacles: Cone fisik yang roboh, Kanstin/Wheel Stopper (guncangan halus), & Scrape bertahap
 * - Articulated Fifth-Wheel Trailer Kinematics + Jackknife Mechanical Lock
 * - Metrik Penilaian Lapangan (Shunts, Cones Hit, Curb Touches, Alignment, Procedure)
 */

export class Vector2D {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(v) { return new Vector2D(this.x + v.x, this.y + v.y); }
    subtract(v) { return new Vector2D(this.x - v.x, this.y - v.y); }
    multiply(s) { return new Vector2D(this.x * s, this.y * s); }
    dot(v) { return this.x * v.x + this.y * v.y; }
    length() { return Math.sqrt(this.x * this.x + this.y * this.y); }
    normalize() {
        const len = this.length();
        return len === 0 ? new Vector2D() : new Vector2D(this.x / len, this.y / len);
    }
    perp() { return new Vector2D(-this.y, this.x); }
}

export class OBB {
    constructor(center, width, length, angle, rearAxleOffset = 0, meta = {}) {
        this.center = center;
        this.width = width;
        this.length = length;
        this.angle = angle;
        this.rearAxleOffset = rearAxleOffset;

        // Metadata interaksi dunia nyata: 'car' | 'wall' | 'curb' | 'cone' | 'stopper' | 'planter'
        this.category = meta.category || 'wall';
        this.knocked = false;
        this.knockVelX = 0;
        this.knockVelY = 0;
        this.knockTilt = 0;
        this.knockDir = 0;
        this.meshRef = meta.meshRef || null;

        this.vertices = [];
        this.axes = [];
        this.updateVertices();
    }

    updateVertices() {
        const cos = Math.cos(this.angle);
        const sin = Math.sin(this.angle);

        const xMin = -this.rearAxleOffset;
        const xMax = this.length - this.rearAxleOffset;
        const yMin = -this.width / 2;
        const yMax = this.width / 2;

        const local = [
            new Vector2D(xMax, yMax),
            new Vector2D(xMax, yMin),
            new Vector2D(xMin, yMin),
            new Vector2D(xMin, yMax)
        ];

        this.vertices = local.map(v => new Vector2D(
            this.center.x + v.x * cos - v.y * sin,
            this.center.y + v.x * sin + v.y * cos
        ));

        this.axes = [
            this.vertices[1].subtract(this.vertices[0]).normalize().perp(),
            this.vertices[3].subtract(this.vertices[0]).normalize().perp()
        ];
    }
}

export function checkCollision(obb1, obb2) {
    const axes = [...obb1.axes, ...obb2.axes];
    for (let i = 0; i < axes.length; i++) {
        const axis = axes[i];
        let min1 = obb1.vertices[0].dot(axis);
        let max1 = min1;
        for (let j = 1; j < 4; j++) {
            const p = obb1.vertices[j].dot(axis);
            if (p < min1) min1 = p;
            if (p > max1) max1 = p;
        }
        let min2 = obb2.vertices[0].dot(axis);
        let max2 = min2;
        for (let j = 1; j < 4; j++) {
            const p = obb2.vertices[j].dot(axis);
            if (p < min2) min2 = p;
            if (p > max2) max2 = p;
        }
        if (max1 < min2 || max2 < min1) return false;
    }
    return true;
}

export function getRayIntersectionScalar(ox, oy, dx, dy, x1, y1, x2, y2) {
    const v1x = ox - x1;
    const v1y = oy - y1;
    const v2x = x2 - x1;
    const v2y = y2 - y1;
    const dot = -v2x * dy + v2y * dx;
    if (Math.abs(dot) < 1e-6) return null;
    const t1 = (-v2y * v1x + v2x * v1y) / dot;
    const t2 = (-v1x * dy + v1y * dx) / dot;
    if (t1 >= 0 && t2 >= 0 && t2 <= 1) return t1;
    return null;
}

export class CarPhysics {
    constructor(startX = 0, startY = 0, startTheta = 0) {
        this.x = startX;
        this.y = startY;
        this.theta = startTheta;

        this.vehicleType = 'hatchback';

        // Dimensi (meter) — default City Hatchback Indonesia
        this.wheelbase = 2.48;
        this.width = 1.72;
        this.length = 4.02;
        this.rearOverhang = 0.76;
        this.frontOverhang = 0.78;

        // Dinamika Gerak
        this.velocity = 0;
        this.steerAngle = 0;
        this.leftWheelAngle = 0;
        this.rightWheelAngle = 0;

        // Batasan & Creep Matic
        this.maxSteerAngle = 0.64; // ~36.7°
        this.maxSpeedForward = 8.5; // ~30 km/h (realistis area parkir/kompleks)
        this.maxSpeedReverse = -3.4; // ~12 km/h
        this.creepSpeedForward = 1.25; // ~4.5 km/h (Idle Creep Matic asli!)
        this.creepSpeedReverse = -0.95; // ~3.4 km/h
        this.accelerationRate = 3.6;
        this.decelerationRate = 6.2;
        this.rollingResistance = 0.45;
        this.engineBrake = 0.85;
        this.steerSpeed = 2.05;
        this.steerReturnSpeed = 2.85;

        // Pedal & RPM smooth values
        this.throttleAmount = 0;
        this.brakeAmount = 0;
        this.rpm = 820;
        this.idleRpm = 820;
        this.maxRpm = 6200;

        // Suspensi Dinamis & Elevasi Tanjakan 3D (Hill-Start Ramp SATPAS!)
        this.pitch = 0;
        this.roll = 0;
        this.bumpY = 0;
        this.bumpVel = 0;
        this._prevVel = 0;
        this.groundY = 0;
        this.rampPitch = 0;
        this.activeRamp = null;
        this.onRampZone = false;

        // Transmisi & Lampu
        this.gear = 'D';
        this.handbrake = false;
        this.headlightsOn = true;
        this.leftSignal = false;
        this.rightSignal = false;
        this.hazard = false;
        this.usedSignal = false;
        this._signalTimer = 0;
        this.signalBlinkOn = false;

        // Kerusakan & Insiden Lapangan
        this.isCrashed = false;
        this.damage = 0;
        this.conesHit = 0;
        this.curbTouches = 0;
        this.scrapeCount = 0;
        this.shuntCount = 0; // Jumlah pergantian arah D <-> R
        this._lastDriveGear = 'D';
        this.elapsedTime = 0;
        this.hasMoved = false;

        // Cooldown mencegah spam suara/damage di frame berturut-turut
        this._hitCooldown = 0;
        this._curbCooldown = 0;

        // Event callbacks untuk UI & Audio
        this.onImpact = null;          // ({ category, severity, speed })
        this.onConeKnocked = null;     // (obs)
        this.onGearAutoSwitch = null;  // ('D' | 'R')
        this.isBraking = false;
        this._parkHoldTime = 0;

        // Trailer Fifth-Wheel
        this.hasTrailer = false;
        this.isJackknifed = false;
        this.isJackknifeWarning = false;
        this.trailerX = startX;
        this.trailerY = startY;
        this.trailerTheta = startTheta;
        this.hitchOffset = 0.0;
        this.trailerDrawbar = 6.0;
        this.trailerWidth = 2.4;
        this.trailerLength = 8.5;
        this.trailerRearOverhang = 1.5; // Kingpin 1.0m masuk di bawah hidung kontainer (realistis!)

        this.inputs = {
            throttle: false,
            brake: false,
            left: false,
            right: false,
            dragActive: false
        };
    }

    setRamp(rampCfg) {
        this.activeRamp = rampCfg || null;
        this.groundY = 0;
        this.rampPitch = 0;
        this.onRampZone = false;
    }

    _sampleRamp(cx, cy) {
        const r = this.activeRamp;
        if (!r) return { y: 0, slopeX: 0, onRamp: false };
        const x1 = r.xStart;
        const x2 = x1 + r.climbLen;
        const x3 = x2 + r.flatLen;
        const x4 = x3 + r.descendLen;
        if (cx < x1 || cx > x4 || Math.abs(cy - r.yCenter) > r.width * 0.52) {
            return { y: 0, slopeX: 0, onRamp: false };
        }
        if (cx <= x2) {
            const t = (cx - x1) / r.climbLen;
            return { y: t * r.height, slopeX: r.height / r.climbLen, onRamp: true };
        }
        if (cx <= x3) {
            return { y: r.height, slopeX: 0, onRamp: true };
        }
        const t = (x4 - cx) / r.descendLen;
        return { y: t * r.height, slopeX: -r.height / r.descendLen, onRamp: true };
    }

    configureVehicleType(type) {
        this.vehicleType = type;
        if (type === 'trailer') {
            this.hasTrailer = true;
            this.wheelbase = 3.8;
            this.width = 2.4;
            this.length = 6.0;
            this.rearOverhang = 1.0;
            this.frontOverhang = 1.2;

            this.maxSteerAngle = 0.54;
            this.maxSpeedForward = 5.0;
            this.maxSpeedReverse = -2.2;
            this.creepSpeedForward = 0.85;
            this.creepSpeedReverse = -0.70;
            this.accelerationRate = 1.35;
            this.decelerationRate = 3.2;
            this.rollingResistance = 0.55;
            this.engineBrake = 0.9;
            this.steerSpeed = 1.15;
            this.steerReturnSpeed = 1.5;
            this.idleRpm = 620;
            this.maxRpm = 2400;

            this.hitchOffset = 0.0;
            this.trailerDrawbar = 6.0;
            this.trailerWidth = 2.4;
            this.trailerLength = 8.5;
            this.trailerRearOverhang = 1.5;
        } else if (type === 'mpv') {
            // Family MPV / SUV Indonesia (ala Innova Zenix / Xpander)
            this.hasTrailer = false;
            this.wheelbase = 2.75;
            this.width = 1.84;
            this.length = 4.58;
            this.rearOverhang = 0.90;
            this.frontOverhang = 0.93;

            this.maxSteerAngle = 0.62;
            this.maxSpeedForward = 8.2;
            this.maxSpeedReverse = -3.2;
            this.creepSpeedForward = 1.22;
            this.creepSpeedReverse = -0.92;
            this.accelerationRate = 2.9;
            this.decelerationRate = 5.6;
            this.rollingResistance = 0.45;
            this.engineBrake = 0.85;
            this.steerSpeed = 2.05;
            this.steerReturnSpeed = 2.85;
            this.idleRpm = 760;
            this.maxRpm = 5600;
        } else {
            // 'hatchback' — City Hatchback Indonesia (ala Honda Brio / Yaris)
            this.hasTrailer = false;
            this.wheelbase = 2.48;
            this.width = 1.72;
            this.length = 4.02;
            this.rearOverhang = 0.76;
            this.frontOverhang = 0.78;

            this.maxSteerAngle = 0.67; // Radius putar lincah khas city car!
            this.maxSpeedForward = 8.5;
            this.maxSpeedReverse = -3.4;
            this.creepSpeedForward = 1.25;
            this.creepSpeedReverse = -0.95;
            this.accelerationRate = 3.2;
            this.decelerationRate = 6.2;
            this.rollingResistance = 0.44;
            this.engineBrake = 0.85;
            this.steerSpeed = 2.25;
            this.steerReturnSpeed = 3.1;
            this.idleRpm = 800;
            this.maxRpm = 6000;
        }
    }

    /**
     * Pindah gigi dengan Brake-to-Shift Interlock realistis
     */
    setGear(newGear) {
        if (this.isCrashed) return false;
        if (newGear === this.gear) return true;

        const movingFast = Math.abs(this.velocity) > 0.55;
        if (movingFast && (newGear === 'P' || (this.gear === 'D' && newGear === 'R') || (this.gear === 'R' && newGear === 'D'))) {
            if (this.onShiftError) {
                this.onShiftError('Injak rem hingga berhenti sebelum pindah ke ' + newGear + '!');
            }
            return false;
        }

        // Hitung shunt (jumlah koreksi maju <-> mundur saat parkir)
        if ((newGear === 'D' || newGear === 'R') && this.hasMoved && newGear !== this._lastDriveGear) {
            this.shuntCount++;
            this._lastDriveGear = newGear;
        }

        this.gear = newGear;
        if (newGear === 'P') {
            this.velocity = 0;
        }
        return true;
    }

    toggleLeftSignal() {
        this.hazard = false;
        this.leftSignal = !this.leftSignal;
        if (this.leftSignal) {
            this.rightSignal = false;
            this.usedSignal = true;
            this._signalTimer = 0;
            this.signalBlinkOn = true;
        }
    }

    toggleRightSignal() {
        this.hazard = false;
        this.rightSignal = !this.rightSignal;
        if (this.rightSignal) {
            this.leftSignal = false;
            this.usedSignal = true;
            this._signalTimer = 0;
            this.signalBlinkOn = true;
        }
    }

    toggleHazard() {
        this.hazard = !this.hazard;
        if (this.hazard) {
            this.leftSignal = false;
            this.rightSignal = false;
            this.usedSignal = true;
            this._signalTimer = 0;
            this.signalBlinkOn = true;
        }
    }

    getOBB() {
        return new OBB(new Vector2D(this.x, this.y), this.width, this.length, this.theta, this.rearOverhang);
    }

    getTrailerOBB() {
        return new OBB(new Vector2D(this.trailerX, this.trailerY), this.trailerWidth, this.trailerLength, this.trailerTheta, this.trailerRearOverhang);
    }

    update(dt, obstacles = []) {
        if (this._hitCooldown > 0) this._hitCooldown -= dt;
        if (this._curbCooldown > 0) this._curbCooldown -= dt;

        // Timer kedip lampu sein (real automotive ~1.35 Hz)
        if (this.leftSignal || this.rightSignal || this.hazard) {
            this._signalTimer += dt;
            if (this._signalTimer >= 0.37) {
                this._signalTimer = 0;
                this.signalBlinkOn = !this.signalBlinkOn;
            }
        } else {
            this.signalBlinkOn = false;
        }

        // Animasi fisika cone yang roboh agar jatuh & bergeser mulus di aspal
        for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i];
            if (obs.category === 'cone' && obs.knocked) {
                obs.center.x += obs.knockVelX * dt;
                obs.center.y += obs.knockVelY * dt;
                obs.knockVelX *= Math.max(0, 1 - 4.5 * dt);
                obs.knockVelY *= Math.max(0, 1 - 4.5 * dt);
                obs.knockTilt = Math.min(Math.PI / 2 - 0.08, obs.knockTilt + 5.8 * dt);
                if (obs.meshRef) {
                    obs.meshRef.position.set(obs.center.x, 0.14 * Math.sin(obs.knockTilt), -obs.center.y);
                    obs.meshRef.rotation.set(obs.knockTilt * Math.sin(obs.knockDir), 0, -obs.knockTilt * Math.cos(obs.knockDir));
                }
            }
        }

        if (this.isCrashed) {
            this.velocity = 0;
            this.rpm += (0 - this.rpm) * Math.min(1, dt * 6);
            return;
        }

        // Smooth pedal ramp (terasa lebih halus dari on/off biner)
        const targetThrottle = this.inputs.throttle ? 1 : 0;
        const targetBrake = this.inputs.brake ? 1 : 0;
        this.throttleAmount += (targetThrottle - this.throttleAmount) * Math.min(1, dt * 10);
        this.brakeAmount += (targetBrake - this.brakeAmount) * Math.min(1, dt * 12);

        if (this.hasMoved) {
            this.elapsedTime += dt;
        }

        // 1. Setir Progresif & Caster Effect Asli
        if (!this.inputs.dragActive) {
            if (this.inputs.left) {
                this.steerAngle = Math.min(this.maxSteerAngle, this.steerAngle + this.steerSpeed * dt);
            } else if (this.inputs.right) {
                this.steerAngle = Math.max(-this.maxSteerAngle, this.steerAngle - this.steerSpeed * dt);
            } else {
                // Self-centering hanya bekerja signifikan saat mobil bergerak!
                const speedFactor = Math.min(1.0, Math.abs(this.velocity) / 1.8);
                const retSpeed = this.steerReturnSpeed * (0.06 + 0.94 * speedFactor);
                if (Math.abs(this.steerAngle) < retSpeed * dt) {
                    this.steerAngle = 0;
                } else {
                    this.steerAngle -= Math.sign(this.steerAngle) * retSpeed * dt;
                }
            }
        }

        // True Ackermann Inner vs Outer Front Wheel Angles
        if (Math.abs(this.steerAngle) > 0.005) {
            const R = this.wheelbase / Math.tan(Math.abs(this.steerAngle));
            const halfTrack = (this.width - 0.28) / 2;
            const inner = Math.atan2(this.wheelbase, Math.max(0.6, R - halfTrack));
            const outer = Math.atan2(this.wheelbase, R + halfTrack);
            if (this.steerAngle > 0) {
                this.leftWheelAngle = inner;
                this.rightWheelAngle = outer;
            } else {
                this.leftWheelAngle = -outer;
                this.rightWheelAngle = -inner;
            }
        } else {
            this.leftWheelAngle = 0;
            this.rightWheelAngle = 0;
        }

        // 2. Simple Auto WASD Driving (W maju, S rem -> otomatis mundur R, lepas = berhenti halus, ZERO idle creep!)
        const prevGear = this.gear;
        this.isBraking = false;

        if (this.handbrake) {
            this.isBraking = true;
            const decel = this.decelerationRate * 3.0 * dt;
            if (Math.abs(this.velocity) <= decel) this.velocity = 0;
            else this.velocity -= Math.sign(this.velocity) * decel;
        } else {
            let accel = 0;

            if (this.inputs.throttle && !this.inputs.brake) {
                if (this.velocity < -0.05) {
                    // Sedang mundur lalu tekan W -> rem halus ke 0 dulu
                    this.isBraking = true;
                    accel = this.decelerationRate * Math.max(0.55, this.throttleAmount);
                    this.velocity += accel * dt;
                    if (this.velocity > 0) this.velocity = 0;
                } else {
                    // Akselerasi maju (D)
                    this.gear = 'D';
                    accel = this.accelerationRate * this.throttleAmount;
                    this.velocity += accel * dt;
                }
            } else if (this.inputs.brake && !this.inputs.throttle) {
                if (this.velocity > 0.05) {
                    // Sedang maju lalu tekan S -> rem halus ke 0 dulu
                    this.isBraking = true;
                    accel = -this.decelerationRate * Math.max(0.55, this.brakeAmount);
                    this.velocity += accel * dt;
                    if (this.velocity < 0) this.velocity = 0;
                } else {
                    // Otomatis masuk Mundur (R)
                    this.gear = 'R';
                    accel = -this.accelerationRate * 0.72 * this.brakeAmount;
                    this.velocity += accel * dt;
                }
            } else if (this.inputs.throttle && this.inputs.brake) {
                // Tekan W + S bersamaan -> rem berhenti
                this.isBraking = true;
                const decel = this.decelerationRate * 1.4 * dt;
                if (Math.abs(this.velocity) <= decel) this.velocity = 0;
                else this.velocity -= Math.sign(this.velocity) * decel;
            } else {
                // Lepas gas & rem -> meluncur halus lalu berhenti sendiri (kecuali di lereng tanjakan!)
                const onSlope = this.onRampZone && Math.abs(this.rampPitch) > 0.04;
                const coastDecel = (this.rollingResistance + (onSlope ? 0.12 : this.engineBrake * 1.35)) * dt;
                if (!onSlope && Math.abs(this.velocity) <= Math.max(0.05, coastDecel)) {
                    this.velocity = 0;
                } else if (Math.abs(this.velocity) > coastDecel) {
                    this.velocity -= Math.sign(this.velocity) * coastDecel;
                }
            }

            // Gaya gravitasi realistis saat berada di Jembatan Uji Tanjakan 3D SATPAS!
            if (this.onRampZone && Math.abs(this.rampPitch) > 0.03) {
                this.velocity -= Math.sin(this.rampPitch) * 5.2 * dt;
            }

            this.velocity = Math.max(this.maxSpeedReverse, Math.min(this.maxSpeedForward, this.velocity));
        }

        if (this.gear !== prevGear && (this.gear === 'D' || this.gear === 'R')) {
            if (this.hasMoved && this.gear !== this._lastDriveGear) {
                this.shuntCount++;
                this._lastDriveGear = this.gear;
            }
            if (this.onGearAutoSwitch) this.onGearAutoSwitch(this.gear);
        }

        if (Math.abs(this.velocity) > 0.15) {
            this.hasMoved = true;
        }

        // 3. RPM & Suspensi Dinamis (Pitch, Roll, Spring Bump)
        const speedNorm = Math.abs(this.velocity) / Math.max(1, this.maxSpeedForward);
        const drivePedal = this.gear === 'R' ? this.brakeAmount : this.throttleAmount;
        const revBonus = this.isBraking ? 0 : drivePedal * 1450;
        const targetRpm = this.idleRpm + speedNorm * (this.maxRpm - this.idleRpm) * 0.78 + revBonus;
        this.rpm += (targetRpm - this.rpm) * Math.min(1, dt * 7);

        const longAccel = (this.velocity - this._prevVel) / Math.max(0.008, dt);
        this._prevVel = this.velocity;
        const latAccel = (this.velocity * this.velocity * Math.tan(this.steerAngle)) / this.wheelbase;

        // Braking -> nose dips forward (+pitch in our +Z-forward car frame), Accel -> nose lifts (-pitch)
        const targetPitch = Math.max(-0.045, Math.min(0.045, -longAccel * 0.0065));
        const targetRoll = Math.max(-0.055, Math.min(0.055, latAccel * 0.0095));
        this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 8);
        this.roll += (targetRoll - this.roll) * Math.min(1, dt * 8);

        // Damped spring vertical bump (kanstin / wheel stopper) — strictly clamped agar bodi tidak pernah melayang!
        const springForce = -135 * this.bumpY - 16 * this.bumpVel;
        this.bumpVel = Math.max(-0.65, Math.min(0.65, this.bumpVel + springForce * dt));
        this.bumpY = Math.max(-0.025, Math.min(0.045, this.bumpY + this.bumpVel * dt));

        // 4. Integrasi Posisi & Trailer Fifth-Wheel
        const prevX = this.x, prevY = this.y, prevTheta = this.theta;
        const prevTrX = this.trailerX, prevTrY = this.trailerY, prevTrTheta = this.trailerTheta;

        if (this.hasTrailer) {
            const omega = this.velocity * Math.tan(this.steerAngle) / this.wheelbase;
            const vhx = this.velocity * Math.cos(this.theta) + omega * this.hitchOffset * Math.sin(this.theta);
            const vhy = this.velocity * Math.sin(this.theta) - omega * this.hitchOffset * Math.cos(this.theta);
            const dThetaTr = (-vhx * Math.sin(this.trailerTheta) + vhy * Math.cos(this.trailerTheta)) / this.trailerDrawbar;
            this.trailerTheta += dThetaTr * dt;
        }

        const turningRate = Math.tan(this.steerAngle) / this.wheelbase;
        this.theta += this.velocity * turningRate * dt;
        this.x += this.velocity * Math.cos(this.theta) * dt;
        this.y += this.velocity * Math.sin(this.theta) * dt;

        // Evaluasi elevasi & kemiringan Jembatan Tanjakan 3D (smooth visual & physics)
        const midOff = this.length / 2 - this.rearOverhang;
        const rSample = this._sampleRamp(
            this.x + Math.cos(this.theta) * midOff,
            this.y + Math.sin(this.theta) * midOff
        );
        this.onRampZone = rSample.onRamp;
        this.groundY += (rSample.y - this.groundY) * Math.min(1, dt * 18);
        const targetRampPitch = rSample.onRamp ? Math.atan(rSample.slopeX * Math.cos(this.theta)) : 0;
        this.rampPitch += (targetRampPitch - this.rampPitch) * Math.min(1, dt * 12);

        if (this.hasTrailer) {
            const hx = this.x - this.hitchOffset * Math.cos(this.theta);
            const hy = this.y - this.hitchOffset * Math.sin(this.theta);
            this.trailerX = hx - this.trailerDrawbar * Math.cos(this.trailerTheta);
            this.trailerY = hy - this.trailerDrawbar * Math.sin(this.trailerTheta);

            let diff = this.theta - this.trailerTheta;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const absDiff = Math.abs(diff);

            if (absDiff >= 1.31) {
                this.isJackknifed = true;
                this.isJackknifeWarning = true;
                this.trailerTheta = this.theta - Math.sign(diff) * 1.31;
                this.trailerX = hx - this.trailerDrawbar * Math.cos(this.trailerTheta);
                this.trailerY = hy - this.trailerDrawbar * Math.sin(this.trailerTheta);
                if (this.velocity < 0) this.velocity = 0;
            } else if (absDiff >= 1.02) {
                this.isJackknifed = false;
                this.isJackknifeWarning = true;
            } else {
                this.isJackknifed = false;
                this.isJackknifeWarning = false;
            }
        }

        // 5. Deteksi Tabrakan Bertahap (Realistis: Cone Roboh, Kanstin Bump, Lecet Bertahap!)
        const currentOBB = this.getOBB();
        const trailerOBB = this.hasTrailer ? this.getTrailerOBB() : null;

        let hardHitObs = null;

        for (let i = 0; i < obstacles.length; i++) {
            const obs = obstacles[i];
            if (obs.category === 'cone' && obs.knocked) continue;

            const collided = checkCollision(currentOBB, obs) || (trailerOBB && checkCollision(trailerOBB, obs));
            if (!collided) continue;

            if (obs.category === 'cone') {
                // Traffic cone roboh secara fisik & meluncur — TIDAK menyetop mobil seperti tembok!
                obs.knocked = true;
                const speed = Math.max(1.4, Math.abs(this.velocity));
                const moveDir = this.velocity >= 0 ? this.theta : this.theta + Math.PI;
                obs.knockDir = moveDir;
                obs.knockVelX = Math.cos(moveDir) * speed * 1.35;
                obs.knockVelY = Math.sin(moveDir) * speed * 1.35;
                this.conesHit++;
                this.bumpVel = Math.min(0.45, this.bumpVel + 0.25);
                // Sensor E-Drives LED: langsung berubah dari HIJAU ke MERAH saat patok tersenggol!
                if (obs.meshRef && obs.meshRef.userData && obs.meshRef.userData.sensorLedMat) {
                    const lm = obs.meshRef.userData.sensorLedMat;
                    lm.color.setHex(0xef4444);
                    lm.emissive.setHex(0xef4444);
                    lm.emissiveIntensity = 4.2;
                }
                if (this.onConeKnocked) this.onConeKnocked(obs);
            } else {
                hardHitObs = obs;
                break;
            }
        }

        if (hardHitObs) {
            const impactSpeed = Math.abs(this.velocity);
            // Kembalikan posisi agar tidak tembus
            this.x = prevX;
            this.y = prevY;
            this.theta = prevTheta;
            if (this.hasTrailer) {
                this.trailerX = prevTrX;
                this.trailerY = prevTrY;
                this.trailerTheta = prevTrTheta;
            }

            if (hardHitObs.category === 'curb' || hardHitObs.category === 'stopper') {
                // Kanstin 15cm / Wheel Stopper: ban mentok halus + guncangan suspensi HANYA saat benturan baru!
                this.velocity = -Math.sign(this.velocity) * Math.min(0.22, impactSpeed * 0.22);
                if (this._curbCooldown <= 0 && impactSpeed > 0.22) {
                    this.bumpVel = Math.min(0.55, 0.24 + impactSpeed * 0.16);
                    if (hardHitObs.category === 'curb') this.curbTouches++;
                    this._curbCooldown = 0.85;
                    if (this.onImpact) {
                        this.onImpact({
                            category: hardHitObs.category,
                            severity: 'soft',
                            speed: impactSpeed
                        });
                    }
                }
            } else {
                // Mobil / Tembok / Pilar: kerusakan bertahap proporsional kecepatan!
                this.velocity = -Math.sign(this.velocity) * Math.min(0.35, impactSpeed * 0.20);

                if (this._hitCooldown <= 0 && impactSpeed > 0.22) {
                    this.bumpVel = Math.min(0.62, 0.28 + impactSpeed * 0.18);
                    const dmgAdd = impactSpeed > 3.6
                        ? 100
                        : Math.max(8, Math.round(impactSpeed * 18));
                    this.damage = Math.min(100, this.damage + dmgAdd);
                    this.scrapeCount++;
                    this._hitCooldown = 0.7;

                    if (this.damage >= 100) {
                        this.isCrashed = true;
                        this.velocity = 0;
                    }

                    if (this.onImpact) {
                        this.onImpact({
                            category: hardHitObs.category,
                            severity: this.isCrashed ? 'crash' : 'scrape',
                            speed: impactSpeed,
                            dmgAdd
                        });
                    }
                }
            }
        }
    }

    readSensors(obstacles = []) {
        const cos = Math.cos(this.theta);
        const sin = Math.sin(this.theta);

        const sensorsLocal = [
            { px: this.wheelbase + this.frontOverhang, py: 0, dx: 1, dy: 0, maxDist: 3.5, type: 'tractor' },
            { px: this.wheelbase + this.frontOverhang, py: this.width / 2, dx: 0.866, dy: 0.5, maxDist: 2.8, type: 'tractor' },
            { px: this.wheelbase + this.frontOverhang, py: -this.width / 2, dx: 0.866, dy: -0.5, maxDist: 2.8, type: 'tractor' },
            { px: -this.rearOverhang, py: 0, dx: -1, dy: 0, maxDist: 3.5, type: 'rear' },
            { px: -this.rearOverhang, py: this.width / 2, dx: -0.866, dy: 0.5, maxDist: 2.8, type: 'rear' },
            { px: -this.rearOverhang, py: -this.width / 2, dx: -0.866, dy: -0.5, maxDist: 2.8, type: 'rear' }
        ];

        return sensorsLocal.map((s) => {
            let ox, oy, dx, dy;
            if (this.hasTrailer && s.type === 'rear') {
                const c = Math.cos(this.trailerTheta);
                const sn = Math.sin(this.trailerTheta);
                const lx = -this.trailerRearOverhang;
                const ly = s.py;
                ox = this.trailerX + lx * c - ly * sn;
                oy = this.trailerY + lx * sn + ly * c;
                dx = s.dx * c - s.dy * sn;
                dy = s.dx * sn + s.dy * c;
            } else {
                ox = this.x + s.px * cos - s.py * sin;
                oy = this.y + s.px * sin + s.py * cos;
                dx = s.dx * cos - s.dy * sin;
                dy = s.dx * sin + s.dy * cos;
            }

            let minDist = s.maxDist;
            for (let k = 0; k < obstacles.length; k++) {
                const obs = obstacles[k];
                if (obs.category === 'cone' && obs.knocked) continue;
                if (obs.category === 'stopper') continue; // Ganjalan ban rendah tidak dibunyikan sensor bumper
                const verts = obs.vertices;
                for (let i = 0; i < 4; i++) {
                    const p1 = verts[i];
                    const p2 = verts[(i + 1) % 4];
                    const d = getRayIntersectionScalar(ox, oy, dx, dy, p1.x, p1.y, p2.x, p2.y);
                    if (d !== null && d < minDist) minDist = d;
                }
            }

            return { distance: minDist, maxDistance: s.maxDist };
        });
    }

    reset(startX, startY, startTheta) {
        this.x = startX;
        this.y = startY;
        this.theta = startTheta;
        this.velocity = 0;
        this._prevVel = 0;
        this.steerAngle = 0;
        this.leftWheelAngle = 0;
        this.rightWheelAngle = 0;
        this.throttleAmount = 0;
        this.brakeAmount = 0;
        this.rpm = this.idleRpm;
        this.pitch = 0;
        this.roll = 0;
        this.bumpY = 0;
        this.bumpVel = 0;

        this.gear = 'D';
        this._lastDriveGear = 'D';
        this.handbrake = false;
        this.leftSignal = false;
        this.rightSignal = false;
        this.hazard = false;
        this.usedSignal = false;
        this.isCrashed = false;
        this.damage = 0;
        this.conesHit = 0;
        this.curbTouches = 0;
        this.scrapeCount = 0;
        this.shuntCount = 0;
        this.elapsedTime = 0;
        this.hasMoved = false;
        this._hitCooldown = 0;
        this._curbCooldown = 0;

        this.inputs = { throttle: false, brake: false, left: false, right: false, dragActive: false };

        this.isJackknifed = false;
        this.isJackknifeWarning = false;
        if (this.hasTrailer) {
            this.trailerTheta = startTheta;
            this.trailerX = startX - this.trailerDrawbar * Math.cos(startTheta);
            this.trailerY = startY - this.trailerDrawbar * Math.sin(startTheta);
        }
    }
}
