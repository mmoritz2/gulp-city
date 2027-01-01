/* Hats. Everyone starts with one, there are never any more, and each one you wear is worth extra points.
   Boost into a rival to snatch the top hat off their stack. Swallow them and you get the lot. */
const HAT_PAY=.05;                                  // extra points per hat worn
const hatPay=h=>1+HAT_PAY*h.hats.length;
// [name, stars needed, model, bosses to beat]
const HATS=[['Party hat',0,'party'],['Santa hat',0,'santa'],['Traffic cone',3,'cone'],['Cowboy hat',6,'cowboy'],['Chef hat',10,'chef'],['Propeller cap',15,'beanie'],['Viking helmet',21,'viking'],['Wizard hat',28,'wizard'],['Rubber duck',36,'duck'],['Crown',45,'crown'],['Top hat',0,'topper',3],['Pirate hat',0,'pirate',6],['Volcano',0,'volcano',10],['Space helmet',12,'space'],['Cupcake',24,'cupcake'],['Golden ball',40,'trophy']];
const hatOpen=h=>h[1]<=stars()&&(h[3]||0)<=beatenBosses().length;
const RIVAL_HATS=['cone','cowboy','wizard','beanie','chef','crown','viking','wizard','cowboy','crown','beanie'];

/* ───────── Models: the brim is about 1 wide and sits at y=0. `rise` is how much higher the next hat in the stack goes. ───────── */
const cone=(r,h,x,y,z,c,n=24)=>part(new THREE.ConeGeometry(r,h,n).translate(x,y+h/2,z),c);
const dome_=(r,y,c,sy=1,a=0,arc=TAU)=>part(new THREE.SphereGeometry(r,28,14,a,arc,0,Math.PI/2).scale(1,sy,1).translate(0,y,0),c);
const HAT_MODELS={
  party:{rise:.95,m:()=>[...Array.from({length:6},(_,i)=>cyl(.82*(1-(i+1)/6.3),.82*(1-i/6.3),.3,0,i*.3,0,['#ff4fa0','#ffd21f','#2fc7ff'][i%3],0,0,28)),ball(.24,0,1.86,0,'#ffffff'),torus(.8,.07,'#ffffff',0,0,0,0).g&&part(new THREE.TorusGeometry(.8,.08,8,30).rotateX(Math.PI/2).translate(0,.05,0),'#ffffff')]},
  santa:{rise:.85,m:()=>[part(new THREE.TorusGeometry(.82,.24,12,30).rotateX(Math.PI/2).translate(0,.18,0),'#fbf7f0'),cyl(.62,.84,.55,0,.2,0,'#d01f1c',0,0,28),part(new THREE.CylinderGeometry(.36,.64,.6,24).rotateZ(-.35).translate(.12,.98,0),'#d01f1c'),part(new THREE.CylinderGeometry(.12,.37,.7,20).rotateZ(-1).translate(.52,1.36,0),'#c21a18'),ball(.25,.92,1.5,0,'#fbf7f0')]},
  cone:{rise:1,m:()=>[soft(1.9,.16,1.9,.06,0,0,0,'#c63d0c'),cyl(.5,.68,.5,0,.12,0,'#ff5a14',0,0,28),cyl(.37,.5,.36,0,.62,0,'#f6f6f2',0,0,28),cyl(.2,.37,.5,0,.98,0,'#ff5a14',0,0,28),cyl(.1,.2,.3,0,1.48,0,'#ff5a14',0,0,28)]},
  cowboy:{rise:.72,m:()=>{const b=new THREE.CylinderGeometry(1.32,1.32,.09,44,1),p=b.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),x=p.getX(i);p.setY(i,p.getY(i)+.34*z*z*.7-.12*x*x*.4)}
    return[part(b.translate(0,.08,0),'#8a5a2e'),part(new THREE.CylinderGeometry(.56,.74,.78,30).scale(1.12,1,.92).translate(0,.45,0),'#96642f'),part(new THREE.CylinderGeometry(.76,.78,.16,30).scale(1.1,1,.93).translate(0,.2,0),'#3b2413'),part(new THREE.SphereGeometry(.56,22,8,0,TAU,0,Math.PI/2).scale(1.12,.3,.6).translate(0,.82,0),'#7d5126'),ball(.09,0,.22,.74,'#ffd21f',0,0,1)]}},
  chef:{rise:1.15,m:()=>[cyl(.72,.66,.72,0,0,0,'#f4f2ec',0,0,30),...Array.from({length:7},(_,i)=>ball(.45,Math.cos(i*TAU/7)*.48,.98,Math.sin(i*TAU/7)*.48,'#ffffff')),ball(.62,0,1.12,0,'#ffffff')]},
  beanie:{rise:.72,m:()=>[...Array.from({length:6},(_,i)=>dome_(.84,.05,['#e2331f','#ffd21f','#1f6fb0','#2f9a55','#ff8a1c','#8b4fa8'][i],.88,i*TAU/6,TAU/6)),part(new THREE.CylinderGeometry(.5,.5,.07,24,1,false,0,Math.PI).rotateY(0).scale(1,1,1.1).translate(0,.08,.72).rotateY(0),'#1f6fb0'),cyl(.05,.05,.3,0,.78,0,'#2a2d33'),...[0,Math.PI].map(a=>part(new THREE.BoxGeometry(.95,.05,.24).rotateX(a?-.35:.35).translate(.5,1.06,0).rotateY(a),a?'#ffd21f':'#e2331f')),ball(.1,0,1.08,0,'#2a2d33',0,0,1)]},
  viking:{rise:.75,m:()=>[dome_(.82,.08,'#a8b0ba',.95),part(new THREE.TorusGeometry(.82,.1,8,30).rotateX(Math.PI/2).translate(0,.1,0),'#c98a2b'),part(new THREE.TorusGeometry(.8,.07,6,20,Math.PI).translate(0,.1,0),'#c98a2b'),...[1,-1].flatMap(s=>[part(new THREE.CylinderGeometry(.17,.25,.42,14).rotateZ(-s*1.25).translate(s*.98,.42,0),'#f1e6cc'),part(new THREE.CylinderGeometry(.1,.17,.42,14).rotateZ(-s*.6).translate(s*1.27,.68,0),'#eadcb8'),part(new THREE.ConeGeometry(.1,.42,14).rotateZ(-s*.05).translate(s*1.38,1.06,0),'#d9c596')])]},
  wizard:{rise:1.1,m:()=>[cyl(1.28,1.32,.08,0,0,0,'#3a1c78',0,0,40),cyl(.52,.8,.62,0,.06,0,'#4a2596',0,0,28),cyl(.8,.82,.14,0,.08,0,'#ffd21f',0,0,28),part(new THREE.CylinderGeometry(.27,.53,.62,24).rotateZ(.14).translate(-.04,.96,0),'#4a2596'),part(new THREE.ConeGeometry(.28,.75,24).rotateZ(.5).translate(-.26,1.55,0),'#4a2596'),...[[.4,.5,.46],[-.3,.72,.46],[.12,1.02,.38],[-.5,.4,-.4],[.35,.8,-.4]].map(p=>part(new THREE.OctahedronGeometry(.12).translate(...p),'#ffe27a'))]},
  duck:{rise:1.25,m:()=>KIND.duck.m().map(p=>({...p,g:p.g.clone().scale(.92,.92,.92).rotateY(-Math.PI/2)}))},
  topper:{rise:1.25,m:()=>[cyl(1.22,1.22,.09,0,.05,0,'#17171c',0,0,40),part(new THREE.TorusGeometry(1.2,.07,8,40).rotateX(Math.PI/2).translate(0,.1,0),'#26262e'),cyl(.86,.72,1.35,0,.1,0,'#1b1b21',0,0,36),cyl(.755,.735,.26,0,.16,0,'#d01f3c',0,0,36),cyl(.87,.86,.05,0,1.44,0,'#2a2a33',0,0,36)]},
  pirate:{rise:.8,m:()=>{const b=new THREE.CylinderGeometry(1.35,1.25,.1,48,1),p=b.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setY(i,p.getY(i)+Math.abs(z)*Math.abs(z)*.55);p.setZ(i,z*.72)}
    const f=(x,y,r,c='#f4f0e4')=>ball(r,x,y,.98,c,0,0,1);return[part(b.translate(0,.1,0),'#1a1a20'),part(new THREE.SphereGeometry(.78,28,12,0,TAU,0,Math.PI/2).scale(1.12,.95,.8).translate(0,.1,0),'#212129'),part(new THREE.CapsuleGeometry(.33,1.5,4,14).rotateZ(Math.PI/2).scale(1,1.25,.32).translate(0,.55,.78),'#1a1a20'),part(new THREE.TorusGeometry(1.02,.05,6,30,Math.PI).scale(1,.42,1).translate(0,.62,.9),'#e8b93c'),
      f(0,.68,.24),f(0,.47,.15),f(-.09,.69,.1,'#17171c'),f(.09,.69,.1,'#17171c'),...[-1,1].map(s=>part(new THREE.CapsuleGeometry(.05,.62,3,6).rotateZ(s*1.1).translate(0,.45,.93),'#f4f0e4'))]}},
  space:{rise:1.35,m:()=>[part(new THREE.TorusGeometry(.72,.15,10,32).rotateX(Math.PI/2).translate(0,.12,0),'#aeb4bd'),ball(.86,0,.82,0,'#f3f4f6'),part(new THREE.SphereGeometry(.78,26,16).scale(.95,.74,.55).translate(0,.86,.5),'#f2a51c'),part(new THREE.TorusGeometry(.72,.07,8,34).scale(.98,.76,1).translate(0,.86,.55),'#c9ced6'),ball(.13,-.24,1.06,.87,'#ffe7ae'),...[1,-1].map(k=>part(new THREE.CylinderGeometry(.24,.24,.2,20).rotateZ(Math.PI/2).translate(k*.88,.8,0),'#d8402a')),cyl(.03,.03,.5,.55,1.42,-.2,'#8d939c'),ball(.1,.55,1.95,-.2,'#ff3b2a')]},
  cupcake:{rise:1.4,m:()=>[cyl(.8,.56,.62,0,0,0,'#d9487f',0,0,30),...Array.from({length:14},(_,i)=>{const a=i*TAU/14;return part(new THREE.CapsuleGeometry(.05,.5,3,6).rotateZ(-.37).translate(.7,.31,0).rotateY(a),'#f48db4')}),...[[.66,.27,.72],[.5,.25,1.02],[.32,.22,1.28]].map(([r,t,y])=>part(new THREE.TorusGeometry(r-.06,t,12,32).rotateX(Math.PI/2).translate(0,y,0),'#fff1f6')),ball(.55,0,.72,0,'#fff1f6'),ball(.22,0,1.58,0,'#d3122e'),part(new THREE.CapsuleGeometry(.022,.3,3,6).rotateZ(-.4).translate(.08,1.9,0),'#4c7a2a'),...Array.from({length:16},(_,i)=>{const a=i*2.4,q=i%3,r=[.83,.66,.46][q],y=[.8,1.09,1.35][q];return part(new THREE.CapsuleGeometry(.032,.12,3,5).rotateZ(i).translate(r,y,0).rotateY(a),['#2fc7ff','#ffd21f','#7bd13c','#ff7a1c'][i%4])})]},
  trophy:{rise:1.5,m:()=>{const v=new THREE.IcosahedronGeometry(1,0).attributes.position,seen=[];for(let i=0;i<v.count;i++){const p=new Vector3().fromBufferAttribute(v,i);if(!seen.some(q=>q.distanceTo(p)<.1))seen.push(p)}
    return[part(new THREE.TorusGeometry(.6,.13,10,30).rotateX(Math.PI/2).translate(0,.1,0),'#7a4a12'),ball(.8,0,.88,0,'#ffbe2b'),...seen.map(p=>part(new THREE.SphereGeometry(.84,10,4,0,TAU,0,.36).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new Vector3(0,1,0),p.clone().normalize())).translate(0,.88,0),'#8c4d05'))]}},
  volcano:{rise:1,m:()=>[part(new THREE.CylinderGeometry(.42,1.1,1.15,11).translate(0,.57,0),'#4a3a34'),part(new THREE.CylinderGeometry(.5,.62,.22,11).translate(0,1.08,0),'#5a463d'),ball(.42,0,1.12,0,'#ff6a14'),ball(.24,.08,1.42,.04,'#ffc02e'),ball(.15,-.2,1.62,.02,'#ff6a14'),ball(.1,.22,1.78,-.05,'#ffc02e'),...[.3,1.6,2.9,4.4,5.4].map((a,i)=>part(new THREE.CapsuleGeometry(.09+.03*(i%2),.55+.15*(i%3),3,7).rotateX(-.52).translate(0,.72-.08*(i%3),.68).rotateY(a),i%2?'#ff8a1c':'#ff4a14'))]},
  crown:{rise:.72,m:()=>[part(new THREE.CylinderGeometry(.84,.74,.55,30,1,true),'#ffc02e'),part(new THREE.CylinderGeometry(.8,.7,.55,30,1,true).scale(-1,1,1),'#a8730d'),part(new THREE.TorusGeometry(.76,.09,8,30).rotateX(Math.PI/2).translate(0,-.25,0),'#e8a81c'),...Array.from({length:7},(_,i)=>{const a=i*TAU/7;return[part(new THREE.ConeGeometry(.24,.55,4).scale(1,1,.4).rotateY(-a+Math.PI/2).translate(Math.cos(a)*.84,.5,Math.sin(a)*.84),'#ffc02e'),ball(.1,Math.cos(a)*.86,.82,Math.sin(a)*.86,'#fff3b0',0,0,1),ball(.11,Math.cos(a+.45)*.83,.02,Math.sin(a+.45)*.83,['#e2331f','#2fc7ff','#7be04b'][i%3],0,0,1)]}).flat()].map(p=>(p.g.translate(0,.32,0),p))}};
const hatMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,side:THREE.DoubleSide});lit.push(hatMat);
const hatMesh={};
for(const k in HAT_MODELS){const m=hatMesh[k]=new THREE.InstancedMesh(weld(HAT_MODELS[k].m().filter(p=>p&&p.g)),hatMat,HOLES+6);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m)}

const newHat=k=>({k,x:0,y:0,z:0,fly:0,fx:0,fy:0,fz:0,set:0});
function giveHats(a,b,n){ // the top n hats fly across from b to a
  if(b.hats.length&&n)cast('hats',a.i,b.i,n);  const q=b.hats.splice(Math.max(0,b.hats.length-n));for(const t of q)Object.assign(t,{fly:1,fx:t.x,fy:t.y,fz:t.z});a.hats.push(...q);a.topHats=Math.max(a.topHats,a.hats.length);return q.length}
const hatWord=n=>`${n} hat${n===1?'':'s'}, +${Math.round(n*HAT_PAY*100)}% points`;

/* Boosting into someone you can't swallow knocks them back, and their top hat lands on you. Works on bigger holes too, if you dare. */
function ram(){
  for(const a of holes){if(!a.alive||!a.boosting||a.ramT>S.t||a.stun>0||a.r<.6)continue;
    for(const b of holes){if(!foes(a,b)||!b.alive||b.r<.6||b.bareT>S.t||b.safe>0&&b.human||a.r>b.r*BIGGER||S.king&&S.king.down>0&&isKing(b))continue;const big=isKing(b),woozy=big&&b.stun>0;
      const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;if(d>(a.r+b.r)*.97)continue;const nx=dx/d,nz=dz/d;if((a.vx-b.vx)*nx+(a.vz-b.vz)*nz<4)continue;
      const heavy=clamp(b.r/a.r,.6,1.6);a.vx-=nx*30*heavy;a.vz-=nz*30*heavy;b.vx+=nx*30/heavy;b.vz+=nz*30/heavy;a.stun=Math.max(a.stun,a.human?.08:.2);if(!big)b.stun=Math.max(b.stun,b.human?.18:a.perks.dozer?1.3:.55);else{b.vx*=.4;b.vz*=.4;a.safe=Math.max(a.safe,.8)}a.ramT=S.t+(woozy?.9:2);b.bareT=S.t+(big?.3:2.5);a.bite=b.bite=1;
      const got=giveHats(a,b,1);if(got)a.snatched++;if(big){const d=hurtKing(a,(woozy?4:1.5)*(a.perks.dozer?1.5:1));if(d&&woozy)tell(a,()=>pop('Direct hit!',b.x,b.z,1))}charge(a,VORTEX.perHit*.6);
      const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;sparks(mx,1,mz,22,'#ffffff',1.1);heard(mx,mz,52,()=>{sfx.bonk();shake(.55)});
      tell(a,()=>{buzz(35);if(got){say('Hat snatched!',hatWord(a.hats.length),1.2);sfx.chime([784,1047,1319],'square',.05,.06)}else pop('Bump!',b.x,b.z)});
      tell(b,()=>{buzz(70);if(got)say('Hey, my hat!',`Boost into ${a.name} to get it back`,1.6)});
      if(a.human){if(!b.human)talk(b,got?pick2(['My hat!','Give it back!','Rude!']):'Oof!',1.6)}else if(b.human)talk(a,got?pick2(['Suits me','Finders keepers','Thanks!']):'Boop!',1.8);else if(got)talk(a,pick2(['Yoink!','Mine now']),1.2);
      break}}}

/* Draw the stacks. Each hat chases its place a little slower than the one below, so a tall pile sways when you turn. */
const hq=new THREE.Quaternion(),hr=new THREE.Quaternion(),hAx=new Vector3(0,1,0),hTx=new Vector3(1,0,0),hp=new Vector3(),hv=new Vector3(),hm=new Matrix4(),LEAN=.5;
function stackHats(dt){
  for(const k in hatMesh)hatMesh[k].count=0;const yaw=S.cam.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),up=Math.cos(LEAN),bk=Math.sin(LEAN);
  for(const h of holes){let rise=0;h.crest=null;if(h.r<.25)continue;
    for(let i=0;i<h.hats.length;i++){
      const q=h.hats[i],s=(h.r*.34+.1)*Math.pow(.95,i)*(1+(i===0?h.bite*.1:0)),back=h.r*1.05+rise*bk,tx=h.x-sy*back,tz=h.z-cy*back,ty=h.r*.27+rise*up+Math.sin(h.hop*Math.PI)*h.r*(.5+i*.25);let spin_=q.k==='beanie'?S.t*3:0;
      if(!q.set||q.fly<=0&&Math.hypot(tx-q.x,tz-q.z)>h.r*2+14){q.set=1;q.x=tx;q.y=ty;q.z=tz}
      if(q.fly>0){q.fly=Math.max(0,q.fly-dt*1.9);const u=1-q.fly,e=u*u*(3-2*u);q.x=lerp(q.fx,tx,e);q.z=lerp(q.fz,tz,e);q.y=lerp(q.fy,ty,e)+Math.sin(u*Math.PI)*(2.5+h.r*.6);spin_=u*TAU*2}
      else{const e=1-Math.exp(-62/(1+i*.4)*dt);q.x+=(tx-q.x)*e;q.z+=(tz-q.z)*e;q.y+=(ty-q.y)*e}
      hq.setFromAxisAngle(hAx,yaw).multiply(hr.setFromAxisAngle(hTx,-LEAN));hq.multiply(hr.setFromAxisAngle(hAx,spin_+(i%2?.3:-.2)*(i>0)));
      const m=hatMesh[q.k];if(m.count<12)m.setMatrixAt(m.count++,hm.compose(hp.set(q.x,q.y,q.z),hq,hv.setScalar(s)));
      rise+=HAT_MODELS[q.k].rise*s;h.crest=q;q.s=s}}
  for(const k in hatMesh){hatMesh[k].visible=hatMesh[k].count>0;hatMesh[k].instanceMatrix.needsUpdate=true}}

/* Little pictures of each hat for the menu, drawn once with the game's own renderer */
let hatPics=null;
function hatPictures(){
  if(hatPics)return hatPics;hatPics={};const n=112,s=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,1,.1,30),l=new THREE.DirectionalLight('#fff',3.2),rt=new THREE.WebGLRenderTarget(n,n,{samples:4}),px=new Uint8Array(n*n*4),cv=document.createElement('canvas'),x=cv.getContext('2d'),im=x.createImageData(n,n);
  cv.width=cv.height=n;l.position.set(-2,4,3);s.add(l,new THREE.HemisphereLight('#ffffff','#b9a48a',1.7));c.position.set(0,2.6,6.4);c.lookAt(0,.72,0);const old=renderer.getClearAlpha();renderer.setClearAlpha(0);const g=v=>255*Math.pow(v/255,1/2.2);
  for(const k in hatMesh){const m=new THREE.Mesh(hatMesh[k].geometry,hatMat);s.add(m);renderer.setRenderTarget(rt);renderer.clear();renderer.render(s,c);renderer.readRenderTargetPixels(rt,0,0,n,n,px);s.remove(m);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=((n-1-j)*n+i)*4,b=(j*n+i)*4;im.data[b]=g(px[a]);im.data[b+1]=g(px[a+1]);im.data[b+2]=g(px[a+2]);im.data[b+3]=px[a+3]}x.putImageData(im,0,0);hatPics[k]=cv.toDataURL()}
  renderer.setRenderTarget(null);renderer.setClearAlpha(old);rt.dispose();return hatPics}
