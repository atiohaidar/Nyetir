/**
 * levels.js
 * Modul Konfigurasi Level dan Rintangan Game Simulasi Nyetir
 * Mendukung konfigurasi layout yang berbeda antara Sedan Sport dan Truk Trailer.
 */

export const LEVELS = {
    1: {
        title: "Level 1: Parkir Paralel",
        sedan: {
            playerStart: { x: 0, y: 4.5, theta: 0 }, // Mulai meluncur lurus
            target: { x: 10, y: 0.0, width: 2.2, length: 5.0, theta: 0 }, // Spot parkir paralel di samping
            obstacles: [
                // Mobil Depan
                { type: 'car', x: 15.5, y: 0.0, width: 1.8, length: 4.4, theta: 0, color: 0xffaa00 },
                // Mobil Belakang
                { type: 'car', x: 4.5, y: 0.0, width: 1.8, length: 4.4, theta: 0, color: 0x555555 },
                // Trotoar Samping kanan
                { type: 'barrier', x: 10, y: -1.8, width: 0.4, length: 20, theta: 0, color: 0x333333 }
            ]
        },
        trailer: {
            playerStart: { x: -4, y: 7.0, theta: 0 }, // Mulai lebih mundur & ke atas agar ada ruang maneuver
            target: { x: 12, y: 0.0, width: 2.6, length: 8.5, theta: 0 }, // Area parkir jauh lebih lebar & panjang
            obstacles: [
                // Mobil Depan (digeser maju sejauh 23m untuk memberikan gap 20m yang lega bagi trailer)
                { type: 'car', x: 23.0, y: 0.0, width: 1.8, length: 4.4, theta: 0, color: 0xffaa00 },
                // Mobil Belakang (digeser mundur ke x = 1.0)
                { type: 'car', x: 1.0, y: 0.0, width: 1.8, length: 4.4, theta: 0, color: 0x555555 },
                // Trotoar Samping kanan disesuaikan panjangnya
                { type: 'barrier', x: 12, y: -2.0, width: 0.4, length: 30, theta: 0, color: 0x333333 }
            ]
        }
    },
    2: {
        title: "Level 2: Parkir Mundur Seri",
        sedan: {
            playerStart: { x: 0, y: 10.0, theta: 0 }, // Mulai dari jalan atas
            target: { x: 11, y: 3.0, width: 2.2, length: 4.8, theta: -Math.PI / 2 }, // Spot tegak lurus
            obstacles: [
                // Mobil tetangga kiri
                { type: 'car', x: 8.5, y: 3.0, width: 1.8, length: 4.4, theta: -Math.PI / 2, color: 0xff3300 },
                // Mobil tetangga kanan
                { type: 'car', x: 13.5, y: 3.0, width: 1.8, length: 4.4, theta: -Math.PI / 2, color: 0x00aa55 },
                // Tembok Beton Belakang
                { type: 'barrier', x: 11, y: 0.0, width: 0.5, length: 12, theta: 0, color: 0x444444 },
                // Tiang beton samping
                { type: 'barrier', x: 5.0, y: 5.0, width: 0.8, length: 0.8, theta: 0, color: 0x666666 }
            ]
        },
        trailer: {
            playerStart: { x: -3, y: 13.0, theta: 0 }, // Lebih ke atas & belakang untuk ancang-ancang memutar kopel
            target: { x: 13, y: 4.0, width: 2.6, length: 7.5, theta: -Math.PI / 2 }, // Spot parkir kontainer lebih dalam
            obstacles: [
                // Mobil tetangga kiri digeser ke kiri (x = 7.5)
                { type: 'car', x: 7.5, y: 4.0, width: 1.8, length: 4.4, theta: -Math.PI / 2, color: 0xff3300 },
                // Mobil tetangga kanan digeser ke kanan (x = 17.5 untuk memberikan celah 10 meter)
                { type: 'car', x: 18.5, y: 4.0, width: 1.8, length: 4.4, theta: -Math.PI / 2, color: 0x00aa55 },
                // Tembok Beton Belakang lebih panjang
                { type: 'barrier', x: 13, y: -0.2, width: 0.5, length: 22, theta: 0, color: 0x444444 },
                // Tiang beton samping disesuaikan jaraknya
                { type: 'barrier', x: 2.0, y: 6.0, width: 0.8, length: 0.8, theta: 0, color: 0x666666 }
            ]
        }
    },
    3: {
        title: "Level 3: Latihan Slalom Zig-Zag",
        sedan: {
            playerStart: { x: 0, y: 1.8, theta: 0 }, // Mulai di sisi atas
            target: { x: 30, y: 0.0, width: 2.2, length: 5.0, theta: 0 },
            obstacles: [
                // 4 Tiang kerucut oranye di poros tengah (y = 0) setiap 6 meter
                { type: 'barrier', x: 6, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                { type: 'barrier', x: 12, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                { type: 'barrier', x: 18, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                { type: 'barrier', x: 24, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                // Koridor sempit (lebar 7m)
                { type: 'barrier', x: 15, y: 3.5, width: 0.4, length: 32, theta: 0, color: 0x3a3d4d },
                { type: 'barrier', x: 15, y: -3.5, width: 0.4, length: 32, theta: 0, color: 0x3a3d4d }
            ]
        },
        trailer: {
            playerStart: { x: 0, y: 2.8, theta: 0 }, // Mulai agak ke atas
            target: { x: 48, y: 0.0, width: 2.6, length: 8.0, theta: 0 }, // Target parkir di ujung lintasan panjang
            obstacles: [
                // 3 Tiang kerucut oranye (poles) diletakkan lebih renggang (jarak 12 meter) agar trailer bisa meliuk
                { type: 'barrier', x: 10, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                { type: 'barrier', x: 22, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                { type: 'barrier', x: 34, y: 0.0, width: 0.8, length: 0.8, theta: 0, color: 0xff6600 },
                // Koridor jauh lebih lebar (lebar 10m: y = 5.0 sampai y = -5.0)
                { type: 'barrier', x: 24, y: 5.0, width: 0.4, length: 54, theta: 0, color: 0x3a3d4d },
                { type: 'barrier', x: 24, y: -5.0, width: 0.4, length: 54, theta: 0, color: 0x3a3d4d }
            ]
        }
    }
};
