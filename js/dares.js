/* Dares: quick challenges with one odd rule each, and three stars to win on every one.
   n: what you need for one, two and three stars. v: how it is counted. lv: starting size. each: runs every step.
   foes, foeLv, rk: how many rivals, how big, how good. want: what a computer player should go for (used in testing). */
const WHEELS=['car','taxi','van','bus','tanker','gold'],BUILT=['house','villa','shop','donut','flats','office','tower','station','stadium','ctower','bigtop','megatower'];
const tally=(m,ks)=>ks.reduce((n,k)=>n+(m.ate[k]||0),0),bites=m=>Object.values(m.ate).reduce((a,b)=>a+b,0);
// call `f` again a moment after the last one has gone
const again=(k,f,gap)=>dt=>{if(S[k])S.lull=gap;else if((S.lull-=dt)<=0){S.lull=gap;f()}};
const DARES=[
  {name:'Rush hour',rule:'Eat traffic. Nothing else counts.',unit:['vehicle','vehicles'],secs:45,lv:5,sky:'day',n:[24,44,62],v:m=>tally(m,WHEELS),want:o=>WHEELS.includes(o.k)},
  {name:'Duck season',rule:'Catch the ducks as they fall.',unit:['duck','ducks'],secs:40,lv:3,sky:'gold',n:[24,38,50],v:m=>m.ate.duck||0,want:o=>o.k==='duck',plan:[[39.5,'ducks'],[31,'ducks'],[22,'ducks'],[13,'ducks']]},
  {name:'Small fry',rule:'Everyone is huge. Do not get eaten.',unit:['second','seconds'],secs:45.3,lv:1,sky:'night',n:[15,30,45],v:()=>S.lived,foes:5,foeLv:8,rk:3,frail:1,flat:1},
  {name:'Train robbery',rule:'Trains keep coming. Eat every car.',unit:['train car','train cars'],secs:60,lv:7,sky:'gold',n:[25,50,75],v:m=>tally(m,['loco','wagon']),want:o=>o.k==='wagon'||o.k==='loco',each:again('train',()=>train(),.8)},
  {name:'Invasion',rule:'Shoot down one UFO after another.',unit:['UFO','UFOs'],secs:70,lv:5,sky:'night',n:[4,8,13],v:m=>m.downed,perks:['triple'],each:dt=>{feedDucks();if(S.ufo?.down&&(S.wreck+=dt)>2){S.ufo.o.st=3;S.ufo=null;S.wreck=0}else if(!S.ufo&&(S.lull-=dt)<=0){S.lull=.6;S.wreck=0;ufo()}}},
  {name:'Wrecking ball',rule:'You are enormous. Eat buildings.',unit:['building','buildings'],secs:40,lv:12,sky:'day',n:[30,55,76],v:m=>tally(m,BUILT),want:o=>BUILT.includes(o.k)},
  {name:'Mind the people',rule:'Eat anything, but each person costs you 5.',unit:['point','points'],secs:45,lv:3,sky:'rain',n:[45,80,115],v:m=>bites(m)-6*(m.ate.person||0),want:o=>o.k!=='person'},
  {name:'Sharpshooter',rule:'Endless ducks to spit. Hit the others.',unit:['hit','hits'],secs:45,lv:6,sky:'gold',n:[3,6,9],v:m=>m.hits,foes:7,foeLv:6,rk:2,each:()=>feedDucks()},
  {name:'Hurricane',rule:'Your vortex keeps refilling. Eat the lot.',unit:['thing','things'],secs:40,lv:5,sky:'rain',n:[250,550,900],v:bites,each:dt=>{if(me.vor<=0)me.charge=Math.min(1,me.charge+dt*.45)}},
  {name:'Hat thief',rule:'Boost into rivals and take every hat.',unit:['hat','hats'],secs:60,lv:6,sky:'day',n:[3,5,7],v:m=>m.topHats,foes:7,foeLv:6,rk:3,perks:['rocket']},
  {name:'Lizard season',rule:'Spit until she fits, then swallow her.',unit:['lizard','lizards'],secs:80,lv:6,sky:'night',n:[2,5,8],v:m=>m.ate.lizard||0,each:dt=>{feedDucks();LIZ(dt)}},
  {name:'Special delivery',rule:'Catch the presents before they scatter.',unit:['present','presents'],secs:45,lv:3,sky:'snow',n:[40,75,120],v:m=>m.ate.gift||0,want:o=>o.k==='gift',each:again('sleigh',()=>sleigh(),.5)},
  {name:'Stampede',rule:'The zoo keeps getting out. Eat the animals.',unit:['animal','animals'],secs:50,lv:7,sky:'gold',n:[50,100,150],v:m=>tally(m,PETS),want:o=>PETS.includes(o.k),each:dt=>nextHerd(dt)},
  {name:'Spring clean',rule:'Clear whole blocks, benches and all.',unit:['block','blocks'],secs:45,lv:8,sky:'day',n:[4,9,15],v:m=>m.clears},
  {name:'Skyline',rule:'Only skyscrapers count. Eat them all.',unit:['tower','towers'],secs:45,lv:14,sky:'night',n:[5,8,11],v:m=>tally(m,['tower','megatower']),want:o=>o.k==='tower'||o.k==='megatower'},
  {name:'Penalties',rule:'Get the ball past the keeper.',unit:['goal','goals'],secs:60,lv:4,sky:'day',n:[1,3,5],v:m=>m.scored,ball:1,balls:2,pit:11,foes:1,foeLv:3,rk:1},
  {name:'Moon walk',rule:'Catch the astronauts as they bounce.',unit:['astronaut','astronauts'],secs:45,lv:4,sky:'moon',n:[25,45,75],v:m=>m.ate.person||0,want:o=>o.k==='person'},
  {name:'Sugar rush',rule:'It is raining sweets. Get under them.',unit:['sweet','sweets'],secs:45,lv:4,sky:'candy',n:[100,180,240],v:m=>m.ate.sweet||0,want:o=>o.k==='sweet',each:again('fall',()=>{S.fall={k:'sweet',n:Math.round(40*crowd()),w:.13/crowd(),t:.2}},.4)}];
// a fresh herd two seconds after the last one is eaten, or after eleven seconds, clearing away whatever is left of it
function nextHerd(dt){const T=S.herd;if(T&&T.t<11){S.lull=2;return}if(T){for(const o of T.list)if(o.st===0&&o.mv)o.st=3;S.herd=null;S.lull=0}if((S.lull-=dt)<=0){S.lull=2;stampede()}}
const LIZ=again('boss',()=>lizard(),.8);
// keeps your belly topped up with ducks to fire
function feedDucks(){if(me.belly.length>=SPIT.room-1)return;const o=bring('duck',0,-300,0,'#ffffff',1.15);if(!o)return;o.st=3;o.held=1;me.belly.push(o)}
function stepDare(dt){const d=S.dare;if(!d)return;if(me.alive)S.lived+=dt;d.each?.(dt);if(d.flat){me.mass=Math.min(me.mass,GROWTH[d.lv+1]-1);me.lv=d.lv}}

/* ───────── Scores ───────── */
const dareBest=()=>{try{const a=JSON.parse(store.get('dares','[]'));return DARES.map((_,i)=>clamp(+a[i]||0,0,3))}catch{return DARES.map(()=>0)}};
const STAR='<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100.900-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z"/></svg>';
const starRow=n=>`<span class="stars" role="img" aria-label="${n} of 3 stars">${[1,2,3].map(i=>STAR.replace('<svg',`<svg class="${i<=n?'f':''}"`)).join('')}</span>`;
const dareCount=(d,n)=>`${num(n)} ${d.unit[n===1?0:1]}`;
const tiers=d=>d.n.map((n,i)=>({t:dareCount(d,n),n,tier:i+1,v:d.v,done:false}));
function dareCards(){
  const b=dareBest(),sum_=b.reduce((a,n)=>a+n,0);$('dsum').textContent=`${sum_} of ${DARES.length*3} stars. Each one counts towards new hats and hole insides.`;
  $('dgrid').replaceChildren(...DARES.map((d,i)=>{const e=document.createElement('button');e.className='go dare'+(b[i]===3?' full':'');e.innerHTML=`<b>${d.name}</b><span>${d.rule}</span>${starRow(b[i])}`;e.onclick=()=>{audio();e.blur();start('dare',i)};return e}))}
function tierUp(g){sfx.chime([[784,1047],[784,988,1319],[784,988,1319,1568,2093]][g.tier-1],'square',.08,.07);sparks(me.x,1.5,me.z,24*g.tier,'#ffd21f',1.2);say(['One star!','Two stars!','Three stars!'][g.tier-1],g.tier<3?`${dareCount(S.dare,S.dare.n[g.tier])} for the next one`:'',1.2);if(g.tier===3&&!S.dare.daily)finish()}
function endDare(){
  const d=S.dare,i=S.dareAt,n=S.goals.filter(g=>g.done).length,b=dareBest(),was=b[i],v=Math.max(0,Math.floor(d.v(me)));S.gained=Math.max(0,n-was);
  if(n>was){b[i]=n;store.set('dares',JSON.stringify(b));store.set('stars',stars()+n-was)}
  $('etitle').textContent=['Not this time','One star','Two stars','Three stars!'][n];$('estar').innerHTML=starRow(n);$('estar').hidden=false;
  $('esub').textContent=`${d.name}: ${dareCount(d,v)}.`+(n<3?` ${dareCount(d,d.n[n])} earns ${['your first star','a second star','all three'][n]}.`:' Nothing left to prove here.')+(was>n?` Your best is ${was} star${was>1?'s':''}.`:'');
  $('erank').hidden=$('rank').hidden=true;$('egoals').replaceChildren();$('ate').textContent='';
  const next=(i+1)%DARES.length;$('enext').hidden=n<1;$('enext').firstChild.textContent=`Next: ${DARES[next].name}`;$('enext').onclick=()=>{$('enext').blur();start('dare',next)};
  if(n){sfx.chime([523,659,784,1047,1319].slice(0,2+n),'triangle',.11,.16);for(const c of RIMS)sparks(me.x,2,me.z,6*n,c,1.7)}else tone(520,260,.6,'triangle',.16)}
