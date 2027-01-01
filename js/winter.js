/* Snow days: what the city swaps in, and the sleigh that flies over throwing presents out. The snow itself is in look.js. */
const SLEIGH={speed:19,gap:.42,near:62};

/* ───────── The sleigh: one mesh, nose towards +x ───────── */
const deer=(x,z,lead)=>{const B='#8a5a35',D='#5b3a22',leg=(a,b,t)=>part(new THREE.CylinderGeometry(.07,.05,.95,7).rotateZ(t).translate(x+a+Math.sin(t)*.35,.55,z+b),D);
  return[part(new THREE.CapsuleGeometry(.36,.95,4,12).rotateZ(Math.PI/2).translate(x,1.3,z),B),leg(.5,.18,.7),leg(.55,-.18,.45),leg(-.5,.18,-.6),leg(-.55,-.18,-.85),
    part(new THREE.CylinderGeometry(.17,.25,.75,10).rotateZ(-.6).translate(x+.78,1.72,z),B),part(new THREE.CapsuleGeometry(.18,.32,4,10).rotateZ(Math.PI/2-.2).translate(x+1.15,2.05,z),B),ball(lead?.13:.08,x+1.47,2.0,z,lead?'#ff2a1c':'#1d1512',0,0,1),ball(.14,x-.86,1.45,z,'#f1e6d6',0,0,1),
    ...[1,-1].flatMap(s=>[part(new THREE.CylinderGeometry(.03,.045,.75,5).rotateX(s*.55).rotateZ(.25).translate(x+.85,2.55,z+s*.26),'#d8c49a'),part(new THREE.CylinderGeometry(.025,.035,.4,5).rotateZ(-.9).translate(x+1.02,2.62,z+s*.32),'#d8c49a')]),
    part(new THREE.TorusGeometry(.39,.05,6,16).rotateY(Math.PI/2).translate(x+.3,1.3,z),'#d01f1c')]};
const sleighMesh=new THREE.Mesh(weld([
  part(new THREE.BoxGeometry(3.4,.18,1.7).translate(-1.6,.75,0),'#a3171b'),part(new THREE.BoxGeometry(3.3,.85,.14).translate(-1.6,1.2,.82),'#c9201f'),part(new THREE.BoxGeometry(3.3,.85,.14).translate(-1.6,1.2,-.82),'#c9201f'),part(new THREE.BoxGeometry(.16,1.6,1.75).rotateZ(.22).translate(-3.35,1.55,0),'#c9201f'),part(new THREE.CylinderGeometry(.75,.75,1.72,20,1,false,0,Math.PI/2).rotateX(Math.PI/2).translate(-.1,.8,0),'#c9201f'),
  ...[.95,-.95].flatMap(z=>[part(new THREE.BoxGeometry(4.6,.1,.12).translate(-1.5,.12,z),'#ffc02e'),part(new THREE.TorusGeometry(.45,.06,6,12,Math.PI*.8).rotateZ(-Math.PI/2).translate(.8,.55,z),'#ffc02e'),...[-2.9,-1.5,-.1].map(x=>part(new THREE.CylinderGeometry(.045,.045,.65,6).translate(x,.42,z),'#ffc02e'))]),
  ball(.95,-2.45,1.9,0,'#7a4a2c'),ball(.6,-2.6,2.7,.15,'#7a4a2c'),...[['#2f8a5b',-2,2.6,.45],['#1f6fb0',-2.95,2.55,-.5],['#ffd21f',-2.1,2.75,-.35]].map(([c,x,y,z])=>part(new THREE.BoxGeometry(.5,.45,.5).rotateY(x*3).translate(x,y,z),c)),
  part(new THREE.SphereGeometry(.68,18,14).scale(1,1.1,1).translate(-.95,1.75,0),'#d01f1c'),part(new THREE.TorusGeometry(.67,.09,8,24).rotateX(Math.PI/2).translate(-.95,1.6,0),'#1b1c20'),ball(.36,-.85,2.62,0,'#e6b795'),part(new THREE.SphereGeometry(.36,14,10).scale(.8,1.1,1).translate(-.66,2.42,0),'#ffffff'),ball(.08,-.48,2.66,0,'#d98a72',0,0,1),part(new THREE.TorusGeometry(.33,.1,8,18).rotateX(Math.PI/2).translate(-.88,2.84,0),'#ffffff'),part(new THREE.ConeGeometry(.33,.75,16).rotateZ(.5).translate(-1.05,3.15,0),'#d01f1c'),ball(.13,-1.27,3.48,0,'#ffffff',0,0,1),
  ...[1,-1].map(s=>part(new THREE.CapsuleGeometry(.15,.6,3,8).rotateZ(1.2).translate(-.35,1.95,s*.5),'#d01f1c')),
  ...[2.6,5.3,8].flatMap((x,i)=>[...deer(x,.75,0),...deer(x,-.75,0)]),...deer(10.6,0,1),...[.75,-.75].map(z=>part(new THREE.CylinderGeometry(.03,.03,9.6,5).rotateZ(Math.PI/2).translate(4.3,1.55,z*.55),'#ffc02e'))]),
  new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,side:THREE.DoubleSide}));
lit.push(sleighMesh.material);sleighMesh.castShadow=true;sleighMesh.visible=false;sleighMesh.frustumCulled=false;scene.add(sleighMesh);

function sleigh(){ // in from one edge, right over your head, and out of the other
  const a=R1(0,TAU),c=Math.cos(a),s=Math.sin(a);S.sleigh={x:me.x-c*95,z:me.z-s*95,y:30,vx:c*SLEIGH.speed,vz:s*SLEIGH.speed,ry:Math.atan2(-s,c),t:0,drop:0,hit:0,high:10+Math.min(7,me.r*.6)};
  everyone(()=>{say('Present drop!',['Hit the sleigh with Spit for more','Spit at the sleigh to shake more loose'],2.2);sfx.bells()})}
function dropGift(x,y,z,vx,vz){const o=bring('gift',x,z,R1(0,TAU),pick2(BRIGHT),R1(.95,1.35));if(!o)return;o.c=colorOf(pick2(BRIGHT));o.pop=1;airborne(o,y,{vx,vz,vy:R1(-2,3),wx:R1(-4,4),wy:R1(-4,4),wz:R1(-4,4)})}
function stepSleigh(dt){
  const q=S.sleigh;if(!q)return;const d=dist(q,closest(q));flySleigh(q,dt);if(q.t>13||q.t>4&&d>130){S.sleigh=null;return}
  if((q.drop-=dt)<0&&d<SLEIGH.near&&Math.abs(q.x)<LIMIT-6&&Math.abs(q.z)<LIMIT-6){q.drop=SLEIGH.gap/crowd();dropGift(q.x,q.y-1,q.z,q.vx*.35+R1(-4,4),q.vz*.35+R1(-4,4))}}
function flySleigh(q,dt){q.t+=dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.hit=Math.max(0,q.hit-dt);q.y+=(q.high+Math.sin(S.t*2.2)*.7-q.y)*(1-Math.exp(-1.1*dt))}
function showSleigh(dt){
  const q=S.sleigh;sleighMesh.visible=!!q;if(!q)return;const d=dist(q,seat);
  sleighMesh.position.set(q.x,q.y,q.z);sleighMesh.rotation.set(Math.sin(S.t*2.6)*.07+q.hit*Math.sin(S.t*38)*.35,q.ry,Math.sin(S.t*5.2)*.06,'YXZ');if(d<70)sfx.bells(clamp(1.2-d/70,.15,1));
  if(Math.random()<dt*50)puff({kind:2,x:q.x+R1(-3,2),y:q.y+R1(-.4,.4),z:q.z+R1(-1,1),vy:-1.5,s0:.3,s1:.05,a:.9,c:pick2([[5,3.4,1],[4,4,4.5],[4.5,1.1,.7]]),life:1})}
function hurtSleigh(h){const q=S.sleigh;if(q.hit>0)return;q.hit=.9;for(let i=0;i<9;i++){const a=R1(0,TAU),v=R1(3,10);dropGift(clamp(q.x+Math.cos(a)*2,-LIMIT+4,LIMIT-4),q.y,clamp(q.z+Math.sin(a)*2,-LIMIT+4,LIMIT-4),Math.cos(a)*v,Math.sin(a)*v)}
  sparks(q.x,q.y,q.z,40,'#ffd24a',1.4);heard(q.x,q.z,80,()=>{sfx.bonk();sfx.chime([1319,1175,988,784],'triangle',.06,.09)});charge(h,VORTEX.perHit);if(h.human)h.hits++;tell(h,()=>{buzz(40);say('Ho ho ouch!','Presents everywhere',1.3)})}

// presents that fell out of the sleigh hold a surprise
function unwrap(h,o){
  if(!o.pop)return;o.pop=0;const say_=t=>tell(h,()=>pop(t,h.x,h.z,1));if(Math.random()>(h.human?.42:.22)){tell(h,()=>sfx.chime([1047,1319],'triangle',.05,.06));return}
  const k=pick2(['magnet','turbo','mega','vortex','points']);sparks(h.x,1,h.z,24,'#ffd24a',1.2);
  if(k==='vortex'){charge(h,.5);if(h.charge<1)say_('Half a vortex!')}
  else if(k==='points'){const n=Math.round(30+h.mass*.03);h.score+=n;say_(`+${n} surprise!`)}
  else{h[k]=Math.max(h[k],POWERS[k].secs*.6);if(k==='turbo')h.boost=1;say_(POWERS[k].name+'!')}
  tell(h,()=>sfx.chime([784,988,1319],'square',.05,.05))}

/* Which sky "Surprise me" gives you. The first time, you get the snow. */
const inWinter=()=>{const m=new Date().getMonth();return m===11||m===0};
// a new place gets shown off the first time, then it is pot luck
function anySky(){for(const [k,s] of [['toured','candy'],['landed','moon'],['snowed','snow']])if(!+store.get(k,0)){store.set(k,1);return s}const all=Object.keys(SKIES);if(inWinter())all.push('snow');return pick2(all)}
