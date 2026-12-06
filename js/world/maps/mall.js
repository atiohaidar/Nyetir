/**
 * world/maps/mall.js — Skenario 2: Parkiran Outdoor Mall dengan Kanopi Carport Baja
 */
import * as THREE from 'three';
import { createRoadSign } from '../props.js';

function createMallParkingCanopy(x, yPhys, lengthX) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, roughness: 0.45, metalness: 0.25, transparent: true, opacity: 0.88
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(lengthX, 0.14, 5.4), roofMat);
    roof.position.set(0, 3.45, 0);
    roof.rotation.x = -0.06;
    roof.castShadow = true;
    group.add(roof);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(lengthX, 0.22, 0.22), steelMat);
    beam.position.set(0, 3.30, 2.1);
    group.add(beam);

    for (let px = -lengthX / 2 + 1.5; px <= lengthX / 2 - 1.5; px += 5.5) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.35, 0.22), steelMat);
        post.position.set(px, 1.675, 2.35);
        post.castShadow = true;
        group.add(post);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 4.2), steelMat);
        arm.position.set(px, 3.30, 0.3);
        group.add(arm);
    }
    return group;
}

function createMallEntranceBuilding(x, yPhys) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe5e2dc, roughness: 0.82 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162b40, roughness: 0.08, metalness: 0.25, clearcoat: 1.0 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });

    const main = new THREE.Mesh(new THREE.BoxGeometry(36, 9.5, 10), wallMat);
    main.position.y = 4.75;
    main.receiveShadow = true;
    group.add(main);

    const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(16, 7.2, 0.3), glassMat);
    atriumGlass.position.set(0, 4.0, -5.05);
    group.add(atriumGlass);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.45, 4.2), accentMat);
    canopy.position.set(0, 4.2, -6.8);
    group.add(canopy);

    return group;
}

export function buildMallMap(ctx) {
    const { addMesh, road } = ctx;
    const { addRoadLine, addZebraCross, addSidewalk, paintWhite } = road;

    addRoadLine(14, 10.5, 0.14, 72, 0, paintWhite);
    for (let bx = 2; bx <= 26; bx += 2.65) addRoadLine(bx, 2.8, 0.10, 5.2, Math.PI / 2, paintWhite);
    addZebraCross(-6.5, 10.5, 6.2);
    addSidewalk(14, -2.6, 4.2, 76);
    addSidewalk(14, 17.5, 4.2, 76);

    addMesh(createMallParkingCanopy(11.2, 2.6, 20.5));
    addMesh(createMallEntranceBuilding(12, -11.5));

    addMesh(createRoadSign('P', 2.2, -0.9, Math.PI));
    addMesh(createRoadSign('20', -8, 15.6, 0));

    return {
        lampCoords: [[-8, -2.0, 0], [26, -2.0, 0], [0, 16.5, Math.PI], [22, 16.5, Math.PI]],
        treeCoords: [[-14, -4.2], [30, -4.2], [-10, 18.6], [8, 18.6], [26, 18.6]]
    };
}
