// Shader permukaan datar (jalan, petak, tanah, rumput, beton, cat). Dipasang susun.js ke bahan 'lahan'.
// Mengubah isinya harus menaikkan nomor kunci tultlahan di susun.js.
import { GLSL } from '../../tampilan/bahan.js';

export const VERT_DEK = `#include <common>
attribute vec4 aS,aT;flat varying vec2 vK;varying vec4 vU;varying vec2 vW;varying vec3 vTg,vBt;`;
export const VERT_ISI = `#include <project_vertex>
  gl_Position.z+=aS.w*4.8e-7*gl_Position.w;
  vK=aS.zz;
  vU=vec4(aS.xy,aT.zw);
  vW=position.xz;
  {
    float K=floor(aS.z+.001);
    vK=vec2(K,floor((aS.z-K)*64.+.5));
    float c=cos(aT.x),s=sin(aT.x);
    vTg=normalMatrix*vec3(c,0.,s);
    vBt=normalMatrix*vec3(-s*aT.y,0.,c*aT.y);
  }`;
export const ACAK = `float hs(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hs2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec2 lr(vec4 t){return(t.rg*2.-1.)*1.2;}float tr(float b){return 2.*b*b;}
${GLSL}`;
export const FRAG_DEK = `#include <common>
  uniform highp sampler2DArray tS;
  uniform sampler2D tM;
  uniform vec4 uM;
  uniform vec2 uG;
  flat varying vec2 vK;
  varying vec4 vU;
  varying vec2 vW;
  varying vec3 vTg,vBt;${ACAK}
float bh(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);
  }
  vec4 ub(vec2 p,vec2 a,vec2 b){
    return textureGrad(tS,vec3(p,0.),a,b);
  }
  // gF = seberapa jauh: 0 dekat, 1 kemiringan foto sudah rata di dalam satu titik layar, jadi cukup dibaca rata-ratanya. gM = lebar titik layar di tanah (m)
  float gF=0.,gM=0.;
  vec4 rt(float l,vec2 p,vec2 a,vec2 b){
    vec4 q=vec4(.5,.5,.5,1.);
    if(gF>0.)q=textureLod(tS,vec3(.5,.5,l),12.);
    if(gF<1.){
      vec4 t=ft(l,p,a,b);
      q=gF>0.?mix(t,q,gF):t;
    }
    return q;
  }
vec4 ul(float l,vec2 p,float s){
    return textureGrad(tS,vec3(p,l),vec2(gM/s,0.),vec2(0.,gM/s));
  }
  // corak lebar: tidak perlu penajaman miring
// butir foto dipertajam: makin jauh fotonya makin rata dirata-ratakan kartu grafis, jadi selisih yang tersisa dikuatkan lagi. Yang dikuatkan sudah disaring, jadi tidak berkerlip; lewat belasan meter kembali seperti semula supaya ulangannya tidak terbaca
float gN=1.;
  vec3 tajam(vec3 f){
    return f*max(1.+(gN-1.)*(f-1.),.12);
  }
  // kira-kira f pangkat gN, tanpa pow
// tulang ikan 21 x 10,5 cm: foto 24 x 24 sel. o = nomor bata; tiap gugus bata mengambil tempat lain di foto (geseran yang menjaga pola), jadi tidak ada ulangan
  void tulang(vec2 P,vec2 dX,vec2 dY,out vec2 o,out vec4 t,out vec4 r){
    vec2 g=P/.105;
    o=floor(g);
    float m=mod(o.x-o.y,4.);
    if(m>.5&&m<1.5)o.x-=1.;
    else if(m>1.5&&m<2.5)o.y-=1.;
    vec2 c=hs2(floor((o+hs2(o+3.)*5.)/11.)+17.);
    float k=floor(c.y*24.);
    vec2 u=(g+vec2(k+4.*floor(c.x*6.),k))/24.;
    t=ft(1.,u,dX/2.52,dY/2.52);
    r=rt(2.,u,dX/2.52,dY/2.52);
  }
  // grass-block: foto 16 x 16 setengah petak, gugus acak per keping
  void keping(vec2 P,vec2 dX,vec2 dY,float sd,out vec2 id,out vec4 t,out vec4 r){
    vec2 z=vec2(1.4,1.3256),u=P/z;
    id=floor(u*4.);
    vec2 h=hs2(id+sd*vec2(37.,91.)+5.);
    u+=vec2(floor(h.x*8.)/8.,floor(h.y*4.)/4.);
    t=ft(3.,u,dX/z,dY/z);
    r=rt(4.,u,dX/z,dY/z);
  }
  // dua contoh foto yang digeser acak lalu dicampur menurut tinggi: untuk tanah, rumput, aspal, beton
  void acakf(float l,vec2 p,vec2 a,vec2 b,float k,out vec4 t,out vec4 r){
#ifdef HEMAT
    t=ft(l,p,a,b);
    r=rt(l+1.,p,a,b);
#else
    float i=floor(k),f=k-i;
    vec2 q=sin(vec2(3.,7.)*i),w=sin(vec2(3.,7.)*(i+1.));
    vec4 x=ft(l,p+q,a,b),y=ft(l,p+w,a,b);
    f=smoothstep(.3,.7,f+.35*(y.a-x.a));
    t=mix(x,y,f);
    r=gF==1.||f<.02?rt(l+1.,p+q,a,b):f>.98?rt(l+1.,p+w,a,b):mix(rt(l+1.,p+q,a,b),rt(l+1.,p+w,a,b),f);
#endif
  }
  // selapis daun gugur: satu daun acak per sel, bentuk lonjong runcing, tulang tengah, bayangan tipis di bawahnya
  vec4 daun(vec2 w,float s,float ds,float px,inout vec2 nr){
    vec2 o=floor(w/s),f=w-(o+.5)*s,h=hs2(o+s*777.),k=hs2(o.yx*1.7+s*333.);
    if(h.x>ds)return vec4(0.);
    float u=fract(h.x*97.1+k.x*13.7),a=.0095+.017*u*u+.005*k.y,b=a*(.26+.38*fract(k.y*31.3)),q=h.y*6.2832,c=cos(q),
      n=sin(q);
    f-=(k-.5)*max(0.,s-2.1*a);
    vec2 l=vec2(f.x*c+f.y*n,-f.x*n+f.y*c);
    l.y+=(l.x*l.x/a-.4*a)*(k.x-.5)*.9;
    float t=l.x/a,m=b*(1.-t*t)*(1.+.4*t),e=abs(l.y)-m,by=abs(t)<1.?smoothstep(px*.6+.0004,-px*.6-.0004,e):0.,
      t2=(l.x-.003)/a,by2=abs(t2)<1.12?smoothstep(.004,-.003,abs(l.y-.003)-b*1.1*(1.05-t2*t2*.8)):0.;
    vec3 C=u<.34?vec3(.44,.285,.125):u<.54?vec3(.54,.36,.075):u<.80?vec3(.200,.108,.048):vec3(.46,.34,.19);
    C*=(.62+.62*k.y)*(l.y>0.?1.08:.80)*(1.-.35*smoothstep(.0012,.0004,abs(l.y))*step(abs(t),1.));
    nr=mix(nr,vec2(-n,c)*(l.y>0.?.38:-.38),by);
    return vec4(mix(vec3(0.),C,by),max(by,by2*.42));
  }
  float grs(float d,float w,float px){
    return min(1.,(2.*w+.002)/px)*(1.-smoothstep(w-px*.6,w+px*.6+.0012,d));
  }`;
export const FRAG_ISI = `
  vec3 C=vec3(.3);
  vec2 nr=vec2(0.);
  float rg=.93,ao=1.;
  {
int K=int(vK.x+.5);
    float sd=vK.y;
    vec2 P=vU.xy,E=vU.zw,dX=dFdx(P),dY=dFdy(P);
    float px=max(length(dX),length(dY)),dkt=1.-smoothstep(.02,.075,px),jh=smoothstep(.014,.05,px);
    gM=sqrt(length(dX)*length(dY));
    gF=smoothstep(.07,.13,gM);
    gN=1.+(.65+1.*smoothstep(.002,.013,gM))*(1.-smoothstep(.030,.095,gM));
    vec2 mu=(vW-uM.xy)/uM.zw,te=smoothstep(vec2(.499),vec2(.44,.45),abs(mu-.5));
    vec4 mc=mix(vec4(1.,K==0?.36:.5,K==4?.24:K==0?.9:.5,.5),texture2D(tM,clamp(mu,.002,.998)),
      K==0?te.x*te.y:step(.0001,te.x*te.y));
    float dk=mc.r*1.25,rl=mc.g*2.,fm=mc.b,kb=0.;if(K==4&&sd>39.){
      sd-=28.;
      kb=1.;
    } // jenis 4 sd 40 ke atas = tanah kebun yang selalu teduh: corak sd - 28, jauh lebih gelap
float k8=mc.a*9.+vW.x*.021+vW.y*.013;
    vec4 t,r;
    vec4 d=ul(0.,P/6.1,6.1),e=ul(0.,P*mat2(.8,.6,-.6,.8)/2.3+.37,2.3);
    d.a=mix(d.a,.5,jh);
    e.a=mix(e.a,.5,jh*.8);
    if(K<=1||K==11||K==12){ // batako tulang ikan; cat = lapisan aus di atasnya
      vec2 o;
      tulang(P,dX,dY,o,t,r);
      vec2 h=hs2(o+7.),k=hs2(o.yx+91.);
      float lp=K==0||sd>.5?mix(.30,.90,fm):fm*.45;
      nr=lr(r)*(1.35-.65*lp)+(k-.5)*.045*dkt*(1.-.6*lp);
      float v=(h.x-.5)*.26+(h.y>.93?.15:0.)-(h.y<.06?.16:0.);
      vec3 w=mix(vec3(.205,.187,.152),vec3(.222,.186,.146),k.x);
      w=mix(w,vec3(.228,.176,.142),step(.955,k.y));
      vec3 f=nb(t);
      f=tajam(mix(vec3(dot(f,vec3(.33))),f,.75));C=w*.60*(1.+v*mix(.35,1.,dkt)*(1.-.5*lp))*mix(f,sqrt(max(f,vec3(.02))),lp*.55);
 float cl=1.-smoothstep(.26,.50,t.a);
      C=mix(C,vec3(.205,.165,.115)*(.5+.6*d.a),cl*lp*.45*dkt);                     // pasir mengisi celah di jalan yang ramai
 C=mix(vec3(dot(C,vec3(.33))),C,.66)*vec3(1.035,.995,.97);
      C*=mix(1.,.62+.76*e.a,.30+.35*lp);
      C=mix(C,vec3(dot(C,vec3(.33)))*vec3(1.03,1.,.965),.30*lp);
      rg=mix(r.b,.80,lp*.35);
      ao=mix(1.,r.a,dkt);
 if(K>=11){
        vec4 q=ft(13.,P/2.1,dX/2.1,dY/2.1);
        float w2=K==11?.80:sd>.5?.38:.5,cv=smoothstep(.30,.60,w2*.62+(e.a-.5)*1.3+(t.a-.55)*.55-smoothstep(1.2,2.4,
          nb(q).r)*.45*dkt-hs(o+3.)*.12*dkt)*grs(abs(E.x),E.y,px);
        vec3 ct=K==11?vec3(.62,.605,.56):vec3(.46,.335,.10);
        C=mix(C,ct*(.45+.55*f),cv*(K==11?.93:sd>.5?.50:.66));
        rg=mix(rg,.62,cv);
      }
}
    else if(K==2){ // grass-block
 vec2 id;
      keping(P,dX,dY,sd,id,t,r);
      vec2 h=hs2(id+sd*vec2(37.,91.)),k=hs2(id.yx+sd*13.+5.);
      nr=lr(r)*1.15+(k-.5)*.035*dkt;
      vec3 w=mix(vec3(.243,.198,.150),vec3(.252,.214,.168),k.x);
      float v=(h.x-.5)*.24;
      if(h.y<.006||(sd==4.&&all(equal(id,uG)))){
        w=vec3(.095,.085,.072);
        v=0.;
      }
      float hl=1.-smoothstep(.34,.56,t.a);
      vec3 f=nb(t);
      f=tajam(mix(vec3(dot(f,vec3(.33))),f,.7));
      C=w*(1.+v*mix(.4,1.,dkt))*f*.60*(.66+.68*e.a);
      float ms=smoothstep(.46,.70,d.a+.22*(k.y-.5));
      vec3 so=mix(vec3(.128,.086,.056),vec3(.074,.088,.030),ms*.85)*f*1.45;
      C=mix(C,so,hl*mix(.7,1.,dkt));
      C=mix(C,C*vec3(.74,.78,.60),ms*.45*(1.-hl));
      C=mix(C,vec3(.110,.082,.054)*(.5+.6*f),fm*.42);
      rg=mix(r.b,.97,hl);
      ao=mix(1.,r.a,dkt);
      float bt=E.x-.215;
      if(bt<0.){
        vec4 q=ft(11.,P/1.9,dX/1.9,dY/1.9);
        float b=smoothstep(.004+px*.5,-.004-px*.5,bt);
        C=mix(C,vec3(.175,.140,.105)*nb(q)*(.5+e.a),b);
        nr=mix(nr,lr(d)*.3,b);
      }
      C*=1.-.55*grs(E.y,.004,px);
      C=mix(vec3(dot(C,vec3(.33))),C,.80)*mix(vec3(.88,.86,.80),vec3(1.0,.99,.96),jh);
}
    else if(K==3){ // bata merah berdiri melintang
 float i=floor(P.y/.1055),fy=(P.y/.1055-i),b=min(min(fy,1.-fy)*.1055,.1075-abs(P.x));
      vec2 h=hs2(vec2(i,sd*9.+3.));
      t=ft(11.,P/.9+h,dX/.9,dY/.9);
      r=rt(12.,P/.9+h,dX/.9,dY/.9);
      vec4 u=ub(P/1.1+h,dX/1.1,dY/1.1);
      float j=grs(b+(u.a-.5)*.005,.0021,px),bv=smoothstep(.009,.002,b+(u.a-.5)*.006);
      nr=lr(r)*1.2+lr(u)*.22;
      if(min(fy,1.-fy)*.1055<.1075-abs(P.x))nr.y+=(fy<.5?1.:-1.)*bv*.40*dkt;
      else nr.x-=sign(P.x)*bv*.40*dkt;
      nr+=(h-.5)*.05*dkt;
      C=mix(vec3(.158,.066,.052),vec3(.124,.058,.048),h.x)*(.80+.40*h.y)*nb(t)*mix(1.,tr(u.b),.35);
      C=mix(C,vec3(.20,.135,.108)*nb(t),smoothstep(.55,.75,u.a)*.45);
      C=mix(C,vec3(.135,.100,.070)*(.6+.8*u.a),smoothstep(.50,.72,d.a)*.42+fm*.4);
      C=mix(C,vec3(.055,.038,.027),j*.85);
      C=mix(C,vec3(.150,.112,.086),.45*jh);
}
    else if(K==4||K==5){ // tanah berserasah jerami, atau rumput
 float tk=0.;float z=K==4?1.7:2.5,gm,n;
      acakf(K==4?5.:7.,P/z,dX/z,dY/z,k8,t,r);
      gm=(d.a-.5)*1.1+(e.a-.5)*1.5;
      vec3 f=nb(t)*mix(vec3(1.),nb(ul(K==4?5.:7.,P.yx/(z*5.3)+.2,z*5.3)),.75)*(1.+gm*.60*(1.-.3*jh));
      nr=lr(r)*(K==4?.75:.9);
      n=(mc.a*2.-1.)*.95+(d.a*2.-1.+gm*.5)*.75*(1.-jh);
      if(K==4){
        float w=clamp(fm*1.2-.10+n*.40,0.,1.),gl=smoothstep(2.,5.,sd),tp=smoothstep(.62-.40*w,.30-.30*w,
          t.a+.30*(e.a-.5));
        vec3 js=mix(mix(mix(vec3(.275,.160,.082),vec3(.335,.228,.125),gl),vec3(.42,.292,.165),smoothstep(0.,.5,w)),
          vec3(.54,.405,.250),smoothstep(.5,1.,w)),so=mix(mix(vec3(.118,.062,.034),vec3(.175,.112,.062),gl),vec3(.34,
          .232,.142),w);
        C=mix(js,so,tp*.8)*f*max(.34,.86-.36*smoothstep(3.,9.,sd)-.035*max(0.,sd-9.))*mix(vec3(1.),vec3(1.,1.05,.76),
          smoothstep(6.,9.,sd));
        float hj=smoothstep(.10,.55,n*.9*min(1.,sd/8.)+sd/32.-.35);
        if(hj>.01){
          vec4 q=ft(7.,P/2.1,dX/2.1,dY/2.1);
          C=mix(C,vec3(.120,.128,.046)*nb(q),hj*.75);
        }
        C=mix(C,vec3(dot(C,vec3(.34)))*vec3(1.14,1.,.82),.25*jh);
        C=mix(C,vec3(.090,.066,.042)*f,smoothstep(.56,.74,e.a*.55+d.a*.45)*.65);
        C=mix(vec3(dot(C,vec3(.34))),C,.84)*vec3(.77,.765,.74)*mix(vec3(1.),vec3(.50,.52,.46),kb);}
 else{C=mix(vec3(.098,.112,.040),vec3(.185,.178,.078),smoothstep(-.3,.5,n))*f;
        if(sd==13.){
          vec2 q=(vW-vec2(-80.,60.))/vec2(30.,15.);
          float gs=exp(-dot(q,q))*.95+bh(mat2(.8,.6,-.6,.8)*vW/11.)*.34+bh(vW/3.7+7.)*.26+bh(vW/1.3)*.14+gm*.22-.52;
          tk=smoothstep(.02,.80,gs)*.8;
          C=mix(C*vec3(1.10,1.16,.92),vec3(.270,.215,.118)*f,tk);
          C*=.86+.30*bh(vW/19.+3.);
        }
        else{
          tk=smoothstep(.22,.95,n+sd/16.-.45)*.8;
          C=mix(C,vec3(.235,.182,.112)*f,tk);
        }
        C*=1.+.28*smoothstep(8.,14.,sd);
        C*=sd==13.?vec3(.70,.76,.54):vec3(.84,.91,.62);
        if(sd>14.){
          vec2 q=vW+vec2(9.,4.);
          float a1=bh(q/7.3)*.6+bh(q/2.7+3.)*.27+bh(q/.9)*.13,lh=step(21.,vW.y)*step(vW.x,-43.),
            tn=smoothstep(.47-.05*lh,.60+.10*lh,a1-.13*smoothstep(-34.,-29.,vW.x)+.05-.13*lh+gm*.10*lh+.12*(e.a-.5));vec4 u=ft(5.,P/2.3,dX/2.3,dY/2.3);
          vec3 tt=mix(vec3(.140,.112,.076),vec3(.205,.172,.122),bh(q/1.7+9.))*mix(vec3(1.),nb(u),.8);
          tk=tn;
          C=mix(C*mix(vec3(.58,.72,.50),vec3(1.0,1.02,.70),bh(q/3.9+20.)),tt*1.10,tn*.92)*mix(vec3(1.),vec3(.66,.68,
            .50),smoothstep(-34.,-29.,vW.x));
        } // halaman asrama: rumput tipis dan tanah cokelat berselang-seling
 }
      if(K==5&&sd>14.)C*=mix(vec3(.92,.96,.58),vec3(.96,.83,.62),tk);
 if(K==5)C=mix(vec3(dot(C,vec3(.3,.6,.1))),C,.80-.06*tk);
 if(K==5)C=mix(C,dot(C,vec3(.3,.6,.1))*vec3(1.04,1.07,.52),.45*(1.-.75*tk))*(.88+.42*(e.a-.5)+.30*(d.a-.5)); // cokelatnya diredam supaya tidak jingga di sinar sore
#ifndef HEMAT
 float hd=1.-smoothstep(.10,.20,gM);if(K==5&&hd>0.){
          vec2 p1=mat2(.86,.51,-.51,.86)*P/.78,x1=mat2(.86,.51,-.51,.86)*dX/.78,y1=mat2(.86,.51,-.51,.86)*dY/.78;vec4 s1=ft(5.,p1,x1,y1),r1=rt(6.,p1,x1,y1);float g1=dot(nb(s1),vec3(.3,.6,.1)),hl=mix(1.,.55,tk)*hd;C*=mix(1.,clamp(pow(max(g1,.05),1.25),.28,2.),hl*.9);C=mix(C,C*vec3(1.14,1.05,.72),smoothstep(1.1,1.7,g1)*hl*.6);nr+=lr(r1)*.55*hl;} // helai: foto jerami yang sama, dipakai kecil dan diwarnai rumput
#endif
      rg=r.b*1.05;
      ao=mix(1.,r.a,dkt*(K==5?.6:1.));
    }
    else{
      if(K==6){
        acakf(9.,P/1.9,dX/1.9,dY/1.9,k8*1.3,t,r);
        vec3 f=nb(t);
        f=tajam(mix(vec3(dot(f,vec3(.33))),f,.45));
        C=vec3(.086,.081,.073)*(1.+.45*sd)*f*(.66+.68*d.a)*(.80+.40*e.a);nr=lr(r)*(1.05+.45*gN);
        rg=r.b*.98;
        ao=mix(1.,r.a,dkt);
#ifndef HEMAT
        // tepi yang tertimbun tanah, tambalan yang lebih gelap, dan retak halus
  float n1=bh(vW/3.4+11.),n2=bh(vW/.9+5.)*.6+bh(vW/.31)*.4,ts=smoothstep(.80,1.02,abs(E.x)+(n1-.5)*.26+(n2-.5)
          *.24);
        C*=1.-.20*smoothstep(.70,.74,bh(vW/5.3+31.)+(n2-.5)*.05);
        float rt=abs(bh(vW/2.3+n2*.12+50.)-.5),lr2=smoothstep(.45,.62,bh(vW/9.7+71.));
        C*=1.-.36*lr2*(1.-smoothstep(.004+px*.4,.012+px*.9,rt))*(1.-.8*jh);
  C=mix(C,vec3(.150,.112,.074)*(.55+.6*n2)
            *f,ts*.8);
          rg=mix(rg,.97,ts);
#endif
      }
      else if(K==10){
        t=ft(13.,P/3.1+.13*sin(P.yx*.9),dX/3.1,dY/3.1);
        r=rt(14.,P/3.1+.13*sin(P.yx*.9),dX/3.1,dY/3.1);
        vec3 f=nb(t);
        float ch=smoothstep(1.5,3.2,f.r)*smoothstep(.62,.76,d.a+.30*(e.a-.5));
        f=mix(f,vec3(dot(f,vec3(.3,.6,.1))),.45);
        C=mix(vec3(.098,.128,.076),vec3(.132,.160,.098),e.a)*mix(clamp(f,.3,1.7),vec3(1.),.60)*(.84+.32*d.a);
        C=mix(C,vec3(.30,.285,.24)*(.5+.5*min(f.g,1.6)),ch*.8);
        C=mix(C,vec3(.150,.122,.088)*(.5+.5*min(f.g,1.6)),.55*smoothstep(.45,.75,bh(vW/2.6+3.)*.65+e.a*.35));
        nr=lr(r)*1.3+lr(e)*.12;
        rg=mix(.66,.92,ch);
      }
 else if(K==9){ // plaza: petak 2,96 x 3,125 m berselang-seling tulang ikan dan grass-block, pita beton sikat kemerahan
  vec2 q=vec2(-P.x/2.96,P.y/3.125),id=floor(q),f=(q-id)*vec2(2.96,3.125),w=min(f,vec2(2.96,3.125)-f);
        float pt=P.x>0.?-1.:min(w.x,w.y)-.125,bs=smoothstep(px*.6+.003,-px*.6-.003,pt);
  vec3 cp=vec3(0.);
        vec2 np=vec2(0.),o;
        float rp=.9;
        if(bs<1.){
          if(mod(id.x+id.y,2.)<.5){
            tulang(P,dX,dY,o,t,r);
            vec2 h=hs2(o+7.);
            np=lr(r);
            cp=mix(vec3(.192,.182,.152),vec3(.205,.182,.150),h.y)*(1.+(h.x-.5)*.18*mix(.4,1.,dkt))*tajam(nb(t));
          }
          else{
            keping(P.yx,dX.yx,dY.yx,1.,o,t,r);
            np=lr(r).yx;
            float gr=smoothstep(.40,.66,e.a*.55+d.a*.55),hl=1.-smoothstep(.34,.56,t.a);
            cp=vec3(.210,.191,.151)*nb(t)*.92;
            cp=mix(cp,mix(vec3(.078,.060,.038),vec3(.085,.110,.034),gr)*nb(t)*1.4,hl);
            cp=mix(cp,vec3(.110,.120,.052),gr*.25);
          }
          rp=r.b;}
        vec4 u=ft(11.,P/2.5,dX/2.5,dY/2.5);
        vec3 cb=mix(vec3(.225,.172,.148),vec3(.262,.205,.176),e.a)*nb(u)*(.80+.40*d.a);
        if(P.x>.125){
          vec2 g=abs(fract(P/vec2(6.,3.125))-.5)*vec2(6.,3.125);
          cb*=1.-.45*grs(min(3.-g.x,1.5625-g.y),.006,px);
        }
        cb*=mix(1.,.72,smoothstep(.55,.8,d.a*.6+e.a*.4)*step(0.,P.x));
  C=mix(cp*(.74+.52*d.a),cb,bs);
        nr=mix(np*.9,lr(e)*.25,bs);
        C=mix(C,vec3(.07,.055,.04),grs(abs(pt),.004,px)*.6*step(P.x,0.));
        rg=mix(rp,.84,bs);
      }
      else{
        acakf(11.,P/2.3,dX/2.3,dY/2.3,k8,t,r);
        vec3 f=tajam(nb(t));
        vec4 b=ub(P/1.1,dX/1.1,dY/1.1);
        float l=tr(b.b);
        nr=lr(r)*1.6+lr(b)*.22;
        rg=r.b;
        if(K==7){float cr=step(.5,sd)*step(sd,1.5);
          f*=1.-.22*cr;
          f=mix(f,vec3(.80+.30*(dot(f,vec3(.33))-.8)),cr);
          nr*=1.-.7*cr;
          C=mix(vec3(.168,.152,.128),vec3(.204,.188,.161),d.a)*(1.+.3*sd)*f*(.62+.76*e.a)*mix(1.,l,.35);
          C=mix(C,C*vec3(.66,.72,.56),cr*smoothstep(.42,.70,d.a*.6+bh(vW/1.7+23.)*.45));
          if(E.x>0.){
            vec2 g=abs(fract(P/E.xy)-.5)*E.xy,j=E.xy*.5-g;
            float s=min(j.x,j.y);C*=1.-.62*grs(s+(b.a-.5)*.004,.005,px);C*=1.-.16*smoothstep(.12,.0,s);}}
  else if(K==8){
          vec2 g=P/vec2(.21,.105);
          g.x+=mod(floor(g.y),2.)*.5;
          vec2 o=floor(g),q=fract(g),j=min(q,1.-q)*vec2(.21,.105),h=hs2(o+sd*7.);
          t=ft(11.,P/1.3+h,dX/1.3,dY/1.3);
          float s=min(j.x,j.y)+(b.a-.5)*.004,bv=smoothstep(.010,.002,s)*dkt;
          C=mix(vec3(.134,.122,.103),vec3(.152,.132,.108),h.y)*(1.+(h.x-.5)*.30*mix(.35,1.,dkt))*(.62+.76*d.a)
            *mix(tajam(nb(t)),vec3(1.),.35*jh)*mix(1.,l,.6*(1.-jh))*(.75+.5*mix(e.a,.5,smoothstep(.006,.028,px)))
            *(.88+.24*bh(P/4.3));
          nr=lr(b)*.45*(1.-.7*jh)+(h-.5)*.05*dkt+(j.x<j.y?vec2(q.x<.5?1.:-1.,0.):vec2(0.,q.y<.5?1.:-1.))*bv*.45;
          C=mix(C,mix(vec3(.07,.06,.045),vec3(.060,.072,.026),smoothstep(.45,.62,d.a)),grs(s,.0024,px)*.8);
          if(sd==6.)C*=vec3(1.32,.90,.78);
          rg=.90;
#ifndef HEMAT
          // tepi setapak: tanah dan rumput merambat ke atas ubin, batasnya tidak rata. E.x = -1..1 melintang, jadi jaraknya ke tepi (m) dari P.x
          if(abs(E.x)>.5){
            float tp=(1./abs(E.x)-1.)*abs(P.x),n2=bh(vW/.42+3.)*.65+bh(vW/.13)*.35,ts=1.-smoothstep(.0,.05+px*.5,
              tp-.01-.13*n2*n2*(.3+1.3*bh(vW/2.9+15.))-.05*(e.a-.5));
            vec3 tm=mix(vec3(.150,.116,.074),vec3(.106,.113,.050),smoothstep(.42,.66,bh(vW/.8+40.)+(e.a-.5)*.5))
              *(.35+1.1*n2)*f*(.6+.8*b.a);
            C=mix(C,tm,ts*.92);
            nr=mix(nr,lr(r)*1.2,ts);
            rg=mix(rg,.97,ts);
          }
#endif
        }
        else if(K==13){
          float u=abs(E.x);
          C=vec3(.034,.029,.022)*(.5+b.a)*f*mix(.35,1.3,smoothstep(.2,.95,u));
          C=mix(C,vec3(.10,.075,.045)*l,smoothstep(.56,.7,e.a)*.35);
          rg=.45;
          ao=.55;
        }
        else{
          vec2 g=abs(fract(P/vec2(.045,.30))-.5)*vec2(.045,.30);
          float q=grs(.0225-g.x,.007,px)*step(g.y,.13);
          C=mix(vec3(.155,.148,.138)*(.5+b.a)*f,vec3(.012),q)*(.6+.8*d.a);
          rg=.62;
        }
      }
    }
#ifndef HEMAT
    if(K==6){ // tambalan dan retak
      vec2 c=floor(vW/vec2(13.,9.)),q=(vW-(c+.5)*vec2(13.,9.)),h=hs2(c+3.),k=hs2(c.yx+61.);
      q-=(h-.5)*vec2(6.,4.);
      float a=(k.x-.5)*.5;
      q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
      vec2 z=vec2(.7+1.9*h.y,.6+1.1*k.y);
      float g=max(abs(q.x)-z.x,abs(q.y)-z.y)+(e.a-.5)*.10+(bh(vW*1.3)-.5)*.5+(bh(vW*4.1)-.5)*.16,tb=step(.80,
        k.x)*smoothstep(px+.05,-px-.05,g)*(.55+.45*d.a);
      C*=1.-.17*tb;
      C=mix(C,vec3(.03),grs(abs(g),.012,px)*step(.80,k.x)*.3);
      rg-=.08*tb;
      float gr=abs(bh(vW*.55+7.)*.62+bh(vW*1.9)*.27+bh(vW*7.)*.11-.5),zn=smoothstep(.60,.74,bh(vW/6.3+30.))
        *smoothstep(.40,.56,bh(vW/1.7+11.));float rt=(1.-smoothstep(.0025,.0065+px*.5,gr))*zn*(1.-tb)*min(1.,.009/px);
      C*=1.-.50*rt;}
#endif
    if(K<=2||K==6||K==7||K==8){
      float lb=bh(vW/11.)*.6+bh(vW/3.1+9.)*.4;
      C*=.86+.28*lb;
      rg+=(.5-lb)*.14;
    }
    if(K!=4&&K!=5&&K!=13){
      {
        float r2=K<=1||K==6?mix(1.,rl,.55):rl;
        C*=r2;
        if(K<=2||K==6)rg=max(rg-.12*smoothstep(.97,.62,rl),.78);
      }
      float kt=smoothstep(.34,.10,dk);
      C=mix(C,vec3(.115,.082,.052)*.7,kt*.42);
      ao*=mix(1.,.66,smoothstep(.30,.06,dk));
    }
    else if(K!=13)ao*=mix(1.,.80,smoothstep(.26,.05,dk));
    {
      float ld=K==2?(sd>4.5?.12:sd<2.5?.26:.52):K==3?.34:K==1?.045:K==0||K==6?.012:K==4?.36:K==8?.06:0.;
      if(ld>0.){
        float jl=1.-smoothstep(.010,.030,px);
        if(K!=4&&K!=5)ld=ld*(.35+1.3*mc.a)+1.25*smoothstep(.34,.08,dk)*(K==0||K==6?.35:1.);
        if(jl>0.&&ld>.004){
          vec2 n2=nr;
#ifdef HEMAT
          vec4 q=daun(vW,.135,min(1.,ld*1.7),px,n2); // satu lapis daun gugur, lebih rapat
#else
          vec4 q=daun(vW,.118,ld,px,n2);
          C=C*(1.-q.a*jl)+q.rgb*jl;
          q=daun(mat2(.82,-.57,.57,.82)*vW+3.3,.165,ld*.9,px,n2);
#endif
          C=C*(1.-q.a*jl)+q.rgb*jl;
          nr=mix(nr,n2,jl);
        }
        C=mix(C,vec3(.36,.25,.13),min(.12,ld*.10)*(1.-jl));
      }
    }
C*=1.12;
    nr*=1.-.85*smoothstep(.03,.08,min(length(dX),length(dY))); // dari udara kemiringan foto cuma jadi kotak-kotak berulang
}
  diffuseColor.rgb=C;`;
