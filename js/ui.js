/**
 * ui.js
 * Modul Pengelola Dasbor Antarmuka Pengguna (DOM HUD & Modals)
 */

export class UIManager {
    constructor() {
        this.onResetLevel = null;
        this.onLevelSelect = null;
        this.onModalAction = null;
        this.onVehicleSelect = null; // Callback perpindahan tipe mobil
        
        // Sensor Mapping Names
        this.sensorNames = [
            "Depan Tengah",
            "Depan Kiri (Samping)",
            "Depan Kanan (Samping)",
            "Belakang Tengah",
            "Belakang Kiri (Samping)",
            "Belakang Kanan (Samping)"
        ];
    }

    init() {
        // Hubungkan tombol reset HUD
        document.getElementById('btn-reset').addEventListener('click', () => {
            if (this.onResetLevel) this.onResetLevel();
        });

        // Hubungkan tombol pilihan level di sidebar
        const lvlButtons = document.querySelectorAll('.btn-level');
        lvlButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                lvlButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const level = parseInt(btn.getAttribute('data-level'));
                if (this.onLevelSelect) this.onLevelSelect(level);
            });
        });

        // Hubungkan tombol Pilihan Kendaraan di sidebar
        const vehButtons = document.querySelectorAll('.btn-vehicle');
        vehButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                vehButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const vehicleType = btn.getAttribute('data-vehicle');
                if (this.onVehicleSelect) this.onVehicleSelect(vehicleType);
            });
        });

        // Hubungkan tombol aksi pada modal pop-up
        document.getElementById('modal-btn-action').addEventListener('click', () => {
            if (this.onModalAction) this.onModalAction();
        });
    }

    updateDashboard(physics, sensors) {
        if (!physics) return;

        // 1. Digital Speedometer (KM/H)
        const kmh = Math.round(Math.abs(physics.velocity) * 3.6);
        document.getElementById('speed-number').textContent = kmh;

        // 2. Lampu Rem Tangan / Parkir
        const hbLight = document.getElementById('handbrake-light');
        if (physics.handbrake || physics.gear === 'P') {
            hbLight.classList.add('active');
            hbLight.textContent = "PARK / HANDBRAKE ACTIVE";
        } else {
            hbLight.classList.remove('active');
            hbLight.textContent = "HANDBRAKE OFF";
        }

        // 3. Kemudi Roda Setir visual di dasbor
        const maxSteerDeg = 380;
        const steerRatio = physics.steerAngle / physics.maxSteerAngle; // -1 to 1
        const rotDeg = steerRatio * maxSteerDeg;
        document.getElementById('steering-wheel-svg').style.transform = `rotate(${-rotDeg}deg)`;

        // 4. Bar & Nilai Kerusakan (Damage Bar)
        const dmgFill = document.getElementById('damage-bar-fill');
        const dmgText = document.getElementById('damage-text');
        dmgFill.style.width = `${physics.damage}%`;
        dmgText.textContent = `${physics.damage}%`;
        
        if (physics.damage < 30) {
            dmgFill.style.backgroundColor = 'var(--accent-green)';
        } else if (physics.damage < 70) {
            dmgFill.style.backgroundColor = 'var(--accent-yellow)';
        } else {
            dmgFill.style.backgroundColor = 'var(--accent-red)';
        }

        // --- HUD PERINGATAN JACKKNIFE GANDENGAN (BARU) ---
        const jackknifeHud = document.getElementById('jackknife-warning-hud');
        if (physics.hasTrailer && physics.isJackknifeWarning && !physics.isCrashed) {
            jackknifeHud.classList.remove('hidden');
        } else {
            jackknifeHud.classList.add('hidden');
        }

        // 5. Radar Sensor Parkir (Visualisasi garis SVG)
        const sensorIDs = [
            'sensor-f-c', 'sensor-f-l', 'sensor-f-r',
            'sensor-b-c', 'sensor-b-l', 'sensor-b-r'
        ];

        sensors.forEach((s, i) => {
            const path = document.getElementById(sensorIDs[i]);
            if (!path) return;

            // Lewati pembaruan jika sensor ini sedang dalam sorotan tabrakan keras (merah kedip)
            if (path.classList.contains('sensor-crash-highlight')) {
                return;
            }

            const d = s.distance;
            
            if (d >= s.maxDistance) {
                path.style.stroke = 'var(--panel-border)';
                path.style.filter = 'none';
                path.classList.remove('sensor-warning');
            } else {
                path.classList.add('sensor-warning');
                if (d < 0.35) {
                    path.style.stroke = 'var(--accent-red)';
                    path.style.filter = 'drop-shadow(0 0 5px var(--accent-red))';
                } else if (d < 1.0) {
                    path.style.stroke = 'var(--accent-yellow)';
                    path.style.filter = 'drop-shadow(0 0 5px var(--accent-yellow))';
                } else {
                    path.style.stroke = 'var(--accent-green)';
                    path.style.filter = 'drop-shadow(0 0 5px var(--accent-green))';
                }
            }
        });

        // 6. Roda Depan Visual SVG
        const steerDegWheel = steerRatio * 35; // Maks 35 derajat
        document.getElementById('front-wheel-l-svg').style.transform = `rotate(${-steerDegWheel}deg)`;
        document.getElementById('front-wheel-r-svg').style.transform = `rotate(${-steerDegWheel}deg)`;
        document.getElementById('front-wheel-l-svg').style.transformOrigin = '30px 53px';
        document.getElementById('front-wheel-r-svg').style.transformOrigin = '71px 53px';
    }

    updateGearUI(gear) {
        const gearButtons = document.querySelectorAll('.btn-gear');
        gearButtons.forEach(btn => {
            if (btn.getAttribute('data-gear') === gear) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        const largeIndicator = document.getElementById('gear-indicator-large');
        largeIndicator.textContent = gear;
    }

    updateLevelTitle(title) {
        document.getElementById('level-title').textContent = title;
    }

    showWinScreen(currentLevel, maxLevel, onNextLevel, onRestart) {
        this.clearCrashHighlights();
        const modal = document.getElementById('game-modal');
        document.getElementById('modal-title').textContent = "Parkir Sempurna!";
        
        let msg = "Hebat! Anda berhasil memarkir mobil dengan aman dan presisi.";
        if (currentLevel < maxLevel) {
            msg += " Klik tombol di bawah untuk melanjutkan ke tantangan berikutnya.";
            document.getElementById('modal-btn-action').textContent = "LANJUT LEVEL BERIKUTNYA";
            document.getElementById('modal-btn-action').onclick = () => {
                modal.classList.add('hidden');
                onNextLevel();
            };
        } else {
            msg = "Selamat! Anda telah menyelesaikan seluruh simulasi parkir dengan sukses. Anda adalah Pengemudi Profesional!";
            document.getElementById('modal-btn-action').textContent = "MAIN LAGI DARI LEVEL 1";
            document.getElementById('modal-btn-action').onclick = () => {
                modal.classList.add('hidden');
                onRestart();
            };
        }

        document.getElementById('modal-message').innerHTML = msg;
        modal.classList.remove('hidden');
    }

    showCrashScreen(damage, crashSensorId, onReset, isJackknifed = false) {
        const modal = document.getElementById('game-modal');
        document.getElementById('modal-title').textContent = "KECELAKAAN! (CRASH)";
        
        let msg = "";
        if (isJackknifed) {
            // Teks khusus jika kecelakaan disebabkan jackknife
            msg = `Truk Anda mengalami <strong style="color:var(--accent-red); text-transform:uppercase;">JACKKNIFE</strong>!<br>Kepala truk dan gandengan melipat terlalu tajam (lebih dari 75°).<br>Silakan luruskan kembali kemudi Anda.`;
        } else {
            // Pancing nama bersahabat dari indeks sensor terdekat
            const crashSideName = this.sensorNames[crashSensorId] || "Badan Mobil";
            msg = `Mobil Anda membentur rintangan terlalu keras di bagian <strong style="color:var(--accent); text-transform:uppercase;">${crashSideName}</strong>!<br>Tingkat Kerusakan Total: <strong style="color:var(--accent-red);">${damage}%</strong>.`;
        }
        
        document.getElementById('modal-message').innerHTML = msg;
        
        document.getElementById('modal-btn-action').textContent = "COBA LAGI (R)";
        document.getElementById('modal-btn-action').onclick = () => {
            this.hideModal();
            onReset();
        };

        // --- SOROT SENSOR SVG DI RADAR DASBOR (Abaikan jika Jackknifed karena tidak ada sensor spesifik yang menabrak rintangan) ---
        this.clearCrashHighlights();
        if (!isJackknifed) {
            const sensorIDs = [
                'sensor-f-c', 'sensor-f-l', 'sensor-f-r',
                'sensor-b-c', 'sensor-b-l', 'sensor-b-r'
            ];
            const path = document.getElementById(sensorIDs[crashSensorId]);
            if (path) {
                path.classList.add('sensor-crash-highlight');
                path.style.stroke = 'var(--accent-red)';
                path.style.filter = 'drop-shadow(0 0 12px var(--accent-red))';
            }
        }

        modal.classList.remove('hidden');
    }

    hideModal() {
        document.getElementById('game-modal').classList.add('hidden');
        this.clearCrashHighlights();
        document.getElementById('jackknife-warning-hud').classList.add('hidden');
    }

    clearCrashHighlights() {
        const sensorIDs = [
            'sensor-f-c', 'sensor-f-l', 'sensor-f-r',
            'sensor-b-c', 'sensor-b-l', 'sensor-b-r'
        ];
        sensorIDs.forEach(id => {
            const path = document.getElementById(id);
            if (path) {
                path.classList.remove('sensor-crash-highlight');
                path.style.stroke = 'var(--panel-border)';
                path.style.filter = 'none';
            }
        });
    }
}
