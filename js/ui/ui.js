/**
 * ui.js — NYETIR 3.0
 * Pengelola Antarmuka OEM Minimalis + Live FPS + Scorecard Penilaian Lapangan.
 */

import { PAINT_SWATCHES } from '../vehicles/index.js';

export class UIManager {
    constructor() {
        this.onResetLevel = null;
        this.onLevelSelect = null;
        this.onVehicleSelect = null;
        this.onPaintSelect = null;
        this.onCameraSelect = null;
        this.onTimeCycle = null;
        this.onGearSelect = null;
        this.onToggleTrajectory = null;
        this.onToggleMirrors = null;
        this.onToggleSound = null;
        this.onToggleHud = null;
        this.onSignalLeft = null;
        this.onSignalRight = null;
        this.onHazard = null;
        this.onToggleHeadlights = null;

        this.isHudHidden = true;
        this._dom = {};
        this._lastKmh = -1;
        this._lastRpm = -1;
        this._lastTimer = '';
        this._lastHealth = -1;
    }

    init() {
        const $ = (id) => document.getElementById(id);
        this._dom = {
            drawer: $('garage-drawer'),
            hud: $('ui-dashboard'),
            restore: $('btn-restore-hud'),
            speed: $('speed-number'),
            rpmText: $('rpm-text'),
            rpmArc: $('rpm-arc'),
            timer: $('timer-badge'),
            fps: $('fps-badge'),
            dmgFill: $('damage-bar-fill'),
            dmgText: $('damage-text'),
            gasFill: $('pedal-gas-fill'),
            brakeFill: $('pedal-brake-fill'),
            sigL: $('lamp-sig-l'),
            sigR: $('lamp-sig-r'),
            hazard: $('lamp-hazard'),
            headlight: $('lamp-headlight'),
            handbrake: $('handbrake-light'),
            wheelSvg: $('steering-wheel-svg'),
            wlSvg: $('front-wheel-l-svg'),
            wrSvg: $('front-wheel-r-svg'),
            chkPos: $('chk-pos'),
            chkAng: $('chk-ang'),
            chkPark: $('chk-park'),
            distF: $('sensor-dist-front'),
            distR: $('sensor-dist-rear'),
            backupCard: $('backup-cam-container'),
            backupBadge: $('backup-dist-badge'),
            curveL: $('guide-curve-l'),
            curveR: $('guide-curve-r'),
            mirrors: $('side-mirrors-container'),
            sensors: ['sensor-f-c', 'sensor-f-l', 'sensor-f-r', 'sensor-b-c', 'sensor-b-l', 'sensor-b-r'].map($)
        };
        this._dom.wlSvg.style.transformOrigin = '20px 42px';
        this._dom.wrSvg.style.transformOrigin = '60px 42px';

        $('btn-open-drawer').addEventListener('click', () => this._dom.drawer.classList.toggle('hidden'));
        $('btn-close-drawer').addEventListener('click', () => this._dom.drawer.classList.add('hidden'));

        // Paint Swatches
        const swatchWrap = $('paint-swatches');
        swatchWrap.innerHTML = '';
        PAINT_SWATCHES.forEach((sw, idx) => {
            const btn = document.createElement('button');
            btn.className = 'swatch-btn' + (idx === 0 ? ' active' : '');
            btn.style.backgroundColor = '#' + sw.hex.toString(16).padStart(6, '0');
            btn.title = sw.name;
            btn.addEventListener('click', () => {
                swatchWrap.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (this.onPaintSelect) this.onPaintSelect(sw.hex);
            });
            swatchWrap.appendChild(btn);
        });

        const vehCards = document.querySelectorAll('.choice-card[data-vehicle]');
        vehCards.forEach(btn => {
            btn.addEventListener('click', () => {
                vehCards.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                if (this.onVehicleSelect) this.onVehicleSelect(btn.getAttribute('data-vehicle'));
            });
        });

        const lvlBtns = document.querySelectorAll('.btn-level[data-level]');
        lvlBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                lvlBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this._dom.drawer.classList.add('hidden');
                if (this.onLevelSelect) this.onLevelSelect(parseInt(btn.getAttribute('data-level'), 10));
            });
        });

        document.querySelectorAll('.cam-pill[data-cam]').forEach(btn => {
            btn.addEventListener('click', () => this.onCameraSelect && this.onCameraSelect(btn.getAttribute('data-cam')));
        });
        $('btn-cam-cycle').addEventListener('click', () => this.onCameraSelect && this.onCameraSelect('cycle'));
        $('btn-time').addEventListener('click', () => this.onTimeCycle && this.onTimeCycle());
        $('btn-toggle-trajectory').addEventListener('click', () => this.onToggleTrajectory && this.onToggleTrajectory());
        $('btn-toggle-mirrors').addEventListener('click', () => this.onToggleMirrors && this.onToggleMirrors());
        $('btn-toggle-sound').addEventListener('click', () => this.onToggleSound && this.onToggleSound());
        $('btn-reset').addEventListener('click', () => this.onResetLevel && this.onResetLevel());
        $('btn-toggle-hud').addEventListener('click', () => this.onToggleHud && this.onToggleHud());
        $('btn-restore-hud').addEventListener('click', () => this.onToggleHud && this.onToggleHud());

        $('lamp-sig-l').addEventListener('click', () => this.onSignalLeft && this.onSignalLeft());
        $('lamp-sig-r').addEventListener('click', () => this.onSignalRight && this.onSignalRight());
        $('lamp-hazard').addEventListener('click', () => this.onHazard && this.onHazard());
        $('lamp-headlight').addEventListener('click', () => this.onToggleHeadlights && this.onToggleHeadlights());
    }

    toggleDrawer() { this._dom.drawer.classList.toggle('hidden'); }
    closeDrawer() { this._dom.drawer.classList.add('hidden'); }

    setHudHidden(hidden) {
        this.isHudHidden = hidden;
        this._dom.hud.classList.toggle('hidden-hud', hidden);
        this._dom.restore.classList.toggle('hidden', !hidden);
    }

    updateFPS(fps) {
        if (!this._dom.fps) return;
        this._dom.fps.textContent = `${fps} FPS`;
        this._dom.fps.style.color = fps >= 50 ? '#a1a1aa' : fps >= 35 ? '#f59e0b' : '#ef4444';
    }

    updateLevelInfo(title, subtitle, levelNum) {
        document.getElementById('level-title').textContent = title;
        document.getElementById('level-subtitle').textContent = subtitle || '';
        document.querySelectorAll('.btn-level[data-level]').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.getAttribute('data-level'), 10) === levelNum);
        });
    }

    updateCameraUI(mode) {
        const names = { chase: 'Chase', cabin: 'Kabin RHD', hood: 'Kap Mesin', top: 'Drone' };
        document.getElementById('cam-label').textContent = names[mode] || mode;
        document.querySelectorAll('.cam-pill[data-cam]').forEach(p => {
            p.classList.toggle('active', p.getAttribute('data-cam') === mode);
        });
    }

    updateTimeUI(preset) {
        const btn = document.getElementById('btn-time');
        const map = {
            day: { txt: 'Siang', icon: 'sun' },
            golden: { txt: 'Sore', icon: 'sunset' },
            night: { txt: 'Malam', icon: 'moon' }
        };
        const cfg = map[preset] || map.day;
        btn.innerHTML = `<i data-lucide="${cfg.icon}" style="width:14px;height:14px;"></i><span id="time-label">${cfg.txt}</span>`;
        if (window.lucide) lucide.createIcons();
    }

    updateGearUI(gear) {
        document.querySelectorAll('.gear-ind[data-gear]').forEach(el => {
            el.classList.toggle('active', el.getAttribute('data-gear') === gear);
        });
    }

    updateToggleButtons({ trajectoryActive, mirrorsEnabled, muted }) {
        document.getElementById('btn-toggle-trajectory').classList.toggle('active', trajectoryActive);
        document.getElementById('btn-toggle-mirrors').classList.toggle('active', mirrorsEnabled);
        const sBtn = document.getElementById('btn-toggle-sound');
        sBtn.classList.toggle('active', !muted);
        sBtn.innerHTML = `<i data-lucide="${muted ? 'volume-x' : 'volume-2'}" style="width:14px;height:14px;"></i>`;
        if (window.lucide) lucide.createIcons();
    }

    showToast(message, type = 'info', durationMs = 2400) {
        const stack = document.getElementById('toast-container');
        if (!stack) return;
        while (stack.children.length >= 2) stack.removeChild(stack.firstChild);
        const el = document.createElement('div');
        el.className = `toast-item ${type}`;
        el.textContent = message;
        stack.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            setTimeout(() => el.remove(), 200);
        }, durationMs);
    }

    updateDashboard(physics, sensors, parkStatus, options = {}) {
        if (!physics) return;
        const d = this._dom;

        const kmh = Math.round(Math.abs(physics.velocity) * 3.6);
        if (kmh !== this._lastKmh) {
            d.speed.textContent = kmh;
            this._lastKmh = kmh;
        }

        const rpmRound = Math.round(physics.rpm / 25) * 25;
        if (rpmRound !== this._lastRpm) {
            d.rpmText.textContent = `${rpmRound} RPM`;
            const rpmNorm = Math.max(0, Math.min(1, physics.rpm / physics.maxRpm));
            d.rpmArc.style.strokeDashoffset = (255 - rpmNorm * 255).toFixed(1);
            d.rpmArc.style.stroke = rpmNorm > 0.82 ? '#ef4444' : rpmNorm > 0.62 ? '#f59e0b' : '#e4e4e7';
            this._lastRpm = rpmRound;
        }

        const tStr = `${String(Math.floor(physics.elapsedTime / 60)).padStart(2, '0')}:${String(Math.floor(physics.elapsedTime % 60)).padStart(2, '0')}`;
        if (tStr !== this._lastTimer) {
            d.timer.textContent = tStr;
            this._lastTimer = tStr;
        }

        const health = Math.max(0, 100 - physics.damage);
        if (health !== this._lastHealth) {
            d.dmgFill.style.width = `${health}%`;
            d.dmgFill.style.backgroundColor = health > 70 ? '#fafaf9' : health > 35 ? '#f59e0b' : '#ef4444';
            d.dmgText.textContent = `${health}%`;
            this._lastHealth = health;
        }

        const forwardActive = physics.gear === 'D' && physics.inputs.throttle && !physics.isBraking;
        const revActive = physics.gear === 'R' && physics.inputs.brake && !physics.isBraking;
        d.gasFill.style.height = `${Math.round((forwardActive ? physics.throttleAmount : revActive ? physics.brakeAmount : 0) * 100)}%`;
        d.brakeFill.style.height = `${Math.round((physics.isBraking ? Math.max(physics.brakeAmount, physics.handbrake ? 1 : physics.throttleAmount) : 0) * 100)}%`;

        const blink = physics.signalBlinkOn;
        d.sigL.classList.toggle('signal-on', (physics.leftSignal || physics.hazard) && blink);
        d.sigR.classList.toggle('signal-on', (physics.rightSignal || physics.hazard) && blink);
        d.hazard.classList.toggle('signal-on', physics.hazard && blink);
        d.headlight.classList.toggle('active', physics.headlightsOn);
        d.handbrake.classList.toggle('active', physics.handbrake);

        const steerRatio = physics.steerAngle / physics.maxSteerAngle;
        d.wheelSvg.style.transform = `rotate(${(-steerRatio * 450).toFixed(1)}deg)`;
        const wDeg = (-steerRatio * 34).toFixed(1);
        d.wlSvg.style.transform = `rotate(${wDeg}deg)`;
        d.wrSvg.style.transform = `rotate(${wDeg}deg)`;

        if (parkStatus) {
            d.chkPos.classList.toggle('done', parkStatus.inPosition);
            d.chkAng.classList.toggle('done', parkStatus.aligned);
            d.chkPark.classList.toggle('done', parkStatus.secured);
        }

        for (let i = 0; i < sensors.length; i++) {
            const path = d.sensors[i];
            if (!path) continue;
            const dist = sensors[i].distance;
            path.style.stroke = dist >= sensors[i].maxDistance
                ? 'rgba(255,255,255,0.14)'
                : dist < 0.45 ? '#ef4444' : dist < 1.15 ? '#f59e0b' : '#10b981';
        }

        const frontDist = Math.min(sensors[0].distance, sensors[1].distance, sensors[2].distance);
        const rearDist = Math.min(sensors[3].distance, sensors[4].distance, sensors[5].distance);
        d.distF.textContent = frontDist < sensors[0].maxDistance ? `${frontDist.toFixed(1)}m` : '--';
        d.distR.textContent = rearDist < sensors[3].maxDistance ? `${rearDist.toFixed(1)}m` : '--';
        d.distF.setAttribute('fill', frontDist < 0.45 ? '#ef4444' : frontDist < 1.15 ? '#f59e0b' : '#94a3b8');
        d.distR.setAttribute('fill', rearDist < 0.45 ? '#ef4444' : rearDist < 1.15 ? '#f59e0b' : '#94a3b8');

        const showBackup = Boolean(options.showBackupCam) && !this.isHudHidden;
        d.backupCard.classList.toggle('hidden', !showBackup);
        if (showBackup) {
            d.backupBadge.textContent = rearDist < sensors[3].maxDistance ? `BELAKANG ${rearDist.toFixed(2)}m` : 'CLEAR';
            d.backupBadge.style.color = rearDist < 0.45 ? '#ef4444' : rearDist < 1.15 ? '#f59e0b' : '#10b981';
            const shift = -steerRatio * 68;
            d.curveL.setAttribute('d', `M 52 178 Q ${72 + shift * 0.45} 112 ${96 + shift} 58`);
            d.curveR.setAttribute('d', `M 268 178 Q ${248 + shift * 0.45} 112 ${224 + shift} 58`);
        }

        d.mirrors.classList.toggle('hidden', !options.showMirrors || this.isHudHidden);
    }

    showWinScorecard(scoreData, currentLevel, maxLevel, onNext, onRetry, onRestartAll) {
        const modal = document.getElementById('game-modal');
        const starsEl = document.getElementById('modal-stars');
        starsEl.textContent = '★'.repeat(scoreData.stars) + '☆'.repeat(3 - scoreData.stars);
        starsEl.style.color = '#facc15';
        document.getElementById('modal-title').textContent = scoreData.stars === 3
            ? 'Parkir Presisi Sempurna!'
            : scoreData.stars === 2 ? 'Parkir Berhasil & Rapi!' : 'Parkir Selesai';
        document.getElementById('modal-message').textContent = `Skor Lapangan: ${scoreData.total}/100 • ${scoreData.comment}`;

        const gridEl = document.getElementById('score-breakdown');
        gridEl.innerHTML = `
            <div class="score-cell"><span>Presisi Posisi &amp; Sudut</span><strong>${scoreData.alignmentPct}%</strong></div>
            <div class="score-cell"><span>Kondisi Bodi</span><strong>${100 - scoreData.damage}%</strong></div>
            <div class="score-cell"><span>Patok / Cone Roboh</span><strong>${scoreData.conesHit} buah</strong></div>
            <div class="score-cell"><span>Koreksi Maju-Mundur</span><strong>${scoreData.shunts}×</strong></div>
            <div class="score-cell"><span>Waktu Manuver</span><strong>${scoreData.timeText}</strong></div>
            <div class="score-cell"><span>Prosedur (Sein &amp; P)</span><strong>${scoreData.usedSignal ? 'Lengkap ✓' : 'Tanpa Sein'}</strong></div>
        `;
        gridEl.classList.remove('hidden');

        const btnSec = document.getElementById('modal-btn-secondary');
        btnSec.classList.remove('hidden');
        btnSec.textContent = 'ULANGI';
        btnSec.onclick = () => { this.hideModal(); onRetry(); };

        const btnMain = document.getElementById('modal-btn-action');
        if (currentLevel < maxLevel) {
            btnMain.textContent = 'LANJUT SKENARIO BERIKUTNYA';
            btnMain.onclick = () => { this.hideModal(); onNext(); };
        } else {
            btnMain.textContent = 'ULANGI DARI SKENARIO 1';
            btnMain.onclick = () => { this.hideModal(); onRestartAll(); };
        }
        modal.classList.remove('hidden');
    }

    showCrashScreen(damage, onReset) {
        const modal = document.getElementById('game-modal');
        document.getElementById('modal-stars').textContent = '✕';
        document.getElementById('modal-stars').style.color = '#ef4444';
        document.getElementById('modal-title').textContent = 'Kerusakan Berat!';
        document.getElementById('modal-message').textContent = `Akumulasi benturan mencapai ${damage}%. Kurangi kecepatan dan atur sudut setir perlahan saat manuver sempit.`;
        document.getElementById('score-breakdown').classList.add('hidden');
        document.getElementById('modal-btn-secondary').classList.add('hidden');
        const btnMain = document.getElementById('modal-btn-action');
        btnMain.textContent = 'COBA LAGI (BACKSPACE)';
        btnMain.onclick = () => { this.hideModal(); onReset(); };
        modal.classList.remove('hidden');
    }

    hideModal() { document.getElementById('game-modal').classList.add('hidden'); }
}
