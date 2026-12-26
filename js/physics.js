/* A small rigid-body simulation for one question: what does a box do near a round hole?
   The ground is solid everywhere below y=0 except inside a hole's circle. Bodies touch it in two ways:
   - points on the body that dip into solid ground are pushed out, up or sideways, whichever is nearer
   - points on the hole's rim that poke into the body push the body away
   Together those give tipping, teetering, nose-dives and plugged holes without scripting any of them.

   A body: x,y,z centre of mass; q rotation [x,y,z,w]; vx.. velocity; wx.. spin; s, sy scale;
   d.h height, d.w/d.dp size at the top, d.bw/d.bd size at the base, d.neck where the base ends (0..1). */
let GRAV=30;                            // Mayhem can change this
const MU=.55, SLOP=.015;
const hits=Array.from({length:40},()=>({rx:0,ry:0,rz:0,nx:0,ny:0,nz:0,pen:0,sx:0,sz:0,jn:0,k:0}));
let nHits=0;
const R=new Float64Array(9);            // current body's rotation, row-major
let i0=0,i1=0,i2=0;                     // inverse inertia per axis, for unit mass

function rotOf(q,m){
  const x=q[0],y=q[1],z=q[2],w=q[3];
  m[0]=1-2*(y*y+z*z);m[1]=2*(x*y-z*w);m[2]=2*(x*z+y*w);
  m[3]=2*(x*y+z*w);m[4]=1-2*(x*x+z*z);m[5]=2*(y*z-x*w);
  m[6]=2*(x*z-y*w);m[7]=2*(y*z+x*w);m[8]=1-2*(x*x+y*y);return m}
function spin(q,wx,wy,wz,dt){
  const x=q[0],y=q[1],z=q[2],w=q[3],h=dt*.5;
  q[0]+=h*(wx*w+wy*z-wz*y);q[1]+=h*(wy*w+wz*x-wx*z);q[2]+=h*(wz*w+wx*y-wy*x);q[3]-=h*(wx*x+wy*y+wz*z);
  const l=1/Math.hypot(q[0],q[1],q[2],q[3]);q[0]*=l;q[1]*=l;q[2]*=l;q[3]*=l}
// out = inverse inertia (world) * v
const T3=[0,0,0];
function invI(x,y,z){
  const a=(R[0]*x+R[3]*y+R[6]*z)*i0,b=(R[1]*x+R[4]*y+R[7]*z)*i1,c=(R[2]*x+R[5]*y+R[8]*z)*i2;
  T3[0]=R[0]*a+R[1]*b+R[2]*c;T3[1]=R[3]*a+R[4]*b+R[5]*c;T3[2]=R[6]*a+R[7]*b+R[8]*c;return T3}
function hit(rx,ry,rz,nx,ny,nz,pen,h){
  if(nHits>=hits.length)return;const c=hits[nHits++];
  c.rx=rx;c.ry=ry;c.rz=rz;c.nx=nx;c.ny=ny;c.nz=nz;c.pen=pen;c.jn=0;c.sx=h?h.vx:0;c.sz=h?h.vz:0;
  const ax=ry*nz-rz*ny,ay=rz*nx-rx*nz,az=rx*ny-ry*nx,t=invI(ax,ay,az);c.k=1/(1+ax*t[0]+ay*t[1]+az*t[2])}
function push(o,c,jx,jy,jz){
  o.vx+=jx;o.vy+=jy;o.vz+=jz;
  const t=invI(c.ry*jz-c.rz*jy,c.rz*jx-c.rx*jz,c.rx*jy-c.ry*jx);o.wx+=t[0];o.wy+=t[1];o.wz+=t[2]}

const FEET=[[-1,-1],[1,-1],[1,1],[-1,1],[0,0],[0,-1],[1,0],[0,1],[-1,0]],TOPS=[[-1,-1],[1,-1],[1,1],[-1,1]];

/* One step for a loose body. h = nearest hole or null; squeeze < 1 slims the body so things that should fit never jam.
   Returns the hardest knock it took, for thuds and dust. */
function stepBody(o,h,dt,squeeze){
  const d=o.d,s=o.s*squeeze,H=d.h*o.s*o.sy/2,tx=d.w*s/2,tz=d.dp*s/2,bx=d.bw*s/2,bz=d.bd*s/2,neck=-H+2*H*d.neck;
  const mx=d.w*o.s/2,mz=d.dp*o.s/2;i0=3/(H*H+mz*mz);i1=3/(mx*mx+mz*mz);i2=3/(H*H+mx*mx);
  o.vy-=GRAV*dt;rotOf(o.q,R);nHits=0;
  const touch=(lx,ly,lz)=>{
    const rx=R[0]*lx+R[1]*ly+R[2]*lz,ry=R[3]*lx+R[4]*ly+R[5]*lz,rz=R[6]*lx+R[7]*ly+R[8]*lz,py=o.y+ry;if(py>=0)return;
    if(h){const ex=o.x+rx-h.x,ez=o.z+rz-h.z,e=Math.hypot(ex,ez);if(e<h.r)return;
      if(e-h.r<-py&&py<-.04){hit(rx,ry,rz,-ex/e,0,-ez/e,e-h.r,h);return}}
    hit(rx,ry,rz,0,1,0,-py,null)};
  for(const f of FEET)touch(f[0]*bx,-H,f[1]*bz);
  if(d.neck>0)for(const f of TOPS)touch(f[0]*tx,neck,f[1]*tz);
  for(const f of TOPS)touch(f[0]*tx,H,f[1]*tz);
  if(h){
    // sample the part of the rim that faces this body
    const dx=o.x-h.x,dz=o.z-h.z,D=Math.hypot(dx,dz),big=Math.max(H,tx,tz),mid=Math.atan2(dz,dx),wide=D+big*1.5<h.r?0:Math.min(Math.PI,D<.05?Math.PI:Math.asin(Math.min(1,big*1.1/Math.max(h.r,.1)))+(D<h.r*.5?Math.PI*.6:.25));
    const n=wide>2?14:10;
    if(wide)for(let i=0;i<n;i++){
      const a=mid+wide*((i+.5)/n*2-1),rx=h.x+Math.cos(a)*h.r-o.x,ry=-o.y,rz=h.z+Math.sin(a)*h.r-o.z;
      const lx=R[0]*rx+R[3]*ry+R[6]*rz,ly=R[1]*rx+R[4]*ry+R[7]*rz,lz=R[2]*rx+R[5]*ry+R[8]*rz;
      if(Math.abs(ly)>H)continue;const low=ly<neck,wx=low?bx:tx,wz=low?bz:tz;if(Math.abs(lx)>wx||Math.abs(lz)>wz)continue;
      // leave through the nearest face
      const px=wx-Math.abs(lx),pz=wz-Math.abs(lz),py=ly<0?(low||!d.neck?H+ly:ly-neck):H-ly;let nx=0,ny=0,nz=0,pen;
      if(py<=px&&py<=pz){pen=py;ny=ly<0?1:-1}else if(px<=pz){pen=px;nx=lx>0?-1:1}else{pen=pz;nz=lz>0?-1:1}
      const gx=R[0]*nx+R[1]*ny+R[2]*nz,gy=R[3]*nx+R[4]*ny+R[5]*nz,gz=R[6]*nx+R[7]*ny+R[8]*nz;if(gy<-.25)continue;
      hit(rx,ry,rz,gx,gy,gz,pen,h)}
  }
  let knock=0;
  for(let it=0;it<6;it++)for(let i=0;i<nHits;i++){
    const c=hits[i];
    let ux=o.vx+o.wy*c.rz-o.wz*c.ry-c.sx,uy=o.vy+o.wz*c.rx-o.wx*c.rz,uz=o.vz+o.wx*c.ry-o.wy*c.rx-c.sz;
    const un=ux*c.nx+uy*c.ny+uz*c.nz;if(it===0&&-un>knock)knock=-un;
    const lift=Math.min(2.5,Math.max(0,c.pen-SLOP)*.18/dt);
    let j=(lift-un)*c.k;const was=c.jn;c.jn=Math.max(0,was+j);j=c.jn-was;if(j)push(o,c,c.nx*j,c.ny*j,c.nz*j);
    ux=o.vx+o.wy*c.rz-o.wz*c.ry-c.sx;uy=o.vy+o.wz*c.rx-o.wx*c.rz;uz=o.vz+o.wx*c.ry-o.wy*c.rx-c.sz;
    const vn=ux*c.nx+uy*c.ny+uz*c.nz;ux-=vn*c.nx;uy-=vn*c.ny;uz-=vn*c.nz;const ut=Math.hypot(ux,uy,uz);
    if(ut>1e-4){const f=-Math.min(ut*c.k*.8,MU*(o.slick||1)*c.jn)/ut;push(o,c,ux*f,uy*f,uz*f)}
  }
  const a=1-.7*dt,b=1-.12*dt;o.wx*=a;o.wy*=a;o.wz*=a;o.vx*=b;o.vz*=b;
  const w=Math.hypot(o.wx,o.wy,o.wz);if(w>14){o.wx*=14/w;o.wy*=14/w;o.wz*=14/w}
  o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;spin(o.q,o.wx,o.wy,o.wz,dt);return knock}

/* Once a body's middle is under the street it is caught: it travels with the hole and turns end-on so long things slide in. */
function stepCaught(o,h,dt){
  const d=o.d,H=d.h*o.s*o.sy/2,hx=d.w*o.s/2,hz=d.dp*o.s/2;
  o.vy=Math.max(o.vy-GRAV*1.15*dt,-46);o.y+=o.vy*dt;
  o.x+=(o.vx=h.vx)*dt;o.z+=(o.vz=h.vz)*dt;
  rotOf(o.q,R);const ax=H>=hx&&H>=hz?1:hx>=hz?0:2,L=Math.max(H,hx,hz);
  if(L>h.r*.8){const x=R[ax],y=R[3+ax],z=R[6+ax],up=y>=0?1:-1,k=26*dt;o.wx+=-z*up*k;o.wz+=x*up*k;const e=Math.exp(-5*dt);o.wx*=e;o.wy*=e;o.wz*=e}
  spin(o.q,o.wx,o.wy,o.wz,dt);
  const dx=o.x-h.x,dz=o.z-h.z,D=Math.hypot(dx,dz),lim=Math.max(0,h.r-Math.min(d.need*o.s,h.r)*.8);
  if(D>lim){const k=1-(D-lim)/D*Math.min(1,10*dt);o.x=h.x+dx*k;o.z=h.z+dz*k}}

// half the height the body currently takes up
function halfTall(o){rotOf(o.q,R);const d=o.d;return Math.abs(R[3])*d.w*o.s/2+Math.abs(R[4])*d.h*o.s*o.sy/2+Math.abs(R[5])*d.dp*o.s/2}
