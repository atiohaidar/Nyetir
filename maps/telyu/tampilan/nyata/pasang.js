// Memasang satu jenis kotoran (isi.js) ke bahan sebuah mesh, sekali per bahan.
// Dipakai kotori.js; macam mencatat jenis yang sudah terpasang.
import { rantai, akhir, VERT, FR, FOTO, sisip } from './rantai.js';
import { ISI } from './isi.js';
import { SURYA } from '../grafis/inti.js';
import { kerutLereng, GLSL_LERENG } from '../lereng-gambar.js';
import { LERENG } from '../../perkakas/lereng.js';

// pasang(mesh, jenis, #define tambahan, uniform tambahan)
export function siapkanPasang(T, { hp, uni }) {
  const sudah = new WeakSet(),
    macam = [],
    pasang = (m, jn, def0, extra) => {
      const b = m.material,
        nama = m.name;
      /* cuma namanya yang dibawa ke shader: kalau meshnya ikut, daerah yang dibuang tertahan di memori */ if (
        sudah.has(b)
      )
        return;
      sudah.add(b);
      macam.push(jn);
      const isi = ISI[jn],
        kunci = 'ny1' + jn + def0 + (hp ? 'h' : ''),
        lok = /MOBIL|ASRAMA|MOTOR/.test(def0);
      rantai(T, b, kunci, s => {
        let def = def0;
        Object.assign(s.uniforms, uni, extra);
        kerutLereng(s);
        if (jn === 'tanah' && /flat varying vec2 vK;/.test(s.fragmentShader)) def += '\n#define LAHAN';
        if (jn === 'kanstin' && /varying vec4 vP;/.test(s.fragmentShader)) def += '\n#define BALOK';
        s.vertexShader =
          `${LERENG.aktif ? GLSL_LERENG() : ''}varying vec3 vNw;varying vec3 vNn;uniform vec3 uAs;${lok ? 'varying vec3 vNl;varying vec3 vNm;' : ''}${jn === 'motor' ? 'flat varying vec2 vKm;' : ''}\n` +
          akhir(
            s.vertexShader,
            VERT +
              (lok ? 'vNl=objectNormal;vNm=transformed;' : '') +
              (jn === 'motor' ? '\n#ifdef USE_INSTANCING\nvKm=instanceMatrix[3].xz;\n#endif\n' : ''),
          );
        s.fragmentShader =
          `${def}\n${hp ? '#define HP\n' : ''}${FR}${/ft\(|miring\(/.test(isi) ? FOTO : ''}${lok ? 'varying vec3 vNl;varying vec3 vNm;' : ''}${jn === 'motor' ? 'flat varying vec2 vKm;' : ''}uniform sampler2D tPt;uniform vec4 uPt;uniform vec2 uMn;uniform sampler2D tTt;uniform float uTy;\n` +
          sisip(
            s.fragmentShader,
            '#include <lights_physical_fragment>',
            `float g_Kt=0.,g_L=0.;
              {
                vec3 C=diffuseColor.rgb;
                float K=roughnessFactor,L=metalnessFactor;
                {${isi
                  .replace(/vNl/g, 'vNl')
                  .replace('SURYAXZ', SURYA[0] + ',' + SURYA[2])
                  .replace(
                    /DINGIN/g,
                    jn === 'dinding' ? (nama === 'gelang' ? '.20' : nama === 'asrama' ? '.22' : '.26') : '0.',
                  )}}
                if(g_L>.5){
                  diffuseColor.rgb=C;
                  roughnessFactor=K;
                  metalnessFactor=L;
                }
                else{
                  diffuseColor.rgb=mix(diffuseColor.rgb,max(C,vec3(0.)),uNy);
                  roughnessFactor=mix(roughnessFactor,clamp(K,.03,1.),uNy);
                  metalnessFactor=mix(metalnessFactor,L,uNy);
                }
              }
#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
              material.clearcoat*=1.-min(1.,g_Kt*1.45);
              material.clearcoatRoughness=min(1.,material.clearcoatRoughness+g_Kt*.45);
#endif`,
          );
      });
    };
  return { pasang, macam };
}
