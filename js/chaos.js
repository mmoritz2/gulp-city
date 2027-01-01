/* Spitting things back out, and everything that happens to the city while you eat it. */
const buzz=ms=>{if(sink){sink.push(['buzz',ms]);return}if(touch)try{navigator.vibrate?.(ms)}catch{}};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

/* ───────── Spitting ───────── */
const NO_SPIT=new Set(['gold','lizard','pinata','tanker','station','ufo','loco','hoop','megatower','rocket']);
function keep(h,o){if(NO_SPIT.has(o.k))return;o.held=1;h.belly.push(o);if(h.belly.length>SPIT.room){const q=h.belly.shift();q.held=0;q.back=S.t+REGROW[0]}
  if(h.human&&h.belly.length===3&&!h.told){h.told=1;tell(h,()=>hint('spit'))}}
const close=h=>h===me||me&&dist(h,me)<48;
// show where something aimed at you will land
// the ring closes onto the size of your rim just as the shot arrives, so it doubles as a timing cue
function mark(x,z,t){if(sink){sink.push(['mark',r2(x),r2(z),r2(t)]);return}const k=marks.find(k=>k.t<=0);if(k){k.t=k.n=t;k.r=me.r*1.08;k.span=5+me.r*.7;k.m.geometry=ringThin;k.m.position.set(x,.07,z)}}
// your button first tries to knock back anything about to land on you, then fires
function incoming(h){let best=null,b=.5;for(const o of loose)if(o.shot&&o.shot.h!==h&&o.shot.T===h){const t=(dist(o,h)-h.r)/(Math.hypot(o.vx,o.vz)+1);if(t<b){b=t;best=o}}return best}
function swat(h,o){
  const old=o.shot,T=old.h.alive?old.h:null,rally=(old.rally||0)+1,v=(SPIT.speed+h.r*1.6)*(h.human?1.1:.85)*Math.min(1.5,1+rally*.07);
  let dx=h.fx*30,dz=h.fz*30,t=30/v;if(T){t=Math.max(T.human?.8:.35,dist(T,o)/v);dx=T.x+T.vx*t-o.x;dz=T.z+T.vz*t-o.z}
  o.vx=dx/t;o.vz=dz/t;o.vy=GRAV/2*t+(1.5-o.y)/t;o.wx=R1(-9,9);o.wz=R1(-9,9);o.calm=0;o.hot=0;o.shot={h,T,t:0,rally};h.glow=2.4;h.bite=1;
  sparks(o.x,o.y,o.z,26,'#ffffff',1.3);nearby(h,()=>{sfx.bonk();shake(.5)});castShot(o);
  charge(h,VORTEX.perHit);if(h.human){h.swats++;tell(h,()=>{learn('swat',9);buzz(30);say(rally>1?`Rally x${rally}!`:'Sent it back!',rally>1?'Every return hits harder':'',.9)})}else talk(h,pick2(['Nope!','Return to sender','Try again']),1.2);
  if(T&&T.human)tell(T,()=>mark(me.x+me.vx*t,me.z+me.vz*t,t))}
// let the other screens know something has been fired, by whom and at whom
function castShot(o){const s=o.shot;cast('shot',o.id,s.h.i,s.T&&s.T.style?s.T.i:-1,...[o.x,o.y,o.z,o.vx,o.vy,o.vz].map(r2),...o.q.map(r2))}
function spit(h,aim,fan=0){
  if(!h.alive){if(h.human&&!fan)struggle(h);return}if(S.count>0||h.stun>0)return;if(h.human&&!fan){const o=incoming(h);if(o){swat(h,o);return}}
  if(h.cool>0&&!fan)return;let o=null;while(h.belly.length&&!o){o=h.belly.pop();if(o.st<2)o=null}if(!o){if(h.human&&!fan){h.cool=.4;tell(h,()=>tone(140,90,.09,'square',.04))}return}
  h.cool=SPIT.cool;h.spat++;if(h.human)tell(h,()=>learn('spat'));
  // you fire the way you're heading, bent towards whoever is roughly in front; rivals pick someone
  let ax=h.fx,az=h.fz,T=aim||null,bs=.1;const reach=SPIT.range+h.r*4;
  if(!aim){const all=holes.filter(q=>foes(q,h)&&q.alive);if(S.boss&&S.boss.o.st===0)all.push(S.boss.o);if(aloft())all.push(aloft());if(S.sleigh)all.push(S.sleigh);if(S.hoop&&S.hoop.o.st===0)all.push(S.hoop.o);if(S.pin)all.push(S.pin.o);for(const b of S.balls)if(inPlay(b))all.push(b.o);for(const q of all){const D=dist(q,h);if(D>reach||D<.1)continue;const v=((q.x-h.x)*ax+(q.z-h.z)*az)/D-.55-D/reach*.35;if(v>bs-.1){bs=v+.1;T=q}}}
  const v=(SPIT.speed+h.r*1.6)*(aim?.72:1),off=aim?TOUGH.miss(h.iq):0;let D=T?dist(T,h):15+h.r*2.6,t=Math.max(T&&T.human?.75:.28,D/v),dx=ax*D,dz=az*D;if(T){dx=T.x+(T.vx||0)*t-h.x+R1(-off,off);dz=T.z+(T.vz||0)*t-h.z+R1(-off,off);D=Math.hypot(dx,dz)||1}
  if(fan){const c=Math.cos(fan),n=Math.sin(fan);[dx,dz]=[dx*c-dz*n,dx*n+dz*c]}ax=dx/D;az=dz/D;
  if(T&&T.human)tell(T,()=>{mark(h.x+dx,h.z+dz,t);sfx.warn();hint('swat')});
  const d=o.d,long=d.h>Math.max(d.w,d.dp)*1.3,lift=(long?Math.max(d.w,d.dp):d.h*o.sy)*o.s/2+.4;
  if(!o.extra)S.eaten--;Object.assign(o,{st:1,held:0,used:1,moved:1,paid:0,hole:null,gr:1,mv:null,x:h.x+ax*h.r*.3,y:lift,z:h.z+az*h.r*.3,vx:dx/t,vz:dz/t,vy:GRAV/2*t+(T&&(T===aloft()||T===S.sleigh)?(T.y-lift)/t:1.2),wx:R1(-2,2),wy:R1(-3,3),wz:R1(-2,2),calm:0,fitT:0,slick:1,nap:0,amp:o.k==='person'?1.2:0,shot:{h,T,t:0}});
  if(long){o.q[0]=az*.7071;o.q[1]=0;o.q[2]=-ax*.7071;o.q[3]=.7071}else face(o,Math.atan2(-az,ax));
  loose.push(o);pose(o);h.vx-=ax*(4+d.need*2);h.vz-=az*(4+d.need*2);h.glow=1.2;h.bite=1;if(h.perks.triple&&!fan)for(const f of h.perks.works?[.24,-.24,.48,-.48]:[.24,-.24])spit(h,aim,f);castShot(o);if(fan)return;
  dust(h.x+ax*h.r*.5,h.z+az*h.r*.5,h.r*.4,7,.9);nearby(h,()=>{sfx.spit(d.need);if(h===me){buzz(18);shake(.15+d.need*.07)}})}
// a rival decides whether to shoot, and at whom
function trigger(h,dt){
  if((h.aimT-=dt)>0||!h.belly.length||h.cool>0)return;const reach=SPIT.range+h.r*4;let T=null,b=0;
  for(const q of holes){if(!foes(q,h)||!q.alive||q.stun>0)continue;const D=dist(q,h);if(D>reach)continue;if(q.safe>0||q.human&&S.aimed>0)continue;const top=q===S.wanted||q===S.lead||isKing(q);if(!top&&!q.human&&Math.random()<h.iq*.85)continue; // good rivals save their shots for whoever is winning
    const v=(top?2.2:1)*(q.human?.7+h.iq:.6)*(1.3-D/reach)*R1(.6,1.4);if(v>b){b=v;T=q}}
  if(!T){h.aimT=.4;return}h.aimT=TOUGH.shoot(h.iq)/h.style.spit*R1(.7,1.3)*(S.king?.5:1);if(T.human)S.aimed=TOUGH.aimed(h.iq);spit(h,T)}
// something in the air: did it hit anyone?
const trail=(o,dt)=>{const s=o.d.big*o.s;if(Math.random()<dt*34)puff({x:o.x,y:o.y,z:o.z,s0:.4+s*.2,s1:1.1+s*.5,a:.3,c:[.75,.72,.68],life:.5})};
function flight(o,k,dt){
  const sh=o.shot,size=o.d.big*o.s;sh.t+=dt;trail(o,dt);
  const Q=sh.T;if(Q&&Q.style&&!Q.human&&!sh.roll&&Q.alive&&Q.stun<=0&&dist(Q,o)<Q.r+7){sh.roll=1;if(Math.random()<TOUGH.swat(Q.iq)*Math.min(1.5,Q.style.spit)){swat(Q,o);return}}
  for(const a of holes)if(a.perks.guard&&a.alive&&foes(a,sh.h)&&a.guardT<S.t&&o.y<9&&dist(a,o)<a.r+5){a.guardT=S.t+10;swat(a,o);return}
  const w=S.ufo;if(aloft()&&Math.hypot(w.o.x-o.x,w.o.y-o.y,w.o.z-o.z)<4.2+size*.7){o.shot=null;o.vx*=-.3;o.vz*=-.3;o.vy=2;hurtUfo(sh.h,o);bang(sh.h,o);return}
  const sl=S.sleigh;if(sl&&Math.hypot(sl.x-o.x,sl.y+1-o.y,sl.z-o.z)<5+size){o.shot=null;o.vx*=-.2;o.vz*=-.2;hurtSleigh(sh.h);return}
  if(o.y<3+size)for(const a of holes)if(foes(a,sh.h)&&a.alive&&dist(a,o)<a.r+size*.7+.7){o.shot=null;o.vx*=.15;o.vz*=.15;struck(sh.h,a,o,sh.rally||0);bang(sh.h,o);return}
  const b=S.boss;if(b&&b.o.st===0&&dist(b.o,o)<4.2+size*.8&&o.y<19){o.shot=null;o.vx*=-.35;o.vz*=-.35;o.vy=7;hurtBoss(sh.h,o);bang(sh.h,o);return}
  const hp=S.hoop;if(hp&&hp.o.st===0&&dist(hp.o,o)<4+size*.8&&o.y<15){o.shot=null;o.vx*=-.35;o.vz*=-.35;o.vy=7;hurtHoop(sh.h,o);bang(sh.h,o);return}
  const pn=S.pin;if(pn&&dist(pn.o,o)<3.6+size*.8&&o.y<14){o.shot=null;o.vx*=-.35;o.vz*=-.35;o.vy=7;hitPin(sh.h);bang(sh.h,o);return}
  for(const q of S.balls)if(inPlay(q)&&Math.hypot(q.o.x-o.x,q.o.y-o.y,q.o.z-o.z)<FOOT.R*q.o.s+size*.7){o.shot=null;knockBall(q,sh.h,o);o.vx*=-.3;o.vz*=-.3;o.vy=5;bang(sh.h,o);return}
  if((sh.t>.12&&k>4)||sh.t>3){o.shot=null;const n=o.d.need;
    if(o.k==='meteor'){vanish(o,9);S.booms.push({h:{x:o.x,z:o.z,r:3},t:0,p:1.1,by:sh.h});return}bang(sh.h,o);
    shock(o.x,o.z,3.5+n*1.8,8+n*.6,Math.min(n*1.15,5),o);dust(o.x,o.z,size*.5,5+n*3,.7+n*.15);heard(o.x,o.z,70,()=>{sfx.thud(clamp(n/4,.3,1));if(n>1.5)sfx.metal();shake(n*.12)})}}
function vanish(o,secs=1){o.st=3;o.back=S.t+secs}
function bang(h,o){if(h.perks.blast)S.booms.push({h:{x:o.x,z:o.z,r:h.perks.works?3:2},t:0,p:h.perks.works?.85:.55,by:h,sky:1,show:h.perks.works})}
function struck(h,a,o,rally){
  if(isKing(a)){hitKing(h,o,rally);return}if(a.safe>0)return;if(h.perks.highway&&a.hats.length){giveHats(h,a,1);h.snatched++}
  const n=o.d.need,mine=a.human,take=Math.round(Math.min(a.score*.3,(a.score*.08+8+o.d.pts)*(1+rally*.5)*(a===S.wanted?2:1)*(h.perks.thief?2:1)));
  a.struckN++;a.stun=mine?.6:lerp(1.4,.65,a.iq)*(h.human?1:.6)+n*.08;a.safe=mine?2.8:a.stun+lerp(.5,2,a.iq);a.score-=take;a.mass*=mine?.96:lerp(.93,.97,a.iq);a.lv=levelOf(a.mass);a.chain=mine?a.chain>>1:0;h.score+=take;h.hits++;charge(h,VORTEX.perHit);
  sparks(a.x,1,a.z,26,a.color,1.1);sparks(a.x,1.5,a.z,10,'#ffffff',.9);
  if(o.k==='meteor'){vanish(o,9);S.booms.push({h:{x:a.x,z:a.z,r:a.r},t:0,p:1,by:h})}
  if(mine){a.ouch=1;if(!h.human)talk(h,pick2(['Bullseye!','Ha!','Got one!','Too easy']),1.8);tell(a,()=>{say('Ouch!',take?`${h.name} knocked ${num(take)} point${take===1?'':'s'} out of you`:`${h.name} got you`,1.3);sfx.bonk();tone(260,70,.4,'sawtooth',.12);buzz(90);shake(1)})}
  else talk(a,pick2(['Ow!','Rude!','My points!','Hey!','Who did that?']),1.5);
  tell(h,()=>{pop(`${rally?'Rally hit':'Hit'}! +${num(take)}`,a.x,a.z+a.r+2.5,1);sfx.bonk();buzz(40);shake(.5)})}
function talk(h,t,s=1.3){h.words=t;h.talkT=s;cast('talk',h.i,t,r2(s))}

/* ───────── The giant lizard ───────── */
function lizard(){
  let best=null,b=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.abs(Math.hypot(i*PITCH-HALF-me.x,j*PITCH-HALF-me.z)-58);if(d<b){b=d;best=[i,j]}}
  const [i,j]=best,o=bring('lizard',i*PITCH-HALF,j*PITCH-HALF);if(!o)return;KIND.lizard.need=LIZARD.need;o.mv={giant:1,dx:1,dz:0};o.amp=.8;
  S.boss={o,i,j,pi:i,pj:j,u:1,ry:0,dizzy:0,told:0,ox:0,oz:0};for(const h of holes)h.fitTold=0;everyone(()=>{say('Giant lizard!',['Hit her with Spit until she fits','Spit things at her until she fits'],2.4);sfx.roar();shake(1)})}
function stepBoss(dt){
  const b=S.boss;if(!b)return;const o=b.o;if(o.st===3){S.boss=null;return}if(o.st!==0)return;const q_=closest(o);
  if(!o.mv){ // she fell over without fitting down the hole: get up, then drift back to the street
    const u=Math.min(1,b.u);b.ox=o.x-((b.pi+(b.i-b.pi)*u)*PITCH-HALF);b.oz=o.z-((b.pj+(b.j-b.pj)*u)*PITCH-HALF);o.mv={giant:1,dx:b.i-b.pi,dz:b.j-b.pj};o.y=o.d.h/2;o.vx=o.vy=o.vz=o.wx=o.wy=o.wz=0;o.amp=.8;b.dizzy=1;face(o,b.ry);dust(o.x,o.z,4,14,1.4);heard(o.x,o.z,90,()=>sfx.roar(1.2))}
  if(b.dizzy>0){b.dizzy-=dt;pose(o,Math.sin(S.t*46)*.22*b.dizzy,0);return}
  if(b.u>=1){ // at a junction: usually turn towards you
    const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[b.i+d[0],b.j+d[1]]).filter(q=>q[0]>=0&&q[1]>=0&&q[0]<=N&&q[1]<=N&&!(q[0]===b.pi&&q[1]===b.pj)),far=q=>Math.hypot(q[0]*PITCH-HALF-q_.x,q[1]*PITCH-HALF-q_.z);
    opts.sort((p,q)=>far(p)-far(q));const to=Math.random()<.7?opts[0]:pick2(opts);b.pi=b.i;b.pj=b.j;[b.i,b.j]=to;b.u=0;if(Math.random()<.4){const p=R1(.9,1.15);heard(o.x,o.z,70,()=>sfx.roar(p))}}
  const v=S.freeze>0?0:5.6;b.u+=v*dt/PITCH;const dx=b.i-b.pi,dz=b.j-b.pj,u=Math.min(1,b.u);b.ox-=b.ox*Math.min(1,dt*.9);b.oz-=b.oz*Math.min(1,dt*.9);o.x=(b.pi+dx*u)*PITCH-HALF+b.ox;o.z=(b.pj+dz*u)*PITCH-HALF+b.oz;o.mv.dx=dx;o.mv.dz=dz;
  let turnBy=Math.atan2(-dz,dx)-b.ry;turnBy=Math.atan2(Math.sin(turnBy),Math.cos(turnBy));b.ry+=turnBy*Math.min(1,dt*4);const was=Math.floor(o.ph/Math.PI+.5);o.ph+=v*dt*.36;o.y=o.d.h/2+Math.abs(Math.cos(o.ph))*.3;face(o,b.ry);pose(o);
  if(Math.floor(o.ph/Math.PI+.5)!==was){shock(o.x+dx*3,o.z+dz*3,8.5,8,2.7,o);dust(o.x+dx*2,o.z+dz*2,3,7,1.2);heard(o.x,o.z,78,d=>{const n=clamp(1.3-d/60,0,1);sfx.thud(n);shake(n*.7)})}}
function hurtBoss(h,o){
  const d=KIND.lizard,b=S.boss;d.need=Math.max(LIZARD.least,d.need-.5-o.d.need*.3);b.dizzy=.7;sparks(o.x,o.y,o.z,30,'#2ee6c4',1.3);heard(o.x,o.z,90,()=>{sfx.roar(1.35);shake(.6)});if(h.human){h.hits++;const fits=d.need<h.r*FIT;tell(h,()=>{pop(fits?'She fits!':'Good hit',b.o.x,b.o.z,1);sfx.bonk();buzz(40);if(fits&&!h.fitTold)say('She fits now!','Swallow the lizard',1.6)});if(fits)h.fitTold=1}
  if(o.k==='meteor'){vanish(o,9);S.booms.push({h:{x:o.x,z:o.z,r:3},t:0,p:1,by:h})}}

/* ───────── Tornado ───────── */
const funnel=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,44,26,true).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:U.uT,uNight:U.uNight,k:{value:1}},
  vertexShader:'uniform float uT;varying vec3 p;void main(){p=position;float y=position.y,r=1.9+y*y*8.+y*3.5;vec3 q=vec3(position.x*r,y*23.,position.z*r);q.x+=sin(uT*1.9+y*4.5)*2.4*y;q.z+=cos(uT*1.5+y*3.7)*2.4*y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
  fragmentShader:`varying vec3 p;uniform float uT,uNight,k;${NOISE}void main(){float a=uT*5.5-p.y*5.,c=cos(a),s=sin(a);vec2 d=normalize(p.xz);d=vec2(d.x*c-d.y*s,d.x*s+d.y*c);float n=fb(vec2(d.x*2.6+p.y*7.,d.y*2.6-p.y*4.-uT*.8)),v=smoothstep(.2,.62,n)*smoothstep(1.,.7,p.y)*smoothstep(0.,.03,p.y);gl_FragColor=vec4(mix(vec3(.035,.032,.03),vec3(.42,.37,.31),smoothstep(.3,.85,n))*(1.-.6*uNight),v*.88*k);}`}));
funnel.frustumCulled=false;funnel.renderOrder=7;funnel.visible=false;scene.add(funnel);
function tornado(){const a=R1(0,TAU),q=24+me.r*2.2;S.tor={x:clamp(me.x+Math.cos(a)*q,-HALF,HALF),z:clamp(me.z+Math.sin(a)*q,-HALF,HALF),a:a+Math.PI,t:15,r:4,alive:true};everyone(()=>{say('Tornado!','Follow it and catch what falls',2);sfx.wind()})}
function stepTornado(dt){
  const w=S.tor;if(!w)return;w.t-=dt;if(w.t<=0){S.tor=null;return}
  const q=closest(w),to=Math.atan2(q.z-w.z,q.x-w.x),near=dist(w,q)<16;w.a+=near?dt*1.1:Math.sin(to-w.a)*dt*2.4+Math.sin(S.t*1.3)*dt*.9;const lim=HALF+8;w.x=clamp(w.x+Math.cos(w.a)*8*dt,-lim,lim);w.z=clamp(w.z+Math.sin(w.a)*8*dt,-lim,lim);
  let n=0;for(const o of objs)if(o.st===0&&o.gr===1&&o.d.need<3.1&&n<6&&loose.length<130&&dist(o,w)<9.5){n++;loosen(o)}}
function showTornado(dt){const w=S.tor;funnel.visible=!!w;if(!w)return;funnel.position.set(w.x,0,w.z);funnel.material.uniforms.k.value=clamp(Math.min(1,w.t,(15-w.t)*1.5),0,1);if(Math.random()<dt*40)dust(w.x,w.z,2.5,2,1.5,'#7d6f5f');if(dist(w,seat)<60)sfx.wind()}
function windy(o,dt){const w=S.tor,dx=w.x-o.x,dz=w.z-o.z,D=Math.hypot(dx,dz)||1;if(D>15||o.shot||o.d.need>3.1||o.y<-.5)return;const f=1-D/15,ux=dx/D,uz=dz/D,out=o.y>13?-1.6:1;
  o.vx+=(ux*34*out-uz*58*f)*dt;o.vz+=(uz*34*out+ux*58*f)*dt;if(o.y<17&&D<10)o.vy+=(34+30*f)*dt;o.vx*=1-dt;o.vz*=1-dt;o.wy+=6*dt;o.wx+=R1(-9,9)*dt;o.calm=0}

/* ───────── Things from the sky ───────── */
const ringThin=new THREE.RingGeometry(.945,1,72).rotateX(-Math.PI/2),ringFat=new THREE.RingGeometry(.86,1,44).rotateX(-Math.PI/2);
const marks=Array.from({length:16},()=>{const m=new THREE.Mesh(ringFat,new THREE.MeshBasicMaterial({color:new Color(3.2,.35,.12),transparent:true,depthWrite:false}));m.visible=false;m.renderOrder=3;scene.add(m);return{m,t:0,n:1}});
const airborne=(o,y,v)=>{Object.assign(o,{st:1,y,...v});loose.push(o);pose(o);return o};
const crowd=()=>1+(folk().length-1)*.5; // more to go round when there are more of you
function ducks(){S.fall={k:'duck',n:Math.round(40*crowd()),w:.075/crowd(),t:0};const n=S.fall.n;everyone(()=>{say('Duck delivery!',`Someone dropped ${n} rubber ducks`,2.2);sfx.squeak()})}
function sweets(){S.fall={k:'sweet',n:Math.round(46*crowd()),w:.15/crowd(),t:.6};everyone(()=>{say('Candy rain!','Ten points each. Get under it.',2.2);sfx.chime([784,988,1175,1568],'triangle',.08,.08)})}
function meteors(){S.fall={k:'meteor',n:Math.round(14*crowd()),w:.42/crowd(),t:.6};everyone(()=>say('Meteor shower!','Eat the rocks. They make great ammo.',2.2))}
function stepSky(dt){
  const f=S.fall;if(f&&(f.t-=dt)<0){f.t+=f.w;if(--f.n<=0)S.fall=null;
    const who=focus(),a=R1(0,TAU),q=who.r+R1(4,20+who.r*2),x=clamp(who.x+Math.cos(a)*q,-HALF-6,HALF+6),z=clamp(who.z+Math.sin(a)*q,-HALF-6,HALF+6);
    if(f.k==='sweet'){const o=bring('sweet',x,z,R1(0,TAU),pick2(PAPER),R1(.95,1.6));if(o){o.c=colorOf(pick2(PAPER));airborne(o,18+who.r*2+R1(0,8),{vx:R1(-3,3),vz:R1(-3,3),vy:-5,wx:R1(-5,5),wy:R1(-5,5),wz:R1(-5,5)})}}
    else if(f.k==='duck'){const o=bring('duck',x,z,R1(0,TAU),'#ffffff',R1(.85,1.3));if(o)airborne(o,15+who.r*2+R1(0,8),{vx:R1(-3,3),vz:R1(-3,3),vy:-6,wx:R1(-5,5),wy:R1(-5,5),wz:R1(-5,5)})}
    else{const o=bring('meteor',x+22,z-15,0,'#ffffff',R1(.8,1.25)),T=1.15;if(o){airborne(o,50,{vx:-22/T,vz:15/T,vy:(GRAV/2*T*T-50)/T,wx:R1(-6,6),wz:R1(-6,6),hot:1,amp:2});cast('ring',r2(x),r2(z),T);ringAt(x,z,T)}}}}
function ringAt(x,z,T,r=2.2,span=5){const k=marks.find(k=>k.t<=0);if(k){k.t=k.n=T;k.r=r;k.span=span;k.m.geometry=ringFat;k.m.position.set(x,.07,z)}}
function stepMarks(dt){for(const k of marks){if(k.t>0)k.t-=dt;k.m.visible=k.t>0;if(k.t>0){const u=k.t/k.n;k.m.scale.setScalar(k.r+u*k.span);k.m.material.opacity=1-u*.7}}}
function burn(o){for(let i=0;i<2;i++)puff({kind:2,x:o.x+R1(-.4,.4),y:o.y+R1(-.4,.4),z:o.z+R1(-.4,.4),s0:1.5,s1:.3,a:.9,c:[6,1.7,.25],life:.35});if(Math.random()<.5)puff({x:o.x,y:o.y,z:o.z,s0:1,s1:3,a:.45,c:[.05,.045,.04],life:.9})}
// called for every falling meteor and duck
function skyfall(o,k,dt){
  if(o.k==='duck'){if(k>3.2&&o.y>0&&!o.fitT){o.vy=Math.max(o.vy,k*.52);heard(o.x,o.z,40,()=>sfx.squeak())}return}
  if(o.hot){burn(o);
    if(k>5||o.y<.9){o.hot=0;o.vx*=.12;o.vz*=.12;S.booms.push({h:{x:o.x,z:o.z,r:2},t:0,p:.62,sky:1})}}
  else if(o.amp>0)o.amp=Math.max(0,o.amp-dt*.5)}

/* ───────── Gold truck, and the running order ───────── */
function truck(){
  const L=loops.slice().sort((a,b)=>{const f=q=>Math.abs((q.axis?me.x:me.z)-q.c);return f(a)-f(b)})[1],o=bring('gold',0,0);if(!o)return;const al=L.axis?me.z:me.x;ride(o,L,clamp(RUN+al+(al>0?-60:60),5,2*RUN-5),10.5);L.cars.sort((a,b)=>a.s-b.s);S.truck=o;pose(o);
  everyone(()=>{say('Gold truck!',`Worth ${KIND.gold.pts} points. Follow the arrow.`,2);sfx.chime([988,1319,988,1319],'square',.1,.05)})}
const SHOWS={ducks,meteors,sweets,tornado,truck,lizard,ufo,train,sleigh,stampede:()=>stampede(),hoop:()=>hoop(),launch:()=>launch(),pinata:()=>pinata(),goldball:()=>goldBall()};
function planFor(kind){if(kind==='ball')return PLAN.ball.map(([t,k])=>[t,k==='meteors'&&sky.place==='candy'?'sweets':k]);const mix=l=>l.sort(()=>Math.random()-.5),news_=mix(['stampede','hoop','launch']).slice(0,2),a=mix([...news_,...mix(['ducks','meteors','tornado','ufo','train']).slice(0,2)]);const own_={moon:'meteors',candy:'sweets'}[sky.place];if(own_&&!a.slice(0,3).includes(own_))a[Math.random()*2|0]=own_;if(sky.place==='candy'&&a.includes('meteors'))a[a.indexOf('meteors')]='ducks';if(sky.snow)a[Math.random()*2|0]='sleigh';if(a[0]==='launch')[a[0],a[2]]=[a[2],a[0]];const w={A:a[0],B:a[1],C:a[2],D:a[3]};return PLAN[kind].map(([t,k])=>[t,w[k]||k])}
function clearChaos(){Object.assign(S,{boss:null,tor:null,fall:null,truck:null,ufo:null,train:null,sleigh:null,herd:null,hoop:null,launch:null,pin:null,pins:0,pinT:0});KIND.hoop.need=HOOP.need;beamer.visible=sleighMesh.visible=false;for(const d of discs)d.visible=false;funnel.visible=false;for(const k of marks){k.t=0;k.m.visible=false}}
function chaos(dt){const p=S.plan;const up=S.kind==='solo'?S.clock:S.kind==='knockout'?S.t:-1;while(p.length&&(up>=0?up>p[0][0]:S.clock<p[0][0])){const k=p.shift()[1];asif(focus(),()=>SHOWS[k]())}stepSky(dt);stepMarks(dt);stepTornado(dt);showTornado(dt);stepBoss(dt);stepTrain(dt);stepUfo(dt);stepSleigh(dt);stepHerd(dt);stepHoop(dt);stepLaunch(dt);stepPin(dt);stepKing(dt);stepBalls(dt);shows(dt)}
function shows(dt){showTrain(dt);showUfo();showSleigh(dt);showHerd(dt);showHoop();showLaunch(dt);showFrenzy(dt);showPitch(dt)}

/* ───────── The ladder, the most wanted, and Knockout ───────── */
function rank(){ // anyone with good scores from before the ladder starts part-way up
  let v=store.get('rank','');if(v===''){const b=Math.max(+store.get('battle2',0),+store.get('mayhem',0));v=b>30000?5:b>15000?4:b>6000?3:b?2:0;store.set('rank',v)}return clamp(+v||0,0,RANKS.length-1)}
function climb(place,lead){const old=rank(),now=clamp(old+(place===1?lead>=2?2:1:place>=holes.length-1&&place>3?-1:0),0,RANKS.length-1);store.set('rank',now);
  return now>old?`Up to rank ${now+1}, ${RANKS[now]}. Expect tougher rivals.`:now<old?`Down to rank ${now+1}, ${RANKS[now]}. Rivals ease off a little.`:place===1?`Top of the ladder: ${RANKS[now]}. Nobody is above you.`:`Still rank ${now+1}, ${RANKS[now]}. Come first to move up.`}
const ranking=()=>[...holes].sort((a,b)=>(b.outAt||1e9)-(a.outAt||1e9)||b.score-a.score);
function wanted(dt){ // whoever runs away with it becomes everyone's target
  if(S.kind==='knockout'||twoTeams(S.kind)||S.king||(S.wantT-=dt)>0)return;S.wantT=.5;const [a,b]=ranking(),w=a.score>400&&a.score>b.score*1.35?a:null;if(w===S.wanted)return;S.wanted=w;
  if(!w||S.t-S.wantSaid<18)return;S.wantSaid=S.t;everyone(()=>{if(w===me)say('Most wanted','You lead, so everyone is after you',1.8);else say(`Get ${w.name}!`,'Hits on the leader steal double',1.8)})}
const plugs=Array.from({length:HOLES},()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.16,56).translate(0,.03,0),new THREE.MeshStandardMaterial({color:'#a3a29b',roughness:.95}));m.visible=false;m.receiveShadow=true;scene.add(m);lit.push(m.material);return{m,r:0,s:0}});
function clearPlugs(){for(const p of plugs){p.r=0;p.m.visible=false}}
function stepPlugs(dt){for(const p of plugs)if(p.r){p.s+=(p.r-p.s)*Math.min(1,dt*11);p.m.scale.set(p.s,1,p.s)}}
function plugAt(x,z,r){const p=plugs.find(p=>!p.r);if(p){p.r=r;p.s=.1;p.m.visible=true;p.m.position.set(x,0,z)}}
function knock(who){ // fill in whoever is last
  const left=holes.filter(h=>!h.outAt),last=who||left.sort((a,b)=>a.score-b.score||a.human-b.human)[0],n=left.length-1;
  plugAt(last.x,last.z,Math.max(1.2,last.r*1.12));cast('out',last.i,r2(last.x),r2(last.z),r2(last.r));
  last.outAt=S.t;last.alive=false;last.wait=1e9;last.killer=null;last.belly.forEach(o=>{o.held=0;o.back=S.t+5});last.belly=[];const heir=holes.filter(h=>h!==last&&!h.outAt&&h.alive).sort((a,b)=>dist(a,last)-dist(b,last))[0];if(heir)giveHats(heir,last,9);
  dust(last.x,last.z,last.r,30,1.6);rubble(last.x,last.z,last.r,14,'#a3a29b',1);nearby(last,()=>shake(1));everyone(()=>{sfx.crumble(1);sfx.thud(1)});
  if(n===1||!holes.some(h=>h.human&&!h.outAt)){finish();return}
  const top=Math.max(...holes.map(h=>h.outAt?0:h.mass));for(const h of holes)if(!h.outAt){h.total+=h.score;h.score=0;h.mass=Math.max(h.mass,top*KNOCK.level);h.lv=levelOf(h.mass)}
  S.clock=S.roundLen=KNOCK.round;S.beep=99;if(n===2){S.rush=true;const two=holes.filter(h=>!h.outAt);everyone(()=>{const o=two.find(h=>h!==me);say('Final two!',two.includes(me)?`You against ${o.name}`:`${two[0].name} against ${two[1].name}`,1.8);sfx.chime([523,523,784,1047],'square',.09,.05)})}
  else everyone(()=>last===me?say('Filled in!',`${ord(n+1)} place. Now watch the rest.`,2.2):say(`${last.name} is out`,`${n} left. Points start again from zero.`,1.6))}
