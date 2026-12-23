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
            speedArc: $('speed-arc'),
            timer: $('timer-badge'),
            fps: $('fps-badge'),
            dmgText: $('damage-text'),
            menu: $('menu-dialog'),
            sigL: $('lamp-sig-l'),
            sigR: $('lamp-sig-r'),
            hazard: $('lamp-hazard'),
            headlight: $('lamp-headlight'),
            blinkL: $('blink-l'),
            blinkR: $('blink-r'),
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

        // Menu
        const menu = this._dom.menu;
        $('btn-menu').addEventListener('click', () => { if (!menu.open) menu.showModal(); });
        menu.addEventListener('click', (e) => {
            // Klik di luar kotak mendarat di elemen dialog itu sendiri
            if (e.target !== menu) return;
            const box = menu.getBoundingClientRect();
            const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
            if (!inside) menu.close();
        });

        // Paint Swatches
        const swatchWrap = $('paint-swatches');
        swatchWrap.innerHTML = '';
        PAINT_SWATCHES.forEach((sw, idx) => {
            const btn = document.createElement('button');
            btn.className = 'swatch-btn' + (idx === 0 ? ' active' : '');
            const dot = document.createElement('span');
            dot.style.backgroundColor = '#' + sw.hex.toString(16).padStart(6, '0');
            btn.appendChild(dot);
            btn.title = sw.name;
            btn.setAttribute('aria-label', sw.name);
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

    toggleDrawer() {
        this.closeMenu();
        this._dom.drawer.classList.toggle('hidden');
    }
    closeDrawer() { this._dom.drawer.classList.add('hidden'); }
    closeMenu() { if (this._dom.menu.open) this._dom.menu.close(); }

    setHudHidden(hidden) {
        this.isHudHidden = hidden;
        this.closeMenu();
        this._dom.hud.classList.toggle('hidden-hud', hidden);
        this._dom.restore.classList.toggle('hidden', !hidden);
    }

    updateFPS(fps) {
        if (!this._dom.fps) return;
        this._dom.fps.textContent = `${fps} FPS`;
    }

    updateLevelInfo(title, subtitle, levelNum) {
        let name = title;
        document.querySelectorAll('.btn-level[data-level]').forEach(btn => {
            const on = parseInt(btn.getAttribute('data-level'), 10) === levelNum;
            btn.classList.toggle('active', on);
            if (on) name = btn.textContent;
        });
        document.getElementById('level-title').textContent = name;
    }

    updateCameraUI(mode) {
        document.querySelectorAll('.cam-pill[data-cam]').forEach(p => {
            p.classList.toggle('active', p.getAttribute('data-cam') === mode);
        });
    }

    updateTimeUI(preset) {
        const map = { day: 'Siang', golden: 'Sore', night: 'Malam' };
        document.getElementById('time-label').textContent = map[preset] || map.day;
    }

    updateGearUI(gear) {
        document.querySelectorAll('.gear-ind[data-gear]').forEach(el => {
            el.classList.toggle('active', el.getAttribute('data-gear') === gear);
        });
    }

    updateToggleButtons({ trajectoryActive, mirrorsEnabled, muted }) {
        const set = (id, on) => document.getElementById(id).setAttribute('aria-checked', String(on));
        set('btn-toggle-trajectory', trajectoryActive);
        set('btn-toggle-mirrors', mirrorsEnabled);
        set('btn-toggle-sound', !muted);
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
            const ratio = Math.min(1, kmh / (physics.maxSpeedForward * 3.6));
            d.speedArc.style.strokeDashoffset = (237 - ratio * 237).toFixed(1);
            d.speedArc.style.opacity = kmh > 0 ? '1' : '0';
            this._lastKmh = kmh;
        }

        const tStr = `${String(Math.floor(physics.elapsedTime / 60)).padStart(2, '0')}:${String(Math.floor(physics.elapsedTime % 60)).padStart(2, '0')}`;
        if (tStr !== this._lastTimer) {
            d.timer.textContent = tStr;
            this._lastTimer = tStr;
        }

        const health = Math.max(0, 100 - physics.damage);
        if (health !== this._lastHealth) {
            d.dmgText.textContent = `${health}%`;
            d.dmgText.style.color = health > 70 ? '' : health > 35 ? '#6B4F17' : '#7A3527';
            this._lastHealth = health;
        }

        const blink = physics.signalBlinkOn;
        const onL = Boolean((physics.leftSignal || physics.hazard) && blink);
        const onR = Boolean((physics.rightSignal || physics.hazard) && blink);
        d.sigL.classList.toggle('signal-on', onL);
        d.sigR.classList.toggle('signal-on', onR);
        d.blinkL.classList.toggle('signal-on', onL);
        d.blinkR.classList.toggle('signal-on', onR);
        d.hazard.setAttribute('aria-checked', String(Boolean(physics.hazard)));
        d.headlight.setAttribute('aria-checked', String(Boolean(physics.headlightsOn)));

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
                ? '#DADAD3'
                : dist < 0.45 ? '#9E4A3B' : dist < 1.15 ? '#B58938' : '#2E5A4C';
        }

        const frontDist = Math.min(sensors[0].distance, sensors[1].distance, sensors[2].distance);
        const rearDist = Math.min(sensors[3].distance, sensors[4].distance, sensors[5].distance);
        d.distF.textContent = frontDist < sensors[0].maxDistance ? `${frontDist.toFixed(1)}m` : '--';
        d.distR.textContent = rearDist < sensors[3].maxDistance ? `${rearDist.toFixed(1)}m` : '--';
        d.distF.setAttribute('fill', frontDist < 0.45 ? '#7A3527' : frontDist < 1.15 ? '#6B4F17' : '#6B6B64');
        d.distR.setAttribute('fill', rearDist < 0.45 ? '#7A3527' : rearDist < 1.15 ? '#6B4F17' : '#6B6B64');

        const showBackup = Boolean(options.showBackupCam) && !this.isHudHidden;
        d.backupCard.classList.toggle('hidden', !showBackup);
        if (showBackup) {
            d.backupBadge.textContent = rearDist < sensors[3].maxDistance ? `${rearDist.toFixed(2)} m` : 'Kosong';
            d.backupBadge.style.color = rearDist < 0.45 ? '#7A3527' : rearDist < 1.15 ? '#6B4F17' : '#244A3E';
            const shift = -steerRatio * 68;
            d.curveL.setAttribute('d', `M 52 178 Q ${72 + shift * 0.45} 112 ${96 + shift} 58`);
            d.curveR.setAttribute('d', `M 268 178 Q ${248 + shift * 0.45} 112 ${224 + shift} 58`);
        }

        d.mirrors.classList.toggle('hidden', !options.showMirrors || this.isHudHidden);
    }

    showWinScorecard(scoreData, currentLevel, maxLevel, onNext, onRetry, onRestartAll) {
        this.closeMenu();
        const modal = document.getElementById('game-modal');
        const starsEl = document.getElementById('modal-stars');
        starsEl.textContent = '★'.repeat(scoreData.stars) + '☆'.repeat(3 - scoreData.stars);
        starsEl.classList.remove('hidden');
        document.getElementById('modal-title').textContent = scoreData.stars === 3
            ? 'Parkir sempurna'
            : scoreData.stars === 2 ? 'Parkir rapi' : 'Parkir selesai';
        document.getElementById('modal-score').textContent = `${scoreData.total}/100`;
        document.getElementById('modal-message').textContent = scoreData.stars === 3 ? '' : scoreData.comment;

        const gridEl = document.getElementById('score-breakdown');
        gridEl.innerHTML = `
            <div class="score-cell"><span>Presisi</span><strong>${scoreData.alignmentPct}%</strong></div>
            <div class="score-cell"><span>Bodi</span><strong>${100 - scoreData.damage}%</strong></div>
            <div class="score-cell"><span>Patok roboh</span><strong>${scoreData.conesHit}</strong></div>
            <div class="score-cell"><span>Koreksi</span><strong>${scoreData.shunts}×</strong></div>
            <div class="score-cell"><span>Waktu</span><strong>${scoreData.timeText}</strong></div>
            <div class="score-cell"><span>Sein</span><strong>${scoreData.usedSignal ? 'Ya' : 'Tidak'}</strong></div>
        `;
        gridEl.classList.remove('hidden');

        const btnSec = document.getElementById('modal-btn-secondary');
        btnSec.classList.remove('hidden');
        btnSec.textContent = 'Ulangi';
        btnSec.onclick = () => { this.hideModal(); onRetry(); };

        const btnMain = document.getElementById('modal-btn-action');
        if (currentLevel < maxLevel) {
            btnMain.textContent = 'Lanjut';
            btnMain.onclick = () => { this.hideModal(); onNext(); };
        } else {
            btnMain.textContent = 'Dari awal';
            btnMain.onclick = () => { this.hideModal(); onRestartAll(); };
        }
        modal.classList.remove('hidden');
    }

    showCrashScreen(damage, onReset) {
        this.closeMenu();
        const modal = document.getElementById('game-modal');
        document.getElementById('modal-stars').classList.add('hidden');
        document.getElementById('modal-score').textContent = '';
        document.getElementById('modal-title').textContent = 'Rusak berat';
        document.getElementById('modal-message').textContent = `Kerusakan ${damage}%. Lebih pelan saat manuver sempit.`;
        document.getElementById('score-breakdown').classList.add('hidden');
        document.getElementById('modal-btn-secondary').classList.add('hidden');
        const btnMain = document.getElementById('modal-btn-action');
        btnMain.textContent = 'Coba lagi';
        btnMain.onclick = () => { this.hideModal(); onReset(); };
        modal.classList.remove('hidden');
    }

    hideModal() { document.getElementById('game-modal').classList.add('hidden'); }
}
