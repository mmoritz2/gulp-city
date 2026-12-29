/* Eyes on the far rim of every hole. They look where it is heading and show what it is up to: angry, scared, dizzy or full. */
const eyeGeo=(()=>{ // white, iris, pupil and a glint, looking down +z
  const g=new THREE.SphereGeometry(1,28,20).rotateX(Math.PI/2),p=g.attributes.position,c=new Float32Array(p.count*3),w=new Color('#f7f3ea'),i=new Color('#2a1a10'),k=new Color('#050505');
  for(let n=0;n<p.count;n++){const a=Math.acos(clamp(p.getZ(n),-1,1));(a<.46?k:a<.62?i:w).toArray(c,n*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));return g})();
const eyeMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12}),lidMat=new THREE.MeshStandardMaterial({roughness:.55});lit.push(eyeMat,lidMat);
const eyeMesh=new THREE.InstancedMesh(eyeGeo,eyeMat,HOLES*2),lidMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(1.09,26,12,0,TAU,0,Math.PI/2),lidMat,HOLES*2);
for(const m of [eyeMesh,lidMesh]){m.frustumCulled=false;m.castShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m)}for(let i=0;i<HOLES*2;i++)lidMesh.setColorAt(i,new Color('#fff'));
const fq=new THREE.Quaternion(),fe=new THREE.Euler(),fm=new Matrix4(),fp=new Vector3(),fs=new Vector3(),fc=new Color();
function faces(dt){
  let n=0;const yaw=S.cam.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),shot=me&&S.mode==='play'?incoming(me):null;
  for(const h of holes){
    if(h.r<.25)continue;const mine=h===me,woozy=h.stun>0||isKing(h)&&S.king.down>0,froze=S.freeze>0&&h!==S.freezer&&!mine,foe=h.flee?.alive?h.flee:null,prey=h.prey?.alive?h.prey:null;
    const scared=mine?!!shot||post.hurtA>.35:!!foe||h.px*h.px+h.pz*h.pz>30,cross=!scared&&(h.boosting||!!prey||h.vor>0);
    // where to look
    let lx=h.fx,lz=h.fz;const at=mine?shot:foe||prey||h.tgt;if(at){const d=dist(at,h)||1;lx=(at.x-h.x)/d;lz=(at.z-h.z)/d}
    const e=1-Math.exp(-9*dt);h.ex+=(lx-h.ex)*e;h.ez+=(lz-h.ez)*e;let gx=h.ex*cy-h.ez*sy,gy=-(h.ex*sy+h.ez*cy);
    if(woozy||h.vor>0){const a=S.t*(woozy?11:16);gx=Math.cos(a)*.8;gy=Math.sin(a)*.8}
    // how open the lids are: -1 wide, 0 half shut, 1 shut
    h.full-=dt;if((h.blink-=dt)<-.13)h.blink=R1(1.6,5);const want=h.blink<0?1.4:h.full>0&&!scared?.55:h.stun>0?-.15:froze?.2:scared?-1.5:cross?-.42:-.85;
    h.lid+=(want-h.lid)*(1-Math.exp(-26*dt));h.slant+=((cross?.42:scared?-.2:h.stun>0?.15:0)-h.slant)*(1-Math.exp(-12*dt));
    const size=h.r*(scared?.225:.19)*(1+h.bite*.12)+.05,jx=scared&&!calm?Math.sin(S.t*61+h.i)*.02*h.r:0;
    for(const s of [-1,1]){const a=s*.27,ox=Math.sin(a)*h.r*1.02,oz=-Math.cos(a)*h.r*1.02;fp.set(h.x+ox*cy+oz*sy+jx,size*.62+Math.sin(h.hop*Math.PI)*h.r*.5,h.z-ox*sy+oz*cy);fs.setScalar(size);
      eyeMesh.setMatrixAt(n,fm.compose(fp,fq.setFromEuler(fe.set(-gy*.62,gx*.66,0)).premultiply(camera.quaternion),fs));
      lidMesh.setMatrixAt(n,fm.compose(fp,fq.setFromEuler(fe.set(h.lid,0,s*h.slant,'ZXY')).premultiply(camera.quaternion),fs));
      lidMesh.setColorAt(n++,fc.set(h.color).multiplyScalar(.8))}}
  eyeMesh.count=lidMesh.count=n;eyeMesh.instanceMatrix.needsUpdate=lidMesh.instanceMatrix.needsUpdate=lidMesh.instanceColor.needsUpdate=true}
