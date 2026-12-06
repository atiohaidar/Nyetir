/**
 * world/maps/index.js — Clean Map Router & Barrel Export for NYETIR World Modules
 */

import {
    createRoadBaseAndHelpers,
    createCobraStreetLight,
    createRealisticTropicalTree,
    buildDistantSkyline
} from '../props.js';
import { buildRukoMap } from './ruko.js';
import { buildMallMap } from './mall.js';
import { buildSatpasArenaMap } from './satpasArena.js';
import { buildPerumahanMap } from './perumahan.js';
import { buildGudangMap } from './gudang.js';

export {
    createTargetSpot,
    createTrafficConeMesh,
    createCurbObstacleMesh,
    createWheelStopperMesh,
    createConcreteWallOrPillarMesh,
    createPlanterObstacleMesh
} from '../props.js';

const MAP_BUILDERS = {
    1: buildRukoMap,
    2: buildMallMap,
    3: buildSatpasArenaMap,
    4: buildPerumahanMap,
    5: buildGudangMap,
    6: buildSatpasArenaMap,
    7: buildSatpasArenaMap
};

export function buildScenarioEnvironment(scene, levelId, scenarioConfig, timeOfDay = 'day') {
    const sceneryMeshes = [];
    const dynamicLights = [];
    const streetLampBulbs = [];
    const streetLampHalos = [];
    const rukoMaterials = [];
    const satpasFacades = [];
    const policeRotators = [];
    const isNight = timeOfDay === 'night';

    const addMesh = (obj) => {
        scene.add(obj);
        sceneryMeshes.push(obj);
        return obj;
    };

    const isLargeSatpas = levelId === 6 || levelId === 7;
    const road = createRoadBaseAndHelpers(
        addMesh,
        isNight,
        isLargeSatpas
            ? { roadW: 132, roadD: 92, roadX: 20, roadZ: -6 }
            : { roadW: 116, roadD: 78, roadX: 16, roadZ: -4 }
    );

    const builder = MAP_BUILDERS[levelId] || buildRukoMap;
    const { lampCoords = [], treeCoords = [] } = builder({
        scene,
        addMesh,
        isNight,
        road,
        levelId,
        scenarioConfig,
        rukoMaterials,
        satpasFacades,
        policeRotators
    });

    // Pasang Lampu PJU Lengkung (Maks 3 PointLight aktif agar 60 FPS locked di malam hari!)
    lampCoords.forEach(([lx, lyPhys, rotY], idx) => {
        const lampObj = createCobraStreetLight(lx, lyPhys, rotY, isNight, idx < 3);
        addMesh(lampObj.group);
        if (lampObj.light) dynamicLights.push(lampObj.light);
        if (lampObj.bulbMat) streetLampBulbs.push(lampObj.bulbMat);
        if (lampObj.haloSprite) streetLampHalos.push(lampObj.haloSprite);
    });

    // Pasang Pohon Tropis Rindang
    treeCoords.forEach(([tx, tyPhys], i) => {
        addMesh(createRealisticTropicalTree(tx, tyPhys, 0.92 + (i % 3) * 0.16, i * 19 + 7));
    });

    // Distant City Horizon & Estate Perimeter Wall
    buildDistantSkyline(addMesh);

    return {
        sceneryMeshes,
        dynamicLights,
        roadMaterial: road.roadMaterial,
        streetLampBulbs,
        streetLampHalos,
        rukoMaterials,
        satpasFacades,
        policeRotators
    };
}
