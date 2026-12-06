/**
 * world/maps/satpasArena.js
 * Arena Resmi SATPAS SIM A Korlantas Polri (Sistem E-Drives):
 * - Skenario 3: Ujian SIM A — Slalom Zig-Zag e-Drives
 * - Skenario 6: Ujian SIM A — Jalur Sempit & Jembatan Tanjakan 3D + Parkir Seri
 * - Skenario 7: Arena SATPAS — Latihan Bebas Full Sirkuit (4 Materi Resmi sekaligus!)
 * Lengkap dengan Gedung SATPAS Monitoring Center, Gapura Polri, Mobil Polisi Satlantas (rotator biru-biru!),
 * Papan LED E-Drives, Tenda Penguji, Yellow Box Junction, & Jembatan Tanjakan 3D!
 */

import { createRoadSign, createPerimeterFence, createSecurityBooth } from '../props.js';
import {
    createSatpasMainBuilding,
    createSatpasGapura,
    createEDrivesScoreboard,
    createSatpasTent,
    createSatpasHillRamp
} from '../satpasProps.js';
import { createPolicePatrolCar } from '../../vehicles/policeCar.js';

export function buildSatpasArenaMap(ctx) {
    const { addMesh, isNight, road, levelId, scenarioConfig, satpasFacades, policeRotators } = ctx;
    const { addRoadLine, addAsphaltStencil, addYellowBox, addSidewalk, paintWhite, paintYellow } = road;

    const isFullArena = levelId === 6 || levelId === 7;

    if (!isFullArena) {
        // SKENARIO 3: Lapangan SATPAS Slalom Zig-Zag E-Drives (upgraded dengan Gedung SATPAS & Mobil Polisi!)
        addRoadLine(22, 4.2, 0.16, 72, 0, paintYellow);
        addRoadLine(22, -4.2, 0.16, 72, 0, paintYellow);
        for (let dx = -6; dx <= 54; dx += 4) addRoadLine(dx, 0, 0.10, 1.5, 0, paintWhite);
        addAsphaltStencil('START', -1.8, 0, 4.2, 1.25, -Math.PI / 2, '#f8fafc');
        addAsphaltStencil('ZIG-ZAG', 14.5, 2.5, 5.2, 1.35, -Math.PI / 2, '#facc15');
        addYellowBox(34, 0, 6.4, 6.4);

        addSidewalk(20, -9.2, 4.2, 86);
        addSidewalk(20, 9.2, 4.2, 86);

        // Gedung Utama SATPAS + Monitoring Center di sisi kanan lapangan
        const mainBldg = createSatpasMainBuilding(16, -18.5, isNight, Math.PI);
        addMesh(mainBldg.group);
        satpasFacades.push(mainBldg.facadeMat);

        // Gapura Masuk SATPAS tepat di awal lintasan!
        addMesh(createSatpasGapura(1.2, 0, 11.4, Math.PI / 2));

        // Papan LED Digital E-Drives + Tenda Penguji Biru
        addMesh(createEDrivesScoreboard(12, 10.6, 0));
        addMesh(createSatpasTent(6, -9.8));
        addMesh(createSatpasTent(32, -9.8));
        addMesh(createRoadSign('SATPAS', -6, -7.2, Math.PI));
        addMesh(createRoadSign('20', -6, 7.2, 0));

        // 2 Mobil Patroli Polisi Satlantas (Rotator Biru-Biru resmi UU 22/2009!)
        const pol1 = createPolicePatrolCar('sedan', '1204', 'VII');
        pol1.group.position.set(18, 0, 8.8); // yPhys = -8.8 (parkir rapi di tepi trotoar gedung SATPAS!)
        pol1.group.rotation.y = Math.PI / 2;
        addMesh(pol1.group);
        policeRotators.push(pol1.rotator);

        const pol2 = createPolicePatrolCar('mpv', '2108', '00');
        pol2.group.position.set(25.5, 0, -9.4); // yPhys = +9.4 (sisi seberang mengawasi lintasan!)
        pol2.group.rotation.y = -Math.PI / 2;
        addMesh(pol2.group);
        policeRotators.push(pol2.rotator);

        addMesh(createPerimeterFence(-13.8, 92, 20));

        return {
            lampCoords: [[-6, -7.8, 0], [18, -7.8, 0], [42, -7.8, 0], [10, 8.2, Math.PI], [34, 8.2, Math.PI]],
            treeCoords: [[-12, -11.6], [-2, -11.6], [36, -11.6], [-8, 12.2], [20, 12.2], [40, 12.2]]
        };
    }

    // =========================================================================
    // SKENARIO 6 & 7: FULL ARENA SATPAS POLRI (E-DRIVES) — 4 MATERI RESMI SIM A!
    // =========================================================================
    // Lapangan terbuka luas (x: -22..68, yPhys: -20..28) dengan zona-zona jelas:
    //  - Zona A (yPhys = 0):    Jalur Sempit (±24m) -> Jembatan Uji Tanjakan 3D (x = 18..36) -> Parkir Seri!
    //  - Zona B (yPhys = 13.5): Lintasan Zig-Zag Slalom & Parkir Paralel (aktif penuh di Skenario 7!)
    //  - Sisi Selatan (yPhys = -12..-22): Gedung Utama SATPAS + Monitoring Center + Parkir Mobil Polisi!

    // Marka Jalur Utama Selatan (Jalur Sempit -> Tanjakan 3D -> Parkir Seri)
    addRoadLine(16, 4.2, 0.16, 78, 0, paintYellow);
    addRoadLine(16, -4.2, 0.16, 78, 0, paintYellow);
    addRoadLine(4, 1.65, 0.12, 18, 0, paintWhite);
    addRoadLine(4, -1.65, 0.12, 18, 0, paintWhite);
    addAsphaltStencil('START', -7.2, 0, 4.0, 1.2, -Math.PI / 2, '#f8fafc');
    addAsphaltStencil('JALUR SEMPIT', 4, 0, 5.8, 1.05, 0, '#f8fafc');
    addAsphaltStencil('TANJAKAN', 15.2, 0, 4.2, 1.1, -Math.PI / 2, '#facc15');
    addYellowBox(44.5, 0, 7.2, 7.2);

    // Marka Zona Utara (Lintasan Zig-Zag + Kotak Parkir Paralel & Parkir Seri untuk latihan setir!)
    addRoadLine(18, 17.8, 0.16, 74, 0, paintYellow);
    addRoadLine(18, 8.8, 0.14, 74, 0, paintWhite);
    addAsphaltStencil('ZIG-ZAG', 6, 13.4, 5.2, 1.3, 0, '#facc15');
    addAsphaltStencil('PARKIR PARALEL', 32, 16.0, 6.8, 1.0, 0, '#f8fafc');
    addAsphaltStencil('PARKIR SERI', 48, 8.0, 5.4, 1.1, 0, '#f8fafc');

    // Kotak Garis Putih Parkir Paralel & Parkir Seri di zona latihan
    addRoadLine(32, 13.4, 0.12, 5.8, 0, paintWhite);
    addRoadLine(32, 10.6, 0.12, 5.8, 0, paintWhite);
    addRoadLine(29.1, 12.0, 0.12, 2.8, Math.PI / 2, paintWhite);
    addRoadLine(34.9, 12.0, 0.12, 2.8, Math.PI / 2, paintWhite);

    for (let bx = 43.5; bx <= 51.5; bx += 2.65) {
        addRoadLine(bx, 12.6, 0.11, 5.4, Math.PI / 2, paintWhite);
    }

    // Trotoar keliling arena
    addSidewalk(20, -10.0, 4.4, 96);
    addSidewalk(20, 22.0, 4.2, 96);

    // JEMBATAN UJI TANJAKAN 3D (Real Elevation Ramp!)
    if (scenarioConfig.ramp) {
        addMesh(createSatpasHillRamp(scenarioConfig.ramp));
    }

    // Gedung Utama SATPAS + Ruang Monitoring Center E-Drives
    const mainBldg = createSatpasMainBuilding(16, -20.0, isNight, Math.PI);
    addMesh(mainBldg.group);
    satpasFacades.push(mainBldg.facadeMat);

    // Gapura Masuk Utama SATPAS (posisi pas agar spanduk terbaca utuh dari garis START!)
    addMesh(createSatpasGapura(-1.8, 0, 11.4, Math.PI / 2));

    // Papan LED Digital E-Drives, Tenda Penguji, Pos Jaga & Rambu
    addMesh(createEDrivesScoreboard(36, -11.5, Math.PI));
    addMesh(createEDrivesScoreboard(16, 23.2, 0));
    addMesh(createSatpasTent(46, -10.8));
    addMesh(createSatpasTent(-6, 22.8));
    addMesh(createSecurityBooth(-19, -10.2));
    addMesh(createRoadSign('SATPAS', -11.5, -7.8, Math.PI));
    addMesh(createRoadSign('20', -11.5, 19.6, 0));

    // 3 Mobil Patroli Polisi Satlantas Polri di sekitar Arena SATPAS (Rotator Biru-Biru hidup!)
    [
        { variant: 'sedan', unit: '1204', polda: 'VII', x: -1.5, yPhys: -8.6, rotY: Math.PI / 2 },
        { variant: 'mpv',   unit: '2108', polda: '00',  x: 30.0, yPhys: -8.6, rotY: Math.PI / 2 },
        { variant: 'sedan', unit: '1509', polda: 'VII', x: 4.0,  yPhys: 20.6, rotY: -Math.PI / 2 }
    ].forEach((pc) => {
        const pol = createPolicePatrolCar(pc.variant, pc.unit, pc.polda);
        pol.group.position.set(pc.x, 0, -pc.yPhys);
        pol.group.rotation.y = pc.rotY;
        addMesh(pol.group);
        policeRotators.push(pol.rotator);
    });

    addMesh(createPerimeterFence(-24.8, 100, 20));

    return {
        lampCoords: [[-10, -8.5, 0], [18, -8.5, 0], [46, -8.5, 0], [0, 21.0, Math.PI], [34, 21.0, Math.PI]],
        treeCoords: [[-16, -13.0], [34, -13.5], [56, -13.0], [-14, 24.5], [22, 24.5], [52, 24.5]]
    };
}
