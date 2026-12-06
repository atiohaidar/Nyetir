/**
 * levels.js — NYETIR 3.0
 * 5 Skenario Nyata Lapangan Indonesia untuk Hatchback, MPV/SUV, dan Truk Kontainer 40FT.
 */

const standardParallel = {
    playerStart: { x: 0, y: 3.4, theta: 0 },
    target: { x: 11.0, y: 0.0, width: 2.35, length: 5.3, theta: 0 },
    obstacles: [
        { type: 'car', variant: 'mpv', x: 17.0, y: 0.0, width: 1.84, length: 4.58, theta: 0, color: 0xf1f4f8, plate: 'B 1482 KJD' },
        { type: 'car', variant: 'sedan', x: 4.9, y: 0.0, width: 1.80, length: 4.54, theta: 0, color: 0x47515e, plate: 'D 1109 VZA' },
        { type: 'curb', x: 11.0, y: -1.85, width: 0.28, length: 34, theta: 0 },
        { type: 'cone', x: 14.0, y: -1.32, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', x: 8.0,  y: -1.32, width: 0.36, length: 0.36, theta: 0 }
    ]
};

const standardMallBay = {
    playerStart: { x: 0, y: 9.2, theta: 0 },
    target: { x: 11.2, y: 2.6, width: 2.45, length: 5.1, theta: -Math.PI / 2 },
    obstacles: [
        { type: 'car', variant: 'mpv', x: 5.9, y: 2.6, width: 1.84, length: 4.58, theta: -Math.PI / 2, color: 0x1a1d24, plate: 'B 2190 PQR' },
        { type: 'car', variant: 'sedan', x: 8.55, y: 2.6, width: 1.80, length: 4.54, theta: -Math.PI / 2, color: 0xa3adb8, plate: 'B 8821 ZZZ' },
        { type: 'car', variant: 'mpv', x: 13.85, y: 2.6, width: 1.84, length: 4.58, theta: -Math.PI / 2, color: 0x1d4b8f, plate: 'B 7012 KLM' },
        { type: 'car', variant: 'hatchback', x: 16.5, y: 2.6, width: 1.72, length: 4.02, theta: -Math.PI / 2, color: 0xc41e2e, plate: 'F 1923 AAB' },
        { type: 'stopper', x: 11.2, y: 0.45, width: 0.22, length: 1.8, theta: 0 },
        { type: 'curb', x: 11.2, y: -0.35, width: 0.30, length: 24, theta: 0 },
        { type: 'pillar', x: 3.4, y: 5.6, width: 0.70, length: 0.70, theta: 0 },
        { type: 'pillar', x: 19.2, y: 5.6, width: 0.70, length: 0.70, theta: 0 }
    ]
};

const standardSlalom = {
    playerStart: { x: -3.5, y: 1.8, theta: 0 },
    target: { x: 34, y: 0.0, width: 2.4, length: 5.3, theta: 0 },
    obstacles: [
        { type: 'cone', sensor: true, x: 6,  y: 0.0, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 12, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 18, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 24, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 30, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
        { type: 'curb', x: 17, y: 4.1,  width: 0.28, length: 48, theta: 0 },
        { type: 'curb', x: 17, y: -4.1, width: 0.28, length: 48, theta: 0 }
    ]
};

const standardGangSempit = {
    playerStart: { x: -4, y: 0.0, theta: 0 },
    target: { x: 20.5, y: 10.5, width: 2.4, length: 5.2, theta: Math.PI / 2 },
    obstacles: [
        { type: 'wall', x: 9.5, y: -3.3, width: 0.45, length: 28, theta: 0 },
        { type: 'wall', x: 5.5, y: 3.3, width: 0.45, length: 20, theta: 0 },
        { type: 'car', variant: 'hatchback', x: 3.5, y: 1.85, width: 1.72, length: 4.02, theta: 0, color: 0x1d4b8f, plate: 'B 1094 UUY' },
        { type: 'planter', x: 12.2, y: -2.2, width: 0.75, length: 1.8, theta: 0 },
        { type: 'wall', x: 23.6, y: 5.5, width: 0.45, length: 18, theta: Math.PI / 2 },
        { type: 'wall', x: 16.0, y: 9.2, width: 0.45, length: 12, theta: Math.PI / 2 },
        { type: 'cone', x: 16.5, y: 3.4, width: 0.36, length: 0.36, theta: 0 }
    ]
};

const standardLoadingDock = {
    playerStart: { x: 2, y: 9.8, theta: 0 },
    target: { x: 16, y: 2.2, width: 2.5, length: 5.4, theta: -Math.PI / 2 },
    obstacles: [
        { type: 'car', variant: 'mpv', x: 12.6, y: 2.2, width: 1.84, length: 4.58, theta: -Math.PI / 2, color: 0x47515e, plate: 'B 9321 KKA' },
        { type: 'car', variant: 'sedan', x: 19.4, y: 2.2, width: 1.80, length: 4.54, theta: -Math.PI / 2, color: 0xf1f4f8, plate: 'B 4412 EFG' },
        { type: 'stopper', x: 16.0, y: -0.1, width: 0.25, length: 2.0, theta: 0 },
        { type: 'cone', x: 14.3, y: 4.9, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', x: 17.7, y: 4.9, width: 0.36, length: 0.36, theta: 0 },
        { type: 'pillar', x: 8.5, y: 5.5, width: 0.75, length: 0.75, theta: 0 }
    ]
};

const satpasRamp = {
    xStart: 18,
    climbLen: 6.5,
    flatLen: 5.0,
    descendLen: 6.5,
    yCenter: 0,
    width: 4.4,
    height: 1.45
};

const satpasNarrowAndHill = {
    playerStart: { x: -11.5, y: 0.0, theta: 0 },
    target: { x: 45.5, y: 0.0, width: 2.5, length: 5.4, theta: 0 },
    ramp: satpasRamp,
    obstacles: [
        // Lorong Jalur Sempit (±16m) diapit patok sensor e-Drives kiri & kanan (toleransi ~70cm!)
        { type: 'cone', sensor: true, x: -2, y:  1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  2, y:  1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  6, y:  1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 10, y:  1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 14, y:  1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: -2, y: -1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  2, y: -1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  6, y: -1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 10, y: -1.75, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 14, y: -1.75, width: 0.36, length: 0.36, theta: 0 },
        // Patok pengarah finis setelah turun jembatan tanjakan
        { type: 'cone', sensor: true, x: 41.5, y:  2.2, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 41.5, y: -2.2, width: 0.36, length: 0.36, theta: 0 },
        { type: 'stopper', x: 48.2, y: 0.0, width: 0.24, length: 2.2, theta: Math.PI / 2 }
    ]
};

const satpasFullFreeArena = {
    playerStart: { x: -11.5, y: 0.0, theta: 0 },
    target: { x: 47.5, y: 12.6, width: 2.5, length: 5.3, theta: -Math.PI / 2 },
    ramp: satpasRamp,
    obstacles: [
        // Zona A: Jalur Sempit e-Drives menuju Jembatan Uji Tanjakan 3D
        { type: 'cone', sensor: true, x: -1, y:  1.85, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  5, y:  1.85, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 11, y:  1.85, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: -1, y: -1.85, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  5, y: -1.85, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 11, y: -1.85, width: 0.36, length: 0.36, theta: 0 },
        // Zona B: Lintasan Zig-Zag 4 Patok Sensor e-Drives (y = 13.4)
        { type: 'cone', sensor: true, x:  0, y: 13.4, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x:  6, y: 13.4, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 12, y: 13.4, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 18, y: 13.4, width: 0.36, length: 0.36, theta: 0 },
        // Zona C: Kotak Parkir Paralel dengan patok sudut e-Drives (x = 32, y = 12.0)
        { type: 'cone', sensor: true, x: 28.8, y: 10.6, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 35.2, y: 10.6, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 28.8, y: 13.4, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 35.2, y: 13.4, width: 0.36, length: 0.36, theta: 0 },
        // Zona D: Parkir Seri (Garasi) dengan patok pembatas kiri-kanan + wheel stopper
        { type: 'cone', sensor: true, x: 44.8, y: 15.2, width: 0.36, length: 0.36, theta: 0 },
        { type: 'cone', sensor: true, x: 50.2, y: 15.2, width: 0.36, length: 0.36, theta: 0 },
        { type: 'stopper', x: 47.5, y: 10.2, width: 0.24, length: 2.0, theta: 0 }
    ]
};

export const LEVELS = {
    1: {
        title: 'Boulevard Ruko: Parkir Paralel',
        subtitle: 'Tepi Jalan Ruko • Masuk rapi tanpa menyentuh patok',
        hatchback: standardParallel,
        mpv: standardParallel,
        trailer: {
            playerStart: { x: -6, y: 6.5, theta: 0 },
            target: { x: 14, y: 0.0, width: 2.8, length: 9.2, theta: 0 },
            obstacles: [
                { type: 'car', variant: 'mpv', x: 27.5, y: 0.0, width: 1.84, length: 4.58, theta: 0, color: 0xf1f4f8, plate: 'B 1482 KJD' },
                { type: 'car', variant: 'sedan', x: 0.5, y: 0.0, width: 1.80, length: 4.54, theta: 0, color: 0x47515e, plate: 'B 5510 DFR' },
                { type: 'curb', x: 14, y: -2.1, width: 0.30, length: 42, theta: 0 },
                { type: 'cone', x: 20.0, y: -1.5, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone', x: 8.0,  y: -1.5, width: 0.36, length: 0.36, theta: 0 }
            ]
        }
    },
    2: {
        title: 'Parkiran Mall: Mundur Seri 90°',
        subtitle: 'Area Kanopi Mall • Mundur pas di ganjalan ban',
        hatchback: standardMallBay,
        mpv: standardMallBay,
        trailer: {
            playerStart: { x: -5, y: 13.0, theta: 0 },
            target: { x: 14, y: 3.8, width: 2.9, length: 8.6, theta: -Math.PI / 2 },
            obstacles: [
                { type: 'car', variant: 'mpv', x: 8.0, y: 3.8, width: 1.84, length: 4.58, theta: -Math.PI / 2, color: 0x1a1d24, plate: 'B 2190 PQR' },
                { type: 'car', variant: 'sedan', x: 20.0, y: 3.8, width: 1.80, length: 4.54, theta: -Math.PI / 2, color: 0x1d4b8f, plate: 'B 7012 KLM' },
                { type: 'stopper', x: 14.0, y: -0.2, width: 0.28, length: 2.4, theta: 0 },
                { type: 'curb', x: 14.0, y: -0.8, width: 0.35, length: 26, theta: 0 },
                { type: 'pillar', x: 2.5, y: 7.0, width: 0.80, length: 0.80, theta: 0 }
            ]
        }
    },
    3: {
        title: 'SATPAS SIM A: Slalom Zig-Zag',
        subtitle: 'Lapangan SATPAS e-Drives • Lewati 5 patok sensor tanpa merah',
        hatchback: standardSlalom,
        mpv: standardSlalom,
        trailer: {
            playerStart: { x: -4, y: 2.6, theta: 0 },
            target: { x: 46, y: 0.0, width: 2.8, length: 9.0, theta: 0 },
            obstacles: [
                { type: 'cone', sensor: true, x: 10, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone', sensor: true, x: 22, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone', sensor: true, x: 34, y: 0.0, width: 0.36, length: 0.36, theta: 0 },
                { type: 'curb', x: 22, y: 5.2,  width: 0.30, length: 58, theta: 0 },
                { type: 'curb', x: 22, y: -5.2, width: 0.30, length: 58, theta: 0 }
            ]
        }
    },
    4: {
        title: 'Gang Sempit Perumahan',
        subtitle: 'Tikungan 90° • Jaga overhang depan & bodi samping',
        hatchback: standardGangSempit,
        mpv: standardGangSempit,
        trailer: {
            playerStart: { x: -6, y: 0.0, theta: 0 },
            target: { x: 26, y: 12.5, width: 2.9, length: 9.0, theta: Math.PI / 2 },
            obstacles: [
                { type: 'wall', x: 12, y: -4.5, width: 0.45, length: 36, theta: 0 },
                { type: 'wall', x: 6,  y: 4.5,  width: 0.45, length: 24, theta: 0 },
                { type: 'planter', x: 14, y: -3.4, width: 0.8, length: 2.0, theta: 0 },
                { type: 'wall', x: 30.5, y: 6.5, width: 0.45, length: 22, theta: Math.PI / 2 },
                { type: 'wall', x: 20.5, y: 11.5, width: 0.45, length: 14, theta: Math.PI / 2 },
                { type: 'cone', x: 21.0, y: 4.6, width: 0.36, length: 0.36, theta: 0 }
            ]
        }
    },
    5: {
        title: 'Loading Dock Logistik',
        subtitle: 'Dermaga Gudang • Mundur presisi ke pintu bongkar muat',
        hatchback: standardLoadingDock,
        mpv: standardLoadingDock,
        trailer: {
            playerStart: { x: -5, y: 13.0, theta: 0 },
            target: { x: 16, y: 2.6, width: 2.9, length: 8.8, theta: -Math.PI / 2 },
            obstacles: [
                { type: 'pillar', x: 11.2, y: 0.5, width: 0.75, length: 0.75, theta: 0 },
                { type: 'pillar', x: 20.8, y: 0.5, width: 0.75, length: 0.75, theta: 0 },
                { type: 'cone',   x: 13.6, y: 6.8, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone',   x: 18.4, y: 6.8, width: 0.36, length: 0.36, theta: 0 },
                { type: 'stopper', x: 16.0, y: -1.4, width: 0.30, length: 2.5, theta: 0 }
            ]
        }
    },
    6: {
        title: 'SATPAS: Jalur Sempit & Tanjakan',
        subtitle: 'Ujian SIM A e-Drives • Lorong patok -> Stop di Tanjakan 3D -> Finis',
        hatchback: satpasNarrowAndHill,
        mpv: satpasNarrowAndHill,
        trailer: {
            playerStart: { x: -13.0, y: 0.0, theta: 0 },
            target: { x: 46.0, y: 0.0, width: 2.9, length: 9.0, theta: 0 },
            ramp: satpasRamp,
            obstacles: [
                { type: 'cone', sensor: true, x: 0,  y:  2.4, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone', sensor: true, x: 10, y:  2.4, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone', sensor: true, x: 0,  y: -2.4, width: 0.36, length: 0.36, theta: 0 },
                { type: 'cone', sensor: true, x: 10, y: -2.4, width: 0.36, length: 0.36, theta: 0 }
            ]
        }
    },
    7: {
        title: 'Arena SATPAS: Full Sirkuit SIM A',
        subtitle: 'Latihan Bebas 4 Materi • Jalur Sempit, Zig-Zag, Parkir & Tanjakan 3D',
        hatchback: satpasFullFreeArena,
        mpv: satpasFullFreeArena,
        trailer: satpasFullFreeArena
    }
};
