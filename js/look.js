/* Renderer, skies, surface shaders and the camera effects applied after each frame. */
const $=id=>document.getElementById(id);
const {Color,Vector2,Vector3,Matrix4}=THREE;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
const canvas=$('view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,1,900);
const sun=new THREE.DirectionalLight('#fff',3);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;
const fill=new THREE.HemisphereLight('#cfe2ff','#8a7f78',.35);
scene.add(sun,sun.target,fill);

/* ───────── Skies: one is picked for each match ───────── */
const SKIES={
  day: {name:'Clear midday',top:'#1f5fae',hor:'#bcd8ec',gnd:'#8d8a84',sun:'#fff1da',si:3.5,dir:[-.55,1,.42],env:.75,fill:.25,fog:'#b9d2e4',fd:.0009,night:0,wet:0,cloud:.55,exp:.98},
  gold:{name:'Golden hour',top:'#38589a',hor:'#ffc083',gnd:'#8a7466',sun:'#ffb06a',si:4.3,dir:[-.95,.62,.5],env:.72,fill:.3,fog:'#f0c49c',fd:.0014,night:.22,wet:0,cloud:.6,exp:1.02},
  rain:{name:'Heavy rain',top:'#6d7a88',hor:'#a9b4bd',gnd:'#6b6d70',sun:'#dbe5f0',si:.9,dir:[-.4,1,.3],env:1,fill:.5,fog:'#9aa6b0',fd:.0032,night:.4,wet:1,cloud:1,exp:1.02},
  snow:{name:'Snow day',top:'#5c6f96',hor:'#d8cfdc',gnd:'#b9bccb',sun:'#ffd2ab',si:2.1,dir:[-.8,.8,.5],env:.8,fill:.4,fog:'#c5c4d6',fd:.0024,night:.42,wet:0,snow:1,cloud:.9,exp:.94},
  night:{name:'Midnight',top:'#060a1c',hor:'#28355e',gnd:'#15161f',sun:'#9ab4ff',si:.75,dir:[-.45,1,.5],env:.8,fill:.32,fog:'#141b34',fd:.0016,night:1,wet:.35,cloud:.35,exp:1.25},
  moon:{name:'Moon base',place:'moon',top:'#010208',hor:'#080a12',gnd:'#4c4c52',sun:'#fff7ec',si:4.1,dir:[-.8,.78,.46],env:1.1,fill:.62,fog:'#1b1c23',fd:.0016,night:.46,wet:0,cloud:0,exp:1.1},
  candy:{name:'Candy land',place:'candy',top:'#66bdf5',hor:'#ffd3e8',gnd:'#f2bcd0',sun:'#fff1de',si:3.3,dir:[-.6,1,.45],env:.8,fill:.42,fog:'#ffd6e8',fd:.0012,night:0,wet:0,cloud:.7,exp:.96}};
const PLACE_NO={moon:1,candy:2},placeOf=k=>SKIES[k].place||'city';   // a sky belongs to a place; most belong to the city
const NOISE=`
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1130)+.071);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.7);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.52+vn(p*2.03+17.1)*.3+vn(p*4.11+3.7)*.18;}`;
const domeU={top:{value:new Color()},hor:{value:new Color()},gnd:{value:new Color()},sc:{value:new Color()},sd:{value:new Vector3()},n:{value:0},cl:{value:0},disc:{value:1},pl:{value:0}};
const domeMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:domeU,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform vec3 top,hor,gnd,sc,sd;uniform float n,cl,disc,pl;${NOISE}
  void main(){vec3 d=normalize(v);float h=d.y;vec3 c=mix(hor,top,pow(clamp(h,0.,1.),.55));
    if(h>.01){vec2 q=d.xz/(h+.12);float f=smoothstep(1.-cl*.75,1.25-cl*.4,fb(q*1.4+3.)+.25*vn(q*6.));c=mix(c,mix(hor,sc,.55)*(1.05-.35*n),f*smoothstep(.01,.2,h)*(1.-.6*n));
      if(n>.6||pl==1.)c+=step(.9965,h2(floor(d.xz/(h+.4)*190.)))*vec3(.8,.9,1.)*(1.-f);}
    if(pl==1.){vec3 e=normalize(vec3(-.24,.19,-.95)),u=normalize(cross(vec3(0.,1.,0.),e)),w=cross(e,u);vec2 q=vec2(dot(d,u),dot(d,w))/.12;float r=dot(q,q);if(dot(d,e)>0.&&r<1.3){ // the Earth
      vec3 nn=vec3(q,sqrt(max(0.,1.-r)));float land=smoothstep(.5,.56,fb(q*2.1+nn.z+4.)),cloud=smoothstep(.5,.7,fb(q*vec2(2.2,4.6)+9.+nn.z));vec3 k=mix(mix(vec3(.03,.13,.42),vec3(.10,.26,.09),land),vec3(.85,.9,.95),cloud*.85);
      float lit=smoothstep(-.15,.6,dot(nn,normalize(vec3(-.7,.45,.5))));c=mix(c,k*(.03+1.15*lit),smoothstep(1.,.97,r))+vec3(.12,.3,.7)*smoothstep(1.3,1.,r)*smoothstep(.72,1.,r)*lit*.7;}}
    c=mix(c,gnd,smoothstep(.01,-.12,h));float s=max(dot(d,sd),0.);
    c+=sc*(pow(s,6.)*.18+pow(s,60.)*.35)*(1.-cl*.5)+sc*smoothstep(.9992,.9996,s)*disc*(n>.6?5.:18.);
    gl_FragColor=vec4(c,1.);}`});
const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),domeMat);dome.renderOrder=-10;dome.frustumCulled=false;scene.add(dome);
const pmrem=new THREE.PMREMGenerator(renderer),envs={},SUN=new Vector3();
let sky=SKIES.gold;
function setSky(k){
  sky=SKIES[k];SUN.set(...sky.dir).normalize();
  domeU.top.value.set(sky.top);domeU.hor.value.set(sky.hor);domeU.gnd.value.set(sky.gnd);domeU.sc.value.set(sky.sun);domeU.sd.value.copy(SUN);domeU.n.value=sky.night;domeU.cl.value=sky.cloud;domeU.pl.value=U.uPl.value=PLACE_NO[sky.place]||0;
  if(!envs[k]){const s=new THREE.Scene(),m=new THREE.Mesh(dome.geometry,domeMat);m.scale.setScalar(50);m.frustumCulled=false;domeU.disc.value=.12;s.add(m);envs[k]=pmrem.fromScene(s,0,1,100).texture;domeU.disc.value=1}
  scene.environment=envs[k];sun.color.set(sky.sun);sun.intensity=sky.si;fill.intensity=sky.fill;
  scene.fog=new THREE.FogExp2(sky.fog,sky.fd);
  U.uNight.value=sky.night;U.uWet.value=sky.wet;for(const m of lit)m.envMapIntensity=sky.env;post.expo=sky.exp;
  U.uSun.value.copy(SUN);U.uSunC.value.set(sky.sun).multiplyScalar(sky.si*.32);U.uAmb.value.set(sky.hor).multiplyScalar(.28+.1*sky.wet);
  rainMesh.visible=sky.wet===1;snowMesh.visible=!!sky.snow;U.uSnow.value=sky.snow||0}

/* ───────── Values shared by every shader ───────── */
const lampData=new Uint8Array(N*8*N*4).fill(255),lampTex=new THREE.DataTexture(lampData,N*8,N);
const blockData=new Uint8Array(N*N*4),blockTex=new THREE.DataTexture(blockData,N,N);
for(const t of [lampTex,blockTex])t.minFilter=t.magFilter=THREE.NearestFilter;
const holeU=Array.from({length:HOLES},()=>new Vector3()); // only the holes in view, nearest first; uHN says how many
const U={uH:{value:holeU},uHN:{value:0},uT:{value:0},uB:{value:blockTex},uLamp:{value:lampTex},uNight:{value:0},uWet:{value:0},uSnow:{value:0},uPl:{value:0},uPitch:{value:new Vector2()},uSig:{value:new Vector2()},
  uP:{value:new Vector3()},uR:{value:1},uKg:{value:new THREE.Vector4()},uSun:{value:new Vector3()},uSunC:{value:new Color()},uAmb:{value:new Color()}};
const lit=[]; // materials that reflect the sky
const LAMPS=`
uniform sampler2D uLamp;uniform float uNight,uWet,uT,uSnow;
// pools of light under the street lamps; a swallowed lamp goes dark
float lampsOf(vec2 g,vec2 id){if(id.x<0.||id.y<0.||id.x>${N-1}.||id.y>${N-1}.)return 0.;
  vec2 l=g-id*40.-20.;float s=0.;
  for(int q=0;q<4;q++){vec2 m=q==0?l:q==1?vec2(-l.y,l.x):q==2?-l:vec2(l.y,-l.x);
    if(abs(m.y-14.4)<9.)for(int j=0;j<2;j++){vec2 e=m-vec2(j==0?-8.:4.,14.4);float a=texture2D(uLamp,(vec2(id.x*8.+float(q*2+j),id.y)+.5)/vec2(${N*8}.,${N}.)).r;s+=a*exp(-dot(e,e)*.05);}}
  return s;}
float lamps(vec2 p){vec2 g=p+${HALF}.,id=floor(g/40.),n=sign(g-id*40.-20.);return lampsOf(g,id)+lampsOf(g,id+vec2(n.x,0.))+lampsOf(g,id+vec2(0.,n.y));}
const vec3 WARM=vec3(1.,.66,.32);
vec3 bumpy(vec3 vp,vec3 nn,float h,float k){vec3 sx=dFdx(vp),sy=dFdy(vp),a=cross(sy,nn),b=cross(nn,sx);float d=dot(sx,a);vec3 g=sign(d)*(dFdx(h)*a+dFdy(h)*b)*k;return normalize(abs(d)*nn-g);}
`;

/* ───────── The ground ───────── */
const groundMat=new THREE.MeshStandardMaterial();lit.push(groundMat);
groundMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vG;uniform vec3 uH[${HOLES}];uniform int uHN;uniform sampler2D uB;uniform float uPl;uniform vec2 uPitch;
${NOISE}${LAMPS}
vec3 gC,gE=vec3(0.);float gR,gH,gK;
float ink(float d){return clamp(.5-d/max(fwidth(d),1e-4),0.,1.);}
float rbox(vec2 p,float b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float stick(vec2 q,float l,float r){q.x=max(abs(q.x)-l,0.);return length(q)-r;}
// hundreds and thousands: colour in xyz, how solid in w
vec4 sprinkle(vec2 p,float k,float many){vec2 g=p*k,i=floor(g),f=g-i-.5;float r=h2(i),t=r*6.283;vec2 q=f-(vec2(h2(i+3.1),h2(i+7.7))-.5)*.5;q=vec2(q.x*cos(t)+q.y*sin(t),q.y*cos(t)-q.x*sin(t));return vec4(.58+.42*cos(6.283*(h2(i+11.)+vec3(0.,.33,.67))),ink(stick(q,.17,.07))*step(1.-many,h2(i+19.)));}
// one crater per cell, kept clear of the cell's edges: x = height, y = how much paler the ejecta makes the ground
vec2 crater(vec2 p,float sc,float seed){vec2 q=p/sc+seed,i=floor(q);float r=.13+.25*h2(i+9.2);vec2 o=.5+(vec2(h2(i+1.7),h2(i+5.1))-.5)*(1.-2.5*r);float d=length(q-i-o)/r,on=step(h2(i+3.3),.72);
  return vec2((min(d*d-1.,0.)*.17+exp(-pow((d-1.04)*5.,2.))*.075)*sc*r,exp(-pow((d-1.1)*3.,2.))*.5-.3*step(d,.92)*(1.-d))*on;}
void moonG(vec2 p){
  float fw=max(fwidth(p.x),fwidth(p.y)),fine=smoothstep(.12,.02,fw),mid=smoothstep(.9,.15,fw),big=fb(p*.045),med=fb(p*.55),dot1=h2(floor(p*24.));
  vec2 c1=crater(p,46.,3.7),c2=crater(p+9.,17.,8.1),c3=crater(p,6.5,1.3);
  vec3 dust=vec3(.56,.555,.57)*(.66+.42*big+.16*med)+(dot1-.5)*.05*fine;float e=rbox(p,${HALF+6}.,9.),wild=smoothstep(-1.,3.,e);
  gC=dust*(1.+(c1.y+c2.y*.8)*.6*wild+c3.y*.35);gR=.97;gH=(c1.x+c2.x)*wild+c3.x*.6*mid+med*.12*mid;gK=0.;
  if(e<1.){
    vec2 g=p+${HALF}.,id=floor(g/40.),l=mod(g,40.)-20.,a=abs(l),r=a.x>a.y?vec2(20.-a.x,a.y):vec2(20.-a.y,a.x);float along=a.x>a.y?l.y:l.x,cross_=step(14.,min(a.x,a.y)),b=rbox(l,14.,2.5),rr=.96;
    // packed dust, with the tread of a thousand wheels in it
    float rut=exp(-pow((r.x-1.25)*2.6,2.))+exp(-pow((r.x-2.85)*2.6,2.)),tread=step(.45,fract(along*2.2+abs(fract(r.x*1.6)-.5)))*mid;vec3 k=dust*.70*(1.-.2*rut*(1.-cross_)*(.5+.5*tread));float hh=c3.x*.25*mid-rut*.05*(1.-cross_)*mid+med*.06*mid;
    float strip=ink(max(r.x-.09,abs(mod(along+20.,5.)-2.5)-1.1)+max(0.,r.y-9.2)*9.)*step(-.3,b);k=mix(k,vec3(.45,.85,.95),strip);vec3 em=vec3(.10,.55,.75)*strip*.8;
    // decking: bolted panels, with a hazard stripe round the edge
    vec2 q=p/2.5,ti=floor(q),tf=abs(fract(q)-.5);float seam=smoothstep(.5-.018-fw*.4,.5-.004,max(tf.x,tf.y))*mid,bolt=ink(length(tf-.42)-.022)*mid,on=ink(b);
    vec3 deck=vec3(.60,.615,.64)*(.84+.15*h2(ti)+.12*med)*(1.-.5*seam)*(1.-.35*bolt);k=mix(k,deck,on);rr=mix(rr,.5,on);hh=mix(hh,.1-seam*.03,on);
    float kerb=ink(abs(b+.35)-.3);k=mix(k,mix(vec3(.10),vec3(.93,.68,.10),step(.5,fract((p.x+p.y)*.7))),kerb);em*=1.-on;
    float ib=b+3.;if(ib<.5&&id.x>-.5&&id.y>-.5&&id.x<${N-.5}&&id.y<${N-.5}){
      int t=int(texture2D(uB,(id+.5)/${N}.).r*255.+.5);float d=length(l),in_=ink(ib);vec3 f=deck;float fr=.5,fh=.1-seam*.03;
      if(t==0||t==6||t==8){f=dust*(1.+c3.y*.35);fr=.97;fh=c3.x*.7*mid+med*.1*mid;float foot=ink(stick(fract(p*vec2(.9,1.4))-.5,.12,.09))*step(.72,h2(floor(p*vec2(.9,1.4))))*mid;f*=1.-.3*foot;fh-=foot*.03;} // left as they found it, but for the footprints
      else if(t==5){float w=abs(abs(l.y)-6.);f=mix(f*.8,vec3(.93,.68,.10),.9*ink(max(1.5-abs(mod(l.x+1.5,3.)-1.5)-.07,w-2.6)));}
      else if(t==7){f=mix(vec3(.16,.22,.46),vec3(.82,.84,.9),step(.5,fract(atan(l.y,l.x)*2.546)))*(.88+.2*med);}
      else if(t==9||t==10){float ring_=t==9?length(l-vec2(6.6,-6.6))-4.1:d-5.2;f*=.72;f=mix(f,mix(vec3(.08),vec3(.93,.68,.10),step(.5,fract(atan(l.y,l.x)*3.82))),ink(abs(ring_)-.45));float gl=ink(abs(ring_+1.)-.1);f=mix(f,vec3(.5,.9,1.),gl);em+=vec3(.1,.55,.75)*gl*in_;}
      else f*=.9+.2*step(.5,fract((ti.x+ti.y)*.5));
      k=mix(k,f,in_);rr=mix(rr,fr,in_);hh=mix(hh,fh,in_);}
    float in2=ink(e);gC=mix(gC,k,in2);gR=mix(gR,rr,in2);gH=mix(gH,hh,in2);gE=em*in2;}}
void candyG(vec2 p){
  float fw=max(fwidth(p.x),fwidth(p.y)),fine=smoothstep(.12,.02,fw),mid=smoothstep(.9,.15,fw),big=fb(p*.06),med=fb(p*.6),dot1=h2(floor(p*24.));
  // strawberry milk, and a beach of brown sugar
  float s=rbox(p,${SHORE}.,30.)+sin(p.x*.11+uT*.5)*.9+sin(p.y*.13-uT*.4)*.9,wv=fb(p*.22+vec2(uT*.2,uT*.12))+.5*fb(p*.7-vec2(uT*.26,-uT*.2)),beach=ink(s);
  gC=mix(vec3(1.,.80,.86),vec3(.95,.52,.66),smoothstep(-1.,40.,s+wv*4.));gR=.16;gH=wv*.8*smoothstep(1.6,.2,fw);gK=0.;float foam=ink(abs(s-1.4-sin(uT*.9)*.7+med*1.6-.8)-.35-med*.5);gC=mix(gC,vec3(1.,.97,.98),foam*.95);
  vec3 sugar=vec3(.95,.84,.66)*(.88+.18*med)+(dot1-.5)*.10*fine+step(.985,dot1)*.22*fine;gC=mix(gC,mix(sugar*.8,sugar,smoothstep(-1.,-5.,s)),beach);gR=mix(gR,.8,beach);gH=mix(gH,med*.35*mid,beach);
  float e=rbox(p,${HALF+6}.,9.);
  if(e<1.){
    vec2 g=p+${HALF}.,id=floor(g/40.),l=mod(g,40.)-20.,a=abs(l),r=a.x>a.y?vec2(20.-a.x,a.y):vec2(20.-a.y,a.x);float along=a.x>a.y?l.y:l.x,cross_=step(14.,min(a.x,a.y)),b=rbox(l,14.,2.5);
    // a road of chocolate squares with piped icing down the middle
    vec2 sq=abs(fract(p/2.)-.5);float gap=smoothstep(.43,.49,max(sq.x,sq.y))*mid;vec3 k=vec3(.45,.27,.175)*(.82+.26*big+.10*h2(floor(p/2.)))*(1.-.22*gap);float rr=.40+.2*med,hh=-gap*.025+med*.02*mid;
    float pipe=ink(max(abs(r.x+.05*sin(along*5.))-.17,abs(mod(along+20.,4.)-2.)-1.05)+max(0.,r.y-9.2)*9.)*step(-.3,b);k=mix(k,vec3(1.,.96,.92),pipe);hh+=pipe*.06;
    float zeb=ink(max(abs(mod(r.x,1.5)-.75)-.36,max(abs(r.y-12.4)-.95,r.x-5.7)));k=mix(k,vec3(1.,.80,.88),zeb);
    // biscuit pavement, with a candy-striped kerb
    vec2 bi=p/2.,bf=abs(fract(bi)-.5);float seam=smoothstep(.46,.5,max(bf.x,bf.y))*mid,dimple=ink(length(abs(fract(bi*2.)-.5))-.07)*mid,on=ink(b);
    vec3 bis=vec3(.90,.70,.45)*(.86+.13*h2(floor(bi))+.16*med)*(1.-.3*seam)*(1.-.28*dimple);k=mix(k,bis,on);rr=mix(rr,.8,on);hh=mix(hh,.1-seam*.04-dimple*.02,on);
    float kerb=ink(abs(b+.22)-.22);k=mix(k,mix(vec3(.93,.20,.34),vec3(1.,.97,.95),step(.5,fract((p.x+p.y)*.55))),kerb);rr=mix(rr,.25,kerb);
    float ib=b+3.;if(ib<.5&&id.x>-.5&&id.y>-.5&&id.x<${N-.5}&&id.y<${N-.5}){
      int t=int(texture2D(uB,(id+.5)/${N}.).r*255.+.5);float in_=ink(ib),fr=.42,fh=fb(p*1.6)*.14*mid;vec3 f;
      if(t==0||t==6||t==8||t==13){f=vec3(.62,.90,.72)*(.88+.18*fb(p*1.1));} // mint icing
      else if(t==1||t==4){f=mix(vec3(1.,.72,.82),vec3(1.,.95,.93),mod(floor(p.x*.5)+floor(p.y*.5),2.))*(.92+.1*med);fr=.3;fh=0.;}
      else if(t==5){f=vec3(.42,.26,.18)*(.9+.2*big);f=mix(f,vec3(1.,.96,.92),.95*ink(max(1.5-abs(mod(l.x+1.5,3.)-1.5)-.09,abs(abs(l.y)-6.)-2.6)));fh=0.;}
      else if(t==7){f=mix(vec3(1.,.55,.70),vec3(1.,.93,.78),step(.5,fract(atan(l.y,l.x)*2.546)))*(.92+.12*med);}
      else if(t==9||t==10||t==11){float d=length(t==9?l-vec2(6.6,-6.6):l);f=vec3(.60,.84,.97)*(.90+.14*fb(p*.9));f=mix(f,mix(vec3(.93,.20,.34),vec3(1.,.97,.95),step(.5,fract(atan(l.y,l.x)*3.82))),ink(abs(d-4.9)-.5)*(t==11?0.:1.));}
      else{vec2 w=abs(fract(p*.9)-.5);float gr=smoothstep(.34,.46,max(w.x,w.y))*mid;f=vec3(.93,.72,.42)*(.92+.12*med)*mix(.74,1.06,gr);fr=.7;fh=gr*.07;} // waffle
      vec4 sp=sprinkle(p,2.1,t==5||t==1||t==4?.10:.34);f=mix(f,sp.xyz,sp.w*mid);fh+=sp.w*.03;
      k=mix(k,f,in_);rr=mix(rr,fr,in_);hh=mix(hh,fh,in_);}
    float in2=ink(e);gC=mix(gC,k,in2);gR=mix(gR,rr,in2);gH=mix(gH,hh,in2);}}
// the football pitch, laid over whatever was there
void pitchG(vec2 p){
  vec2 q=abs(p);float d=max(q.x-uPitch.x,q.y-uPitch.y);if(d>1.5)return;float on=ink(d-.8),big=fb(p*.07),fw=max(fwidth(p.x),fwidth(p.y)),mid=smoothstep(.9,.15,fw),fine=smoothstep(.12,.02,fw),st=step(.5,fract(p.x/16.));
  vec3 c=uPl>1.5?mix(vec3(.60,.90,.70),vec3(.70,.95,.78),st):uPl>.5?mix(vec3(.20,.27,.42),vec3(.25,.33,.50),st):mix(vec3(.26,.46,.15),vec3(.33,.55,.20),st);c*=.88+.24*fb(p*1.1);if(uPl<.5)c+=(h2(floor(p*28.))-.5)*.07*fine;if(uPl>1.5){vec4 sp=sprinkle(p,1.4,.25);c=mix(c,sp.xyz,sp.w*mid);}
  float gx=uPitch.x-11.5,line=ink(abs(p.x)-.16);line=max(line,ink(abs(length(p)-9.)-.16));line=max(line,ink(length(p)-.5));line=max(line,ink(abs(d+1.2)-.16));line=max(line,ink(abs(length(vec2(q.x-gx,q.y))-15.)-.16));
  vec3 side=p.x<0.?vec3(.95,.20,.14):vec3(.13,.52,.98);c=mix(c,side,.34*ink(length(vec2(q.x-gx,q.y))-15.)*(1.-.35*big));c=mix(c,vec3(.95,.96,.94),line*.92);gE=mix(gE,uPl>.5&&uPl<1.5?vec3(.2,.5,.7)*line*.6:vec3(0.),on)+c*c*uNight*.34*on;
  gC=mix(gC,c,on);gR=mix(gR,uPl>.5?.5:.95,on);gH=mix(gH,uPl<.5?fb(p*5.)*.08*mid:0.,on);gK=0.;}
void ground(vec2 p){if(uPl>1.5){candyG(p);return;}if(uPl>.5){moonG(p);return;}
  float fw=max(fwidth(p.x),fwidth(p.y)),fine=smoothstep(.12,.02,fw),mid=smoothstep(.9,.15,fw);
  float big=fb(p*.07),med=fb(p*.6),dot1=h2(floor(p*24.));
  // sea and sand
  float s=rbox(p,${SHORE}.,30.)+sin(p.x*.11+uT*.5)*.9+sin(p.y*.13-uT*.4)*.9;
  float wv=fb(p*.22+vec2(uT*.22,uT*.13))+.5*fb(p*.7-vec2(uT*.3,-uT*.21));
  gC=mix(vec3(.24,.58,.58),vec3(.05,.25,.36),smoothstep(-1.,34.,s+wv*3.));gR=.06;gH=wv*.9*smoothstep(1.6,.2,fw);gK=1.;
  float foam=ink(abs(s-1.4-sin(uT*.9)*.7+med*1.6-.8)-.35-med*.5)*.9+ink(abs(s-6.5+sin(p.x*.2+p.y*.17+uT)*.9)-.12)*med;
  gC=mix(gC,vec3(.93,.96,.96),clamp(foam,0.,1.));gR=mix(gR,.8,foam);
  float beach=ink(s);vec3 sand=vec3(.80,.70,.52)*(.86+.22*med)+(dot1-.5)*.09*fine;sand=mix(sand*.7,sand,smoothstep(-1.,-5.,s));
  gC=mix(gC,sand,beach);gR=mix(gR,mix(.35,.95,smoothstep(-.5,-3.,s)),beach);gH=mix(gH,med*.35*mid+sin(p.x*1.7+p.y*2.3+med*7.)*.02*mid,beach);
  vec3 snow_=vec3(.80,.835,.90)*(.93+.1*fb(p*1.3)+.05*vn(p*6.)*mid)+step(.985,dot1)*.12*fine;
  if(uSnow>.5){float sc_=beach*smoothstep(-1.5,-6.,s+med*4.);gC=mix(gC,snow_,sc_);gR=mix(gR,.7,sc_);gC=mix(gC,vec3(.42,.56,.66),(1.-beach)*.35);}
  float e=rbox(p,${HALF+6}.,9.);
  if(e<1.){
    vec2 g=p+${HALF}.,id=floor(g/40.),l=mod(g,40.)-20.,a=abs(l);
    vec2 r=a.x>a.y?vec2(20.-a.x,a.y):vec2(20.-a.y,a.x);float along=a.x>a.y?l.y:l.x,cross_=step(14.,min(a.x,a.y));
    // asphalt: stone speckle, patches, tyre tracks, oil and hairline cracks
    vec3 k=vec3(.315,.318,.33)*(.86+.28*big)+(dot1-.5)*.085*fine+(med-.5)*.05;
    float patch_=step(.84,h2(floor(p*vec2(.11,.17))+3.))*step(.2,fract(p.x*.11))*step(.2,fract(p.y*.17));k*=1.-.13*patch_;
    float track=exp(-pow((r.x-1.25)*2.4,2.))+exp(-pow((r.x-2.85)*2.4,2.));k*=1.-.12*track*(1.-cross_)*(.6+.6*med);
    k*=1.-.35*smoothstep(.77,.86,fb(p*.42+9.))*mid;
    float cr=abs(vn(p*.55+vn(p*2.)*.5)-.5);k*=1.-.42*smoothstep(.012,.002,cr)*smoothstep(.45,.6,big)*mid;
    float rr=.86,hh=med*.05*mid+dot1*.018*fine;
    float worn=smoothstep(.16,.42,fb(p*1.9+4.)+.13);vec3 white=vec3(.82,.82,.8);
    float b=rbox(l,14.,2.5);
    if(b>-.3){
      float m=max(ink(max(r.x-.1,abs(mod(along+20.,4.)-2.)-1.05)+max(0.,r.y-9.2)*9.),0.);k=mix(k,vec3(.86,.67,.2),m*worn);
      m=max(ink(max(abs(mod(r.x,1.5)-.75)-.36,max(abs(r.y-12.4)-.95,r.x-5.7))),ink(max(abs(r.y-10.6)-.16,r.x-3.6)));
      m=max(m,.8*ink(max(abs(r.x-3.8)-.05,r.y-9.)));k=mix(k,white,m*worn);
      float mh=length(vec2(r.x-2.05,mod(along+20.,40.)-14.))-.46;k=mix(k,vec3(.2,.2,.21)*(1.+.5*step(.5,fract(r.x*5.))*step(.5,fract(along*5.))),ink(mh)*(1.-cross_));rr=mix(rr,.45,ink(mh)*(1.-cross_));
      // grime along the gutter
      k*=1.-.3*smoothstep(1.4,.0,b);
    }
    // pavement slabs and granite kerb
    vec2 sl=p/vec2(1.,1.),ti=floor(sl),tf=abs(fract(sl)-.5);float seam=smoothstep(.5-.03-fw,.5-.01,max(tf.x,tf.y))*mid;
    vec3 walk=vec3(.66,.645,.62)*(.88+.16*h2(ti)+.12*med)+(dot1-.5)*.05*fine;walk*=1.-.4*seam;walk*=1.-.3*step(.972,h2(floor(p*3.)))*fine;
    float on=ink(b);k=mix(k,walk,on);rr=mix(rr,.82,on);hh=mix(hh,.1-seam*.035+med*.02,on);
    float kerb=ink(abs(b+.17)-.17);k=mix(k,vec3(.72,.71,.7)*(.9+.2*vn(p*3.)),kerb);
    float ib=b+3.;
    if(ib<.5&&id.x>-.5&&id.y>-.5&&id.x<${N-.5}&&id.y<${N-.5}){
      int t=int(texture2D(uB,(id+.5)/${N}.).r*255.+.5);
      vec3 grass=mix(vec3(.23,.36,.12),vec3(.40,.52,.20),fb(p*.9)*.75+.25*h2(floor(p*9.)))*(.82+.34*big);grass+=(h2(floor(p*30.))-.5)*.10*fine;
      vec3 f=grass;float fr=.96,fh=fb(p*5.)*.10*mid;
      if(t==0){float dr=ink(max(a.x-1.5,2.6-a.y));f=mix(f,vec3(.62,.6,.57)*(.9+.2*med),dr);fr=mix(fr,.85,dr);fh*=1.-dr;}
      else if(t==1||t==4){vec2 q=p*vec2(1.6,3.2);q.x+=.5*mod(floor(q.y),2.);vec2 tq=abs(fract(q)-.5);float sm=smoothstep(.42,.5,max(tq.x*.98,tq.y))*mid;
        f=mix(vec3(.55,.36,.28),vec3(.68,.47,.36),h2(floor(q)))*(.85+.3*med)*(1.-.35*sm);fr=.8;fh=-sm*.03;}
      else if(t==2||t==3||t==12){vec2 q=p*.62;vec2 tq=abs(fract(q)-.5);float sm=smoothstep(.485,.5,max(tq.x,tq.y))*mid;
        f=mix(vec3(.58,.57,.57),vec3(.70,.69,.68),h2(floor(q)))*(.9+.18*med)*(1.-.45*sm);fr=.42;fh=-sm*.03;}
      else if(t==5){f=vec3(.27,.27,.28)*(.85+.3*big)+(dot1-.5)*.07*fine;float q=abs(abs(l.y)-6.);f=mix(f,white,.9*worn*ink(max(1.5-abs(mod(l.x+1.5,3.)-1.5)-.07,q-2.6)));fr=.88;fh=dot1*.018*fine;}
      else if(t==7){float an=atan(l.y,l.x)*2.546,d=length(l),w=step(.5,fract(an));f=mix(vec3(.80,.36,.33),vec3(.86,.79,.63),w)*(.84+.26*med)+(dot1-.5)*.05*fine;f=mix(f,vec3(.86,.70,.25),ink(abs(mod(d,5.)-2.5)-.12));fr=.8;fh=med*.02*mid;} // fairground
      else if(t==8){float pa=ink(min(a.x,a.y)-1.7);vec2 c=a-6.2;float in4=ink(max(abs(c.x)-4.2,abs(c.y)-4.4));vec3 dirt=vec3(.74,.58,.37)*(.82+.34*med)+(dot1-.5)*.07*fine;
        if(l.x>0.&&l.y>0.){float pl=ink(length(c*vec2(1.,1.2)+vec2(.5*sin(l.y),0.))-2.5);dirt=mix(vec3(.82,.88,.92)*(.9+.12*med),vec3(.18,.52,.66),pl);fr=mix(fr,.08,pl*in4);}else if(l.x<0.&&l.y>0.)dirt=grass*1.12;
        f=mix(f,dirt,in4);f=mix(f,vec3(.70,.62,.50)*(.88+.22*med),pa);fh*=1.-max(pa,in4)*.7;} // zoo
      else if(t==9){f=vec3(.30,.31,.33)*(.85+.3*big)+(dot1-.5)*.07*fine;float hp=length(l-vec2(6.6,-6.6));f=mix(f,vec3(.86,.68,.18),worn*ink(abs(hp-4.1)-.16));f=mix(f,white,worn*ink(min(max(abs(abs(l.x-6.6)-1.2)-.22,abs(l.y+6.6)-1.7),max(abs(l.y+6.6)-.22,abs(l.x-6.6)-1.2))));f=mix(f,vec3(.86,.68,.18),worn*ink(max(abs(l.y-3.2)-.12,max(-hp+5.,abs(l.x)-10.5))));fr=.86;fh=dot1*.018*fine;} // airfield
      else if(t==10){float d=length(l);f=vec3(.62,.62,.61)*(.86+.24*big)+(dot1-.5)*.05*fine;float hz=ink(abs(d-5.2)-.55);f=mix(f,mix(vec3(.06),vec3(.92,.70,.10),step(.5,fract(atan(l.y,l.x)*3.82))),hz*worn);f*=1.-.6*smoothstep(5.,.5,d+med*2.);fr=.85;fh=med*.02*mid;} // launch pad
      else if(t==11){f=vec3(.56,.555,.55)*(.84+.28*big)+(dot1-.5)*.06*fine;f=mix(f,vec3(.88,.66,.16),.85*worn*ink(min(max(abs(mod(l.x+3.5,7.)-3.5)-.07,abs(l.y)-10.5),abs(abs(l.y)-10.4)-.08)));f*=1.-.25*smoothstep(.55,.8,fb(p*.35+3.));fr=.8;fh=dot1*.015*fine;} // container yard
      else if(t==6){float d=length(l),pa=ink(min(min(d-5.4,abs(d-9.3)-.7),max(min(a.x,a.y)-1.,-1.)));f=mix(f,vec3(.68,.58,.43)*(.85+.3*med)+(dot1-.5)*.08*fine,pa);fh*=1.-pa*.7;}
      float in_=ink(ib);k=mix(k,f,in_);rr=mix(rr,fr,in_);hh=mix(hh,fh,in_);
    }
    // rain: everything darkens, low spots fill with water
    float dry=0.;if(ib<0.&&id.x>-.5&&id.y>-.5&&id.x<${N-.5}&&id.y<${N-.5}){int tt=int(texture2D(uB,(id+.5)/${N}.).r*255.+.5);dry=(tt==0||tt==6||tt==8)?1.:0.;}
    float pool=smoothstep(.56,.63,fb(p*.16+2.))*uWet*(1.-dry);k*=1.-.38*uWet*(1.-dry*.6);rr=mix(rr,mix(.42,.03,pool),uWet*(1.-dry));hh*=1.-pool;hh+=pool*(vn(p*7.+uT*5.)*vn(p*9.-uT*6.))*.03*mid*step(.9,uWet);
    if(uSnow>.5){ // deep on lawns and pavements, worn through to the tarmac where wheels have been
      float dr=fb(p*.5+5.),road=smoothstep(.2,.8,dr+.24-track*.36*(1.-cross_)-cross_*.08)*.8,co=mix(road,.93-.35*smoothstep(.62,.72,vn(p*1.1+3.)),on);if(ib<0.)co=max(co,.95);
      k=mix(k,snow_*mix(.86,1.,on),co);rr=mix(rr,.72,co);hh=mix(hh,hh*.25+med*.09*mid+on*.06,co);}
    float in2=ink(e);gC=mix(gC,k,in2);gR=mix(gR,rr,in2);gH=mix(gH,hh,in2);gK=mix(gK,0.,in2);
  }
}
void cracks(vec2 p){ // broken edges and cracks spreading from each hole
  for(int i=0;i<uHN;i++){vec2 q=p-uH[i].xy;float d=length(q)-uH[i].z,R=uH[i].z;if(R<.05||d>R*.5+1.)continue;
    float w=1.-clamp(d/(R*.42+.7),0.,1.),rg=abs(vn(p*(1.5+1.2/R)+vn(p*3.)*.6)-.5)*2.,rg2=abs(vn(p*(3.8+2./R)+5.)-.5)*2.;
    gC*=1.-.75*w*w*max(smoothstep(.09,.02,rg),smoothstep(.07,.01,rg2)*.7);gC*=1.-.3*w*w;}
}`).replace('#include <color_fragment>',`
  for(int i=0;i<uHN;i++){vec2 q=vG-uH[i].xy;float R=uH[i].z;if(R>.02){float an=atan(q.y,q.x);if(length(q)<R*(1.-.055*vn(vec2(an*5.+uH[i].x*.35,uH[i].y*.35+7.))-.03*vn(vec2(an*17.,uH[i].x+uH[i].y))))discard;}}
  ground(vG);if(uPitch.x>0.)pitchG(vG);cracks(vG);diffuseColor.rgb=pow(max(gC,0.),vec3(2.2));`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
  .replace('#include <normal_fragment_maps>','normal=bumpy(-vViewPosition,normal,gH,1.);')
  .replace('#include <emissivemap_fragment>','if(uNight>.05)totalEmissiveRadiance+=diffuseColor.rgb*WARM*lamps(vG)*uNight*2.6;totalEmissiveRadiance+=gE;');
};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1800,1800).rotateX(-Math.PI/2),groundMat);ground.receiveShadow=true;scene.add(ground);

/* ───────── Everything standing on it. One shader knows every surface; `aux` says which. ───────── */
const MT={plain:0,paint:1,glass:2,lamp:3,leaf:4,brick:5,tile:6,metal:7,plaster:8,red:9,amber:10,green:11,tail:12,water:13,wood:14,flats:15,office:16,tower:17,crowd:18,screen:19,cane:20,sprinkle:21,wafer:22,panel:23,football:24};
const OBJ_V=`attribute float tint;attribute vec4 aux;attribute vec3 inst;varying vec3 vW,vL,vNL,vE,vI;varying vec4 vA;uniform float uTv;
vec3 pal(vec3 a,vec3 b,vec3 c,float t){return t<.5?mix(a,b,t*2.):mix(b,c,t*2.-1.);}`;
const objShader=on=>s=>{
  Object.assign(s.uniforms,U,{uOn:on});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+OBJ_V)
    .replace('#include <color_vertex>',`vColor=color*mix(vec3(1.),instanceColor,tint);vA=aux;vI=inst;vNL=normal;
      if(aux.x<.5&&aux.w>.5){float q=fract(inst.x*(aux.w<1.5?7.31:aux.w<2.5?13.7:29.3));
        vColor=aux.w<1.5?pal(vec3(.13,.055,.03),vec3(.46,.24,.14),vec3(.83,.58,.45),q):aux.w<2.5?pal(vec3(.012,.009,.008),vec3(.09,.04,.02),vec3(.45,.3,.13),q*q):pal(vec3(.02,.03,.07),vec3(.05,.05,.055),vec3(.3,.25,.17),q);}`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      float ay=abs(aux.y);if(aux.x<.5&&ay>.5&&ay<2.5){ // swinging arms and legs
        float arm=step(1.5,abs(aux.y)),dir=sign(aux.y),wild=step(1.05,inst.z),an=dir*sin(inst.y)*min(inst.z,1.)*(arm>.5?.7:.75);
        if(arm>.5&&wild>.5)an=2.7+dir*sin(inst.y*1.3)*.35;
        float c=cos(an),n=sin(an);vec2 q=transformed.xy-vec2(0.,aux.z);transformed.xy=vec2(q.x*c-q.y*n,q.x*n+q.y*c)+vec2(0.,aux.z);}
      vL=transformed;
      if(aux.x<14.5&&ay>2.5){float an=ay>5.5?sign(aux.y)*sin(inst.y)*min(inst.z,1.)*.6:inst.y,c=cos(an),n=sin(an);
        if(ay>5.5){vec2 q=transformed.xy-aux.wz;transformed.xy=vec2(q.x*c-q.y*n,q.x*n+q.y*c)+aux.wz;} // 6: one of four legs, hung from (w, z)
        else if(ay<3.5){vec2 q=transformed.xy-vec2(0.,aux.z);transformed.xy=vec2(q.x*c-q.y*n,q.x*n+q.y*c)+vec2(0.,aux.z);} // 3: part of a wheel, hub at height z
        else if(ay<4.5){vec2 q=7.2*vec2(cos(aux.w),sin(aux.w));transformed.xy+=vec2(q.x*c-q.y*n,q.x*n+q.y*c)-q;} // 4: a cabin on the wheel, which stays level
        else transformed.xz=vec2(transformed.x*c+transformed.z*n,transformed.z*c-transformed.x*n);}`) // 5: a roundabout
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if(aux.x<14.5&&abs(aux.y)>2.5&&abs(aux.y)<5.5){float c=cos(inst.y),n=sin(inst.y);if(aux.y<3.5)objectNormal.xy=vec2(objectNormal.x*c-objectNormal.y*n,objectNormal.x*n+objectNormal.y*c);else if(aux.y>4.5)objectNormal.xz=vec2(objectNormal.x*c+objectNormal.z*n,objectNormal.z*c-objectNormal.x*n);}`)
    .replace('#include <project_vertex>',`#include <project_vertex>
      vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;vE=transpose(mat3(instanceMatrix))*(cameraPosition-vW);`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW,vL,vNL,vE,vI;varying vec4 vA;uniform vec3 uP;uniform vec4 uKg;uniform float uR,uOn;uniform vec2 uSig;
${NOISE}${LAMPS}
float gR,gM,gH;vec3 gEm;
// scattered leaves: x = how high this bit of leaf sits, y = which leaf
vec2 leaf(vec2 p){vec2 i=floor(p),f=p-i,o=vec2(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 g=vec2(x,y),s=i+g;float r=h2(s),t=r*6.283;vec2 q=f-g-vec2(r,h2(s+7.3))*.8-.1;q=vec2(q.x*cos(t)+q.y*sin(t),(q.y*cos(t)-q.x*sin(t))*1.7);float d=1.-dot(q,q)*1.5;if(d>o.x)o=vec2(d,h2(s+3.1));}return o;}
vec3 ico(int i){float f=float(i),a=mod(f,2.)<.5?-.5257:.5257,b=mod(floor(f*.5),2.)<.5?-.8507:.8507;return i<4?vec3(0.,a,b):i<8?vec3(a,b,0.):vec3(b,0.,a);} // the twelve corners a football is built round
float edge(vec2 f,vec2 a,vec2 b,vec2 w){vec2 q=smoothstep(a-w,a+w,f)*smoothstep(b+w,b-w,f);return q.x*q.y;}
// a make-believe room behind each window
vec3 room(vec2 f,vec3 d,float id,float lit_){
  d.z=max(d.z,.05);vec3 p=vec3(f,0.),t=(step(vec3(0.),d)-p)/max(abs(d),1e-3)*sign(d+1e-5);t.z=1.1/d.z;t=abs(t);float m=min(t.x,min(t.y,t.z));vec3 q=p+d*m;
  vec3 wall=mix(vec3(.62,.55,.46),vec3(.42,.5,.56),h1(id+2.)),c=m==t.z?wall:m==t.x?wall*.8:(d.y>0.?vec3(.8):vec3(.26,.18,.13));
  if(m==t.z&&q.y<.42&&abs(q.x-.3-.4*h1(id+5.))<.16)c=mix(vec3(.2,.13,.1),vec3(.35,.16,.14),h1(id+9.));
  c*=1.-.45*q.z/1.1;return c*c*(lit_>.5?1.:.12);}
void surface(inout vec3 c){
  int m=int(vA.x+.5);gR=.8;gM=0.;gH=0.;gEm=vec3(0.);
  vec3 n=vNL,an=abs(n);vec2 uv=an.y>.7?vL.xz:an.x>an.z?vec2(-vL.z*sign(n.x),vL.y):vec2(vL.x*sign(n.z),vL.y);
  float fw=max(fwidth(uv.x),fwidth(uv.y)),near_=smoothstep(.1,.015,fw);
  if(m==0){c*=.93+.14*vn(uv*9.);gR=.78;}
  else if(m==1){gR=.2+.08*vn(uv*3.);gM=.35;c*=.96+.08*h2(floor(uv*90.))*near_;c*=mix(1.,.72+.28*smoothstep(.2,.7,vL.y),step(vL.y,.7));}
  else if(m==2){gR=.05;gM=.55;float l=step(.52,fract(vI.x*17.+vA.w*7.3))*step(.001,vA.w)*uNight;c=mix(c,vec3(.03,.045,.055),.6);gEm=WARM*l*(.7+.5*vL.y*.1)*1.1;}
  else if(m==3){gR=.35;gEm=c*(.12+uNight*5.);}
  else if(m==4){float a=vn(vec2(vL.x*2.3+vL.z*1.7,vL.y*2.3-vL.z*1.9)+vI.x*30.);vec2 lf=leaf(uv*5.5+vI.x*9.);
    c*=.34+.6*a+(.18+.62*lf.y)*lf.x;c=mix(c,c*vec3(1.3,1.12,.62),step(.72,lf.y)*.7);c*=.72+.4*smoothstep(-.6,.9,n.y);gR=.88;gH=(a*.5+lf.x*.5)*.2;}
  else if(m==5||m==15){vec2 b=uv/vec2(.52,.2);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);float mo=max(smoothstep(.455,.5,f.x),smoothstep(.40,.5,f.y))*smoothstep(.14,.04,fw);
    c*=.78+.36*mix(.5,h2(floor(b)),smoothstep(.2,.06,fw));c=mix(c,vec3(.55,.52,.48),mo*.7);c*=.86+.24*fb(uv*.35+vI.x*9.);gR=.9;gH=-mo*.02;}
  else if(m==6){vec2 b=vec2(uv.x*2.2,vL.y*3.4);b.x+=.5*mod(floor(b.y),2.);float fy=fract(b.y);c*=.72+.34*h2(floor(b))*smoothstep(.3,.08,fw)+.14*fy;c*=1.-.45*smoothstep(.14,.0,fy)*smoothstep(.2,.05,fw);gR=.82;gH=(1.-fy)*.05;}
  else if(m==7){gM=.85;gR=.34+.2*vn(uv*2.);c*=.85+.2*vn(uv*1.3);}
  else if(m==8){c*=.84+.24*fb(uv*.5+vI.x*7.);c*=1.-.16*smoothstep(1.4,.0,vL.y)*fb(uv*2.);gR=.86;gH=vn(uv*14.)*.006*near_;}
  else if(m<=11){float ax=step(.5,an.x),st=ax>.5?uSig.x:uSig.y;float on=abs(st-float(m-9))<.5?1.:0.;gEm=c*(on>.5?4.5:.03);c*=on>.5?.6:.18;gR=.3;}
  else if(m==12){gEm=c*(.1+uNight*1.3+vI.z*3.2);gR=.3;}
  else if(m==13){gR=.05;gH=fb(uv*3.+uT*vec2(.8,.6))*.12;c*=.8;}
  else if(m==14){c*=.7+.5*vn(vec2(uv.x*1.5,uv.y*26.))*smoothstep(.12,.03,fw)+.2*vn(uv*3.);gR=.7;}
  else if(m==18){vec2 q=floor(vec2(atan(vL.z,vL.x)*62.,vL.y*4.5));float r=h2(q);c=r>.34?mix(vec3(.75,.1,.08),vec3(.8,.78,.7),h2(q+4.))*(.5+.7*h2(q+9.)):c*.5;gH=r*.05;}
  else if(m==19){gR=.25;gEm=c*(.25+uNight*1.7);}
  else if(m==20){float s=fract(vL.y*vA.w+atan(vL.z,vL.x)*.15915),w=fwidth(vL.y)*vA.w+.02;c=mix(c,vec3(.93,.90,.88),smoothstep(.5-w,.5+w,s)*smoothstep(1.,1.-w,s));gR=.14;} // twisted like a candy cane, w turns a metre
  else if(m==21){vec2 g=uv*vA.w,i=floor(g),f=g-i-.5;float r=h2(i+floor(vI.x*31.)),t=r*6.283;vec2 q=f-(vec2(h2(i+3.1),h2(i+7.7))-.5)*.46;q=vec2(abs(q.x*cos(t)+q.y*sin(t)),q.y*cos(t)-q.x*sin(t));q.x=max(q.x-.17,0.);
    float on=smoothstep(.10,.06,length(q))*step(.3,h2(i+19.))*smoothstep(.5,.1,fw*vA.w);vec3 k=.55+.45*cos(6.283*(h2(i+11.)+vec3(0.,.33,.67)));c*=.94+.1*vn(uv*2.);c=mix(c,k*k,on);gR=.24;gH=on*.04;} // icing with hundreds and thousands
  else if(m==22){vec2 b=abs(fract(uv*vA.w)-.5);float g=smoothstep(.36,.46,max(b.x,b.y))*smoothstep(.4,.1,fw*vA.w);c*=(.86+.24*vn(uv*2.7+vI.x*9.))*(1.-.34*g);gR=.72;gH=-g*.05;} // wafer
  else if(m==23){vec2 b=uv*vA.w,i=floor(b),f=abs(b-i-.5);float g=smoothstep(.485-fw*vA.w*.4,.497,max(f.x,f.y))*smoothstep(.5,.1,fw*vA.w);c*=(.88+.16*h2(i+floor(vI.x*17.)))*(1.-.45*g);gM=.3;gR=.42+.12*h2(i+4.);gH=-g*.02;} // hull plates
  else if(m==24){vec3 q=normalize(vL-vec3(0.,4.2,0.)),a=vec3(-2.),v1=vec3(0.),v2=vec3(0.),v3=vec3(0.);for(int i=0;i<12;i++){vec3 w=ico(i);float e=dot(q,w);if(e>a.x){a=vec3(e,a.x,a.y);v3=v2;v2=v1;v1=w;}else if(e>a.y){a=vec3(a.x,e,a.y);v3=v2;v2=w;}else if(e>a.z){a.z=e;v3=w;}}
    vec3 md=v2+v3;md=normalize(md-v1*dot(md,v1));float e=dot(q/a.x,md),w=length(fwidth(q))*.6+.002,five=smoothstep(.2957+w,.2957-w,e),seam=min(abs(e-.2957),e>.2957?abs(dot(q,normalize(cross(v1,v2)))):1.),sm=smoothstep(.016+w,.004,seam);c=mix(c*(.93+.09*vn(q.xy*30.+q.z*17.)),vec3(.022,.024,.03),five);c*=1.-.62*sm;gR=.36+.2*sm;gH=-sm*.05;} // stitched panels
  if(uSnow>.5&&m!=24&&n.y>.2&&m!=2&&m!=3&&m!=13&&m!=19){ // settles on whatever was facing up, and stays there when it falls over
    float pat=vn(vL.xz*1.7+vI.x*40.)*.6+vn(vL.xz*5.+vI.x*9.)*.25,on_=m==1||m==7||m==12?smoothstep(.5,.58,pat)*.8:m==4?smoothstep(.35,.7,n.y*.5+pat*.6):m==0?.35*smoothstep(.75,.95,n.y):1.;
    float sn=smoothstep(.5,.72,n.y+(pat-.4)*.3)*on_;c=mix(c,vec3(.62,.67,.76)*(.93+.12*vn(uv*7.)),sn*.94);gR=mix(gR,.75,sn);gM*=1.-sn;gEm*=1.-sn;gH*=1.-sn*.8;}
  if(m>=15&&m<=17&&an.y<.5){
    vec2 cell=vA.yz,q=vec2(uv.x/cell.x+64.,(vL.y-vA.w)/cell.y);
    if(q.y>0.){vec2 id=floor(q),f=q-id,w=fwidth(q)*.6+.004;float hid=h2(id+floor(vI.x*97.)+(an.x>.5?31.*sign(n.x):57.*sign(n.z)));
      vec2 lo=m==15?vec2(.2,.2):m==16?vec2(.035,.13):vec2(.1,.12),hi=m==15?vec2(.8,.84):m==16?vec2(.965,.98):vec2(.9,.92);
      float win=edge(f,lo,hi,w),inn=edge(f,lo+vec2(.028,.03),hi-vec2(.028,.03),w);
      float bar=m==15?max(ink2(abs(f.x-.5)-.016,w.x),ink2(abs(f.y-.6)-.014,w.y)):m==16?0.:ink2(abs(f.y-.42)-.012,w.y);inn*=1.-bar;
      vec3 e=normalize(vE);vec3 T=an.x>.5?vec3(0.,0.,-sign(n.x)):vec3(sign(n.z),0.,0.);vec3 d=vec3(dot(-e,T)/cell.x,-e.y/cell.y,dot(e,n)/2.6);
      float on=step(m==15?.45:.5,hid)*max(uNight,0.);vec2 rf=(f-lo)/(hi-lo);
      vec3 in_=room(clamp(rf,0.,1.),d,hid*91.,step(.15,on));float blind=step(rf.y,1.)*step(1.-.75*h1(hid*43.),rf.y)*step(.5,h1(hid*17.));
      in_=mix(in_,vec3(.5,.47,.42)*(.75+.25*step(.5,fract(rf.y*14.)))*(on>.15?.9:.22),blind);
      if(m!=15){c=mix(c,vec3(.55,.56,.58),.25);if(m==16){gR=.4;gM=.3;}}
      c=mix(c,vec3(.80,.79,.77),(win-inn)*(m==15?1.:.45));
      vec3 gl=m==16?vec3(.12,.2,.24):m==17?vec3(.1,.13,.19):vec3(.1,.12,.14);
      float shade=smoothstep(0.,.16,1.-rf.y)*smoothstep(0.,.1,rf.x);
      c=mix(c,gl*(.35+.65*shade),inn);gR=mix(gR,.045+.03*h1(hid*7.),inn);gM=mix(gM,m==15?.42:.72,inn);
      gEm=mix(gEm,in_*mix(vec3(.25),mix(WARM*1.35,vec3(.85,.95,1.1),step(.72,h1(hid*29.))),step(.15,on))*(on>.15?.35+uNight*1.5:.42)*(m==15?1.:.8),inn);
      gH=mix(gH,-.05,win);gH+=inn*vn(uv*1.3)*.004;}
  }
}`.replace('void surface','float ink2(float d,float w){return clamp(.5-d/max(w*1.6,1e-4),0.,1.);}\nvoid surface'))
    .replace('#include <color_fragment>',`#include <color_fragment>
      if(uOn>.5){vec3 ab=uP-cameraPosition,af=vW-cameraPosition;float t=dot(af,ab)/dot(ab,ab),d=length(af-ab*t)/(uR*1.5+3.2);if(uOn>1.5){t=0.;d=.38+length(af)*.0105;} // on the menu, towers fade as the camera gets near them
        else if(uKg.w>.5){vec3 kb=vec3(uKg.x,0.,uKg.y)-cameraPosition;float kt=dot(af,kb)/dot(kb,kb);if(kt<.99)d=min(t<.99?d:9.,length(af-kb*kt)/(uKg.z*1.1+2.));t=min(t,kt);} // and nothing may hide a boss
        if(t<.99&&d<1.){float th=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(th>smoothstep(.62,1.,d)*.95+.12)discard;}}
      if(vA.x>3.5&&vA.x<4.5){vec3 vv=normalize(vE);if(abs(dot(normalize(vNL),vv))<.75*vn(vec2(vL.x*7.+vL.z*5.,vL.y*7.-vL.z*4.)))discard;}
      surface(diffuseColor.rgb);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(gR,gR*.55,uWet*step(.5,uWet));').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
    .replace('#include <normal_fragment_maps>','if(gH!=0.)normal=bumpy(-vViewPosition,normal,gH,1.);')
    .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=gEm;
      if(uNight>.05&&vW.y<7.)totalEmissiveRadiance+=diffuseColor.rgb*WARM*lamps(vW.xz)*uNight*1.9*smoothstep(7.,3.,vW.y);`)
    // things in a hole sink into darkness
    .replace('#include <opaque_fragment>','outgoingLight*=exp(min(vW.y,0.)*.16);\n#include <opaque_fragment>')};
function kindMaterial(two){const m=new THREE.MeshStandardMaterial({vertexColors:true,side:two?THREE.DoubleSide:THREE.FrontSide}),on={value:0};m.userData.on=on;m.onBeforeCompile=objShader(on);m.customProgramCacheKey=()=>'obj';lit.push(m);return m}

/* ───────── Inside the holes ───────── */
const shaftShader={vertexShader:'varying vec3 w,l;void main(){l=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 w,l;uniform vec3 c0,uSun,uSunC,uAmb;uniform float uR,uDep,uT,uK,uPit,uPl;${NOISE}
  vec2 u1,u2;float uk; // the wall is textured from two sides and blended, so rock stays put while the hole moves
  float F(vec2 s,vec2 o){return mix(fb(u2*s+o),fb(u1*s+o),uk);}float V(vec2 s,vec2 o){return mix(vn(u2*s+o),vn(u1*s+o),uk);}
  void main(){
    float y=w.y,dep=-y/uDep,an=atan(w.z-c0.z,w.x-c0.x);vec2 n2=normalize(c0.xz-w.xz+1e-4),q=w.xz-c0.xz;
    u1=vec2(w.z,y);u2=vec2(w.x+31.,y);uk=smoothstep(.3,.7,n2.x*n2.x);vec2 u=uk>.5?u1:u2;vec3 c=vec3(0.),em=vec3(0.);
    // is the sun reaching this bit of wall through the opening?
    vec2 top=q+uSun.xz/uSun.y*(-y);float sunny=smoothstep(uR*1.02,uR*.95,length(top))*max(dot(vec3(n2.x,0.,n2.y),uSun),0.);
    float g=F(vec2(1.6,2.4),vec2(0.)),st=F(vec2(.5,3.),vec2(4.));
    if(uK<1.5||uK>4.5){ // road crust, gravel, clay, then rock
      float yy=-y+(g-.5)*.35;c=mix(vec3(.26,.17,.11),vec3(.42,.28,.17),st);c=mix(c,vec3(.24,.21,.2)*(.7+.6*g),smoothstep(1.6,3.2,yy));
      float peb=V(vec2(4.),vec2(0.));c=mix(c,vec3(.4,.37,.33),smoothstep(.72,.8,peb)*.7);c=mix(c,vec3(.36,.34,.32)*(.5+V(vec2(9.),vec2(0.))),step(yy,.6));c=mix(c,vec3(.12),step(yy,.26));
      if(uPl>1.5){float q=fract(yy*.42),z=floor(yy*.42);vec3 cake=mod(z,3.)<.5?vec3(.86,.62,.34):mod(z,3.)<1.5?vec3(.36,.19,.11):vec3(.93,.62,.68);c=cake*(.72+.5*peb);c=mix(c,vec3(1.,.95,.90),smoothstep(.80,.84,q));c=mix(c,vec3(.80,.10,.22),smoothstep(.72,.76,q)*step(q,.82)*step(.5,fract(z*.5)));c=mix(vec3(1.,.80,.87),c,smoothstep(.35,.42,yy));} // cut through a layer cake
      else if(uPl>.5){c=vec3(dot(c,vec3(.33)))*vec3(1.35,1.36,1.45);c=mix(vec3(.62),c,smoothstep(.2,.9,yy));}
      c*=.6+.65*V(vec2(2.2,3.6),vec2(9.));}
    if(uK>.5&&uK<1.5){float k=abs(V(vec2(1.1,1.5),vec2(0.,uT*.12))-.5)*2.;em=vec3(6.,1.35,.12)*smoothstep(.16,.0,k)*smoothstep(.0,.35,dep);em+=vec3(3.2,.5,.03)*pow(clamp(dep,0.,1.),2.)*(.6+.6*F(vec2(1.),vec2(uT*.4)));
      if(uPit>.5){float b=fb(q*.7+uT*.25);em=mix(vec3(5.,.8,.05),vec3(9.,4.,.7),smoothstep(.45,.7,b))*(.35+b);}}
    else if(uK<2.5&&uK>1.5){float sw=an*3.+uT*3.2-y*(1.6/uR+.3)*3.;float f=fb(vec2(sw,y*.9))+.35*sin(sw*2.);c=mix(vec3(.03,.2,.28),vec3(.25,.62,.68),f);c=mix(c,vec3(.9,.97,1.),smoothstep(.78,1.,f));sunny=max(sunny,.35);em=c*.12;
      if(uPit>.5)c*=.4;}
    else if(uK<3.5&&uK>1.5){vec3 d=normalize(w-cameraPosition);vec2 sp=d.xz/abs(d.y)*2.6;float nb=fb(sp*1.7+uT*.02);c=vec3(0.);em=mix(vec3(.02,.0,.07),vec3(.32,.05,.5),nb*nb*1.6)+vec3(.0,.2,.4)*pow(fb(sp*1.1+9.),3.)*1.8;
      for(int i=0;i<2;i++){vec2 k=sp*(i==0?26.:61.)+w.xz*.0,ce=floor(k),f=fract(k)-.5;float hs=h2(ce+float(i)*9.);vec2 of=(vec2(h2(ce+3.),h2(ce+5.))-.5)*.7;em+=mix(vec3(1.,.8,.6),vec3(.7,.85,1.4),h2(ce+8.))*3.5*step(.78,hs)*smoothstep(.13,.0,length(f-of))*(.55+.45*sin(uT*3.+hs*900.));}em*=smoothstep(-.0,.25,dep+uPit)*.9+.1;}
    else if(uK<4.5&&uK>1.5){float r=h2(floor(u*vec2(5.,5.))),r2=h2(floor(u*vec2(5.,5.)+vec2(.5))+7.);c=mix(vec3(.5,.29,.05),vec3(1.,.72,.2),r)*(.55+.5*r2);sunny=max(sunny,.3);em=vec3(2.4,1.7,.5)*pow(max(0.,sin(uT*2.+r*60.)),24.)*step(.6,r2);dep*=.6;}
    else if(uK>6.5){float a=an+uT*1.3+dep*5.5,f=fb(vec2(cos(a),sin(a))*4.5+vec2(dep*3.-uT*.5,uT*.15)),g=smoothstep(.38,.7,f);c=vec3(0.);sunny=0.;if(uPit<.5)em=mix(vec3(2.6,.34,.02),vec3(5.,2.2,.5),g)*(.18+g)*exp(-dep*7.5)*1.3+vec3(6.,4.2,2.4)*exp(-dep*30.);} // light spiralling in
    else if(uK>5.5){vec2 k=(uPit>.5?q:u)*(.35+1.5/(uR+1.)),ce=floor(k),f=abs(fract(k)-.5);float hs=h2(ce+floor(uT*2.1+h2(ce)*4.)*3.);c=vec3(.015);em=(.5+.5*cos(6.283*(hs+vec3(0.,.33,.67))))*(.12+2.1*step(.42,fract(hs*7.31)))*smoothstep(.5,.4,max(f.x,f.y))*(uPit>.5?.5:exp(-dep*.9));} // a dance floor
    else if(uK>4.5){c=mix(vec3(.42,.05,.07),vec3(.72,.2,.2),F(vec2(.8,2.2),vec2(0.,sin(uT*2.)*.15)));c*=.75+.35*sin(y*5.+g*4.);if(uPit>.5)c=vec3(.2,.01,.02);}
    c=pow(max(c,0.),vec3(1.7));
    vec3 o=c*(uSunC*sunny*3.+uAmb*exp(-dep*3.4)*1.6)*exp(-max(dep,0.)*1.3)+em;if(uPit>.5&&uK<.5)o=vec3(.0015);
    gl_FragColor=vec4(o,1.);}`};
const shaftMat=pit=>new THREE.ShaderMaterial({...shaftShader,side:pit?THREE.FrontSide:THREE.BackSide,uniforms:{c0:{value:new Vector3()},uR:{value:1},uDep:{value:5},uK:{value:0},uPit:{value:pit?1:0},uT:U.uT,uPl:U.uPl,uSun:U.uSun,uSunC:U.uSunC,uAmb:U.uAmb}});
const rimMat=(c,ghost)=>new THREE.ShaderMaterial({transparent:!!ghost,depthTest:!ghost,depthWrite:!ghost,uniforms:{c:{value:new Color(c)},p:{value:1},o:{value:ghost?.3:1},g:{value:1}},
  vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;uniform vec3 c;uniform float p,o,g;void main(){float a=fract(atan(v.x,-v.y)/6.2831853);gl_FragColor=vec4((a<p?c*1.25:mix(c,vec3(.02),.55))*g,o);}'});

/* ───────── Rain ───────── */
const rainMesh=(()=>{const n=touch?700:1600,p=new Float32Array(n*6),s=new Float32Array(n*2);for(let i=0;i<n;i++){const x=Math.random(),y=Math.random(),z=Math.random();p.set([x,y,z,x,y,z],i*6);s[i*2+1]=1}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(s,1));
  const m=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT,c:{value:new Vector3()},d:{value:30}},
    vertexShader:'attribute float e;uniform float uT,d;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y=fract(p.y-uT*(1.5+position.x*.4));vec3 w=c+(vec3(p.x,p.y,p.z)-vec3(.5,0.,.5))*vec3(d*1.9,d*.95,d*1.9);w.y+=e*d*.028;w.x+=e*d*.004;a=.05+.2*e;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(.75,.82,.9),a);}'}));
  m.frustumCulled=false;m.visible=false;scene.add(m);return m})();

/* ───────── Snowfall ───────── */
const snowMesh=(()=>{const n=touch?700:1500,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.uT,c:{value:new Vector3()},d:{value:30},px:{value:1}},
    vertexShader:'uniform float uT,d,px;uniform vec3 c;varying float a;void main(){vec3 p=position;float s=.6+position.x;p.y=fract(p.y-uT*.11*s);p.x=fract(p.x+sin(uT*.7+position.z*40.)*.012-c.x/(d*1.9));p.z=fract(p.z+cos(uT*.6+position.x*40.)*.012-c.z/(d*1.9));vec3 w=c+(p-vec3(.5,0.,.5))*vec3(d*1.9,d*.95,d*1.9);vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(d*px*(.35+.5*fract(position.z*17.))/-v.z,1.5,22.);a=.85*smoothstep(0.,.08,p.y);}',
    fragmentShader:'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,1.02,1.08),a*smoothstep(1.,.25,r));}'}));
  m.frustumCulled=false;m.visible=false;m.renderOrder=9;scene.add(m);return m})();

/* ───────── After the frame: contact shadows, glow, film colour ───────── */
const post={expo:1,quality:touch?1:2,hurt:new Color(),hurtA:0,rt:null};
{
  const fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),fs=new THREE.Scene();fsq.frustumCulled=false;fs.add(fsq);
  const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',mat=(u,f)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:V,fragmentShader:'varying vec2 v;'+f});
  const T=()=>({value:null});
  const ao=mat({tD:T(),iP:{value:new Matrix4()},rad:{value:1},ps:{value:new Vector2()}},`uniform sampler2D tD;uniform mat4 iP;uniform float rad;uniform vec2 ps;
    vec3 at(vec2 u){vec4 c=iP*vec4(u*2.-1.,texture2D(tD,u).x*2.-1.,1.);return c.xyz/c.w;}
    void main(){vec3 p=at(v),n=normalize(cross(dFdx(p),dFdy(p)));if(n.z<0.)n=-n;vec2 c=mod(floor(gl_FragCoord.xy),4.);float a=(c.x+c.y*4.)*.3927+c.y,o=0.;vec2 R=ps*rad/-p.z;
      for(int i=0;i<11;i++){float f=(float(i)+.6)/11.,t=a+float(i)*2.4;vec3 q=at(v+vec2(cos(t),sin(t))*f*R)-p;float l=dot(q,q);o+=max(0.,dot(q,n)-.012*-p.z*.12)/(l+.06*rad*rad)*smoothstep(rad*rad*2.6,rad*rad*.4,l);}
      gl_FragColor=vec4(clamp(1.-o*rad*.21,0.,1.),0.,0.,1.);}`);
  const soft=mat({t:T(),px:{value:new Vector2()}},'uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++)s+=texture2D(t,v+(vec2(x,y)-1.5)*px).r;gl_FragColor=vec4(s/16.);}');
  const bright=mat({t:T(),px:{value:new Vector2()}},'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=0;x<2;x++)for(int y=0;y<2;y++){vec3 s=texture2D(t,v+(vec2(x,y)-.5)*px*2.).rgb;s=(s.r>=0.&&s.g>=0.&&s.b>=0.)?min(s,vec3(12.)):vec3(0.);float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(1.,2.2,l);}gl_FragColor=vec4(c*.25,1.);}');
  const blur=mat({t:T(),d:{value:new Vector2()}},'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
  const out=mat({t:T(),a:T(),b1:T(),b2:T(),ex:{value:1},ka:{value:1},kb:{value:.3},hc:{value:new Color()},ha:{value:0},ab:{value:0}},`uniform sampler2D t,a,b1,b2;uniform float ex,ka,kb,ha,ab;uniform vec3 hc;
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 q=v-.5;float r=dot(q,q);vec3 c=ab>.001?vec3(texture2D(t,v+q*r*ab).r,texture2D(t,v).g,texture2D(t,v-q*r*ab).b):texture2D(t,v).rgb;
      c*=mix(1.,texture2D(a,v).r,ka);c+=(texture2D(b1,v).rgb+texture2D(b2,v).rgb*1.2)*kb;c*=ex*.86;c=film(c);
      float g=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(g),c,1.1);c*=1.-r*.42;c=mix(c,hc,ha*smoothstep(.1,.5,r));
      c=mix(12.92*c,1.055*pow(max(c,1e-4),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`);
  let A,A2,B1,B1b,B2,B2b,W=1,H=1;const all=()=>[post.rt,A,A2,B1,B1b,B2,B2b];
  post.size=()=>{
    for(const t of all())if(t){t.depthTexture?.dispose();t.dispose()}
    const w=innerWidth,h=innerHeight,cap=[.8e6,1.5e6,3.6e6][post.quality],k=Math.min(devicePixelRatio||1,2,Math.sqrt(cap/(w*h)));
    renderer.setPixelRatio(k);renderer.setSize(w,h,false);W=renderer.domElement.width;H=renderer.domElement.height;
    const half={type:THREE.HalfFloatType,depthBuffer:false},z=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
    post.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:post.quality?4:0,depthTexture:z});
    const mk=(d,o=half)=>new THREE.WebGLRenderTarget(Math.max(1,W/d|0),Math.max(1,H/d|0),o),byte={depthBuffer:false};
    A=mk(2,byte);A2=mk(2,byte);B1=mk(4);B1b=mk(4);B2=mk(12);B2b=mk(12);
    const ms=post.quality?2048:1024;if(sun.shadow.mapSize.x!==ms){sun.shadow.mapSize.set(ms,ms);sun.shadow.map?.dispose();sun.shadow.map=null}};
  const run=(m,t)=>{fsq.material=m;renderer.setRenderTarget(t);renderer.render(fs,fsCam)};
  post.draw=()=>{
    renderer.setRenderTarget(post.rt);renderer.render(scene,camera);const useAO=post.quality>0;
    if(useAO){ao.uniforms.tD.value=post.rt.depthTexture;ao.uniforms.iP.value.copy(camera.projectionMatrixInverse);const d=camera.position.y;ao.uniforms.rad.value=.7+d*.022;const f=camera.projectionMatrix.elements;ao.uniforms.ps.value.set(f[0]*.5,f[5]*.5);run(ao,A);
      soft.uniforms.t.value=A.texture;soft.uniforms.px.value.set(2/W,2/H);run(soft,A2)}
    bright.uniforms.t.value=post.rt.texture;bright.uniforms.px.value.set(1/W,1/H);run(bright,B1);
    const two=(a,b,d)=>{for(let i=0;i<2;i++){blur.uniforms.t.value=a.texture;blur.uniforms.d.value.set(d*(i+1)/W,0);run(blur,b);blur.uniforms.t.value=b.texture;blur.uniforms.d.value.set(0,d*(i+1)/H);run(blur,a)}};
    two(B1,B1b,4);blur.uniforms.t.value=B1.texture;blur.uniforms.d.value.set(6/W,0);run(blur,B2);two(B2,B2b,12);
    const u=out.uniforms;u.t.value=post.rt.texture;u.a.value=A2.texture;u.ka.value=useAO?.92:0;u.b1.value=B1.texture;u.b2.value=B2.texture;u.kb.value=.16+.22*sky.night;u.ex.value=post.expo;u.hc.value.copy(post.hurt);u.ha.value=post.hurtA;u.ab.value=post.ab||0;run(out,null)};
}
