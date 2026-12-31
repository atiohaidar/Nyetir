// Isi shader kotoran untuk tanah dan lantai: tanah, kanstin, cor (granit dan beton), lahan (rumput dan lahan jauh).
// Digabung di isi.js; arti C, K, L, dan g_Kt dijelaskan di sana.

export const ISI_TANAH = {
  // paving, aspal, beton, tanah: noda lama di bawah tajuk, pasir di kaki kanstin, beda terang yang lebar
  tanah: `vec2 p=vNw.xz,u=(p-uPt.xy)/uPt.zw;
    vec4 P=texture2D(tPt,u);
    if(any(greaterThan(abs(u-.5),vec2(.498))))P=vec4(0.,0.,0.,.5);
    vec4 a=texture2D(tNy,mat2(.82,-.57,.57,.82)*p/21.3);
#ifdef HP
    vec4 b=texture2D(tNy,p/1.9+.37);
#else
    vec4 b=texture2D(tNy,mat2(.94,.34,-.34,.94)*p/1.43+.37);
#endif
#ifdef LAHAN
    bool tn=vK.x>3.5&&vK.x<5.5;
    float mt=step(vK.x,3.5)+step(5.5,vK.x)*step(vK.x,9.5);
#else
    bool tn=TANAHNYA==1;
    float mt=1.;
#endif
    float px=length(fwidth(p)),dn;
    if(tn){
      float g=(a.r-.5)*.34+(b.r-.5)*.18+(P.a-.5)*.26;
      C*=1.+g;
      C=mix(C,C*vec3(.90,1.05,.80),smoothstep(.58,.85,a.g*.3+P.a*.7)*.5);
      C*=1.-.30*P.b*(.5+b.r);
      dn=P.r*.30*smoothstep(.25,.8,a.r)+P.g*P.g*.30+P.b*.25;}
    else{
      C*=1.+(a.r-.5)*.13+(b.r-.5)*.07+(P.a-.5)*.14;
float ls=smoothstep(.46,.80,P.r*.60+b.r*.46)*mt;
      C*=1.-ls*vec3(.20,.205,.24);
      K-=.10*ls;
      float gk=smoothstep(.70,.93,a.b*.45+b.r*.55)*.10*mt;
      C*=1.-gk;
      K-=gk*.5;
      float ps=smoothstep(.28,.95,P.g*.85+(b.r-.5)*.75)*.34+smoothstep(.60,.92,a.r*.6+b.r*.4)*.10;
      C=mix(C,vec3(.265,.215,.155)*(.75+.5*b.g),ps*mt);
      K=mix(K,1.,ps*mt);
      dn=mt*(smoothstep(.12,.90,P.g+(a.r-.5)*.5)*(.20+.55*P.r)+.050*P.r+.012);
    }
    float th=1.02-dn*.90,sr=fract(b.a*17.3),lv=mix(smoothstep(th-.05,th+.03,b.a),dn*.50,smoothstep(.007,.022,px));
    C=mix(C,mix(vec3(.235,.140,.070),vec3(.46,.315,.150),sr)*(.72+.5*b.g),lv*.92);
    K=mix(K,.85,lv);`,
  // kanstin: tiap balok sedikit beda, percikan tanah di kaki, gosokan ban, tanah dan debu di atas
  kanstin: `vec3 n=normalize(vNn);
    float s=abs(n.x)>abs(n.z)?vNw.z:vNw.x,tg=1.-smoothstep(.3,.8,abs(n.y)),dt=smoothstep(.7,.95,n.y),h=vNw.y;
    vec4 a=texture2D(tNy,vec2(s,h+vNw.x*.31+vNw.z*.17)/2.7),b=texture2D(tNy,vec2(s,h*1.3)/.61);
#ifdef BALOK
    vec2 bk=vec2(floor(vP.x),vP.w);
    float r1=fract(sin(dot(bk,vec2(12.99,78.23)))*43758.5),r2=fract(r1*57.31+.17);
#else
    float r1=texture2D(tNy,vNw.xz/9.1).r,r2=a.g;
#endif
    float pu=smoothstep(.10,.45,nyL(C));
    C*=mix(1.,.74+.18*r1+.09*a.r,pu);
    C=mix(C,vec3(.36,.335,.29),pu*(.04+.13*smoothstep(.50,.90,a.r+(r2-.5)*.4)));
    C=mix(C,C+vec3(.017,.018,.018)*(.3+1.4*a.r),1.-pu);
    C=mix(C,vec3(.19,.145,.098)*(.7+.6*b.r),dt*smoothstep(.40,.90,a.r*.55+b.r*.45)*.30);
float pc=tg*smoothstep(.080,.0,h+(b.r-.5)*.065-.035*r2)*(.5+.5*smoothstep(.25,.65,b.g));
    C=mix(C,vec3(.165,.128,.088)*(.7+.6*b.r),pc*.60);
#ifdef BALOK
    float bn=tg*step(.60,r1)*step(vJ,.5)*step(0.,vP.y)*smoothstep(.040,.062,h)*smoothstep(.142,.112,h);
    vec4 c=texture2D(tNy,vec2(h*1.9+r2,s*.23+r1));
    bn*=smoothstep(.55,.86,c.b*.75+b.r*.25);
    C=mix(C,vec3(.030,.029,.028),bn*.42*(.35+.65*pu));
    K=mix(K,.55,bn*.5);
#endif
K=mix(K,.96,max(pc,dt*.5));`,
  // granit dan beton cor tanpa tekstur sendiri: butiran dan noda dari foto
  cor: `vec3 n=normalize(vNn);
    vec2 pf=abs(n.y)>.7?vNw.xz:vec2(abs(n.x)>abs(n.z)?vNw.z:vNw.x,-vNw.y),q=pf/2.4,qx=dFdx(q),qy=dFdy(q),w=q*.21+.4;
    vec4 r=ft(12.,q,qx,qy),a=texture2D(tNy,vNw.xz/13.+vNw.y*.1);
    vec3 f=nb(ft(11.,q,qx,qy)),m=nb(ft(11.,w,qx*.21,qy*.21));C*=mix(vec3(1.),f*mix(1.,m.g,.6),.75)*(.90+.20*a.r);
    C=mix(C,C*vec3(.74,.70,.62),smoothstep(.55,.9,a.r*.6+a.g*.4)*.5);
    normal=miring(normal,-vViewPosition,pf,lrF(r)*1.4);
    K=clamp(K*.4+r.b*.55,0.,1.);`,
  // rumput dan lahan jauh: ulangan tekstur dipecah
  lahan: `vec4 a=texture2D(tNy,mat2(.77,-.64,.64,.77)*vNw.xz/67.),b=texture2D(tNy,vNw.xz/19.3+.4);vec2 q=vNw.xz/2.5,qx=dFdx(q),qy=dFdy(q),w=q*mat2(.8,.6,-.6,.8)*.31;
    vec4 t=ft(7.,q,qx,qy);
    C*=mix(vec3(1.),nb(t)*mix(vec3(1.),nb(ft(7.,w,dFdx(w),dFdy(w))),.6),.85);
    vec4 c=texture2D(tNy,vNw.xz/6.7+.1);
    C*=(1.+(a.r-.5)*.36+(b.r-.5)*.34)*(.72+.56*mix(c.r,c.g,.35));
    C=mix(C,C*vec3(1.22,1.03,.74),smoothstep(.55,.9,a.r*.5+b.r*.5)*.45);
#ifdef BERCAK
    {
      vec2 p=vNw.xz,su=normalize(vec2(SURYAXZ));
      float px=length(fwidth(p)),al=texture2D(map,vMapUv).a,vg,sw=0.,n1=texture2D(tNy,mat2(.93,.37,-.37,.93)
        *p/168.+.23).r,hj=smoothstep(-.12,.16,(C.g-C.r)/max(C.g,.01));
#ifdef JAUH
      sw=1.-smoothstep(.54,.68,al);
      vg=(1.-sw)*(1.-smoothstep(.80,.90,al));
#else
      vg=smoothstep(.62,.80,al);
#endif
      float hij=smoothstep(.26,.82,hj*.32+n1*.42+a.r*.20+b.r*.12),gd=smoothstep(.70,.80,b.r*.46+c.r*.26+(1.-n1)*.28)
        *(1.-.5*hij);
      // jalan setapak terinjak: garis berkelok, terputus-putus
      float ks=dot(p,vec2(.031,.052))+1.5*sin(p.y*.029+.7)+1.1*sin(p.x*.037+p.y*.011+2.),fs=abs(fract(ks/3.1416)-.5)
        *3.1416,ds=fs/max(length(vec2(dFdx(ks),dFdy(ks)))/max(px,1e-4)*1.41,.02);
      float js=(1.-smoothstep(.28,.62+px*.6,ds+(c.r-.5)*.35))*smoothstep(.42,.55,a.r)*min(1.,.8/max(px,.01));
      float tb=max(gd,js*.85);
vec3 muda=mix(vec3(.056,.087,.015),vec3(.106,.134,.022),b.r),kering=mix(vec3(.132,.109,.044),vec3(.205,.170,
        .078),c.r),tnh=mix(vec3(.175,.117,.073),vec3(.285,.200,.128),c.r),s=mix(kering,muda,hij);
s*=1.-.22*smoothstep(0.,.5,gd)*(1.-smoothstep(.5,1.,gd));
      s=mix(s,tnh,tb);
      // kaki rumput menaungi tepi tanah terbuka
// rumpun 3,6 m sampai 0,7 m: tinggi dari topeng, dibaca lagi ke arah matahari untuk sisi terang dan teduh pendek
      {
        mat2 m=mat2(.71,-.70,.70,.71);
        vec2 q=m*p/13.7,e=m*su/13.7;
        float h=texture2D(tNy,q).r,t=mix(.70,.50,hij)+.35*tb,w=.05+px*.10,k=smoothstep(t-w,t+w,h),
          l=clamp((h-texture2D(tNy,q+e*.38).r)*3.4,-1.,1.),z=smoothstep(t-w,t+w,texture2D(tNy,q+e*.85).r)*(1.-k),
          f=1.-smoothstep(.7,2.2,px);
        s*=1.-.36*z*f;
        s=mix(s,mix(mix(kering,vec3(.28,.235,.125),.4),muda*vec3(.74,.84,.68),smoothstep(.15,.5,hij))*(1.+.42*l*f),
          k*.80*mix(.55,1.,f));
      }
      {
        vec2 q=p/4.7+.37,e=su/4.7;
        float h=texture2D(tNy,q).r,t=mix(.66,.55,hij)+.3*tb,w=.06+px*.3,k=smoothstep(t-w,t+w,h),
          l=clamp((h-texture2D(tNy,q+e*.16).r)*3.,-1.,1.),f=1.-smoothstep(.18,.6,px);
        s*=1.+f*(k*(.06+.16*l)-.06*(1.-k));}
      s*=mix(vec3(1.),nb(t),.8)*(.80+.40*c.g);
C=mix(C,s*clamp(nyL(C)/.13,.72,1.25),vg*.74);
#ifdef JAUH
      // sawah: tiap petak umurnya sendiri. Lantai kampung (bukan jalan dan atap yang dilukis) gelap di sela rumah
      if(sw>.01){
        vec2 m=vec2(p.x*.996+p.y*.087,p.y*.996-p.x*.087),r=m/vec2(58.,44.),i=floor(r),g=abs(fract(r)-.5)*vec2(58.,44.);
        float u=fract(sin(dot(i,vec2(12.99,78.23)))*43758.5),v=fract(u*57.3),t=min(29.-g.x,22.-g.y);
        if(v>.45){
          t=min(t,14.5-abs(fract(m.x/29.)-.5)*29.);
          v=fract(v*7.7+floor(m.x/29.)*.37);
        }
vec3 w=mix(vec3(.030,.056,.012),vec3(.052,.078,.017),v);
        w=mix(w,vec3(.098,.110,.032),smoothstep(.70,.80,u));
        w=mix(w,vec3(.125,.096,.060),step(.97,u));
        w*=1.-.35*smoothstep(2.6,1.4,t);
        w=mix(w,mix(vec3(.075,.090,.028),vec3(.20,.165,.105),smoothstep(.45,.75,a.r*.6+n1*.4)),smoothstep(.75+px*.5,
          .35,t)*min(1.,1.1/max(px,.5))); // pematang pucat, kakinya gelap
C=mix(C,w*(.90+.22*b.r+.12*(c.r-.5)),sw*.92);
      }
      {
        float kp=smoothstep(.84,.90,al)*(1.-smoothstep(.94,.985,al));
        C=mix(C,mix(vec3(.060,.072,.028),vec3(.17,.135,.10),smoothstep(.45,.75,b.r*.5+c.r*.5)),kp*.8);
      }
#endif
    }
#endif
`,
};
