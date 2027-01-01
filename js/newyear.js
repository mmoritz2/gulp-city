/* Fireworks, and the New Year's party: from 30 December to 2 January they go off over the city, and a mirror ball comes down for the last ten seconds of a match.
   All of this is only on your own screen. */
const SHELLS=['#ff4fa0','#ffd21f','#2fc7ff','#7be04b','#ff8a2b','#b08bff','#ffffff'];
let shells=[],shellT=1,nye=(()=>{const d=new Date(),m=d.getMonth(),n=d.getDate();return m===11&&n>=30||m===0&&n<=2})();
const newYearNo=()=>{const d=new Date();return d.getFullYear()+(d.getMonth()===11?1:0)};
function shell(x,z,top,c,big=1,wait_=0){if(shells.length<16)shells.push({x,z,y:.5,top,c,big,wait:wait_,vx:R1(-1.5,1.5)})}
function stepShells(dt){
  for(let i=shells.length-1;i>=0;i--){const s=shells[i];if((s.wait-=dt)>0)continue;s.y+=(s.top*1.1+5+(s.top-s.y)*1.6)*dt;s.x+=s.vx*dt;puff({kind:2,x:s.x,y:s.y,z:s.z,s0:.7*s.big,s1:.1,a:.8,c:[5,3,1],life:.35});if(s.y>=s.top){shells.splice(i,1);burst(s.x,s.y,s.z,s.c,s.big)}}}
function burst(x,y,z,c,big=1){
  const k=lin(c).map(v=>.25+v*5),n=touch?22:40,ring=Math.random()<.25,lean_=R1(0,TAU),two=Math.random()<.35?lin(pick2(SHELLS)).map(v=>.25+v*5):k;
  for(let i=0;i<n;i++){const u=ring?R1(-.08,.08):R1(-1,1),a=i/n*TAU*(ring?1:7.3),w=Math.sqrt(1-u*u),v=big*(ring?11:R1(7.5,10.5));let vx=Math.cos(a)*w*v,vy=u*v,vz=Math.sin(a)*w*v;if(ring){const q=vx*Math.cos(lean_)*.8;vy+=q}
    puff({kind:1,x,y,z,vx,vy:vy+1.5,vz,g:5,drag:1.15,s0:big>2.5?.5*big:.36*big,s1:.04*big,a:1,c:i%2?k:two,life:R1(.9,1.6)*(big>2.5?1.25:1)})}
  puff({kind:2,x,y,z,s0:2*big,s1:8*big,a:.55,c:k.map(v=>v*.35),life:.3});
  if(ac&&!muted&&every('burst',.09)){const p=big*R1(.7,1);tone(R1(90,130),34,.3,'sine',.13*p);hiss('bandpass',R1(1400,2600),400,.8,.4,.1*p);hiss('highpass',5200,7800,.7,.7,.028*p,.16)}}

/* ───────── The mirror ball ───────── */
const mball=document.createElement('canvas');mball.id='mball';mball.width=mball.height=208;mball.setAttribute('aria-hidden','true');mball.hidden=true;$('hud').before(mball);const mbx=mball.getContext('2d');
const tiles=[];for(let r=0;r<11;r++){const a=-Math.PI/2+(r+.5)*Math.PI/11,n=Math.max(4,Math.round(24*Math.cos(a)));for(let i=0;i<n;i++)tiles.push([a,i/n*TAU,n,Math.random()])}
function drawBall(left){
  const R=96,h=Math.PI/22,t=performance.now()/1000,sp=t*.9;mbx.clearRect(0,0,208,208);mbx.save();mbx.translate(104,104);mbx.fillStyle='#23263a';mbx.beginPath();mbx.arc(0,0,R,0,TAU);mbx.fill();
  for(const [a,b,n,s] of tiles){const l=((b+sp)%TAU+TAU)%TAU;if(Math.cos(l)<-.02)continue;const w=Math.PI/n*.9,P=(u,v)=>[Math.sin(clamp(v>Math.PI?v-TAU:v,-1.57,1.57))*Math.cos(u)*R,-Math.sin(u)*R],q=[P(a-h*.88,l-w),P(a-h*.88,l+w),P(a+h*.88,l+w),P(a+h*.88,l-w)],g=.5+.5*Math.sin(s*40+t*5+l*3),lit_=g>.9,hue=(s*360+t*60)%360;
    mbx.fillStyle=lit_?'#ffffff':`hsl(${hue} ${s>.55?80:10}% ${30+g*42+Math.sin(a)*12+(Math.sin(l>Math.PI?l-TAU:l)<0?8:-8)}%)`;mbx.beginPath();q.forEach((p,i)=>i?mbx.lineTo(...p):mbx.moveTo(...p));mbx.fill()}
  mbx.lineWidth=6;mbx.strokeStyle='#17120e';mbx.beginPath();mbx.arc(0,0,R,0,TAU);mbx.stroke();mbx.restore();mball.style.setProperty('--y',clamp(1-left/10,0,1))}
const lastTen=()=>['battle','teams','mayhem','ball'].includes(S.kind)&&S.mode==='play'&&S.count<=0&&S.clock>0&&S.clock<=10&&!S.extra;
function newYear(dt){
  stepShells(dt);const show_=nye&&lastTen();if(mball.hidden===show_)mball.hidden=!show_;if(show_)drawBall(S.clock);if(!nye||S.panel==='look'&&S.mode==='menu')return;
  if((shellT-=dt)>0)return;const c=S.cam,menu=S.mode==='menu';shellT=(menu?R1(.35,1):S.mode==='over'?R1(.12,.3):show_?R1(.3,.6):R1(1.6,3.4))*(calm?2.5:1);
  if(menu){const a=c.yaw+Math.PI+R1(-.55,.55),d=R1(-10,120);shell(c.x+Math.sin(a)*d,c.z+Math.cos(a)*d,24+(85+d)*R1(.13,.27),pick2(SHELLS),R1(2.6,4.6));return}
  const w=Math.min(.62,.36*innerWidth/innerHeight);shell(c.x+R1(-w,w)*c.d,c.z-R1(-.12,.42)*c.d,c.d*R1(.1,.2),pick2(SHELLS),clamp(c.d/36,.75,2.4))}
