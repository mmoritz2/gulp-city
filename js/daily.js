/* The daily city: one 90-second score attack a day. Everyone who plays on the same date gets the same streets, weather, rule,
   super upgrade and surprises. It runs as a dare, so the counting and the three stars come from dares.js. */
// a strong score, in points, with each super upgrade, and how much easier each rule makes it. The stars are shares of that.
const DAILY={secs:90,strong:{works:155e3,hoover:230e3,dozer:115e3,eye:205e3},rule:{moon:1,food:1.1,giants:1.3,turbo:1.1,shaky:1.15,storm:1.15},stars:[.2,.5,.85]};
const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let dayWas=null;
function today(){
  const d=dayKey();if(dayWas?.d===d)return dayWas;const r=seeded(+d.replaceAll('-','')*7919|0);for(let i=0;i<5;i++)r();const one=a=>a.splice(r()*a.length|0,1)[0];
  const tw=one(Object.keys(TWISTS)),sup=one(['works','hoover','dozer','eye']),big=['stampede','hoop','launch','train','lizard','tornado'],small=['ducks','meteors','truck','ufo'];
  return dayWas={d,daily:1,name:'Daily city',tw,sup,rule:`${TWISTS[tw][0]}, and you have ${PERKS[sup].name}.`,unit:['point','points'],secs:DAILY.secs,lv:tw==='giants'?7:4,sky:one(Object.keys(SKIES).filter(k=>d>='2027-01-01'||!SKIES[k].place)),seed:r()*1e9|0,n:DAILY.stars.map(k=>Math.round(k*DAILY.strong[sup]*DAILY.rule[tw]/5e3)*5e3),v:m=>m.score,perks:[...PERKS[sup].of,sup],plan:[[80,one(small)],[64,one(big)],[46,one(small)],[32,one(big)],[16,'pinata']]}}
const dayLog=()=>{let l;try{l=JSON.parse(store.get('daily','{}'))}catch{}l=l&&typeof l==='object'?l:{};return{d:String(l.d||''),best:fin(l.best),stars:clamp(fin(l.stars)|0,0,3),run:Math.max(0,fin(l.run)|0)}};
const dayBefore=d=>{const [y,m,n]=d.split('-').map(Number);return dayKey(new Date(y,m-1,n-1))};
const dayNow=(d=dayKey())=>{const l=dayLog();return l.d===d?l:{d,best:0,stars:0,run:l.d===dayBefore(d)?l.run:0,fresh:1}};
function dayLine(){const l=dayNow();return l.fresh?l.run?`New today. ${l.run} in a row.`:'New today.':`Best ${num(l.best)}.`}
function endDaily(){
  const d=S.dare,l=dayNow(d.d),v=me.score,n=S.goals.filter(g=>g.done).length,best=v>l.best,first=!!l.fresh;S.gained=Math.max(0,n-l.stars);store.set('stars',stars()+S.gained);
  const now={d:d.d,best:Math.max(v,l.best),stars:Math.max(n,l.stars),run:first?l.run+1:l.run};store.set('daily',JSON.stringify(now));
  $('etitle').textContent=`${num(v)} points`;$('estar').innerHTML=starRow(now.stars);$('estar').hidden=false;$('erank').hidden=false;$('erank').textContent=now.run>1?`${now.run} days in a row.`:'Come back tomorrow for a new city.';
  $('esub').textContent=(first?'':best?'Your best today. ':`Your best today is ${num(now.best)}. `)+(now.stars<3?`${num(d.n[now.stars])} earns ${['the first star','the second star','the third star'][now.stars]}.`:'All three stars are yours.');
  $('rank').hidden=true;$('egoals').replaceChildren();$('ate').textContent='';$('eshare').hidden=false;$('eshare').firstChild.textContent='Share your score';
  if(n){sfx.chime([523,659,784,1047,1319].slice(0,2+n),'triangle',.11,.16);for(const c of RIMS)sparks(me.x,2,me.z,8*n,c,1.7)}else tone(520,260,.6,'triangle',.16)}
$('eshare').onclick=async()=>{
  const l=dayNow(),b=$('eshare').firstChild,text=`Gulp City daily, ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long'})}: ${num(l.best)} points, ${l.stars} of 3 stars. Can you beat that?`;
  try{if(touch&&navigator.share){await navigator.share({title:'Gulp City',text,url:SITE});return}await navigator.clipboard.writeText(`${text} ${SITE}`);b.textContent='Copied'}catch(e){if(e?.name!=='AbortError')prompt('Copy this',`${text} ${SITE}`)}};
