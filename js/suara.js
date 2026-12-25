/**
 * sound.js
 * Sintesis Audio Otomotif Prosedural (Web Audio API):
 * - Mesin Multi-Harmonic sesuai RPM & Beban Gas (Sport V8 / Sedan I4 / Diesel Truk)
 * - Efek Mekanikal Asli: Shift Clunk, Handbrake Ratchet, Relay Sein Tik-Tok,
 *   Sensor Parkir Radar, Cone Roboh, Kanstin Thump, dan Gesekan Bodi
 */

export class CarSound {
    constructor() {
        this.ctx = null;
        this.isInitialized = false;
        this.muted = false;
        this.masterVolume = 0.45;
        this.vehicleType = 'sport';

        this.masterGain = null;
        this.osc1 = null;
        this.osc2 = null;
        this.osc3 = null;
        this.engineGain = null;
        this.engineFilter = null;

        this.sensorOsc = null;
        this.sensorGain = null;

        this.beepTimer = 0;
        this.reverseBeepTimer = 0;
        this.isContinuousBeep = false;
        this._lastBlinkState = false;
    }

    init() {
        if (this.isInitialized) {
            if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
            return;
        }
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;
            this.masterGain.connect(this.ctx.destination);

            this._setupEngine();
            this._setupSensor();
            this._setupJalan();
            this.isInitialized = true;
        } catch (e) {
            console.warn('Web Audio API unavailable:', e);
        }
    }

    _setupEngine() {
        const now = this.ctx.currentTime;
        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.setValueAtTime(160, now);
        this.engineFilter.Q.setValueAtTime(1.8, now);

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.setValueAtTime(0.11, now);

        // 3 harmonik untuk karakter mesin yang jauh lebih kaya dan hangat
        this.osc1 = this.ctx.createOscillator();
        this.osc1.type = 'sawtooth';
        this.osc1.frequency.setValueAtTime(52, now);

        this.osc2 = this.ctx.createOscillator();
        this.osc2.type = 'triangle';
        this.osc2.frequency.setValueAtTime(26, now);

        this.osc3 = this.ctx.createOscillator();
        this.osc3.type = 'sawtooth';
        this.osc3.frequency.setValueAtTime(104, now);

        const g3 = this.ctx.createGain();
        g3.gain.value = 0.28;

        this.osc1.connect(this.engineGain);
        this.osc2.connect(this.engineGain);
        this.osc3.connect(g3);
        g3.connect(this.engineGain);

        this.engineGain.connect(this.engineFilter);
        this.engineFilter.connect(this.masterGain);

        this.osc1.start(0);
        this.osc2.start(0);
        this.osc3.start(0);
    }

    _setupSensor() {
        const now = this.ctx.currentTime;
        this.sensorOsc = this.ctx.createOscillator();
        this.sensorOsc.type = 'sine';
        this.sensorOsc.frequency.setValueAtTime(1850, now);

        this.sensorGain = this.ctx.createGain();
        this.sensorGain.gain.setValueAtTime(0, now);

        this.sensorOsc.connect(this.sensorGain);
        this.sensorGain.connect(this.masterGain);
        this.sensorOsc.start(0);
    }

    // desis ban di jalan, decit ban yang meluncur, dan klakson dua nada
    _setupJalan() {
        const c = this.ctx, n = c.sampleRate * 2, B = c.createBuffer(1, n, c.sampleRate), d = B.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const sumber = c.createBufferSource(); sumber.buffer = B; sumber.loop = true;
        const jalur = (jenis, f, q) => { const s = c.createBiquadFilter(), g = c.createGain(); s.type = jenis; s.frequency.value = f; s.Q.value = q; g.gain.value = 0; sumber.connect(s); s.connect(g); g.connect(this.masterGain); return { s, g }; };
        this.desis = jalur('lowpass', 500, .5); this.decit = jalur('bandpass', 950, 9); this.decit2 = jalur('bandpass', 1430, 12); sumber.start(0); this.udara = jalur('highpass', 2600, .4);
        this.klakson = c.createGain(); this.klakson.gain.value = 0; const saring = c.createBiquadFilter(); saring.type = 'lowpass'; saring.frequency.value = 2400; this.klakson.connect(saring); saring.connect(this.masterGain);
        for (const f of [415, 523]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(this.klakson); o.start(0); }
    }
    // lunak 0 sampai 1 = ban di rumput atau tanah: gemerisik yang lebih rendah dan sedikit lebih keras, tanpa decit
    jalan(laju, selip, lunak = 0) {
        if (!this.isInitialized) return; const now = this.ctx.currentTime, d = Math.min(1, Math.max(0, selip - .6) / 3) * (1 - lunak), g = lunak * Math.min(1, Math.max(0, selip - .6) / 3);
        this.desis.g.gain.setTargetAtTime(Math.min(.16 + .05 * lunak, laju * .007 * (1 + .8 * lunak) + g * .1), now, .1); this.desis.s.frequency.setTargetAtTime((260 + laju * 45) * (1 - .3 * lunak) + g * 300, now, .1);
        this.decit.g.gain.setTargetAtTime(d * .5, now, .05); this.decit2.g.gain.setTargetAtTime(d * .3, now, .05); this.decit.s.frequency.setTargetAtTime(820 + d * 260, now, .08);
    }
    // rem angin truk: desis pendek waktu tekanannya dibuang
    angin(kuat) { if (this.isInitialized) this.udara.g.gain.setTargetAtTime(Math.min(.22, kuat * .09), this.ctx.currentTime, kuat > .2 ? .015 : .09); }
    // mesin lawan balapan yang paling dekat: dengung yang makin pelan menurut jaraknya
    lawan(jarak, rpm = 800) {
        if (!this.isInitialized) return; const now = this.ctx.currentTime; if (!this.mesinLawan) { if (jarak > 60) return; const o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(this.masterGain); o.start(); this.mesinLawan = { o, f, g }; }
        const { o, f, g } = this.mesinLawan, q = Math.min(1, Math.max(0, (rpm - 800) / 5200)); o.frequency.setTargetAtTime(46 + q * 88, now, .08); f.frequency.setTargetAtTime(260 + q * 620, now, .1); g.gain.setTargetAtTime(jarak > 60 ? 0 : .16 / (1 + (jarak / 7) ** 2), now, .08);
    }
    klaksonkan(nyala) { if (this.isInitialized) this.klakson.gain.setTargetAtTime(nyala ? .13 : 0, this.ctx.currentTime, .012); }

    setVehicleType(type) {
        this.vehicleType = type;
    }

    setMuted(muted) {
        this.muted = muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
        }
    }

    playGearShift() {
        if (!this.isInitialized || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.065);
        g.gain.setValueAtTime(0.28, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    playTurnSignalTick(isOn) {
        if (!this.isInitialized || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(isOn ? 1150 : 880, now);
        g.gain.setValueAtTime(0.055, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.022);
    }

    // rem tangan: ditarik = gigi pengunci tuasnya berbunyi beruntun, dilepas = satu ketukan rendah
    tuas(ditarik) {
        if (!this.isInitialized || this.muted) return; const c = this.ctx, kini = c.currentTime;
        for (let n = 0; n < (ditarik ? 6 : 1); n++) { const t = kini + n * .03, o = c.createOscillator(), g = c.createGain(); o.type = ditarik ? 'square' : 'triangle'; o.frequency.setValueAtTime(ditarik ? 1500 + n * 90 : 210, t); o.frequency.exponentialRampToValueAtTime(ditarik ? 420 : 80, t + (ditarik ? .012 : .06)); g.gain.setValueAtTime(ditarik ? .07 : .26, t); g.gain.exponentialRampToValueAtTime(.001, t + (ditarik ? .016 : .07)); o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + .08); }
    }

    playConeKnock() {
        if (!this.isInitialized || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.2);
    }

    playCurbBump() {
        if (!this.isInitialized || this.muted) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(115, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
        g.gain.setValueAtTime(0.42, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.22);
    }

    playCollisionSound(severity = 'scrape') {
        if (!this.isInitialized || this.muted) return;
        const now = this.ctx.currentTime;
        const dur = severity === 'crash' ? 0.55 : 0.24;

        // Impact thud
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const flt = this.ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(severity === 'crash' ? 120 : 165, now);
        osc.frequency.exponentialRampToValueAtTime(24, now + dur);

        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(severity === 'crash' ? 320 : 480, now);

        g.gain.setValueAtTime(severity === 'crash' ? 0.65 : 0.32, now);
        g.gain.exponentialRampToValueAtTime(0.005, now + dur);

        osc.connect(flt);
        flt.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + dur + 0.02);
    }

    triggerSingleBeep(freq, duration, vol = 0.14) {
        if (!this.isInitialized || this.muted) return;
        const now = this.ctx.currentTime;
        this.sensorOsc.frequency.setValueAtTime(freq, now);
        this.sensorGain.gain.cancelScheduledValues(now);
        this.sensorGain.gain.setValueAtTime(vol, now);
        this.sensorGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    }

    update(dt, physics, minSensorDist) {
        if (!this.isInitialized || !physics) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const now = this.ctx.currentTime;

        // 1. Mesin Dinamis sesuai RPM, Beban Throttle & Jenis Kendaraan
        const rpmRatio = Math.max(0, Math.min(1, (physics.rpm - physics.idleRpm) / Math.max(1000, physics.maxRpm - physics.idleRpm)));
        const isTruck = this.vehicleType === 'trailer';
        const isSport = this.vehicleType === 'sport';

        const baseMin = isTruck ? 30 : (isSport ? 48 : 42);
        const baseSpan = isTruck ? 45 : (isSport ? 115 : 85);
        const f1 = baseMin + rpmRatio * baseSpan;

        this.osc1.frequency.setTargetAtTime(f1, now, 0.08);
        this.osc2.frequency.setTargetAtTime(f1 * 0.5, now, 0.08);
        this.osc3.frequency.setTargetAtTime(f1 * (isSport ? 1.5 : 2.0), now, 0.08);

        const cutoff = (isTruck ? 120 : 150) + rpmRatio * (isSport ? 520 : 340) + physics.throttleAmount * 180;
        this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.07);

        const vol = physics.isCrashed ? 0.001 : (0.075 + physics.throttleAmount * 0.065 + rpmRatio * 0.04);
        this.engineGain.gain.setTargetAtTime(vol, now, 0.06);

        // 2. Suara Relay Sein Tik-Tok Asli!
        if (physics.leftSignal || physics.rightSignal || physics.hazard) {
            if (physics.signalBlinkOn !== this._lastBlinkState) {
                this._lastBlinkState = physics.signalBlinkOn;
                this.playTurnSignalTick(physics.signalBlinkOn);
            }
        } else {
            this._lastBlinkState = false;
        }

        // 3. Truck Reverse Alarm (khusus truk trailer saat gigi R!)
        if (physics.gear === 'R' && isTruck) {
            this.reverseBeepTimer += dt;
            if (this.reverseBeepTimer >= 0.85) {
                this.triggerSingleBeep(1050, 0.22, 0.12);
                this.reverseBeepTimer = 0;
            }
        } else {
            this.reverseBeepTimer = 0;
        }

        // 4. Proximity Parking Sensor Beep (aktif di D/R jika jarak < 1.8m)
        if (minSensorDist < 1.8 && (physics.gear === 'R' || physics.gear === 'D') && !physics.isCrashed) {
            if (minSensorDist < 0.30) {
                this.sensorOsc.frequency.setValueAtTime(1950, now);
                this.sensorGain.gain.setTargetAtTime(0.14, now, 0.02);
                this.isContinuousBeep = true;
            } else {
                if (this.isContinuousBeep) {
                    this.sensorGain.gain.setValueAtTime(0, now);
                    this.isContinuousBeep = false;
                }
                const ratio = (minSensorDist - 0.30) / (1.8 - 0.30);
                const interval = 0.09 + ratio * 0.62;
                this.beepTimer += dt;
                if (this.beepTimer >= interval) {
                    this.triggerSingleBeep(1950, 0.055, 0.11);
                    this.beepTimer = 0;
                }
            }
        } else {
            if (this.isContinuousBeep) {
                this.sensorGain.gain.setTargetAtTime(0, now, 0.03);
                this.isContinuousBeep = false;
            }
            this.beepTimer = 0;
        }
    }

    stop() {
        if (!this.isInitialized) return;
        const now = this.ctx.currentTime;
        this.sensorGain.gain.setValueAtTime(0, now);
        this.isContinuousBeep = false;
        this.jalan(0, 0); this.angin(0); this.klaksonkan(false); if (this.mesinLawan) this.lawan(1e9);
    }
}
