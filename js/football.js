/* Hole ball: four against four, one giant ball and two bottomless goals. The red team guards the red hole and scores in the blue one.
   The pitch takes the place of the middle eight blocks. The browser running the match moves the ball; everyone else is told where it is. */
const FOOT={secs:150,R:4.2,x:73,z:33,cut:12,pit:9.6,inset:11.5,  // seconds, ball radius, half the pitch, corner cut off, goal radius, how far in from the end it sits
  start:4,cap:6,view:50,gap:1.55,mates:.45,                    // sizes you begin at and stop at, the least the camera steps back, how much wider you must be to swallow someone (so it takes Mega or a shrink ray), and how good your own team is
  drag:.3,top:48,bounce:.86,help:.6,                         // how fast the ball slows, its top speed, how lively the boards are, how much a push is bent towards the goal
  picks:[0,5,6],wait:2,snack:1.1,goal:400,assist:200,save:100};
const FORM=[[17,0],[31,13],[31,-13],[50,0],[42,22],[42,-22],[25,6],[25,-6]]; // where each team lines up, measured back from halfway
const twoTeams=k=>k==='teams'||k==='ball';
const FOOT_GOALS=[
  {t:'Score 2 goals',n:2,v:m=>m.scored},{t:'Set up a goal',n:1,v:m=>m.assists},{t:'Make 2 saves',n:2,v:m=>m.saves},{t:'Hit the ball with 5 shots',n:5,v:m=>m.boots},
  {t:'Swallow a rival',n:1,v:m=>m.holes},{t:'Reach size 7',n:7,v:m=>m.lv+1},{t:'Snatch 3 hats',n:3,v:m=>m.snatched},{t:'Grab 3 power-ups',n:3,v:m=>m.powers},{t:'Use your vortex twice',n:2,v:m=>m.vors}];

/* ───────── The pitch ───────── */
let fans=[];
const PITCH_KINDS={
  football:{need:99,pts:0,w:8.4,h:8.4,dp:8.4,one:'ball',many:'balls',m:()=>[part(new THREE.IcosahedronGeometry(FOOT.R,11).translate(0,FOOT.R,0),W,MT.football,1)]},
  hoard:{need:99,pts:0,w:6.1,h:1.35,dp:.5,one:'board',many:'boards',m:()=>[box(6.08,1.05,.24,0,.18,0,W,MT.paint,1),box(6.08,.14,.32,0,1.2,0,'#f4f4f2',MT.paint),...[-2.4,2.4].map(x=>box(.26,.3,.62,x,0,0,'#2b2f38',MT.metal))]},
  mast:{need:99,pts:0,w:3,h:15,dp:3,bw:.8,bd:.8,one:'floodlight',many:'floodlights',m:()=>[cyl(.2,.42,12.6,0,0,0,'#9aa1ab',MT.metal),cyl(.8,.95,.5,0,0,0,'#5b6069',MT.plaster),box(5,2.5,.3,0,12.2,0,'#3a3f49',MT.metal),
    ...[-1.75,-.6,.6,1.75].flatMap(x=>[12.95,14.1].map(y=>part(new THREE.CylinderGeometry(.42,.42,.16,14).rotateX(Math.PI/2).translate(x,y,.22),'#fff6dc',MT.lamp)))]}};
for(const k in PITCH_KINDS){KIND[k]=PITCH_KINDS[k];forge(k)}
Object.assign(SPARE,{football:2});for(const k in PITCH_KINDS)NO_SPIT.add(k);
const onPitch=(c,r)=>c>1&&c<6&&r>2&&r<5;                          // the blocks that make way for it
const clearOf=(x,z)=>Math.abs(x)<FOOT.x+3&&Math.abs(z)<FOOT.z+3;   // nothing else may stand here
// boards, floodlights and a crowd. Part of the city, so every screen builds the same
function stands(){
  const X=FOOT.x+1.3,Z=FOOT.z+1.3,c=FOOT.cut,run=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/6.05),nx=(z1-z0)/L,nz=-(x1-x0)/L;for(let i=0;i<n;i++){const u=(i+.5)/n,off=i%2*.05,x=lerp(x0,x1,u);add('hoard',x+nx*off,lerp(z0,z1,u)+nz*off,Math.atan2(-(z1-z0),x1-x0),i%3===1?'#ffd21f':x<0?TEAMS[1].c:TEAMS[2].c)}};
  run(c-X,-Z,X-c,-Z);run(X-c,-Z,X,c-Z);run(X,c-Z,X,Z-c);run(X,Z-c,X-c,Z);run(X-c,Z,c-X,Z);run(c-X,Z,-X,Z-c);run(-X,Z-c,-X,c-Z);run(-X,c-Z,c-X,-Z);
  for(const a of [1,-1])for(const b of [1,-1])add('mast',a*(X-2.5),b*(Z-2.5),Math.atan2(a,b)+Math.PI);
  const fan=(x,z,ry)=>{const o=add('person',x+span(-.5,.5),z+span(-.3,.3),ry+span(-.3,.3),rnd()<.75?pick(TEAMS[x<0?1:2].shades):pick(CLOTH),span(.92,1.1));fans.push(o)};
  for(let x=-58;x<=58;x+=2.7)for(const s of [1,-1])fan(x,s*(Z+1.35),s*Math.PI/2);for(let z=-19;z<=19;z+=2.7)for(const s of [1,-1])fan(s*(X+1.35),z,s>0?Math.PI:0)}
const pitAt=t=>S.pits[t-1];                                       // the goal this team guards
function layPitch(on){
  for(const p of S.pits){scene.remove(p.g);p.g.traverse(m=>m.material?.dispose())}
  Object.assign(S,{pits:[],balls:[],tally:[0,0,0],cheer:0,snack:.4,jobT:0,extra:0});U.uPitch.value.set(on?FOOT.x:0,FOOT.z);if(!on)return;
  for(const t of [1,2]){
    const g=new THREE.Group(),shaft=new THREE.Mesh(shaftGeo,shaftMat(0)),pit=new THREE.Mesh(pitGeo,shaftMat(1)),rim=new THREE.Mesh(rimGeo,rimMat(TEAMS[t].c));rim.position.y=.045;for(const m of [shaft,pit])m.material.uniforms.uK.value=t; // lava for red, water for blue
    g.add(shaft,pit,rim);g.position.set((t*2-3)*(FOOT.x-FOOT.inset),0,0);scene.add(g);S.pits.push({t,x:g.position.x,z:0,r:FOOT.pit,flash:0,g,shaft,pit,rim})}
  showPitch(0)}

/* ───────── The ball ───────── */
const inPlay=b=>!b.sink&&!(b.wait>0)&&b.o.st===0,liveBalls=()=>S.balls.filter(inPlay),stopped=()=>S.pits.length&&!S.balls.some(inPlay); // the clock waits while there is no ball
const ballFor=h=>{let b=null,d=1e9;for(const q of S.balls)if(inPlay(q)){const e=dist(q.o,h)-(q.gold?12:0);if(e<d){d=e;b=q}}return b};
function newBall(gold,drop_=1){const o=bring('football',0,0,0,gold?'#ffc21a':sky.place==='candy'?'#ff9ccb':'#ffffff',gold?.84:1);if(!o)return null;const b={o,gold:!!gold,wait:0,sink:null,by:[],still:0,thudT:0,saveT:0,ax:0,az:0};S.balls.push(b);if(drop_)dropBall(b);else{o.y=FOOT.R*o.s;pose(o)}return b}
function dropBall(b){ // out of the sky, near the middle
  const o=b.o,H=44,v=9,T=(Math.sqrt(v*v+2*GRAV*H)-v)/GRAV,x=S.dare?R1(-22,6):b.gold?R1(-6,6):0,z=S.dare||b.gold?R1(-16,16):0;
  Object.assign(o,{st:0,held:0,x,z,y:H+FOOT.R*o.s,vx:0,vy:-v,vz:0,gr:1});Object.assign(b,{wait:0,sink:null,by:[],still:0});pose(o);ringAt(x,z,T,FOOT.R,6);cast('ring',r2(x),r2(z),r2(T),FOOT.R,6)}
function goldBall(){if(S.balls.some(b=>b.gold))return;if(newBall(1))everyone(()=>{say('Golden ball!','It counts as two goals',2);sfx.chime([784,988,1175,1568,1976],'square',.08,.05)})}
// is it on its way in?
const heading=(o,p)=>{const dx=p.x-o.x,dz=p.z-o.z,v=Math.hypot(o.vx,o.vz);if(v<8)return false;const a=(o.vx*dx+o.vz*dz)/v;return a>0&&a<46&&a/v<2.2&&Math.sqrt(Math.max(0,dx*dx+dz*dz-a*a))<p.r};
function touched(b,h,was){ // `was`: the ball was heading into their own goal a moment ago
  const l=b.by;if(l[0]?.h===h)l[0].t=S.t;else{l.unshift({h,t:S.t});l.length=Math.min(l.length,5)}
  if(was&&S.t>b.saveT&&l.some(q=>q.h.team!==h.team&&S.t-q.t<8)&&!heading(b.o,pitAt(h.team))){b.saveT=S.t+2;h.saves++;h.score+=FOOT.save;tell(h,()=>{pop('Saved!',h.x,h.z,1);sfx.chime([659,988],'square',.06,.06)});if(!h.human)talk(h,pick2(['Not today','Nope!','Denied!']),1.5)}}
function bump(b,h){
  const o=b.o,R=FOOT.R*o.s;if(!h.alive||h.r<.6||o.y>R+2.8)return;let nx=o.x-h.x,nz=o.z-h.z;const D=Math.hypot(nx,nz)||.01,gap=h.r*.55+R*.8;if(D>=gap)return;nx/=D;nz/=D;
  const was=heading(o,pitAt(h.team));o.x=h.x+nx*gap;o.z=h.z+nz*gap;
  if(spinning(h)){o.vx+=(h.vx-o.vx)*.35;o.vz+=(h.vz-o.vz)*.35;touched(b,h,was);return} // a vortex holds on to it
  const G=pitAt(3-h.team),gx=G.x-o.x,gz=G.z-o.z,gd=Math.hypot(gx,gz)||1;if((nx*gx+nz*gz)/gd>.15){nx+=gx/gd*FOOT.help;nz+=gz/gd*FOOT.help;const l=Math.hypot(nx,nz);nx/=l;nz/=l}
  const vn=(o.vx-h.vx)*nx+(o.vz-h.vz)*nz;if(vn<0){const hard=h.boosting&&vn<-9,k=-vn*(hard?1.7:1.2)+(h.mega>0?4:0);o.vx+=nx*k;o.vz+=nz*k;
    if(hard)o.vy=Math.max(o.vy,R1(3,7));if(vn<-6&&S.t>b.thudT){b.thudT=S.t+.18;const p=clamp(-vn/26,.25,1);h.bite=Math.max(h.bite,p*.7);dust(o.x-nx*R*.6,o.z-nz*R*.6,1.4,4+8*p,.8+p*.5);heard(o.x,o.z,85,()=>{sfx.kick(p);if(me===h)shake(p*.6)})}}
  touched(b,h,was)}
// hit by something that was spat
function knockBall(b,h,o){
  const q=b.o,was=heading(q,pitAt(h.team)),v=Math.hypot(o.vx,o.vz)||1,k=10+Math.min(o.d.need,3)*4+h.r*1.2;q.vx+=o.vx/v*k;q.vz+=o.vz/v*k;q.vy=Math.max(q.vy,4+Math.min(o.d.need,3));h.boots++;charge(h,VORTEX.perHit);touched(b,h,was);
  sparks(q.x,q.y,q.z,18,'#ffffff',1.1);heard(q.x,q.z,80,()=>{sfx.kick(1);sfx.bonk()});tell(h,()=>{pop('Good shot',q.x,q.z,1);buzz(30)})}
function blowBalls(x,z,R,pow){for(const b of S.balls)if(inPlay(b)){const dx=b.o.x-x,dz=b.o.z-z,d=Math.hypot(dx,dz)||1,f=1-d/(R+FOOT.R);if(f<=0)continue;b.o.vx+=dx/d*pow*f*1.5;b.o.vz+=dz/d*pow*f*1.5;b.o.vy+=pow*f*.6}}
function rollBall(b,dt){
  const o=b.o,R=FOOT.R*o.s;
  if(b.wait>0){if((b.wait-=dt)<=0)dropBall(b);return}
  if(b.sink){const p=b.sink,k=Math.min(1,dt*4);o.vy-=Math.max(GRAV,24)*dt;o.y+=o.vy*dt;o.x+=(p.x-o.x)*k;o.z+=(p.z-o.z)*k;o.vx*=1-k*.4;o.vz*=1-k*.4;turnBall(o,R,dt);pose(o);
    if(o.y<-24){o.st=3;b.sink=null;if(b.gold)S.balls.splice(S.balls.indexOf(b),1);else{o.held=1;b.wait=S.dare?.4:FOOT.wait}}return}
  for(const h of holes){if(!h.alive)continue;const w=spinning(h),m=h.magnet>0;if(!w&&!m)continue;const dx=h.x-o.x,dz=h.z-o.z,D=Math.hypot(dx,dz)||1,reach=w?VORTEX.reach(h.r)+h.r+R:h.r*1.7+14;if(D>reach)continue;const f=(w?26+36*(1-D/reach):17)*dt;o.vx+=(dx/D-(w?dz/D*.45:0))*f;o.vz+=(dz/D+(w?dx/D*.45:0))*f}
  const e=Math.exp(-(o.y>R+.4?.12:FOOT.drag)*dt);o.vx*=e;o.vz*=e;const v=Math.hypot(o.vx,o.vz);if(v>FOOT.top){o.vx*=FOOT.top/v;o.vz*=FOOT.top/v}
  for(let s=0;s<2;s++){const h_=dt/2;o.vy-=GRAV*h_;o.x+=o.vx*h_;o.y+=o.vy*h_;o.z+=o.vz*h_;
    for(const h of holes)bump(b,h);boards(b,o,R);
    if(o.y<R){o.y=R;if(o.vy<-4){const p=clamp(-o.vy/26,.15,1);dust(o.x,o.z,R*.5,14*p,.7+p);heard(o.x,o.z,80,()=>{sfx.thud(p);shake(p*.5)});o.vy*=-.5}else o.vy=0}}
  for(const p of S.pits){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||.01;if(o.y>R+1.4||d>p.r+.5)continue;if(d<p.r-R*.25){goalIn(b,p);break}o.vx+=dx/d*30*dt;o.vz+=dz/d*30*dt}
  // wedged somewhere: give it a kick back towards the middle
  if(Math.hypot(o.x-b.ax,o.z-b.az)>5){b.ax=o.x;b.az=o.z;b.still=0}else if((b.still+=dt)>7&&S.balls.length&&(Math.abs(o.x)>12||Math.abs(o.z)>12)){b.still=0;const l=Math.hypot(o.x,o.z)||1;o.vx=-o.x/l*17;o.vz=-o.z/l*17;o.vy=13;heard(o.x,o.z,70,()=>sfx.squeak())}
  turnBall(o,R,dt);pose(o)}
function boards(b,o,R){
  let hit=0;const X=FOOT.x+.6-R,Z=FOOT.z+.6-R,C=FOOT.x+FOOT.z+1.2-FOOT.cut-R*1.414,sx=Math.sign(o.x)||1,sz=Math.sign(o.z)||1;
  if(Math.abs(o.x)>X){o.x=sx*X;if(o.vx*sx>0){hit=Math.abs(o.vx);o.vx*=-FOOT.bounce}}if(Math.abs(o.z)>Z){o.z=sz*Z;if(o.vz*sz>0){hit=Math.max(hit,Math.abs(o.vz));o.vz*=-FOOT.bounce}}
  const q=Math.abs(o.x)+Math.abs(o.z)-C;if(q>0){o.x-=sx*q/2;o.z-=sz*q/2;const n=(o.vx*sx+o.vz*sz)/2;if(n>0){hit=Math.max(hit,n*1.4);o.vx-=sx*n*(1+FOOT.bounce);o.vz-=sz*n*(1+FOOT.bounce)}}
  if(hit>5&&S.t>b.thudT){b.thudT=S.t+.15;const p=clamp(hit/30,.2,1);heard(o.x,o.z,80,()=>sfx.kick(p*.7))}}
const turnBall=(o,R,dt)=>spin(o.q,o.vz/R,0,-o.vx/R,dt);
function goalIn(b,p){
  const t=3-p.t,n=b.gold?2:1,last=b.by[0]?.h,own_=last&&last.team!==t,who=b.by.find(q=>q.h.team===t&&S.t-q.t<(own_?4:30))?.h||null,pal=who&&b.by.find(q=>q.h.team===t&&q.h!==who&&S.t-q.t<10)?.h;
  b.sink=p;b.by=[];b.o.vy=Math.min(b.o.vy,-3);S.tally[t]+=n;if(who){who.scored+=n;if(b.gold)who.golds++;who.score+=FOOT.goal*n;who.boost=1}if(pal){pal.assists++;pal.score+=FOOT.assist*n}
  for(const h of holes)if(h.alive){const d=dist(h,p);if(d<p.r+16){const k=(h.human?55:30)*(1-d/(p.r+18));h.vx+=(h.x-p.x)/d*k;h.vz+=(h.z-p.z)/d*k}if(!h.human&&Math.random()<.5)talk(h,h.team===t?pick2(['Goal!','Yes!','Get in!','What a shot!']):pick2(['No!','Who was marking?','Offside!','Hmph']),2)}
  cast('goal',p.t);goalShow(p.t);const line_=`${S.tally[1]} to ${S.tally[2]}`;
  everyone(()=>{const us=me.team===t,name=who===me?'You scored':who?`${who.name} scored`:last?`${last===me?'You':last.name} put it in the wrong hole`:'';
    if(S.dare)say(n>1?'Two at once!':'Goal!','',.9);else say(who===me?'You scored!':who||!last?'Goal!':'Own goal!',`${who===me?pal?`Set up by ${pal.name}. `:'':name?name+(pal===me?' from your pass':'')+'. ':''}${line_}`,2);
    sfx.cheer();shake(us?1.4:.8);buzz(us?90:40);if(us)sfx.chime([523,659,784,1047,1319],'square',.09,.05);else sfx.chime([392,330,262],'triangle',.13,.08)});if(who===me)slowmo(.7)}
// what a goal looks like on this screen
function goalShow(t){S.cheer=3.4;const p=S.pits[t-1];if(!p)return;p.flash=1;for(let i=0;i<5;i++)shell(p.x+R1(-14,14),p.z+R1(-14,14),R1(9,17),pick2([TEAMS[3-t].c,...TEAMS[3-t].shades,'#ffffff']),1,i*.16);
  for(let i=0;i<26;i++){const a=R1(0,TAU);puff({kind:t===1?2:1,x:p.x+Math.cos(a)*p.r*.6,z:p.z+Math.sin(a)*p.r*.6,y:0,vx:Math.cos(a)*R1(1,6),vz:Math.sin(a)*R1(1,6),vy:R1(12,26),g:26,drag:.4,s0:t===1?1.4:.4,s1:.2,a:1,c:t===1?[7,2,.3]:[.6,2.4,4],life:R1(.8,1.5)})}}
// true when the match can stop. Level at the end means playing on, and the goals grow until somebody scores
function fullTime(){
  if(S.balls.some(b=>b.sink))return false;if(S.tally[1]!==S.tally[2])return true;
  if(!S.extra){S.extra=1;everyone(()=>{say('Next goal wins!','The goals keep getting wider',2.2);sfx.chime([523,523,784,1047],'square',.09,.05)})}return false}
function stepBalls(dt){
  if(!S.pits.length)return;
  for(const p of S.pits)p.r+=((S.dare?.pit||FOOT.pit)+(S.clock<0?Math.min(6,-S.clock*.16):0)-p.r)*Math.min(1,dt*2);
  for(const h of holes){const a=S.dare?S.dare.lv:FOOT.start;if(S.dare&&h.ai&&!h.human)continue;h.mass=clamp(h.mass,GROWTH[a],GROWTH[FOOT.cap+1]-1);h.lv=clamp(h.lv,a,FOOT.cap)}
  if((S.snack-=dt)<0){S.snack=FOOT.snack*R1(.7,1.3)/crowd();let n=0;for(const k of ['sweet','duck'])for(const o of KIND[k].list)if(o.st<2&&clearOf(o.x,o.z))n++;
    if(n<30){const k=Math.random()<.62?'sweet':'duck',o=bring(k,R1(-58,58),R1(-27,27),R1(0,TAU),'#ffffff',R1(.95,1.45));if(o){if(k==='sweet')o.c=colorOf(pick2(PAPER));airborne(o,22,{vx:0,vz:0,vy:-6,wx:R1(-4,4),wy:R1(-4,4),wz:R1(-4,4)})}}}
  if((S.jobT-=dt)<=0){S.jobT=.25;jobs()}for(const b of S.balls.slice())rollBall(b,dt)}

/* ───────── Computer players ───────── */
const nearPitch=o=>Math.abs(o.x)<96&&Math.abs(o.z)<54;
function jobs(){
  const live=liveBalls();for(const t of [1,2]){
    const own_=pitAt(t),s=t===1?1:-1,l=holes.filter(h=>h.team===t&&h.alive),free=l.filter(h=>!h.human);if(!free.length)continue;
    if(l.length>2||S.dare){free.sort((a,b)=>dist(a,own_)-(a.job==='keep'?14:0)-dist(b,own_)+(b.job==='keep'?14:0));const k=free.shift();k.job='keep';k.on=null}
    for(const b of live.sort((p,q)=>dist(p.o,own_)-dist(q.o,own_))){if(!free.length)break;const cost=h=>dist(h,b.o)+Math.max(0,(h.x-b.o.x)*s)*1.3-(h.on===b?5:0);free.sort((p,q)=>cost(p)-cost(q));const c=free.shift(),you=l.find(h=>h.human&&dist(h,b.o)<13&&cost(h)<cost(c)-3);c.on=b;c.job=you?'wing':'chase'} // leave it to you when you are on it
    for(const h of free){h.on=null;h.job=h.lv<FOOT.cap||h.belly.length<2?'feed':'wing'}}}
const plan_={x:0,z:0,fast:0};
// get behind the ball, then drive it at the goal
function attack(h,o,G){
  const R=FOOT.R*o.s,gap=h.r*.55+R*.8,ahead=clamp(dist(h,o)/(speedOf(h.r)*1.5),0,1.2)*lerp(.35,1,h.iq),px=clamp(o.x+o.vx*ahead,-68,68),pz=clamp(o.z+o.vz*ahead,-28,28);
  let ux=G.x-px,uz=G.z+(h.off||0)-pz;const L=Math.hypot(ux,uz)||1;ux/=L;uz/=L;const rx=h.x-px,rz=h.z-pz,along=rx*ux+rz*uz,side=-rx*uz+rz*ux;
  if(along<-gap*.4&&Math.abs(side)<gap*(.4+.02*L)){plan_.x=px+ux*5-(-uz)*side*.8;plan_.z=pz+uz*5-ux*side*.8;plan_.fast=dist(h,o)<20+h.iq*16}
  else if(along<0){plan_.x=px-ux*(gap+2);plan_.z=pz-uz*(gap+2);plan_.fast=dist(h,o)>18}
  else{const s=side>=0?1:-1;plan_.x=px-ux*gap*.7-uz*s*(gap+2.4);plan_.z=pz-uz*gap*.7+ux*s*(gap+2.4);plan_.fast=dist(h,o)>12||h.iq>.5}}
function ballBrain(h,dt){
  if((h.mull-=dt)<=0){h.mull=lerp(.9,.4,h.iq)*R1(.7,1.3);h.off=R1(-1,1)*lerp(13,3.5,h.iq)}
  const own_=pitAt(h.team),G=pitAt(3-h.team),s=Math.sign(G.x),b=h.on&&inPlay(h.on)?h.on:ballFor(h);plan_.fast=0;
  if(b){const o=b.o,D=dist(h,o);h.shotT-=dt; // shoot when the ball is between you and their goal
    if(h.belly.length&&h.cool<=0&&h.shotT<=0&&D<30&&D>h.r+FOOT.R){const gx=G.x-o.x,gz=G.z-o.z;if(((o.x-h.x)*gx+(o.z-h.z)*gz)/(D*(Math.hypot(gx,gz)||1))>.84){h.shotT=lerp(7,2.2,h.iq)*R1(.7,1.3);spit(h,o)}}
    if(h.charge>=1&&D<VORTEX.reach(h.r)&&(h.job==='keep'?heading(o,own_):h.job==='chase'&&Math.random()<dt*.5))vortex(h)}
  if(h.job==='feed'){h.want=nearPitch;return brain(h,dt)}
  if(!b){plan_.x=h.job==='keep'?own_.x+s*(own_.r+6):-s*11;plan_.z=h.job==='keep'?0:(h.i%3-1)*9}
  else if(h.job==='keep'){const o=b.o,d=dist(o,own_);if(d<30+h.iq*10||heading(o,own_))attack(h,o,G);else{const k=own_.r+h.r+2.5;plan_.x=own_.x+(o.x-own_.x)/d*k;plan_.z=own_.z+(o.z-own_.z)/d*k;if(dist(h,plan_)>12)plan_.fast=1}}
  else if(h.job==='wing'){const o=b.o;plan_.x=o.x-s*15;plan_.z=o.z*.5+(h.i%2?9:-9)}
  else attack(h,b.o,G);
  const dx=plan_.x-h.x,dz=plan_.z-h.z,d=Math.hypot(dx,dz);h.boosting=!!plan_.fast&&d>3&&h.boost>(h.boosting?.05:.35);if(d<.4)return[0,0];const k=h.skill*Math.min(1,d/2.5);return[dx/d*k,dz/d*k]}

/* ───────── What everyone sees ───────── */
function showPitch(dt){
  if(!S.pits.length)return;S.cheer=Math.max(0,S.cheer-dt);
  for(const p of S.pits){p.flash*=Math.exp(-1.5*dt);const r=p.r,dep=r*2.2+5;p.shaft.scale.set(r,dep,r);p.pit.scale.set(r,1,r);p.pit.position.y=-dep;p.rim.scale.set(r,1,r);p.rim.material.uniforms.g.value=1.5+.35*Math.sin(S.t*3+p.t)+p.flash*4;
    for(const m of [p.shaft,p.pit]){const u=m.material.uniforms;u.c0.value.set(p.x,0,p.z);u.uR.value=r;u.uDep.value=dep}}
  for(const o of fans){if(o.st!==0||o.moved||o.gr<1)continue;const k=.1+Math.min(1,S.cheer)*.95;o.y=o.d.h*o.s/2+Math.abs(Math.sin(S.t*(6+o.seed*2)+o.seed*20))*k;pose(o)}
  for(const b of S.balls){const o=b.o;if(o.st!==0)continue;const v=Math.hypot(o.vx,o.vz);if(v>21&&Math.random()<dt*(v-15)*2.2)puff({kind:2,x:o.x+R1(-2,2),y:o.y+R1(-2,2),z:o.z+R1(-2,2),s0:2.2,s1:.4,a:.75,c:b.gold?[7,5,1]:[1.6,2.4,4],life:.45});else if(b.gold&&Math.random()<dt*9)puff({kind:1,x:o.x+R1(-4,4),y:o.y+R1(-1,4),z:o.z+R1(-4,4),vy:2,s0:.22,s1:.02,a:1,c:[6,4.6,1.2],life:.7})}}
// lean the camera towards the ball so you can see where it is going
const lead={x:0,z:0,d:0};
function pitchView(f,dt){
  const b=ballFor(f),D=b?dist(b.o,f):0,k=1-Math.exp(-3.2*dt),m=clamp(1.7-D/75,.35,1);lead.x+=((b?(b.o.x-f.x)*.36*m:0)-lead.x)*k;lead.z+=((b?(b.o.z-f.z)*.4*m:0)-lead.z)*k;lead.d+=(Math.min(D,70)*.34-lead.d)*k;
  return{x:f.x+lead.x,z:f.z+lead.z,d:Math.max(camOf(f.r),FOOT.view)+lead.d}}
