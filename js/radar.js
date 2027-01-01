/* The map in the corner: the city from above, how much of each block is gone, every hole, and anything special going on. */
const RAD=150,radCv=$('radar'),radX=radCv.getContext('2d'),radK=RAD/(LIMIT*2+6);radCv.width=radCv.height=RAD*2;
const TINT={R:'#7f9c5e',C:'#cf8a5a',D:'#8f9aa3',T:'#6b86a8',S:'#4fa05c',L:'#77797d',G:'#4d9a45',P:'#559b45',F:'#dd5a9c',Z:'#d9a441',A:'#6f7c8b',K:'#c9573f',Y:'#b9802f',M:'#3c5c9e'};
// a small white shape on the blocks worth finding, drawn about (0, 0) and roughly 8 across
const GLYPH={
  F:c=>{c.arc(0,0,3.6,0,TAU);for(let i=0;i<3;i++){const a=i*Math.PI/3;c.moveTo(Math.cos(a)*3.6,Math.sin(a)*3.6);c.lineTo(-Math.cos(a)*3.6,-Math.sin(a)*3.6)}},
  Z:c=>{c.ellipse(0,1.4,1.7,1.5,0,0,TAU);for(const [x,y] of [[-2.6,-.6],[-.9,-2.4],[.9,-2.4],[2.6,-.6]]){c.moveTo(x+.5,y);c.arc(x,y,.5,0,TAU)}},
  A:c=>{c.moveTo(0,-4);c.lineTo(0,3.6);c.moveTo(-4,1);c.lineTo(0,-1);c.lineTo(4,1);c.moveTo(-1.7,3.8);c.lineTo(0,2.8);c.lineTo(1.7,3.8)},
  K:c=>{c.moveTo(0,-4);c.quadraticCurveTo(2.4,-1.2,1.6,2.4);c.lineTo(-1.6,2.4);c.quadraticCurveTo(-2.4,-1.2,0,-4);c.moveTo(-1.6,1);c.lineTo(-3,3.6);c.moveTo(1.6,1);c.lineTo(3,3.6)},
  M:c=>{c.rect(-2.6,-1,5.2,4.6);c.rect(-1.4,-3.8,2.8,2.8)},S:c=>{c.ellipse(0,0,4,2.8,0,0,TAU);c.moveTo(1.8,0);c.ellipse(0,0,1.8,1,0,0,TAU)},Y:c=>{c.rect(-3.8,.4,7.6,2.8);c.rect(-2.6,-2.8,5.2,3.2)}};
function radar(){
  if(radCv.hidden||!me)return;const c=radX,at=v=>RAD/2+v*radK,p=PITCH*radK,g=13*radK;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,RAD,RAD);
  c.fillStyle=sky.snow?'#dfe6ee':place.shore;c.fillRect(0,0,RAD,RAD);c.fillStyle='#3a3f49';c.fillRect(at(-HALF)-3,at(-HALF)-3,p*N+6,p*N+6);
  blocks.forEach((b,i)=>{const x=at((i%N+.5)*PITCH-HALF),z=at(((i/N|0)+.5)*PITCH-HALF);c.fillStyle=TINT[b.type];c.fillRect(x-g,z-g,g*2,g*2);const u=clamp(b.gone/(b.full*CLEAR||1),0,1);
    if(GLYPH[b.type]&&u<.9){c.save();c.translate(x,z);c.beginPath();GLYPH[b.type](c);c.strokeStyle='#fff';c.lineWidth=1;c.lineJoin='round';c.stroke();c.restore()}
    if(u>0){c.fillStyle=`rgba(12,13,20,${.82*u})`;c.fillRect(x-g,z-g,g*2,g*2)}});
  if(S.pits.length){c.fillStyle='#3f8f3c';c.strokeStyle='#fff';c.lineWidth=1.2;c.beginPath();c.rect(at(-FOOT.x),at(-FOOT.z),FOOT.x*2*radK,FOOT.z*2*radK);c.fill();c.moveTo(at(0),at(-FOOT.z));c.lineTo(at(0),at(FOOT.z));c.stroke();for(const p of S.pits){c.beginPath();c.arc(at(p.x),at(p.z),Math.max(3.4,p.r*radK),0,TAU);c.fillStyle=TEAMS[p.t].c;c.fill();c.stroke()}}
  const spot=(o,col,r=3.4)=>{const k=1+.35*Math.sin(S.t*7);c.beginPath();c.arc(at(o.x),at(o.z),r,0,TAU);c.fillStyle=col;c.fill();c.beginPath();c.arc(at(o.x),at(o.z),r+1.6*k,0,TAU);c.strokeStyle=col;c.lineWidth=1.3;c.stroke()};
  for(const it of S.items){c.fillStyle=POWERS[it.type].color;c.fillRect(at(it.x)-1.6,at(it.z)-1.6,3.2,3.2)}
  if(S.truck&&S.truck.st<2)spot(S.truck,'#ffd21f');if(S.boss&&S.boss.o.st<2)spot(S.boss.o,'#2ee6c4',4);if(S.ufo&&S.ufo.o.st<2)spot(S.ufo.o,'#8dffb0');if(S.hoop&&S.hoop.o.st===0)spot(S.hoop.o,'#ff7ab8',4);if(S.launch)spot(S.launch.o,'#ff4a2e',4);if(S.tor)spot(S.tor,'#e9e4da',4);if(S.sleigh)spot(S.sleigh,'#ff4a5e');if(S.pin)spot(S.pin.o,'#ff4fa0',4);for(const b of S.balls)if(inPlay(b))spot(b.o,b.gold?'#ffd21f':'#ffffff',3);if(S.king?.down>0&&S.king.h.alive)spot(S.king.h,'#ffd21f',5);
  for(const l of [S.train?.cars,S.herd?.list])if(l)for(const o of l)if(o.st===0&&Math.abs(o.z)<LIMIT){c.fillStyle='#fff';c.fillRect(at(o.x)-1.3,at(o.z)-1.3,2.6,2.6)}
  const dot=(h,ring)=>{const r=Math.max(2.1,h.r*radK*1.15);c.beginPath();c.arc(at(h.x),at(h.z),r,0,TAU);c.fillStyle='#0b0b10';c.fill();c.strokeStyle=h.color;c.lineWidth=2;c.stroke();if(ring){c.beginPath();c.arc(at(h.x),at(h.z),r+2.6,0,TAU);c.strokeStyle='#fff';c.lineWidth=1.8;c.stroke()}};
  for(const h of [...holes].sort((a,b)=>b.r-a.r))if(h.alive&&!h.outAt&&h!==me)dot(h,h===S.wanted&&S.t%.6<.3);if(me.alive)dot(me,true)}
