/* Two more visitors: a runaway train down one of the streets, and a UFO that steals your dinner until you shoot it down. */

/* ───────── Runaway train ───────── */
const FRUIT=['#c4342a','#1f6fb0','#e0a43a','#2f8a5b','#8b4fa8','#d9578a'];
function train(){
  // down the street nearest to you, starting from the closer beach
  const L=loops.slice().sort((a,b)=>{const f=q=>Math.abs(Math.abs((q.axis?me.x:me.z)-q.c)-9);return f(a)-f(b)})[0],al=L.axis?me.z:me.x,dir=al>0?-1:1,cars=[];
  for(let i=0;i<7;i++){const o=bring(i?'wagon':'loco',0,-300,0,i?FRUIT[i-1]:'#ffffff');if(!o)continue;o.mv={rail:1,dx:L.axis?0:dir,dz:L.axis?dir:0,back:i*8.9};if(i)o.c=colorOf(FRUIT[i-1]);cars.push(o)}
  if(!cars.length)return;S.train={L,dir,s:-HALF-14,cars,toot:0,dx:L.axis?0:dir,dz:L.axis?dir:0};everyone(()=>{say('Runaway train!','Get in its way and eat all 7 cars',2.2);sfx.horn(1)})}
function stepTrain(dt){
  const T=S.train;if(!T)return;T.s+=(S.freeze>0?4:18)*dt;let left=0;
  for(const o of T.cars){if(o.st!==0||!o.mv)continue;const p=T.s-o.mv.back;if(p>HALF+18){o.st=3;continue}left++;o.gr=clamp(Math.min(p,-p)+HALF+18,.1,5)/5;const a=p*T.dir;if(T.L.axis){o.x=T.L.c;o.z=a}else{o.x=a;o.z=T.L.c}
    o.y=o.d.h/2+Math.abs(Math.sin(p*.9+o.mv.back))*.09;face(o,Math.atan2(-o.mv.dz,o.mv.dx));pose(o,Math.sin(p*.7+o.mv.back)*.05,Math.cos(p*.8)*.05)}
  if(!left){S.train=null;return}
  const front=T.cars.find(o=>o.st===0&&o.mv),fx=front.x+front.mv.dx*4.4,fz=front.z+front.mv.dz*4.4;
  // everything on the line gets knocked flying
  for(const o of objs)if(o.st<2&&o.gr===1&&o.d.need<3.4&&o.k!=='wagon'&&o.k!=='loco'&&Math.abs(o.x-fx)<4.5&&Math.abs(o.z-fz)<4.5){const side=T.L.axis?o.x-fx:o.z-fz;if(Math.abs(side)>2.6+Math.min(1.3,o.d.dp/2))continue;if(o.st===0){if(loose.length>135)continue;loosen(o)}if(o.st!==1||o.shot)continue;
    const w=(side>=0?1:-1)*R1(6,12),v=R1(9,17)/(1+o.d.need*.12);o.vx=front.mv.dx*v+(T.L.axis?w:0);o.vz=front.mv.dz*v+(T.L.axis?0:w);o.vy=R1(6,11);o.wx=R1(-6,6);o.wz=R1(-6,6);o.wy=R1(-5,5);o.calm=0;if(o.d.need>1){heard(o.x,o.z,50,()=>sfx.metal());sparks(o.x,1.2,o.z,8,'#ffd9a0',.8)}}}
function showTrain(dt){
  const T=S.train;if(!T)return;const front=T.cars.find(o=>o.st===0);if(!front)return;const near=clamp(1.25-dist(front,seat)/55,0,1);
  if(front.k==='loco'&&Math.random()<dt*22)puff({x:front.x+T.dx*3.1,y:4.9,z:front.z+T.dz*3.1,vy:3.4,s0:.9,s1:3.4,a:.6,c:[.7,.7,.72],life:1.6});
  if((T.toot-=dt)<0&&near>.2){T.toot=2.6;sfx.horn(near)}if(near>.35){sfx.chug(near);S.shake=Math.max(S.shake,near*.32)}}

/* ───────── UFO ───────── */
const UFO={hp:3,secs:26,speed:8.5,reach:6.4,carry:26};
const aloft=()=>S.ufo&&!S.ufo.down?S.ufo.o:null; // still flying
const beamer=new THREE.Mesh(new THREE.CylinderGeometry(.24,1,1,40,1,true).translate(0,.5,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:U.uT,k:{value:1}},
  vertexShader:'varying float y,e;void main(){y=uv.y;vec3 n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);e=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying float y,e;uniform float uT,k;void main(){float b=.55+.45*sin(y*38.-uT*11.);gl_FragColor=vec4(vec3(.25,1.,.5)*(.25+.5*b)*e*(.35+.65*y)*k*.75,1.);}'}));
beamer.visible=false;beamer.renderOrder=7;beamer.frustumCulled=false;scene.add(beamer);
function ufo(){
  let best=[0,0],b=1e9;for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=Math.abs(Math.hypot(i*PITCH-HALF-me.x,j*PITCH-HALF-me.z)-42);if(d<b){b=d;best=[i,j]}}
  const [i,j]=best,o=bring('ufo',i*PITCH-HALF,j*PITCH-HALF);if(!o)return;
  S.ufo={o,i,j,pi:i,pj:j,u:1,hp:UFO.hp,t:UFO.secs,bag:[],wob:0,h:60,on:false};everyone(()=>{say('UFO!',['Hit it with Spit 3 times to bring it down','Spit at it 3 times to bring it down'],2.4);sfx.ufo(1)})}
function stepUfo(dt){
  const w=S.ufo;if(!w)return;const o=w.o;if(w.down){w.on=false;if(o.st===3)S.ufo=null;return}
  const me=closest(o);w.t-=dt;const leaving=w.t<=0,high=7.5+Math.min(4,me.r*.45);w.h+=((leaving?90:high)-w.h)*(1-Math.exp(-(leaving?.9:1.7)*dt));
  if(leaving&&w.h>62){for(const q of w.bag){q.held=0;q.back=S.t+3;if(S.kind==='solo'&&!q.extra&&!q.paid)S.eaten++}everyone(()=>say('The UFO got away',w.bag.length?`It took ${w.bag.length} things with it`:'',1.6));o.st=3;S.ufo=null;return}
  if(w.u>=1){const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(d=>[w.i+d[0],w.j+d[1]]).filter(q=>q[0]>=0&&q[1]>=0&&q[0]<=N&&q[1]<=N&&!(q[0]===w.pi&&q[1]===w.pj)),far=q=>Math.hypot(q[0]*PITCH-HALF-me.x,q[1]*PITCH-HALF-me.z);opts.sort((p,q)=>far(p)-far(q));w.pi=w.i;w.pj=w.j;[w.i,w.j]=Math.random()<.75?opts[0]:pick2(opts);w.u=0}
  if(!(S.freeze>0))w.u+=UFO.speed*(1+.45*Math.sin(S.t*1.7))*dt/PITCH;const u=Math.min(1,w.u);o.x=(w.pi+(w.i-w.pi)*u)*PITCH-HALF+Math.sin(S.t*1.1)*1.4;o.z=(w.pj+(w.j-w.pj)*u)*PITCH-HALF+Math.cos(S.t*.9)*1.4;o.y=w.h+Math.sin(S.t*2.3)*.35;
  w.wob=Math.max(0,w.wob-dt);const tilt=.1+w.wob*.55,a=S.t*(2+w.wob*9);o.q[0]=Math.sin(a)*tilt*.5;o.q[2]=Math.cos(a)*tilt*.5;const y=S.t*1.6;o.q[1]=Math.sin(y/2);o.q[3]=Math.cos(y/2);const l=Math.hypot(...o.q);for(let i=0;i<4;i++)o.q[i]/=l;pose(o);
  w.on=!leaving&&w.wob<=0&&w.h<high+6;if(!w.on)return;const R=UFO.reach;
  let n=0;for(const q of objs){if(q.st>1||q.gr<1||q.d.need>3.1||q.k==='wagon'||q.k==='loco'||q===o||q.shot||Math.abs(q.x-o.x)>R||Math.abs(q.z-o.z)>R)continue;const dx=o.x-q.x,dz=o.z-q.z;if(dx*dx+dz*dz>R*R)continue;
    if(q.st===0){if(n++>1||loose.length>130||w.bag.length>=UFO.carry)continue;loosen(q);if(q.k==='person')heard(q.x,q.z,60,()=>sfx.scream())}if(q.st!==1)continue;
    q.vx+=(dx*5-q.vx*2)*dt;q.vz+=(dz*5-q.vz*2)*dt;q.vy+=((GRAV*1.02)+(6.5-q.vy)*4)*dt;q.wy+=3*dt;q.calm=0;if(q.y>o.y-2.2&&w.bag.length<UFO.carry){q.st=3;q.held=1;w.bag.push(q)}}}
function showUfo(){
  const w=S.ufo;beamer.visible=!!w&&w.on&&!w.down;if(!w||w.down)return;const o=w.o,d=dist(o,seat);if(d<55)sfx.ufo(clamp(1.2-d/55,.15,1));if(w.on){beamer.position.set(o.x,0,o.z);beamer.scale.set(UFO.reach,Math.max(.1,o.y-1.2),UFO.reach)}}
function hurtUfo(h,o){
  const w=S.ufo,u=w.o;w.hp--;w.wob=.9;sparks(u.x,u.y,u.z,34,'#8dffb0',1.4);heard(u.x,u.z,70,()=>{sfx.bonk();sfx.metal();shake(.6)});charge(h,VORTEX.perHit);if(h.human)h.hits++;tell(h,()=>buzz(40));
  if(w.hp>0){tell(h,()=>pop(`${w.hp} more`,u.x,u.z,1));return}
  // down it comes, along with everything it took
  w.down=1;if(h.human)h.downed++;KIND.ufo.need=clamp(h.r*.8,1,4);Object.assign(u,{st:1,vx:0,vy:3,vz:0,wx:R1(-3,3),wy:6,wz:R1(-3,3),calm:0,moved:1});loose.push(u);const n=w.bag.length;
  everyone(()=>{say('UFO down!',n?`Grab it, and the ${n} things it stole`:'Grab it before someone else does',2);sfx.chime([1319,988,784,523],'square',.08,.07)});S.booms.push({h:{x:u.x,z:u.z,r:3},t:.7,p:.8,by:h,sky:1});
  for(const q of w.bag){const a=R1(0,TAU),v=R1(3,13);Object.assign(q,{held:0,st:1,paid:0,hole:null,mv:null,moved:1,gr:1,x:u.x+Math.cos(a)*2,z:u.z+Math.sin(a)*2,y:u.y+R1(0,2),vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R1(6,14),wx:R1(-6,6),wy:R1(-6,6),wz:R1(-6,6),calm:0,fitT:0});loose.push(q);pose(q)}w.bag=[]}
