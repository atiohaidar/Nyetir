/**
 * world/maps/gudang.js — Skenario 5: Kawasan Pergudangan & Loading Dock Logistik
 */
import * as THREE from 'three';
import { getConcreteTextures, getHazardStripeTexture } from '../../textures/index.js';
import { createRoadSign, createPerimeterFence } from '../props.js';

function createWarehouseDock(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const concrete = getConcreteTextures(4, 2);
    const wallMat = new THREE.MeshStandardMaterial({ map: concrete.map, bumpMap: concrete.bumpMap, roughness: 0.88 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.48 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.55 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: getHazardStripeTexture(2, 1), roughness: 0.6 });

    const building = new THREE.Mesh(new THREE.BoxGeometry(28, 7.2, 11), wallMat);
    building.position.set(0, 3.6, 5.5);
    building.receiveShadow = true;
    group.add(building);

    const slopeGeo = new THREE.BoxGeometry(28.6, 0.22, 6.4);
    const slopeF = new THREE.Mesh(slopeGeo, roofMat);
    slopeF.position.set(0, 7.85, 2.75);
    slopeF.rotation.x = -0.24;
    group.add(slopeF);
    const slopeB = new THREE.Mesh(slopeGeo, roofMat);
    slopeB.position.set(0, 7.85, 8.25);
    slopeB.rotation.x = 0.24;
    group.add(slopeB);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(28.7, 0.26, 0.38), doorMat);
    ridge.position.set(0, 8.62, 5.5);
    group.add(ridge);

    [-7.8, 0, 7.8].forEach((dx) => {
        const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 0.2), doorMat);
        door.position.set(dx, 2.8, -0.04);
        group.add(door);

        const dockBump = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 0.45), hazardMat);
        dockBump.position.set(dx, 0.5, -0.1);
        group.add(dockBump);
    });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.28, 3.0), doorMat);
    canopy.position.set(0, 5.1, -1.2);
    group.add(canopy);

    return group;
}

function createStackedYardContainers(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    const colors = [0x991b1b, 0x065f46, 0x1e3a8a];
    [
        [0, 1.25, 0, colors[0]],
        [0, 3.75, 0.2, colors[1]],
        [3.1, 1.25, -0.4, colors[2]]
    ].forEach(([cx, cy, cz, col]) => {
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(2.45, 2.5, 6.2),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.35 })
        );
        m.position.set(cx, cy, cz);
        group.add(m);
    });
    return group;
}

export function buildGudangMap(ctx) {
    const { addMesh, road, scenarioConfig } = ctx;
    const { addRoadLine, addSidewalk, paintYellow } = road;

    addRoadLine(16, 10.5, 0.16, 80, 0, paintYellow);
    addRoadLine(16, -2.8, 0.16, 80, 0, paintYellow);
    addSidewalk(16, -5.8, 4.2, 82);
    addSidewalk(16, 17.5, 4.2, 82);

    addMesh(createWarehouseDock(scenarioConfig.target.x, scenarioConfig.target.y - 4.8));
    addMesh(createStackedYardContainers(-18, -10.5));
    addMesh(createRoadSign('20', -8, -3.8, Math.PI));
    addMesh(createPerimeterFence(19.6, 88, 16));

    return {
        lampCoords: [[-10, -4.6, 0], [34, -4.6, 0], [0, 16.4, Math.PI], [28, 16.4, Math.PI]],
        treeCoords: [[-16, 18.6], [14, 18.6], [40, 18.6]]
    };
}
