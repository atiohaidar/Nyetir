/**
 * physics.js
 * Modul Fisika Simulasi Mobil Modular
 * Menggunakan Ackermann Kinematic Model & Deteksi Tabrakan OBB SAT.
 */

export class Vector2D {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(v) {
        return new Vector2D(this.x + v.x, this.y + v.y);
    }

    subtract(v) {
        return new Vector2D(this.x - v.x, this.y - v.y);
    }

    multiply(scalar) {
        return new Vector2D(this.x * scalar, this.y * scalar);
    }

    dot(v) {
        return this.x * v.x + this.y * v.y;
    }

    length() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    normalize() {
        const len = this.length();
        return len === 0 ? new Vector2D() : new Vector2D(this.x / len, this.y / len);
    }

    perp() {
        // Vektor tegak lurus
        return new Vector2D(-this.y, this.x);
    }
}

/**
 * Kelas untuk mendefinisikan Oriented Bounding Box (Kotak berputar)
 */
export class OBB {
    constructor(center, width, length, angle, rearAxleOffset = 0) {
        this.center = center; // Vector2D (biasanya pusat sumbu roda belakang)
        this.width = width;
        this.length = length;
        this.angle = angle; // Radian
        this.rearAxleOffset = rearAxleOffset; // Jarak dari as belakang ke pusat visual mobil

        this.vertices = [];
        this.axes = [];
        this.updateVertices();
    }

    updateVertices() {
        const cos = Math.cos(this.angle);
        const sin = Math.sin(this.angle);

        // Jika center adalah as roda belakang, kita hitung offset posisi relatif
        // Bumper belakang berada di -rearAxleOffset
        // Bumper depan berada di (length - rearAxleOffset)
        const xMin = -this.rearAxleOffset;
        const xMax = this.length - this.rearAxleOffset;
        const yMin = -this.width / 2;
        const yMax = this.width / 2;

        // 4 Titik sudut mobil (lokal ke global)
        const localVertices = [
            new Vector2D(xMax, yMax), // Depan-Kiri
            new Vector2D(xMax, yMin), // Depan-Kanan
            new Vector2D(xMin, yMin), // Belakang-Kanan
            new Vector2D(xMin, yMax)  // Belakang-Kiri
        ];

        this.vertices = localVertices.map(v => {
            return new Vector2D(
                this.center.x + v.x * cos - v.y * sin,
                this.center.y + v.x * sin + v.y * cos
            );
        });

        // Hitung sumbu normal sisi untuk SAT
        this.axes = [
            this.vertices[1].subtract(this.vertices[0]).normalize().perp(), // Sumbu vertikal (lebar)
            this.vertices[3].subtract(this.vertices[0]).normalize().perp()  // Sumbu horizontal (panjang)
        ];
    }
}

/**
 * Deteksi Tabrakan menggunakan Separating Axis Theorem (SAT)
 */
export function checkCollision(obb1, obb2) {
    const axes = [...obb1.axes, ...obb2.axes];

    for (let i = 0; i < axes.length; i++) {
        const axis = axes[i];

        // Proyeksikan semua vertikal obb1 ke sumbu
        let min1 = obb1.vertices[0].dot(axis);
        let max1 = min1;
        for (let j = 1; j < obb1.vertices.length; j++) {
            const p = obb1.vertices[j].dot(axis);
            if (p < min1) min1 = p;
            if (p > max1) max1 = p;
        }

        // Proyeksikan semua vertikal obb2 ke sumbu
        let min2 = obb2.vertices[0].dot(axis);
        let max2 = min2;
        for (let j = 1; j < obb2.vertices.length; j++) {
            const p = obb2.vertices[j].dot(axis);
            if (p < min2) min2 = p;
            if (p > max2) max2 = p;
        }

        // Periksa apakah ada celah pemisah
        if (max1 < min2 || max2 < min1) {
            return false; // Ada sumbu pemisah, tidak bertabrakan!
        }
    }
    return true; // Tidak ada sumbu pemisah di semua tes, terjadi tabrakan!
}

/**
 * Menghitung perpotongan garis raycast dengan segmen garis
 */
export function getRayIntersection(rayOrigin, rayDir, p1, p2) {
    const v1 = rayOrigin.subtract(p1);
    const v2 = p2.subtract(p1);
    const v3 = new Vector2D(-rayDir.y, rayDir.x);

    const dot = v2.dot(v3);
    if (Math.abs(dot) < 0.000001) {
        return null; // Paralel
    }

    const t1 = (v2.perp().dot(v1)) / dot;
    const t2 = (v1.dot(v3)) / dot;

    if (t1 >= 0 && t2 >= 0 && t2 <= 1) {
        return t1; // Mengembalikan jarak ray
    }
    return null;
}

/**
 * Optimasi performa tinggi: Menghitung perpotongan raycast dengan segmen garis menggunakan tipe primitif float
 */
export function getRayIntersectionScalar(ox, oy, dx, dy, x1, y1, x2, y2) {
    const v1_x = ox - x1;
    const v1_y = oy - y1;
    const v2_x = x2 - x1;
    const v2_y = y2 - y1;

    const dot = -v2_x * dy + v2_y * dx;
    if (Math.abs(dot) < 0.000001) {
        return null; // Paralel
    }

    const t1 = (-v2_y * v1_x + v2_x * v1_y) / dot;
    const t2 = (-v1_x * dy + v1_y * dx) / dot;

    if (t1 >= 0 && t2 >= 0 && t2 <= 1) {
        return t1; // Mengembalikan jarak ray
    }
    return null;
}

/**
 * Kelas Pengelola Fisika Mobil
 */
export class CarPhysics {
    constructor(startX = 0, startY = 0, startTheta = 0) {
        // Status Posisi (Pivot pada as roda belakang)
        this.x = startX;
        this.y = startY;
        this.theta = startTheta; // Radian (0 = menghadap ke +X)

        // Dimensi Mobil (meter) - Sedan standar secara default
        this.wheelbase = 2.6; // Jarak sumbu roda
        this.width = 1.8;
        this.length = 4.4;
        this.rearOverhang = 0.9; // Jarak as roda belakang ke bumper belakang
        this.frontOverhang = 0.9; // Jarak as roda depan ke bumper depan

        // Status Kecepatan & Kemudi
        this.velocity = 0; // m/s
        this.steerAngle = 0; // Radian ban depan

        // Batasan Fisika
        this.maxSteerAngle = 0.65; // ~37 derajat
        this.maxSpeedForward = 4.5; // ~16 km/jam (simulasi parkir lambat)
        this.maxSpeedReverse = -2.5; // ~9 km/jam
        this.accelerationRate = 2.5; // m/s^2
        this.decelerationRate = 4.0; // Pengereman aktif m/s^2
        this.rollingResistance = 0.5; // Hambatan alami m/s^2
        this.engineBrake = 0.8; // Rem mesin jika tidak digas m/s^2
        
        // Kemudi progresif
        this.steerSpeed = 2.2; // Radian/detik setir berputar
        this.steerReturnSpeed = 3.0; // Kecepatan setir kembali ke tengah

        // Transmisi & Status
        this.gear = 'D'; // 'P', 'R', 'N', 'D'
        this.handbrake = false;
        this.isCrashed = false;
        this.damage = 0; // Persentase kerusakan (0 - 100)

        // --- STATUS TRAILER ENGSEL GANDENG ---
        this.hasTrailer = false;
        this.isJackknifed = false;
        this.isJackknifeWarning = false;
        this.trailerX = startX;
        this.trailerY = startY;
        this.trailerTheta = startTheta;

        this.hitchOffset = 0.0;    // Kopel diletakkan tepat di atas poros roda belakang truk (Fifth Wheel)
        this.trailerDrawbar = 6.0; // Jarak engsel kopel ke poros roda belakang trailer
        this.trailerWidth = 2.0;
        this.trailerLength = 8.5;  // Panjang kontainer peti kemas

        // Status Input saat ini
        this.inputs = {
            throttle: false,
            brake: false,
            left: false,
            right: false,
            dragActive: false // Flag untuk kemudi drag mouse/touch
        };
    }

    /**
     * Konfigurasi parameter fisik secara dinamis untuk jenis kendaraan tertentu
     */
    configureVehicleType(type) {
        if (type === 'trailer') {
            this.hasTrailer = true;
            this.wheelbase = 3.8;      // Jarak sumbu roda kepala truk diperlebar (realistis)
            this.width = 2.4;          // Lebar truk kontainer masif
            this.length = 6.0;         // Panjang kepala truk
            this.rearOverhang = 1.0;
            this.frontOverhang = 1.2;
            
            // Batasan Fisika Truk Trailer Berat
            this.maxSteerAngle = 0.55;    // Roda depan truk belok lebih sedikit (~31.5 derajat)
            this.maxSpeedForward = 3.2;   // Manuver lambat terkendali
            this.maxSpeedReverse = -1.8;
            this.accelerationRate = 0.8;  // Lambat karena bobot berat
            this.decelerationRate = 2.2;  // Jarak pengereman lebih panjang
            this.rollingResistance = 0.6;
            this.engineBrake = 1.0;
            this.steerSpeed = 1.0;        // Setir truk berputar lebih lambat (rasio lambat)
            this.steerReturnSpeed = 1.5;
            
            this.hitchOffset = 0.0;       // Fifth wheel tepat di atas as roda belakang
            this.trailerDrawbar = 6.0;    // Jarak kingpin ke poros belakang trailer
            this.trailerWidth = 2.4;      // Lebar kontainer
            this.trailerLength = 8.5;     // Panjang kontainer peti kemas
        } else {
            this.hasTrailer = false;
            this.wheelbase = 2.6;
            this.width = 1.8;
            this.length = 4.4;
            this.rearOverhang = 0.9;
            this.frontOverhang = 0.9;
            
            // Batasan Fisika Sedan Sporty Cepat
            this.maxSteerAngle = 0.65;
            this.maxSpeedForward = 4.5;
            this.maxSpeedReverse = -2.5;
            this.accelerationRate = 2.5;
            this.decelerationRate = 4.0;
            this.rollingResistance = 0.5;
            this.engineBrake = 0.8;
            this.steerSpeed = 2.2;
            this.steerReturnSpeed = 3.0;
        }
    }

    /**
     * Mengembalikan OBB mobil saat ini
     */
    getOBB() {
        return new OBB(
            new Vector2D(this.x, this.y),
            this.width,
            this.length,
            this.theta,
            this.rearOverhang
        );
    }

    /**
     * Mengembalikan OBB trailer saat ini
     */
    getTrailerOBB() {
        return new OBB(
            new Vector2D(this.trailerX, this.trailerY),
            this.trailerWidth,
            this.trailerLength,
            this.trailerTheta,
            2.5 // Bumper belakang trailer berjarak 2.5m di belakang poros roda (Total panjang = 8.5m)
        );
    }

    /**
     * Memperbarui status fisika mobil dalam satuan waktu dt (detik)
     */
    update(dt, obstacles = []) {
        if (this.isCrashed) {
            this.velocity = 0;
            return;
        }

        // 1. Pemrosesan Setir Progresif (Abaikan progress jika dikemudikan lewat mouse/touch drag)
        if (this.inputs.dragActive) {
            // Kontrol drag mouse langsung memperbarui steerAngle, tidak ada modifikasi di sini
        } else if (this.inputs.left) {
            this.steerAngle += this.steerSpeed * dt;
            if (this.steerAngle > this.maxSteerAngle) {
                this.steerAngle = this.maxSteerAngle;
            }
        } else if (this.inputs.right) {
            this.steerAngle -= this.steerSpeed * dt;
            if (this.steerAngle < -this.maxSteerAngle) {
                this.steerAngle = -this.maxSteerAngle;
            }
        } else {
            // Self-Centering (Kembali ke tengah proporsional terhadap kecepatan gerak - Caster Effect asli!)
            const speedFactor = Math.min(1.0, Math.abs(this.velocity) / 1.5);
            const currentReturnSpeed = this.steerReturnSpeed * (0.15 + 0.85 * speedFactor);
            if (this.steerAngle > 0) {
                this.steerAngle -= currentReturnSpeed * dt;
                if (this.steerAngle < 0) this.steerAngle = 0;
            } else if (this.steerAngle < 0) {
                this.steerAngle += currentReturnSpeed * dt;
                if (this.steerAngle > 0) this.steerAngle = 0;
            }
        }

        // 2. Pemrosesan Transmisi Gigi & Kecepatan
        let force = 0;

        if (this.gear === 'P') {
            this.velocity = 0;
            this.handbrake = true;
        } else {
            if (this.gear !== 'N') {
                this.handbrake = false;
            }
        }

        // Rem Tangan / Handbrake menghentikan instan
        if (this.handbrake) {
            if (this.velocity > 0) {
                this.velocity -= this.decelerationRate * 3 * dt;
                if (this.velocity < 0) this.velocity = 0;
            } else if (this.velocity < 0) {
                this.velocity += this.decelerationRate * 3 * dt;
                if (this.velocity > 0) this.velocity = 0;
            }
        } else {
            // Logika pedal gas dan rem kaki berdasarkan gigi transmisi
            if (this.gear === 'D') {
                if (this.inputs.throttle) {
                    force += this.accelerationRate;
                }
                if (this.inputs.brake) {
                    force -= this.decelerationRate;
                }
            } else if (this.gear === 'R') {
                if (this.inputs.throttle) {
                    force -= this.accelerationRate; // Gas di gigi R mempercepat mundur
                }
                if (this.inputs.brake) {
                    force += this.decelerationRate; // Rem memperlambat mundur
                }
            }

            // Hambatan alami (Rolling resistance & Engine brake)
            if (!this.inputs.throttle && this.gear !== 'N') {
                if (this.velocity > 0) {
                    force -= (this.rollingResistance + this.engineBrake);
                } else if (this.velocity < 0) {
                    force += (this.rollingResistance + this.engineBrake);
                }
            } else if (this.gear === 'N' || (this.gear === 'D' && !this.inputs.throttle && !this.inputs.brake)) {
                // Netral hanya mengalami rolling resistance kecil
                if (this.velocity > 0) {
                    force -= this.rollingResistance;
                } else if (this.velocity < 0) {
                    force += this.rollingResistance;
                }
            }

            // Update Kecepatan
            this.velocity += force * dt;

            // Batasi Kecepatan Maksimum
            if (this.velocity > this.maxSpeedForward) this.velocity = this.maxSpeedForward;
            if (this.velocity < this.maxSpeedReverse) this.velocity = this.maxSpeedReverse;

            // Amang henti (jika kecepatan sangat kecil dan tidak ada force, nol-kan)
            if (!this.inputs.throttle && !this.inputs.brake && Math.abs(this.velocity) < 0.05) {
                this.velocity = 0;
            }
        }

        // 3. Simpan posisi lama untuk pemulihan jika tabrakan (Backup)
        const prevX = this.x;
        const prevY = this.y;
        const prevTheta = this.theta;

        const prevTrailerX = this.trailerX;
        const prevTrailerY = this.trailerY;
        const prevTrailerTheta = this.trailerTheta;

        // --- 4. TRUK GANDENG (TRAILER) KINEMATIC UPDATE ---
        let vhx = 0, vhy = 0;
        let dThetaTrailer = 0;
        
        if (this.hasTrailer) {
            // Hitung kecepatan sudut belok truk utama (omega)
            let omega = this.velocity * Math.tan(this.steerAngle) / this.wheelbase;
            
            // Hitung vektor kecepatan engsel kopel (hitch point)
            vhx = this.velocity * Math.cos(this.theta) + omega * this.hitchOffset * Math.sin(this.theta);
            vhy = this.velocity * Math.sin(this.theta) - omega * this.hitchOffset * Math.cos(this.theta);
            
            // Perubahan sudut gandengan berdasarkan constraint non-holonomik
            dThetaTrailer = (-vhx * Math.sin(this.trailerTheta) + vhy * Math.cos(this.trailerTheta)) / this.trailerDrawbar;
            
            // Integrasikan sudut trailer
            this.trailerTheta += dThetaTrailer * dt;
        }

        // 5. Kalkulasi pergerakan nyata kepala truk menggunakan Ackermann Steering
        const turningRadiusRate = Math.tan(this.steerAngle) / this.wheelbase;
        this.theta += this.velocity * turningRadiusRate * dt;

        // Update Koordinat Posisi Kepala Truk
        this.x += this.velocity * Math.cos(this.theta) * dt;
        this.y += this.velocity * Math.sin(this.theta) * dt;

        // Sync posisi koordinat fisik trailer berdasarkan hitch point baru kepala truk
        if (this.hasTrailer) {
            const hx = this.x - this.hitchOffset * Math.cos(this.theta);
            const hy = this.y - this.hitchOffset * Math.sin(this.theta);
            
            this.trailerX = hx - this.trailerDrawbar * Math.cos(this.trailerTheta);
            this.trailerY = hy - this.trailerDrawbar * Math.sin(this.trailerTheta);
        }

        // 6. Cek Kejadian Jackknifing & Batas Mekanis Pengunci (Bisa Recover)
        if (this.hasTrailer) {
            let diffTheta = this.theta - this.trailerTheta;
            // Normalisasi ke rentang [-PI, PI]
            while (diffTheta > Math.PI) diffTheta -= 2 * Math.PI;
            while (diffTheta < -Math.PI) diffTheta += 2 * Math.PI;
            
            const absDiff = Math.abs(diffTheta);
            
            if (absDiff >= 1.31) { // 75 derajat = Batas kunci mekanis jackknife!
                this.isJackknifed = true;
                this.isJackknifeWarning = true;
                
                // Batasi secara mekanik agar trailer tidak bisa tertekuk lebih dari 75 derajat
                this.trailerTheta = this.theta - Math.sign(diffTheta) * 1.31;
                
                // Sinkronisasi ulang posisi fisik trailer dengan sudut ter-clamp
                const hx = this.x - this.hitchOffset * Math.cos(this.theta);
                const hy = this.y - this.hitchOffset * Math.sin(this.theta);
                this.trailerX = hx - this.trailerDrawbar * Math.cos(this.trailerTheta);
                this.trailerY = hy - this.trailerDrawbar * Math.sin(this.trailerTheta);
                
                // Jika sedang melaju mundur (velocity < 0), blokir gerakan mundur (ban slip / mentok)
                // tetapi JANGAN memicu Game Over (isCrashed) agar pemain bisa menyetir maju (D) untuk recover!
                if (this.velocity < 0) {
                    this.velocity = 0;
                }
            } else if (absDiff >= 1.05) { // 60 derajat = warning!
                this.isJackknifed = false;
                this.isJackknifeWarning = true;
            } else {
                this.isJackknifed = false;
                this.isJackknifeWarning = false;
            }
        }

        // 7. Cek Tabrakan Fisik dengan Rintangan
        const currentOBB = this.getOBB();
        const trailerOBB = this.hasTrailer ? this.getTrailerOBB() : null;
        let hit = false;
        
        for (let i = 0; i < obstacles.length; i++) {
            // Cek tabrakan kepala truk
            if (checkCollision(currentOBB, obstacles[i])) {
                hit = true;
                break;
            }
            // Cek tabrakan ekor trailer
            if (this.hasTrailer && checkCollision(trailerOBB, obstacles[i])) {
                hit = true;
                break;
            }
        }

        if (hit) {
            // Kembalikan posisi ke sebelum tabrakan
            this.x = prevX;
            this.y = prevY;
            this.theta = prevTheta;
            
            if (this.hasTrailer) {
                this.trailerX = prevTrailerX;
                this.trailerY = prevTrailerY;
                this.trailerTheta = prevTrailerTheta;
                this.isJackknifeWarning = false; // Reset warning jika memantul kembali
            }
            
            // Konsekuensi tabrakan
            if (Math.abs(this.velocity) > 0.5) {
                this.isCrashed = true;
                this.damage = Math.min(100, this.damage + Math.round(Math.abs(this.velocity) * 20));
            }
            this.velocity = 0;
        }
    }

    /**
     * Membaca jarak dari sensor mobil ke objek-objek rintangan
     * Adaptif: Jika memiliki trailer, sensor belakang diletakkan di ekor trailer!
     * DIOPTIMALKAN: Menggunakan float primitif untuk mencegah pembuangan memori (GC Free)
     */
    readSensors(obstacles = []) {
        const cos = Math.cos(this.theta);
        const sin = Math.sin(this.theta);

        // Posisi lokal sensor mobil relatif terhadap as roda belakang (Gunakan float primitif untuk properti pos/dir)
        const sensorsLocal = [
            // Depan: Tengah, Kiri, Kanan (Selalu di kepala truk)
            { px: this.wheelbase + this.frontOverhang, py: 0, dx: 1, dy: 0, maxDist: 4, type: 'tractor' },
            { px: this.wheelbase + this.frontOverhang, py: this.width / 2, dx: 0.866, dy: 0.5, maxDist: 3, type: 'tractor' }, // 30 derajat ke kiri
            { px: this.wheelbase + this.frontOverhang, py: -this.width / 2, dx: 0.866, dy: -0.5, maxDist: 3, type: 'tractor' }, // 30 derajat ke kanan
            
            // Belakang: Tengah, Kiri, Kanan (Pindah ke ekor trailer jika gandengan aktif!)
            { px: -this.rearOverhang, py: 0, dx: -1, dy: 0, maxDist: 4, type: 'rear' },
            { px: -this.rearOverhang, py: this.width / 2, dx: -0.866, dy: 0.5, maxDist: 3, type: 'rear' },
            { px: -this.rearOverhang, py: -this.width / 2, dx: -0.866, dy: -0.5, maxDist: 3, type: 'rear' }
        ];

        return sensorsLocal.map(s => {
            let originGlobalX, originGlobalY;
            let dirGlobalX, dirGlobalY;
            
            if (this.hasTrailer && s.type === 'rear') {
                // SENSOR BELAKANG PINDAH KE EKOR GANDENGAN TRAILER
                const cosTr = Math.cos(this.trailerTheta);
                const sinTr = Math.sin(this.trailerTheta);
                const rearDist = 2.5; // Jarak as belakang trailer ke bumper belakang
                
                const localX = -rearDist;
                const localY = s.py;
                
                originGlobalX = this.trailerX + localX * cosTr - localY * sinTr;
                originGlobalY = this.trailerY + localX * sinTr + localY * cosTr;
                
                dirGlobalX = s.dx * cosTr - s.dy * sinTr;
                dirGlobalY = s.dx * sinTr + s.dy * cosTr;
            } else {
                // Sensor tractor depan atau belakang sedan standar
                originGlobalX = this.x + s.px * cos - s.py * sin;
                originGlobalY = this.y + s.px * sin + s.py * cos;
                
                dirGlobalX = s.dx * cos - s.dy * sin;
                dirGlobalY = s.dx * sin + s.dy * cos;
            }

            let minDist = s.maxDist;

            // Uji perpotongan ray sensor terhadap seluruh segmen garis rintangan (GC Free)
            obstacles.forEach(obs => {
                const verts = obs.vertices; // 4 Vertices OBB
                for (let i = 0; i < 4; i++) {
                    const p1 = verts[i];
                    const p2 = verts[(i + 1) % 4];
                    const dist = getRayIntersectionScalar(originGlobalX, originGlobalY, dirGlobalX, dirGlobalY, p1.x, p1.y, p2.x, p2.y);
                    if (dist !== null && dist < minDist) {
                        minDist = dist;
                    }
                }
            });

            return {
                origin: new Vector2D(originGlobalX, originGlobalY),
                direction: new Vector2D(dirGlobalX, dirGlobalY),
                distance: minDist,
                maxDistance: s.maxDist
            };
        });
    }

    /**
     * Memulihkan mobil setelah tabrakan
     */
    reset(startX, startY, startTheta) {
        this.x = startX;
        this.y = startY;
        this.theta = startTheta;
        this.velocity = 0;
        this.steerAngle = 0;
        this.gear = 'D';
        this.handbrake = false;
        this.isCrashed = false;
        this.damage = 0;
        this.inputs = {
            throttle: false,
            brake: false,
            left: false,
            right: false,
            dragActive: false
        };

        // Reset trailer state
        this.isJackknifed = false;
        this.isJackknifeWarning = false;
        if (this.hasTrailer) {
            this.trailerTheta = startTheta;
            this.trailerX = startX - this.hitchOffset * Math.cos(startTheta) - this.trailerDrawbar * Math.cos(startTheta);
            this.trailerY = startY - this.hitchOffset * Math.sin(startTheta) - this.trailerDrawbar * Math.sin(startTheta);
        }
    }
}

