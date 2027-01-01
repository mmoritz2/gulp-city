/* One match, several screens. One player's browser runs the whole city, and the others are sent what they need to see.
   `me` is whoever the code is talking about right now. `seat` is whoever is sitting at this screen.
   Rules ask `h.human`. Anything you see, hear or feel goes through tell(), so it lands on the right screen. */
const net={on:false,host:false,guest:false,links:[]};   // party.js fills this in
let seat=null,sink=null;                                // sink: where messages go when they are for someone else's screen
const asif=(h,f)=>{const m=me;me=h;f();me=m};
function tell(h,f){
  if(!h||!h.human||h!==seat&&!h.link)return;const m=me,s=sink;me=h;sink=h===seat?null:h.link.out;f();me=m;sink=s}
function everyone(f){for(const h of holes)if(h.human)tell(h,f)}
function heard(x,z,R,f){everyone(()=>{const d=Math.hypot(x-me.x,z-me.z);if(d<R)f(d)})}
function nearby(h,f){everyone(()=>{if(close(h))f()})}
// news for every other screen
function cast(...ev){if(net.host)for(const l of net.links)if(l.hole)l.out.push(ev)}
const r2=v=>Math.round(v*100)/100;
function castAt(x,z,...ev){if(net.host)for(const l of net.links)if(l.hole&&l.out.length<160&&Math.hypot(l.hole.x-x,l.hole.z-z)<80+l.hole.r*6)l.out.push(ev)}
const unseen=(x,z)=>seat&&Math.hypot(seat.x-x,seat.z-z)>90+seat.r*7&&seat.alive;

const foes=(a,b)=>a!==b&&!(a.team&&a.team===b?.team);
const folk=()=>{const l=holes.filter(h=>h.human&&!h.outAt),a=l.filter(h=>h.alive);return a.length?a:l};
const focus=()=>{const l=folk();return l[Math.random()*l.length|0]||seat||holes[0]};                 // who the next surprise is for
const closest=p=>{let b=null,d=1e9;for(const h of folk()){const q=dist(h,p);if(q<d){d=q;b=h}}return b||seat||holes[0]};
const lonely=o=>{for(const h of holes)if(h.human&&!h.outAt&&Math.hypot(o.x-h.x,o.z-h.z)<=h.r*6+34)return false;return true};

/* Tips that stop once you have got the hang of it: [counted under, times shown, title, on a touch screen, with keys, seconds] */
const HINTS={
  spit:['spat',1,'Now spit it out','Tap Spit to fire your last meal at a rival','Press E or right-click to fire your last meal at a rival',2.6],
  swat:['swat',4,'Incoming!','Tap Spit just before it lands to knock it back','Press E just before it lands to knock it back',1.8],
  vortex:['vortexed',3,'Vortex ready','Tap Vortex to drag everything in','Press Q to drag everything in',2]};
function hint(k){if(sink){sink.push(['hint',k]);return}const [c,n,t,a,b,s]=HINTS[k],v=+store.get(c,0)||0;if(v<n){if(k==='swat')store.set(c,v+1);say(t,[a,b],s)}}
function learn(k,n=1){if(sink){sink.push(['learn',k,n]);return}store.set(k,(+store.get(k,0)||0)+n)}
function shake(v){if(sink)sink.push(['shake',r2(v)]);else S.shake=Math.max(S.shake,v)}
function slowmo(v){if(!net.on&&!calm&&S.slow<=0)S.slow=v}

/* ───────── Taunts ───────── */
const TAUNTS=['Is that all?','Nice hat. Mine now.','Still hungry','You call that a hole?','Catch me','Too easy','Bottomless!','Did you feel that?','Yum','Bless you'];
function taunt(h){if(!h.alive||S.count>0||h.tauntT>S.t)return;h.tauntT=S.t+2;h.hop=1;cast('hop',h.i);talk(h,pick2(TAUNTS),1.9);nearby(h,()=>sfx.razz(.8+(h.i*37%10)/16));
  const q=holes.filter(b=>!b.human&&b.alive&&foes(b,h)&&dist(b,h)<45).sort((a,b)=>dist(a,h)-dist(b,h))[0];if(q&&Math.random()<.7)talk(q,pick2(['Rude!','Oh really?','Right, you asked for it','We will see']),1.6)}

/* ───────── Swallowed? Fight your way out ───────── */
const BREAKOUT=8;                                      // how many mashes it takes
function struggle(h){
  if(h.outAt||!h.killer||!h.killer.alive||h.wait<.05||S.kind==='knockout'||S.dare)return;const k=h.killer;h.mash++;k.bite=1;
  tell(h,()=>{tone(160+h.mash*45,240+h.mash*60,.08,'square',.06);buzz(15)});if(h.mash<BREAKOUT)return;
  const a=Math.random()*TAU,back=Math.round(h.lost*.6),hat=giveHats(h,k,1);h.mash=0;h.broke++;
  Object.assign(h,{alive:true,wait:0,x:clamp(k.x+Math.cos(a)*(k.r+4),-LIMIT+2,LIMIT-2),z:clamp(k.z+Math.sin(a)*(k.r+4),-LIMIT+2,LIMIT-2),r:.4,vx:Math.cos(a)*34,vz:Math.sin(a)*34,safe:2.2,free:S.t+2.2,killer:null});h.score+=back;k.score=Math.max(0,k.score-back);k.stun=Math.max(k.stun,k.human?.5:1);
  if(isKing(k))hurtKing(h,3);dust(k.x,k.z,k.r,22,1.6);sparks(h.x,1,h.z,30,h.color,1.4);nearby(h,()=>{sfx.burp();sfx.bonk();shake(.7)});
  tell(h,()=>{say('Broke out!',hat?'And you kept a hat':'',1.4);sfx.chime([523,784,1047],'square',.06,.05)});tell(k,()=>say('Hiccup!',`${h.name} got out again`,1.3));if(!k.human)talk(k,'Hic!',1.6)}

/* ───────── What everyone gets remembered for ───────── */
const sumOf=(m,ks)=>ks.reduce((n,k)=>n+(m.ate[k]||0),0);
const AWARDS=[ // [title, least needed, how much, what it says]
  ['Party animal',25,h=>h.ate.sweet||0,n=>`ate ${n} sweets`],['Giant slayer',12,h=>S.king&&h.team===1?Math.round(h.dmg/Math.max(1,holes.reduce((s,q)=>s+q.dmg,0))*100):0,n=>`did ${n}% of the damage`],['Feeding frenzy',1,h=>h.frenzies,n=>`went into ${n===1?'a frenzy':n+' frenzies'}`],
  ['Top scorer',1,h=>h.scored,n=>`scored ${n===1?'a goal':n+' goals'}`],['Safe hands',2,h=>h.saves,n=>`made ${n} saves`],['Playmaker',1,h=>h.assists,n=>`set up ${n===1?'a goal':n+' goals'}`],
  ['City planner',2,h=>h.clears,n=>`cleared ${n} whole blocks`],
  ['Hat thief',2,h=>h.snatched,n=>`stole ${n} hats`],['Escape artist',1,h=>h.broke,n=>`broke out of ${n===1?'a belly':n+' bellies'}`],['Punchbag',4,h=>h.struckN,n=>`was hit ${n} times`],
  ['Free lunch',2,h=>h.eatenN,n=>`was swallowed ${n} times`],['Hole eater',2,h=>h.holes,n=>`swallowed ${n} holes`],['Sharpshooter',4,h=>h.hits,n=>`landed ${n} hits`],['Goalkeeper',2,h=>h.swats,n=>`knocked back ${n} shots`],
  ['People person',12,h=>h.ate.person||0,n=>`ate ${n} people`],['Lumberjack',15,h=>sumOf(h,['tree','pine','palm','xmas','bigtree']),n=>`ate ${n} trees`],['Traffic warden',14,h=>sumOf(h,WHEELS),n=>`ate ${n} vehicles`],
  ['Demolition crew',8,h=>sumOf(h,BUILT),n=>`ate ${n} buildings`],['Bottomless pit',60,h=>h.bestChain,n=>`ate ${n} things in a row`],['Whirlwind',3,h=>h.vors,n=>`set off ${n} vortexes`]];
function awards(){return AWARDS.map(([t,least,f,s])=>{const h=[...holes].sort((a,b)=>f(b)-f(a))[0],n=h?f(h):0;return n>=least?{t,i:h.i,s:s(n),w:n/least}:null}).filter(Boolean)}
function honours(l,most=4){ // yours first, then the most impressive, no more than two each
  const n={},out=[];for(const a of [...l].sort((a,b)=>(b.i===me.i)-(a.i===me.i)||b.w-a.w)){if((n[a.i]||0)>=(a.i===me.i?2:1)||out.length>=most)continue;n[a.i]=(n[a.i]||0)+1;out.push(a)}return out}
