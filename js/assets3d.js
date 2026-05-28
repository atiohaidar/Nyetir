/**
 * assets3d.js
 * Modul Grafik Prosedural 3D untuk Game Simulasi Nyetir
 * Merangkum pembuatan mesh jalan, lampu, rintangan, marka parkir, dan mobil pemain.
 */

import * as THREE from 'three';

/**
 * Membuat aspal hitam dan garis-garis marka jalan di sekitar arena
 */
export function createRoadSystem(scene, sceneryMeshes) {
    // Bidang Aspal Besar
    const roadGeo = new THREE.PlaneGeometry(80, 80);
    // Warna aspal diubah ke abu-abu yang lebih cerah agar marka jalan dan rintangan terlihat kontras
    const roadMat = new THREE.MeshStandardMaterial({ 
        color: 0x272b38, 
        roughness: 0.8, 
        metalness: 0.1 
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    scene.add(road);
    sceneryMeshes.push(road);

    // Grid garis parkir hiasan (GridHelper)
    const grid = new THREE.GridHelper(60, 30, 0x222533, 0x1b1d28);
    grid.position.y = 0.01;
    scene.add(grid);
    sceneryMeshes.push(grid);
}

/**
 * Membuat tiang lampu jalan estetik dengan sorotan kerucut 3D
 */
export function createStreetLight(x, y, z, scene) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // Tiang (Cylinder)
    const postGeo = new THREE.CylinderGeometry(0.08, 0.12, y, 8);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x222530, metalness: 0.8, roughness: 0.2 });
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.y = y / 2;
    post.castShadow = true;
    group.add(post);

    // Rumah Lampu
    const lampGeo = new THREE.BoxGeometry(0.4, 0.2, 0.8);
    const lampMat = new THREE.MeshStandardMaterial({ color: 0x11131a });
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    group.add(lamp);

    // Sumber Cahaya Lampu Kuning (SpotLight diperkuat untuk menyinari jalan dengan terang)
    const spot = new THREE.SpotLight(0xffe5b4, 5.0, 20, Math.PI / 4, 0.5, 1);
    spot.position.set(0, y - 0.1, 0.3);
    spot.target.position.set(0, 0, 1);
    spot.castShadow = true;
    spot.shadow.bias = -0.002;
    group.add(spot);
    group.add(spot.target);

    // Bulb Emissive Mesh
    const bulbGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffeaad });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(0, y - 0.08, 0.3);
    group.add(bulb);

    scene.add(group);
}

/**
 * Membuat Marka Tempat Parkir Target
 */
export function createTargetSpot(t, scene) {
    const group = new THREE.Group();
    // Balik koordinat Y ke Z negatif untuk menyelaraskan axis ThreeJS
    group.position.set(t.x, 0.02, -t.y);
    // Selaraskan marka parkir dengan koordinat fisika 2D (+Math.PI/2 offset, pertahankan arah rotasi normal)
    group.rotation.y = t.theta + Math.PI / 2;

    const w = t.width;
    const l = t.length;

    // Gambar garis marka putih pembatas (kiri, kanan, belakang)
    const borderMat = new THREE.MeshBasicMaterial({ color: 0x00f2fe, transparent: true, opacity: 0.6 });
    
    // Garis samping kiri
    const lineLGeo = new THREE.PlaneGeometry(0.1, l);
    const lineL = new THREE.Mesh(lineLGeo, borderMat);
    lineL.rotation.x = -Math.PI / 2;
    lineL.position.x = -w / 2;
    group.add(lineL);

    // Garis samping kanan
    const lineRGeo = new THREE.PlaneGeometry(0.1, l);
    const lineR = new THREE.Mesh(lineRGeo, borderMat);
    lineR.rotation.x = -Math.PI / 2;
    lineR.position.x = w / 2;
    group.add(lineR);

    // Garis belakang
    const lineBGeo = new THREE.PlaneGeometry(w, 0.1);
    const lineB = new THREE.Mesh(lineBGeo, borderMat);
    lineB.rotation.x = -Math.PI / 2;
    lineB.position.z = -l / 2;
    group.add(lineB);

    // Lantai Parkir Transparan Berkilau Hijau/Biru tanda target
    const floorGeo = new THREE.PlaneGeometry(w - 0.1, l - 0.1);
    const floorMat = new THREE.MeshBasicMaterial({ 
        color: 0x00f2fe, 
        transparent: true, 
        opacity: 0.06,
        side: THREE.DoubleSide 
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    // Huruf "P" di tengah slot parkir target
    const pGroup = new THREE.Group();
    // Tiang huruf P
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.8), borderMat);
    p1.rotation.x = -Math.PI / 2;
    p1.position.set(-0.15, 0, 0);
    pGroup.add(p1);
    // Lengkungan atas P
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), borderMat);
    p2.rotation.x = -Math.PI / 2;
    p2.position.set(0.05, 0, 0.2);
    pGroup.add(p2);

    pGroup.position.set(0, 0, 0);
    group.add(pGroup);

    scene.add(group);
    
    return {
        x: t.x,
        y: t.y,
        width: w,
        length: l,
        theta: t.theta,
        mesh: group
    };
}

/**
 * Membuat visual mobil rintangan di parkiran
 */
export function createParkedCarMesh(colorHex) {
    const group = new THREE.Group();

    const w = 1.8;
    const l = 4.4;
    const h = 0.6;

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.4, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0d, metalness: 0.8, roughness: 0.1 });

    // Chassis
    const bodyGeo = new THREE.BoxGeometry(w - 0.05, h, l);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.45;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Cabin
    const cabinGeo = new THREE.BoxGeometry(w - 0.15, 0.5, l * 0.55);
    const cabin = new THREE.Mesh(cabinGeo, bodyMat);
    cabin.position.set(0, 0.95, -l * 0.08);
    cabin.castShadow = true;
    group.add(cabin);

    // Windshield
    const windshieldGeo = new THREE.BoxGeometry(w - 0.2, 0.42, 0.05);
    const windshield = new THREE.Mesh(windshieldGeo, glassMat);
    windshield.position.set(0, 0.95, l * 0.2);
    windshield.rotation.x = Math.PI / 6;
    group.add(windshield);

    // Ban-ban (statis)
    const wheelRadius = 0.35;
    const wheelWidth = 0.25;
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.9 });
    
    const wheelFL = new THREE.Mesh(wheelGeo, tireMat);
    wheelFL.position.set(w / 2 + 0.02, wheelRadius, l * 0.3);
    group.add(wheelFL);

    const wheelFR = wheelFL.clone();
    wheelFR.position.x = -w / 2 - 0.02;
    group.add(wheelFR);

    const wheelRL = wheelFL.clone();
    wheelRL.position.z = -l * 0.3;
    group.add(wheelRL);

    const wheelRR = wheelFR.clone();
    wheelRR.position.z = -l * 0.3;
    group.add(wheelRR);

    return group;
}

/**
 * Membuat tembok beton abu-abu sebagai rintangan
 */
export function createConcreteBarrierMesh(width, length, colorHex) {
    const group = new THREE.Group();

    // Tinggi barrier beton 0.8 meter
    const geo = new THREE.BoxGeometry(width, 0.8, length);
    const mat = new THREE.MeshStandardMaterial({ 
        color: colorHex || 0x4f525e, 
        roughness: 0.9, 
        metalness: 0.1 
    });
    
    const barrier = new THREE.Mesh(geo, mat);
    barrier.position.y = 0.4;
    barrier.castShadow = true;
    barrier.receiveShadow = true;
    group.add(barrier);

    // Pengecatan strip kuning hiasan agar tampak seperti parkiran asli
    const stripeGeo = new THREE.BoxGeometry(width + 0.02, 0.1, 0.02);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
    
    // Tempel garis kuning di sisi depan-belakang
    const stripeF = new THREE.Mesh(stripeGeo, stripeMat);
    stripeF.position.set(0, 0.5, length / 2 + 0.001);
    group.add(stripeF);

    return group;
}

/**
 * Membuat mesh mobil pemain 3D dengan kemudi, suspensi, dan kamera spion samping kustom
 */
export function createPlayerCarMesh(physics, scene) {
    const carGroup = new THREE.Group();
    
    // Material Cat Mobil Cyan Metalik
    const bodyMat = new THREE.MeshStandardMaterial({ 
        color: 0x009cf5, 
        metalness: 0.9, 
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1
    });
    
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x050810, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.85 });
    
    const w = physics.width;
    const l = physics.length;
    const h = 0.6; // Tinggi bodi bawah

    // 1. Sasis Bodi Bawah (Chassis Box)
    const bodyGeo = new THREE.BoxGeometry(w - 0.05, h, l);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.45;
    body.castShadow = true;
    body.receiveShadow = true;
    carGroup.add(body);

    // 2. Kabin Atas (Windshield & Roof)
    const cabinGeo = new THREE.BoxGeometry(w - 0.15, 0.5, l * 0.55);
    const cabin = new THREE.Mesh(cabinGeo, bodyMat);
    cabin.position.set(0, 0.95, -l * 0.08); // Agak ke belakang
    cabin.castShadow = true;
    carGroup.add(cabin);

    // Kaca Depan (Windshield) miring
    const windshieldGeo = new THREE.BoxGeometry(w - 0.2, 0.45, 0.05);
    const windshield = new THREE.Mesh(windshieldGeo, glassMat);
    windshield.position.set(0, 0.95, l * 0.2);
    windshield.rotation.x = Math.PI / 6; // Miring
    carGroup.add(windshield);

    // Kaca Belakang
    const backglassGeo = new THREE.BoxGeometry(w - 0.2, 0.45, 0.05);
    const backglass = new THREE.Mesh(backglassGeo, glassMat);
    backglass.position.set(0, 0.95, -l * 0.36);
    backglass.rotation.x = -Math.PI / 8;
    carGroup.add(backglass);

    // Kaca Samping (Kiri & Kanan)
    const sideGlassGeo = new THREE.BoxGeometry(0.02, 0.4, l * 0.5);
    const glassL = new THREE.Mesh(sideGlassGeo, glassMat);
    glassL.position.set(w / 2 - 0.08, 0.95, -l * 0.08);
    carGroup.add(glassL);

    const glassR = new THREE.Mesh(sideGlassGeo, glassMat);
    glassR.position.set(-w / 2 + 0.08, 0.95, -l * 0.08);
    carGroup.add(glassR);

    // 3. Roda (Wheels) - Ban Karet & Velg Krom
    const wheelRadius = 0.35;
    const wheelWidth = 0.25;
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24);
    wheelGeo.rotateZ(Math.PI / 2); // Putar silinder lurus menyamping
    
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181c, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.9, roughness: 0.1 });

    function makeWheel() {
        const wheel = new THREE.Group();
        const tire = new THREE.Mesh(wheelGeo, tireMat);
        tire.castShadow = true;
        wheel.add(tire);

        const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, wheelWidth + 0.01, 16);
        rimGeo.rotateZ(Math.PI / 2);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        wheel.add(rim);
        return wheel;
    }

    // Offset as belakang agar as roda belakang berada tepat di koordinat Z lokal = 0
    const rearAxleZLocal = -l / 2 + physics.rearOverhang; // -2.2 + 0.9 = -1.3

    body.position.z = -rearAxleZLocal;
    cabin.position.z = -rearAxleZLocal - l * 0.08;
    windshield.position.z = -rearAxleZLocal + l * 0.2;
    backglass.position.z = -rearAxleZLocal - l * 0.36;
    glassL.position.z = -rearAxleZLocal - l * 0.08;
    glassR.position.z = -rearAxleZLocal - l * 0.08;

    // Pasang Roda
    const posX = w / 2 + 0.02;

    // Ban Depan Kiri & Kanan (Sub-group untuk kemudi visual)
    const frontWheelL = new THREE.Group();
    frontWheelL.position.set(posX, wheelRadius, physics.wheelbase);
    const wl = makeWheel();
    frontWheelL.add(wl);
    carGroup.add(frontWheelL);

    const frontWheelR = new THREE.Group();
    frontWheelR.position.set(-posX, wheelRadius, physics.wheelbase);
    const wr = makeWheel();
    frontWheelR.add(wr);
    carGroup.add(frontWheelR);

    // Ban Belakang Kiri & Kanan
    const rearWheelL = makeWheel();
    rearWheelL.position.set(posX, wheelRadius, 0); // Z = 0 (As belakang!)
    carGroup.add(rearWheelL);

    const rearWheelR = makeWheel();
    rearWheelR.position.set(-posX, wheelRadius, 0);
    carGroup.add(rearWheelR);

    // 4. Lampu Depan & Sorot Spotlight Malam Hari
    const lightLGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const lightLMat = new THREE.MeshBasicMaterial({ color: 0xffffee });
    const headlightL = new THREE.Mesh(lightLGeo, lightLMat);
    headlightL.position.set(w / 2 - 0.25, 0.45, -rearAxleZLocal + l / 2 + 0.02);
    carGroup.add(headlightL);

    const headlightR = headlightL.clone();
    headlightR.position.x = -w / 2 + 0.25;
    carGroup.add(headlightR);

    // Realistis Spotlight (Lampu depan sorot diperkuat intensitasnya)
    const spotlightL = new THREE.SpotLight(0xfffdf0, 4.0, 18, Math.PI / 6, 0.45, 0.8);
    spotlightL.position.set(w / 2 - 0.25, 0.45, -rearAxleZLocal + l / 2 + 0.05);
    const targetL = new THREE.Object3D();
    targetL.position.set(w / 2 - 0.25, 0, 10);
    spotlightL.target = targetL;
    carGroup.add(spotlightL);
    carGroup.add(targetL);

    const spotlightR = spotlightL.clone();
    spotlightR.position.x = -w / 2 + 0.25;
    spotlightR.target.position.x = -w / 2 + 0.25;
    carGroup.add(spotlightR);
    carGroup.add(spotlightR.target);

    // 5. Lampu Rem Belakang (Emissive Red)
    const brakeLightGeo = new THREE.BoxGeometry(0.2, 0.08, 0.02);
    const brakeMatOff = new THREE.MeshStandardMaterial({ 
        color: 0x440000, 
        emissive: 0x110000, 
        emissiveIntensity: 0.5 
    });
    
    const brakeLightL = new THREE.Mesh(brakeLightGeo, brakeMatOff);
    brakeLightL.position.set(w / 2 - 0.25, 0.5, -rearAxleZLocal - l / 2 - 0.01);
    carGroup.add(brakeLightL);

    const brakeLightR = brakeLightL.clone();
    brakeLightR.position.x = -w / 2 + 0.25;
    carGroup.add(brakeLightR);

    // =========================================================================
    // 6. PERBAIKAN FUNGSIONAL: Kamera Spion Samping Kiri & Kanan (Mengarah ke Belakang)
    // =========================================================================
    // Aspek rasio 190/95 = 2. FOV 38 derajat (agak zoom persis cermin cembung asli)
    // Letakkan di titik spion fisik (pilar A): Z = wheelbase - 0.3. X = lebar / 2 + offset.
    
    // Spion Kiri
    const mirrorCameraL = new THREE.PerspectiveCamera(38, 190 / 95, 0.1, 40);
    mirrorCameraL.position.set(w / 2 + 0.08, 0.95, physics.wheelbase - 0.3);
    // ROTASI DIKOREKSI: X = +0.05 (pitch ke bawah untuk melihat garis), Y = -0.08 (yaw serong ke luar kiri)
    // Tangan-kanan default camera -Z adalah ke belakang, jadi tidak perlu ditambah Math.PI!
    mirrorCameraL.rotation.set(0.05, -0.08, 0);
    // Trik Matematika Pembalikan Proyeksi Horizontal agar menghasilkan visual cermin mirrored asli
    mirrorCameraL.projectionMatrix.elements[0] *= -1;
    carGroup.add(mirrorCameraL);

    // Spion Kanan
    const mirrorCameraR = new THREE.PerspectiveCamera(38, 190 / 95, 0.1, 40);
    mirrorCameraR.position.set(-w / 2 - 0.08, 0.95, physics.wheelbase - 0.3);
    // ROTASI DIKOREKSI: X = +0.05 (pitch ke bawah), Y = +0.08 (yaw serong ke luar kanan)
    mirrorCameraR.rotation.set(0.05, 0.08, 0);
    mirrorCameraR.projectionMatrix.elements[0] *= -1;
    carGroup.add(mirrorCameraR);

    scene.add(carGroup);

    return {
        carGroup,
        frontWheelL,
        frontWheelR,
        rearWheelL,
        rearWheelR,
        mirrorCameraL,
        mirrorCameraR,
        brakeLights: [brakeLightL, brakeLightR]
    };
}

/**
 * Membuat Mesh 3D Kepala Truk (Tractor) gagah semi-trailer merah metalik
 */
export function createTractorMesh(physics, scene) {
    const carGroup = new THREE.Group();
    
    // Material Cat Kepala Truk Merah Metalik Premium
    const cabMat = new THREE.MeshStandardMaterial({ 
        color: 0xd62828, 
        metalness: 0.85, 
        roughness: 0.15,
        clearcoat: 1.0
    });
    
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x050810, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.95, roughness: 0.05 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.8 });
    
    const w = physics.width;
    const l = physics.length;
    
    // Offset local as roda belakang (sama seperti sedan)
    const rearAxleZLocal = -l / 2 + physics.rearOverhang; // -1.3

    // 1. Sasis Truk Bawah (Chassis frame baja hitam)
    const frameGeo = new THREE.BoxGeometry(w - 0.2, 0.3, l);
    const frame = new THREE.Mesh(frameGeo, blackMat);
    frame.position.set(0, 0.3, -rearAxleZLocal);
    frame.castShadow = true;
    frame.receiveShadow = true;
    carGroup.add(frame);

    // Tangki Bahan Bakar Kromium Ganda di Samping Kiri & Kanan (BARU)
    const tankGeo = new THREE.CylinderGeometry(0.22, 0.22, 1.2, 12);
    tankGeo.rotateX(Math.PI / 2); // Tabung rebah membujur
    const fuelTankL = new THREE.Mesh(tankGeo, chromeMat);
    fuelTankL.position.set(w / 2 - 0.12, 0.45, -rearAxleZLocal + 0.3);
    fuelTankL.castShadow = true;
    carGroup.add(fuelTankL);

    const fuelTankR = fuelTankL.clone();
    fuelTankR.position.x = -w / 2 + 0.12;
    carGroup.add(fuelTankR);

    // 2. Kabin Kepala Truk (Bodi Merah Tinggi)
    // Kabin diletakkan di depan
    const cabHeight = 1.6;
    const cabGeo = new THREE.BoxGeometry(w - 0.05, cabHeight, l * 0.5);
    const cab = new THREE.Mesh(cabGeo, cabMat);
    cab.position.set(0, cabHeight / 2 + 0.3, -rearAxleZLocal + l * 0.25);
    cab.castShadow = true;
    carGroup.add(cab);

    // Kaca Depan Truk (Windshield besar tegak khas truk kontainer)
    const windshieldGeo = new THREE.BoxGeometry(w - 0.1, 0.65, 0.05);
    const windshield = new THREE.Mesh(windshieldGeo, glassMat);
    windshield.position.set(0, 1.4, -rearAxleZLocal + l * 0.5);
    windshield.rotation.x = Math.PI / 12; // Miring tipis
    carGroup.add(windshield);

    // Kaca Samping Truk
    const sideGlassGeo = new THREE.BoxGeometry(0.02, 0.55, l * 0.2);
    const glassL = new THREE.Mesh(sideGlassGeo, glassMat);
    glassL.position.set(w / 2 - 0.04, 1.4, -rearAxleZLocal + l * 0.28);
    carGroup.add(glassL);

    const glassR = new THREE.Mesh(sideGlassGeo, glassMat);
    glassR.position.set(-w / 2 + 0.04, 1.4, -rearAxleZLocal + l * 0.28);
    carGroup.add(glassR);

    // Grill Depan Truk Kromium
    const grilleGeo = new THREE.BoxGeometry(w - 0.4, 0.6, 0.05);
    const grille = new THREE.Mesh(grilleGeo, chromeMat);
    grille.position.set(0, 0.7, -rearAxleZLocal + l / 2 + 0.01);
    carGroup.add(grille);

    // 3. Knalpot Vertikal Ganda Truk di Belakang Kabin
    const exhaustGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8);
    const exhaustL = new THREE.Mesh(exhaustGeo, chromeMat);
    exhaustL.position.set(w / 2 - 0.25, 1.35, -rearAxleZLocal - 0.05);
    exhaustL.castShadow = true;
    carGroup.add(exhaustL);

    const exhaustR = exhaustL.clone();
    exhaustR.position.x = -w / 2 + 0.25;
    carGroup.add(exhaustR);

    // Kopel Engsel Kelima (Fifth Wheel Hitch diposisikan tepat di poros roda belakang z = 0!)
    const hitchPlateGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 12);
    const hitchPlate = new THREE.Mesh(hitchPlateGeo, blackMat);
    hitchPlate.position.set(0, 0.48, -physics.hitchOffset); // Tepat di atas poros roda belakang!
    hitchPlate.receiveShadow = true;
    carGroup.add(hitchPlate);

    // 4. Roda-roda
    const wheelRadius = 0.35;
    const wheelWidth = 0.25;
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24);
    wheelGeo.rotateZ(Math.PI / 2);
    
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181c, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.95, roughness: 0.05 });

    function makeWheel() {
        const wheel = new THREE.Group();
        const tire = new THREE.Mesh(wheelGeo, tireMat);
        tire.castShadow = true;
        wheel.add(tire);

        const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, wheelWidth + 0.01, 16);
        rimGeo.rotateZ(Math.PI / 2);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        wheel.add(rim);
        return wheel;
    }

    const posX = w / 2 + 0.02;

    // Ban Depan Kiri & Kanan (Kemudi)
    const frontWheelL = new THREE.Group();
    frontWheelL.position.set(posX, wheelRadius, physics.wheelbase);
    frontWheelL.add(makeWheel());
    carGroup.add(frontWheelL);

    const frontWheelR = new THREE.Group();
    frontWheelR.position.set(-posX, wheelRadius, physics.wheelbase);
    frontWheelR.add(makeWheel());
    carGroup.add(frontWheelR);

    // Ban Belakang Kiri & Kanan (As Belakang)
    const rearWheelL = makeWheel();
    rearWheelL.position.set(posX, wheelRadius, 0); // Z = 0
    carGroup.add(rearWheelL);

    const rearWheelR = makeWheel();
    rearWheelR.position.set(-posX, wheelRadius, 0);
    carGroup.add(rearWheelR);

    // 5. Lampu Depan & Sorot Spotlight Truk (Sangat Terang)
    const lightLGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const lightLMat = new THREE.MeshBasicMaterial({ color: 0xffffee });
    const headlightL = new THREE.Mesh(lightLGeo, lightLMat);
    headlightL.position.set(w / 2 - 0.25, 0.45, -rearAxleZLocal + l / 2 + 0.02);
    carGroup.add(headlightL);

    const headlightR = headlightL.clone();
    headlightR.position.x = -w / 2 + 0.25;
    carGroup.add(headlightR);

    const spotlightL = new THREE.SpotLight(0xfffdf0, 5.5, 25, Math.PI / 5, 0.45, 0.8);
    spotlightL.position.set(w / 2 - 0.25, 0.45, -rearAxleZLocal + l / 2 + 0.05);
    const targetL = new THREE.Object3D();
    targetL.position.set(w / 2 - 0.25, 0, 15);
    spotlightL.target = targetL;
    carGroup.add(spotlightL);
    carGroup.add(targetL);

    const spotlightR = spotlightL.clone();
    spotlightR.position.x = -w / 2 + 0.25;
    spotlightR.target.position.x = -w / 2 + 0.25;
    carGroup.add(spotlightR);
    carGroup.add(spotlightR.target);

    // Lampu Rem Belakang Truk
    const brakeLightGeo = new THREE.BoxGeometry(0.18, 0.08, 0.02);
    const brakeMatOff = new THREE.MeshStandardMaterial({ 
        color: 0x440000, 
        emissive: 0x110000, 
        emissiveIntensity: 0.5 
    });
    
    const brakeLightL = new THREE.Mesh(brakeLightGeo, brakeMatOff);
    brakeLightL.position.set(w / 2 - 0.25, 0.35, -rearAxleZLocal - l / 2 - 0.01);
    carGroup.add(brakeLightL);

    const brakeLightR = brakeLightL.clone();
    brakeLightR.position.x = -w / 2 + 0.25;
    carGroup.add(brakeLightR);

    // 6. Kamera Spion Samping Kiri & Kanan (Khusus Truk: Lebar)
    const mirrorCameraL = new THREE.PerspectiveCamera(40, 190 / 95, 0.1, 45);
    mirrorCameraL.position.set(w / 2 + 0.15, 1.45, physics.wheelbase - 0.3); // Lebih tinggi & keluar
    mirrorCameraL.rotation.set(0.06, -0.15, 0); // Serong lebih keluar
    mirrorCameraL.projectionMatrix.elements[0] *= -1;
    carGroup.add(mirrorCameraL);

    const mirrorCameraR = new THREE.PerspectiveCamera(40, 190 / 95, 0.1, 45);
    mirrorCameraR.position.set(-w / 2 - 0.15, 1.45, physics.wheelbase - 0.3);
    mirrorCameraR.rotation.set(0.06, 0.15, 0);
    mirrorCameraR.projectionMatrix.elements[0] *= -1;
    carGroup.add(mirrorCameraR);

    scene.add(carGroup);

    return {
        carGroup,
        frontWheelL,
        frontWheelR,
        rearWheelL,
        rearWheelR,
        mirrorCameraL,
        mirrorCameraR,
        brakeLights: [brakeLightL, brakeLightR]
    };
}

/**
 * Membuat Mesh 3D Badan Trailer Cargo Perak Raksasa
 */
export function createTrailerMesh(physics, scene) {
    const trailerGroup = new THREE.Group();

    // Dimensi box cargo
    const w = physics.trailerWidth;
    const l = physics.trailerLength; // 8.5 meter kontainer peti kemas
    const h = 2.2; // Tinggi kontainer
    
    // Material Kotak Cargo Perak Bergelombang
    const boxMat = new THREE.MeshStandardMaterial({ 
        color: 0xb5b9c0, 
        metalness: 0.8, 
        roughness: 0.25,
        bumpScale: 0.05
    });

    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.8 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.95, roughness: 0.05 });

    // 1. Sasis Trailer Bawah (Baja sasis hitam kokoh)
    const frameGeo = new THREE.BoxGeometry(w - 0.1, 0.25, l);
    const frame = new THREE.Mesh(frameGeo, blackMat);
    // Dipusatkan secara proporsional dengan as roda belakang (rear overhang = 2.5m, center = l/2 - 2.5)
    frame.position.set(0, 0.35, l / 2 - 2.5); 
    frame.castShadow = true;
    frame.receiveShadow = true;
    trailerGroup.add(frame);

    // 2. Kotak Kontainer Raksasa (Cargo Box)
    const boxGeo = new THREE.BoxGeometry(w, h, l - 0.2);
    const box = new THREE.Mesh(boxGeo, boxMat);
    box.position.set(0, h / 2 + 0.45, l / 2 - 2.5);
    box.castShadow = true;
    box.receiveShadow = true;
    trailerGroup.add(box);

    // Pin Gandengan Depan (Kingpin menancap tepat ke engsel kopel truk di z = 6.0!)
    const kingpinGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.25, 8);
    const kingpin = new THREE.Mesh(kingpinGeo, chromeMat);
    kingpin.position.set(0, 0.2, l - 2.5); // l - 2.5 = 6.0 (tepat di atas kopel fifth-wheel)
    trailerGroup.add(kingpin);

    // Penyangga Trailer Depan (Landing Gear stasioner)
    const gearGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8);
    const landingGearL = new THREE.Mesh(gearGeo, blackMat);
    landingGearL.position.set(w / 2 - 0.3, 0.18, l - 4.5); // Di belakang pin gandengan
    trailerGroup.add(landingGearL);

    const landingGearR = landingGearL.clone();
    landingGearR.position.x = -w / 2 + 0.3;
    trailerGroup.add(landingGearR);

    // 3. Striping Reflektif Merah-Putih di samping badan Trailer
    const stripeGeo = new THREE.BoxGeometry(w + 0.01, 0.08, l - 0.3);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xff0044 }); // Merah reflektor
    const stripeL = new THREE.Mesh(stripeGeo, stripeMat);
    stripeL.position.set(0, 0.55, l / 2 - 2.5);
    trailerGroup.add(stripeL);

    // 4. Double Axle 4 Roda Trailer Belakang (Tahan Beban)
    const wheelRadius = 0.35;
    const wheelWidth = 0.25;
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 24);
    wheelGeo.rotateZ(Math.PI / 2);
    
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x141418, roughness: 0.95 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.9, roughness: 0.1 });

    function makeTrailerWheel() {
        const wheel = new THREE.Group();
        const tire = new THREE.Mesh(wheelGeo, tireMat);
        tire.castShadow = true;
        wheel.add(tire);

        const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, wheelWidth + 0.01, 16);
        rimGeo.rotateZ(Math.PI / 2);
        const rim = new THREE.Mesh(rimGeo, rimMat);
        wheel.add(rim);
        return wheel;
    }

    const posX = w / 2 + 0.02;
    const wheels = [];

    // Poros Belakang 1 (Z = 0)
    const wheelL1 = makeTrailerWheel();
    wheelL1.position.set(posX, wheelRadius, 0);
    trailerGroup.add(wheelL1);
    wheels.push(wheelL1);

    const wheelR1 = makeTrailerWheel();
    wheelR1.position.set(-posX, wheelRadius, 0);
    trailerGroup.add(wheelR1);
    wheels.push(wheelR1);

    // Poros Belakang 2 (Z = -0.8m, double axle)
    const wheelL2 = makeTrailerWheel();
    wheelL2.position.set(posX, wheelRadius, -0.8);
    trailerGroup.add(wheelL2);
    wheels.push(wheelL2);

    const wheelR2 = makeTrailerWheel();
    wheelR2.position.set(-posX, wheelRadius, -0.8);
    trailerGroup.add(wheelR2);
    wheels.push(wheelR2);

    // 5. Lampu Belakang Merah Trailer Raksasa
    const tailLightGeo = new THREE.BoxGeometry(0.25, 0.08, 0.02);
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0x220000 });
    
    const tailLightL = new THREE.Mesh(tailLightGeo, tailLightMat);
    tailLightL.position.set(w / 2 - 0.3, 0.55, -2.51); // Di bumper paling belakang kontainer (z = -2.5m)
    trailerGroup.add(tailLightL);

    const tailLightR = tailLightL.clone();
    tailLightR.position.x = -w / 2 + 0.3;
    trailerGroup.add(tailLightR);

    scene.add(trailerGroup);

    return {
        trailerGroup,
        wheels,
        brakeLights: [tailLightL, tailLightR]
    };
}

