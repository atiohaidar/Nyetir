// Isi shader kotoran untuk gedung dan tiang: tiang, dinding, atap, kaca.
// Digabung di isi.js; arti C, K, L, dan g_Kt dijelaskan di sana.

export const ISI_GEDUNG = {
  // tiang galvanis: percikan di kaki, garis air samar, beda antar tiang
  tiang: `vec3 n=normalize(vNn);
    float an=atan(n.z,n.x)*.16,h=vNw.y;
    vec4 a=texture2D(tNy,vec2(an+vNw.x*.13,h/5.7+vNw.z*.11)),b=texture2D(tNy,vec2(an*3.+vNw.z*.4,h/.55));
    float r1=texture2D(tNy,vNw.xz/61.).r;
    C=mix(C,vec3(nyL(C))*vec3(1.02,1.,.95),.62);
    {
      float y0=max(nyL(C),.004);
      C*=pow(.165/y0,.55);
    }
    C*=(.80+.34*r1)*(1.-.16*smoothstep(.55,.90,a.b));
    float kt=smoothstep(1.15,.36,h+(b.r-.5)*.55)*(.30+.7*b.r);
    C=mix(C,vec3(.150,.125,.092),kt*.52);
    K=mix(K+.10*a.r,.93,kt*.75);
    L*=1.-.8*kt;
    C=mix(C,vec3(.125,.056,.028),smoothstep(.66,.88,b.r*.6+a.b*.4)*smoothstep(.62,.40,h)*.55);
C=mix(C,vec3(.21,.185,.150),smoothstep(.6,.95,n.y)*.45);`,
  // dinding: garis air di bawah ambang dan tepi atap, lumut di kaki, merah yang pudar
  dinding: `vec3 n=normalize(vNn);
    float tg=1.-smoothstep(.35,.75,abs(n.y)),dt=smoothstep(.6,.95,n.y),y=vNw.y;
#ifdef MENARA
    float s=atan(vNw.z-uMn.y,vNw.x-uMn.x)*33.;
    float dk=step(length(vNw.xz-uMn),52.);
    if(dk<.5)s=abs(n.x)>abs(n.z)?vNw.z:vNw.x;
    float tt=dk*texture2D(tTt,vec2(s/207.345+.5,y/uTy)).r;
#elif defined(ASRAMA)
    vec3 ln=normalize(vNm);
    bool pj=abs(ln.x)>abs(ln.z);
    float s=pj?vNm.z:vNm.x;
    vec4 t4=texture2D(tTt,vec2(s/54.+.5,y/uTy));
    float tt=pj?(ln.x>0.?t4.r:t4.g):(ln.z>0.?t4.b:t4.a);
    s+=vNw.z*.37+vNw.x*.11;
#else
    float s=abs(n.x)>abs(n.z)?vNw.z:vNw.x,tt=0.;
#endif
    vec4 a=texture2D(tNy,vec2(s/8.3,y/11.7+s*.013)),b=texture2D(tNy,vec2(s/2.9,y/6.1));
float mr=smoothstep(.03,.14,C.r-1.7*max(C.g,C.b)),pu=smoothstep(.10,.40,nyL(C)),lp=15.,uk=2.,kt=1.,kc=0.;
    vec2 pf=vec2(s,-y);
    if(dt>.5)pf=vNw.xz;
#ifdef ANEKA
    {
      vec2 q=floor(vMapUv*vec2(4.,2.));
      float sl=q.x+(1.-q.y)*4.;
      if(sl==1.||sl==2.){
        lp=17.;
        uk=2.7;
        kt=1.3;if(dt>.5){
          vec2 h=normalize(n.xz+vec2(1e-5,0.));
          pf=vec2(dot(pf,vec2(-h.y,h.x)),dot(pf,h));
        }
      }
      else if(sl==0.){
        lp=17.;
        uk=2.7;
        kt=.6;
      }
      else{
        lp=11.;
        uk=2.6;
        kt=2.;
        if(sl==3.)C=mix(C,nyL(C)*vec3(1.06,1.,.90),.55);
      }
    }
#endif
#ifdef ASRAMA
    if(dt<=.5)pf.x=pj?vNm.z:vNm.x;kc=(1.-smoothstep(.030,.075,max(C.r,max(C.g,C.b))))*tg;
#endif
{
      vec2 q=pf/uk,qx=dFdx(q),qy=dFdy(q);
      vec4 t=ft(lp,q,qx,qy),r=ft(lp+1.,q,qx,qy);
      vec3 f=nb(t),m=vec3(1.);
#ifndef HP
      m=nb(ft(11.,q*.23+.31,qx*.23,qy*.23));
#endif
      f=mix(mix(vec3(dot(f,vec3(.333))),f,.6),vec3(1.),smoothstep(.05,.28,length(fwidth(pf)))*.7);C*=mix(vec3(1.),f*mix(1.,m.g,.38),(lp==15.?.95:.80)*(1.-kc));K=mix(K,r.b,.6);
      normal=miring(normal,-vViewPosition,pf,lrF(r)*kt*(1.-kc));
#if defined(ANEKA)&&!defined(HP)
      if(kt==1.3)seng(C,normal,-vViewPosition,pf,a.r,b.r);
#endif
    }
C*=1.+(a.r-.5)*mix(.07,.12,mr);
    float g=smoothstep(.42,.92,b.b*.62+a.b*.38),ar=tg*g*(.018+DINGIN*tt)*mix(.55,1.,pu);
    C*=1.-ar*vec3(.90,1.,1.10);
    C=mix(C,vec3(.42,.060,.058)*(.8+.4*a.r),mr*(.25+.13*smoothstep(.45,.9,a.r*.6+b.g*.4))*(.55+.45*smoothstep(0.,9.,
      y)));
    C=mix(C,C*vec3(.60,.565,.50),dt*(.30+.50*b.r)*pu);
    C*=1.-.08*smoothstep(.38,.62,nyL(C)); // cat putih yang kena hujan bertahun-tahun tidak seputih kertas
float kk=tg*smoothstep(.75,.0,y+(a.r-.5)*.9-.12);
    C*=1.-kk*(.25+.45*b.r)*vec3(.72,.66,.86);
    C=mix(C,vec3(.165,.128,.088),tg*smoothstep(.30,.0,y+(b.r-.5)*.24)*.55);
K=mix(K,.95,clamp(ar+kk*.5+dt*.5,0.,1.));
    K=mix(K,.62,mr*.7);
    C=mix(C,vec3(nyL(C))*vec3(1.25,.95,.92),mr*.03);
#ifdef ASRAMA
C=mix(C,vec3(.115,.130,.138),kc);
    K=mix(K,.07+.10*b.r,kc);
    L=mix(L,.82,kc);
    normal=normalize(normal+vec3((a.r-.5)*.03,(b.r-.5)*.02,0.)*kc);
#endif
`,
  // genteng dan atap: debu, alur air searah kemiringan, beda tiap gedung
  atap: `vec3 n=normalize(vNn);
    if(n.y<0.)n=-n;
    vec2 h=normalize(n.xz+vec2(1e-4,0.)),pf=vec2(dot(vNw.xz,vec2(-h.y,h.x)),dot(vNw.xz,h)/max(n.y,.25));
    vec4 a=texture2D(tNy,vNw.xz/17.9+.21),b=texture2D(tNy,vec2(pf.x/3.7,-pf.y/7.3));
    vec2 q=pf/2.6,qx=dFdx(q),qy=dFdy(q);
    vec4 t=ft(LAPIS,q,qx,qy),r=ft(LAPIS+1.,q,qx,qy);
    float jh=smoothstep(.035,.20,length(fwidth(pf)));
    vec3 f=mix(nb(t),vec3(1.),jh*.85);C*=mix(vec3(dot(f,vec3(.333))),f,.45);
    C*=1.+jh*((a.g-.5)*.16+(texture2D(tNy,vec2(pf.x/41.,-pf.y/53.)).r-.5)*.34); // dari jauh ubin foto larut, diganti noda besar yang tidak berulang
normal=miring(normal,-vViewPosition,pf,lrF(r)*1.2);
    C*=1.+(a.r-.5)*.16;
    if(LAPIS>18.)C=mix(vec3(nyL(C)),C,.70)*1.08;
    C*=1.-.12*smoothstep(.55,.9,b.b);
    C=mix(C,vec3(.30,.255,.215)*(.8+.4*b.g),smoothstep(.45,.95,a.b*.35+b.r*.65)*.10);
    K=r.b;
#ifdef ASBES
{ // genteng metal bermotif: baris mendatar 37 cm bertumpuk, tiap keping 22 cm, warna cokelat tua yang lapuk tidak merata (foto drone asrama)
float px=length(fwidth(pf));vec2 e=pf/vec2(.22,.37);float br=floor(e.y);e.x+=.5*mod(br,2.);
      vec2 i=floor(e),g=e-i;
      float u=fract(sin(dot(i,vec2(12.99,78.23)))*43758.5),lb=fract(sin(dot(floor(e/vec2(6.,1.)),vec2(39.3,11.7)))*4375.5),d=1.-smoothstep(.05,.24,px),d2=1.-smoothstep(.16,.50,px);
vec4 m=texture2D(tNy,vec2(pf.x/3.3,pf.y/6.1)+.13);
      float tua=smoothstep(.30,.80,a.r*.45+m.b*.30+b.g*.25);
      vec3 s=mix(vec3(.128,.062,.046),vec3(.056,.031,.026),clamp(tua+(lb-.5)*.55*d2+(u-.5)*.5*d,0.,
        1.));
      s*=1.+.10*d*cos((g.x-.5)*6.283);
      float tp=abs(g.y-.5)*2.;
      s*=mix(1.,.62+.55*smoothstep(1.,.55,tp),d2);
      // bibir tiap baris jatuh gelap
s=mix(s,vec3(.155,.140,.118),.30*smoothstep(.62,.92,m.r*.5+b.r*.5));
        s=mix(s,vec3(.050,.044,.036),.55*smoothstep(.66,.90,m.g*.55+a.b*.45)); // debu, lumut kering
C=mix(C,s,.96);
      K=mix(K,.86,.6);
    }
#elif !defined(HP)
    if(LAPIS<18.)seng(C,normal,-vViewPosition,pf,a.r,b.r);
#endif
`,
  // kaca gedung: bekas air dan debu tipis di tepi bawah
  kaca: `float s=atan(vNw.z-uMn.y,vNw.x-uMn.x)*33.;
    vec4 a=texture2D(tNy,vec2(s/11.3,vNw.y/17.)),b=texture2D(tNy,vec2(s/3.1,vNw.y/4.3));
    float g=smoothstep(.45,.95,a.b*.5+b.b*.5);
    K+=.05*g+.05*smoothstep(.5,1.,a.r);
    C=mix(C,vec3(.30,.30,.28),.035*g+.03*b.r);
    L*=1.-.05*g;`,
};
