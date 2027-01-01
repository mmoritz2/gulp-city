/* Playing with friends. There is no game server: one player's browser hosts the match and the others connect straight to it.
   PeerJS introduces the browsers to each other; after that everything goes between them.
   Whatever arrives from another browser is checked before use, and names are only ever shown as plain text. */
const SITE='https://mmoritz2.github.io/gulp-city/',WIRE=10;   // raise WIRE whenever the messages change, so an old page can't join a new one
const PEERJS=['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js','sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR'];
const STUN=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]; // these only tell a browser its own address; nothing of the game passes through them
const LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ',ROOM='gulp-city-'+WIRE+'-',MOST=8;
const BOTS={none:3,easy:1,normal:4,hard:7};                  // the rung of the ladder computer holes play at
const PLAYS={battle:'Battle',teams:'Teams',ball:'Hole ball',knockout:'Knockout',mayhem:'Mayhem',boss:'Boss fight'};
Object.assign(net,{kind:'battle',bots:'normal',side:1,code:'',peer:null,line:null,room:null,busy:'',note:'',beat:0,tick:0,over:null,heart:null});
const tidyName=v=>String(v??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,'').trim().slice(0,14)||'Friend';
const tidyLook=p=>({name:tidyName(p?.name),color:/^#[0-9a-f]{6}$/i.test(p?.color)?p.color:RIMS[1],skin:clamp(fin(p?.skin)|0,0,SKINS.length-1),hat:own(HAT_MODELS,p?.hat)?p.hat:'party'});
const read=d=>{try{const m=JSON.parse(d);return m&&typeof m==='object'?m:null}catch{return null}};

/* ───────── Getting connected ───────── */
const lib=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');[s.src,s.integrity]=PEERJS;s.dataset.extra=1;s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
const WHY={'peer-unavailable':'No room with that code. Check it with your friend, and make sure their game is still open.','browser-incompatible':'This browser cannot connect to other players. Try Chrome, Edge, Safari or Firefox.',network:'Could not reach the connection service. Check your internet and try again.','server-error':'The connection service is not answering. Try again in a minute.',full:'That room is full.',old:'You and your friend have different versions of the game. Both of you should refresh the page.',out:'The host removed you from the room.',late:`Could not connect. Try again, or try another Wi-Fi: some work and school networks block this.${/Mac/.test(navigator.platform)&&!touch?' On a Mac, also check that your browser is switched on in System Settings, Privacy & Security, Local Network.':''}`,gone:'The host left, so the room is closed.',lost:'Lost the connection to the host.'};
// a second lane for things that are out of date within moments, where a lost message is better than a late one
function fastLane(c,got){try{const f=c.peerConnection.createDataChannel('fast',{negotiated:true,id:100,ordered:false,maxRetransmits:0});f.binaryType='arraybuffer';f.onmessage=e=>got(e.data);return f}catch{return null}}
const send=(l,m)=>{try{if(l.c.open)l.c.send(JSON.stringify(m))}catch{}};
const sendFast=(l,b)=>{try{const f=l.fast;if(f?.readyState==='open'){if(f.bufferedAmount<60000)f.send(b)}else if(l.c.open)l.c.send(b)}catch{}};
async function newPeer(id){
  if(!window.RTCPeerConnection)throw'browser-incompatible';try{await lib()}catch{throw'network'}const p=new Peer(id,{debug:0,config:{iceServers:STUN}});net.peer=p;
  p.on('disconnected',()=>setTimeout(()=>{if(net.peer===p&&!p.destroyed&&net.host)try{p.reconnect()}catch{}},2000)); // friends already in the room are not affected
  return p}
async function openRoom(tries=0){
  if(net.busy&&!tries)return;busy('Opening a room...');const code=Array.from({length:5},()=>LETTERS[Math.random()*LETTERS.length|0]).join('');let p;
  try{p=await newPeer(ROOM+code)}catch(e){hangUp(e);return}
  p.on('open',()=>{if(net.peer!==p||net.host)return;Object.assign(net,{on:true,host:true,guest:false,links:[],side:1,code,note:'',busy:''});showParty()});
  p.on('connection',welcome);
  p.on('error',e=>{if(net.peer!==p)return;if(e.type==='unavailable-id'&&tries<4){net.peer=null;p.destroy();openRoom(tries+1)}else if(!net.host)hangUp(own(WHY,e.type)?e.type:'network')})}
async function joinRoom(code){
  if(net.busy)return;code=code.toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);if(code.length<5){net.note='A room code is five letters.';showParty();return}
  busy('Connecting...');let p;try{p=await newPeer()}catch(e){hangUp(e);return}
  const late=setTimeout(()=>{if(net.peer===p&&!net.guest)hangUp('late')},16000);
  p.on('error',e=>{if(net.peer===p&&!net.guest){clearTimeout(late);hangUp(own(WHY,e.type)?e.type:'network')}});
  p.on('open',()=>{if(net.peer!==p)return;const c=p.connect(ROOM+code,{reliable:true,serialization:'raw'}),l=net.line={c,fast:null,heard:performance.now()};
    c.on('open',()=>{if(net.line!==l)return;l.fast=fastLane(c,d=>{l.heard=performance.now();fromHostFast(d)});send(l,{hi:{v:WIRE,...myLook()}})});
    c.on('data',d=>{if(net.line!==l)return;l.heard=performance.now();if(typeof d!=='string'){fromHostFast(d);return}const m=read(d);if(!m)return;if(m.no){clearTimeout(late);hangUp(own(WHY,m.no)?m.no:'lost');return}
      if(!net.guest){clearTimeout(late);Object.assign(net,{on:true,host:false,guest:true,code,note:'',busy:''});try{history.replaceState(null,'','#'+code)}catch{}}fromHost(m)});
    c.on('close',()=>{if(net.line===l)hangUp(net.guest?'lost':'late')})})}
// close everything and go back to the start of the friends screen, saying why
function hangUp(why=''){
  const p=net.peer,was=net.on,playing=S.mode!=='menu';for(const l of net.links)send(l,{no:'gone'});if(net.line&&!why)send(net.line,{bye:1});
  Object.assign(net,{on:false,host:false,guest:false,links:[],peer:null,line:null,room:null,busy:'',code:'',over:null,asked:false,note:own(WHY,why)?WHY[why]:''});net.heart?.terminate();net.heart=null;clearFeed();
  if(p)setTimeout(()=>{try{p.destroy()}catch{}},250); // long enough for the goodbye to leave
  try{if(was&&location.hash)history.replaceState(null,'',location.pathname+location.search)}catch{}
  if(playing||was){S.panel='party';toMenu()}showParty()}
function busy(t){net.busy=t;net.note='';showParty()}
addEventListener('pagehide',()=>{for(const l of net.links)send(l,{no:'gone'});if(net.line)send(net.line,{bye:1})});
setInterval(()=>{const now=performance.now();
  for(const l of net.links.slice()){send(l,{p:1});if(now-l.heard>15000)drop(l)}
  if(net.guest){send(net.line,{p:1});const q=now-net.line.heard;if(q>14000)hangUp('lost');else if(q>4000&&S.mode==='play')say('Waiting for the host','Their connection has gone quiet',2.2)}},2000);

/* ───────── Hosting: who is here ───────── */
function welcome(c){
  const l={c,fast:null,out:[],look:null,hole:null,side:0,sent:{},heard:performance.now(),at:0,in:{x:0,z:0,b:false,t:0},budget:20,mv:0};
  l.steer=h=>{if(performance.now()-l.at>1500){h.boosting=false;return[0,0]}h.boosting=mayBoost(h,l.in.b);return[l.in.x,l.in.z]};
  c.on('open',()=>{if(!net.host){c.close();return}if(net.links.length>=MOST-1){send(l,{no:'full'});setTimeout(()=>c.close(),600);return}net.links.push(l);l.fast=fastLane(c,d=>fromGuestFast(l,d))});
  c.on('data',d=>{if(typeof d!=='string')fromGuestFast(l,d);else if(d.length<2000){const m=read(d);if(m)fromGuest(l,m)}});c.on('close',()=>drop(l));c.on('error',()=>drop(l))}
function fromGuest(l,m){
  if(!net.links.includes(l))return;l.heard=performance.now();
  if(m.hi&&!l.look){if(m.hi.v!==WIRE){send(l,{no:'old'});setTimeout(()=>drop(l),600);return}
    const k=tidyLook(m.hi),names=[myLook().name,...net.links.map(q=>q.look?.name)];for(let n=2,b=k.name;names.includes(k.name);n++)k.name=b.slice(0,12)+' '+n;
    const red=[net.side,...net.links.filter(q=>q.look).map(q=>q.side)].filter(s=>s===1).length,all=1+net.links.filter(q=>q.look).length;l.look=k;l.side=red>all-red?2:1;sfx.chime([659,988],'triangle',.08,.08);shareRoom();if(S.mode==='play')slotIn(l);return}
  if(!l.look)return;if(m.side&&S.mode!=='play'){l.side=m.side===2?2:1;shareRoom()}if(m.bye){drop(l);return}
  if(m.a&&l.hole&&S.mode==='play'&&l.budget>=1){l.budget--;if(m.a==='pick'){const o=l.hole.offer,k=o?.ks[fin(m.v,-1)];if(k)grant(l.hole,k)}else if(own(ACTS,m.a))ACTS[m.a](l.hole)}}
function fromGuestFast(l,b){
  if(!(b instanceof ArrayBuffer)||b.byteLength!==8)return;const v=new DataView(b),t=v.getUint32(1);if(v.getUint8(0)!==2||t<l.in.t)return;let x=v.getInt8(5)/127,z=v.getInt8(6)/127;const n=Math.hypot(x,z);if(n>1){x/=n;z/=n}
  l.in={x,z,b:v.getUint8(7)===1,t};l.at=l.heard=performance.now()}
function drop(l,why){
  const i=net.links.indexOf(l);if(i<0)return;net.links.splice(i,1);if(why)send(l,{no:why});setTimeout(()=>{try{l.c.close()}catch{}},300);
  const h=l.hole;if(h){Object.assign(h,{human:false,ai:true,left:1,link:null,offer:null,style:{hunt:1,spit:1,grab:1}});h.skill=lerp(...TOUGH.pace(h.iq),.5);cast('who',h.i,h.name,h.color,h.skin,0);if(S.mode==='play')everyone(()=>say(`${h.name} left`,h.outAt?'':'The computer is steering now',1.6))}
  if(l.look)shareRoom()}
// someone arrived in the middle of a match: give them one of the computer's holes
function slotIn(l){
  const t=twoTeams(S.kind)?l.side:0,free=ranking().filter(h=>!h.human&&!h.outAt&&!(S.king&&h.team===2)),h=free.find(h=>h.left&&h.name===l.look.name)||free.filter(h=>!t||h.team===t)[1]||free[0];if(!h)return; // somebody coming back gets their own hole
  h.left=0;
  Object.assign(h,{human:true,ai:false,link:l,picked:pickSizes().filter(n=>h.lv>=n).length-1,flee:null,prey:null});l.hole=h;dress(h,{...l.look,color:t||holes.some(q=>q!==h&&q.color===l.look.color)?h.color:l.look.color});cast('who',h.i,h.name,h.color,h.skin,1);
  l.out=[];l.sent={};send(l,{start:ticket(l)});for(const o of objs)if(o.extra)o.told=0;const a=objs.filter(o=>o.extra).map(birth);
  for(const o of objs)if(o.st||o.moved||o.extra||o.home&&!o.mv)a.push(stateOf(o));for(let i=0;i<a.length;i+=150)send(l,{T:S.t,o:a.slice(i,i+150)});
  l.out.push(...S.items.map(it=>['item',it.n,it.type,r2(it.x),r2(it.z)]),...plugs.filter(p=>p.r).map(p=>['plug',r2(p.m.position.x),r2(p.m.position.z),r2(p.r)]));for(const q of holes)if(q!==h)tell(q,()=>say(`${h.name} joined`,'',1.3))}
function dress(h,p){
  h.name=p.name;h.color=p.color;h.skin=p.skin;h.tag.textContent=p.name;for(const m of h.rims)m.material.uniforms.c.value.set(p.color);for(const m of [h.shaft,h.pit])m.material.uniforms.uK.value=p.skin;
  if(p.skin===5&&!h.teeth){h.teeth=new THREE.Mesh(teethGeo,teethMat);h.teeth.position.y=-.05;h.g.add(h.teeth)}else if(p.skin!==5&&h.teeth){h.g.remove(h.teeth);h.teeth=null}}

/* ───────── Hosting: telling everyone what is going on ───────── */
const ticket=l=>({seed:S.seed,sky:S.sky,kind:S.kind,boss:S.bossAt,twist:S.twist,you:l.hole.i,evs:S.plan.map(p=>p[1]),who:holes.map(h=>({name:h.name,color:h.color,skin:h.skin,hat:h.hats[0]?.k||'party',ai:!h.human,team:h.team}))});
function announce(){ // a match has just started
  net.over=null;net.beat=0;for(const o of objs){o.sent=0;o.fresh=0}for(const l of net.links){l.hole=holes.find(h=>h.link===l)||null;l.out=[];l.sent={};if(l.hole)send(l,{start:ticket(l)})}
  if(!net.heart)try{net.heart=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));net.heart.onmessage=()=>{if(document.hidden&&net.host&&S.mode!=='menu')world(.033)}}catch{}} // keeps the match going while the host looks at another tab
const r3=v=>Math.round(v*1000)/1000,where=o=>[r2(o.x),r2(o.y),r2(o.z),...o.q.map(r3)];
const birth=o=>['n',o.id,o.k,r2(o.s),...o.c.map(r3)];
const stateOf=o=>o.st===3?[o.id,3]:o.st===2?[o.id,2,o.hole.i,...where(o),r2(o.vy),r2(o.wx),r2(o.wy),r2(o.wz)]:o.st===1?[o.id,1,...where(o)]:o.mv&&!o.extra?[o.id,0,1,o.gr<1?1:0]:[o.id,0,0,o.gr<1?1:0,...where(o)];
function changes(){const a=[];for(const o of objs){if(o.fresh){o.fresh=0;a.push(birth(o));o.sent=-1}if(o.st!==o.sent){o.sent=o.st;a.push(stateOf(o))}}return a}
const worldNow=()=>({boss:S.boss?[S.boss.o.id,r2(KIND.lizard.need)]:0,ufo:S.ufo?[S.ufo.o.id,S.ufo.on?1:0,S.ufo.down?1:0]:0,train:S.train?[S.train.dx,S.train.dz,...S.train.cars.map(o=>o.id)]:0,truck:S.truck?S.truck.id:-1,herd:S.herd?[S.herd.dx,S.herd.dz,...S.herd.list.map(o=>o.id)]:0,hoop:S.hoop?[S.hoop.o.id,r2(KIND.hoop.need)]:0,lc:S.launch?[S.launch.o.id,Math.max(0,Math.ceil(S.launch.t)),S.launch.go]:0,
  tor:S.tor?[S.tor.x,S.tor.z,S.tor.t].map(r2):0,sl:S.sleigh?['x','z','y','vx','vz','ry','t','hit','high'].map(k=>r2(S.sleigh[k])):0,fz:[r2(S.freeze),S.freezer?S.freezer.i:-1],want:S.wanted?S.wanted.i:-1,rush:S.rush?1:0,len:S.roundLen,pin:S.pin?[S.pin.o.id,r2(S.pin.hp),S.pin.max]:0,kg:S.king?[r2(S.king.hp),r2(S.king.max),S.king.down>0?r2(S.king.down):0]:0,fb:S.pits.length?[S.tally[1],S.tally[2],r2(S.pits[0].r),S.extra,...S.balls.map(b=>[b.o.id,b.gold?1:0,b.sink||b.wait>0?1:0])]:0,hats:holes.map(h=>h.hats.map(q=>q.k).join())});
const NUMS=['hits','swats','vors','holes','powers','bestChain','topHats','snatched','downed','broke','clears','chain','chainT','mega','magnet','turbo','small','ink','trade','tradeLv','mash','safe','frenzy','frenzies','burst','fused','dmg','scored','assists','saves','boots','golds'];
const mineNow=h=>({ate:h.ate,belly:h.belly.map(o=>o.k),n:NUMS.map(k=>r2(h[k]))});
const news=(l,o)=>{const d={};let any=0;for(const k in o){const s=JSON.stringify(o[k]);if(l.sent[k]!==s){l.sent[k]=s;d[k]=o[k];any=1}}return any?d:null};
function tellOver(){net.over={win:S.winner,prizes:awards(),end:holes.map(h=>[h.score,h.lv,r2(h.outAt),h.note||''])}}
function post_(dt){ // twenty times a second
  if(S.mode==='menu')return;for(const l of net.links)l.budget=Math.min(20,l.budget+dt*16);if((net.beat-=dt)>0&&!net.over)return;net.beat=Math.max(-.02,net.beat)+.05;net.tick++;
  const ch=changes(),over=net.over,slow=over||net.tick%4===0,w=slow&&worldNow(),a=packHoles();net.over=null;
  for(const l of net.links){if(!l.hole)continue;const m={T:r3(S.t)};if(ch.length)m.o=ch;if(l.out.length){m.e=l.out;l.out=[]}
    if(slow){const x=news(l,w),y=news(l,mineNow(l.hole));if(x)m.w=x;if(y)m.m=y}if(over)m.over=over;if(Object.keys(m).length>1)send(l,m);
    sendFast(l,stamp(l,a));const b=packThings(l);if(b)sendFast(l,b)}}
/* [1, sent at, clock, count, your input's time, its age] then 23 bytes a hole, then where a few cars and people have got to */
const MOVERS=34,GRID=150; // positions travel as whole numbers of 1/150 of a metre, which reaches 213 metres either side of the middle
function packHoles(){
  const near=[];for(const L of loops)for(const c of L.cars)if(!c.o.extra)near.push(c);near.push(...walkers);net.movers=near;
  const b=new ArrayBuffer(20+holes.length*23),v=new DataView(b);v.setUint8(0,1);v.setFloat32(1,S.t);v.setFloat32(5,S.clock);v.setUint8(9,clamp(Math.ceil(S.count*20),0,255));v.setUint8(19,holes.length);let p=20;
  for(const h of holes){const top=h.lv>=GROWTH.length-1,u=top?1:(h.mass-GROWTH[h.lv])/(GROWTH[h.lv+1]-GROWTH[h.lv]);
    v.setInt16(p,clamp(h.x*GRID,-32000,32000));v.setInt16(p+2,clamp(h.z*GRID,-32000,32000));v.setInt16(p+4,clamp(h.vx*GRID,-32000,32000));v.setInt16(p+6,clamp(h.vz*GRID,-32000,32000));v.setUint16(p+8,clamp(h.r*2000,0,65535));
    v.setUint8(p+10,(h.alive?1:0)|(h.boosting?2:0)|(h.glow>1?4:0));v.setUint8(p+11,clamp(Math.ceil(h.vor*50),0,255));v.setUint8(p+12,clamp(Math.ceil(h.stun*80),0,255));v.setUint8(p+13,clamp(h.boost*255,0,255));v.setUint8(p+14,h.charge>=1?255:clamp(h.charge*250,0,254));
    v.setUint8(p+15,((Math.atan2(h.fz,h.fx)/TAU+1)%1)*255);v.setUint32(p+16,Math.max(0,h.score));v.setUint16(p+20,clamp(u,0,1)*65535);v.setUint8(p+22,h.lv);p+=23}return b}
function stamp(l,a){
  const e=eyesOf(l.hole),R=viewOf(e)+15,pick_=[],all=net.movers;for(let i=0;i<all.length&&pick_.length<MOVERS;i++){l.mv=(l.mv+1)%all.length;const m=all[l.mv];if(Math.hypot(m.o.x-e.x,m.o.z-e.z)<R)pick_.push(m)}
  const b=new Uint8Array(a.byteLength+1+pick_.length*5);b.set(new Uint8Array(a));const v=new DataView(b.buffer);v.setUint32(10,l.in.t);v.setUint16(14,clamp(performance.now()-l.at,0,65535));let p=a.byteLength;v.setUint8(p++,pick_.length);
  for(const m of pick_){v.setUint16(p,m.o.id);v.setUint16(p+2,((m.s/lapOf(m))%1)*65535);v.setInt8(p+4,m.walk?m.dir:clamp(m.v*10,0,127));p+=5}return b.buffer}
const lapOf=m=>m.walk?8*m.off:LOOP,viewOf=h=>(S.pits.length?Math.max(camOf(h.r),FOOT.view)+24:camOf(h.r))*1.25+8;
/* [3, sent at] then 12 bytes for each thing tumbling about near this player */
const SHOT=1<<15,HOT=1<<14;
function packThings(l){
  const e=eyesOf(l.hole),R=viewOf(e);let a=loose.filter(o=>o.st===1&&Math.hypot(o.x-e.x,o.z-e.z)<R+o.d.big);for(const o of [S.boss?.o,S.ufo&&!S.ufo.down?S.ufo.o:null,S.truck,S.hoop?.o,S.launch?.go?S.launch.o:null,S.pin?.o,...S.balls.map(b=>b.o),...(S.train?S.train.cars:[]),...(S.herd?S.herd.list.filter(o=>o.mv):[])])if(o&&o.st===0)a.push(o);
  if(a.length>96){const k=Math.ceil(a.length/96);a=a.filter(o=>(o.id+net.tick)%k===0)}if(!a.length)return null;
  const b=new ArrayBuffer(5+a.length*12),v=new DataView(b);v.setUint8(0,3);v.setFloat32(1,S.t);let p=5;
  for(const o of a){v.setUint16(p,o.id|(o.shot?SHOT:0)|(o.hot?HOT:0));v.setInt16(p+2,clamp(o.x*GRID,-32000,32000));v.setInt16(p+4,clamp(o.y*GRID,-32000,32000));v.setInt16(p+6,clamp(o.z*GRID,-32000,32000));v.setUint32(p+8,packQ(o.q));p+=12}return b}
// a rotation in four bytes: leave out the biggest of its four numbers, which the other three imply
function packQ(q){let m=0;for(let i=1;i<4;i++)if(Math.abs(q[i])>Math.abs(q[m]))m=i;const s=q[m]<0?-1:1;let n=m;for(let i=0;i<4;i++)if(i!==m)n=n*1024+Math.round(clamp(q[i]*s/.7072,-1,1)*511+511);return n}
function openQ(n){const a=[0,0,0];for(let i=2;i>=0;i--){a[i]=((n%1024)-511)/511*.7072;n=Math.floor(n/1024)}const w=Math.sqrt(Math.max(0,1-a[0]*a[0]-a[1]*a[1]-a[2]*a[2]));a.splice(n&3,0,w);return a}

/* ───────── The friends screen ───────── */
const roomNow=()=>({kind:net.kind,bots:net.bots,on:S.mode==='play',who:spread([{name:myLook().name,color:myLook().color,side:net.side},...net.links.filter(l=>l.look).map(l=>({name:l.look.name,color:l.look.color,side:l.side}))])});
function shareRoom(){if(!net.host)return;net.room=roomNow();const all=net.links.filter(l=>l.look);all.forEach((l,i)=>send(l,{room:{...net.room,you:i+1}}));showParty()}
const linkTo=code=>(/^(localhost|127\.|\[)/.test(location.hostname)||!location.protocol.startsWith('http')?SITE:location.origin+location.pathname)+'#'+code;
function showParty(){
  const inRoom=net.on,wait=!!net.busy;if(net.host)net.room=roomNow();const r=net.room;
  $('pout').hidden=inRoom||wait;$('pout').classList.toggle('asked',!!net.asked);$('pcode').previousSibling.textContent=net.asked?'Room code':'Or join with a code';$('pin').hidden=!inRoom;$('pstat').textContent=net.busy||net.note;$('pstat').hidden=!$('pstat').textContent;$('pback').firstChild.textContent=inRoom?'Leave':wait?'Cancel':'Back';$('pname').disabled=wait;$('pname').parentNode.hidden=inRoom;if(!inRoom||!r)return;
  $('pcodeb').textContent=net.code;$('pset').hidden=$('pgo').hidden=!net.host;$('pkind').value=net.kind;$('pbots').value=net.bots;const alone=r.who.length<2,tm=twoTeams(r.kind);
  $('pgo').disabled=net.host&&net.bots==='none'&&alone;
  $('plist').replaceChildren(...r.who.map((p,i)=>{const li=document.createElement('li'),s=document.createElement('span');s.textContent=p.name+(net.host&&!i||net.guest&&i===r.you?' (you)':i?'':' (host)');li.style.setProperty('--c',tm?TEAMS[p.side].c:p.color);li.append(s);
    if(tm){const b=document.createElement('button'),mine=net.host||i===r.you;b.textContent=TEAMS[p.side].name;b.disabled=!mine;b.onclick=()=>{const to=3-p.side;if(net.guest){send(net.line,{side:to});return}if(i)net.links.filter(l=>l.look)[i-1].side=to;else net.side=to;shareRoom()};li.append(b)}
    if(net.host&&i){const b=document.createElement('button');b.textContent='Remove';b.onclick=()=>drop(net.links.filter(l=>l.look)[i-1],'out');li.append(b)}return li}));
  $('pwait').textContent=net.guest?r.on?'A match is on. You are in the next one.':`${PLAYS[r.kind]}. Waiting for the host to start.`:alone?net.bots==='none'?'Send the link to a friend, or add computer holes.':'Send the link to your friends. They can also join after you start.':`${r.who.length} players in the room.`}
function openParty(){audio();S.from='party';panel('party');$('pname').value=calledYou()?'':$('name').value;showParty();$('party').querySelector(net.on?'#pgo':'#popen').focus()}
$('partyb').onclick=openParty;$('pback').onclick=()=>{if(net.on||net.busy){hangUp();return}net.note='';net.asked=false;if(location.hash)history.replaceState(null,'',location.pathname+location.search);panel('menu');$('partyb').focus()};
$('popen').onclick=()=>{audio();openRoom()};$('pjoin').onsubmit=e=>{e.preventDefault();audio();$('pcode').blur();joinRoom($('pcode').value)};
$('pcode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,5)});
$('pname').addEventListener('input',e=>{$('name').value=e.target.value;store.set('name',e.target.value)});$('pname').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('pkind').onchange=e=>{net.kind=own(PLAYS,e.target.value)?e.target.value:'battle';shareRoom()};$('pbots').onchange=e=>{net.bots=own(BOTS,e.target.value)?e.target.value:'normal';shareRoom()};
$('pgo').onclick=()=>{audio();$('pgo').blur();S.bossAt=nextBoss();start(net.kind);shareRoom()};
$('pshare').onclick=async()=>{const url=linkTo(net.code),b=$('pshare').firstChild;try{if(touch&&navigator.share){await navigator.share({title:'Gulp City',text:'Play Gulp City with me',url});return}await navigator.clipboard.writeText(url);b.textContent='Copied'}catch(e){if(e?.name==='AbortError')return;prompt('Copy this link',url)}setTimeout(()=>b.textContent=touch&&navigator.share?'Send link':'Copy link',1600)};
if(touch&&navigator.share)$('pshare').firstChild.textContent='Send link';
function leaveMatch(){if(net.guest){hangUp();return}for(const l of net.links){l.hole=null;send(l,{lobby:1})}S.panel='party';toMenu();shareRoom()}
// opened from a friend's link
function fromLink(){const m=/^#([a-z]{5})$/i.exec(location.hash);if(!m||net.on||net.busy||window.missing)return;S.from='party';panel('party');$('pname').value=calledYou()?'':$('name').value;$('pcode').value=m[1].toUpperCase();net.asked=true;net.note='You have been invited to a room. Pick a name and press Join.';showParty();$('pjbtn').focus()}
addEventListener('hashchange',fromLink);
