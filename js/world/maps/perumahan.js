/**
 * world/maps/perumahan.js — Skenario 4: Gang Sempit Perumahan Minimalis Indonesia
 */
import * as THREE from 'three';
import { createRoadSign } from '../props.js';

function createIndonesianHouse(x, yPhys, wallHex, roofHex, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, -yPhys);
    group.rotation.y = rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.86 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.80 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162436, roughness: 0.10, metalness: 0.25, clearcoat: 0.8 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 6.2, 7.2), wallMat);
    body.position.y = 3.1;
    body.receiveShadow = true;
    group.add(body);

    const stonePillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 0.24), stoneMat);
    stonePillar.position.set(-1.3, 3.1, 3.65);
    group.add(stonePillar);
    const band = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.24, 7.45), trimMat);
    band.position.y = 3.15;
    group.add(band);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.7, 4), roofMat);
    roof.position.y = 7.55;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.18, 1.0, 0.88);
    group.add(roof);

    [-3.1, 2.7].forEach((wx) => {
        [4.65, 1.85].forEach((wy) => {
            const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 0.14), frameMat);
            frame.position.set(wx, wy, 3.60);
            group.add(frame);
            const pane = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.32, 0.17), glassMat);
            pane.position.set(wx, wy, 3.61);
            group.add(pane);
            const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.35, 0.19), frameMat);
            mullion.position.set(wx, wy, 3.62);
            group.add(mullion);
        });
    });

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 2.34, 0.14), frameMat);
    doorFrame.position.set(0.35, 1.17, 3.60);
    group.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.22, 0.16), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.74 }));
    door.position.set(0.35, 1.11, 3.62);
    group.add(door);

    const carport = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 3.5), trimMat);
    carport.position.set(2.5, 2.88, 5.25);
    group.add(carport);
    [0.2, 4.8].forEach((cx) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.88, 0.14), trimMat);
        post.position.set(cx, 1.44, 6.85);
        group.add(post);
    });

    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.05, 0.22), wallMat);
    lowWall.position.set(-2.9, 0.525, 6.85);
    group.add(lowWall);

    return group;
}

export function buildPerumahanMap(ctx) {
    const { addMesh, road } = ctx;
    const { addSidewalk } = road;

    addSidewalk(10, -5.8, 3.2, 54);
    addSidewalk(-10, 11.8, 3.2, 34);
    addMesh(createRoadSign('20', -3, -4.3, Math.PI));

    [
        { x: -4,  y: -11.5, roof: 0x7c2d12, wall: 0xebe5dc, rot: Math.PI },
        { x: 10,  y: -11.5, roof: 0x334155, wall: 0xe2e8f0, rot: Math.PI },
        { x: 24,  y: -11.5, roof: 0x7c2d12, wall: 0xf1ece1, rot: Math.PI },
        { x: -10, y: 17.5,  roof: 0x334155, wall: 0xe5e0d8, rot: 0 },
        { x: 4,   y: 17.5,  roof: 0x7c2d12, wall: 0xf1f5f9, rot: 0 },
        { x: 32,  y: 8.0,   roof: 0x475569, wall: 0xe8e2d8, rot: -Math.PI / 2 }
    ].forEach((h) => addMesh(createIndonesianHouse(h.x, h.y, h.wall, h.roof, h.rot)));

    return {
        lampCoords: [[-4, -4.8, 0], [16, -4.8, 0], [8, 10.6, Math.PI]],
        treeCoords: [[-12, -6.2], [4, -6.2], [28, -6.2], [-14, 12.6], [10, 12.6]]
    };
}
