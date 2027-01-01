/* The vortex you charge up by eating, the upgrades you pick during a match, and the twist in every Mayhem. */

/* ───────── Vortex ───────── */
const spinning=h=>h.alive&&h.vor>0&&h.vor<=VORTEX.secs;                 // rivals wind up first, so you get a warning
const maw=h=>h.r*FIT*(spinning(h)?VORTEX.bite:h.frenzy>0?1.15:1);                      // the biggest thing this hole can take right now
const discMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT,c:{value:new Color()},k:{value:0},hole:{value:.3}},
  vertexShader:'varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float uT,k,hole;uniform vec3 c;${NOISE}void main(){float d=length(v);if(d>1.||d<hole*.96)discard;float u=(d-hole)/(1.-hole),a=atan(v.y,v.x),s=a+log(d+.02)*3.4+uT*7.;
    float arm=pow(.5+.5*sin(s*3.),3.),n=fb(vec2(cos(s)*2.2+d*3.+uT*2.,sin(s)*2.2+d*3.)),rim=smoothstep(.1,.0,u);
    float g=(arm*.75+.25)*smoothstep(.25,.75,n)*pow(1.-u,1.3)*1.5+rim*1.6;gl_FragColor=vec4(mix(c,vec3(1.),rim*.4+arm*n*.25)*g*k*2.,1.);}`});
const discs=Array.from({length:6},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.02,1,96,1).rotateX(-Math.PI/2),discMat());m.visible=false;m.renderOrder=2;m.frustumCulled=false;scene.add(m);return m});
function charge(h,n){if(S.kind==='menu'||h.vor>0)return;const was=h.charge;h.charge=Math.min(1,was+n*(h.perks.storm?2:1)*(S.twist==='storm'?3:1)*(h.human?1:TOUGH.vortex(h.iq)));
  if(was<1&&h.charge>=1)tell(h,()=>{sfx.chime([440,554,659,880],'sine',.06,.1);hint('vortex')})}
function vortex(h){
  if(!h.alive||S.count>0||S.pick||h.stun>0||h.vor>0)return;if(h.charge<1){tell(h,()=>tone(160,110,.09,'square',.04));return}
  h.charge=0;h.vors++;h.glow=3;
  if(h.human){h.vor=VORTEX.secs;slowmo(.3);tell(h,()=>{learn('vortexed');sfx.vortex();buzz(160);shake(1.1);say('Vortex!','',.8)})}
  else{h.vor=VORTEX.secs+VORTEX.warn;talk(h,pick2(['Come here!','Dinner time','Open wide']),2)}
  nearby(h,()=>{if(!foes(me,h))return;sfx.warn();if(me.r<h.r*1.05&&dist(h,me)<VORTEX.reach(h.r)+8)say('Vortex!',`${h.name} is pulling you in. Boost away.`,1.6)})}
// a rival saves it for a crowd, or for someone small enough to swallow
function tempted(h,dt){
  if(h.charge<1||(h.aimV-=dt)>0)return;h.aimV=.6;const R=VORTEX.reach(h.r);let v=0;
  for(const q of holes)if(foes(q,h)&&q.alive&&h.r>q.r*VORTEX.level&&dist(q,h)<h.r+R*.55)v+=q.human?S.vorT>0?0:6:4;
  for(const o of objs)if(o.st===0&&o.d.need<h.r*FIT*VORTEX.bite&&Math.abs(o.x-h.x)<R*.7&&Math.abs(o.z-h.z)<R*.7)v+=o.d.need*.12;
  if(v>lerp(9,5,h.iq)){vortex(h);h.aimV=4;if(dist(h,closest(h))<R+20)S.vorT=lerp(26,11,h.iq)}}
let whirl=[]; // holes with a vortex running
function stepVortex(dt){
  S.vorT-=dt;whirl=[];
  for(const h of holes){if(!h.alive)h.vor=0;if(h.vor<=0)continue;const warm=h.vor>VORTEX.secs;h.vor=Math.max(0,h.vor-dt);if(h.vor<.4&&h.perks.eye&&!h.encore){h.encore=1;h.vor=VORTEX.secs}else if(!h.vor)h.encore=0;
    if(warm){if(h.vor<=VORTEX.secs)nearby(h,()=>sfx.vortex());continue}
    whirl.push(h);h.glow=Math.max(h.glow,1.4);const R=VORTEX.reach(h.r)+h.r,lim=maw(h);
    let n=0;for(const o of objs)if(o.st===0&&o.gr===1&&o.d.need<lim&&loose.length<150&&n<7&&dist(o,h)<R*(1.05-h.vor/VORTEX.secs*.5)){n++;loosen(o)}}
  for(const q of holes)drag(q);showVortex(dt)}
// how hard the vortexes around it are pulling on a hole
function drag(q){
  q.px=q.pz=0;if(!q.alive||q.safe>0&&q.human&&q.perks.life)return;
  for(const h of holes)if(foes(h,q)&&spinning(h)){const dx=h.x-q.x,dz=h.z-q.z,D=Math.hypot(dx,dz)||1,R=VORTEX.reach(h.r)+h.r;if(D>R)continue;const f=VORTEX.drag*(1.1-D/R)*clamp(h.r/q.r,.25,1.25);q.px+=dx/D*f-dz/D*f*.35;q.pz+=dz/D*f+dx/D*f*.35}}
function showVortex(dt){
  let i=0;for(const h of holes){if(!h.alive||h.vor<=0)continue;const warm=h.vor>VORTEX.secs,R=VORTEX.reach(h.r)+h.r,m=discs[i++];
    if(m){const u=m.material.uniforms;m.visible=true;m.position.set(h.x,.09,h.z);m.scale.setScalar(R);u.c.value.set(h.color);u.hole.value=h.r/R;u.k.value=warm?.35+.3*Math.sin(S.t*22):Math.min(1,h.vor*1.6)}
    if(warm||!seat||h!==seat&&dist(h,seat)>48)continue;S.shake=Math.max(S.shake,h===seat?.45:.25);
    for(let n=0;n<2;n++)if(Math.random()<dt*50){const a=R1(0,TAU),q=R*R1(.6,1);puff({x:h.x+Math.cos(a)*q,z:h.z+Math.sin(a)*q,y:R1(.3,2),vx:-Math.cos(a)*q*1.3-Math.sin(a)*q*.9,vz:-Math.sin(a)*q*1.3+Math.cos(a)*q*.9,drag:.3,s0:1.4,s1:.4,a:.4,c:lin(DUST).map(v=>v*.8),life:.7})}}
  for(;i<discs.length;i++)discs[i].visible=false}
// fling a loose thing round and in; it lifts off the street until it is over the hole
function swirl(o,dt){
  for(const h of whirl){const dx=h.x-o.x,dz=h.z-o.z,D=Math.hypot(dx,dz)||1,R=VORTEX.reach(h.r)+h.r;if(D>R||o.d.need>maw(h)||o.shot&&o.shot.h===h)continue;
    const f=1-D/R,ux=dx/D,uz=dz/D,big=1/(1+o.d.need*.08);o.vx+=(ux*(46+60*f)-uz*52*(1-f*.8))*big*dt;o.vz+=(uz*(46+60*f)+ux*52*(1-f*.8))*big*dt;const e=Math.exp(-1.7*dt);o.vx*=e;o.vz*=e;
    if(D>h.r*.8&&o.y<o.d.h*.5+1+f*h.r*.7)o.vy+=(GRAV+26)*big*dt;o.vy*=Math.exp(-1.2*dt);o.wx+=R1(-9,9)*big*dt;o.wy+=5*dt;o.calm=0;o.slick=.1;return}}

/* ───────── Upgrades ───────── */
const PERKS={
  triple:{name:'Triple spit',tip:'Fire three meals at once',i:'M3 12h12M11 8l4 4-4 4M6 5h12M15 2l3 3-3 3M6 19h12M15 16l3 3-3 3'},
  blast:{name:'Boom spit',tip:'Whatever you spit blows up where it lands',i:'M12 2l2.4 5.6L20 5l-2.200 5.700L23 13l-5.600 1.500L18 21l-5-3.600L8 22l-.4-6.200L2 14l5-3.200L4.500 5l5.700 2.500z'},
  wide:{name:'Big mouth',tip:'Your hole is 15% wider from now on',i:'M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4M12 5v14'},
  reach:{name:'Sticky rim',tip:'Small things nearby slide in by themselves',i:'M5 3v9a7 7 0 0 0 14 0V3h-4v9a3 3 0 0 1-6 0V3zM5 7h4M15 7h4'},
  rocket:{name:'Rocket fuel',tip:'Boost refills four times faster',i:'M13 2L5 14h6l-1 8 9-13h-6z'},
  long:{name:'Slow burner',tip:'Chains last twice as long between bites',i:'M6 3h12M6 21h12M7 3v3l5 6 5-6V3M7 21v-3l5-6 5 6v3'},
  guard:{name:'Bouncer',tip:'Knocks back a shot for you every 10 seconds',vs:1,i:'M12 2l8 3v6c0 5.500-4 9-8 11-4-2-8-5.500-8-11V5zM8 12l3 3 5-6'},
  thief:{name:'Pickpocket',tip:'Your hits steal double points',vs:1,i:'M9 15a6 6 0 1 1 0-12 6 6 0 0 1 0 12zM15 9a6 6 0 1 1-6 6'},
  storm:{name:'Storm chaser',tip:'Your vortex charges twice as fast',i:'M12 12c0-2 3-2 3 .5S11 17 8 14.500 8 5 13 5s8.500 4 8 8.500S17 22 11 21.500'},
  quake:{name:'Heavy landing',tip:'Swallowing a building shakes others loose',i:'M1 13h5l2-7 4 13 3-10 2 4h6'},
  life:{name:'Slippery',tip:'Escape the first two times a rival swallows you',vs:1,i:'M4 15c3-10 12-11 15-4M20 4v7h-7M4 20h9'},
  lucky:{name:'Lucky',tip:'Power-ups last twice as long',i:'M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.300l-5.900 3.200 1.200-6.500L2.500 9.400l6.600-.9z'},
  // each of these is made of two others. Own both and you get it as well
  works:{of:['triple','blast'],name:'Fireworks',tip:'Five shots at once, and every blast stuns rivals',i:'M12 9V2M12 15v7M9 12H2M15 12h7M14 10l5-5M10 10L5 5M14 14l5 5M10 14l-5 5'},
  hoover:{of:['wide','reach'],name:'Hoover',tip:'Bigger things slide in, from much further away',i:'M2 4l10 9L22 4M6 13l6 6 6-6'},
  dozer:{of:['rocket','quake'],name:'Juggernaut',tip:'Boosting flattens whatever is in front of you',i:'M2 7h11v8H2zM13 10h4l1 5M21 5v13M5 19h.1M11 19h.1'},
  eye:{of:['storm','long'],name:'Eye of the storm',tip:'Your vortex lasts twice as long',i:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'},
  highway:{of:['guard','thief'],vs:1,name:'Highwayman',tip:'Every hit also steals a hat',i:'M2 8q10-5 20 0v3q-1 6-6 5l-4-3-4 3q-5 1-6-5zM7 11h2M15 11h2'},
  nine:{of:['life','lucky'],vs:1,name:'Nine lives',tip:'Escape the first nine times a rival swallows you',i:'M8 21c6-1 10-5 10-12a6 6 0 1 0-6 6c3 0 5-2 6-5'}};
const SUPERS=Object.keys(PERKS).filter(k=>PERKS[k].of),superOf=k=>SUPERS.find(s=>PERKS[s].of.includes(k)),partner=k=>PERKS[superOf(k)].of.find(q=>q!==k);
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PERKS[k].i}"/></svg>`;
// a few to choose from. One that would complete a pair you have started is usually among them
function deal(h,n){const l=Object.keys(PERKS).filter(k=>!PERKS[k].of&&!h.perks[k]&&!(S.kind==='solo'&&PERKS[k].vs)).sort(()=>Math.random()-.5),i=l.findIndex(k=>h.perks[partner(k)]);if(i>=n&&Math.random()<.7)l.splice(Math.random()*n|0,0,...l.splice(i,1));return l.slice(0,n)}
function fuse(h){for(const s of SUPERS)if(!h.perks[s]&&PERKS[s].of.every(k=>h.perks[k])){h.perks[s]=1;h.fused++;return s}return''}
const PICK_SECS=12; // online the match can't wait, so an upgrade nobody chooses is chosen for them
// alone, the world holds still until you choose; online the cards sit at the side while you play on
function offer(h){
  const ks=deal(h,3);if(!ks.length){h.picked=9;return}if(h.ai){grant(h,pick2(ks));return}
  const secs=net.on?S.count>1?S.count:PICK_SECS:0;h.offer={ks,t:S.t+secs};if(!net.on)S.pick=h.offer;tell(h,()=>cards(ks,h.picked===0,secs))}
function cards(ks,first,secs){
  if(sink){sink.push(['cards',ks,first,r2(secs)]);return}S.cards={ks,at:performance.now()};$('ptitle').textContent=first?'Pick your first upgrade':'Pick another upgrade';
  $('cards').replaceChildren(...ks.map((k,i)=>{const b=document.createElement('button'),t=document.createElement('b'),s=document.createElement('span');b.className='sign card';b.innerHTML=icon(k);t.textContent=PERKS[k].name;s.textContent=PERKS[k].tip;const d=document.createElement('div'),q=partner(k),has=!!me.perks[q];d.append(t,s);if(S.kind!=='solo'||!PERKS[superOf(k)].vs){const e=document.createElement('em');e.textContent=has?`Makes ${PERKS[superOf(k)].name}!`:`With ${PERKS[q].name}: ${PERKS[superOf(k)].name}`;d.append(e);b.classList.toggle('super',has)}b.append(d);if(!touch){const q=document.createElement('kbd');q.textContent=i+1;b.append(q)}b.onclick=()=>choose(i);return b}));
  $('pick').classList.toggle('live',secs>0&&!first);$('ptime').hidden=!secs;$('ptime').style.setProperty('--s',secs+'s');$('pick').hidden=false;if(!secs)$('msg').classList.add('off');sfx.chime([523,659,784],'triangle',.07,.09)}
function noCards(){S.cards=null;$('pick').hidden=true}
function choose(i){const p=S.cards;if(!p||performance.now()-p.at<250||!p.ks[i])return;noCards();ptr.down=false;if(net.guest)act('pick',i);else grant(seat,p.ks[i])}
function grant(h,k){
  h.perks[k]=1;h.picked++;h.offer=null;if(h===seat)S.pick=null;h.safe=Math.max(h.safe,1);h.glow=2;const s=fuse(h);if(h.ai){if(h===seat)badges();return}if(s)sparks(h.x,1,h.z,50,'#ffd21f',1.8);
  tell(h,()=>{gained(k);if(s){gained(s);say(PERKS[s].name+'!',PERKS[s].tip,2.4);sfx.chime([523,659,784,1047,1319,1568],'square',.06,.07);return}sfx.chime([659,880,1319],'square',.06,.05);if(S.count<=0)say(PERKS[k].name,PERKS[k].tip,1.4)})}
function gained(k){if(sink){sink.push(['gained',k]);return}me.perks[k]=1;noCards();badges()}
const pickSizes=()=>S.pits.length&&!S.dare?FOOT.picks:PICKS;
function stepOffers(){for(const h of holes)if(h.human){if(due(h))offer(h);else if(net.on&&h.offer&&S.t>h.offer.t)grant(h,h.offer.ks[0])}}
function badges(){$('perks').innerHTML=me?Object.keys(me.perks).filter(k=>PERKS[k].of||!me.perks[superOf(k)]).map(k=>`<li ${PERKS[k].of?'class="super" ':''}title="${PERKS[k].name}: ${PERKS[k].tip}">${icon(k)}</li>`).join(''):''}
// never interrupt someone mid-dodge
function due(h){return!S.dare&&!h.offer&&h.lv>=pickSizes()[h.picked]&&(S.count>0||h.alive&&h.stun<=0&&h.vor<=0&&!incoming(h)&&!(S.clock<8&&S.kind!=='solo'))}
const RIVAL_PERKS=['wide','reach','rocket','long','thief','storm','life','quake'];
// good rivals pick up more as they grow, at the same sizes as you
function learnt(h,l){if(pickSizes().indexOf(l)<1||S.dare||S.mode!=='play'||isKing(h)||Math.random()>h.iq*1.15)return;const a=RIVAL_PERKS.filter(k=>!h.perks[k]);if(a.length)h.perks[pick2(a)]=1;fuse(h)}
function arm(h){const a=RIVAL_PERKS.slice().sort(()=>Math.random()-.5);for(let n=TOUGH.perks(h.iq);n>0;n--)h.perks[a.pop()]=1;fuse(h)}

/* ───────── Mayhem twists ───────── */
const TWISTS={
  moon:['Moon gravity','What goes up takes its time coming down'],
  food:['Food fight','Hold 12 meals and spit twice as fast'],
  giants:['Giant start','Everyone begins at size 8'],
  turbo:['Rocket day','Boost never runs out'],
  shaky:['Shaky ground','An earthquake every 10 seconds'],
  storm:['Vortex fever','Vortexes charge three times faster']};
let twistWas='';
function twist(kind,t){setRules(kind,t);$('spit').children[2].innerHTML='<i></i>'.repeat(SPIT.room)}
function setRules(kind,t){ // sets the rules for this match and undoes the last one's
  GRAV=place.gravity;SPIT.room=5;SPIT.cool=.28;S.twist='';S.quakeT=10;if(kind!=='mayhem'&&!t)return;
  t=t||pick2(Object.keys(TWISTS).filter(k=>k!==twistWas));S.twist=twistWas=t;if(t==='moon')GRAV=place.hop?6:9;if(t==='food'){SPIT.room=12;SPIT.cool=.13}}
function stepTwist(dt){
  if(S.twist==='turbo')for(const h of holes)h.boost=1;
  if(S.twist==='shaky'&&(S.quakeT-=dt)<0){S.quakeT=10;for(const h of holes)if(h.alive&&dist(h,closest(h))<48)shock(h.x,h.z,15+h.r*1.6,9,Math.max(2.6,h.r*FIT));everyone(()=>{sfx.crumble(1.2);shake(1.6);buzz(90)})}}
