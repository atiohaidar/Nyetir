/**
 * world/maps/ruko.js — Skenario 1: Boulevard Ruko / Cafe 2-Lantai (Parkir Paralel Tepi Jalan)
 */
import { createIndonesianRuko, createRoadSign, createSecurityBooth } from '../props.js';

export function buildRukoMap(ctx) {
    const { addMesh, isNight, road, rukoMaterials } = ctx;
    const { addRoadLine, addZebraCross, addSidewalk, paintWhite, paintYellow } = road;

    for (let dx = -24; dx <= 54; dx += 4.5) addRoadLine(dx, 6.2, 0.14, 2.2, 0, paintWhite);
    addRoadLine(15, 11.4, 0.15, 90, 0, paintYellow);
    addZebraCross(-9.5, 6.2, 7.6);
    addZebraCross(28.0, 6.2, 7.6);
    addSidewalk(15, -4.4, 4.8, 92);
    addSidewalk(15, 14.5, 4.4, 92);

    [
        { x: -10, name: 'KOPI NUSANTARA', accent: '#3b281c' },
        { x: 2,   name: 'BAKERY & CAFE',  accent: '#7c2d12' },
        { x: 14,  name: 'MINIMARKET 24J', accent: '#1e3a8a' },
        { x: 26,  name: 'APOTEK SEHAT',   accent: '#065f46' },
        { x: 38,  name: 'RESTO PADANG',   accent: '#991b1b' }
    ].forEach((sh) => {
        const r = createIndonesianRuko(sh.x, -11.2, sh.name, sh.accent, isNight, Math.PI);
        addMesh(r.group);
        rukoMaterials.push(r.frontMeta);
    });

    [
        { x: -6, name: 'OPTIK MODERN', accent: '#1e293b' },
        { x: 10, name: 'BANK MANDIRI', accent: '#0f3d7a' },
        { x: 26, name: 'FITNESS CLUB', accent: '#374151' }
    ].forEach((sh) => {
        const r = createIndonesianRuko(sh.x, 21.2, sh.name, sh.accent, isNight, 0);
        addMesh(r.group);
        rukoMaterials.push(r.frontMeta);
    });

    addMesh(createRoadSign('P', 19.5, -2.5, Math.PI));
    addMesh(createRoadSign('20', -13.0, -2.5, Math.PI));
    addMesh(createSecurityBooth(-22, -4.4));

    return {
        lampCoords: [[-12, -3.1, 0], [8, -3.1, 0], [28, -3.1, 0], [2, 14.6, Math.PI], [24, 14.6, Math.PI]],
        treeCoords: [[-16, -5.6], [-4, -5.6], [11, -5.6], [23, -5.6], [35, -5.6], [-10, 15.8], [12, 15.8], [32, 15.8]]
    };
}
