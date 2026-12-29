/* The big finish: a giant piñata that lands for the last seconds of a match and showers sweets whenever somebody hits it.
   Also the frenzy you go into for long chains. */
const FRENZY={at:[100,250,500,850,1300,1900,2600],secs:6,pay:1.5};   // how many in a row sets one off, how long it lasts, and what your meals are worth meanwhile
const PIN={hits:8,per:6,burst:46,speed:6.5,bonus:150};

/* ───────── Models ───────── */
const PAPER=['#ff4fa0','#ffd21f','#2fc7ff','#7be04b','#ff8a2b','#9b6bff'];
const frill=(w,h,d,x,y,z,c)=>part(new THREE.CylinderGeometry(.62,.76,1,4,1).rotateY(Math.PI/4).scale(w*.93,h,d*.93).translate(x,y+h/2,z),c,MT.plaster); // one layer of paper fringe, wider at the bottom
const layers=(n,w,h,d,x,y,z,from,lean=0)=>Array.from({length:n},(_,i)=>frill(w,h*1.12,d,x+lean*i,y+i*h,z,PAPER[(i+from)%6]));
const TREATS={
 sweet:{need:.6,pts:10,w:1.6,h:.8,dp:.8,one:'sweet',many:'sweets',m:()=>[part(new THREE.IcosahedronGeometry(.4,2).scale(1.15,1,1).translate(0,.4,0),W,MT.paint,1),part(new THREE.TorusGeometry(.36,.07,5,14).rotateY(Math.PI/2).translate(.12,.4,0),'#fff7ea',MT.paint),part(new THREE.TorusGeometry(.36,.07,5,14).rotateY(Math.PI/2).translate(-.14,.4,0),'#fff7ea',MT.paint),
   ...[1,-1].map(s=>part(new THREE.ConeGeometry(.36,.46,7).rotateZ(s*Math.PI/2).translate(s*.6,.4,0),W,MT.paint,1))]},
 pinata:{need:90,pts:0,w:9,h:12,dp:3.6,bw:5.4,bd:3,neck:.4,one:'piñata',many:'piñatas',m:()=>[
   ...[1.9,-1.9].flatMap(x=>[.8,-.8].flatMap(z=>layers(6,1.25,.68,1.2,x,0,z,(x>0?1:3)+(z>0?1:0)))),...layers(5,5.6,.68,3,0,4,0,0),...layers(5,1.7,.72,1.7,2.45,7,0,2,.2),...layers(3,3,.6,1.8,4.1,9.6,0,4),
   part(new THREE.CylinderGeometry(.5,.62,.5,4).rotateY(Math.PI/4).rotateZ(-Math.PI/2).scale(1,1.4,1.3).translate(5.75,10.3,0),'#fff3e0',MT.plaster),
   ...[1,-1].flatMap(s=>[part(new THREE.ConeGeometry(.36,1.5,8).scale(1,1,.6).rotateX(s*.25).translate(3.25,11.9,s*.55),'#ff4fa0',MT.plaster),ball(.42,4.35,10.95,s*.78,'#ffffff',MT.paint,0,2),ball(.23,4.6,11,s*1.02,'#141414',MT.paint,0,1),ball(.1,6.1,10.5,s*.3,'#7a3a52',MT.paint,0,1)]),
   ...Array.from({length:6},(_,i)=>part(new THREE.ConeGeometry(.42,.9,5).rotateZ(.7).translate(1.75+i*.2,7.8+i*.72,0),PAPER[(i*2+1)%6],MT.plaster)),
   ...Array.from({length:5},(_,i)=>part(new THREE.BoxGeometry(.16,2.1,.16).rotateZ(-.35).rotateX((i-2)*.16).translate(-3.15,6,(i-2)*.2),PAPER[i],MT.plaster)),
   part(new THREE.TorusGeometry(.42,.1,6,16).translate(-.2,7.75,0),'#d8c49a',MT.wood)]}};
for(const k in TREATS){KIND[k]=TREATS[k];forge(k)}

/* ───────── Piñata ───────── */
function pinata(){
  // on a crossing a short dash away
  let best=[0,0],b=1e9;for(let i=1;i<N;i++)for(let j=1;j<N;j++){const d=Math.abs(Math.hypot(i*PITCH-HALF-me.x,j*PITCH-HALF-me.z)-30-me.r);if(d<b){b=d;best=[i,j]}}
  const [i,j]=best,o=bring('pinata',i*PITCH-HALF,j*PITCH-HALF),n=(S.pins=(S.pins||0)+1);if(!o)return;const hp=PIN.hits+Math.round((folk().length-1)*2.5);
  S.pin={o,i,j,pi:i,pj:j,u:1,ry:0,hp,max:hp,fall:1.2,wob:0,ph:0};o.y=70;pose(o);ringAt(o.x,o.z,1.2,7,5);cast('ring',r2(o.x),r2(o.z),1.2,7,5);
  everyone(()=>{say(n>1?'Another one!':'Giant piñata!',['Boost into it or Spit at it for sweets','Boost into it or spit at it for sweets'],1.9);sfx.chime([784,988,1175,784,988,1568],'square',.08,.06)})}
function stepPin(dt){
  if(S.pinT>0&&(S.pinT-=dt)<=0)asif(focus(),()=>pinata());
  const P=S.pin;if(!P)return;const o=P.o;P.wob=Math.max(0,P.wob-dt*1.6);
  if(P.fall>0){P.fall-=dt;const u=Math.max(0,P.fall/1.2);o.y=o.d.h/2+66*u*u*(2-u);if(P.fall<=0){shock(o.x,o.z,17,12,3.2);dust(o.x,o.z,4,26,1.8);heard(o.x,o.z,90,()=>{sfx.thud(1);sfx.squeak();shake(1.4)})}pose(o);return}
  if(P.u>=1){const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[P.i+d[0],P.j+d[1]]).filter(q=>q[0]>=1&&q[1]>=1&&q[0]<N&&q[1]<N&&!(q[0]===P.pi&&q[1]===P.pj));P.pi=P.i;P.pj=P.j;[P.i,P.j]=pick2(opts);P.u=0}
  const v=PIN.speed*(S.freeze>0?.15:1)*(1-P.wob*.7),dx=P.i-P.pi,dz=P.j-P.pj;P.u=Math.min(1,P.u+v*dt/PITCH);let by=Math.atan2(-dz,dx)-P.ry;by=Math.atan2(Math.sin(by),Math.cos(by));P.ry+=by*Math.min(1,dt*5);
  const was=Math.floor(P.ph);P.ph+=dt*1.55;const hop=Math.sin((P.ph%1)*Math.PI);o.x=(P.pi+dx*P.u)*PITCH-HALF;o.z=(P.pj+dz*P.u)*PITCH-HALF;o.y=o.d.h/2+hop*2.1;if(Math.floor(P.ph)!==was){dust(o.x,o.z,2.5,5,.9);heard(o.x,o.z,55,()=>sfx.thud(.4))}
  tiltUp(o,P.ry,Math.cos((P.ph%1)*Math.PI)*.16+Math.sin(S.t*31)*.22*P.wob);pose(o);
  for(const h of holes){if(!h.alive||h.pinT>S.t||S.mode!=='play')continue;const D=dist(h,o);
    if(h.boosting&&D<h.r+3.4){h.pinT=S.t+.85;const k=(h.r>6?16:26)/(D||1);h.vx-=(o.x-h.x)*k;h.vz-=(o.z-h.z)*k;tell(h,()=>shake(.7));if(hitPin(h))return}
    else if(spinning(h)&&D<VORTEX.reach(h.r)+h.r*.5){h.pinT=S.t+.7;if(hitPin(h))return}}}
// steer about the upright, then lean over
function tiltUp(o,ry,lean){const h=ry/2,l=lean/2;o.q[0]=Math.sin(l)*Math.sin(h);o.q[1]=Math.cos(l)*Math.sin(h);o.q[2]=Math.sin(l)*Math.cos(h);o.q[3]=Math.cos(l)*Math.cos(h)}
function hitPin(h){ // true if that was the last one
  const P=S.pin;if(!P||P.fall>0)return false;const o=P.o;P.hp-=h.human?1:.5;P.wob=1;charge(h,VORTEX.perHit);for(const c of [pick2(PAPER),pick2(PAPER)])sparks(o.x,o.y,o.z,16,c,1.4);heard(o.x,o.z,80,()=>{sfx.bonk();sfx.squeak()});
  if(P.hp>0){spill(o,PIN.per);if(h.human){h.hits++;tell(h,()=>{pop('Whack!',o.x,o.z,1);buzz(40)})}return false}
  spill(o,PIN.burst);for(const c of PAPER)sparks(o.x,o.y+2,o.z,24,c,2.4);rubble(o.x,o.z,3,30,pick2(PAPER),1.2);o.st=3;S.pin=null;const n=PIN.bonus*(S.rush?2:1);h.score+=n;if(S.clock>8&&(S.pins||0)<3)S.pinT=1.3;
  everyone(()=>{say('Sweets!',me===h?`You burst it. +${n} points`:`${h.name} burst the piñata`,1.6);sfx.chime([1047,1319,1568,2093],'square',.06,.07)});heard(o.x,o.z,110,()=>{sfx.boom(.6);shake(1.6)});return true}
function spill(o,n){for(let i=0;i<n;i++){const q=bring('sweet',o.x,o.z,R1(0,TAU),pick2(PAPER),R1(.95,1.55));if(!q)return;q.c=colorOf(pick2(PAPER));const a=R1(0,TAU),v=R1(3,n>10?17:11);airborne(q,o.y+R1(-1,3),{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R1(6,17),wx:R1(-8,8),wy:R1(-8,8),wz:R1(-8,8)})}}

/* ───────── Frenzy ───────── */
function frenzy(h){
  h.frenzies++;h.frenzy=FRENZY.secs;h.magnet=Math.max(h.magnet,FRENZY.secs);h.turbo=Math.max(h.turbo,FRENZY.secs);h.boost=1;h.glow=3;for(const c of ['#ffd21f','#ff8a2b','#ffffff'])sparks(h.x,1,h.z,22,c,1.8);
  tell(h,()=>{slowmo(.25);say('Frenzy!','Grab everything you can',1.3);sfx.chime([523,659,784,1047,1319,1568],'square',.05,.08);shake(1.2);buzz(120)})}
// flames round the rim
function showFrenzy(dt){for(const h of holes)if(h.frenzy>0&&h.alive&&!unseen(h.x,h.z)){h.glow=Math.max(h.glow,1.6+Math.sin(S.t*18)*.6);
  for(let n=0;n<2;n++)if(Math.random()<dt*46){const a=R1(0,TAU);puff({kind:2,x:h.x+Math.cos(a)*h.r,y:.3,z:h.z+Math.sin(a)*h.r,vx:h.vx*.4,vz:h.vz*.4,vy:R1(3,7),s0:.5+h.r*.16,s1:.1,a:.9,c:pick2([[7,3.4,.4],[6,1.5,.2],[8,6,1.6]]),life:R1(.35,.7)})}}}
