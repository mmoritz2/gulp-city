/* A small synthesised band. It gets busier as your chain grows and speeds up for the finish. */
const tune={on:store.get('tune','1')==='1',bus:null,step:0,next:0,heat:0};
const hz=m=>440*Math.pow(2,(m-69)/12);
function pluck(m,t,d,type,v,cut,out){const o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain();o.type=type;o.frequency.value=hz(m);b.type='lowpass';b.Q.value=3;b.frequency.setValueAtTime(cut,t);b.frequency.exponentialRampToValueAtTime(Math.max(90,cut*.25),t+d);env(g,t,v,.006,d);o.connect(b).connect(g).connect(out);o.start(t);o.stop(t+d+.05)}
function thump(t,v,out){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(135,t);o.frequency.exponentialRampToValueAtTime(44,t+.11);env(g,t,v,.003,.2);o.connect(g).connect(out);o.start(t);o.stop(t+.26)}
function brush(t,f,q,d,v,out,type='highpass'){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;b.type=type;b.frequency.value=f;b.Q.value=q;env(g,t,v,.002,d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d+.05)}
const _=null,ROOTS=[40,40,43,45,40,40,48,47],BASS=[0,_,0,12,_,0,_,10, 0,_,_,7,10,_,12,_],RIFF=[_,_,12,_,15,_,12,10, _,7,_,10,_,_,12,_],RIFF2=[19,_,17,15,_,12,_,15, 17,_,15,12,_,10,12,_];
function beat(n,t,six,heat,out){
  const i=n%16,bar=(n>>4)%8,r=ROOTS[bar];
  if(i===0||i===8||(heat>0&&i===10)||(heat>2&&i%4===0))thump(t,.62,out);
  if(i===4||i===12){brush(t,1500,.8,.13,.2,out,'bandpass');brush(t+.012,2200,.8,.09,.13,out,'bandpass')}
  if(i%4===2||(heat>0&&i%2===0))brush(t,8200,.7,i%4===2?.07:.03,i%4===2?.085:.045,out);if(heat>1&&i%2)brush(t,9500,.7,.02,.03,out);
  const b=BASS[i];if(b!==_)pluck(r+b,t,six*1.5,'sawtooth',.2,heat>1?900:560,out);
  if(heat>0&&(i===3||i===11||(heat>1&&i===6)))for(const c of [12,15,19,22])pluck(r+c,t,.13,'square',.022,1900,out);
  if(heat>1){const l=(bar%2?RIFF2:RIFF)[i];if(l!==_)pluck(r+24+(bar%2?l-12:l),t,.2,'triangle',.085,3200,out)}}
function band(){
  if(!ac||!bus||muted||!tune.on||S.mode!=='play'||S.count>0){tune.next=0;return}
  if(!tune.bus){tune.bus=ac.createGain();tune.bus.gain.value=.5;tune.bus.connect(bus)}
  const six=15/(S.rush?140:S.kind==='mayhem'||S.kind==='knockout'||S.king?126:114);if(!tune.next||tune.next<ac.currentTime-.2){tune.next=ac.currentTime+.05;tune.step=0}
  const heat=S.rush?3:Math.max(me.vor>0?3:me.frenzy>0||S.pin||S.king&&S.king.stage>1?3:S.boss||S.train||S.ufo||S.king?2:0,Math.min(3,CHAIN.findIndex(c=>c===chainStep(me.chain))));
  while(tune.next<ac.currentTime+.14){beat(tune.step,tune.next+(tune.step%2?six*.12:0),six,heat,tune.bus);tune.step++;tune.next+=six}}
