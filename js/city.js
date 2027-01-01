/* The city: where things go, how traffic and people move, and which of it gets drawn. */
let rnd=Math.random;
const seeded=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[rnd()*a.length|0], span=(a,b)=>a+rnd()*(b-a);
let objs=[],loops=[],walkers=[],total=0;
const PAINT=['#a3171b','#1d4f8f','#e8e8e6','#c9cbce','#16181b','#5a6168','#2d6a4c','#b5651d','#7a1f3d','#e8e8e6','#3a3f46'];
const CLOTH=['#b23a2f','#2f5d8c','#e6e2d8','#d9a23b','#3d7a5a','#6b4f8a','#c96f4a','#3b4252','#8c2f4b','#7fa3b8','#222429'];
const BRIGHT=['#c4342a','#1f6fb0','#e0a43a','#2f8a5b','#8b4fa8','#d9578a'];
const GREENS=['#4b7a2c','#5b8a33','#3f6f30','#6c943a','#5f8c3c','#b8862f'],WALLS=['#c9a07a','#b06a4e','#d8cbb4','#9aa39a','#a9523c','#d9d2c4','#8fa3ad','#c48a6a'];
const BRICKS=['#a4573f','#8c4a38','#b9805c','#c7a988','#7d5a4c','#9b8f84'],GLASSY=['#8c98a0','#a59b8c','#6f7c86','#b5b0a6','#7d8a88'];
const colorOf=(()=>{const m=new Map();return c=>{let v=m.get(c);if(!v){const k=new Color(c);m.set(c,v=[k.r,k.g,k.b])}return v}})();

/* st: 0 standing, 1 loose (simulated), 2 caught in a hole, 3 gone */
const SNOWED={palm:'xmas',pine:'xmas',shade:'snowman',castle:'gift',flowers:'gift',fountain:'bigtree'}; // what turns into what on a snow day
function add(k,x,z,ry=0,c='#ffffff',s=1,sy=1){
  if(sky.snow)k=SNOWED[k]||k;
  const d=KIND[k],o={id:objs.length,k,d,x,y:d.h*s*sy/2,z,q:[0,Math.sin(ry/2),0,Math.cos(ry/2)],c:colorOf(c),s,sy,seed:rnd(),ph:0,amp:0,st:0,gr:1,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,
    hole:null,mv:null,home:null,paid:0,extra:0,held:0,used:0,moved:0,up:0,fly:0,blk:inBlock,rest:0,sent:0,fresh:0,shot:null,hot:0,back:0,nap:0,calm:0,fitT:0,slick:1,x0:x,z0:z,ry0:ry,lamp:-1,m:new Float32Array(16)};
  o.m[15]=1;objs.push(o);return o}
const pr=new Float64Array(9);
function pose(o,jx=0,jz=0){
  const s=o.s*o.gr,sy=s*o.sy,m=o.m,h=o.d.h*o.s*o.sy/2;rotOf(o.q,pr);
  m[0]=pr[0]*s;m[1]=pr[3]*s;m[2]=pr[6]*s;m[4]=pr[1]*sy;m[5]=pr[4]*sy;m[6]=pr[7]*sy;m[8]=pr[2]*s;m[9]=pr[5]*s;m[10]=pr[8]*s;
  m[12]=o.x-pr[1]*h+jx;m[13]=o.y-pr[4]*h;m[14]=o.z-pr[7]*h+jz}
const face=(o,ry)=>{o.q[0]=o.q[2]=0;o.q[1]=Math.sin(ry/2);o.q[3]=Math.cos(ry/2)};

const turn=(k,x,z)=>k===0?[x,z]:k===1?[z,-x]:k===2?[-x,-z]:[-z,x];
/* The city is built in rings, from the edge to the middle, and each ring is shuffled for every match.
   R houses, C shops, D offices and flats, T skyscraper, S stadium, L petrol station, P park, F fairground, Z zoo, A airfield, K launch pad, Y container yard, M megatower */
const TYPES='RCDTSLPFZAKYM',RINGS=['RRRRRRRRRRRRRRRCCCCPPPYYLZAK','RRRRRCCCCCDDDDDPPLFF','DDDDDTTTTSPC','TTTM'];
let blockAt=[0,0],inBlock=-1,layout=[];
function buildCity(seed,foot){ // `foot`: leave room for a football pitch in the middle
  redress(sky.place||'city');rnd=seeded(seed);objs=[];loops=[];walkers=[];pets=[];fans=[];lampData.fill(255);
  const left=RINGS.map(s=>{const a=[...s];for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a});layout=[];
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    const type=left[Math.min(r,c,N-1-r,N-1-c)].pop();if(foot&&onPitch(c,r)){layout.push('G');blockData[(r*N+c)*4]=TYPES.indexOf('P');for(let i=0;i<8;i++)lampData[(r*N*8+c*8+i)*4]=0;continue}layout.push(type);blockData[(r*N+c)*4]=TYPES.indexOf(type);blockAt=[c,r];inBlock=r*N+c;block(type,(c+.5)*PITCH-HALF,(r+.5)*PITCH-HALF)}
  inBlock=-1;blockTex.needsUpdate=lampTex.needsUpdate=true;
  for(let i=1;i<N;i++)for(let j=1;j<N;j++){const x=i*PITCH-HALF,z=j*PITCH-HALF;for(const q of [6.9,-6.9])if(!foot||!clearOf(x+q,z+q))add('light',x+q,z+q)}
  if(foot)stands();
  for(let i=0;i<215;i++){const k=rnd()*4|0,[x,z]=turn(k,span(-HALF-8,HALF+8),span(HALF+9,LIMIT)),q=pick(['palm','palm','shade','shade','castle','bin','person','bush','boat']);
    add(q,x,z,q==='shade'?k*Math.PI/2+span(-.3,.3):span(0,TAU),q==='person'?pick(CLOTH):q==='bush'?pick(GREENS):pick(BRIGHT))}
  // traffic: every road is a closed loop with a U-turn at each end
  for(let a=0;a<2;a++)for(let i=0;i<=N;i++){
    const L={axis:a,c:i*PITCH-HALF,cars:[]},n=5+(rnd()*2|0);if(foot&&(a?Math.abs(L.c)<60:!L.c))continue;
    for(let j=0;j<n;j++){const k=i*2+a<N*2+1&&j===0&&(i+a)%3===1?'tanker':pick(['car','car','car','taxi','van','bus','car']);const o=add(k,0,0,0,k==='bus'?pick(BRIGHT):k==='van'?pick(BRIGHT):pick(PAINT));ride(o,L,(j+span(.1,.7))/n*LOOP,span(6,9))}
    L.cars.sort((p,q)=>p.s-q.s);loops.push(L)}
  total=objs.length;stock()}
function ride(o,L,s,max){L.cars.push(o.home=o.mv={o,L,s,v:0,max,len:o.d.w,dx:1,dz:0})}
// one instanced mesh per kind, with room for everything of that kind
const SPARE={gold:1,lizard:1,duck:44,meteor:16,ufo:1,loco:1,wagon:6,gift:56,hoop:1,elephant:6,giraffe:6,zebra:10,penguin:12,pinata:1,sweet:130}; // room for visitors that aren't part of the city
function stock(){
  for(const k in KIND){const d=KIND[k];if(d.mesh){scene.remove(d.mesh);d.mesh.dispose();d.mesh=null}d.list=[]}
  for(const o of objs){o.d.list.push(o);pose(o)}countBlocks()
  for(const k in KIND){const d=KIND[k],n=d.list.length+(SPARE[k]||0);if(!n)continue;
    const m=d.mesh=new THREE.InstancedMesh(d.geo,d.mat,n);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);d.geo.setAttribute('inst',new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));
    for(const b of [m.instanceMatrix,m.instanceColor,d.geo.attributes.inst])b.setUsage(THREE.DynamicDrawUsage);
    m.castShadow=m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}}
/* Copy only what the camera can see into the GPU buffers. Off-screen things cost nothing. */
function show(cx,cz,reach,d,ahead){
  const speck=d>105?d*.0042:0,ax=ahead?ahead.x:0,az=ahead?ahead.z:0,px_=camera.position.x,pz_=camera.position.z;
  let drawn=0;const sx=-SUN.x/SUN.y,sz=-SUN.z/SUN.y;
  for(const k in KIND){const d_=KIND[k],m=d_.mesh;if(!m)continue;let n=0;if(d_.big<speck){m.visible=false;continue}m.castShadow=d_.big>speck*2.2;const A=m.instanceMatrix.array,C=m.instanceColor.array,I=d_.geo.attributes.inst.array,pad=reach+d_.big,back=-d_.big-26;
    for(const o of d_.list){if(o.st===3)continue;const x=o.x-cx,z=o.z-cz;if(ahead&&(o.x-px_)*ax+(o.z-pz_)*az<back)continue;
      if(x*x+z*z>pad*pad){if(d_.h<4)continue;const h=d_.h*.5,u=x+sx*h,v=z+sz*h;if(u*u+v*v>pad*pad)continue} // its shadow may still reach the view
      A.set(o.m,n*16);C.set(o.c,n*3);I[n*3]=o.seed;I[n*3+1]=o.ph;I[n*3+2]=o.amp;n++}
    m.count=n;m.visible=n>0;drawn+=n;if(n){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=d_.geo.attributes.inst.needsUpdate=true}}
  return drawn}

function block(type,cx,cz){
  const at=(q,k,x,z,ry=0,c,s,sy)=>{const p=turn(q,x,z);return add(k,cx+p[0],cz+p[1],q*Math.PI/2+ry,c,s,sy)},tr=()=>pick(GREENS);
  for(let q=0;q<4;q++){
    const bus=rnd()<.16;
    for(const t of [-11,-8,-5,-2,1,4,7,10]){
      if(t===-8||t===4){at(q,'lamp',t,13.3,-Math.PI/2).lamp=(blockAt[1]*N*8+blockAt[0]*8+q*2+(t===4?1:0))*4;continue}
      if(bus&&(t===-2||t===1)){if(t===1)at(q,'stop',-.5,12.9);continue}
      if(t===-11||t===7){at(q,'tree',t,13,span(0,6),tr(),span(.85,1.1));continue}
      const k=pick(['bin','bench','hydrant','post','flowers','bush','bush','person','cone','flowers','bin']);
      at(q,k,t+span(-.5,.5),13.1,k==='person'?span(0,6):0,k==='person'?pick(CLOTH):k==='bush'?tr():pick(BRIGHT))}
    if(rnd()<.2){at(q,'barrier',-2.5,15.4);for(let i=0;i<5;i++)at(q,'cone',-1+i*1.5,15+(i%2)*.9)}
    else for(const t of [-6,0,6])if(rnd()<.42)at(q,rnd()<.15?'taxi':'car',t,15.1,rnd()<.5?0:Math.PI,pick(PAINT))}
  for(let i=0;i<5;i++){const o=add('person',cx,cz,0,pick(CLOTH),span(.92,1.08));walkers.push(o.home=o.mv={o,walk:1,cx,cz,s:span(0,96),dir:rnd()<.5?1:-1,off:span(11.5,12.3),v:span(1.2,2),yell:0})}
  if(type==='R'){
    for(const q of [0,2])for(const x of [-6.3,6.3])rnd()<.6?at(q,'house',x,5.9,0,pick(BRICKS)):at(q,'villa',x,5.9,0,pick(WALLS));
    for(const q of [0,2]){if(rnd()<.75)at(q,'car',0,7.8,Math.PI/2,pick(PAINT));for(const x of [-9.4,-3,3,9.4])at(q,'bush',x,10.1,span(0,3),tr());for(const x of [-7.6,-5,5,7.6])at(q,'fence',x,1.7)}
    for(const x of [-9,-3.5,3.5,9])add(rnd()<.5?'pine':'tree',cx+x,cz+span(-.4,.4),span(0,6),tr(),span(.85,1.1));
  }else if(type==='C'){
    const gap=rnd()*4|0;
    [[0,-5.4],[0,5.4],[2,-5.4],[2,5.4]].forEach(([q,x],i)=>{
      if(i!==gap){at(q,rnd()<.22?'donut':'shop',x,6.4,0,pick(BRICKS));return}
      at(q,'kiosk',x,5,0,pick(BRIGHT));for(const [a,b] of [[-3.3,8.5],[0,9],[3.3,8.5],[-3.6,4],[3.6,4]])at(q,'table',x+a,b,span(0,3),pick(BRIGHT));
      at(q,'person',x+1.7,8,span(0,6),pick(CLOTH));at(q,'person',x-1.7,7.2,span(0,6),pick(CLOTH))});
    for(const x of [-9.5,-7,-1,4,8.5]){const k=pick(['bin','cart','bin','flowers','person']);add(k,cx+x,cz,0,k==='person'?pick(CLOTH):pick(BRIGHT))}
  }else if(type==='D'){
    const gap=rnd()*4|0;
    [[0,-5.4],[0,5.4],[2,-5.4],[2,5.4]].forEach(([q,x],i)=>{
      if(i!==gap){const o=rnd()<.5;at(q,o?'office':'flats',x,5.4,0,pick(o?GLASSY:BRICKS),1,span(.8,1.2));return}
      rnd()<.5?at(q,'fountain',x,6,0):at(q,'kiosk',x,6,0,pick(BRIGHT));at(q,'cart',x+3.2,9.6,0,pick(BRIGHT));
      for(const [a,b] of [[-4,10],[-4.2,2],[4.2,2]])at(q,'tree',x+a,b,0,tr(),.9);
      for(const a of [-1.6,1.2])at(q,'bench',x+a,10.2);for(const b of [4,7])at(q,'person',x-4.2,b,span(0,6),pick(CLOTH))});
  }else if(type==='T'){
    add('tower',cx,cz,0,pick(GLASSY),1,span(.85,1.1));
    for(let q=0;q<4;q++){at(q,'tree',-9.6,9.6,0,tr());for(const x of [-6,-2,2,6])at(q,x*x>10?'flowers':'bench',x,9.8,0,pick(BRIGHT))}
  }else if(type==='S'){
    add('stadium',cx,cz);
    for(let q=0;q<4;q++){at(q,'cart',9.7,9.9,0,pick(BRIGHT));at(q,'person',8.3,10.3,1,pick(CLOTH));at(q,'person',10.4,8.2,2,pick(CLOTH));at(q,'person',7.6,9.6,4,pick(CLOTH))}
  }else if(type==='L'){
    const side=rnd()<.5?-6:6;add('station',cx-1.5,cz+side*1.05,0);add('tanker',cx+7.6,cz+side*1.1,Math.PI/2,'#ffffff');
    for(let i=0;i<7;i++)if(rnd()<.85)add(rnd()<.12?'van':rnd()<.12?'taxi':'car',cx-9+i*3,cz-side,Math.PI/2*(rnd()<.5?1:-1),pick(PAINT));
    add('ad',cx-5,cz,0,pick(BRIGHT));add('ad',cx+4,cz,0,pick(BRIGHT));for(let i=0;i<4;i++)add('cone',cx-1.5+i,cz);
  }else if(DISTRICTS[type])DISTRICTS[type](cx,cz,at);
  else{
    add('fountain',cx,cz);const used=[[0,0,6]];
    const spot=r=>{for(let i=0;i<30;i++){const x=span(-10,10),z=span(-10,10);if(used.every(u=>Math.hypot(u[0]-x,u[1]-z)>u[2]+r)){used.push([x,z,r]);return[cx+x,cz+z]}}};
    let p=spot(2.2);if(p)add('play',...p,span(0,6));p=spot(1.4);if(p)add('cart',...p,0,pick(BRIGHT));
    for(let i=0;i<13;i++)if(p=spot(1.2))add(rnd()<.35?'pine':'tree',...p,span(0,6),tr(),span(.85,1.25));
    for(let i=0;i<14;i++)if(p=spot(.6)){const k=pick(['bush','person','bench','flowers','person']);add(k,...p,span(0,6),k==='person'?pick(CLOTH):k==='bush'?tr():pick(BRIGHT))}
  }}

/* ───────── Clearing a block ───────── */
let blocks=[]; /* for each block: how much there was to eat, how much of it has gone, and whether that has been announced. Counted by the square root, so a block of one tower and forty small things still needs a proper sweep. */
const CLEAR=.8,size_=o=>Math.sqrt(o.d.pts);
function countBlocks(){blocks=layout.map(type=>({type,full:0,gone:0,worth:0,done:false}));for(const o of objs)if(o.blk>=0&&!o.home){blocks[o.blk].full+=size_(o);blocks[o.blk].worth+=o.d.pts}}
function goneFrom(o,h){ // `h` has just eaten this
  const b=blocks[o.blk];if(!b||o.home||o.up)return;o.up=1;b.gone+=size_(o);if(!h||b.done||b.gone<b.full*CLEAR)return;b.done=true;if(S.mode!=='play')return;cleared(h,b,o.blk)}
function backTo(o){const b=blocks[o.blk];if(!b||!o.up)return;o.up=0;b.gone-=size_(o);if(b.gone<b.full*.4)b.done=false}

/* ───────── Traffic ───────── */
const LANE=2,RUN=HALF+2,ARC=Math.PI*LANE,LOOP=4*RUN+2*ARC;
const STOPS=[];for(let j=1;j<=N;j++){const s=RUN+j*PITCH-HALF-10;STOPS.push(s,s+2*RUN+ARC)}
const signal=(p,a)=>{p=(p+(a?6.5:0))%13;return p<5.1?2:p<6.1?1:0}; // 2 green, 1 amber, 0 red
function drive(dt,t){
  U.uSig.value.set(signal(t,0),signal(t,1));
  for(const L of loops){
    const go=signal(t,L.axis)===2,n=L.cars.length;
    for(let i=0;i<n;i++){
      const c=L.cars[i],o=c.o,fast=o.k==='gold';let room=99;
      if(n>1&&!fast){const a=L.cars[(i+1)%n];if(a.o.k!=='gold')room=((a.s-c.s+LOOP)%LOOP)-(a.len+c.len)/2-1.6}
      if(!go&&!fast)for(const st of STOPS){const g=st-(c.s+c.len/2);if(g>-.6&&g<room)room=g}
      const want=room<.3?0:Math.min(c.max,room*1.3),was=c.v;
      c.v+=clamp(want-c.v,-26*dt,7*dt);c.s=(c.s+Math.max(0,c.v)*dt)%LOOP;o.amp+=((c.v<was-.02||c.v<.2?1:0)-o.amp)*Math.min(1,dt*9);
      let s=c.s,al,la,da,dl;
      if(s<2*RUN){al=-RUN+s;la=LANE;da=1;dl=0}
      else if((s-=2*RUN)<ARC){const p=s/LANE;al=RUN+LANE*Math.sin(p);la=LANE*Math.cos(p);da=Math.cos(p);dl=-Math.sin(p)}
      else if((s-=ARC)<2*RUN){al=RUN-s;la=-LANE;da=-1;dl=0}
      else{const p=(s-2*RUN)/LANE;al=-RUN-LANE*Math.sin(p);la=-LANE*Math.cos(p);da=-Math.cos(p);dl=Math.sin(p)}
      if(L.axis){o.x=L.c-la;o.z=al;c.dx=-dl;c.dz=da}else{o.x=al;o.z=L.c+la;c.dx=da;c.dz=dl}
      face(o,Math.atan2(-c.dz,c.dx));pose(o)}
    if(n>1&&L.cars.some((c,i)=>i&&c.s<L.cars[i-1].s))L.cars.sort((a,b)=>a.s-b.s)}}

/* ───────── People: stroll round the block, run for it when a hole comes close ───────── */
function stroll(dt,holes){
  for(const w of walkers){
    const o=w.o,e=w.off,len=8*e;let near=null,nd=1e9;
    for(const h of holes)if(h.alive){const d=Math.hypot(h.x-o.x,h.z-o.z)-h.r;if(d<nd){nd=d;near=h}}
    const side=Math.floor(w.s/(2*e))%4,u=w.s-side*2*e-e,dx=[1,0,-1,0][side],dz=[0,-1,0,1][side],scared=nd<6;
    if(scared){w.dir=(o.x-near.x)*dx+(o.z-near.z)*dz>0?1:-1;if(!w.yell&&near.me){w.yell=1;sfx.scream()}}else if(nd>14)w.yell=0;
    const v=scared?5.4:w.v;w.s=(w.s+w.dir*v*dt+len)%len;o.ph+=v*dt*(scared?3.1:3.6);o.amp=scared?1.2:.62;
    const p=turn(side,u,e);o.x=w.cx+p[0];o.z=w.cz+p[1];o.y=o.d.h*o.s*o.sy/2+(place.hop?Math.abs(Math.sin(o.ph*.32))*place.hop*(scared?2.2:1):Math.abs(Math.sin(o.ph))*(scared?.1:.025));w.dx=dx*w.dir;w.dz=dz*w.dir;face(o,Math.atan2(-w.dz,w.dx));pose(o)}}

// take something out of traffic or off the pavement, keeping its momentum
function unhook(o){const m=o.mv;if(!m)return;o.mv=null;
  if(m.walk){walkers.splice(walkers.indexOf(m),1);const v=o.amp>1?5:m.v;o.vx=(m.dx||0)*v;o.vz=(m.dz||0)*v;o.amp=1.2}
  else if(m.rail){o.vx=m.dx*6;o.vz=m.dz*6;if(PETS.includes(o.k))o.amp=1.2}
  else if(m.giant){o.vx=m.dx*2;o.vz=m.dz*2}
  else{m.L.cars.splice(m.L.cars.indexOf(m),1);o.vx=m.dx*m.v;o.vz=m.dz*m.v}}
// bring in a visitor, reusing one that has been and gone
function bring(k,x,z,ry=0,c='#ffffff',s=1){
  const d=KIND[k];let o=d.list.find(o=>o.extra&&o.st===3&&!o.held);
  if(!o){if(!d.mesh||d.list.length>=d.mesh.instanceMatrix.count)return null;o=add(k,x,z,ry,c,s);d.list.push(o)}
  Object.assign(o,{extra:1,fresh:1,st:0,x,z,y:d.h*s/2,s,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,hole:null,mv:null,paid:0,used:0,moved:0,fly:0,rest:S.t,shot:null,hot:0,gr:1,fitT:0,calm:0,slick:1,amp:0,ph:0});face(o,ry);pose(o);return o}
// put an eaten thing back where it started, once no hole is nearby
function regrow(o,t,holes){
  if(o.extra)return;const m=o.home;let s=0;
  if(m&&!m.walk){s=2*RUN+ARC*.5;for(const c of m.L.cars){const g=Math.abs(c.s-s);if(Math.min(g,LOOP-g)<c.len+m.len){o.back=t+1;return}}}
  else for(const h of holes)if(h.alive&&Math.hypot(h.x-o.x0,h.z-o.z0)<h.r+o.d.need+7){o.back=t+1.5;return}
  backTo(o);Object.assign(o,{x:o.x0,y:o.d.h*o.s*o.sy/2,z:o.z0,st:0,vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,hole:null,paid:0,used:0,moved:0,shot:null,gr:.04,fitT:0,slick:1,amp:0,mv:m});face(o,o.ry0);
  if(o.lamp>=0){lampData[o.lamp]=255;lampTex.needsUpdate=true}
  if(m){if(m.walk)walkers.push(m);else{m.s=s;m.v=0;m.L.cars.push(m);m.L.cars.sort((a,b)=>a.s-b.s)}}pose(o)}
