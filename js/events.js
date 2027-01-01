/* The big city's own surprises: a stampede out of the zoo, a Ferris wheel on the loose and a rocket about to leave.
   Also what you get for clearing a whole block, and for the first time you ever eat each landmark. */
Object.assign(sfx,{
  trumpet(p=1){if(!ac||!every('trumpet',.8))return;const f=R1(.9,1.15);tone(290*f,560*f,.16,'sawtooth',.1*p,0,.03);tone(560*f,610*f,.4,'sawtooth',.1*p,.15,.03);tone(610*f,330*f,.3,'sawtooth',.08*p,.55,.03)},
  hooves(p=1){if(!ac||!every('hooves',.13))return;hiss('lowpass',420,120,1,.09,.26*p);tone(78,44,.08,'sine',.16*p)},
  creak(p=1){if(!ac||!every('creak',.7))return;tone(R1(210,260),R1(300,380),.5,'sawtooth',.03*p,0,.1);hiss('bandpass',700,1400,9,.5,.1*p,0,.1)},
  thrust(p=1){if(!ac||!every('thrust',.2))return;hiss('lowpass',900,300,.5,.4,.5*p,0,.05);tone(52,46,.36,'sine',.3*p,0,.05)}});
for(const k of ['trumpet','hooves','creak','thrust']){const f=sfx[k];sfx[k]=(...a)=>{if(!sink)return f(...a);const h=sink.hush??={},t=performance.now();if(t-(h[k]||0)<80)return;h[k]=t;sink.push(['sfx',k,...a.map(r2)])}}

/* ───────── Stampede ───────── */
// who runs, how far behind the leader, and how far to one side of the middle of the road
const HERD=[['elephant',0,-1.9],['zebra',1.2,2.7],['zebra',4,.6],['giraffe',5.6,3.3],['elephant',7.4,-2.9],['zebra',8.2,.9],['zebra',10,3],['giraffe',12,-.8],['zebra',13.2,1.8],['penguin',15,-2.6],['penguin',15.8,0],['penguin',16.2,2.4],['penguin',17.8,-1.3],['penguin',18.4,1.2],['penguin',20,-.2]];
function stampede(){
  const L=loops.slice().sort((a,b)=>{const f=q=>Math.abs((q.axis?me.x:me.z)-q.c);return f(a)-f(b)})[0],al=L.axis?me.z:me.x,dir=al>0?-1:1,list=[];
  for(const [k,back,side] of HERD){const o=bring(k,0,-300);if(!o)continue;o.mv={rail:1,dx:L.axis?0:dir,dz:L.axis?dir:0,back,side,v:R1(.97,1.03)};o.amp=1.2;list.push(o)}if(!list.length)return;
  S.herd={L,dir,s:Math.max(-HALF-12,al*dir-82),list,t:0,dx:L.axis?0:dir,dz:L.axis?dir:0};everyone(()=>{say('Stampede!',`${list.length} animals are loose. Get in their way.`,2.2);sfx.trumpet()})}
function stepHerd(dt){
  const T=S.herd;if(!T)return;T.t+=dt;const v=S.freeze>0?3:11.5;T.s+=v*dt;let left=0;
  for(const o of T.list){const m=o.mv;if(o.st!==0||!m)continue;const p=T.s*1-m.back+Math.sin(S.t*.8+m.back)*.5;if(p>HALF+13-m.back*.2){o.mv=null;o.amp=0;o.moved=1;o.rest=S.t+12;continue}left++; // safe on the beach, and still edible
    o.gr=clamp(T.t*2-m.back*.06,.1,1);const a=p*T.dir,c=T.L.c+m.side+Math.sin(S.t*1.3+m.back*2)*.4;if(T.L.axis){o.x=c;o.z=a}else{o.x=a;o.z=c}
    o.ph=(p*(o.k==='penguin'?2.6:1.15)+m.back)%TAU;o.y=o.d.h/2+Math.abs(Math.sin(o.ph))*(o.k==='penguin'?.22:.16);face(o,Math.atan2(-m.dz,m.dx)+Math.sin(S.t*2+m.back)*.07);pose(o)}
  if(!left){S.herd=null;return}
  for(const e of T.list){if(e.k!=='elephant'||e.st!==0||!e.mv)continue;const fx=e.x+T.dx*2.2,fz=e.z+T.dz*2.2;
    for(const o of objs)if(o.st===0&&o.gr===1&&o.d.need<2.9&&!o.mv?.rail&&Math.abs(o.x-fx)<2.6&&Math.abs(o.z-fz)<2.6&&loose.length<132){loosen(o);if(o.st!==1)continue;const side=(T.L.axis?o.x-fx:o.z-fz)>=0?1:-1,w=side*R1(5,9),q=R1(7,12)/(1+o.d.need*.15);o.vx=T.dx*q+(T.L.axis?w:0);o.vz=T.dz*q+(T.L.axis?0:w);o.vy=R1(4,8);o.wx=R1(-5,5);o.wz=R1(-5,5);if(o.d.need>1)heard(o.x,o.z,50,()=>sfx.metal())}}}
function showHerd(dt){
  const T=S.herd;if(!T)return;const f=T.list.find(o=>o.st===0);if(!f)return;const near=clamp(1.25-dist(f,seat)/52,0,1);if(near<=0)return;sfx.hooves(near);S.shake=Math.max(S.shake,near*.3);if(near>.3&&Math.random()<dt*.8)sfx.trumpet(near);
  if(Math.random()<dt*26){const o=pick2(T.list);if(o.st===0)puff({x:o.x-T.dx,y:.3,z:o.z-T.dz,vx:R1(-1,1),vy:1.4,vz:R1(-1,1),s0:.6,s1:2.6,a:.32,c:[.5,.44,.36],life:1})}}

/* ───────── Runaway Ferris wheel ───────── */
const HOOP={need:8.2,least:3,secs:34,speed:12.5,R:7.4};
function hoop(){
  const w=objs.find(o=>o.k==='wheel'&&o.st===0&&o.gr===1);let best=[0,0],b=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.abs(Math.hypot(i*PITCH-HALF-me.x,j*PITCH-HALF-me.z)-72);if(d<b){b=d;best=[i,j]}}
  const [i,j]=best,o=bring('hoop',i*PITCH-HALF,j*PITCH-HALF);if(!o)return;KIND.hoop.need=HOOP.need;o.mv={rail:1,dx:1,dz:0};S.hoop={o,i,j,pi:i,pj:j,u:1,ry:0,t:HOOP.secs,wob:0,v:0};
  everyone(()=>{say('Runaway Ferris wheel!',['Hit it with Spit to knock bits off, then swallow it','Spit at it to knock bits off, then swallow it'],2.4);sfx.creak();sfx.horn(.5)})}
function stepHoop(dt){
  const b=S.hoop;if(!b)return;const o=b.o;if(o.st!==0||!o.mv){S.hoop=null;return}const q_=closest(o);b.t-=dt;b.wob=Math.max(0,b.wob-dt);
  if(b.u>=1){const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[b.i+d[0],b.j+d[1]]).filter(q=>q[0]>=0&&q[1]>=0&&q[0]<=N&&q[1]<=N&&!(q[0]===b.pi&&q[1]===b.pj)),far=q=>Math.hypot(q[0]*PITCH-HALF-q_.x,q[1]*PITCH-HALF-q_.z),on=opts.find(q=>q[0]-b.i===b.i-b.pi&&q[1]-b.j===b.j-b.pj);
    const to=on&&Math.random()<.45?on:Math.random()<.6?opts.sort((p,q)=>far(p)-far(q))[0]:pick2(opts);b.pi=b.i;b.pj=b.j;[b.i,b.j]=to;b.u=0}
  const dx=b.i-b.pi,dz=b.j-b.pj;let by=Math.atan2(-dz,dx)-b.ry;by=Math.atan2(Math.sin(by),Math.cos(by));const want=HOOP.speed*(S.freeze>0?.2:1)*(1-.5*Math.min(1,Math.abs(by)))*(b.wob>0?.35:1)*clamp(b.t/3,.25,1);b.v+=(want-b.v)*Math.min(1,dt*2.5);
  b.u+=b.v*dt/PITCH;b.ry+=by*Math.min(1,dt*3.2);const u=Math.min(1,b.u);o.x=(b.pi+dx*u)*PITCH-HALF;o.z=(b.pj+dz*u)*PITCH-HALF;o.mv.dx=dx;o.mv.dz=dz;o.ph-=b.v*dt/HOOP.R;o.y=o.d.h/2;
  const lean=clamp(by*.3,-.4,.4)+Math.sin(S.t*19)*.13*b.wob+(b.t<3?Math.sin(S.t*6)*.07*(3-b.t):0),h=b.ry/2,l=lean/2;o.q[0]=Math.sin(l)*Math.cos(h);o.q[1]=Math.cos(l)*Math.sin(h);o.q[2]=-Math.sin(l)*Math.sin(h);o.q[3]=Math.cos(l)*Math.cos(h);pose(o); // steer about the upright, then lean into the turn
  const fx=o.x+dx*2.5,fz=o.z+dz*2.5;for(const q of objs)if(q.st===0&&q.gr===1&&q!==o&&q.d.need<3.4&&!q.mv?.rail&&Math.abs(q.x-fx)<3.2&&Math.abs(q.z-fz)<3.2&&loose.length<130){loosen(q);if(q.st!==1)continue;q.vx=dx*R1(7,13)+(dz?R1(-6,6):0);q.vz=dz*R1(7,13)+(dx?R1(-6,6):0);q.vy=R1(5,10);q.wx=R1(-6,6);q.wz=R1(-6,6);heard(q.x,q.z,55,()=>sfx.metal())}
  if(b.t<=0){o.mv=null;o.st=1;o.moved=1;o.calm=0;o.vx=dx*4+(dz?3:0);o.vz=dz*4+(dx?3:0);o.vy=0;o.wx=dx*1.6;o.wz=dz*1.6;loose.push(o);S.hoop=null;everyone(()=>say('It is falling over!','Someone clear that up',1.4))}}
function showHoop(){const o=S.hoop?.o;if(!o||o.st!==0)return;const near=clamp(1.25-dist(o,seat)/55,0,1);if(near>0){sfx.creak(near);sfx.chug(near*.8);S.shake=Math.max(S.shake,near*.25)}}
function hurtHoop(h,o){
  const d=KIND.hoop,b=S.hoop;d.need=Math.max(HOOP.least,d.need-.9-o.d.need*.35);b.wob=1.1;sparks(o.x,Math.max(2,o.y),o.z,34,'#ffd21f',1.4);heard(o.x,o.z,80,()=>{sfx.metal();sfx.bonk();shake(.5)});charge(h,VORTEX.perHit);if(!h.human)return;h.hits++;
  const fits=d.need<h.r*FIT;tell(h,()=>{pop(fits?'It fits!':'Good hit',b.o.x,b.o.z,1);buzz(40);if(fits)say('It fits now!','Swallow the wheel',1.4)})}

/* ───────── Rocket launch ───────── */
function launch(){
  const o=objs.find(o=>o.k==='rocket'&&o.st===0&&o.gr===1&&!o.fly);if(!o){meteors();return}
  S.launch={o,t:14,go:0,v:0,beep:9};everyone(()=>{say('Rocket launch!','14 seconds to eat it before it goes',2.4);sfx.warn();sfx.chime([392,392,392,523],'square',.18,.06)})}
function stepLaunch(dt){
  const L=S.launch;if(!L)return;const o=L.o;if(o.st!==0){S.launch=null;o.fly=0;return}L.t-=dt;
  if(!L.go){const c=Math.ceil(L.t);if(c<=5&&c<L.beep&&c>0){L.beep=c;everyone(()=>{sfx.beep(c===1?880:520)});heard(o.x,o.z,75,()=>say(String(c),'to lift-off',.7))}
    if(L.t<=0){L.go=1;o.fly=1;if(o.shook){o.shook=0;pose(o)}shock(o.x,o.z,26,15,3.6,o);dust(o.x,o.z,5,60,2.4,'#e8e4dc');everyone(()=>say('Lift-off!','',1.2));heard(o.x,o.z,170,d=>{sfx.boom(clamp(1.3-d/150,.2,1.1));shake(clamp(2-d/60,.2,1.8))})}return}
  L.v+=dt*(3+L.v*.55);o.y+=L.v*dt;pose(o);
  if(o.y>120){for(const c of ['#ff5fa2','#ffd21f','#2fc7ff','#7be04b'])sparks(o.x+R1(-6,6),34,o.z+R1(-6,6),26,c,2.4);heard(o.x,o.z,120,()=>sfx.boom(.5));o.fly=0;o.st=3;goneFrom(o);o.back=S.t+REGROW[0];S.launch=null}}
function showLaunch(dt){
  const L=S.launch;if(!L)return;const o=L.o,b=o.y-o.d.h/2,near=clamp(1.3-dist(o,seat)/95,0,1);
  if(!L.go){if(Math.random()<dt*14)puff({x:o.x+R1(-2,2),y:R1(.3,2),z:o.z+R1(-2,2),vx:R1(-2,2),vz:R1(-2,2),vy:.8,s0:.8,s1:3.5,a:.4,c:[.8,.8,.82],life:1.5});return}
  if(near>0){sfx.thrust(near);S.shake=Math.max(S.shake,near*.7)}if(b>70)return;
  for(let i=0;i<3;i++)puff({kind:2,x:o.x+R1(-.7,.7),y:b+R1(-1,.6),z:o.z+R1(-.7,.7),vy:-R1(14,26),s0:R1(2,3),s1:R1(.6,1.4),a:1,c:Math.random()<.5?[9,5,1.6]:[8,2.4,.3],life:R1(.2,.45)});
  if(Math.random()<dt*50){const a=R1(0,TAU);puff({x:o.x+Math.cos(a)*2,y:Math.max(.5,b*.3),z:o.z+Math.sin(a)*2,vx:Math.cos(a)*R1(6,14),vz:Math.sin(a)*R1(6,14),vy:R1(.5,3),s0:2,s1:R1(6,10),a:.6,c:[.78,.77,.76],life:R1(1.4,2.6)})}}

/* ───────── Landmarks: a line for each, and a star the first time you ever eat one ───────── */
const LANDMARKS={wheel:['Ferris wheel','Round and round and down'],bigtop:['Circus tent','The show is over'],carousel:['Merry-go-round','No refunds'],jet:['Jet','Cleared for landing'],ctower:['Control tower','Nobody is in control now'],rocket:['Rocket','Houston, there is no rocket'],
  crane:['Dockside crane','That is one way to unload'],stadium:['Stadium','Full time'],lizard:['Giant lizard','Tastes like chicken'],megatower:['Megatower','Eighty floors in one bite']};
const seenSights=()=>store.get('sights','').split(',').filter(k=>own(LANDMARKS,k));
function sight(k){if(sink){sink.push(['sight',k]);return}
  const l=seenSights(),[name,line_]=place.sights?.[k]||LANDMARKS[k],fresh=!l.includes(k)&&!S.dare;if(!fresh){if(k!=='lizard'&&k!=='carousel')say(`${name}!`,line_,1.3);return}
  l.push(k);store.set('sights',l.join());store.set('stars',stars()+1);S.gained++;say(`${name}!`,`New landmark, ${l.length} of ${Object.keys(LANDMARKS).length}. One star.`,2);sfx.chime([659,784,988,1319,1568],'triangle',.08,.12)}
// called whenever something has been paid for
function trophy(h,o,pts){
  if(o.k==='rocket'&&S.launch&&!S.launch.go){const n=300*(S.rush?2:1);h.score+=n;h.turbo=Math.max(h.turbo,10);h.boost=1;everyone(()=>{if(me===h){pop(`Launch cancelled! +${n}`,h.x,h.z,1)}else say('Launch cancelled',`${h.name} ate the rocket`,1.6)})}
  if(o.k==='hoop')everyone(()=>me===h?say('You ate the runaway wheel!',`+${pts} points`,1.8):say(`${h.name} ate the wheel`,'',1.4));
  if(!own(LANDMARKS,o.k))return;sparks(h.x,1.5,h.z,46,'#ffd24a',1.6);if(h.human)tell(h,()=>{sight(o.k);sfx.chime([523,784,1047],'triangle',.06,.09)});else if(o.k==='megatower')everyone(()=>say(`${h.name} ate the ${o.d.one}`,'',1.6))}

/* ───────── Clearing a block ───────── */
const BLOCKS={R:'Houses',C:'Shops',D:'Offices',T:'Skyscraper',S:'Stadium',L:'Petrol station',P:'Park',F:'Fairground',Z:'Zoo',A:'Airfield',K:'Launch pad',Y:'Container yard',M:'Megatower'};
function cleared(h,b,i){
  const x=(i%N+.5)*PITCH-HALF,z=((i/N|0)+.5)*PITCH-HALF,n=Math.round((30+b.worth*.3)*(S.rush?2:1));h.clears++;if(S.kind!=='solo')h.score+=n;charge(h,.25);
  for(const [a,c] of [[-12,-12],[12,-12],[12,12],[-12,12]])sparks(x+a,1,z+c,16,h.color,1.7);
  if(!h.human){if(Math.random()<.5)talk(h,pick2(['All gone','Spotless','Next!','Nothing left here']),1.6);return}
  tell(h,()=>{say(`${place.blocks?.[b.type]||BLOCKS[b.type]} cleared!`,S.kind==='solo'?`${h.clears} of ${N*N} blocks`:`+${num(n)} points`,1.5);sfx.chime([523,659,784,1047,784,1047],'square',.07,.06);buzz(50)})}
