/* Rules, rivals, input, camera, menus and the main loop. */

/* ───────── Holes ───────── */
const shaftGeo=new THREE.CylinderGeometry(1,1,1,64,14,true).translate(0,-.5,0),pitGeo=new THREE.CircleGeometry(1.02,48).rotateX(-Math.PI/2),rimGeo=new THREE.RingGeometry(.985,1.09,90).rotateX(-Math.PI/2);
const teethGeo=weld(Array.from({length:18},(_,i)=>part(new THREE.ConeGeometry(.085+.03*(i%2),.42+.1*(i%3===0),7).rotateZ(Math.PI/2+.32).translate(-.2,0,0).translate(1.02,0,0).rotateY(i*TAU/18),'#f3ead2'))),teethMat=new THREE.MeshStandardMaterial({color:'#e9dfc4',roughness:.35});lit.push(teethMat);
let holes=[],me=null,loose=[];
// p: {name,color,skin,hat,ai,human,link,team,style}. A person is `human` even while the computer is playing for them.
function makeHole(i,p){
  const {name,color,ai}=p,skin=p.skin||0;
  const g=new THREE.Group(),shaft=new THREE.Mesh(shaftGeo,shaftMat(0)),pit=new THREE.Mesh(pitGeo,shaftMat(1)),rim=new THREE.Mesh(rimGeo,rimMat(color)),rims=[rim];rim.position.y=.045;
  g.add(shaft,pit,rim);if(p.human){const gh=new THREE.Mesh(rimGeo,rimMat(color,1));gh.position.y=.05;gh.renderOrder=5;g.add(gh);rims.push(gh)}
  let teeth=null;if(skin===5){teeth=new THREE.Mesh(teethGeo,teethMat);teeth.position.y=-.05;teeth.castShadow=true;g.add(teeth)}
  for(const m of [shaft,pit])m.material.uniforms.uK.value=skin;scene.add(g);
  const tag=document.createElement('span');tag.textContent=name;$('tags').append(tag);
  return{i,name,color,ai:!!ai,human:!!p.human,link:p.link||null,team:p.team||0,me:false,skin,g,shaft,pit,rims,teeth,tag,x:0,z:0,vx:0,vz:0,r:.1,lv:0,mass:0,score:0,alive:true,wait:0,tgt:null,think:0,iq:clamp((S.rank+(TILT[S.kind]||0))/9,0,1),style:p.style||{hunt:1,spit:1,grab:1},skill:0,aimT:R1(4,9),safe:0,ouch:0,swats:0,total:0,outAt:0,
    ate:{},pop:0,popT:0,killer:null,chain:0,chainT:0,bestChain:0,boost:1,boosting:false,mega:0,magnet:0,turbo:0,powers:0,holes:0,bite:0,glow:0,belly:[],cool:0,stun:0,fx:0,fz:1,spat:0,hits:0,words:'',talkT:0,told:0,
    hats:[newHat(p.hat||'party')],topHats:1,snatched:0,ramT:0,bareT:0,dash:null,dashT:0,crest:null,want:null,perks:{},picked:0,charge:0,vor:0,vors:0,aimV:R1(1,3),px:0,pz:0,slips:0,guardT:0,downed:0,clears:0,ex:0,ez:1,blink:R1(1,4),lid:0,slant:0,full:0,
    offer:null,frenzy:0,frenzies:0,dozeT:0,encore:0,pinT:0,burst:0,fused:0,dmg:0,small:0,ink:0,trade:0,tradeLv:0,job:'',on:null,mull:0,off:0,shotT:0,scored:0,assists:0,saves:0,boots:0,golds:0,tauntT:0,hop:0,mash:0,lost:0,broke:0,struckN:0,eatenN:0,fitTold:0,grudge:null,free:0}}
function clearHoles(){for(const h of holes){scene.remove(h.g);h.g.traverse(m=>m.material&&m.material!==teethMat&&m.material.dispose());h.tag.remove()}holes=[];U.uHN.value=0}
function spawn(h,far){
  if(S.pits.length){const s=h.team===2?1:-1,k=S.dare&&h.ai?3:holes.filter(o=>o.team===h.team&&o.i<h.i).length,[a,b]=far?[R1(36,54),R1(-21,21)]:FORM[k%FORM.length];Object.assign(h,{x:s*a,z:b,vx:0,vz:0,r:.1,alive:true,tgt:null,think:0});return}
  let best=null,bd=-1;
  for(let i=0;i<14;i++){const x=(1+(Math.random()*(N-1)|0))*PITCH-HALF,z=(1+(Math.random()*(N-1)|0))*PITCH-HALF;let d=1e3;
    for(const o of holes)if(o!==h&&o.alive&&(far||o.i<h.i))d=Math.min(d,Math.hypot(o.x-x,o.z-z)-o.r*2);if(d>bd){bd=d;best=[x,z]}}
  [h.x,h.z]=best;h.vx=h.vz=0;h.r=.1;h.alive=true;h.tgt=null;h.think=Math.random()*.4}
const levelOf=p=>{let l=0;while(l<GROWTH.length-1&&p>=GROWTH[l+1])l++;return l};
const goalR=h=>isKing(h)?kingSize():RADII[clamp((h.trade>0?h.tradeLv:h.lv)+(h.mega>0?2:0)-(h.small>0?2:0),0,RADII.length-1)]*(h.perks.wide?1.15:1);
const chainStep=n=>{let s=CHAIN[0];for(const c of CHAIN)if(n>=c[0])s=c;return s};

/* Rival brain: run from bigger holes, hunt smaller ones, otherwise take the best meal or power-up in sight */
function brain(h,dt){
  h.think-=dt;const u=h.iq;
  if(h.think<=0){
    const [base,extra]=TOUGH.think(u);h.think=base+Math.random()*extra;h.flee=null;h.prey=null;let nd=1e9,bp=0;
    for(const o of holes)if(foes(o,h)&&o.alive&&!(isKing(o)&&crewWaits())){const d=dist(o,h);
      if(h.dash===o&&h.dashT>S.t&&h.ramT<S.t&&o.bareT<S.t){h.prey=o;bp=1e9;continue} // committed to a raid on a tall stack
      if(o.r>h.r*BIGGER&&o.hats.length>2&&h.ramT<S.t&&o.bareT<S.t&&S.raidT<S.t&&h.boost>.7&&d<o.r+h.r+9+u*8&&Math.random()<u*.1*o.hats.length*h.style.grab){h.dash=h.prey=o;h.dashT=S.t+1.6;S.raidT=S.t+lerp(9,2.5,u);bp=1e9;h.flee=null;continue}
      if(o.r>h.r*BIGGER&&d<o.r+h.r+8+u*5&&d<nd){nd=d;h.flee=o}
      else if(h.r>o.r*BIGGER&&d<h.r*2+8+u*20&&h.boost>.2&&Math.random()<TOUGH.hunt(u)*h.style.hunt){const v=(o===S.wanted?2:1)*(12+o.mass*.12)/(d+6);if(v>bp){bp=v;h.prey=o}}
      else if(o.hats.length&&h.ramT<S.t&&o.bareT<S.t&&h.boost>.5&&d<h.r+o.r+7+u*10&&Math.random()<(.08+u*.3)*h.style.grab){const v=(3+o.hats.length*3)/(d+4);if(v>bp){bp=v;h.prey=o}}} // close in size: go for the hat
    const pin=S.pin;if(pin&&pin.fall<=0&&!h.flee&&!h.prey&&h.boost>.35&&h.pinT<S.t&&dist(pin.o,h)<75&&Math.random()<.2+u*.4)h.prey=pin.o;
    let bs=0;h.tgt=null;const lim=goalR(h)*FIT,see=RIVAL_SIGHT(h.r)*(h.ink>0?.25:1);
    for(const o of objs)if((o.st===0||o.st===1&&!o.shot)&&o.d.need<lim&&o!==aloft()&&!o.fly&&!(o.dull>S.t)&&!(h.want&&!h.want(o))){const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz)||.1;if(o.st&&(d<h.r||d>h.r*1.6+5))continue;const v=Math.pow(o.d.pts,.7)/(d+3+h.r)*(1+(1-u)*(Math.random()-.5))*(1+u*.5*(dx*h.fx+dz*h.fz)/d)*(d>see?.02:1);if(v>bs){bs=v;h.tgt=o}}
    for(const it of S.items){const d=dist(it,h),v=lerp(1.5,9,u)*h.style.grab/(d+3+h.r);if(d<45&&v>bs){bs=v;h.tgt=it}}
    if(h.tgt!==h.was){h.was=h.tgt;h.since=S.t}else if(h.tgt&&S.t-h.since>5){h.tgt.dull=S.t+9;h.since=S.t}} // can't get it: try something else
  const far=u>.3&&h.tgt&&h.boost>.75&&dist(h.tgt,h)>h.r+8;
  let tx=0,tz=0;h.boosting=(h.turbo>0||h.boost>(h.boosting?.05:.6))&&!!(h.flee?.alive||h.prey?.alive||far||h.turbo>0);
  if(h.flee&&h.flee.alive&&!(h.dashT>S.t&&h.prey===h.dash)){tx=h.x-h.flee.x-h.x*.12;tz=h.z-h.flee.z-h.z*.12}
  else{const t=h.prey&&h.prey.alive?h.prey:h.tgt;if(t){if(t.st)h.think=Math.min(h.think,.08);tx=t.x-h.x;tz=t.z-h.z}}
  const d=Math.hypot(tx,tz);return d<.15?[0,0]:[tx/d*h.skill,tz/d*h.skill]}

/* ───────── Input ───────── */
const ACTS={spit:h=>spit(h),vortex:h=>vortex(h),taunt:h=>taunt(h)};
function act(k,v){if(net.guest)sendAct(k,v);else ACTS[k](seat)} // someone else's match: ask the host to do it
const keys={},ptr={on:false,x:0,y:0,down:false},stick={on:false,id:0,x:0,y:0,dx:0,dy:0};let boostBtn=false;
const ray=new THREE.Raycaster(),flat=new THREE.Plane(new Vector3(0,1,0),0),aim=new Vector3(),ndc=new Vector2();
const wantsBoost=()=>!!(keys.shift||keys[' ']||boostBtn||ptr.down);
const mayBoost=(h,want)=>want&&(h.boost>(h.boosting?.02:.18)||h.turbo>0);
function steer(h){
  if(!$('paused').hidden){h.boosting=false;return[0,0]}h.boosting=mayBoost(h,wantsBoost());
  let x=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),z=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  if(x||z){const l=Math.hypot(x,z);ptr.on=false;return[x/l,z/l]}
  if(stick.on){const l=Math.hypot(stick.dx,stick.dy);return l<6?[0,0]:[stick.dx/l*Math.min(1,l/42),stick.dy/l*Math.min(1,l/42)]}
  if(!ptr.on)return[0,0];
  ray.setFromCamera(ndc.set(ptr.x/innerWidth*2-1,1-ptr.y/innerHeight*2),camera);if(!ray.ray.intersectPlane(flat,aim))return[0,0];
  x=aim.x-h.x;z=aim.z-h.z;const l=Math.hypot(x,z);if(l<h.r*.3)return[0,0];const k=Math.min(1,l/(h.r+2.5));return[x/l*k,z/l*k]}
const typing=e=>/^(INPUT|SELECT)$/.test(e.target.tagName||'')&&e.target.type!=='radio';
addEventListener('keydown',e=>{if(typing(e))return;const k=e.key.toLowerCase();keys[k]=1;
  if((k.startsWith('arrow')||k===' ')&&S.mode==='play')e.preventDefault();
  if(S.cards&&S.mode==='play'&&'123'.includes(k)&&!e.repeat)choose(k-1);
  if(!e.repeat&&S.mode==='play'&&!S.pick){if(k==='e'||k==='f')act('spit');if(k==='q')act('vortex');if(k==='t')act('taunt')}if(k==='n'&&!e.repeat)$('tune').click();
  if((k==='p'||k==='escape')&&(S.mode==='play'||S.mode==='paused')&&!e.repeat)pause($('paused').hidden);if(k==='m'&&!e.repeat)$('mute').click()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;ptr.down=boostBtn=false});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){ptr.on=true;ptr.x=e.clientX;ptr.y=e.clientY}
  else if(stick.on&&e.pointerId===stick.id){let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const l=Math.hypot(dx,dy);
    if(l>52){stick.x+=dx*(1-52/l);stick.y+=dy*(1-52/l);dx*=52/l;dy*=52/l}stick.dx=dx;stick.dy=dy;drawStick()}});
canvas.addEventListener('pointerdown',e=>{if(S.mode!=='play')return;if(e.pointerType==='mouse'){if(S.pick)return;if(e.button===2)act('spit');else ptr.down=true;return}if(stick.on)return;Object.assign(stick,{on:true,id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0});ptr.on=false;drawStick()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType==='mouse'&&e.button!==2)ptr.down=false;if(e.pointerId===stick.id&&stick.on){stick.on=false;$('stick').hidden=true}});
function drawStick(){const s=$('stick');s.hidden=false;s.style.left=stick.x+'px';s.style.top=stick.y+'px';s.firstChild.style.transform=`translate(${stick.dx}px,${stick.dy}px)`}
$('spit').addEventListener('pointerdown',e=>{if(S.mode==='play'&&!S.pick)act('spit');e.preventDefault()});
$('vortex').addEventListener('pointerdown',e=>{if(S.mode==='play')act('vortex');e.preventDefault()});
$('tauntb').onclick=()=>{$('tauntb').blur();if(S.mode==='play')act('taunt')};
$('boost').addEventListener('pointerdown',e=>{boostBtn=true;e.preventDefault()});for(const n of ['pointerup','pointercancel','pointerleave'])$('boost').addEventListener(n,()=>boostBtn=false);

/* ───────── State ───────── */
const S={pits:[],balls:[],tally:[0,0,0],cheer:0,snack:0,jobT:0,extra:0,seed:0,sky:'',itemN:0,winner:0,raidT:0,panel:'menu',dare:null,dareAt:0,lived:0,lull:0,wreck:0,sleigh:null,herd:null,hoop:null,launch:null,pin:null,pins:0,pinT:0,king:null,bossAt:0,pick:null,twist:'',quakeT:9,vorT:0,ufo:null,train:null,rank:2,wanted:null,wantT:0,wantSaid:-99,aimed:0,freezer:null,roundLen:1,mode:'menu',kind:'battle',t:0,clock:0,count:0,shake:0,hud:0,cam:{x:0,z:0,d:30,a:0,yaw:0},eaten:0,beep:99,freeze:0,slow:0,truck:null,boss:null,tor:null,fall:null,plan:[],rush:false,goals:[],items:[],itemT:0,booms:[],gained:0};
let msgT=0,fov=40;
const num=n=>Math.floor(n).toLocaleString('en-US'),ord=n=>n+(['th','st','nd','rd'][n%10<4&&(n/10|0)!==1?n%10:0]),mmss=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`;
// `sub` can be a pair: what to say on a touch screen, and what to say with a keyboard
function say(t,sub='',sec=1.2){if(sink){sink.push(['say',t,sub,sec]);return}if(Array.isArray(sub))sub=sub[touch?0:1];const m=$('msg');m.textContent=t;if(sub){const s=document.createElement('small');s.textContent=sub;m.append(s)}m.classList.remove('off');msgT=sec}
const stars=()=>+store.get('stars',0)||0;
const pops=Array.from({length:14},()=>{const e=document.createElement('span');$('pops').append(e);return{e,t:0}});let popAt=0;
function pop(text,x,z,big){if(sink){sink.push(['pop',text,r2(x),r2(z),big?1:0]);return}const p=pops[popAt];popAt=(popAt+1)%pops.length;Object.assign(p,{t:1,x:x+(Math.random()-.5),z,big});p.e.textContent=text}
const pv=new Vector3(),toScreen=(x,y,z)=>{pv.set(x,y,z).project(camera);return[(pv.x+1)/2*innerWidth,(1-pv.y)/2*innerHeight]};

// who is playing: you, any friends in your room, and computer holes in the empty places
function lineUp(kind,dare){
  const l=[{...myLook(),human:true},...net.links.filter(k=>net.host&&k.look).map(k=>({...k.look,human:true,link:k}))];
  const room=kind==='solo'?l.length:kind==='boss'?net.host&&net.bots==='none'?l.length:Math.max(l.length,FIGHT.crew):dare?1+(dare.foes||0):net.host&&net.bots==='none'?l.length:kind==='ball'?8:HOLES;
  RIVALS.forEach((r,i)=>{if(l.length<room)l.push({name:r[0],color:r[1],skin:[0,1,3,2,4,0,5,1,0,4,2][i],hat:RIVAL_HATS[i],ai:true,style:r[2]})});spread(l);
  if(dare?.ball)l.forEach((p,i)=>{p.team=i?2:1;p.color=TEAMS[p.team].shades[0]});
  if(twoTeams(kind)){const n=[0,0,0],cap=Math.ceil(l.length/2);l.forEach((p,i)=>{const w=p.link?p.link.side:i===0?net.side:0;if(p.human)p.team=w||(n[1]<=n[2]?1:2);else p.team=n[1]<n[2]||n[1]===n[2]&&n[1]<cap?1:2;p.color=TEAMS[p.team].shades[kind==='ball'?0:n[p.team]%8];if(kind==='ball'&&p.ai)p.skin=n[p.team]%2?p.team:0;n[p.team]++})}
  return kind==='boss'?castFight(l):l}
// no two holes get the same colour, and whoever is first in the list keeps theirs
const MORE_RIMS=[...RIMS,'#ff9d5c','#9b6bff','#39d0c0','#c8ff5a','#e8c07a','#5affc8','#8fa3ff'];
function spread(l){const used=new Set;for(const p of l){if(used.has(p.color))p.color=MORE_RIMS.find(c=>!used.has(c));used.add(p.color)}return l}
const calledYou=()=>['','You'].includes($('name').value.trim()); // fine alone, no use to anyone else
const myLook=()=>({name:!calledYou()?$('name').value.trim():net.on||net.busy?'Player':'You',color:document.querySelector('[name=rim]:checked')?.value||RIMS[0],skin:+(document.querySelector('[name=skin]:checked')?.value||0),hat:HATS[clamp(+store.get('hat',0)||0,0,HATS.length-1)][2]});
// `from` is what the host sent, when this screen is joining someone else's match
function start(kind,at,from){
  const menu=kind==='menu';if(at>=0)S.dareAt=at;const dare=S.dare=kind==='dare'?DARES[S.dareAt]:kind==='daily'?today():null,pickSky=dare?dare.sky:$('sky').value;clearHoles();loose=[];
  const foot=kind==='ball'||!!dare?.ball;S.sky=from?from.sky:pickSky!=='any'?pickSky:menu?(nye?'night':inWinter()?'snow':'gold'):anySky();setSky(S.sky);buildCity(S.seed=from?from.seed:dare?.seed??(Math.random()*1e9|0),foot);for(const it of S.items)scene.remove(it.g);for(const p of pops){p.t=0;p.e.style.opacity=0}
  Object.assign(S,{mode:menu?'menu':'play',kind,t:0,raidT:0,lived:0,lull:.2,wreck:0,clock:dare?dare.secs:kind==='ball'?FOOT.secs:kind==='battle'||kind==='teams'?MATCH:kind==='mayhem'?MAYHEM:kind==='knockout'?KNOCK.first:kind==='boss'?FIGHT.secs:0,rank:menu?2:dare?dare.rk??2:kind==='boss'?Math.min(8,Math.round(2+S.bossAt*.6)):net.host?BOTS[net.bots]:rank(),wanted:null,wantT:3,wantSaid:-99,aimed:4,freezer:null,roundLen:KNOCK.first,count:menu?0:net.on?6.4:2.4,eaten:0,beep:99,shake:0,freeze:0,slow:0,plan:menu||from?[]:dare?(dare.plan||[]).slice():planFor(kind),rush:false,items:[],itemT:4,booms:[],gained:0,pick:null,vorT:14,lead:null,winner:0,king:null});noCards();
  twist(kind,from?.twist||dare?.tw);layPitch(foot);
  const l=from?from.who.map((p,i)=>({...p,human:!p.ai})):menu?[{...myLook(),name:'',ai:true},...lineUp('battle').slice(1).filter(p=>p.ai)]:lineUp(kind,dare);
  l.forEach((p,i)=>holes.push(makeHole(i,p)));for(const h of holes){if(kind==='ball'&&h.ai&&!net.on&&h.team===holes[0].team)h.iq=FOOT.mates;h.skill=lerp(...TOUGH.pace(h.iq),Math.max(0,h.i-1)/Math.max(6,l.length-2));if(h.ai&&!menu&&!dare&&!from&&!(kind==='boss'&&h.team===2))arm(h)}
  me=seat=menu?null:holes[from?from.you:0];if(me)me.me=true;if(!from)holes.forEach(h=>spawn(h));if(dare?.daily)me.x=me.z=0;
  clearChaos();clearPlugs();if(kind==='mayhem'||kind==='knockout'){const l=S.twist==='giants'?7:3;for(const h of holes){h.mass=GROWTH[l];h.lv=l}}
  if(dare){for(const h of holes){h.lv=h===me?dare.lv:dare.foeLv;h.mass=GROWTH[h.lv]}for(const k of dare.perks||[])me.perks[k]=1;if(dare.each)S.aimed=1e9}
  if(kind==='ball')for(const h of holes){h.lv=FOOT.start;h.mass=GROWTH[h.lv]}
  if(kind==='boss')throne(!from);
  if(menu){holes[0].skill=S.panel==='look'?0:.45;holes.forEach((h,i)=>{h.mass=i?i*40:820;h.lv=levelOf(h.mass)})}
  const evs=from?from.evs:S.plan.map(p=>p[1]),pool=kind==='ball'?FOOT_GOALS.slice():GOALS.filter(g=>(!g.battle||kind!=='solo'&&(kind!=='boss'||g.boss))&&(!g.ev||evs.includes(g.ev))&&(!g.has||objs.some(o=>o.k===g.has))&&!(kind==='knockout'&&g.t.startsWith('Break out')));S.goals=menu?[]:dare?tiers(dare):Array.from({length:3},()=>({...pool.splice(Math.random()*pool.length|0,1)[0],done:false}));
  $('goals').replaceChildren(...S.goals.map(g=>{const li=document.createElement('li'),b=document.createElement('b');li.append((g.t=g.at?.[sky.place]||g.t)+' ',b);g.li=li;return li}));$('goals').classList.remove('tuck');
  const eye=me||holes[0];Object.assign(S.cam,{x:eye.x,z:eye.z,d:menu?86:60,a:menu?1:0});
  for(const id of SCREENS)$(id).hidden=id!==(menu?S.panel:'');document.body.classList.toggle('online',net.on);document.body.classList.toggle('ball',kind==='ball');
  for(const id of ['hud','pauseb','goals','boost','spit','vortex','tauntb'])$(id).hidden=menu;$('bossbar').hidden=true;$('board').hidden=holes.length<2;$('g1').hidden=$('g2').hidden=kind!=='ball';$('l2').textContent=dare?dare.unit[1][0].toUpperCase()+dare.unit[1].slice(1):kind==='solo'?'Eaten':kind==='knockout'?'Round':'Points';$('chain').className='';$('chips').replaceChildren();
  $('stick').hidden=true;stick.on=ptr.down=false;$('msg').classList.add('off');$('msg').hidden=false;msgT=0;$('tags').hidden=menu;setHum(!menu);badges();hud();if(net.host&&!menu)announce()}
const SCREENS=['menu','look','dares','bosses','party','paused','end'];
// online the match can't stop, so the pause screen just opens over it
function pause(on){
  if(!net.on)S.mode=on?'paused':'play';$('paused').hidden=!on;$('ptext').textContent=net.on?'Still playing':'Paused';$('pnote').hidden=!net.on;$('quit').firstChild.textContent=net.on?net.host?'End the match':'Leave the match':'Back to menu';
  $('pauseb').hidden=$('msg').hidden=$('boost').hidden=$('spit').hidden=$('vortex').hidden=$('tauntb').hidden=on;$('pick').hidden=on||!S.cards;if(!net.on)setHum(!on);if(on){ptr.down=boostBtn=false;$('resume').focus()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.mode==='play'&&!net.on)pause(true)});

/* ───────── Eating ───────── */
const METAL=new Set(['car','taxi','van','bus','tanker','gold','light','lamp','ad','bin','post','stop','hydrant','barrier']),WOOD=new Set(['tree','pine','palm','bench','fence','kiosk','bush','table','cart']),SHOPS=new Set(['shop','donut','station','office','tower','flats']);
function loosen(o){if(o.st!==0||o.gr<1||o.fly||o===aloft())return;unhook(o);o.st=1;o.moved=1;o.calm=o.fitT=0;loose.push(o)}
function take(h,o){ // slipped under the street
  o.st=2;o.hole=h;const big=o.d.need>3.9;h.bite=1;if(big)h.full=.45;
  if(o.lamp>=0){lampData[o.lamp]=0;lampTex.needsUpdate=true}
  if(big){const p=clamp(o.d.need/8,.5,1.6);dust(h.x,h.z,h.r*.95,26*p,1+p);rubble(h.x,h.z,h.r*.9,14*p,'#8d8278',p)}
  else if(o.d.need>1.6)dust(h.x,h.z,h.r*.9,5,.7);
  if(big&&h.perks.quake)shock(h.x,h.z,h.r+9,8,maw(h),o);
  tell(h,()=>{if(METAL.has(o.k))sfx.metal();else if(WOOD.has(o.k))sfx.wood();if(SHOPS.has(o.k))sfx.glass();
    if(big){sfx.crumble(clamp(o.d.need/7,.5,1.4));shake(Math.min(1.8,o.d.need*.16))}});if(h===me&&o.d.need>6)slowmo(.5)}
function pay(h,o){
  if(isKing(h)){o.paid=1;if(!o.extra){S.eaten++;goneFrom(o,null)}keep(h,o);feedKing(h,o);if(o.k==='tanker'||o.k==='station')S.booms.push({h,t:.3,p:1.2});return}
  o.paid=1;if(!o.extra){S.eaten++;goneFrom(o,h)}if(h.human||S.kind!=='solo'&&S.mode!=='menu')keep(h,o);if(o.used){tell(h,()=>sfx.gulp(o.d.need,0));return} // no points for eating the same thing twice
  charge(h,VORTEX.perFood*(1+o.d.need*.35));const feed=h.human?1:TOUGH.feed(h.iq);h.ate[o.k]=(h.ate[o.k]||0)+1;h.mass+=o.d.pts*feed;h.boost=Math.min(1,h.boost+BOOST.perFood*(1+o.d.need*.4));
  h.chain++;h.bestChain=Math.max(h.bestChain,h.chain);const [at,mult,win,word]=chainStep(h.chain),pts=Math.round(o.d.pts*feed*(o.k==='lizard'?Math.min(mult,3):h.human?mult:Math.min(mult,TOUGH.chain(h.iq)))*(S.rush?2:1)*(h.frenzy>0?FRENZY.pay:1)*hatPay(h));h.chainT=win*(h.perks.long?2:1);h.score+=pts;if(o.k==='gift')unwrap(h,o);
  const best=at&&h.chain===at;if(h.human){h.pop+=pts;h.popT=.14}
  tell(h,()=>{sfx.gulp(o.d.need,h.chain);if(best){say(word+'!',`Everything counts x${mult}`,.9);sfx.chime([660,880,1100],'square',.05,.04)}
    if(o.k==='gold'){say('Gold truck!',`+${pts} points`,1.6);sfx.chime([784,988,1175,1568,1976])}
    if(o.k==='lizard'){say('You ate the lizard!',`+${pts} points`,2.2);sfx.roar(.6);sfx.chime([523,659,784,1047,1319,1568]);shake(2.2)}else if(o.d.need>5)sfx.burp()});
  if(h.human&&FRENZY.at.includes(h.chain))frenzy(h);
  if(o.k==='gold'||o.k==='lizard'){sparks(h.x,1.5,h.z,o.k==='gold'?60:90,o.k==='gold'?'#ffd24a':'#2ee6c4',1.8);if(h===me&&o.k==='lizard')slowmo(.6);everyone(()=>{if(me!==h)o.k==='gold'?say('Too slow',`${h.name} got the gold truck`,1.6):say(`${h.name} ate the lizard`,'',1.8)})}
  else if(o.d.need>4&&!h.human&&Math.random()<.5)talk(h,pick2(['Nom','Mine!','Tasty','More!']));
  if(o.k==='tanker'||o.k==='station')S.booms.push({h,t:.3,p:o.k==='station'?1.7:1});
  if(S.mode!=='menu')trophy(h,o,pts);const l=levelOf(h.mass);if(l>h.lv){h.lv=l;if(h.human){dust(h.x,h.z,h.r,16,1.3);h.glow=1;tell(h,()=>{say(`Size ${l+1}`,({3:'Cars go down now',5:'Buses fit',6:'Big enough for houses',7:'Flats are on the menu',9:'Jumbo jets go down now',10:'Skyscrapers fit',12:'Go and eat the stadium',13:'Nearly everything fits',14:'The megatower is on the menu',16:'You are a black hole'})[l]||'',1);sfx.chime([523,659,784,1047])})}else learnt(h,l)}}
// shove everything light enough outwards
function shock(x,z,R,pow,max,skip){
  if(S.balls.length&&pow>9)blowBalls(x,z,R,pow);
  let n=0;for(const o of objs){if(o.d.need>max||o.st>1||o===skip||o.gr<1)continue;const dx=o.x-x,dz=o.z-z,d=Math.hypot(dx,dz)||.1;if(d>R)continue;if(o.st===0){if(loose.length>110||n++>70)continue;loosen(o)}
    const f=1-d/R,v=pow*f*R1(.7,1.25)/(.75+o.d.need*.3);o.vx+=dx/d*v;o.vz+=dz/d*v;o.vy+=v*R1(.7,1.1);o.wx+=R1(-5,5)*f;o.wz+=R1(-5,5)*f;o.wy+=R1(-3,3)*f;o.calm=0}}
function boom(b){const {h,p}=b;if(b.show){for(const c of ['#ff4fa0','#ffd21f','#2fc7ff'])sparks(h.x,2,h.z,14,c,1.7);for(const a of holes)if(foes(a,b.by)&&a.alive&&!a.human&&!isKing(a)&&dist(a,h)<a.r+7){a.stun=Math.max(a.stun,1);talk(a,pick2(['Ooh!','Aah!','Pretty!']))}}fireball(h.x,h.z,h.r,p);shock(h.x,h.z,h.r+15*p,17*p,2.7);h.glow=2.5;for(const a of holes)if(!a.human&&foes(a,h)&&a.alive&&!b.sky&&dist(a,h)<h.r+7*p){a.stun=Math.max(a.stun,1.3);talk(a,pick2(['Ow!','Hot!','Hey!']))}if(!me)S.shake=Math.max(S.shake,2.2*p);
  heard(h.x,h.z,60,()=>{shake((b.sky?1.1:2.2)*p);sfx.boom(p*(b.sky?.7:1));buzz(60*p)});tell(h,()=>say('Kaboom!','Everything nearby just got looser',1.4))}

let mags=[]; // holes with a magnet running
function simulate(dt){
  for(let i=loose.length-1;i>=0;i--){
    const o=loose[i];if(o.st!==1){loose.splice(i,1);continue}
    const sh=o.shot;let h=null,gap=1e9;for(const a of holes)if(a.r>.3&&!(sh&&a===sh.h&&sh.t<.5)){const g=Math.hypot(a.x-o.x,a.z-o.z)-a.r;if(g<gap){gap=g;h=a}}
    const d=o.d,H=d.h*o.s*o.sy,over=h&&gap<0&&h.alive,fits=h&&d.need<maw(h);
    if(S.tor)windy(o,dt);const M=sh?null:mags.find(q=>dist(q,o)<q.pull);if(M){const mx=M.x-o.x,mz=M.z-o.z,D=Math.hypot(mx,mz)||1,reach=M.pull;if(D>M.r*.6&&d.need<M.grip){const a=46*dt*(1.15-D/reach);o.vx+=mx/D*a;o.vz+=mz/D*a;o.slick=.1;o.calm=0}else o.slick=1}else o.slick=1;
    if(whirl.length)swirl(o,dt);
    for(const [p,v] of [['x','vx'],['z','vz']])if(Math.abs(o[p])>LIMIT-1){o[v]-=Math.sign(o[p])*42*dt;o.calm=0} // the tide brings things back to where a hole can reach
    if(gap>d.big*Math.max(1,o.sy)*2+.6)h=null;
    if(over&&fits){o.fitT+=dt;const D=Math.hypot(h.x-o.x,h.z-o.z)||1,a=15*dt;o.vx+=(h.x-o.x)/D*a;o.vz+=(h.z-o.z)/D*a;o.slick=.15}else o.fitT=0;
    let k=0;for(let s=0;s<2;s++)k=Math.max(k,stepBody(o,h,dt/2,over&&fits?spinning(h)?.55:.74:1));
    if(sh)flight(o,k,dt);if(o.k==='duck'||o.k==='meteor')skyfall(o,k,dt);if(o.st!==1){loose.splice(i,1);continue}
    if(over&&(o.y<-.05*H||o.fitT>(spinning(h)?.45:d.need>6?1:.8))){take(h,o);loose.splice(i,1);pose(o);continue}
    if(k>5.5&&d.need>1&&S.t>o.nap&&me){heard(o.x,o.z,45,()=>{sfx.thud(clamp(d.need/6,.15,1));if(METAL.has(o.k))sfx.metal();if(d.need>4)shake(d.need*.15)});dust(o.x,o.z,d.big*.5,clamp(d.need*2,3,20),clamp(d.need/4,.4,2));o.nap=S.t+.35;
      if(d.need>4)shock(o.x,o.z,d.big*1.1+3,9,1.9,o)}
    const v=o.vx*o.vx+o.vy*o.vy+o.vz*o.vz+o.wx*o.wx+o.wy*o.wy+o.wz*o.wz;
    o.fuss=v<4&&!over?(o.fuss||0)+dt:0; // something wedged can tremble for ever, so call it settled after a while
    if(v<.12||o.fuss>5){if((o.calm+=dt)>.45||o.fuss>5){o.fuss=0;if(o.y<0&&!over)o.y=halfTall(o);o.st=0;o.nap=S.t+1.1;o.rest=S.t;if(o.k!=='meteor')o.amp=0;loose.splice(i,1)}}else o.calm=0;
    if(!(o.y>-70&&Math.abs(o.x)<400&&Math.abs(o.z)<400)){o.st=3;o.back=S.t+20;loose.splice(i,1);if(S.kind==='solo'&&!o.extra)S.eaten++}
    pose(o)}}

/* ───────── Power-ups ───────── */
const ICON=(()=>{const bolt=new THREE.Shape();[[.15,1],[-.55,-.1],[-.05,-.1],[-.2,-1],[.55,.2],[.05,.2],[.4,1]].forEach((p,i)=>i?bolt.lineTo(...p):bolt.moveTo(...p));const shape=(...p)=>{const s=new THREE.Shape();p.forEach((q,i)=>i?s.lineTo(...q):s.moveTo(...q));return s},up=new THREE.Shape();[[0,1],[-.8,.1],[-.35,.1],[-.35,-.9],[.35,-.9],[.35,.1],[.8,.1]].forEach((p,i)=>i?up.lineTo(...p):up.moveTo(...p));
  const ex=s=>new THREE.ExtrudeGeometry(s,{depth:.28,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2}).translate(0,0,-.14);
  return{magnet:[[new THREE.TorusGeometry(.62,.22,10,22,Math.PI).translate(0,.1,0),0],[new THREE.CylinderGeometry(.22,.22,.5,12).translate(.62,-.13,0),0],[new THREE.CylinderGeometry(.22,.22,.5,12).translate(-.62,-.13,0),0],[new THREE.CylinderGeometry(.225,.225,.26,12).translate(.62,-.5,0),1],[new THREE.CylinderGeometry(.225,.225,.26,12).translate(-.62,-.5,0),1]],
    turbo:[[ex(bolt),0]],quake:[[ex((()=>{const z=new THREE.Shape();[[-1,-.1],[-.55,-.1],[-.3,.75],[.05,-.75],[.35,.35],[.52,-.1],[1,-.1],[1,.14],[.62,.14],[.34,.85],[.05,-.2],[-.3,1.2],[-.72,.14],[-1,.14]].forEach((p,i)=>i?z.lineTo(...p):z.moveTo(...p));return z})()),0]],mega:[[ex(up),0]],shrink:[[ex(up).rotateZ(Math.PI),0]],swap:[[ex(shape([-1,.2],[.35,.2],[.35,-.1],[1,.45],[.35,1],[.35,.7],[-1,.7])),0],[ex(shape([1,-.2],[-.35,-.2],[-.35,.1],[-1,-.45],[-.35,-1],[-.35,-.7],[1,-.7])),1]],
    ink:[[new THREE.SphereGeometry(.62,20,14).translate(0,-.25,0),0],[new THREE.ConeGeometry(.54,1.1,20).translate(0,.62,0),0],[new THREE.SphereGeometry(.2,12,8).translate(.75,.5,0),0],[new THREE.SphereGeometry(.14,12,8).translate(-.8,.2,0),0]],freeze:[0,1,2].flatMap(i=>[[new THREE.CapsuleGeometry(.09,1.7,3,8).rotateZ(i*Math.PI/3),0],...[.55,-.55].map(y=>[new THREE.CapsuleGeometry(.06,.5,3,6).rotateZ(Math.PI/2).translate(0,y,0).rotateZ(i*Math.PI/3),0])])}})();
const pickGeo=new THREE.RingGeometry(1.02,1.16,40).rotateX(-Math.PI/2),beamGeo=new THREE.CylinderGeometry(1,1,7,24,1,true).translate(0,3.5,0);
function dropItem(){
  const me=focus(),keysP=Object.keys(POWERS).filter(k=>S.kind!=='solo'||k!=='freeze'&&!POWERS[k].vs),type=keysP[Math.random()*keysP.length|0];let x,z,ok=false;
  for(let i=0;i<20&&!ok;i++){const a=Math.random()*TAU,d=16+me.r*2+Math.random()*26;x=me.x+Math.cos(a)*d;z=me.z+Math.sin(a)*d;if(Math.random()<.5)x=Math.round(x/PITCH)*PITCH;else z=Math.round(z/PITCH)*PITCH;ok=Math.abs(x)<HALF&&Math.abs(z)<HALF&&S.items.every(o=>Math.hypot(o.x-x,o.z-z)>14)}
  if(ok){cast('item',++S.itemN,type,r2(x),r2(z));placeItem(S.itemN,type,x,z)}}
function placeItem(n,type,x,z){
  const c=POWERS[type].color,g=new THREE.Group(),spinr=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.55,roughness:.25,metalness:.3}),w=new THREE.MeshStandardMaterial({color:'#e8eaee',metalness:.8,roughness:.25});
  for(const [geo,k] of ICON[type]){const q=new THREE.Mesh(geo,k?w:m);q.castShadow=true;spinr.add(q)}spinr.position.y=1.7;
  const beam=new THREE.Mesh(beamGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new Color(c)}},vertexShader:'varying float y,e;void main(){y=uv.y;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying float y,e;uniform vec3 c;void main(){gl_FragColor=vec4(c*pow(max(1.-y,0.),2.2)*e*e*.3,1.);}'})),ring=new THREE.Mesh(pickGeo,new THREE.MeshBasicMaterial({color:new Color(c).multiplyScalar(1.6),transparent:true,opacity:.9,depthWrite:false}));ring.position.y=.06;
  g.add(spinr,beam,ring);g.position.set(x,0,z);scene.add(g);S.items.push({n,type,x,z,g,spinr,t:22})}
function stepItems(dt){
  const wild=S.kind==='mayhem';if((S.itemT-=dt)<0&&S.items.length<(wild?7:4)*crowd()){S.itemT=(S.items.length<2?2.5:5)*(wild?.4:1)/crowd();dropItem()}
  for(const it of S.items.slice()){const s=(1+closest(it).r*.16)*Math.min(1,it.t*2,(22-it.t)*3),got=holes.find(h=>h.alive&&dist(it,h)<h.r+.7*s);if(got){power(it.type,it,got);cast('took',it.n);it.t=0}}showItems(dt)}
function showItems(dt){
  for(let i=S.items.length-1;i>=0;i--){const it=S.items[i];it.t-=dt;if(it.t<=0){scene.remove(it.g);S.items.splice(i,1);continue}const s=(1+me.r*.16)*Math.min(1,it.t*2,(22-it.t)*3);it.g.scale.setScalar(Math.max(.01,s));it.spinr.rotation.y+=dt*2.6;it.spinr.position.y=1.7+Math.sin(S.t*3+it.x)*.16}}
function power(type,it,h){
  const p=POWERS[type],long=h.perks.lucky?2:1,others=holes.filter(q=>foes(q,h)&&!q.outAt);let tip=p.tip;h.powers++;
  if(type==='quake'){shock(h.x,h.z,24+h.r*2.5,11,Math.max(3.2,h.r*FIT));for(let i=0;i<5;i++)dust(h.x,h.z,h.r+i*5,12,1.6);nearby(h,()=>{sfx.crumble(1.3);shake(h===me?2.4:1.2);if(h===me)buzz(120)})}
  else if(type==='freeze'){S.freeze=(h.human?p.secs:3)*long;S.freezer=h;for(const q of others)if(!q.human)talk(q,'Brrr',2)}
  else if(type==='shrink'){for(const q of others)q.small=(h.human?p.secs:4)*long;for(const q of others)if(!q.human&&q.alive)talk(q,pick2(['Eek!','I feel tiny','Hey!']),1.8)}
  else if(type==='ink'){for(const q of others)q.ink=p.secs*(q.human?1:1.4)*long;for(const q of others)if(!q.human&&q.alive)talk(q,pick2(['Who turned off the lights?','My eyes!','Yuck']),1.8)}
  else if(type==='swap'){ // take the size of the biggest hole going, and hand over your own
    const q=others.filter(q=>q.alive&&q.trade<=0).sort((a,b)=>b.lv-a.lv)[0];
    if(q&&q.lv>h.lv&&h.trade<=0){h.tradeLv=q.lv;q.tradeLv=h.lv;h.trade=q.trade=p.secs;tip=`You and ${q.name} swapped sizes`;dust(q.x,q.z,q.r,20,1.4);if(q.human)tell(q,()=>{say('Size swap!',`${h.name} took your size for a bit`,1.6);sfx.shrink();buzz(60)});else talk(q,pick2(['What happened?','Give that back!']),2)}
    else{h.mega=POWERS.mega.secs;tip='Nobody is bigger than you, so grow instead'}}
  else h[type]=p.secs*long;
  if(type==='turbo')h.boost=1;sparks(it.x,1.2,it.z,34,p.color,1);if(!h.human)talk(h,p.name+'!',2);
  tell(h,()=>{say(p.name,tip,1.3);sfx.chime([440,660,880,1320],'sawtooth',.05,.05)});
  if(p.vs||type==='freeze')for(const q of others)if(q.human&&q.alive)tell(q,()=>{if(type==='freeze')say('Chilled!',`${h.name} slowed everyone down`,1.3);if(type==='shrink'){say('Shrunk!',`${h.name} zapped everyone else`,1.4);sfx.shrink()}if(type==='ink'){say('Inked!',`${h.name} squirted you`,1.2);sfx.splat()}})}
/* ───────── One step of the world ───────── */
const rushing=(h,dt)=>{sfx.whoosh();if(Math.random()<dt*40)dust(h.x-h.vx*.05,h.z-h.vz*.05,h.r*.9,1,.7)};
// the parts of a hole that only matter to look at
function settle(h,dt){h.glow*=Math.exp(-3*dt);h.bite*=Math.exp(-7*dt);h.ouch*=Math.exp(-4*dt);h.hop=Math.max(0,h.hop-dt*2.4);if(h.talkT>0)h.talkT-=dt}
function glide(h,x,z,push,cold,dt){
  const sp=speedOf(h.r)*(push?BOOST.speed:1)*(cold?.5:1),k=1-Math.exp(-(h.ai?7:13)*dt);h.vx+=(x*sp+h.px-h.vx)*k;h.vz+=(z*sp+h.pz-h.vz)*k;
  const lim=LIMIT-h.r*.4,nx=clamp(h.x+h.vx*dt,-lim,lim),nz=clamp(h.z+h.vz*dt,-lim,lim);h.vx=(nx-h.x)/dt;h.vz=(nz-h.z)/dt;h.x=nx;h.z=nz;
  for(const p of S.pits){const dx=h.x-p.x,dz=h.z-p.z,d=Math.hypot(dx,dz)||1,g=p.r+h.r+.6;if(d<g){h.x=p.x+dx/d*g;h.z=p.z+dz/d*g}}} // nobody can fill a goal by sitting in it
const slim=()=>innerWidth<=700&&innerWidth<innerHeight*1.3; // an upright phone, as in the style sheet
function step(real){
  if(S.pits.length&&S.mode==='play')for(let n=S.balls.length;n<(S.dare?.balls||1);n++)newBall(0,!!S.dare);
  if(S.mode==='play')stepOffers();if(S.pick&&S.count<=0)return;
  let dt=real;if(S.slow>0){S.slow-=real;dt*=.34}
  S.t+=dt;const playing=S.mode==='play',battle=S.kind!=='solo';
  if(playing){
    if(S.pick);else if(S.count>0){const b=Math.ceil(S.count/.8);if(b!==S.beep&&b<=3){S.beep=b;everyone(()=>{say(String(b),S.dare?S.dare.rule:S.twist?`${TWISTS[S.twist][0]}! ${TWISTS[S.twist][1]}.`:S.king?`${S.king.h.name}. ${S.king.B.line}`:S.kind==='ball'?b===3?`You are on the ${TEAMS[me.team].name.toLowerCase()}.`:b===2?`Push the ball into the ${me.team===1?'blue':'red'} hole.`:'Boost into it for a hard shot.':S.kind==='teams'?`You are on the ${TEAMS[me.team].name.toLowerCase()}.`:b===3?`${sky.name}. ${S.kind==='solo'?'Clear the whole city.':net.on?'Most points wins.':`Rank ${S.rank+1}, ${RANKS[S.rank]}.`}`:'',.9);sfx.beep(440)})}
      S.count-=dt;if(S.count<=0){everyone(()=>{say('Go!','',.7);sfx.beep(880)});S.beep=99}}
    else if(battle){const ko=S.kind==='knockout',fb=S.kind==='ball';if(!stopped())S.clock-=dt;const c=Math.ceil(S.clock);if(c<=(ko?5:10)&&c>=0&&c<S.beep){S.beep=c;everyone(()=>sfx.beep(c<=3?880:660))}
      if(!ko&&!fb&&!S.dare&&!S.king&&!S.rush&&S.clock<RUSH&&S.clock>0){S.rush=true;everyone(()=>{say('Double points!','Last 20 seconds',1.6);sfx.chime([523,523,784,1047],'square',.09,.05)})}
      if(S.clock<=0&&(!fb||fullTime())){S.clock=0;if(ko)knock();else finish()}
      S.aimed-=dt;if(!S.dare)wanted(dt)}
    else{S.clock+=dt;if(S.eaten>=total)finish()}}
  const live=!playing||S.count<=0,over=S.mode==='over';if(playing&&live)stepVortex(dt);else{whirl=[];if(over)showVortex(dt)}S.freeze=Math.max(0,S.freeze-dt);
  for(const h of holes){
    for(const k of ['mega','magnet','turbo','small','ink','trade','frenzy'])h[k]=Math.max(0,h[k]-dt);settle(h,dt);
    if(h.chain&&(h.chainT-=dt)<0)h.chain=0;h.cool-=dt;h.stun=Math.max(0,h.stun-dt);h.safe=Math.max(0,h.safe-dt);
    if(!h.alive){h.r=Math.max(0,h.r-dt*h.r*9-dt);h.vx=h.vz=0;h.wait-=dt;if(h.wait<=0&&!over){spawn(h,true);tell(h,()=>say('Back in!','',.8))}continue}
    h.r+=(goalR(h)-h.r)*(1-Math.exp(-7*dt));const cold=me&&S.freeze>0&&foes(h,S.freezer),ice=cold&&!h.human||h.stun>0;if(live&&playing&&!over&&!h.human&&!ice&&!isKing(h)){if(h.ink<=0)trigger(h,dt);tempted(h,dt)}
    const [x,z]=!live||over||ice?[0,0]:isKing(h)?kingBrain(h,dt):h.ai?(S.pits.length?ballBrain:brain)(h,dt):h.link?h.link.steer(h):steer(h),push=h.boosting&&(x||z);if(x||z){const l=Math.hypot(x,z);h.fx=x/l;h.fz=z/l}
    if(push){if(!(h.turbo>0))h.boost=Math.max(0,h.boost-BOOST.drain*dt);if(h===me)rushing(h,dt);if(h.perks.dozer&&h.dozeT<S.t){h.dozeT=S.t+.3;shock(h.x+h.fx*(h.r+2),h.z+h.fz*(h.r+2),h.r*.8+6,10,h.r*1.15);dust(h.x+h.fx*h.r,h.z+h.fz*h.r,h.r*.7,6,1.1);nearby(h,()=>{sfx.thud(.35);shake(.35)})}}else h.boost=Math.min(1,h.boost+BOOST.refill*(S.kind==='mayhem'||S.pits.length?5:1)*(h.perks.rocket?4:1)*dt);
    glide(h,x,z,push,cold,dt)}
  if(playing&&live){chaos(dt);stepTwist(dt);stepDare(dt);if(holes.length>1)ram()}const scary=S.boss||S.tor||S.ufo||S.herd||S.hoop?holes.concat(S.boss?{x:S.boss.o.x,z:S.boss.o.z,r:5,alive:true,me:1}:[],S.ufo?{x:S.ufo.o.x,z:S.ufo.o.z,r:3,alive:true,me:1}:[],S.tor||[],scares()):holes;
  drive(dt,S.t);stroll(dt,scary);graze();
  mags=live?holes.filter(q=>{if(!q.alive||!(q.magnet>0||q.perks.reach))return false;const m=q.magnet>0;const v=q.perks.hoover;q.pull=m?q.r*1.7+10:v?q.r*1.6+7:q.r*1.3+3;q.grip=q.r*(m?FIT:v?.8:.5);return true}):[];
  for(const o of objs){
    if(o.st===0){
      if(o.shook){o.shook=0;pose(o)}if(o.gr<1){o.gr=Math.min(1,o.gr+dt*2.2);if(!o.mv)pose(o);continue}if(!live)continue;
      if(o.moved&&!o.held&&me&&S.kind!=='solo'&&S.t-o.rest>15&&lonely(o)){o.st=3;o.back=S.t+1;continue} // tidy up knocked-over things once you've moved on
      if(o.k==='meteor'&&o.amp>0){o.amp=Math.max(0,o.amp-dt*.4)}
      if(mags.length&&loose.length<140&&mags.some(q=>o.d.need<q.grip&&dist(q,o)<q.pull)){loosen(o);continue}
      if(o.fly||o===aloft())continue;for(const h of holes){if(!h.alive)continue;const dx=h.x-o.x,dz=h.z-o.z,r=h.r;if(dx>r||dx<-r||dz>r||dz<-r||dx*dx+dz*dz>r*r)continue;const need=o.d.need;
        if(need<maw(h)||(need<r*1.35&&o.k!=='lizard'&&S.t>o.nap&&loose.length<130)){loosen(o);break}
        if(h===me&&!o.mv&&need<r*3){o.shook=1;pose(o,(Math.random()-.5)*.05,(Math.random()-.5)*.05)}else if(h===me&&o.mv&&!o.mv.walk)sfx.honk()}
    }else if(o.st===2){
      stepCaught(o,o.hole,dt);const h=o.hole,t=halfTall(o);if(!o.paid&&(o.y<-t*.55-.25||h.r<.05))pay(h,o);
      if(o.y<-t-h.r*2.2-6||h.r<.05){o.st=3;o.back=S.t+REGROW[0]+Math.random()*REGROW[1];if(o.k==='gold')S.truck=null}else pose(o)}
    else if(o.st===3&&!o.held&&S.kind!=='solo'&&S.t>o.back)regrow(o,S.t,holes)}
  simulate(dt);stepPlugs(dt);
  for(let i=S.booms.length-1;i>=0;i--){const b=S.booms[i];if((b.t-=dt)<0){S.booms.splice(i,1);boom(b)}}
  if(live&&!over)for(const a of holes)if(a.alive)for(const b of holes)if(foes(b,a)&&b.alive&&b.r>.6&&!(b.free>S.t)&&a.r>b.r*(S.pits.length?FOOT.gap:spinning(a)?VORTEX.level:BIGGER)&&Math.hypot(a.x-b.x,a.z-b.z)<a.r-b.r*.25){
    if(isKing(b)&&(!(S.king.down>0)||!a.human&&crewWaits()))continue;
    if(b.perks.life&&b.slips<(b.perks.nine?9:2)){b.slips++;const [x,z]=[b.x,b.z];spawn(b,true);b.safe=2;sparks(x,.5,z,26,b.color,1.2);tell(b,()=>{const n=(b.perks.nine?9:2)-b.slips;say('Slipped away!',n>1?`${n} escapes left`:n?'One more escape left':'No escapes left',1.6)});tell(a,()=>say('Slippery!',`${b.name} got away`,1.2));continue}
    const ko=S.kind==='knockout',rev=a.human&&a.grudge===b,pay2=(rev?2:1)*(b===S.wanted?2:1),gain=Math.round(15+b.mass*.12)*pay2;b.alive=false;b.wait=ko||S.pits.length?1.6:S.king&&b.team===2?1e9:3;b.killer=a;b.mash=0;b.eatenN++;b.lost=ko?0:Math.ceil(b.score*.25);b.small=b.trade=0;b.mass=S.king&&b.team===1?Math.max(GROWTH[FIGHT.lv],b.mass*.85):Math.floor(b.mass*(S.pits.length?.95:.65));b.score=ko?0:Math.floor(b.score*.75);cast('eaten',b.i,a.i);b.lv=levelOf(b.mass);b.chain=0;const hatN=giveHats(a,b,99);a.mass+=gain;a.score+=gain*2;a.holes++;a.bite=1;a.lv=Math.max(a.lv,levelOf(a.mass));
    dust(b.x,b.z,b.r,18,1.5);sparks(b.x,.5,b.z,26,b.color,1.2);
    if(rev)a.grudge=null;tell(a,()=>{pop('+'+gain*2,a.x,a.z,1);say(rev?'Revenge!':`You swallowed ${b.name}`,hatN?hatWord(a.hats.length):pay2>1?`${b.name} paid double`:'',1.4);sfx.chime([392,523,784])});
    if(b.human){b.grudge=a;if(!a.human)talk(a,pick2(['Delicious','Got you!','Crunchy','Too slow!']),2.5);tell(b,()=>{say('Swallowed!',ko?`${a.name} wiped out your round`:S.dare?`${a.name} got you`:['Tap Spit as fast as you can to break out','Mash E to break out'],2.4);tone(300,50,.9,'sawtooth',.16);shake(1.2)});if(S.dare?.frail){finish();break}}
    if(isKing(a))S.king.hp=Math.min(S.king.max,S.king.hp+S.king.max*.012);if(isKing(b)){beatKing(a);break}
    if(ko&&holes.filter(h=>!h.outAt).length===2){knock(b);break}}
  if(me&&playing&&live&&!S.dare)stepItems(dt);
  for(const h of holes)if(h.pop&&(h.popT-=dt)<=0){tell(h,()=>pop('+'+num(h.pop),h.x,h.z-h.r*.4,h.pop>40));h.pop=0}
  if(me&&playing)checkGoals();
  tick(real,dt);
  if(S.mode==='menu'&&S.t>80&&S.panel!=='look'&&S.panel!=='party')start('menu')}
function tick(real,dt){newYear(dt);if(msgT>0&&(msgT-=real)<=0)$('msg').classList.add('off');movePuffs(dt);moveBits(dt,holes)}
function checkGoals(){for(const g of S.goals)if(!g.done&&g.v(me)>=g.n&&S.mode==='play'){g.done=true;if(g.tier){tierUp(g);continue}S.gained++;store.set('stars',stars()+1);say('Goal done',g.t,1.5);sfx.chime([784,988,1319]);$('goals').classList.remove('tuck')}}

/* Arrow: the gold truck, or in solo the nearest leftover once the city is nearly clear */
const arrow=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,-1,-.75,0,.3,0,0,.02,0,0,-1,0,0,.02,.75,0,.3],3)),new THREE.MeshBasicMaterial({color:'#ffb000',side:THREE.DoubleSide,depthTest:false,transparent:true}));
arrow.renderOrder=6;arrow.visible=false;scene.add(arrow);let left=null;
function guide(){
  const K=S.king,far=K&&K.h.alive&&dist(K.h,me)>me.r*3+22?K.h:null;const bl=S.pits.length?ballFor(me)?.o:null;let t=bl?dist(bl,me)>me.r+9?bl:null:K?.down>0?far:S.pin&&dist(S.pin.o,me)>me.r*2+12?S.pin.o:S.truck&&S.truck.st<2?S.truck:S.ufo&&S.ufo.o.st<2&&dist(S.ufo.o,me)>10+me.r?S.ufo.o:S.train&&S.train.cars.some(o=>o.st===0)?S.train.cars.find(o=>o.st===0):S.boss&&S.boss.o.st<2&&dist(S.boss.o,me)>16+me.r*2?S.boss.o:S.sleigh&&dist(S.sleigh,me)>14+me.r?S.sleigh:S.launch&&!S.launch.go&&dist(S.launch.o,me)>9+me.r?S.launch.o:S.hoop&&dist(S.hoop.o,me)>14+me.r?S.hoop.o:S.herd?S.herd.list.find(o=>o.st===0):null;if(!t&&!S.pin)t=far;
  if(!t&&S.kind==='solo'&&S.eaten>total*.8){if(!left||left.st>1||S.t-left.seen>.4||S.t<left.seen){let b=1e9;left=null;for(const o of objs)if(o.st<2&&!o.extra){const d=Math.hypot(o.x-me.x,o.z-me.z);if(d<b){b=d;left=o}}if(left)left.seen=S.t}t=left}
  arrow.visible=!!t&&S.mode==='play'&&me.alive;if(!arrow.visible)return;
  const dx=t.x-me.x,dz=t.z-me.z,d=Math.hypot(dx,dz)||1,k=me.r*1.1+1.6+me.r*.12;arrow.position.set(me.x+dx/d*k,.2,me.z+dz/d*k);arrow.rotation.y=Math.atan2(-dx,-dz);arrow.scale.setScalar(.9+me.r*.16)}

/* ───────── Camera and drawing ───────── */
// whose hole the camera follows: yours, whoever swallowed you, or the leader once you are out
const eyesOf=h=>h.outAt?ranking()[0]:!h.alive&&h.killer?h.killer:h;
const ahead_=new Vector3();
// what to point the camera at. With a boss close by, step back and lean towards it so that you can both be seen
const lean={k:0,x:0,z:0,d:0};
function framed(f,dt){
  if(S.pits.length&&me)return pitchView(f,dt);const K=S.king,d=camOf(f.r),D=K&&K.h.alive&&K.h!==f?dist(K.h,f):1e3,k=clamp(2-D/40,0,1);lean.k+=(k-lean.k)*(1-Math.exp(-2.5*dt));if(!K)lean.k=0;if(lean.k<.002)return{x:f.x,z:f.z,d};
  if(D<1e3){lean.x=(K.h.x-f.x)*.36;lean.z=(K.h.z-f.z)*(K.h.z<f.z?.5:.4);lean.d=38+Math.min(D,80)*.85+K.h.r*1.35}return{x:f.x+lean.x*lean.k,z:f.z+lean.z*lean.k,d:Math.max(d,lerp(d,lean.d,lean.k))}}
// other things people run from
const scares=()=>[S.herd?.list.find(o=>o.st===0),S.hoop?.o].filter(Boolean).map(o=>({x:o.x,z:o.z,r:4,alive:true,me:1}));
function draw(dt){
  const wide=innerWidth/innerHeight,f=me?eyesOf(me):holes[0],menu=S.mode==='menu',tall=wide<1?1+(1-wide)*.75:1,c=S.cam,look=menu&&S.panel==='look';
  const at=framed(f,dt);c.d+=((look?40:menu?86:at.d*(f.vor>0?1.22:1))*tall-c.d)*(1-Math.exp(-3*dt));const q=1-Math.exp(-(menu?2:9)*dt);c.x+=(at.x-c.x)*q;c.z+=(at.z-c.z)*q;
  const aside=menu||!$('end').hidden?1:0;c.a+=(aside-c.a)*(menu?1:1-Math.exp(-4*dt));const d=c.d,big=!slim();
  c.yaw=menu?.5+(calm?0:S.t*.035):0;const cy=Math.cos(c.yaw),sy=Math.sin(c.yaw),px=big?-d*.17*c.a:0,pz=big?0:d*(menu?.3:.24)*c.a,tx=c.x+px*cy+pz*sy,tz=c.z-px*sy+pz*cy;
  S.shake*=Math.exp(-4.5*dt);const j=calm?0:S.shake*(.25+d*.006),jx=(Math.random()-.5)*j,jy=(Math.random()-.5)*j;
  fov+=((f===me&&!calm?f.vor>0?50:f.boosting?46:40:40)-fov)*(1-Math.exp(-6*dt));post.ab=fov>41?Math.min(.055,(fov-40)*.012)*(f.vor>0?.45:1):0;
  const high=menu&&!look&&(place.hop||nye&&sky.night>.5)?1:0,a=look?.72:menu?high?.27:.5:.95;camera.fov=fov;camera.near=d*.12;camera.far=menu?900:d*6;camera.aspect=wide;camera.updateProjectionMatrix();
  camera.position.set(tx+jx+Math.cos(a)*d*sy,Math.sin(a)*d+jy,tz+Math.cos(a)*d*cy);camera.lookAt(tx+jx,high*d*.15,tz);camera.updateMatrixWorld();
  dome.position.copy(camera.position);dome.scale.setScalar(camera.far*.5);
  const reach=menu?190:d*.72*Math.max(1,Math.min(wide,2.2)*.8)+4,e=menu?110:reach*1.02,sc=sun.shadow.camera;
  sun.target.position.set(tx,0,tz-(menu?0:d*.1));const away=Math.max(190,e*1.5);sun.position.copy(sun.target.position).addScaledVector(SUN,away);sc.left=sc.bottom=-e;sc.right=sc.top=e;sc.near=20;sc.far=away*2+40;sc.updateProjectionMatrix();
  S.drawn=show(tx,tz-(menu?0:d*.12),reach,menu?0:d,menu?camera.getWorldDirection(ahead_).setY(0).normalize():null);let hn=0;for(const h of holes)if(h.r>.02&&hn<HOLES&&(menu||Math.hypot(h.x-tx,h.z-tz)<reach*1.35+h.r*1.6))holeU[hn++].set(h.x,h.z,h.r);for(const p of S.pits)if(hn<HOLES)holeU[hn++].set(p.x,p.z,p.r);U.uHN.value=hn;beams(tx,tz,reach);U.uT.value=S.t;
  if(rainMesh.visible){const u=rainMesh.material.uniforms;u.c.value.set(tx,0,tz);u.d.value=d}
  if(snowMesh.visible){const u=snowMesh.material.uniforms;u.c.value.set(tx,0,tz);u.d.value=d;u.px.value=renderer.getPixelRatio()*innerHeight*.012}
  let danger=0;
  holes.forEach(h=>{const r=h.r;h.g.position.set(h.x,0,h.z);h.g.visible=r>.02;const dep=r*2.2+5;h.shaft.scale.set(r,dep,r);h.pit.scale.set(r,1,r);h.pit.position.y=-dep;
    for(const m of [h.shaft,h.pit]){const u=m.material.uniforms;u.c0.value.set(h.x,0,h.z);u.uR.value=Math.max(r,.01);u.uDep.value=dep}
    for(const m of h.rims){m.scale.set(r,1,r);const u=m.material.uniforms;u.g.value=1+h.glow+(h.boosting?.6:0);if(h===me)u.p.value=h.lv>=RADII.length-1?1:(h.mass-GROWTH[h.lv])/(GROWTH[h.lv+1]-GROWTH[h.lv])}
    if(h.teeth){const k=r*(1-.14*h.bite);h.teeth.scale.set(k,r,k)}
    if(!me)return;const seen=h.alive&&h!==me;h.tag.style.display=seen?'':'none';if(!seen)return;
    const words=h.talkT>0?h.words:(h===S.wanted?'Wanted: ':h===S.lead?'1st ':'')+h.name,pal=!foes(h,me);if(h.tag.textContent!==words)h.tag.textContent=words;const wide_=S.pits.length?FOOT.gap:BIGGER,bigger=h.r>me.r*wide_,smaller=me.r>h.r*wide_;h.tag.className=(S.freeze>0&&h!==S.freezer?'ice':h.stun>0?'hurt':S.pits.length?'t'+h.team:pal?'pal':bigger?'bad':smaller?'good':'')+(h.talkT>0?' says':'');const c_=h.crest,[x,y]=c_?toScreen(c_.x,c_.y+c_.s*1.5,c_.z-c_.s*.6):toScreen(h.x,h.r*.42,h.z-h.r*1.15);h.tag.style.transform=`translate(${x}px,${y}px) translate(-50%,-110%)`;
    if(bigger&&!pal&&me.alive&&S.freeze<=0)danger=Math.max(danger,clamp(1.25-(Math.hypot(h.x-me.x,h.z-me.z)-h.r)/(me.r+9),0,1))});
  if(me)danger=Math.max(danger,me.ouch*1.2);post.hurtA+=((S.mode==='play'?danger*.75:0)-post.hurtA)*Math.min(1,dt*6);post.hurt.set('#c00a04');
  U.uP.value.set(f.x,0,f.z);U.uR.value=f.r;{const k=S.king?.h;U.uKg.value.set(k?.x||0,k?.z||0,k?.r||1,k&&!menu&&k.alive&&k!==f&&dist(k,f)<95?1:0)}for(const n in KIND){const t=KIND[n];t.mat.userData.on.value=menu&&!look?t.h>14?2:0:n!=='lizard'&&n!=='pinata'&&t.h>2.5&&t.need>=f.r*FIT?1:0}
  for(const p of pops){if(p.t<=0)continue;p.t-=dt*1.25;const [x,y]=toScreen(p.x,1,p.z),u=1-Math.max(0,p.t);p.e.style.opacity=Math.min(1,Math.max(0,p.t)*3);p.e.style.transform=`translate(${x}px,${y-u*70}px) translate(-50%,-50%) scale(${(p.big?1.7:1)*(calm?1:Math.min(1,.5+u*5))})`}
  const ink=me&&S.mode==='play'?clamp(me.ink*1.5,0,1):0;if(ink!==S.inkA){S.inkA=ink;$('ink').hidden=!ink;$('ink').style.opacity=ink}
  faces(dt);stackHats(dt);if(me)guide();else arrow.visible=false;if((S.hud-=dt)<0)hud();post.draw()}

const txt=(e,v)=>{if(e.textContent!==v)e.textContent=v};
function hud(){
  S.hud=.1;if(!me||!$('end').hidden)return;const top=me.lv>=(S.pits.length?FOOT.cap:GROWTH.length-1);
  txt($('size'),top?'Max':String(me.lv+1));txt($('pts'),S.dare?String(Math.max(0,Math.floor(S.dare.v(me)))):S.kind==='solo'?Math.floor(S.eaten/total*100)+'%':num(me.score));
  $('bar').firstChild.style.width=(top?100:(me.mass-GROWTH[me.lv])/(GROWTH[me.lv+1]-GROWTH[me.lv])*100)+'%';$('tank').firstChild.style.width=(me.turbo>0?1:me.boost)*100+'%';$('boost').style.setProperty('--b',(me.turbo>0?1:me.boost)*100+'%');
  txt($('clock'),S.kind==='ball'&&S.clock<0?'+'+mmss(-S.clock):mmss(S.kind!=='solo'?Math.ceil(S.clock):S.clock));if(S.kind==='ball'){txt($('g1'),String(S.tally[1]));txt($('g2'),String(S.tally[2]));for(const t of [1,2])$('g'+t).classList.toggle('mine',me.team===t)}$('clock').classList.toggle('low',S.kind!=='solo'&&S.clock<=(S.kind==='knockout'?5:RUSH)&&S.mode==='play'&&S.count<=0);
  document.body.classList.toggle('watching',!!me.outAt&&S.mode==='play');
  const [,m,w]=chainStep(me.chain),ch=$('chain');ch.className=m>1&&S.mode==='play'?'on m'+m:'';if(m>1){txt(ch.children[0],'x'+m);txt(ch.children[1],me.chain+' in a row');ch.children[2].firstChild.style.width=clamp(me.chainT/w/(me.perks.long?2:1),0,1)*100+'%'}
  for(const g of S.goals){txt(g.li.lastChild,g.done?'done':g.tier?`${g.tier} star${g.tier>1?'s':''}`:`${Math.min(g.n,g.v(me))}/${g.n}`);g.li.classList.toggle('done',g.done)}if(slim()&&!S.dare&&S.t>9&&!S.goals.some(g=>g.done&&S.t-(g.at??=S.t)<3))$('goals').classList.add('tuck');
  const acts=[['frenzy',me.frenzy],['magnet',me.frenzy>0?0:me.magnet],['turbo',me.frenzy>0?0:me.turbo],['mega',me.mega],['freeze',S.freezer===me?S.freeze:0],['small',me.small],['ink',me.ink],['trade',me.trade]].filter(a=>a[1]>0),box_=$('chips');if(box_.children.length!==acts.length||acts.some((a,i)=>box_.children[i].dataset.k!==a[0]))box_.replaceChildren(...acts.map(([k])=>{const e=document.createElement('li');e.dataset.k=k;e.style.setProperty('--c',CHIPS[k][1]);e.append(CHIPS[k][0],document.createElement('i'));return e}));
  acts.forEach(([k,t],i)=>box_.children[i].lastChild.style.width=Math.min(1,t/CHIPS[k][2])*100+'%');
  const vb=$('vortex'),full=me.charge>=1;vb.classList.toggle('ready',full);vb.style.setProperty('--v',(me.vor>0?me.vor/VORTEX.secs:me.charge)*100+'%');txt(vb.children[1],me.vor>0?'Pulling':full?'Ready':Math.floor(me.charge*100)+'%');
  const am=me.belly[me.belly.length-1],sp=$('spit');sp.classList.toggle('ready',!!am);txt(sp.children[1],am?KIND[am.k].one:'nothing yet');[...sp.children[2].children].forEach((e,i)=>e.className=i<me.belly.length?'f':'');
  const bb=$('bossbar'),bo=S.boss,K=S.king,P=S.pin,stuck=!me.alive&&me.killer&&!me.outAt&&S.kind!=='knockout'&&!S.dare;bb.hidden=!bo&&!stuck&&!K&&!P||S.mode!=='play';bb.classList.toggle('king',!!K&&!stuck);bb.style.setProperty('--k',K?K.h.color:'#fff');if(stuck){txt(bb.firstChild,touch?'Tap Spit to break out!':'Mash E to break out!');bb.classList.remove('fits');bb.lastChild.firstChild.style.width=Math.min(1,me.mash/BREAKOUT)*100+'%';txt(sp.children[1],'Break out!');sp.classList.add('ready')}else if(K){const d=K.down>0;txt(bb.firstChild,d?`Swallow ${K.h.name} now!`:K.h.name);bb.classList.toggle('fits',d);bb.lastChild.firstChild.style.width=(d?K.down/FIGHT.down:K.hp/K.max)*100+'%'}else if(P){txt(bb.firstChild,'Giant piñata');bb.classList.remove('fits');bb.lastChild.firstChild.style.width=clamp(P.hp/P.max,0,1)*100+'%'}else if(bo){const need=KIND.lizard.need,fits=need<me.r*FIT;txt(bb.firstChild,fits?'Swallow the lizard now!':'Giant lizard');bb.classList.toggle('fits',fits);bb.lastChild.firstChild.style.width=clamp((need-me.r*FIT)/(LIZARD.need-me.r*FIT),0,1)*100+'%'}
  if(S.kind==='knockout'&&S.mode==='play'){const l=holes.filter(h=>!h.outAt).sort((a,b)=>a.score-b.score||a.human-b.human)[0]||me,early=S.clock>S.roundLen-2;bb.hidden=S.count>0;txt(bb.firstChild,early?'Last place gets filled in':l===me?'You are last!':`${l.name} is last`);bb.classList.remove('fits');bb.classList.toggle('risk',l===me&&!early);bb.lastChild.firstChild.style.width=clamp(S.clock/S.roundLen,0,1)*100+'%'}else bb.classList.remove('risk');
  radar();if(holes.length>1){const r=ranking().filter(h=>(!h.outAt||h===me)&&!(S.king&&h.team===2)),n=slim()||innerHeight<500?3:5;S.lead=S.king?null:r[0];let l=r.slice(0,n);if(!l.includes(me))l=[...r.slice(0,n-1),me];if(twoTeams(S.kind))l=l.slice(0,3).includes(me)?l.slice(0,3):[...l.slice(0,2),me];list($('board'),l,r);if(S.kind==='teams')$('board').prepend(...teamRows())}}
const teamSum=t=>S.kind==='ball'?S.tally[t]:holes.reduce((n,h)=>n+(h.team===t?h.score:0),0);
function teamRow(t){const li=document.createElement('li'),s=document.createElement('span'),b=document.createElement('b');li.className='team'+(me.team===t?' mine':'');li.style.setProperty('--c',TEAMS[t].c);s.textContent=TEAMS[t].name.split(' ')[0];b.textContent=num(teamSum(t));li.append(s,b);return li}
const teamRows=()=>[teamRow(me.team),teamRow(3-me.team)];
function list(el,l,all){el.replaceChildren(...l.map(h=>{const li=document.createElement('li'),s=document.createElement('span'),b=document.createElement('b');li.style.setProperty('--c',h.color);li.className=(h===me?'you':h.link||net.guest&&h.human?'pal':'')+(h===S.wanted?' wanted':'');s.textContent=`${all.indexOf(h)+1}. ${h.name}`;b.textContent=h.note??num(h.score);li.append(s,b);return li}))}

function finish(){
  if(S.mode==='over')return;S.pick=null;noCards();S.mode='over';for(const h of holes)h.boosting=false;S.winner=twoTeams(S.kind)?teamSum(1)>=teamSum(2)?1:2:S.king?S.king.won?1:2:0;
  if(S.kind==='knockout'){const r=ranking();for(const h of r)h.note=h.outAt?mmss(h.outAt):h===r[0]&&!holes.some(q=>q!==h&&!q.outAt)?'winner':'still in'}
  if(net.host)tellOver();wrapUp(awards())}
// the end of the match on this screen
function wrapUp(prizes){
  setHum(false);S.mode='over';noCards();if(!$('paused').hidden)pause(false);const daily=!!S.dare?.daily;$('enext').hidden=$('estar').hidden=$('eshare').hidden=true;$('tomenu').firstChild.textContent=net.host?'Room':net.guest?'Leave':S.king?'All bosses':S.dare&&!daily?'All dares':'Menu';$('again').firstChild.textContent=S.dare?'Try again':'Play again';$('again').hidden=net.guest;$('ewait').hidden=!net.guest;$('eawards').replaceChildren();if(daily)endDaily();else if(S.dare)endDare();else if(S.king)endBoss(prizes);else endMatch(prizes);prize();
  if(S.dare)say(!daily&&S.goals[2].done?'Three stars!':S.dare.frail&&!me.alive?'Swallowed!':'Time!','',1);
  setTimeout(()=>{if(S.mode==='over'){for(const i of ['hud','pauseb','goals','boost','spit','vortex','tauntb','bossbar'])$(i).hidden=true;$('chain').className='';$('chips').replaceChildren();$('msg').classList.add('off');$('end').hidden=false;$(!$('enext').hidden?'enext':net.guest?'tomenu':'again').focus()}},nye&&!S.dare&&!S.king&&S.kind!=='solo'&&S.kind!=='knockout'?2700:1300)}
// what your stars have just unlocked, or what comes next
function prize(){const st=stars(),all=[...SKINS.map(s=>[s[0]+' hole',s[1]]),...HATS.filter(h=>!h[3]).map(h=>[h[0],h[1]])].sort((a,b)=>a[1]-b[1]),fresh=all.filter(s=>s[1]>st-S.gained&&s[1]<=st),next=all.find(s=>s[1]>st);
  $('estars').textContent=fresh.length?`Unlocked: ${fresh.map(s=>s[0]).join(' and ')}. Put it on from the menu.`:next?`${next[1]-st} more star${next[1]-st>1?'s':''} to unlock: ${next[0]}.`:'You have unlocked everything there is.'}
function prizeList(l){$('eawards').replaceChildren(...honours(l||[]).map(a=>{const li=document.createElement('li'),b=document.createElement('b'),h=holes[a.i];li.style.setProperty('--c',h.color);b.textContent=a.t;li.append(b,` ${h===me?'You':h.name} ${a.s}`);return li}))}
function goalLine(g){const li=document.createElement('li');li.className=g.done?'done':'';li.textContent=g.t+(g.done?'':` (${Math.min(g.n,g.v(me))} of ${g.n})`);return li}
const sentence=l=>l.length>1?l.slice(0,-1).join(', ')+' and '+l.at(-1):l[0];
function endMatch(prizes){
  const solo=S.kind==='solo',ko=S.kind==='knockout',fb=S.kind==='ball',tm=twoTeams(S.kind),r=ranking(),pl=r.indexOf(me)+1,won=tm?S.winner===me.team:pl===1,key=ko?'knock':solo?'solo2':S.kind==='mayhem'?'mayhem':fb?'ball':tm?'teams':'battle2',old=net.on?0:+store.get(key,0),val=solo?S.clock:me.score,rec=!net.on&&!ko&&!tm&&(!old||(solo?val<old:val>old));if(rec)store.set(key,Math.round(val));if((ko||tm)&&won&&!net.on)store.set(key,old+1);
  if(net.on&&holes.length>1){store.set('games',(+store.get('games',0)||0)+1);if(won)store.set('wins',(+store.get('wins',0)||0)+1)}
  $('erank').hidden=solo;const w=+store.get('wins',0)||0,g=+store.get('games',0)||0;if(!solo)$('erank').textContent=net.on?`Online wins: ${w} of ${g}.`:tm?climb(won?1:4,1):climb(pl,ko?1:me.score/Math.max(1,r[1].score));
  $('etitle').textContent=solo?'City cleared':tm?`${TEAMS[S.winner].name} wins`:ko&&pl===1?'Last hole standing':ko?`Out in ${ord(pl)} place`:pl===1?'You ate the most':`${ord(pl)} place`;
  $('esub').textContent=fb?`${teamSum(me.team)} to ${teamSum(3-me.team)}. ${me.scored||me.assists||me.saves?`You ${sentence([[me.scored,'scored','goal'],[me.assists,'set up','goal'],[me.saves,'made','save']].filter(a=>a[0]).map(([n,v,w])=>`${v} ${n===1?'a '+w:n+' '+w+'s'}`))}.`:'Boost into the ball to shoot, and spit at it from further away.'}`:tm?`${num(teamSum(me.team))} to ${num(teamSum(3-me.team))}. You brought in ${num(me.score)} of ${won?'the winning':'your team\'s'} points.`:ko?`You outlasted ${holes.length-pl} of ${holes.length-1} rivals and reached size ${me.lv+1}.${old||pl===1&&!net.on?` Knockouts won: ${old+(pl===1?1:0)}.`:''}`:(solo?`Every last thing gone in ${mmss(S.clock)}.`:`${num(me.score)} points at size ${me.lv+1}. Best chain ${me.bestChain}.`)+(net.on?'':(rec?(old?' New best!':''):` Your best is ${solo?mmss(old):num(old)}.`));
  $('rank').hidden=solo;list($('rank'),tm?[...r].sort((a,b)=>(b.team===S.winner)-(a.team===S.winner)):r,r);if(tm){const n=r.filter(h=>h.team===S.winner).length;$('rank').insertBefore(teamRow(3-S.winner),$('rank').children[n]);$('rank').prepend(teamRow(S.winner))}
  prizeList(solo?[]:prizes);$('egoals').replaceChildren(...S.goals.map(goalLine));
  const a=Object.entries(me.ate).sort((x,y)=>KIND[y[0]].pts*Math.sqrt(y[1])-KIND[x[0]].pts*Math.sqrt(x[1])).slice(0,4).map(([k,n])=>`${n} ${n===1?KIND[k].one:KIND[k].many}`);if(me.holes)a.unshift(`${me.holes} rival hole${me.holes>1?'s':''}`);
  $('ate').textContent=a.length?`You ate ${a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]}.`:'You ate nothing at all. Impressive.';
  if(won){sfx.chime([523,659,784,1047,1319],'triangle',.11,.16);for(const c of RIMS)sparks(me.x,2,me.z,18,c,1.8)}else tone(520,260,.6,'triangle',.16);
  const what=tm?`${TEAMS[S.winner].name} wins!`:ko?pl===1?'Last hole standing!':'Filled in!':'Time!';if(nye&&!solo&&!ko)say(`Happy ${newYearNo()}!`,what,2.4);else if(!solo)say(what,'',1)}
/* ───────── Menus ───────── */
const radio=(n,v,label,st,extra='')=>`<label style="${st}"><input type="radio" name="${n}" id="${n}${v}" value="${extra||v}" aria-label="${label}"><i></i></label>`;
$('rims').innerHTML=RIMS.map((c,i)=>radio('rim',i,['Red','Yellow','Blue','Pink','Green','White'][i],`--c:${c}`,c)).join('');
$('rim'+clamp(+store.get('rim',0)||0,0,5)).checked=true;$('rims').addEventListener('change',e=>store.set('rim',e.target.id.slice(3)));
function menuInfo(){
  const st=stars(),sel=clamp(+store.get('skin',0)||0,0,SKINS.length-1);
  $('skins').innerHTML=SKINS.map(([n,need],i)=>`<label class="s${i}${need>st?' lock':''}" title="${n}${need>st?`: ${need} stars`:''}"><input type="radio" name="skin" id="skin${i}" value="${i}" ${need>st?'disabled':''} aria-label="${n}${need>st?`, needs ${need} stars`:''}"><i>${need>st?`<b>${need}</b>`:''}</i></label>`).join('');
  $('skin'+(SKINS[sel][1]<=st?sel:0)).checked=true;$('starline').textContent=st?`${st} star${st>1?'s':''} so far. A red number means beat that many bosses.`:'Goals, dares and bosses earn stars, which unlock these.';
  let hs=clamp(+store.get('hat',0)||0,0,HATS.length-1);if(!hatOpen(HATS[hs]))store.set('hat',hs=0);const pics=hatPictures();
  $('hats').innerHTML=HATS.map((h,i)=>{const [n,need,k,b]=h,no=!hatOpen(h),why=b?`beat ${b===BOSSES.length?'every boss':b+' bosses'}`:`${need} stars`;return`<label class="${no?b?'lock boss':'lock':''}" title="${n}${no?': '+why:''}"><input type="radio" name="hat" id="hat${i}" value="${i}" ${no?'disabled':''} ${i===hs?'checked':''} aria-label="${n}${no?', locked: '+why:''}"><i><img src="${pics[k]}" alt="">${no?`<b>${b||need}</b>`:''}</i></label>`}).join('');
  const ds=dareBest().reduce((a,n)=>a+n,0);$('dareline').textContent=ds?`${ds} of ${DARES.length*3} stars.`:`${DARES.length} games.`;dareCards();bossCards();$('dailyline').textContent=dayLine();
  const k=rank();$('rung').textContent=`Rank ${k+1} of ${RANKS.length}: ${RANKS[k]}`;$('pips').innerHTML=RANKS.map((_,i)=>`<i class="${i<=k?'f':''}"></i>`).join('');
  const b=+store.get('battle2',0),s=+store.get('solo2',0),w=+store.get('knock',0),o=+store.get('wins',0),f=+store.get('ball',0),e=$('best');e.hidden=!b&&!s&&!w&&!o&&!f&&!seenSights().length;e.textContent=[b?`Best battle: ${num(b)} points.`:'',w?`Knockouts won: ${w}.`:'',f?`Hole ball wins: ${f}.`:'',s?`Fastest solo: ${mmss(s)}.`:'',o?`Online wins: ${o}.`:'',seenSights().length?`Landmarks eaten: ${seenSights().length} of ${Object.keys(LANDMARKS).length}.`:''].filter(Boolean).join(' ')}
$('skins').addEventListener('change',e=>{store.set('skin',e.target.value);if(S.mode==='menu'){const h=holes[0];for(const m of [h.shaft,h.pit])m.material.uniforms.uK.value=+e.target.value;if(+e.target.value===5&&!h.teeth){h.teeth=new THREE.Mesh(teethGeo,teethMat);h.g.add(h.teeth)}else if(+e.target.value!==5&&h.teeth){h.g.remove(h.teeth);h.teeth=null}}});
$('rims').addEventListener('change',e=>{if(S.mode==='menu')for(const m of holes[0].rims)m.material.uniforms.c.value.set(e.target.value)});
$('sky').value=store.get('sky','any');if(!$('sky').value)$('sky').value='any';$('sky').addEventListener('change',e=>{store.set('sky',e.target.value);start('menu')});
$('name').value=store.get('name','You');$('name').addEventListener('input',e=>store.set('name',e.target.value));$('name').addEventListener('keydown',e=>{if(e.key==='Enter')$('lookdone').click()});
function panel(p){S.panel=p;for(const id of ['menu','look','dares','bosses','party'])$(id).hidden=id!==p;if(S.mode==='menu')holes[0].skill=p==='look'?0:.45;menuInfo()}
$('hats').addEventListener('change',e=>{store.set('hat',e.target.value);if(S.mode==='menu'){const q=newHat(HATS[+e.target.value][2]);holes[0].hats=[q];holes[0].bite=1;sfx.gulp(1,4)}});
$('lookb').onclick=()=>{audio();S.from='menu';panel('look');$('lookdone').focus()};$('lookdone').onclick=()=>{const to=net.on||S.from==='party'?'party':'menu';panel(to);if(to==='menu')$('battle').focus();else showParty()};$('daresb').onclick=()=>{audio();panel('dares');$('dback').focus()};$('dback').onclick=()=>{panel('menu');$('battle').focus()};
const toMenu=()=>{menuInfo();start('menu')};
$('battle').onclick=()=>{audio();$('battle').blur();start('battle')};$('solo').onclick=()=>{audio();$('solo').blur();start('solo')};$('knockout').onclick=()=>{audio();$('knockout').blur();start('knockout')};$('mayhem').onclick=()=>{audio();$('mayhem').blur();start('mayhem')};$('teams').onclick=()=>{audio();$('teams').blur();start('teams')};$('football').onclick=()=>{audio();$('football').blur();start('ball')};$('daily').onclick=()=>{audio();$('daily').blur();start('daily')};
$('bossb').onclick=()=>{audio();panel('bosses');$('bback').focus()};$('bback').onclick=()=>{panel('menu');$('battle').focus()};
$('tune').setAttribute('aria-pressed',!tune.on);$('tune').onclick=()=>{tune.on=!tune.on;store.set('tune',tune.on?1:0);$('tune').setAttribute('aria-pressed',!tune.on);$('tune').blur()};
$('again').onclick=()=>{audio();$('again').blur();start(S.kind)};$('tomenu').onclick=$('quit').onclick=()=>{if(net.on){leaveMatch();return}S.panel=S.king?'bosses':S.dare&&!S.dare.daily?'dares':'menu';toMenu()};$('resume').onclick=()=>{$('resume').blur();pause(false)};$('pauseb').onclick=()=>{$('pauseb').blur();pause(true)};
$('mute').setAttribute('aria-pressed',muted);$('mute').onclick=()=>{muted=!muted;store.set('mute',muted?1:0);$('mute').setAttribute('aria-pressed',muted);$('mute').blur();setHum(S.mode==='play')};
addEventListener('resize',()=>{post.size();if(S.mode==='paused')draw(.001)});post.size();

/* ───────── Main loop, easing off detail on slow machines ───────── */
let last=0,slowAvg=0;
function world(dt){if(net.guest&&S.mode!=='menu')follow(dt);else{step(dt);if(net.host)post_(dt)}}
function frame(now){
  requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;const dt=clamp(raw,.001,.04);
  if(S.mode!=='paused'){world(dt);draw(dt)}band();
  if(raw<.2){slowAvg=slowAvg*.98+raw*.02;if(slowAvg>.028&&S.t>4&&post.quality>0){slowAvg=0;post.quality--;post.size()}}}
if(touch)$('how').textContent='Drag anywhere to steer. Spit fires what you ate and knocks shots back. Boost into rivals to steal hats.';
if(!window.missing){toMenu();$('loading').remove();requestAnimationFrame(frame)}
