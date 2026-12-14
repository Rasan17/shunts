// One well-mixed cranial CSF compartment. Pressure is in cmH2O, volume
// in mL and time in min. This model describes a trend at fixed posture.
import {simulate,profile,effectiveSetup} from './model.js';
export const courseDefaults={initial:10,followICP:true,volume:120,production:.33,
 compliance:1,nativeOn:true,sinus:5,rout:15,
 // Constructed so the unshunted, illustrative VP starting pressures balance
 // at F=.33 and Rout=15. These are independent controls, not observations.
 sinusLinked:false,sinus0:7.05,sinus90:-14.95,shuntOn:true,
 splitClose:false,close0:3,close90:23,parallelClose:true,priorOpen:false};
export const courseBounds={
 initial:[-60,100],volume:[.1,2000],production:[0,5],compliance:[.01,50],
 sinus:[-40,60],sinus0:[-40,60],sinus90:[-40,60],rout:[.1,500],close0:[0,95],close90:[0,95],duration:[.1,240]
};
export function limits(s,m){
 s=effectiveSetup(s);
 const o0=s.open+s.g0,o90=s.open+s.g90;
 const c0=s.splitClose?s.close0:o0;
 const c90=s.device==='none'?c0:s.splitClose?(s.parallelClose?o90-(o0-c0):s.close90):o90;
 const valid=Number.isFinite(c0+c90)&&c0>=0&&c0<=o0+1e-10&&c90>=-1e-10&&c90<=o90+1e-10;
 const closing=valid?Math.min(m.threshold,Math.max(0,c0+(c90-c0)*m.weight)):null;
 return {o0,o90,c0,c90:Math.abs(c90)<1e-10?0:c90,opening:m.threshold,closing,valid};
}
// Total endpoints are just another way to enter the same two thresholds.
// Keep fixed DP unchanged whenever possible. Disallow impossible decompositions.
export function setTotals(s,low,high){
 if(s.device==='none'){
  if(!Number.isFinite(low)||low!==high||low<0||low>35)throw RangeError('Use a single fixed DP between 0 and 35 cmH₂O.');
  return {open:low,g0:0,g90:0};
 }
 if(profile(s).ref)throw RangeError('Edit the device settings under Valves & ASD.');
 const minDP=Math.max(0,low-60,high-60),maxDP=Math.min(35,low,high);
 if(!Number.isFinite(low+high)||minDP>maxDP)throw RangeError('Use totals from 0 to 95 cmH₂O with a difference of at most 60 cmH₂O.');
 const open=Math.min(maxDP,Math.max(minDP,s.open));
 return {open,g0:Math.min(60,low-open),g90:Math.min(60,high-open)};
}
function validateCourse(s,duration){
 for(const [key,[lo,hi]] of Object.entries(courseBounds)){
  const x=key==='duration'?duration:s[key];
  if(!Number.isFinite(x)||x<lo||x>hi)throw RangeError('Check '+key+' within '+lo+' to '+hi+'.');
 }
 for(const k of Object.keys(courseDefaults))if(typeof courseDefaults[k]==='boolean'&&typeof s[k]!=='boolean')throw TypeError('Invalid '+k+' option.');
}
export function resting(s){
 return simulate({...s,vals:false,pulse:false,probe:undefined});
}
// Only the trunk angle affects the imposed venous boundary. Each run has
// constant posture. Do not fit sinus pressure to the initial ICP or F.
export function venousBoundary(s){
 const sinus=s.sinusLinked?s.sinus0+(s.sinus90-s.sinus0)*Math.sin(s.angle*Math.PI/180):s.sinus;
 // At zero formation every P <= sinus is stationary without a shunt.
 return {sinus,nativeEq:s.nativeOn&&s.production>0?sinus+s.production*s.rout:null};
}
export function solveCourse(input,duration=30){
 return integrate(input,duration,false);
}
// Each BMI is a fresh resting run. null selects the reachable t→∞ limit.
// Follow the same valve history, volume floor and ideal ASD switch as the
// full time series. Avoid constructing hundreds of samples per chart point.
export function bmiResponse(input,minutes=null){
 if(minutes!==null&&(!Number.isFinite(minutes)||minutes<0||minutes>courseBounds.duration[1]))
  throw RangeError('Choose a time from 0 to 240 minutes.');
 return integrate(input,minutes,true);
}
function integrate(input,duration,compact){
 const limit=compact&&duration===null;
 const target=duration;
 if(limit)duration=Infinity;
 // Start at the right-hand state, including any instantaneous valve event.
 if(compact&&!limit&&duration<courseBounds.duration[0])duration=courseBounds.duration[0];
 const s=effectiveSetup({...courseDefaults,...input});
 validateCourse(s,limit?courseBounds.duration[0]:duration);
 const {sinus,nativeEq}=venousBoundary(s);
 const m=resting(s),lim=limits(s.shuntOn?s:{...s,splitClose:false},m);
 if(!lim.valid)throw RangeError('Each closing pressure must lie between zero and its opening pressure. Check both endpoints or unlink the closing gaps.');
 const C=s.compliance,F=s.production,V0=s.volume,P0=s.followICP?m.proximal:s.initial;
 const H=m.height-m.distal,R=m.total,U=m.upstream;
 // a and b are effective ICP intercepts of the open-branch flow lines.
 // With gravity downstream, assign the opening–closing gap first to DP,
 // then to gravity. The two component gaps cannot be inferred from totals.
 const upstreamClosing=s.asd&&s.gravityAfter?Math.max(0,Math.min(s.open,lim.closing-m.gravity)):lim.closing;
 const a=lim.closing-H,b=upstreamClosing+s.tissue+m.closing-m.drop,on=lim.opening-H;
 // In the time course the custom diaphragm has a separate pressure relay.
 // Its thresholds reference the open DP branch. An upstream closure resets it.
 const relay=m.custom&&m.opening>m.closing;
 const trigger=b+(m.opening-m.closing);
 const floor=P0-V0/C;
 const cross=R>U?b+(b-a)*U/(R-U):Infinity;
 const knots=[floor];
 if(s.shuntOn){
  knots.push(a,on);
  if(s.asd){
   knots.push(b);if(relay)knots.push(trigger);
   if(U>0&&cross>Math.max(a,b)&&Number.isFinite(cross))knots.push(cross);
  }
 }
 if(s.nativeOn)knots.push(sinus);
 const ordered=[...new Set(knots)].sort((x,y)=>x-y);
 const events=[],segments=[];
 let p=P0,t=0,absorbed=0,shunted=0;
 const hysteresis=on>a+1e-10;
 // At opening equality, a previously closed valve requires a rising
 // closed-branch pressure. The event loop below also handles t = 0.
 let open=s.shuntOn&&(p>on||(hysteresis&&p>a&&s.priorOpen));
 let gate=!relay||(open&&(p>trigger||(s.asdPrior&&p>b)));
 const statusFor=(isOpen,latched,sliding)=>!s.shuntOn?'Off':sliding?'ASD balance':!isOpen?'Closed':relay&&!latched?'ASD closed':'Open';
 const absorption=x=>s.nativeOn?Math.max(0,x-sinus)/s.rout:0;
 const through=(x,isOpen,latched=gate)=>{
  if(!isOpen||!latched||x<=a||(s.asd&&x<=b))return 0;
  const free=(x-a)/R;
  return s.asd&&U>0?Math.min(free,(x-b)/U):free;
 };
 const tolerance=F>0?Math.min(1e-12,F*1e-6):1e-12;
 let stopped='',boundary=false;
 function result(pressure,flow,native,status,reason=''){
  const common={P0,distal:m.distal,production:F,compliance:C,sinus,opening:lim.opening,closing:lim.closing,
   impossible:m.impossible,status,reason};
  if(reason)return common;
  const volume=V0+C*(pressure-P0);
  const storage=F-native-flow;
  if(!Number.isFinite(pressure+volume+native+flow)||volume< -1e-8||flow<0||native<0)
   throw Error('Invalid CSF balance. Check the inputs.');
  if(limit&&Math.abs(storage)>1e-7)throw Error('No reliable equilibrium. Check the pressure and flow settings.');
  const re=flow*4*1000/(6e7*Math.PI*(s.dia/1000)*(s.mu/1000));
  return {...common,proximal:pressure,flow,native,storage,volume:Math.max(0,volume),re};
 }
 // dP/dt=(F-N-Q)/C. N and Q are affine between breakpoints.
 // Use an exponential solution on each segment and localise the next event
 // with log1p. The graph sample count never enters the integration.
 for(let step=0;t<duration&&step<64;step++){
  let q=through(p,open),n=absorption(p),diff=F-n-q;
  if(p===floor&&diff<=0){stopped='The model reached zero CSF volume.';break}
  if(s.shuntOn&&!open&&p===on&&diff>=tolerance){
   open=true;events.push({t,kind:'Opened',p});
   q=through(p,true);diff=F-n-q;
  }else if(open&&p===a&&diff<=0){
   open=false;events.push({t,kind:'Closed',p});q=0;diff=F-n;
  }
  if(relay){
   if(!open||p<=b){
    if(gate)events.push({t,kind:'ASD closed',p});
    gate=false;
   }else if(!gate&&(p>trigger||p===trigger&&diff>=tolerance)){
    gate=true;events.push({t,kind:'ASD opened',p});
   }
   q=through(p,open);diff=F-n-q;
   // Zero inlet resistance can give repeated instantaneous switching.
   // A single static equilibrium then has no physical meaning.
   if(gate&&U===0&&p>=b&&b>a&&F-absorption(b)<(b-a)/R&&F>absorption(trigger)&&limit)
    return result(null,null,null,'Cycling','No steady equilibrium at this ideal switching boundary. Add inlet resistance or select At time.');
  }
  // A singular ideal ASD has a jump from zero to free flow. Do not
  // integrate through a discontinuity with opposed one-sided velocities.
  let sliding=false;
  if(open&&gate&&s.asd&&U===0&&p===b&&diff>0){
   const right=Math.max(0,(p-a)/R);
   if(diff<=right){sliding=true;boundary=true;q=diff;diff=0}
   else{q=right;diff-=right}
  }
  const direction=Math.abs(diff)<tolerance?0:Math.sign(diff);
  const next=direction>0?ordered.find(x=>x>p):direction<0?ordered.filter(x=>x<p).at(-1):undefined;
  const probe=next===undefined?p+direction:(next+p)/2;
  const gn=s.nativeOn&&probe>sinus?1/s.rout:0;
  let gq=0;
  if(open&&gate&&probe>a&&(!s.asd||probe>b)){
   const cap=s.asd&&U>0&&(probe-b)*R<(probe-a)*U;
   gq=cap?1/U:1/R;
  }
  const k=(gn+gq)/C,rate=direction?diff/C:0;
  let hit=Infinity;
  if(direction&&next!==undefined){
   const lin=(next-p)/rate;
   if(k===0)hit=lin;
   else{
    // Test the flux on the approached side at the event itself. Subtraction
    // in k*lin can otherwise turn an asymptotic approach into a false opening
    // when starting just below a native equilibrium at the opening threshold.
    const qEdge=direction<0&&open&&gate&&s.asd&&U===0&&next===b?Math.max(0,(next-a)/R):through(next,open);
    const nEdge=absorption(next),edge=F-nEdge-qEdge;
    const roundoff=32*Number.EPSILON*Math.max(F,nEdge,qEdge);
    if(direction*edge>roundoff){
     hit=k*lin<.5?-Math.log1p(-k*lin)/k:-Math.log(Math.abs(edge/diff))/k;
    }
   }
  }
  if(limit&&!Number.isFinite(hit)){
   // On the last branch P' = rate − k(P − p). No sampling horizon
   // or rounded pressure tolerance is used as a proxy for equilibrium.
   if(direction&&k===0)return result(null,null,null,'Unbounded','No finite equilibrium with production and no outflow.');
   const change=direction?rate/k:0;
   const eq=p+change;
   if(eq<=floor)return result(null,null,null,'Depleted','Zero CSF volume reached before a usable equilibrium.');
   const native=absorption(eq);
   // Use the approached branch at the one-sided, singular ASD limit.
   const flow=sliding?q:open&&gate&&s.asd&&U===0&&eq===b&&direction<0?Math.max(0,(eq-a)/R):through(eq,open);
   const status=statusFor(open,gate,sliding);
   return result(eq,flow,native,status);
  }
  const rem=duration-t,atKnot=hit<=rem;
  const dt=atKnot?hit:rem,end=atKnot?nextTime(t,dt,duration):duration;
  if(!(end>t)&&!atKnot)throw Error('Integration made no progress.');
  const seg={start:t,end,p,open,gate,n,q,gn,gq,rate,k,absorbed,shunted,sliding};
  const last=stateIn(seg,dt);
  p=atKnot?next:last.p;
  if(!Number.isFinite(p+last.absorbed+last.shunted))throw Error('Non-finite integration result.');
  absorbed=last.absorbed;shunted=last.shunted;t=end;
  segments.push(seg);
  if(!atKnot)break;
  if(p===floor){stopped='The model reached zero CSF volume.';break}
  if(s.shuntOn&&direction>0&&!open&&p===on){open=true;events.push({t,kind:'Opened',p})}
  if(direction<0&&open&&p===a){open=false;events.push({t,kind:'Closed',p})}
  if(relay&&direction<0&&gate&&(!open||p===b)){gate=false;events.push({t,kind:'ASD closed',p})}
  if(relay&&direction>0&&open&&!gate&&p>=trigger){gate=true;events.push({t,kind:'ASD opened',p})}
 }
 if(!stopped&&t<duration)throw Error('Too many valve events. Shorten the interval or check the inlet resistance.');
 function nextTime(time,delta,limit){return Math.min(limit,time+delta)}
 function stateIn(z,h){
  const x=z.k*h;
  const change=x===0?z.rate*h:z.rate*(-Math.expm1(-x))/z.k;
  // Integrate N(P) and Q(P) separately from their branch intercepts and
  // slopes. Never infer either total from production or a volume difference.
  // On a sliding ASD boundary change=0 and z.q is the balancing mean.
  const integral=x<1e-4?z.rate*h*h*(.5-x/6+x*x/24-x*x*x/120):(z.rate*h-change)/z.k;
  const drain=Math.max(0,z.q*h+z.gq*integral);
  const uptake=Math.max(0,z.n*h+z.gn*integral);
  return {p:z.p+change,absorbed:z.absorbed+uptake,shunted:z.shunted+drain};
 }
 function at(time){
  if(!Number.isFinite(time))throw RangeError('Invalid time.');
  const u=Math.max(0,Math.min(time,t));
  const seg=segments.find(z=>u<z.end)||segments.at(-1);
  const v=u===t?{p,absorbed,shunted}:stateIn(seg,u-seg.start);
  const isOpen=u===t?open:seg.open,latched=u===t?gate:seg.gate;
  const volume=Math.max(0,V0+C*(v.p-P0));
  const residual=F*u-v.absorbed-v.shunted-(volume-V0);
  return {t:u,p:v.p,volume,produced:F*u,absorbed:v.absorbed,shunted:v.shunted,residual,
   flow:seg.sliding?seg.q:through(v.p,isOpen,latched),native:absorption(v.p),
   status:statusFor(isOpen,latched,seg.sliding)};
 }
 if(compact){
  if(stopped&&(limit||t<=target))return result(null,null,null,'Depleted',stopped);
  const z=at(target);
  return result(z.p,z.flow,z.native,z.status);
 }
 const times=new Set([0,t,...events.map(e=>e.t)]);
 for(let j=1;j<240;j++)times.add(t*j/240);
 // Include fast initial transients even on four-hour charts.
 for(const z of segments){
  times.add(z.start);
  if(z.k>0&&z.rate)for(let j=1;j<=96;j++){
   const atTime=z.start+j/(8*z.k);
   if(atTime>=z.end)break;
   times.add(atTime);
  }
 }
 const samples=[...times].sort((l,r)=>l-r).map(at);
 const maxResidual=samples.reduce((mx,z)=>Math.max(mx,Math.abs(z.residual)),0);
 return {s,m,lim,duration,P0,V0,sinus,nativeEq,maxResidual,events,samples,at,end:t,stopped,boundary,
   start:at(0),last:at(t),activation:on,closure:a,upstreamClosing};
}
