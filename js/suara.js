/**
 * suara.js
 * Mesin Audio Otomotif Hibrida (Rekaman Nyata + Sintesis Prosedural Web Audio API):
 * - Lapisan mesin diesel nyata (diam / sedang / gas) dari rekaman Ertiga Diesel
 *   yang di-loop bebas-klik dengan padding periodik (aset/suara/*.mp3)
 * - Profil suara Suzuki Ertiga Diesel (mpv) & Truk Trailer Diesel Berat (trailer)
 * - Decit ban nyata (decit.mp3) dari rekaman ban ngepot, disusun alat/decit.py
 * - Tabrakan, senggolan, dan ban naik kanstin nyata (benturan.mp3) dari badan mobil yang dipukul, disusun alat/benturan.py
 * - Rem tangan dan tuas gigi nyata, di berkas yang sama. Potongan yang belum dipakai ada di aset/suara/simpan/
 * - Suara interior kabin nyata (kabin.mp3) dari rekaman GoPro yang adaptif terhadap kamera
 * - Sub-harmonik diesel, spool turbo + lift-off sigh, torque-cut perpindahan gigi,
 *   gema beton basemen (ConvolverNode), dan fallback prosedural otomatis bila sampel gagal dimuat
 * - Efek Mekanikal Asli: Shift Clunk, Handbrake Ratchet, Relay Sein Tik-Tok,
 *   Sensor Parkir Radar, Rem Angin Truk, Klakson, Cone Roboh, Kanstin Thump, Tabrakan
 */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
};

const KERAS_DECIT = 0.32; // sedikit lebih keras dari decit buatan yang digantikan

export class CarSound {
    constructor() {
        this.ctx = null;
        this.isInitialized = false;
        this.isCrashed = false;
        this.muted = false;
        this.masterVolume = 0.52;
        this.vehicleType = 'mpv';
        this.cameraMode = 'belakang';
        this.basementAmount = 0;

        this._stopped = false;
        this.samplesReady = false;
        this.samplesLoading = false;
        this.sampleSources = null;
        this.sampleGains = null;
        this.sampleMeta = null;

        this.masterGain = null;
        this.limiter = null;

        // Engine graph nodes
        this.engineMix = null;
        this.dieselBodyEQ = null;
        this.loadFilter = null;
        this.engineResEQ = null;
        this.cabinFilter = null;
        this.engineMasterGain = null;
        this.engineFilter = null; // compatibility alias -> loadFilter
        this.engineGain = null;   // compatibility alias -> subGain

        // Sub-harmonic / fallback oscillators
        this.osc1 = null;
        this.osc2 = null;
        this.osc3 = null;
        this.subFilter = null;
        this.subGain = null;

        // Turbocharger spool & sigh
        this.turboOsc = null;
        this.turboNoise = null;
        this.turboFilter = null;
        this.turboGain = null;
        this.noiseBuffer = null;

        // Real cabin interior layer
        this.kabinSource = null;
        this.kabinFilter = null;
        this.kabinGain = null;

        // Basement concrete reverb
        this.basementSend = null;
        this.basementGain = null;

        // Sensor & timers
        this.sensorOsc = null;
        this.sensorGain = null;
        this.beepTimer = 0;
        this.reverseBeepTimer = 0;
        this.isContinuousBeep = false;
        this._lastBlinkState = false;

        // Dynamic audio states
        this._smoothThrottle = 0;
        this._prevThrottle = 0;
        this._prevGearIndex = 0;
        this._lastSpeed = 0;
        this._boost = 0;
        this._lopePhase = 0;
        this._shiftDip = 0;
        this._lastLiftSighTime = -10;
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

            // Gentle safety limiter so overlapping samples + collisions never clip
            if (typeof this.ctx.createDynamicsCompressor === 'function') {
                this.limiter = this.ctx.createDynamicsCompressor();
                this.limiter.threshold.setValueAtTime(-8, this.ctx.currentTime);
                this.limiter.knee.setValueAtTime(12, this.ctx.currentTime);
                this.limiter.ratio.setValueAtTime(6, this.ctx.currentTime);
                this.limiter.attack.setValueAtTime(0.005, this.ctx.currentTime);
                this.limiter.release.setValueAtTime(0.12, this.ctx.currentTime);
                this.masterGain.connect(this.limiter);
                this.limiter.connect(this.ctx.destination);
            } else {
                this.masterGain.connect(this.ctx.destination);
            }

            this._setupNoiseBuffer();
            this._setupBasementReverb();
            this._setupEngine();
            this._setupTurbo();
            this._setupSensor();
            this._setupJalan();

            this.isInitialized = true;
            this._loadSamples();
        } catch (e) {
            console.warn('Web Audio API unavailable:', e);
        }
    }

    _setupNoiseBuffer() {
        const c = this.ctx;
        const n = Math.floor(c.sampleRate * 2);
        const B = c.createBuffer(1, n, c.sampleRate);
        const d = B.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuffer = B;
    }

    _setupBasementReverb() {
        const c = this.ctx;
        const now = c.currentTime;
        this.basementGain = c.createGain();
        this.basementGain.gain.setValueAtTime(0, now);
        this.basementGain.connect(this.masterGain);

        if (typeof c.createConvolver !== 'function') {
            this.basementSend = this.basementGain;
            return;
        }

        // Procedural 0.42s stereo concrete parking-garage early reflections + short tail
        const dur = 0.42;
        const len = Math.floor(c.sampleRate * dur);
        const ir = c.createBuffer(2, len, c.sampleRate);
        const taps = [
            [0.011, 0.55], [0.023, 0.42], [0.037, 0.36],
            [0.056, 0.28], [0.081, 0.22], [0.114, 0.16],
        ];
        for (let ch = 0; ch < 2; ch++) {
            const d = ir.getChannelData(ch);
            for (let i = 0; i < len; i++) {
                const t = i / c.sampleRate;
                const env = Math.exp(-t * 9.5);
                d[i] = (Math.random() * 2 - 1) * env * 0.26;
            }
            for (const [delaySec, amp] of taps) {
                const jitter = ch === 0 ? 0 : 0.003;
                const idx = Math.floor((delaySec + jitter) * c.sampleRate);
                if (idx >= 0 && idx < len) d[idx] += amp * (ch === 0 ? 1 : -0.85);
            }
        }
        const conv = c.createConvolver();
        conv.buffer = ir;
        conv.connect(this.basementGain);
        this.basementSend = conv;
    }

    _setupEngine() {
        const c = this.ctx;
        const now = c.currentTime;

        this.engineMix = c.createGain();
        this.engineMix.gain.setValueAtTime(1, now);

        // Low-end diesel body shelf
        this.dieselBodyEQ = c.createBiquadFilter();
        this.dieselBodyEQ.type = 'lowshelf';
        this.dieselBodyEQ.frequency.setValueAtTime(95, now);
        this.dieselBodyEQ.gain.setValueAtTime(3.0, now);

        // Throttle/RPM dynamic lowpass (crisp "ngegas" vs warm "lepas gas")
        this.loadFilter = c.createBiquadFilter();
        this.loadFilter.type = 'lowpass';
        this.loadFilter.frequency.setValueAtTime(1400, now);
        this.loadFilter.Q.setValueAtTime(0.9, now);
        this.engineFilter = this.loadFilter;

        // Cabin interior body resonance peaking EQ
        this.engineResEQ = c.createBiquadFilter();
        this.engineResEQ.type = 'peaking';
        this.engineResEQ.frequency.setValueAtTime(105, now);
        this.engineResEQ.Q.setValueAtTime(1.4, now);
        this.engineResEQ.gain.setValueAtTime(0, now);

        // Camera perspective firewall lowpass
        this.cabinFilter = c.createBiquadFilter();
        this.cabinFilter.type = 'lowpass';
        this.cabinFilter.frequency.setValueAtTime(4200, now);
        this.cabinFilter.Q.setValueAtTime(0.7, now);

        this.engineMasterGain = c.createGain();
        this.engineMasterGain.gain.setValueAtTime(0, now);

        // Sub-harmonic diesel foundation + instant zero-latency fallback
        this.subFilter = c.createBiquadFilter();
        this.subFilter.type = 'lowpass';
        this.subFilter.frequency.setValueAtTime(190, now);
        this.subFilter.Q.setValueAtTime(1.6, now);

        this.subGain = c.createGain();
        this.subGain.gain.setValueAtTime(0.11, now);
        this.engineGain = this.subGain;

        this.osc1 = c.createOscillator();
        this.osc1.type = 'sawtooth';
        this.osc1.frequency.setValueAtTime(42, now);

        this.osc2 = c.createOscillator();
        this.osc2.type = 'triangle';
        this.osc2.frequency.setValueAtTime(21, now);

        this.osc3 = c.createOscillator();
        this.osc3.type = 'sawtooth';
        this.osc3.frequency.setValueAtTime(84, now);

        const g3 = c.createGain();
        g3.gain.value = 0.25;

        this.osc1.connect(this.subFilter);
        this.osc2.connect(this.subFilter);
        this.osc3.connect(g3);
        g3.connect(this.subFilter);
        this.subFilter.connect(this.subGain);
        this.subGain.connect(this.engineMix);

        this.engineMix.connect(this.dieselBodyEQ);
        this.dieselBodyEQ.connect(this.loadFilter);
        this.loadFilter.connect(this.engineResEQ);
        this.engineResEQ.connect(this.cabinFilter);
        this.cabinFilter.connect(this.engineMasterGain);

        this._setupJarak();
        this.engineMasterGain.connect(this.jauhFilter);
        if (this.basementSend) this.engineMasterGain.connect(this.basementSend);

        this.osc1.start(0);
        this.osc2.start(0);
        this.osc3.start(0);

        // Dedicated real cabin interior layer (populated when kabin.mp3 loads)
        this.kabinFilter = c.createBiquadFilter();
        this.kabinFilter.type = 'lowpass';
        this.kabinFilter.frequency.setValueAtTime(480, now);
        this.kabinFilter.Q.setValueAtTime(0.6, now);

        this.kabinGain = c.createGain();
        this.kabinGain.gain.setValueAtTime(0, now);
        this.kabinFilter.connect(this.kabinGain);
        this.kabinGain.connect(this.jauhFilter);
    }

    _setupTurbo() {
        const c = this.ctx;
        const now = c.currentTime;

        this.turboFilter = c.createBiquadFilter();
        this.turboFilter.type = 'bandpass';
        this.turboFilter.frequency.setValueAtTime(1600, now);
        this.turboFilter.Q.setValueAtTime(6.0, now);

        this.turboGain = c.createGain();
        this.turboGain.gain.setValueAtTime(0, now);

        this.turboOsc = c.createOscillator();
        this.turboOsc.type = 'sine';
        this.turboOsc.frequency.setValueAtTime(1600, now);

        const oscLevel = c.createGain();
        oscLevel.gain.value = 0.22;

        this.turboNoise = c.createBufferSource();
        this.turboNoise.buffer = this.noiseBuffer;
        this.turboNoise.loop = true;

        const noiseLevel = c.createGain();
        noiseLevel.gain.value = 0.55;

        this.turboOsc.connect(oscLevel);
        oscLevel.connect(this.turboFilter);
        this.turboNoise.connect(noiseLevel);
        noiseLevel.connect(this.turboFilter);
        this.turboFilter.connect(this.turboGain);
        this.turboGain.connect(this.cabinFilter);

        this.turboOsc.start(0);
        this.turboNoise.start(0);
    }

    _loadSamples() {
        if (this.samplesLoading || this.samplesReady) return;
        if (typeof fetch !== 'function' || !this.ctx || typeof this.ctx.decodeAudioData !== 'function') return;
        this.samplesLoading = true;

        const baseUrl = new URL('../aset/suara/', import.meta.url);
        const infoUrl = new URL('info.json', baseUrl);

        fetch(infoUrl)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status} loading info.json`);
                return res.json();
            })
            .then(async (info) => {
                this._muatDecit(info, baseUrl);
                this._muatBenturan(info, baseUrl);
                const keys = ['diam', 'sedang', 'gas', 'kabin'];
                const buffers = {};
                await Promise.all(keys.map(async (key) => {
                    const meta = info.loops?.[key];
                    if (!meta || !meta.file) throw new Error(`Missing metadata for ${key}`);
                    const res = await fetch(new URL(meta.file, baseUrl));
                    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${meta.file}`);
                    const arr = await res.arrayBuffer();
                    buffers[key] = await this.ctx.decodeAudioData(arr);
                }));
                this._attachSamples(info, buffers);
            })
            .catch((e) => {
                this.samplesLoading = false;
                console.warn('Real audio samples unavailable, using procedural fallback:', e?.message || e);
            });
    }

    // decit ban dari rekaman. Dimuat sendiri: kalau gagal, suara mesin tetap jalan dan decitnya memakai yang buatan
    async _muatDecit(info, baseUrl) {
        try {
            const meta = info.loops.decit;
            const res = await fetch(new URL(meta.file, baseUrl));
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const c = this.ctx;
            const src = c.createBufferSource();
            const g = c.createGain();
            src.buffer = await c.decodeAudioData(await res.arrayBuffer());
            src.loop = true;
            src.loopStart = Number(info.pad) || 0.25;
            src.loopEnd = src.loopStart + Number(meta.dur);
            g.gain.value = 0;
            src.connect(g);
            g.connect(this.masterGain);
            if (this.basementSend) g.connect(this.basementSend);
            src.start(0, src.loopStart);
            this.decitRekam = { src, g };
        } catch (e) {
            console.warn('Rekaman decit ban tidak bisa dimuat, memakai yang buatan:', e?.message || e);
        }
    }

    // tabrakan, senggolan, kanstin, rem tangan, gigi: satu berkas berisi beberapa bunyi. Kalau gagal, yang buatan dipakai
    async _muatBenturan(info, baseUrl) {
        try {
            const res = await fetch(new URL(info.benturan.file, baseUrl));
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            this.benturan = { isi: await this.ctx.decodeAudioData(await res.arrayBuffer()), letak: info.benturan, tadi: {} };
        } catch (e) {
            console.warn('Rekaman benturan tidak bisa dimuat, memakai yang buatan:', e?.message || e);
        }
    }

    // satu bunyi benturan; pilihannya bergantian dan nadanya digeser sedikit supaya tidak selalu sama. false = rekamannya tidak ada
    _bentur(nama, keras) {
        const B = this.benturan;
        const L = B?.letak[nama];
        if (!L) return false;
        const no = ((B.tadi[nama] ?? -1) + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length;
        B.tadi[nama] = no;
        const [mulai, lama] = L[no];
        const src = this.ctx.createBufferSource();
        const g = this.ctx.createGain();
        const laju = (0.95 + Math.random() * 0.1) * (this.vehicleType === 'trailer' ? 0.82 : 1);
        src.buffer = B.isi;
        src.playbackRate.value = laju;
        g.gain.value = keras;
        src.connect(g);
        g.connect(this.masterGain);
        if (this.basementSend) g.connect(this.basementSend);
        src.start(this.ctx.currentTime, mulai, lama);
        return true;
    }

    _attachSamples(info, buffers) {
        if (!this.ctx || this.samplesReady) return;
        const c = this.ctx;
        const now = c.currentTime;
        const pad = Number(info.pad) || 0.25;

        const sources = {};
        const gains = {};
        for (const key of ['diam', 'sedang', 'gas', 'kabin']) {
            const meta = info.loops[key];
            const src = c.createBufferSource();
            src.buffer = buffers[key];
            src.loop = true;
            src.loopStart = pad;
            src.loopEnd = pad + Number(meta.dur);
            src.playbackRate.setValueAtTime(1, now);

            const g = c.createGain();
            g.gain.setValueAtTime(0, now);
            src.connect(g);

            if (key === 'kabin') {
                g.connect(this.kabinFilter);
            } else {
                g.connect(this.engineMix);
            }

            // Start strictly inside the periodic padded loop region (stays silent while gain=0)
            src.start(0, pad);
            sources[key] = src;
            gains[key] = g;
        }

        this.sampleMeta = info;
        this.sampleSources = sources;
        this.sampleGains = gains;
        this.samplesReady = true;
        this.samplesLoading = false;

        // Guard: if paused/stopped while decoding finished, keep all gains silent
        if (this._stopped) {
            this.stop();
        }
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

    // desis ban di jalan, decit ban yang meluncur, rem angin, dan klakson dua nada
    _setupJalan() {
        const c = this.ctx;
        const sumber = c.createBufferSource();
        sumber.buffer = this.noiseBuffer;
        sumber.loop = true;
        const jalur = (jenis, f, q) => {
            const s = c.createBiquadFilter();
            const g = c.createGain();
            s.type = jenis;
            s.frequency.value = f;
            s.Q.value = q;
            g.gain.value = 0;
            sumber.connect(s);
            s.connect(g);
            g.connect(this.masterGain);
            return { s, g };
        };
        this.desis = jalur('lowpass', 500, 0.5);
        this.decit = jalur('bandpass', 950, 9);
        this.decit2 = jalur('bandpass', 1430, 12);
        this.udara = jalur('highpass', 2600, 0.4);
        sumber.start(0);

        this.klakson = c.createGain();
        this.klakson.gain.value = 0;
        const saring = c.createBiquadFilter();
        saring.type = 'lowpass';
        saring.frequency.value = 2400;
        this.klakson.connect(saring);
        saring.connect(this.masterGain);
        if (this.basementSend) saring.connect(this.basementSend);
        for (const f of [415, 523]) {
            const o = c.createOscillator();
            o.type = 'sawtooth';
            o.frequency.value = f;
            o.connect(this.klakson);
            o.start(0);
        }
    }

    // lunak 0 sampai 1 = ban di rumput atau tanah: gemerisik lebih rendah, tanpa decit
    jalan(laju, selip, lunak = 0) {
        if (!this.isInitialized) return;
        const now = this.ctx.currentTime;
        const safeLaju = Math.max(0, Number.isFinite(laju) ? laju : 0);
        const safeSelip = Math.max(0, Number.isFinite(selip) ? selip : 0);
        const safeLunak = clamp(Number.isFinite(lunak) ? lunak : 0, 0, 1);
        this._lastSpeed = safeLaju;

        const d = Math.min(1, Math.max(0, safeSelip - 0.6) / 3) * (1 - safeLunak);
        const g = safeLunak * Math.min(1, Math.max(0, safeSelip - 0.6) / 3);

        // When real kabin.mp3 is active on asphalt, pull back procedural white-noise hiss
        const asphaltScale = this.samplesReady ? (0.18 + 0.82 * safeLunak) : 1.0;
        const desisTarget = this._stopped ? 0 : Math.min(0.16 + 0.05 * safeLunak, safeLaju * 0.007 * (1 + 0.8 * safeLunak) + g * 0.1) * asphaltScale;
        this.desis.g.gain.setTargetAtTime(desisTarget, now, 0.1);
        this.desis.s.frequency.setTargetAtTime((260 + safeLaju * 45) * (1 - 0.3 * safeLunak) + g * 300, now, 0.1);
        const buatan = this._stopped || this.decitRekam ? 0 : d;
        this.decit.g.gain.setTargetAtTime(buatan * 0.5, now, 0.05);
        this.decit2.g.gain.setTargetAtTime(buatan * 0.3, now, 0.05);
        if (this.decitRekam) {
            // makin kuat meluncur makin keras dan sedikit lebih tinggi; ban truk lebih besar, jadi nadanya lebih rendah
            this.decitRekam.g.gain.setTargetAtTime(this._stopped ? 0 : KERAS_DECIT * d ** 0.8, now, d > 0 ? 0.035 : 0.07);
            this.decitRekam.src.playbackRate.setTargetAtTime((0.86 + 0.14 * d) * (this.vehicleType === 'trailer' ? 0.62 : 1), now, 0.12);
        }
        this.decit.s.frequency.setTargetAtTime(820 + d * 260, now, 0.08);
    }

    // rem angin truk: desis pendek waktu tekanannya dibuang
    angin(kuat) {
        if (!this.isInitialized) return;
        const k = Math.max(0, Number.isFinite(kuat) ? kuat : 0);
        this.udara.g.gain.setTargetAtTime(this._stopped ? 0 : Math.min(0.22, k * 0.09), this.ctx.currentTime, k > 0.2 ? 0.015 : 0.09);
    }

    // suara mobil pemain didengar dari kamera pembuka balapan. Keras suara turun sebanding jarak, nada tingginya diserap udara lebih dulu, dan sisi = kiri (-1) sampai kanan (1)
    _setupJarak() {
        const c = this.ctx;
        this.jauhFilter = c.createBiquadFilter();
        this.jauhFilter.type = 'lowpass';
        this.jauhFilter.frequency.value = 20000;
        this.jauhFilter.Q.value = 0;
        this.jauhGain = c.createGain();
        this.jauhSisi = c.createStereoPanner ? c.createStereoPanner() : null;
        this.jauhFilter.connect(this.jauhGain);
        if (this.jauhSisi) { this.jauhGain.connect(this.jauhSisi); this.jauhSisi.connect(this.masterGain); } else this.jauhGain.connect(this.masterGain);
    }

    // jarak dan biasa dalam meter; biasa = jarak kamera pemain, di situ suaranya persis seperti biasa
    jarak(jarak, biasa = 1, sisi = 0) {
        if (!this.isInitialized) return;
        const now = this.ctx.currentTime, k = Math.max(1, jarak / Math.max(1, biasa));
        this.jauhGain.gain.setTargetAtTime(1 / k, now, 0.04);
        this.jauhFilter.frequency.setTargetAtTime(20000 / k ** 1.4, now, 0.04);
        this.jauhSisi?.pan.setTargetAtTime(clamp(sisi, -1, 1) * 0.8, now, 0.04);
    }

    // mesin lawan balapan yang paling dekat: dengung yang makin pelan menurut jaraknya
    lawan(jarak, rpm = 800, sisi = 0) {
        if (!this.isInitialized) return;
        const now = this.ctx.currentTime;
        if (!this.mesinLawan) {
            if (jarak > 60) return;
            const o = this.ctx.createOscillator();
            const f = this.ctx.createBiquadFilter();
            const g = this.ctx.createGain();
            o.type = 'sawtooth';
            f.type = 'lowpass';
            f.frequency.value = 420;
            g.gain.value = 0;
            o.connect(f);
            f.connect(g);
            const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
            if (p) { g.connect(p); p.connect(this.masterGain); } else g.connect(this.masterGain);
            o.start();
            this.mesinLawan = { o, f, g, p };
        }
        const { o, f, g, p } = this.mesinLawan;
        p?.pan.setTargetAtTime(clamp(sisi, -1, 1) * 0.8, now, 0.08);
        const q = clamp((rpm - 800) / 5200, 0, 1);
        o.frequency.setTargetAtTime(46 + q * 88, now, 0.08);
        f.frequency.setTargetAtTime(260 + q * 620, now, 0.1);
        g.gain.setTargetAtTime(this._stopped || jarak > 60 ? 0 : 0.16 / (1 + (jarak / 7) ** 2), now, 0.08);
    }

    klaksonkan(nyala) {
        if (this.isInitialized) {
            this.klakson.gain.setTargetAtTime(nyala && !this._stopped ? 0.13 : 0, this.ctx.currentTime, 0.012);
        }
    }

    setVehicleType(type) {
        this.vehicleType = type || 'mpv';
    }

    setCamera(mode) {
        this.cameraMode = mode || 'belakang';
    }

    setBasement(amount) {
        this.basementAmount = clamp(Number.isFinite(amount) ? amount : 0, 0, 1);
        if (this.isInitialized && this.basementGain && !this._stopped) {
            const isTruck = this.vehicleType === 'trailer';
            const isCabin = this.cameraMode === 'dalam' || (isTruck && this.cameraMode === 'depan');
            const target = this.basementAmount * (isCabin ? 0.14 : 0.30);
            this.basementGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
        }
    }

    setMuted(muted) {
        this.muted = !!muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, this.ctx.currentTime, 0.04);
        }
    }

    _playTurboLiftSigh(strength = 1) {
        if (!this.isInitialized || this.muted || this._stopped || !this.noiseBuffer) return;
        const now = this.ctx.currentTime;
        if (now - this._lastLiftSighTime < 0.28) return;
        this._lastLiftSighTime = now;

        const isTruck = this.vehicleType === 'trailer';
        const dur = isTruck ? 0.24 : 0.18;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(isTruck ? 1850 : 2400, now);
        bp.frequency.exponentialRampToValueAtTime(isTruck ? 950 : 1250, now + dur);
        bp.Q.setValueAtTime(isTruck ? 4.5 : 5.5, now);

        const g = this.ctx.createGain();
        const peak = clamp(strength, 0.2, 1.0) * (isTruck ? 0.075 : 0.036);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.022);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(this.cabinFilter || this.masterGain);
        src.start(now);
        src.stop(now + dur + 0.02);
    }

    playGearShift() {
        if (!this.isInitialized || this.muted) return;
        if (this._bentur('gigi', 0.85 + Math.random() * 0.3)) {
            if (this._boost > 0.35) this._playTurboLiftSigh(this._boost);
            return;
        }
        const now = this.ctx.currentTime;
        const isTruck = this.vehicleType === 'trailer';

        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isTruck ? 175 : 240, now);
        osc.frequency.exponentialRampToValueAtTime(isTruck ? 52 : 85, now + (isTruck ? 0.105 : 0.065));
        g.gain.setValueAtTime(isTruck ? 0.34 : 0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + (isTruck ? 0.115 : 0.075));
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + (isTruck ? 0.13 : 0.08));

        // Truck pneumatic/mechanical heavy clunk
        if (isTruck) {
            const clunk = this.ctx.createOscillator();
            const cg = this.ctx.createGain();
            clunk.type = 'sine';
            clunk.frequency.setValueAtTime(92, now + 0.015);
            clunk.frequency.exponentialRampToValueAtTime(34, now + 0.13);
            cg.gain.setValueAtTime(0.28, now + 0.015);
            cg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            clunk.connect(cg);
            cg.connect(this.masterGain);
            clunk.start(now + 0.015);
            clunk.stop(now + 0.15);
        }

        if (this._boost > 0.35) {
            this._playTurboLiftSigh(this._boost);
        }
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
        if (!this.isInitialized || this.muted || this._bentur(ditarik ? 'remTarik' : 'remLepas', 1)) return;
        const c = this.ctx;
        const kini = c.currentTime;
        for (let n = 0; n < (ditarik ? 6 : 1); n++) {
            const t = kini + n * 0.03;
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = ditarik ? 'square' : 'triangle';
            o.frequency.setValueAtTime(ditarik ? 1500 + n * 90 : 210, t);
            o.frequency.exponentialRampToValueAtTime(ditarik ? 420 : 80, t + (ditarik ? 0.012 : 0.06));
            g.gain.setValueAtTime(ditarik ? 0.07 : 0.26, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + (ditarik ? 0.016 : 0.07));
            o.connect(g);
            g.connect(this.masterGain);
            o.start(t);
            o.stop(t + 0.08);
        }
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
        if (!this.isInitialized || this.muted || this._bentur('kanstin', 0.8)) return;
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

    // laju = kecepatan waktu kena (m/detik): makin kencang makin keras
    playCollisionSound(severity = 'scrape', laju = severity === 'crash' ? 5 : 1) {
        if (!this.isInitialized || this.muted) return;
        if (severity === 'crash' ? this._bentur('tabrak', clamp(0.5 + laju / 14, 0.55, 1.2)) : this._bentur('senggol', clamp(0.35 + laju * 0.3, 0.4, 0.8))) return;
        const now = this.ctx.currentTime;
        const dur = severity === 'crash' ? 0.55 : 0.24;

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

    update(dt, physics, minSensorDist = Infinity) {
        if (!this.isInitialized || !physics) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        if (physics.isCrashed) {
            this.isCrashed = true;
            this.stop();
            return;
        }
        this.isCrashed = false;
        this._stopped = false;

        const now = this.ctx.currentTime;
        const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 0.001, 0.1);

        const isTruck = this.vehicleType === 'trailer';
        const isSport = this.vehicleType === 'sport';
        const isCabin = this.cameraMode === 'dalam' || (isTruck && this.cameraMode === 'depan');
        const isHood = !isTruck && this.cameraMode === 'depan';

        const idleRpm = Number.isFinite(physics.idleRpm) ? physics.idleRpm : (isTruck ? 650 : 780);
        const maxRpm = Number.isFinite(physics.maxRpm) ? physics.maxRpm : (isTruck ? 2300 : 6000);
        const rpm = Number.isFinite(physics.rpm) ? physics.rpm : idleRpm;
        const rawThrottle = clamp(Number.isFinite(physics.throttleAmount) ? physics.throttleAmount : 0, 0, 1);
        const speed = Math.max(0, Number.isFinite(physics.speed) ? physics.speed : this._lastSpeed);
        const gearIndex = Number.isFinite(physics.gearIndex) ? physics.gearIndex : this._prevGearIndex;
        const niat = clamp(Number.isFinite(physics.niat) ? physics.niat : 0, 0, 1);

        const rpmNorm = clamp((rpm - idleRpm) / Math.max(800, maxRpm - idleRpm), 0, 1);
        const rpmCurve = Math.pow(rpmNorm, 0.78);

        // Asymmetric throttle smoothing: snappy onset ("ngegas") & crisp lift-off ("lepas gas")
        const tauThrottle = rawThrottle > this._smoothThrottle ? 0.055 : 0.085;
        this._smoothThrottle += (rawThrottle - this._smoothThrottle) * Math.min(1, safeDt / tauThrottle);

        // Detect rapid lift-off or hard-throttle upshift
        const upshifted = gearIndex > this._prevGearIndex;
        if ((this._prevThrottle - rawThrottle > 0.35 && this._boost > 0.35) || (upshifted && this._boost > 0.35)) {
            this._playTurboLiftSigh(this._boost);
        }
        if (upshifted) {
            this._shiftDip = Math.max(this._shiftDip, isTruck ? 0.85 : 0.65);
        }
        this._prevThrottle = rawThrottle;
        this._prevGearIndex = gearIndex;

        // Automatic gear shift torque-cut
        if (physics.shifting) {
            this._shiftDip = Math.max(this._shiftDip, 1.0);
        } else {
            this._shiftDip = Math.max(0, this._shiftDip - safeDt / 0.14);
        }
        const effectiveLoad = clamp(this._smoothThrottle * (1 - 0.42 * this._shiftDip), 0, 1);
        const loadCurve = Math.pow(effectiveLoad, 0.82);

        // Subtle natural diesel idle lope (only near idle)
        this._lopePhase += safeDt * (isTruck ? 5.2 : 6.4);
        const lopeAmt = (1 - smoothstep(0.0, 0.12, rpmNorm)) * 0.006;
        const lopeFactor = 1 + lopeAmt * (0.65 * Math.sin(this._lopePhase) + 0.35 * Math.sin(this._lopePhase * 1.73 + 0.9));

        // 1. Sub-harmonic diesel foundation + instant fallback oscillators
        const baseMin = isTruck ? 26 : (isSport ? 48 : 38);
        const baseSpan = isTruck ? 42 : (isSport ? 115 : 88);
        const f1 = baseMin + rpmCurve * baseSpan;

        this.osc1.frequency.setTargetAtTime(f1, now, 0.07);
        this.osc2.frequency.setTargetAtTime(f1 * 0.5, now, 0.07);
        this.osc3.frequency.setTargetAtTime(f1 * (isSport ? 1.5 : 2.0), now, 0.07);
        this.subFilter.frequency.setTargetAtTime((isTruck ? 120 : 165) + rpmCurve * 240 + loadCurve * 140, now, 0.07);

        const subTarget = this.samplesReady
            ? (isTruck ? 0.055 : 0.036) + loadCurve * (isTruck ? 0.022 : 0.018)
            : 0.09 + loadCurve * 0.07 + rpmCurve * 0.05;
        this.subGain.gain.setTargetAtTime(subTarget, now, 0.08);

        // 2. Real diesel sample layers (diam / sedang / gas) locked in exact pitch unison
        if (this.samplesReady && this.sampleSources && this.sampleGains) {
            const pitchScale = isTruck ? 0.60 : 1.0;
            const diamBase = this.sampleMeta?.loops?.diam?.baseHz || 60.06;
            const sedangBase = this.sampleMeta?.loops?.sedang?.baseHz || 108.5;
            const gasBase = this.sampleMeta?.loops?.gas?.baseHz || 111.5;

            const fTarget = (58 + 118 * rpmCurve) * pitchScale;
            const diamRate = clamp((fTarget / diamBase) * lopeFactor, 0.35, 3.0);
            const sedangRate = clamp(fTarget / sedangBase, 0.35, 3.0);
            const gasRate = clamp(fTarget / gasBase, 0.35, 3.0);

            this.sampleSources.diam.playbackRate.setTargetAtTime(diamRate, now, 0.06);
            this.sampleSources.sedang.playbackRate.setTargetAtTime(sedangRate, now, 0.06);
            this.sampleSources.gas.playbackRate.setTargetAtTime(gasRate, now, 0.05);

            // Crossfade gains:
            // - diam: authentic diesel knock at idle/low RPM, fades cleanly as RPM climbs
            // - sedang: smooth mid-RPM body + off-throttle coasting/engine-braking
            // - gas: responsive diesel load roar even on light throttle onset
            const diamFade = 1 - smoothstep(0.05, 0.55, rpmNorm);
            const diamVol = 0.10 + 0.90 * diamFade * (1 - 0.35 * loadCurve);

            const midBell = smoothstep(0.03, 0.26, rpmNorm) * (1 - 0.35 * smoothstep(0.75, 1.0, rpmNorm));
            const coastBoost = (1 - loadCurve) * smoothstep(0.08, 0.32, rpmNorm) * (isTruck ? 0.42 : 0.28);
            const sedangVol = 0.03 + 0.68 * midBell + coastBoost;

            const gasVol = loadCurve * (0.36 + 0.76 * rpmCurve) * (1 + 0.12 * niat);

            this.sampleGains.diam.gain.setTargetAtTime(diamVol, now, 0.065);
            this.sampleGains.sedang.gain.setTargetAtTime(sedangVol, now, 0.065);
            this.sampleGains.gas.gain.setTargetAtTime(gasVol, now, 0.045);

            // Real interior cabin layer (GoPro Ertiga footage)
            const speedNorm = clamp(speed / 30, 0, 1);
            const kabinRate = clamp(0.78 + speedNorm * 0.48, 0.5, 1.8);
            const kabinCutoff = isCabin
                ? 260 + speedNorm * 1290
                : 320 + speedNorm * 1450;
            const kabinVol = isCabin
                ? 0.045 + Math.pow(speedNorm, 0.75) * 0.535
                : (isHood ? Math.pow(speedNorm, 0.85) * 0.18 : Math.pow(speedNorm, 0.85) * 0.24);

            this.sampleSources.kabin.playbackRate.setTargetAtTime(kabinRate, now, 0.12);
            this.kabinFilter.frequency.setTargetAtTime(clamp(kabinCutoff, 80, 12000), now, 0.10);
            this.kabinGain.gain.setTargetAtTime(kabinVol, now, 0.10);
        }

        // 3. Engine EQ & Camera perspective acoustics
        this.dieselBodyEQ.frequency.setTargetAtTime(isTruck ? 85 : 95, now, 0.1);
        const exhaustBrakeBoost = isTruck ? (1 - loadCurve) * smoothstep(0.18, 0.5, rpmNorm) * 2.5 : 0;
        this.dieselBodyEQ.gain.setTargetAtTime((isTruck ? 7.5 : 3.0) + exhaustBrakeBoost, now, 0.09);

        const loadCutoff = isTruck
            ? 850 + rpmCurve * 1300 + loadCurve * 1200
            : 1250 + rpmCurve * 2000 + loadCurve * 2400;
        this.loadFilter.frequency.setTargetAtTime(clamp(loadCutoff, 200, 18000), now, 0.055);

        const cabinCutoff = isCabin
            ? 950 + loadCurve * 450 + rpmCurve * 350
            : (isHood ? 6200 : 4200);
        this.cabinFilter.frequency.setTargetAtTime(clamp(cabinCutoff, 300, 18000), now, 0.08);
        this.engineResEQ.gain.setTargetAtTime(isCabin ? 3.0 : 0.0, now, 0.09);

        const masterEngVol = (isTruck ? 0.56 : 0.52) * (isCabin ? 0.78 : (isHood ? 1.05 : 0.92));
        const idleBoost = 0.80 + 0.24 * loadCurve + 0.16 * rpmCurve;
        this.engineMasterGain.gain.setTargetAtTime(masterEngVol * idleBoost, now, 0.06);

        // 4. Tasteful turbocharger spool
        const boostTarget = loadCurve * smoothstep(0.18, 0.75, rpmNorm);
        const boostTau = boostTarget > this._boost ? 0.45 : 0.30;
        this._boost += (boostTarget - this._boost) * Math.min(1, safeDt / boostTau);

        const turboFreq = isTruck ? 1150 + this._boost * 1200 : 1650 + this._boost * 1550;
        this.turboOsc.frequency.setTargetAtTime(turboFreq, now, 0.08);
        this.turboFilter.frequency.setTargetAtTime(turboFreq, now, 0.08);
        this.turboFilter.Q.setTargetAtTime(isTruck ? 5.2 : 7.0, now, 0.08);
        this.turboGain.gain.setTargetAtTime(this._boost * (isTruck ? 0.065 : 0.032), now, 0.08);

        // 5. Basement concrete reverb
        if (this.basementGain) {
            this.basementGain.gain.setTargetAtTime(this.basementAmount * (isCabin ? 0.14 : 0.30), now, 0.12);
        }

        // 6. Suara Relay Sein Tik-Tok Asli!
        if (physics.leftSignal || physics.rightSignal || physics.hazard) {
            if (physics.signalBlinkOn !== this._lastBlinkState) {
                this._lastBlinkState = physics.signalBlinkOn;
                this.playTurnSignalTick(physics.signalBlinkOn);
            }
        } else {
            this._lastBlinkState = false;
        }

        // 7. Truck Reverse Alarm (khusus truk trailer saat gigi R!)
        if (physics.gear === 'R' && isTruck) {
            this.reverseBeepTimer += safeDt;
            if (this.reverseBeepTimer >= 0.85) {
                this.triggerSingleBeep(1050, 0.22, 0.12);
                this.reverseBeepTimer = 0;
            }
        } else {
            this.reverseBeepTimer = 0;
        }

        // 8. Proximity Parking Sensor Beep (aktif di D/R jika jarak < 1.8m)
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
                this.beepTimer += safeDt;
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
        this._stopped = true;
        const now = this.ctx.currentTime;
        // Ramp all gains smoothly to 0 WITHOUT calling .stop() on looping buffer sources
        if (this.engineMasterGain) this.engineMasterGain.gain.setTargetAtTime(0, now, 0.03);
        if (this.kabinGain) this.kabinGain.gain.setTargetAtTime(0, now, 0.03);
        if (this.turboGain) this.turboGain.gain.setTargetAtTime(0, now, 0.03);
        if (this.basementGain) this.basementGain.gain.setTargetAtTime(0, now, 0.03);
        if (this.sensorGain) this.sensorGain.gain.setTargetAtTime(0, now, 0.03);
        if (this.desis?.g) this.desis.g.gain.setTargetAtTime(0, now, 0.03);
        if (this.decit?.g) this.decit.g.gain.setTargetAtTime(0, now, 0.03);
        if (this.decit2?.g) this.decit2.g.gain.setTargetAtTime(0, now, 0.03);
        if (this.decitRekam) this.decitRekam.g.gain.setTargetAtTime(0, now, 0.03);
        if (this.udara?.g) this.udara.g.gain.setTargetAtTime(0, now, 0.03);
        if (this.klakson) this.klakson.gain.setTargetAtTime(0, now, 0.03);
        if (this.mesinLawan?.g) this.mesinLawan.g.gain.setTargetAtTime(0, now, 0.03);
        this.isContinuousBeep = false;
        this.reverseBeepTimer = 0;
    }
}
