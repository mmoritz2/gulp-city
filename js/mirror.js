/* What a guest's screen does. The host decides everything; this rebuilds the same city from the same seed and shows what the host reports,
   a tenth of a second behind so there is always something to blend towards. Your own hole is the exception: it moves the moment you steer,
   and is nudged into line with the host's version of it. */
const feed={q:[],snaps:[],base:null,dev:.01,delay:.1,track:[],aim:0,ghost:null,live:new Set,rest:[]};
function clearFeed(){Object.assign(feed,{q:[],snaps:[],base:null,dev:.01,delay:.1,track:[],aim:0,ghost:null,live:new Set,rest:[]})}
const sendAct=(k,v)=>{if(net.line)send(net.line,{a:k,v})};

/* ───────── What arrives ───────── */
function fromHost(m){
  if(m.room&&Array.isArray(m.room.who)){const r=m.room;net.room={kind:own(PLAYS,r.kind)?r.kind:'battle',on:!!r.on,you:fin(r.you)|0,who:r.who.slice(0,MOST).map(p=>({...tidyLook(p),side:p?.side===2?2:1}))};if(S.mode==='menu'&&S.panel!=='party')panel('party');showParty()}
  if(m.start)begin(m.start);if(m.lobby){clearFeed();S.panel='party';toMenu();showParty()}
  if(!Number.isFinite(m.T)||S.mode==='menu')return;if(Array.isArray(m.o))for(const c of m.o)if(c[0]==='n')born(c);
  if(Array.isArray(m.e))for(const e of m.e)if(Array.isArray(e)&&own(SHOW,e[0]))try{SHOW[e[0]](...e.slice(1))}catch{}
  feed.q.push(m);if(document.hidden&&feed.q.length>100)while(feed.q.length)apply(feed.q.shift())}
function begin(t){
  if(!own(PLAYS,t.kind)||!own(SKIES,t.sky)||!Array.isArray(t.who)||t.who.length<1||t.who.length>HOLES||!t.who[t.you])return;clearFeed();const i=t.you|0;S.bossAt=clamp(fin(t.boss)|0,0,BOSSES.length-1);if(t.kind==='boss'&&![1,2].every(n=>t.who.some(p=>p?.team===n))||t.kind==='ball'&&!t.who.every(p=>p?.team===1||p?.team===2))return;
  start(t.kind,-1,{seed:fin(t.seed)|0,sky:t.sky,twist:own(TWISTS,t.twist)?t.twist:'',you:i,evs:Array.isArray(t.evs)?t.evs.map(String):[],who:t.who.map(p=>({...tidyLook(p),ai:!!p.ai,team:[0,1,2].includes(p.team)?p.team:0}))})}
const born=c=>{const [,id,k,s,...rgb]=c;if(!own(KIND,k)||!KIND[k].mesh)return;let o=objs[id];if(!o){if(id!==objs.length||KIND[k].list.length>=KIND[k].mesh.instanceMatrix.count)return;o=add(k,0,-300);KIND[o.k].list.push(o);o.extra=1;o.st=3}
  if(o.extra&&o.k===k){o.s=clamp(fin(s,1),.2,3);o.c=rgb.map(v=>fin(v,1));o.y=o.d.h*o.s/2}};
const few=n=>clamp(fin(n),0,220),hole=i=>holes[fin(i,-1)],hue=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#ffffff',line=v=>String(v??'').slice(0,120);
const SHOW={
  say:(t,s,n)=>say(line(t),Array.isArray(s)?s.slice(0,2).map(line):line(s),clamp(fin(n,1),.2,4)),pop:(t,x,z,b)=>pop(line(t),fin(x),fin(z),b),tone,buzz:n=>buzz(clamp(fin(n),0,300)),mark:(x,z,t)=>mark(fin(x),fin(z),clamp(fin(t,1),.1,4)),
  sfx:(k,...a)=>{if(own(sfx,k))sfx[k](...a)},shake:v=>shake(clamp(fin(v),0,3)),hint:k=>{if(own(HINTS,k))hint(k)},learn:(k,n)=>{if(Object.values(HINTS).some(h=>h[0]===k))learn(k,clamp(fin(n,1),0,9))},
  cards:(ks,f,n)=>{ks=ks.filter(k=>own(PERKS,k)).slice(0,3);if(ks.length)cards(ks,!!f,clamp(fin(n,9),1,30))},gained:k=>{if(own(PERKS,k))gained(k)},
  dust:(x,z,r,n,p,c)=>dust(fin(x),fin(z),fin(r,1),few(n),fin(p,1),hue(c)),sparks:(x,y,z,n,c,p)=>sparks(fin(x),fin(y),fin(z),few(n),hue(c),fin(p,1)),fireball:(x,z,r,p)=>fireball(fin(x),fin(z),fin(r,1),clamp(fin(p,1),.1,2)),rubble:(x,z,r,n,c,p)=>rubble(fin(x),fin(z),fin(r,1),few(n),hue(c),fin(p,1)),
  talk:(i,t,s)=>{if(hole(i))talk(hole(i),line(t),clamp(fin(s,1),.2,4))},hop:i=>{hole(i).hop=1},goal:t=>{if(S.pits.length)goalShow(t===2?2:1)},hats:(a,b,n)=>giveHats(hole(a),hole(b),clamp(fin(n),0,99)),
  sight:k=>{if(own(LANDMARKS,k))sight(k)},item:(n,k,x,z)=>{if(own(POWERS,k)&&S.items.length<40)placeItem(n,k,fin(x),fin(z))},took:n=>{const it=S.items.find(i=>i.n===n);if(it)it.t=0},ring:(x,z,t,r,s)=>ringAt(fin(x),fin(z),clamp(fin(t,1),.1,4),clamp(fin(r,2.2),.5,60),clamp(fin(s,5),-60,60)),
  eaten:(b,a)=>{hole(b).killer=hole(a);hole(b).mash=0},plug:(x,z,r)=>plugAt(fin(x),fin(z),clamp(fin(r,1),1,30)),out:(i,x,z,r)=>{const h=hole(i);h.outAt=S.t||.01;h.alive=false;h.killer=null;plugAt(fin(x),fin(z),Math.max(1.2,fin(r,1)*1.12))},
  who:(i,name,c,k,p)=>{const h=hole(i);if(h===seat)return;h.human=!!p;dress(h,tidyLook({name,color:c,skin:k}))},shot:(id,a,b,x,y,z,vx,vy,vz)=>{const o=objs[id];if(o)o.fired={h:hole(a),T:hole(b)||null,t:0}}};
function fromHostFast(b){
  if(!(b instanceof ArrayBuffer)||b.byteLength<5||S.mode==='menu')return;const v=new DataView(b),k=v.getUint8(0),t=v.getFloat32(1);if(!Number.isFinite(t))return;
  if(k===3){for(let p=5;p+12<=b.byteLength;p+=12){const n=v.getUint16(p),o=objs[n&16383];if(!o)continue;(o.sm??=[]).push({t,x:v.getInt16(p+2)/GRID,y:v.getInt16(p+4)/GRID,z:v.getInt16(p+6)/GRID,q:openQ(v.getUint32(p+8))});if(o.sm.length>6)o.sm.shift();o.sm.sort((a,b)=>a.t-b.t);o.air=n;feed.live.add(o)}return}
  if(k!==1)return;const n=v.getUint8(19);if(n!==holes.length||b.byteLength<21+n*23||feed.snaps.length&&t<=feed.snaps.at(-1).t)return;
  const s={t,clock:v.getFloat32(5),count:v.getUint8(9)/20,ack:v.getUint32(10)+v.getUint16(14),h:[]};let p=20;
  for(let i=0;i<n;i++,p+=23){const f=v.getUint8(p+10),a=v.getUint8(p+15)/255*TAU;s.h.push({x:v.getInt16(p)/GRID,z:v.getInt16(p+2)/GRID,vx:v.getInt16(p+4)/GRID,vz:v.getInt16(p+6)/GRID,r:v.getUint16(p+8)/2000,alive:!!(f&1),boosting:!!(f&2),hot:!!(f&4),vor:v.getUint8(p+11)/50,stun:v.getUint8(p+12)/80,boost:v.getUint8(p+13)/255,charge:v.getUint8(p+14)/255,fx:Math.cos(a),fz:Math.sin(a),score:v.getUint32(p+16),u:v.getUint16(p+20)/65535,lv:Math.min(v.getUint8(p+22),GROWTH.length-1)})}
  feed.snaps.push(s);if(feed.snaps.length>30)feed.snaps.shift();
  for(let m=v.getUint8(p++);m>0&&p+5<=b.byteLength;m--,p+=5){const o=objs[v.getUint16(p)],w=o?.home;if(!w||o.mv!==w)continue;const L=lapOf(w),s=v.getUint16(p+2)/65535*L,d=((s-w.s)%L+L*1.5)%L-L/2,e=v.getInt8(p+4);if(w.walk)w.dir=e<0?-1:1;else w.v=e/10;w.s=Math.abs(d)>9?s:(w.s+d*.5+L)%L}
  // how far behind the host to stay: the steadier the messages, the closer
  const off=performance.now()/1000-t;if(feed.base===null)feed.base=off;const d=off-feed.base;feed.base+=d*(d<0?.2:.04);feed.dev+=(Math.abs(d)-feed.dev)*.05;feed.delay+=(clamp(.07+feed.dev*2.5,.08,.3)-feed.delay)*.05;correct(s)}

/* ───────── Your own hole ───────── */
function correct(s){ // compare where the host had you with where you were when you sent that input
  const h=seat,q=s.h[h.i];if(!q.alive||!h.alive)return;const T=feed.track;let i=T.length-1;while(i>0&&T[i].t>s.ack)i--;const a=T[i];if(!a)return;const b=T[i+1]||a,u=b===a?0:clamp((s.ack-a.t)/(b.t-a.t),0,1);
  let dx=q.x-lerp(a.x,b.x,u),dz=q.z-lerp(a.z,b.z,u);const far=Math.hypot(dx,dz),k=far>9?1:far<.03?0:.3;dx*=k;dz*=k;h.x+=dx;h.z+=dz;for(const p of T){p.x+=dx;p.z+=dz}}
function drive_(h,dt){
  const now=performance.now(),go=S.mode==='play'&&S.count<=0&&h.alive,[x,z]=go&&h.stun<=0?steer(h):[0,0],push=h.boosting&&!!(x||z)&&go;
  if(x||z){const l=Math.hypot(x,z);h.fx=x/l;h.fz=z/l}if(h.alive){drag(h);glide(h,x,z,push,S.freeze>0&&!!S.freezer&&foes(h,S.freezer),dt);if(push)rushing(h,dt);feed.track.push({t:now,x:h.x,z:h.z});while(feed.track.length>2&&feed.track[0].t<now-2500)feed.track.shift()}
  if((feed.aim-=dt)<=0&&net.line){feed.aim=.03;const b=new ArrayBuffer(8),v=new DataView(b);v.setUint8(0,2);v.setUint32(1,now);v.setInt8(5,x*127);v.setInt8(6,z*127);v.setUint8(7,wantsBoost()&&$('paused').hidden?1:0);sendFast(net.line,b)}}

/* ───────── Everything else ───────── */
function apply(m){
  if(Array.isArray(m.o))for(const c of m.o)if(Array.isArray(c)&&c[0]!=='n')change(c);
  const w=m.w||{},o_=i=>objs[fin(i,-1)];
  if('boss'in w)S.boss=w.boss&&o_(w.boss[0])?{o:o_(w.boss[0])}:null;if(w.boss)KIND.lizard.need=fin(w.boss[1],LIZARD.need);
  if('ufo'in w)S.ufo=w.ufo&&o_(w.ufo[0])?{o:o_(w.ufo[0]),on:!!w.ufo[1],down:!!w.ufo[2]}:null;
  if('train'in w)S.train=w.train?{dx:fin(w.train[0]),dz:fin(w.train[1]),toot:S.train?.toot||0,cars:w.train.slice(2,12).map(o_).filter(Boolean)}:null;
  if('herd'in w)S.herd=w.herd?{dx:fin(w.herd[0]),dz:fin(w.herd[1]),list:w.herd.slice(2,24).map(o_).filter(Boolean)}:null;if('hoop'in w)S.hoop=w.hoop&&o_(w.hoop[0])?{o:o_(w.hoop[0])}:null;if(w.hoop)KIND.hoop.need=fin(w.hoop[1],HOOP.need);
  if('lc'in w)S.launch=w.lc&&o_(w.lc[0])?{o:o_(w.lc[0]),t:fin(w.lc[1]),go:w.lc[2]?1:0}:null;
  if('pin'in w)S.pin=w.pin&&o_(w.pin[0])?{o:o_(w.pin[0]),hp:fin(w.pin[1]),max:fin(w.pin[2],1)}:null;if(w.kg&&S.king)Object.assign(S.king,{hp:fin(w.kg[0]),max:Math.max(1,fin(w.kg[1],1)),down:fin(w.kg[2])});
  if(Array.isArray(w.fb)&&S.pits.length){const [a,b,r,x,...l]=w.fb;S.tally=[0,fin(a),fin(b)];S.extra=x?1:0;for(const p of S.pits)p.r=clamp(fin(r,FOOT.pit),1,20);S.balls=l.slice(0,4).filter(q=>Array.isArray(q)&&o_(q[0])?.k==='football').map(q=>({o:o_(q[0]),gold:!!q[1],wait:q[2]?1:0,sink:null}))}
  if('truck'in w)S.truck=o_(w.truck)||null;if('tor'in w)S.tor=w.tor?{x:S.tor?.x??fin(w.tor[0]),z:S.tor?.z??fin(w.tor[1]),tx:fin(w.tor[0]),tz:fin(w.tor[1]),t:fin(w.tor[2])}:null;
  if('sl'in w){if(!w.sl)S.sleigh=null;else{const q={};['x','z','y','vx','vz','ry','t','hit','high'].forEach((k,i)=>q[k]=fin(w.sl[i]));if(S.sleigh&&dist(q,S.sleigh)<8)S.sleigh.hit=Math.max(S.sleigh.hit,q.hit);else S.sleigh=q}}
  if(w.fz){S.freeze=fin(w.fz[0]);S.freezer=hole(w.fz[1])||null}if('want'in w)S.wanted=hole(w.want)||null;if('rush'in w)S.rush=!!w.rush;if('len'in w)S.roundLen=Math.max(1,fin(w.len,1));
  if(Array.isArray(w.hats))w.hats.forEach((s,i)=>{const h=holes[i];s=String(s);if(h&&h.hats.map(q=>q.k).join()!==s)h.hats=s.split(',').filter(k=>own(HAT_MODELS,k)).slice(0,40).map(newHat)});
  const n=m.m;if(n&&seat){if(n.ate&&typeof n.ate==='object')seat.ate=Object.fromEntries(Object.entries(n.ate).filter(([k,v])=>own(KIND,k)&&Number.isFinite(v)));if(Array.isArray(n.belly))seat.belly=n.belly.filter(k=>own(KIND,k)).map(k=>({k}));if(Array.isArray(n.n))NUMS.forEach((k,i)=>seat[k]=fin(n.n[i]))}
  if(m.over&&S.mode==='play'){const e=m.over;S.winner=e.win===2?2:1;if(Array.isArray(e.end))e.end.forEach((a,i)=>{const h=holes[i];if(!h||!Array.isArray(a))return;h.score=fin(a[0]);h.lv=clamp(fin(a[1])|0,0,GROWTH.length-1);h.outAt=fin(a[2]);h.note=a[3]?line(a[3]).slice(0,12):undefined});checkGoals();
    wrapUp(Array.isArray(e.prizes)?e.prizes.filter(p=>p&&hole(p.i)).slice(0,20).map(p=>({t:line(p.t),i:p.i,s:line(p.s),w:fin(p.w)})):[])}}
const put=(o,a)=>{o.x=fin(a[0]);o.y=fin(a[1]);o.z=fin(a[2]);o.q=a.slice(3,7).map(v=>fin(v));if(!(Math.hypot(...o.q)>.5))o.q=[0,0,0,1]};
const lights=(o,v)=>{if(o.lamp>=0){lampData[o.lamp]=v;lampTex.needsUpdate=true}};
function change(c){
  const o=objs[fin(c[0],-1)],st=c[1];if(!o)return;const was=o.st;
  if(st>1&&was<2)goneFrom(o,null);if(st===3){if(was===0)unhook(o);o.st=3;lights(o,0);return}
  if(st===2){const h=hole(c[2]);if(!h)return;if(was===0)unhook(o);const wp=o.wp||(h===seat?1:0);put(o,c.slice(3,10));shift(o,wp);Object.assign(o,{st:2,gr:1,hole:h,vy:fin(c[10]),wx:fin(c[11]),wy:fin(c[12]),wz:fin(c[13])});h.bite=1;if(o.d.need>3.9)h.full=.45;lights(o,0);pose(o);return}
  if(st===1){if(was===0)unhook(o);put(o,c.slice(2,9));Object.assign(o,{st:1,gr:1,wp:0,moved:1,amp:o.k==='person'?1.2:o.amp,shot:o.fired||null});o.fired=null;if(!loose.includes(o))loose.push(o);pose(o);return}
  if(st!==0)return;o.shot=null;o.sm=null;const small=c[3];o.moved=small?0:1;if(small)backTo(o);
  if(c[2]===1){const m=o.home;if(!m)return;Object.assign(o,{st:0,mv:m,amp:0,gr:small?.04:1,q:[0,0,0,1],y:o.d.h*o.s*o.sy/2});if(m.walk){if(!walkers.includes(m))walkers.push(m)}else if(!m.L.cars.includes(m)){m.L.cars.push(m);m.L.cars.sort((a,b)=>a.s-b.s)}lights(o,255);return}
  const g={o,x:0,y:0,z:0,q:null,t:.35};put(g,c.slice(4,11));if(was===0)unhook(o);o.st=0;if(small){Object.assign(o,{x:g.x,y:g.y,z:g.z,q:g.q,gr:.04,amp:0});lights(o,255)}else if(was===1&&Math.hypot(g.x-o.x,g.z-o.z)<5)feed.rest.push(g);else Object.assign(o,{x:g.x,y:g.y,z:g.z,q:g.q,gr:1});pose(o)}
// your hole is drawn ahead of the host's copy of it, so shift things around the rim by the same amount
function shift(o,w){const g=feed.ghost;if(g&&w>0){o.x+=(seat.x-g.x)*w;o.z+=(seat.z-g.z)*w}}
const blendQ=(a,b,u,q)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;let l=0;for(let i=0;i<4;i++){q[i]=a[i]+(b[i]*s-a[i])*u;l+=q[i]*q[i]}l=1/Math.sqrt(l||1);for(let i=0;i<4;i++)q[i]*=l};
function follow(dt){
  const N_=feed.snaps,F=feed;if(!N_.length||F.base===null){tick(dt,dt);return}
  const to=performance.now()/1000-F.base-F.delay,e=to-S.t;S.t=Math.abs(e)>.6?to:S.t+dt*clamp(1+e*4,.5,1.6);while(F.q.length&&F.q[0].T<=S.t+.001)apply(F.q.shift());if(S.mode==='menu')return;
  let i=N_.length-1;while(i>0&&N_[i].t>S.t)i--;const A=N_[i],B=N_[i+1]||A,u=B===A?0:clamp((S.t-A.t)/(B.t-A.t),0,1),last=N_.at(-1),late=B===A?clamp(S.t-A.t,0,.12):0;
  S.clock=S.mode==='over'?S.clock:last.clock;S.count=S.mode==='over'?0:last.count;S.freeze=Math.max(0,S.freeze-dt);
  for(const h of holes){
    const a=A.h[h.i],b=B.h[h.i],x=lerp(a.x,b.x,u)+a.vx*late,z=lerp(a.z,b.z,u)+a.vz*late,mine=h===seat,now=mine?last.h[h.i]:a;settle(h,dt);
    if(S.mode!=='over')h.score=now.score;h.lv=now.lv;h.mass=now.lv>=GROWTH.length-1?GROWTH[now.lv]:GROWTH[now.lv]+(GROWTH[now.lv+1]-GROWTH[now.lv])*now.u;h.boost=now.boost;h.charge=now.charge;h.stun=now.stun;if(now.hot)h.glow=Math.max(h.glow,1);
    h.vor=now.vor>0?h.vor>0&&Math.abs(h.vor-now.vor)<.5?Math.max(.01,h.vor-dt):now.vor:0;for(const k of ['mega','magnet','turbo','small','ink','trade','safe','frenzy'])h[k]=Math.max(0,h[k]-dt);if(h.chain&&(h.chainT-=dt)<0)h.chainT=0;
    const back=!h.alive&&now.alive&&!h.outAt;if(!h.outAt)h.alive=now.alive;if(back){h.killer=null;h.x=now.x;h.z=now.z;F.track=mine?[]:F.track}
    if(mine){F.ghost={x,z};if(h.alive){h.r+=(now.r-h.r)*Math.min(1,dt*16);drive_(h,dt);if(Math.hypot(h.x-x,h.z-z)>16){h.x=now.x;h.z=now.z;F.track=[]}continue}drive_(h,dt)}
    h.r=mine?now.r:lerp(a.r,b.r,u);h.boosting=a.boosting;h.vx=a.vx;h.vz=a.vz;h.fx=a.fx;h.fz=a.fz;h.x=x;h.z=z;drag(h)}
  if(S.tor){S.tor.t-=dt;const k=Math.min(1,dt*6);S.tor.x+=(S.tor.tx-S.tor.x)*k;S.tor.z+=(S.tor.tz-S.tor.z)*k}if(S.sleigh)flySleigh(S.sleigh,dt);
  drive(dt,S.t);const scary=S.boss||S.ufo||S.herd||S.hoop?holes.concat(S.boss?{x:S.boss.o.x,z:S.boss.o.z,r:5,alive:true,me:1}:[],S.ufo?{x:S.ufo.o.x,z:S.ufo.o.z,r:3,alive:true,me:1}:[],scares()):holes;stroll(dt,scary);graze();things(dt);
  stepMarks(dt);stepPlugs(dt);showVortex(dt);showTornado(dt);shows(dt);showItems(dt);if(S.mode==='play')checkGoals();tick(dt,dt)}
function things(dt){
  const T=S.t,g=feed.ghost,me=seat;
  for(const o of feed.live){const s=o.sm;if(!s||!s.length||o.st>1){feed.live.delete(o);continue}
    let i=s.length-1;while(i>0&&s[i].t>T)i--;const a=s[i],b=s[i+1]||a;if(T-a.t>.5&&b===a){if(o.st===0)continue;feed.live.delete(o);continue}if(a.t>T+.02)continue;
    const u=b===a?0:clamp((T-a.t)/(b.t-a.t),0,1),px=o.x,pz=o.z,py=o.y;o.x=lerp(a.x,b.x,u);o.y=lerp(a.y,b.y,u);o.z=lerp(a.z,b.z,u);blendQ(a.q,b.q,u,o.q);
    if(b!==a){const n=1/(b.t-a.t);o.vx=(b.x-a.x)*n;o.vy=(b.y-a.y)*n;o.vz=(b.z-a.z)*n}
    if(o.k==='lizard'&&o.st===0){o.amp=.8;o.ph+=Math.min(1,Math.hypot(o.x-px,o.z-pz))*.36}
    if(o.st===0&&PETS.includes(o.k)){o.amp=1.2;o.ph+=Math.min(1,Math.hypot(o.x-px,o.z-pz))*(o.k==='penguin'?2.6:1.15)}if(o.k==='hoop'&&o.st===0)o.ph-=Math.min(2,Math.hypot(o.x-px,o.z-pz))/HOOP.R;
    if(o.k==='football'&&g&&me.alive){const D=Math.hypot(o.x-g.x,o.z-g.z)-me.r*.55-FOOT.R;shift(o,clamp(1-D/5,0,1))}
    if(o.st===1){const D=g&&me.alive?Math.hypot(o.x-g.x,o.z-g.z)-me.r:99,w=clamp(1-(D-1)/7,0,1);o.wp=(o.wp||0)+(w-(o.wp||0))*Math.min(1,dt*12);shift(o,o.wp);if(o.air&SHOT){if(o.fired){o.shot=o.fired;o.fired=null}else if(!o.shot)o.shot={h:null,T:null};trail(o,dt)}else o.shot=null;if(o.air&HOT){burn(o)}}
    pose(o)}
  for(let i=loose.length-1;i>=0;i--)if(loose[i].st!==1)loose.splice(i,1);
  for(let i=feed.rest.length-1;i>=0;i--){const r=feed.rest[i],o=r.o;if(o.st!==0||(r.t-=dt)<=0){if(o.st===0){Object.assign(o,{x:r.x,y:r.y,z:r.z,q:r.q});pose(o)}feed.rest.splice(i,1);continue}const k=1-Math.exp(-14*dt);o.x+=(r.x-o.x)*k;o.y+=(r.y-o.y)*k;o.z+=(r.z-o.z)*k;blendQ(o.q,r.q,k,o.q);pose(o)}
  for(const o of objs){
    if(o.st===2){const h=o.hole;stepCaught(o,h,dt);if(o.y<-halfTall(o)-h.r*2.2-6||h.r<.05)o.st=3;else pose(o)}
    else if(o.st===0){if(o.shook){o.shook=0;pose(o)}if(o.gr<1){o.gr=Math.min(1,o.gr+dt*2.2);if(!o.mv)pose(o);continue}
      if(!me.alive||S.count>0)continue;const dx=me.x-o.x,dz=me.z-o.z,r=me.r;if(dx>r||dx<-r||dz>r||dz<-r||dx*dx+dz*dz>r*r)continue;if(o.d.need<r*3&&!o.mv&&!o.extra){o.shook=1;pose(o,(Math.random()-.5)*.05,(Math.random()-.5)*.05)}else if(o.mv&&!o.mv.walk&&!o.extra)sfx.honk()}}}
fromLink();
