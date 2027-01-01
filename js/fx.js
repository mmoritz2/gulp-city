/* Dust, fire, rubble and light beams, then all the sound (synthesised, no audio files). */
const PUFFS=touch?260:520,puffs=Array.from({length:PUFFS},()=>({t:0}));let puffAt=0;
const puffMesh=(()=>{
  const q=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
  const A=(k,s)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(PUFFS*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a)};A('p',4);A('c',4);A('r',2);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{},
    vertexShader:'attribute vec4 p,c;attribute vec2 r;varying vec2 v;varying vec4 k;varying float g,s;void main(){v=uv*2.-1.;k=c;g=r.y;s=r.x;float a=cos(r.x),b=sin(r.x);vec4 m=viewMatrix*vec4(p.xyz,1.);m.xy+=mat2(a,b,-b,a)*position.xy*p.w;gl_Position=projectionMatrix*m;}',
    fragmentShader:`varying vec2 v;varying vec4 k;varying float g,s;${NOISE}void main(){float d=dot(v,v);if(d>1.)discard;float a=g>.5&&g<1.5?1.:smoothstep(1.,.0,d+(.9*fb(v*2.2+s*7.)-.25));a*=k.a;
      if(g>1.5){float h=a;gl_FragColor=vec4(k.rgb*h,h*.25);}else{vec3 c=k.rgb*(g>.5?1.:.8+.35*v.y);gl_FragColor=vec4(c*a,a);}}`}));
  m.frustumCulled=false;m.renderOrder=8;scene.add(m);return m})();
const lin=(()=>{const m=new Map();return c=>{if(!m.has(c)){const k=new Color(c);m.set(c,[k.r,k.g,k.b])}return m.get(c)}})();
function puff(o){const p=puffs[puffAt];puffAt=(puffAt+1)%PUFFS;Object.assign(p,{t:1,life:1,x:0,y:.2,z:0,vx:0,vy:0,vz:0,s0:.5,s1:2,a:.5,c:[1,1,1],kind:0,g:0,drag:1.5,r:Math.random()*TAU,vr:(Math.random()-.5)*1.5},o)}
const ringOf=(x,z,r,n,f)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU;f(x+Math.cos(a)*r,z+Math.sin(a)*r,Math.cos(a),Math.sin(a))}};
const R1=(a,b)=>a+Math.random()*(b-a);
let DUST='#a39480';   // each place has its own
function dust(x,z,r,n,pow=1,c=DUST){if(n>=4)castAt(x,z,'dust',r2(x),r2(z),r2(r),Math.round(n),r2(pow),c);if(unseen(x,z))return;const k=lin(c).map(v=>v*(.55+.5*(1-sky.night)));ringOf(x,z,r,n,(X,Z,a,b)=>puff({x:X,z:Z,y:R1(.1,.6),vx:a*R1(1,4)*pow,vz:b*R1(1,4)*pow,vy:R1(.4,2.2)*pow,s0:.5*pow+r*.08,s1:R1(1.8,3.4)*pow+r*.35,a:R1(.22,.5),c:k,life:R1(.8,1.7)*Math.sqrt(pow)}))}
function sparks(x,y,z,n,c,pow=1){castAt(x,z,'sparks',r2(x),r2(y),r2(z),Math.round(n),c,r2(pow));if(unseen(x,z))return;const k=lin(c).map(v=>v*4);for(let i=0;i<n;i++){const a=Math.random()*TAU,s=R1(2,9)*pow;puff({kind:1,x,y,z,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:R1(4,13)*pow,g:20,drag:.6,s0:R1(.08,.2)*pow,s1:.02,a:1,c:k,life:R1(.4,1)})}}
function fireball(x,z,r,pow){
  castAt(x,z,'fireball',r2(x),r2(z),r2(r),r2(pow));if(unseen(x,z))return;const net_=net.host;net.host=false;try{
  for(let i=0;i<46*pow;i++){const a=Math.random()*TAU,s=Math.random();puff({kind:2,x:x+Math.cos(a)*r*s,z:z+Math.sin(a)*r*s,y:R1(0,1.5),vx:Math.cos(a)*R1(2,9)*pow,vz:Math.sin(a)*R1(2,9)*pow,vy:R1(6,20)*pow,s0:R1(1,2)*pow,s1:R1(3,6)*pow,a:1,c:Math.random()<.4?[9,5,1.4]:[7,1.9,.25],life:R1(.35,.9),drag:2.4})}
  for(let i=0;i<34*pow;i++){const a=Math.random()*TAU;puff({x:x+Math.cos(a)*r*.7,z:z+Math.sin(a)*r*.7,y:R1(1,4),vx:Math.cos(a)*R1(1,5),vz:Math.sin(a)*R1(1,5),vy:R1(4,12)*pow,s0:1.5*pow,s1:R1(5,9)*pow,a:.7,c:[.035,.032,.03],life:R1(1.4,2.8),drag:1.6})}
  sparks(x,1,z,50*pow,'#ffb040',1.5*pow)}finally{net.host=net_}}
function movePuffs(dt){const G=puffMesh.geometry.attributes,P=G.p.array,C=G.c.array,Rr=G.r.array;let n=0;
  for(const p of puffs){if(p.t<=0)continue;p.t-=dt/p.life;if(p.t<=0)continue;const e=Math.exp(-p.drag*dt);p.vx*=e;p.vz*=e;p.vy=p.vy*e-p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.vr*dt;
    const u=1-p.t,s=p.s0+(p.s1-p.s0)*Math.sqrt(u),a=p.a*Math.min(1,p.t*2)*Math.min(1,u*9);
    P[n*4]=p.x;P[n*4+1]=p.y;P[n*4+2]=p.z;P[n*4+3]=s;C[n*4]=p.c[0];C[n*4+1]=p.c[1];C[n*4+2]=p.c[2];C[n*4+3]=a;Rr[n*2]=p.r;Rr[n*2+1]=p.kind;n++}
  puffMesh.geometry.instanceCount=n;puffMesh.visible=n>0;for(const k of ['p','c','r'])G[k].needsUpdate=true}

/* rubble: bouncing chunks when buildings go down */
const BITS=170,bits=Array.from({length:BITS},()=>({t:0}));let bitAt=0;
const bitMesh=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.5,0),new THREE.MeshStandardMaterial({roughness:.95}),BITS);lit.push(bitMesh.material);
bitMesh.frustumCulled=false;bitMesh.castShadow=true;for(let i=0;i<BITS;i++)bitMesh.setColorAt(i,new Color('#888'));scene.add(bitMesh);
const bm=new Matrix4(),bq=new THREE.Quaternion(),be=new THREE.Euler(),bp=new Vector3(),bs=new Vector3();
function rubble(x,z,r,n,c,pow=1){castAt(x,z,'rubble',r2(x),r2(z),r2(r),Math.round(n),c,r2(pow));if(unseen(x,z))return;const k=new Color(c);ringOf(x,z,r,n,(X,Z,a,b)=>{const p=bits[bitAt];Object.assign(p,{t:R1(1.6,3),x:X,y:R1(.3,1.5),z:Z,vx:a*R1(1,7)*pow,vz:b*R1(1,7)*pow,vy:R1(4,11)*pow,s:R1(.12,.5)*Math.sqrt(pow)*(1+r*.05),a:Math.random()*6,w:R1(-9,9)});bitMesh.setColorAt(bitAt,k);bitAt=(bitAt+1)%BITS});bitMesh.instanceColor.needsUpdate=true}
function moveBits(dt,holes){let n=0;for(let i=0;i<BITS;i++){const p=bits[i];if(p.t<=0){if(p.on){p.on=0;bitMesh.setMatrixAt(i,bm.makeScale(0,0,0));n++}else if(!p.init){p.init=1;bitMesh.setMatrixAt(i,bm.makeScale(0,0,0));n++}continue}
    n++;p.on=1;p.t-=dt;p.vy-=26*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.a+=p.w*dt;
    if(p.y<p.s*.4&&p.y>-1&&!holes.some(h=>Math.hypot(h.x-p.x,h.z-p.z)<h.r)){p.y=p.s*.4;p.vy*=-.35;p.vx*=.6;p.vz*=.6;p.w*=.5}
    bs.setScalar(p.s*Math.min(1,p.t*2));bitMesh.setMatrixAt(i,bm.compose(bp.set(p.x,p.y,p.z),bq.setFromEuler(be.set(p.a,p.a*.7,0)),bs))}
  if(n)bitMesh.instanceMatrix.needsUpdate=true}

/* headlight beams on the road after dark */
const BEAMS=130,beamMesh=(()=>{const g=new THREE.PlaneGeometry(9,5).rotateX(-Math.PI/2).translate(6.4,0,0),m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uNight:U.uNight,uH:U.uH,uHN:U.uHN},
  vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'varying vec2 v;varying vec3 w;uniform float uNight;uniform int uHN;uniform vec3 uH['+HOLES+'];void main(){for(int i=0;i<uHN;i++)if(distance(w.xz,uH[i].xy)<uH[i].z)discard;float y=abs(v.y-.5)*2.,a=smoothstep(.25+v.x*.75,.0,y)*pow(max(1.-v.x,0.),1.6)*smoothstep(0.,.08,v.x);gl_FragColor=vec4(vec3(1.,.86,.62)*a*.34*uNight,1.);}'}),BEAMS);m.frustumCulled=false;m.renderOrder=2;scene.add(m);return m})();
function beams(cx,cz,reach){let n=0;if(sky.night>.3)for(const L of loops)for(const c of L.cars){const o=c.o;if(n>=BEAMS||Math.hypot(o.x-cx,o.z-cz)>reach+8)continue;const f=c.len/2-2.1;beamMesh.setMatrixAt(n++,bm.set(c.dx,0,-c.dz,o.x+c.dx*f,0,1,0,.04,c.dz,0,c.dx,o.z+c.dz*f,0,0,0,1))}
  beamMesh.count=n;beamMesh.visible=n>0;beamMesh.instanceMatrix.needsUpdate=true}

/* ───────── Sound ───────── */
const store={get(k,d){try{return localStorage.getItem('gulp-'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('gulp-'+k,v)}catch{}}};
let ac=null,bus=null,noiseBuf=null,ambience=null,muted=store.get('mute','0')==='1';
const wait={};const every=(k,s)=>{const t=ac.currentTime;if(t<(wait[k]||0))return false;wait[k]=t+s;return true};
function makeBus(c){const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=8;comp.attack.value=.003;comp.release.value=.18;const g=c.createGain();g.gain.value=.8;g.connect(comp).connect(c.destination);
  noiseBuf=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return g}
function audio(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();bus=makeBus(ac)}ac.resume();hum()}catch{ac=null}}
const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
function tone(f,to,d,type='sine',v=.16,at=0,a=.01){if(sink){sink.push(['tone',Math.round(f),Math.round(to),d,type,v]);return}if(!ac||muted)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(18,to),t+d);env(g,t,v,a,d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+a+.05)}
function hiss(type,f,to,q,d,v,at=0,a=.005){if(!ac||muted)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,to),t+d);env(g,t,v,a,d);s.connect(b).connect(g).connect(bus);s.start(t,Math.random());s.stop(t+d+a+.05)}
function hum(){if(ambience||!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;b.type='lowpass';b.frequency.value=260;g.gain.value=0;s.connect(b).connect(g).connect(bus);s.start();ambience={g,b}}
function setHum(on){if(!ambience)return;const t=ac.currentTime,rain=sky.wet===1;ambience.b.frequency.setTargetAtTime(rain?2600:240,t,.3);ambience.g.gain.setTargetAtTime(muted||!on?0:rain?.05:.09,t,.4)}
const sfx={
  gulp(need,chain){if(!ac)return;const f=(380/(1+need*.5))*Math.pow(1.035,Math.min(chain,22));tone(f,f*1.9,.09,'sine',.16);tone(f*2,f*.8,.05,'triangle',.05);
    if(need>1.5){tone(f*.7,f*.28,.2,'sine',.24);hiss('bandpass',900,240,1.2,.16,.12)}},
  metal(){if(!ac||!every('metal',.12))return;for(const f of [523,811,1290,2110])tone(f*R1(.94,1.06),f*.97,R1(.12,.4),'triangle',.035);hiss('bandpass',2600,900,1.5,.18,.16)},
  glass(){if(!ac||!every('glass',.2))return;hiss('highpass',4200,6500,.7,.5,.13);for(let i=0;i<7;i++)tone(R1(2600,6200),R1(2400,5000),R1(.05,.16),'sine',.028,R1(.02,.45))},
  wood(){if(!ac||!every('wood',.09))return;hiss('bandpass',1300,380,2.4,.09,.2);tone(210,90,.08,'square',.05)},
  thud(p){if(!ac||!every('thud',.12))return;tone(90,34,.28,'sine',.3*p);hiss('lowpass',500,90,.7,.3,.3*p)},
  crumble(p){if(!ac)return;tone(62,24,1.3*p,'sine',.5);hiss('lowpass',900,110,.6,1.5*p,.5,0,.03);for(let i=0;i<9;i++)hiss('bandpass',R1(300,1500),R1(120,500),1.4,R1(.05,.16),.16,R1(.05,1.1*p))},
  boom(p=1){if(!ac)return;tone(120,22,1.5,'sine',.75*p);hiss('lowpass',3200,70,.5,1.9,.75*p);hiss('bandpass',1500,200,.8,.35,.4*p)},
  scream(){if(!ac||muted||!every('scream',.35))return;const f=R1(520,980),d=R1(.35,.75),t=ac.currentTime,o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*.8,t);o.frequency.linearRampToValueAtTime(f*1.25,t+d*.3);o.frequency.linearRampToValueAtTime(f*.85,t+d);l.frequency.value=8;lg.gain.value=f*.035;l.connect(lg).connect(o.frequency);b.type='bandpass';b.frequency.value=1350;b.Q.value=2.4;env(g,t,.055,.03,d);o.connect(b).connect(g).connect(bus);o.start(t);l.start(t);o.stop(t+d+.1);l.stop(t+d+.1)},
  honk(){if(!ac||!every('honk',.9))return;const f=pick2([330,392,440]),d=R1(.15,.4);tone(f,f,d,'square',.035);tone(f*1.26,f*1.26,d,'square',.03)},
  whoosh(){if(!ac||!every('whoosh',.4))return;hiss('bandpass',300,1700,1,.45,.2,0,.08)},
  chime(a,type='triangle',gap=.07,v=.13){a.forEach((f,i)=>tone(f,f,.2,type,v,i*gap))},
  beep(f){tone(f,f,.12,'square',.05)},
  spit(n){if(!ac)return;const f=520/(1+n*.35);tone(f*.5,f*2.2,.11,'sine',.3);hiss('bandpass',500,2600,1.1,.2,.22);tone(120,60,.16,'square',.05)},
  bonk(){if(!ac)return;tone(900,180,.2,'triangle',.26);tone(1350,300,.14,'sine',.14);hiss('bandpass',1800,500,1.5,.12,.25);for(let i=0;i<4;i++)tone(1500+i*260,1900+i*260,.07,'sine',.05,.12+i*.07)},
  warn(){if(!ac||!every('warn',.25))return;tone(1180,1180,.07,'square',.06);tone(1180,1180,.07,'square',.06,.12)},
  squeak(){if(!ac||!every('squeak',.05))return;const f=R1(900,1500);tone(f,f*1.7,.06,'sine',.07);tone(f*1.6,f*.9,.08,'sine',.05,.06)},
  roar(p=1){if(!ac)return;const t=ac.currentTime,d=1.7;for(const [f,v] of [[92*p,.22],[139*p,.14],[61*p,.2]]){const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter(),l=ac.createOscillator(),lg=ac.createGain();if(muted)return;o.type='sawtooth';o.frequency.setValueAtTime(f*.8,t);o.frequency.linearRampToValueAtTime(f*1.5,t+d*.3);o.frequency.exponentialRampToValueAtTime(f*.55,t+d);l.frequency.value=27;lg.gain.value=f*.16;l.connect(lg).connect(o.frequency);b.type='lowpass';b.frequency.setValueAtTime(500,t);b.frequency.linearRampToValueAtTime(1900,t+d*.35);b.frequency.linearRampToValueAtTime(300,t+d);env(g,t,v,.09,d);o.connect(b).connect(g).connect(bus);o.start(t);l.start(t);o.stop(t+d+.2);l.stop(t+d+.2)}hiss('bandpass',420,240,.8,d,.3,0,.12)},
  vortex(){if(!ac)return;hiss('bandpass',180,1500,1.6,2.6,.42,0,.5);hiss('lowpass',300,1200,.7,2.8,.3,0,.4);tone(48,96,2.8,'sine',.4,0,.3);tone(72,190,2.6,'sawtooth',.045,0,.5);tone(520,60,.5,'sine',.22,2.75)},
  kick(p=1){if(!ac||!every('kick',.05))return;tone(170,48,.2,'sine',.42*p);tone(420,130,.07,'triangle',.16*p);hiss('lowpass',1500,200,.8,.12,.34*p)},
  cheer(){if(!ac||!every('cheer',.8))return;hiss('bandpass',700,1250,.9,2.2,.3,0,.25);hiss('bandpass',1500,1900,1.2,1.7,.16,.12,.3);for(let i=0;i<9;i++){const f=R1(420,900);tone(f,f*R1(1.2,1.6),R1(.3,.7),'triangle',.016,R1(0,1))}},
  horn(p=1){if(!ac)return;for(const [at,d] of [[0,.38],[.5,.8]])for(const f of [277,349,415])tone(f,f*.985,d,'sawtooth',.05*p,at,.04)},
  chug(p){if(!ac||!every('chug',.17))return;hiss('bandpass',420,160,1,.1,.2*p);tone(66,40,.09,'sine',.12*p)},
  ufo(p){if(!ac||!every('ufo',.34))return;const f=R1(620,820);tone(f,f*1.35,.17,'sine',.05*p,0,.03);tone(f*1.35,f,.17,'sine',.05*p,.17,.03)},
  bells(p=1){if(!ac||!every('bells',.23))return;for(const f of [2637,3136,3951])tone(f*R1(.99,1.01),f*.98,.16,'sine',.03*p,R1(0,.02))},
  razz(p=1){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter(),l=ac.createOscillator(),lg=ac.createGain();if(muted)return;const d=.55;o.type='sawtooth';o.frequency.setValueAtTime(150*p,t);o.frequency.linearRampToValueAtTime(190*p,t+d*.4);o.frequency.linearRampToValueAtTime(90*p,t+d);l.type='square';l.frequency.setValueAtTime(38,t);l.frequency.linearRampToValueAtTime(22,t+d);lg.gain.value=60*p;l.connect(lg).connect(o.frequency);b.type='bandpass';b.frequency.value=900*p;b.Q.value=.9;env(g,t,.22,.02,d);o.connect(b).connect(g).connect(bus);o.start(t);l.start(t);o.stop(t+d+.1);l.stop(t+d+.1)},
  splat(){if(!ac)return;hiss('lowpass',1800,160,.8,.35,.5);tone(300,60,.2,'sine',.25);for(let i=0;i<4;i++)tone(R1(200,500),R1(60,120),.08,'sine',.1,R1(.05,.3))},
  shrink(){if(!ac)return;tone(1400,160,.6,'triangle',.16);tone(1050,120,.6,'sine',.12,.05)},
  wind(){if(!ac||!every('wind',.9))return;hiss('bandpass',R1(260,420),R1(300,700),2.2,1.3,.2,0,.4)},
  burp(){if(!ac||!every('burp',2.5))return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter(),l=ac.createOscillator(),lg=ac.createGain();if(muted)return;o.type='sawtooth';o.frequency.setValueAtTime(95,t);o.frequency.linearRampToValueAtTime(140,t+.16);o.frequency.linearRampToValueAtTime(70,t+.5);l.type='square';l.frequency.value=34;lg.gain.value=22;l.connect(lg).connect(o.frequency);b.type='bandpass';b.frequency.value=480;b.Q.value=1.4;env(g,t,.3,.03,.5);o.connect(b).connect(g).connect(bus);o.start(t);l.start(t);o.stop(t+.6);l.stop(t+.6)}};
const pick2=a=>a[Math.random()*a.length|0];

// a sound meant for another screen is sent there instead, at most a dozen of one kind a second
for(const k in sfx){const f=sfx[k];sfx[k]=(...a)=>{if(!sink)return f(...a);const h=sink.hush??={},t=performance.now();if(t-(h[k]||0)<80)return;h[k]=t;sink.push(['sfx',k,...a.map(v=>typeof v==='number'?r2(v):v)])}}
