/**
 * sound.js
 * Modul Sintesis Suara Dinamis untuk Game Simulasi Nyetir.
 * Menggunakan Web Audio API untuk menghasilkan audio prosedural secara langsung.
 */

export class CarSound {
    constructor() {
        this.ctx = null;
        this.isInitialized = false;

        // Node Mesin (Engine)
        this.engineOsc1 = null;
        this.engineOsc2 = null;
        this.engineGain = null;
        this.engineFilter = null;

        // Node Sensor Parkir & Mundur
        this.sensorOsc = null;
        this.sensorGain = null;
        
        // Status Suara Mundur (Reverse Gear)
        this.reverseBeepTimer = 0;
        this.reverseBeepInterval = 1.0; // Detik

        // Status Suara Sensor Parkir
        this.beepTimer = 0;
        this.isContinuousBeep = false;

        // Volume Master
        this.masterVolume = 0.5;
    }

    /**
     * Inisialisasi Audio Context setelah interaksi pertama pengguna (klik layar)
     */
    init() {
        if (this.isInitialized) return;

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();
            
            this.setupEngine();
            this.setupSensor();

            this.isInitialized = true;
            console.log("Web Audio API berhasil diinisialisasi.");
        } catch (e) {
            console.error("Gagal menginisialisasi Web Audio API:", e);
        }
    }

    /**
     * Set up osilator deru mesin mobil
     */
    setupEngine() {
        // Filter lowpass untuk melembutkan suara dan membuatnya bergumam hangat seperti knalpot
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.setValueAtTime(120, this.ctx.currentTime);
        this.engineFilter.Q.setValueAtTime(1.0, this.ctx.currentTime);

        // Osilator 1: Nada dasar knalpot (Sawtooth)
        this.engineOsc1 = this.ctx.createOscillator();
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc1.frequency.setValueAtTime(45, this.ctx.currentTime);

        // Osilator 2: Sub-bass getaran kabin (Triangle)
        this.engineOsc2 = this.ctx.createOscillator();
        this.engineOsc2.type = 'triangle';
        this.engineOsc2.frequency.setValueAtTime(22.5, this.ctx.currentTime);

        // Gain Kontrol Volume Mesin
        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.setValueAtTime(0.12 * this.masterVolume, this.ctx.currentTime);

        // Hubungkan modul: Osc -> Gain -> Filter -> Speaker (Destination)
        this.engineOsc1.connect(this.engineGain);
        this.engineOsc2.connect(this.engineGain);
        this.engineGain.connect(this.engineFilter);
        this.engineFilter.connect(this.ctx.destination);

        // Jalankan osilator mesin
        this.engineOsc1.start(0);
        this.engineOsc2.start(0);
    }

    /**
     * Set up osilator suara bip sensor parkir
     */
    setupSensor() {
        this.sensorOsc = this.ctx.createOscillator();
        this.sensorOsc.type = 'sine';
        this.sensorOsc.frequency.setValueAtTime(2000, this.ctx.currentTime); // 2kHz suara beeper parkir asli

        this.sensorGain = this.ctx.createGain();
        this.sensorGain.gain.setValueAtTime(0, this.ctx.currentTime); // Mulai dari sunyi

        this.sensorOsc.connect(this.sensorGain);
        this.sensorGain.connect(this.ctx.destination);
        this.sensorOsc.start(0);
    }

    /**
     * Mengatur volume keseluruhan game (0.0 sampai 1.0)
     */
    setVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        if (this.isInitialized && this.engineGain) {
            this.engineGain.gain.setValueAtTime(0.12 * this.masterVolume, this.ctx.currentTime);
        }
    }

    /**
     * Membunyikan suara tabrakan benturan rendah (Thud)
     */
    playCollisionSound() {
        if (!this.isInitialized) return;

        const now = this.ctx.currentTime;

        // Buat osilator dampak instan
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        // Deselerasi pitch cepat
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.5);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, now);

        gain.gain.setValueAtTime(0.6 * this.masterVolume, now);
        // Decay volume cepat
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.65);
    }

    /**
     * Menembakkan sebuah bip tunggal berdurasi pendek
     */
    triggerSingleBeep(frequency, duration) {
        if (!this.isInitialized) return;

        const now = this.ctx.currentTime;
        this.sensorOsc.frequency.setValueAtTime(frequency, now);
        this.sensorGain.gain.cancelScheduledValues(now);
        this.sensorGain.gain.setValueAtTime(0.2 * this.masterVolume, now);
        // Matikan setelah durasi tertentu dengan decay halus
        this.sensorGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    }

    /**
     * Diupdate setiap frame di game loop utama
     */
    update(dt, velocity, gear, minSensorDist) {
        if (!this.isInitialized) return;

        // Pastikan AudioContext resume (kadang tertidur oleh kebijakan browser)
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const now = this.ctx.currentTime;

        // 1. DINAMIKA DERU MESIN (Engine Sound Pitch)
        // Hitung persentase RPM tiruan berdasarkan kecepatan mobil
        const maxSpeed = 4.5;
        const absVel = Math.abs(velocity);
        const speedRatio = absVel / maxSpeed;

        // Pitch naik sebanding kecepatan (nada dasar 45Hz -> 100Hz)
        const baseFreq1 = 45 + speedRatio * 55;
        const baseFreq2 = 22.5 + speedRatio * 27.5;

        // Lakukan perataan frekuensi agar transisi tidak kasar
        this.engineOsc1.frequency.setTargetAtTime(baseFreq1, now, 0.1);
        this.engineOsc2.frequency.setTargetAtTime(baseFreq2, now, 0.1);

        // Sedikit getaran modulasi volume mesin (LFO tiruan) agar terdengar "kasar" seperti silinder piston asli
        const engineVol = (0.09 + Math.sin(now * 30) * 0.03) * this.masterVolume;
        this.engineGain.gain.setTargetAtTime(engineVol, now, 0.05);

        // 2. SUARA MUNDUR (Reverse Warning Beep)
        if (gear === 'R') {
            this.reverseBeepTimer += dt;
            if (this.reverseBeepTimer >= this.reverseBeepInterval) {
                // Bip bernada sedang (900Hz) setiap 1.2 detik saat mundur
                this.triggerSingleBeep(900, 0.2);
                this.reverseBeepTimer = 0;
            }
        } else {
            this.reverseBeepTimer = 0;
        }

        // 3. SUARA SENSOR PARKIR (Proximity Radar Beep)
        if (minSensorDist < 2.0 && gear !== 'P') {
            // Skala interval beep berdasarkan jarak
            // Jika sangat dekat (< 0.25 meter), bunyikan terus-menerus
            if (minSensorDist < 0.25) {
                this.sensorOsc.frequency.setValueAtTime(2000, now);
                this.sensorGain.gain.setTargetAtTime(0.22 * this.masterVolume, now, 0.02);
                this.isContinuousBeep = true;
            } else {
                if (this.isContinuousBeep) {
                    // Reset dari continuous ke interval
                    this.sensorGain.gain.setValueAtTime(0, now);
                    this.isContinuousBeep = false;
                }

                // Kalkulasi interval: makin dekat, makin rapat jedanya
                // Jarak 2.0m -> jeda 0.8 detik
                // Jarak 0.3m -> jeda 0.08 detik
                const distRatio = (minSensorDist - 0.25) / (2.0 - 0.25); // 0 sampai 1
                const interval = 0.08 + distRatio * 0.72; // Rentang jeda: 0.08s - 0.8s

                this.beepTimer += dt;
                if (this.beepTimer >= interval) {
                    // Beep radar parkir (2000Hz) selama 0.06 detik
                    this.triggerSingleBeep(2000, 0.06);
                    this.beepTimer = 0;
                }
            }
        } else {
            // Matikan suara beeper jika jauh dari objek
            if (this.isContinuousBeep) {
                this.sensorGain.gain.setTargetAtTime(0, now, 0.02);
                this.isContinuousBeep = false;
            }
            this.beepTimer = 0;
        }
    }

    /**
     * Mematikan semua getaran suara saat game disetop atau reset
     */
    stop() {
        if (!this.isInitialized) return;
        const now = this.ctx.currentTime;
        this.sensorGain.gain.setValueAtTime(0, now);
        this.isContinuousBeep = false;
    }
}
