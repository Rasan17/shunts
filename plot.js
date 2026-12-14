import {usesRegression,iapLabel,unitAxis,effectiveSetup,profile,activation,permittedAxis,plots,neckAngle,axisValue,sweepState,simulate,display,flags,release} from './model.js';
import {bmiResponse,courseDefaults} from './course.js';
const colors=['#009693','#8055d7'], dark=['#007873','#6b43ba'];
const graph=document.querySelector('#graph'), svg=document.querySelector('#svg'),tip=document.querySelector('#hover');
const n=display;
// Tick spacing must stay finite and positive, including on constant curves.
export function nice(x){
 if(!Number.isFinite(x)||x<=0)return 1;
 const m=10**Math.floor(Math.log10(x));
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*m>=x*(1-1e-12))*m;
 return Number.isFinite(step)&&step>0?step:x;
}
const usable=(lo,hi)=>Number.isFinite(hi-lo)&&hi-lo>=Math.max(1e-9,1024*Number.EPSILON*Math.max(Math.abs(lo),Math.abs(hi)));
function unavailable(message){
 svg.innerHTML='';
 svg.setAttribute('aria-label',message);
 const note=document.querySelector('#graphNote');
 note.hidden=false;note.textContent=message;
 return false;
}
const tick=x=>Math.abs(x)<1e-10?'0':Number(x.toPrecision(4)).toString().replace('-','−');
let context,position;
// Refine changes in the actual equations. Linear interpolation of the pressure
// difference would miss d^-4 crossings, offset angles and zero-resistance jumps.
function transitions(seed,add,at,asd){
 const conditions=m=>[m.net>0,m.gateOpen,m.available*m.total>m.net*m.upstream];
 let left=conditions(at(seed[0]));
 for(let j=1;j<seed.length;j++){
  const right=conditions(at(seed[j]));
  for(let k=0;k<(asd?3:1);k++){
   if(left[k]===right[k])continue;
   let lo=seed[j-1],hi=seed[j];
   for(let it=0;it<52;it++){
    const mid=(lo+hi)/2;
    if(mid===lo||mid===hi)break;
    if(conditions(at(mid))[k]===left[k])lo=mid;else hi=mid;
   }
   // Keep both one-sided samples. A jump must not become a sloping line.
   add(lo);add(hi);
  }
  left=right;
 }
}
// A true jump has positive unrestricted flow on both sides and a
// zero-resistance diaphragm crossing. Ordinary zero-drive roots are continuous.
// In a position sweep the right-hand limit at f=0 can be positive, even though
// the first positive sample itself has a small nonzero upstream resistance.
function jump(a,b,inletJump){
 if(a.custom&&a.gateOpen!==b.gateOpen&&a.free>0&&b.free>0&&
    (a.singular||b.singular||inletJump||a.opening>a.closing&&Math.max(a.available,b.available)>1e-8))return true;
 return a.free>0&&b.free>0&&(a.available>0)!==(b.available>0)&&
        ((a.singular&&b.singular)||inletJump);
}
// Refine the numerical curve independently of screen pixels and visibility.
// The transition finder already split branches and inserted their limits.
// Bound both recursion and the total size of the exported array.
function refine(coords,at,p,inlet){
 if(!['flow','total','threshold','proximal'].includes(p.y)&&p.key!=='angle')return false;
 if(!['position','extra','len','dia','mu','angle','offset','time','flexion'].includes(p.key))return false;
 let limited=false;
 function visit(lo,hi,depth){
  const mid=lo+(hi-lo)/2;
  if(mid===lo||mid===hi)return;
  const curved=at.some((get,i)=>{
   const a=get(lo),b=get(hi);
   if(p.y==='flow'&&jump(a,b,inlet[i]))return false;
   const v=get(mid)[p.y];
   return Math.abs(v-(a[p.y]+b[p.y])/2)>0.00018+0.00001*Math.abs(v);
  });
  if(!curved)return;
  if(depth>=40||coords.size>=8192){limited=true;return}
  coords.add(mid);
  visit(lo,mid,depth+1);
  visit(mid,hi,depth+1);
 }
 const knots=Array.from(coords).sort((a,b)=>a-b);
 for(let j=1;j<knots.length;j++)visit(knots[j-1],knots[j],0);
 return limited;
}
function summary(s){
 const pressure=s.vp?
  'VP '+(s.pelvis?'pelvis':'upper peritoneum')+', resting ICP '+s.icp0+'/'+s.icp90+' cmH₂O (0°/90°), '+iapLabel(s)+(usesRegression(s)?' (upper IAP = 0.31 × BMI − 5.5 mmHg at all angles)':', upper IAP '+s.iap0+'/'+s.iap90+' cmH₂O (0°/90°)')+', head to upper '+s.refSpan+' cm'+
  (s.pelvis?', offsets '+s.depth0+'/'+s.depth90+' cm, gradient '+s.transmission+'%':'')+
  (s.bmiOn?', BMI '+s.bmi+' kg/m²'+(usesRegression(s)?'':' (0.31 mmHg per unit from 25)'):', BMI off')+
  ', Valsalva '+(s.vals?s.effort:0)+'% of ICP/IAP rises '+s.icpRise+'/'+s.iapRise+' cmH₂O':
  'P '+s.prox+' / '+s.dist+(s.distLinked?' to '+s.dist90:' fixed')+' cmH₂O, '+(s.linked?'upright span '+s.span:'manual h '+s.height)+' cm';
 return profile(s).name+' · '+pressure+', body '+s.angle+'°, DP '+s.open+
  (s.device==='none'?' cmH₂O, gravity contribution 0 cmH₂O':', G '+s.g0+'/'+s.g90+' cmH₂O, offset '+(s.offset>0?'+':'')+s.offset+'°'+
  (s.offset>0?' anterior':s.offset<0?' posterior':' aligned')+
  (s.retro?', retromastoid, neck '+s.pillow+'/'+s.erectFlex+'° (supine/erect), current flexion '+neckAngle(s)+'°':', body fixed')+
  ', signed axis from vertical '+simulate(s).verticalAngle+'°')+
  (s.pulse?', ICP wave '+s.pp+' cmH₂O peak to peak at '+s.bpm+' bpm, time '+s.time+' s':', cardiac pulse off')+', tube '+s.len+' cm × '+s.dia+
  ' mm, μ '+s.mu+' mPa·s, extra R '+s.extra+' cmH₂O·min/mL, ASD '+(s.asd?(s.asdMode==='custom'?'custom O/C '+s.asdOpen+'/'+s.asdClose+' cmH₂O, R '+s.asdR+' cmH₂O·min/mL, prior '+(s.asdPrior?'open':'closed')+', ':'ideal ')+s.position+'% at '+s.tissue+' cmH₂O, '+(s.device==='none'?'DP → ASD':s.gravityAfter?'DP → ASD → G':'DP → G → ASD')+', drop '+(s.independentDrop?s.dropShare+'%':'linked'):'off');
}

const measures={flow:['Shunt flow','mL/min'],proximal:['ICP','P'],native:['Native absorption','mL/min'],volume:['CSF volume','mL']};
function balanceLabel(mode){return mode.minutes===null?'Equilibrium':'After '+mode.minutes+' min'}
function dynamicSummary(s){
 const settings={...courseDefaults,...s};
 const {production,followICP,initial,volume,compliance,nativeOn,sinusLinked,sinus0,sinus90,sinus,rout,shuntOn,splitClose,parallelClose,close0,close90,priorOpen}=settings;
 const pressure=sinusLinked?sinus0+'/'+sinus90+' cmH₂O with tilt':sinus+' cmH₂O';
 return summary({...settings,pulse:false,vals:false})+', start '+(followICP?'resting':initial+' cmH₂O')+', V₀ '+volume+' mL, F '+production+' mL/min, C '+compliance+' mL/cmH₂O, '+
  (nativeOn?'sinus '+pressure+', Rout '+rout+' cmH₂O·min/mL':'native absorption off')+', '+
  (!shuntOn?'shunt off':!splitClose?'closing = opening':'closing '+close0+(s.device==='none'?'':parallelClose?' with parallel gap':'/'+close90)+' cmH₂O, prior '+(priorOpen?'open':'closed'));
}
function dynamicPoint(s,mode){
 if(!s.vp||!s.bmiOn)return {reason:'BMI inactive',status:'Inactive'};
 try{return bmiResponse(s,mode.minutes)}
 catch(error){return {reason:error.message,status:'Check settings'}}
}
// Resolve changes in the dynamic solution, including depletion boundaries
// and finite-time opening jumps. The horizontal grid never sets the time step.
function refineBMI(coords,at,key){
 let limited=false;
 function visit(lo,hi,depth){
  const mid=lo+(hi-lo)/2;
  if(mid===lo||mid===hi||hi-lo<1e-10)return;
  if(!at.some(get=>{
   const a=get(lo),b=get(hi),z=get(mid);
   if(a.status!==b.status||a.status!==z.status)return true;
   if(a.reason||z.reason||b.reason)return false;
   return Math.abs(z[key]-(a[key]+b[key])/2)>1e-5+1e-6*Math.abs(z[key]);
  }))return;
  if(depth>=40||coords.size>=4096){limited=true;return}
  coords.add(mid);visit(lo,mid,depth+1);visit(mid,hi,depth+1);
 }
 const seed=[...coords].sort((a,b)=>a-b);
 for(let j=1;j<seed.length;j++)visit(seed[j-1],seed[j],0);
 return limited;
}
export function draw(states,index,unit,divisor,visible,dynamic=null){
 context=undefined;clear();
 const original=plots[index];
 if(dynamic&&(original?.id!=='bmi:flow'||!Object.hasOwn(measures,dynamic.metric)))return unavailable('Choose a BMI output.');
 const p=dynamic?{...original,y:dynamic.metric}:original;
 if(!p?.field||!Number.isFinite(divisor)||divisor<=0)return unavailable('Chart unavailable. Select a valid plot and pressure unit.');
 if(!permittedAxis(states,p.key))return unavailable('Choose a continuous control shared by both device profiles.');
 let factor=p.field.unit==='P'||p.field.unit==='R'?divisor:1, yfactor=p.y==='flow'?1:divisor;
 let xunit=p.field.unit==='P'?unit:p.field.unit==='R'?unit+'·min/mL':p.field.unit;
 let yunit=p.y==='flow'?'mL/min':p.y==='total'?unit+'·min/mL':unit;
 let xlabel=p.label+' ('+xunit+')',ylabel=(p.y==='flow'?'Flow rate':p.y==='threshold'?'Combined opening':p.y==='distal'?'Distal pressure':p.y==='proximal'?'Proximal pressure (ICP)':p.y==='head'?'Pressure including height':'Open resistance')+' ('+yunit+')';
 if(dynamic){
  const [name,u]=measures[p.y];
  yfactor=u==='P'?divisor:1;
  yunit=u==='P'?unit:u;
  ylabel=name+' ('+yunit+')';
 }
 let w=graph.clientWidth,h=graph.clientHeight;
 if(!Number.isFinite(w+h)||w<120||h<100)return unavailable('More space is needed to draw this chart. Expand the chart or widen the window.');
 let small=w<480,tiny=w<360;
 const vpAxis=states.some(s=>s.vp||(s.pulse&&p.key==='prox'))&&['prox','dist','height'].includes(p.key);
 const lower=(vpAxis?-120:p.field.min)/factor,upperBound=(vpAxis?400:p.key==='g90'&&states.some(s=>profile(s).spring)?40:p.field.max)/factor;
 // Never invent values outside the control limits to pad a collapsed axis.
 if(!usable(lower,upperBound))return unavailable('Chart unavailable. This control has no usable range. Choose another plot.');
 states=states.map(s=>effectiveSetup({...s}));
 const xs=states.map(s=>axisValue(s,p)/factor);
 let lo=Math.max(lower,Math.min(p.from/factor,...xs));
 let hi=Math.min(upperBound,Math.max(p.to/factor,...xs));
 const fallback=!usable(lo,hi);
 if(fallback){lo=lower;hi=upperBound}
 const dx=p.key==='angle'?(small?30:15):p.key==='position'?20:nice((hi-lo)/(small?5:8));
 let min=Math.max(lower,Math.min(lo,Math.floor(lo/dx+1e-8)*dx));
 let max=Math.min(upperBound,Math.max(hi,Math.ceil(hi/dx-1e-8)*dx));
 // X, pointer inspection and sampling all require a strictly positive span.
 if(!usable(min,max)){min=lo;max=hi}
 const opposite=p.key==='g0'?'g90':p.key==='g90'?'g0':null;
 const pointActive=states.map(s=>s.device==='none'&&unitAxis(p.key)?false:p.key==='time'?!!s.pulse:p.key==='flexion'?!!s.retro:p.key==='bmi'?s.vp&&s.bmiOn:p.key==='effort'?s.vp:p.key==='depth90'?s.vp&&s.pelvis:s.asd||!['position','tissue'].includes(p.key));
 const coords=new Set(Array.from({length:241},(_,i)=>i===240?max:min+(max-min)*i/240));
 const add=x=>{if(Number.isFinite(x)&&x>=min&&x<=max)coords.add(x)};
 states.forEach((s,i)=>{
  if(pointActive[i])add(xs[i]);
  if(opposite)add(s[opposite]/factor);
  if(p.key==='g90'&&profile(s).spring)add(40*(1-simulate(s).projection)/factor);
  // Include alignment extrema even when they fall between the regular ticks.
  if(p.key==='time'&&s.pulse){
   // Seed every peak, trough and mean crossing before solving branch changes.
   for(let n=0;n<=Math.ceil(max*s.bpm/15);n++)add(n*15/s.bpm);
  }
  if(p.key==='angle'||p.key==='offset'||(p.key==='flexion'&&s.retro)){
   const bias=p.key==='angle'?s.offset+(s.retro?s.pillow:0):s.angle+(p.key==='offset'?neckAngle(s):s.offset);
   const rate=p.key==='angle'&&s.retro?1+(s.erectFlex-s.pillow)/90:1;
   const knee=activation(s);
   if(rate>0)for(const a of [0,knee,90,180-knee,180])add((a-bias)/rate);
   if(p.key==='angle'&&(bias!==0||s.vp||s.retro||profile(s).spring)&&p.y==='flow'){
    // In each valve branch D, M and the cap test have terms b sin θ + c cos θ.
    // The pelvic depth can contribute both terms, even for an aligned valve.
    const delta=bias*Math.PI/180,g=profile(s).spring?40:s.g90-s.g0;
    const z=s.vp&&s.pelvis?s.depth90:0,c=s.vp&&s.pelvis?s.depth0:0;
    const h=s.vp?s.refSpan+z:s.linked?s.span:0;
    const inlet=s.vp?s.icp90-s.icp0:0;
    const grad=s.vp&&s.pelvis?s.transmission/100:0;
    const outlet=s.vp?(usesRegression(s)?0:s.iap90-s.iap0)+grad*z:s.distLinked?s.dist90-s.dist:0;
    const {total,upstream,dropFraction:f}=simulate(s),uG=s.asd&&s.gravityAfter?0:1;
    if(rate!==1){
     // Tilt-dependent neck flexion changes the frequency of the gravity
     // term. Bracket extrema of D, M and M*R-D*U on each smooth branch.
     const d=inlet+h-outlet,dc=(1-grad)*c,m=inlet+h*f,mc=f*c;
     const rad=Math.PI/180;
     const knots=Array.from(coords).sort((x,y)=>x-y);
     for(const [b,k,scale] of [[d,dc,1],[m,mc,uG],[m*total-d*upstream,mc*total-dc*upstream,total*uG-upstream]]){
      for(let j=1;j<knots.length;j++){
       let l=knots[j-1],r=knots[j];
       const midAxis=bias+rate*(l+r)/2;
       const load=midAxis>knee&&midAxis<180-knee?scale*g*rate:0;
       const deriv=x=>b*Math.cos(x*rad)-k*Math.sin(x*rad)-load*Math.cos((bias+rate*x)*rad);
       const sign=deriv(l)>0;
       if(sign===(deriv(r)>0))continue;
       for(let n=0;n<48;n++){
        const mid=(l+r)/2;
        if((deriv(mid)>0)===sign)l=mid;else r=mid;
       }
       add((l+r)/2);
      }
     }
    }else for(const loaded of [false,true]){
     const B=loaded?g*Math.cos(delta):0,C=loaded?g*Math.sin(delta):0;
     const bd=inlet+h-outlet-B,cd=(1-grad)*c-C;
     const bm=inlet+h*f-uG*B,cm=f*c-uG*C;
     for(const [b,k] of [[bd,cd],[bm,cm],[bm*total-bd*upstream,cm*total-cd*upstream]]){
      const a=(Math.atan2(b,k)*180/Math.PI+180)%180;
      if((a+bias>knee&&a+bias<180-knee)===loaded)add(a);
     }
    }
   }
  }
 });
 // Use one construction for calculation and CSV flags. Preserve both
 // operating points and equality at an exactly converted gravity endpoint.
 const stateAt=(i,x)=>{
  const s=states[i];
  if(x===xs[i])return s;
  const v=opposite&&x===s[opposite]/factor?s[opposite]:x*factor;
  return sweepState(s,p,p.key==='g90'&&profile(s).spring?Math.min(40,v):v);
 };
 const at=states.map((s,i)=>{
  const cache=new Map();
  return x=>{
   if(!cache.has(x)){
    const current=stateAt(i,x);
    cache.set(x,dynamic?dynamicPoint(current,dynamic):simulate(current));
   }
   return cache.get(x)
  }
 });
 const seed=Array.from(coords).sort((a,b)=>a-b);
 if(!dynamic&&p.y==='flow')states.forEach((s,i)=>transitions(seed,add,at[i],s.asd));
 const inlet=at.map((get,i)=>!states[i].independentDrop&&p.key==='position'&&min===0&&get(0).singular&&get(0).available===0&&get(0).height>0);
 const limited=dynamic?refineBMI(coords,at,p.y):refine(coords,at,p,inlet);
 const grid=Array.from(coords).sort((a,b)=>a-b);
 const series=states.map((s,i)=>grid.map(at[i]));
 const value=(i,x)=>{
  const m=dynamic?dynamicPoint(stateAt(i,x),dynamic):simulate(stateAt(i,x));
  return m.reason?null:m[p.y]/yfactor;
 };
 let high=0,low=0,invalid=false,turbulent=false;
 series.forEach((rows,i)=>{if(visible[i])for(const m of rows){
  if(m.reason)continue;
  high=Math.max(high,m[p.y]/yfactor);low=Math.min(low,m[p.y]/yfactor);
  invalid ||= m.impossible;if(p.y==='flow')turbulent ||= m.re>=2000
 }});
 const hasValues=series.some((arr,i)=>visible[i]&&arr.some(m=>!m.reason));
 let count=h>440?7:5,dy=nice(Math.max(high-low,1e-12)*1.05/count);
 if(high===low)dy=nice(1/count);
 const bottom=low<0?Math.floor(low/dy)*dy:0;
 count=Math.max(count,Math.ceil((high-bottom)/dy));const top=bottom+dy*count;
 let left=(tiny?54:65)+Math.max(0,tick(top).length-3)*6,right=w-(small?15:22),btm=h-51,upper=17;
 let X=x=>left+(x-min)/(max-min)*(right-left),Y=y=>btm-(y-bottom)/(top-bottom)*(btm-upper);
 let axis='#546980',line='#dfe7ef',size=small?12:13;
 let text=(x,y,t,anchor='middle',style='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+style+'>'+t+'</text>';
 let path=(d,attr)=>'<path d="'+d+'" '+attr+'/>';
 let a='<title>'+ylabel+' vs '+xlabel+'</title><defs>'+colors.map((c,i)=>'<linearGradient id="area'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+c+'" stop-opacity="'+(i?.09:.145)+'"/><stop offset="100%" stop-color="'+c+'" stop-opacity=".01"/></linearGradient>').join('')+'</defs>';
 a+='<g font-family="Arial,sans-serif" font-size="'+size+'" fill="'+axis+'">';
 for(let j=0;j<=count;j++){
  let v=bottom+j*dy,y=Y(v);
  a+=path('M'+left+' '+y+'H'+right,'stroke="'+(j?line:'#c6d3de')+'" '+(j?'stroke-dasharray="4 4"':''));
  a+=text(left-11,y+4,tick(v),'end');
 }
 let last=-1e4;
 const firstTick=Math.ceil(min/dx-1e-7),lastTick=Math.floor(max/dx+1e-7);
 // A malformed future plot must not leave a non-advancing tick loop.
 if(!Number.isSafeInteger(firstTick)||!Number.isSafeInteger(lastTick)||lastTick-firstTick>100)
  return unavailable('Chart unavailable. The tick spacing is invalid. Choose another plot.');
 for(let k=firstTick;k<=lastTick;k++){
  let x=k*dx,pos=X(x);
  if(pos-last<(small?29:40))continue;
  last=pos;
  a+=path('M'+pos+' '+upper+'V'+btm,'stroke="#e6ecf2" stroke-dasharray="4 4"');
  a+=text(pos,btm+20,tick(x));
 }
 const middle=(btm+upper)/2;
 a+=text(0,0,ylabel,'middle','data-axis="y" transform="translate(13 '+(middle+10)+') rotate(-90)" fill="#42576c" font-weight="500"');
 a+=text((right+left)/2-10,h-7,xlabel,'middle','data-axis="x" fill="#42576c" font-weight="500"');
 const points=states.map((s,i)=>{
  const v=value(i,xs[i]);
  return {x:X(xs[i]),y:v===null?null:Y(v),v};
 });
 // Split at a zero-upstream-resistance transition. Suppress area fills
 // across gaps and mark the limiting value with a hollow circle.
 const gaps=[new Set(),new Set()];
 const paths=series.map((rows,i)=>rows.map((m,j)=>{
  const prev=rows[j-1];
  if(m.reason){gaps[i].add(j);return ''}
  if(dynamic){
   if(j&&(prev.reason||grid[j]-grid[j-1]<1e-9&&Math.abs(prev[p.y]-m[p.y])>1e-5))gaps[i].add(j);
  }else if(p.y==='flow'&&j&&jump(prev,m,inlet[i]))gaps[i].add(j);
  return (!j||gaps[i].has(j)?'M':'L')+X(grid[j]).toFixed(6)+' '+Y(m[p.y]/yfactor).toFixed(4)
 }).join(''));
 const overlap=hasValues&&visible.every(Boolean)&&paths[0]===paths[1];
 for(let i=0;i<2;i++)if(visible[i]){
  if(!gaps[i].size&&bottom===0)a+=path(paths[i]+'L'+right+' '+btm+'H'+left+'Z','fill="url(#area'+i+')"');
  if(!pointActive[i]||points[i].v===null)continue;
  let {x,y}=points[i];
  a+=path('M'+x+' '+y+'V'+btm,'stroke="'+colors[i]+'" stroke-width="1.4" opacity=".58" stroke-dasharray="4 4"');
 }
 for(let i=0;i<2;i++)if(visible[i])a+=path(paths[i],'stroke="'+colors[i]+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(i?2.75:3.2)+'" '+(i?'stroke-dasharray="8 7"':''));
 for(let i=0;i<2;i++)if(visible[i]&&!dynamic)for(const j of gaps[i]){
  for(const k of [j-1,j]){
   const m=series[i][k];
   a+='<circle cx="'+X(grid[k])+'" cy="'+Y(m.flow)+'" r="4" stroke="'+colors[i]+'" stroke-width="2" fill="'+(m.flow>0?'white':colors[i])+'"/>';
  }
 }
 let labels=[];
 for(let i=0;i<2;i++)if(visible[i]){
  if(!pointActive[i]||points[i].v===null)continue;
  let {x,y,v}=points[i],str=n(v),width=str.length*7.6+16;
  let close=visible[1-i]&&points[1-i].v!==null&&pointActive[1-i]&&Math.abs(x-points[1-i].x)<width+20&&Math.abs(y-points[1-i].y)<46;
  let ascend=value(i,max)>value(i,min);
  let anchor=x+width+14>right||(ascend&&x-width-14>left)?x-width-11:x+11;
  const below=close&&points[1-i].y<y&&y<btm-12;
  if(below&&ascend&&x+width+14<right)anchor=x+11;
  let ay=Math.max(1,Math.min(y-(below?-7:32),btm-24));
  if(i&&close&&labels.length&&Math.abs(ay-labels[0][1])<26){
   ay=labels[0][1]-27;if(ay<0)ay=labels[0][1]+27;
  }
  if(i===1&&points[0].v!==null&&pointActive[0]&&Math.abs(x-points[0].x)<1&&Math.abs(y-points[0].y)<1&&visible[0]){
   a+='<circle cx="'+x+'" cy="'+y+'" r="8.5" fill="none" stroke="'+colors[i]+'" stroke-width="2"/>';continue;
  }
  a+='<circle cx="'+x+'" cy="'+y+'" r="11" fill="'+colors[i]+'" opacity=".13"/><circle cx="'+x+'" cy="'+y+'" r="6" stroke="white" stroke-width="2.4" fill="'+colors[i]+'"/>';
  labels.push([anchor,ay,width,i,str]);
 }
 for(let [ax,ay,ww,i,str] of labels){
  a+='<rect x="'+ax+'" y="'+ay+'" width="'+ww+'" height="24" rx="6" fill="'+(i?'#f1ecff':'#dcf5f1')+'"/>';
  a+=text(ax+ww/2,ay+16,str,'middle','font-size="13" font-weight="bold" fill="'+dark[i]+'"');
 }
 if(!hasValues)a+=text((left+right)/2,middle,'No values to plot','middle','font-weight="600" fill="#394f65"');
 a+='</g><g id="crosshair" pointer-events="none"></g>';
 const inactive=s=>p.key==='time'?' with pulse off':p.key==='flexion'?' with body-fixed unit':!['effort','depth90','bmi'].includes(p.key)?' with ASD off':!s.vp?' with VP pressures off':p.key==='depth90'?' with an upper tip':' with BMI adjustment off';
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 svg.setAttribute('aria-label',(dynamic?balanceLabel(dynamic)+' · ':'')+ylabel+' against '+xlabel+'. '+points.flatMap((v,i)=>visible[i]?[(i?'B':'A')+' '+(v.v===null?'unavailable':n(v.v))+(pointActive[i]?' at '+n(xs[i]):inactive(states[i]))]:[]).join('. '));
 svg.innerHTML=a;
 context={dynamic,unit,divisor,min,max,left,right,btm,upper,value,X,Y,visible,xunit,yunit,p,grid,factor,yfactor,xs,w,h,xlabel,ylabel,series,gaps,states,stateAt,opposite};
 const notes=[];
 if(dynamic){
  notes.push(balanceLabel(dynamic)+' · Each BMI starts a separate resting run at fixed posture. Pulse and Valsalva are excluded.');
  states.forEach((s,i)=>{
   if(!visible[i]||!pointActive[i])return;
   const label=(i?'B':'A')+' · ',arr=series[i];
   const reasons=[...new Set(arr.filter(z=>z.reason).map(z=>z.reason))];
   if(reasons.length)notes.push(label+'Missing values. '+reasons.join(' '));
   if(arr.some(z=>z.status==='ASD balance'))notes.push(label+'Ideal ASD at its switching boundary. Flow is a balancing average.');
   if(arr.some(z=>!z.reason&&Math.abs(z.proximal-z.P0)>10))notes.push(label+'Large ICP excursion. Constant compliance is a local approximation.');
   if(arr.some((z,j)=>!z.reason&&j&&!arr[j-1].reason&&gaps[i].has(j)))notes.push(label+'A break marks a switching jump.');
  });
 }
 states.forEach((s,i)=>{
  if(visible[i]&&s.device==='none')notes.push((i?'B':'A')+' · No gravitational device. '+(unitAxis(p.key)?'The accessory setting has no effect on this curve.':'Only the fixed DP sets the opening threshold.'));
 });
 if(states.some(s=>profile(s).ref))notes.push('Nominal threshold model. Discrete valve options are set in Valves & ASD. Only shared continuous controls can be swept.');
 if(limited)notes.push('Sampling limit reached. Select the exact input to calculate flow or resistance in steep intervals.');
 if(opposite)states.forEach((s,i)=>{
  if(!visible[i]||s.device==='none')return;
  const bound=s[opposite]/factor,up=p.key==='g0';
  if(up?max>bound:min<bound)notes.push((i?'B':'A')+' · Hypothetical inverse gravity response where '+p.label.toLowerCase()+
   (up?' exceeds ':' is below ')+bound+' '+xunit+'.');
 });
 if(fallback)notes.push('The requested range was too narrow. The chart shows the full control range.');
 if(!dynamic&&gaps.some((g,i)=>visible[i]&&g.size)){
  const customGap=gaps.some((g,i)=>visible[i]&&g.size&&states[i].asdMode==='custom');
  notes.push(customGap?'A gap marks a diaphragm switch. The filled dot shows the closed state and the hollow dot shows the open limit.':'Gap at the ideal ASD switch. The filled dot marks closure at equality. The hollow dot shows the open limit.');
 }
 if(!dynamic&&p.y==='flow'&&states.some((s,i)=>visible[i]&&s.asd&&s.asdMode==='custom'))notes.push('Custom diaphragm. Each point uses the selected prior state or periodic pulse history. See ASD pressure–flow for both pressure directions.');
 if(p.key==='prox')notes.push('Proximal pressure is the pressure at the catheter inlet. In VP mode this is ventricular ICP. In bench mode it is the upstream reservoir pressure. Each curve varies this pressure alone.');
 if(p.y==='head')notes.push('Pressure head = inlet pressure + hydrostatic pressure from the vertical drop − outlet pressure. In VP mode the inlet is ventricular ICP and the outlet is IAP at the tip. This is the pressure available before the valve threshold and any anti-siphon effect.');
 if(vpAxis&&p.key!=='prox')notes.push('This sweep varies the current '+p.label.toLowerCase()+' alone. Other pressure and depth terms stay fixed.');
 if(p.key==='time'){
  notes.push('Two seconds of imposed ICP oscillation. Flow uses the instantaneous pressure at each time. An inactive pulse gives a flat line.');
  if(!states.some((s,i)=>visible[i]&&s.pulse))notes.push('Enable Arterial ICP pulse to vary pressure with time.');
 }else if(!dynamic&&states.some((s,i)=>visible[i]&&s.pulse)&&p.key!=='prox'&&['flow','proximal','head'].includes(p.y))notes.push('Pulse held at the selected time for each configuration.');
 if(p.key==='flexion')notes.push('This sweep varies current neck flexion with body tilt and implant angle fixed. Only a retromastoid unit follows the head.');
 if(p.key==='angle'&&states.some((s,i)=>visible[i]&&s.retro)&&['threshold','flow'].includes(p.y))notes.push('Neck flexion varies linearly between the pillow and erect settings.');
 if(states.some((s,i)=>visible[i]&&series[i].some(m=>m.valveAngle>180)))notes.push('Axis beyond 180° from horizontal. Zero added gravity load is an extrapolation.');
 if(p.key==='effort')notes.push('Strain applies the same fraction to the two independent pressure rises in VP mode. These are separate snapshots.');
 if(p.key==='bmi'){
  const labels=states.flatMap((s,i)=>visible[i]&&pointActive[i]?[(i?'B':'A')+' · '+iapLabel(s)]:[]);
  if(labels.length)notes.push(labels.join(' / ')+'. BMI changes upper IAP at the selected posture. This association does not predict an individual response.');
 }
 if((p.key==='bmi'||p.key==='angle')&&states.some((s,i)=>visible[i]&&usesRegression(s)))
  notes.push('The published equation holds resting upper IAP constant across tilt. Pelvic depth and strain apply separately.');
 if(p.key==='depth90')notes.push('Erect depth changes both height and local IAP. At 100% gradient the net drive stays constant.');
 if(['effort','bmi','depth90'].includes(p.key)){
  const off=pointActive.flatMap((a,i)=>!a&&visible[i]?[i?'B':'A']:[]);
  if(off.length)notes.push('Inactive in '+off.join(' and ')+'. Enable VP pressures'+(p.key==='bmi'?' and BMI adjustment':p.key==='depth90'?' and choose Pelvis':'')+' in that configuration.');
 }
 if(p.key==='dist'&&!vpAxis)notes.push('This sweep sets the current outlet pressure directly, at the chosen body angle.');
 const fixed=states.flatMap((s,i)=>visible[i]&&!s.vp&&!s.distLinked?[i?'B':'A']:[]);
 if(p.key==='angle'&&p.y==='flow'&&fixed.length)notes.push('Fixed outlet in '+fixed.join(' and ')+'. Upright drive may be overestimated if abdominal pressure rises or intracranial pressure falls.');
 if(p.key==='offset')notes.push('Positive offset is anterior and negative is posterior. Only the valve axis changes. The projected tip separation stays fixed.');

 if(p.key==='height')notes.push('Negative height places the outlet above the inlet. Positive height places it below. Body angle stays fixed.');
 if(['position','tissue'].includes(p.key)){
  const off=states.map((s,i)=>!s.asd&&visible[i]?(i?'B':'A'):'').filter(Boolean);
  if(off.length)notes.push('ASD off in '+off.join(' and ')+'. Enable it to explore its effect.');
  if(p.key==='position'&&states.some((s,i)=>visible[i]&&s.asd))notes.push('0% is the inlet and 100% is the outlet. The diamond marks tube position. A separately set drop stays fixed during this sweep.');
 }
 if(p.key==='angle'&&p.y==='flow'&&states.some((s,i)=>visible[i]&&!s.vp&&!s.linked))notes.push('Manual height stays fixed during the tilt sweep.');

 if(dynamic&&hasValues&&!high&&!low)notes.push(measures[p.y][0]+' is zero throughout the available range.');
 if(!dynamic&&!high&&!low)notes.push(p.y==='proximal'?'Inlet pressure is zero throughout.':p.y==='head'?'Pressure including height is zero throughout.':p.y==='distal'?'Distal pressure is zero throughout.':p.y==='threshold'?'The opening pressure is zero at every angle.':'No forward flow in this range.');
 if(overlap)notes.push('The curves coincide when '+p.label.toLowerCase()+' is varied. Both calculations use the same horizontal-axis value at each point.');
 if(invalid)notes.push('The tip separation or an ASD segment exceeds its available tubing in part of this sweep. These points are extrapolations.');
 if(turbulent)notes.push('Some flows reach Re ≥ 2,000. The laminar assumption may fail.');
 document.querySelector('#graphNote').hidden=!notes.length;
 document.querySelector('#graphNote').textContent=notes.join(' ');
 context.notes=notes;clear();return true;
}
function clear(){position=undefined;tip.hidden=true;document.querySelector('#crosshair')?.replaceChildren()}
function inspect(x){
 let {min,max,left,right,btm,upper,value,X,Y,visible,xunit,yunit,p,w,h}=context;
 position=Math.max(min,Math.min(max,x));
 let px=X(position),a='<path d="M'+px+' '+upper+'V'+btm+'" stroke="#526780" stroke-dasharray="3 3"/>';
 let ht='<b>'+p.label+' · '+n(position)+' '+xunit+'</b>';
 for(let i=0;i<2;i++)if(visible[i]){
  let v=value(i,position);
  if(v===null){ht+='<div>'+(i?'B':'A')+' · unavailable</div>';continue}
  a+='<circle cx="'+px+'" cy="'+Y(v)+'" r="5" fill="'+colors[i]+'" stroke="white" stroke-width="2"/>';
  ht+='<div><span class="dot '+(i?'b':'a')+'"></span>'+(i?'B':'A')+' &nbsp; '+n(v)+' '+yunit+'</div>';
 }
 document.querySelector('#crosshair').innerHTML=a;
 tip.innerHTML=ht;tip.hidden=false;
 let ww=tip.offsetWidth;
 tip.style.left=Math.max(0,Math.min(w-ww,px+ww+14>w?px-ww-12:px+12))+'px';tip.style.top='6px';
}
graph.addEventListener('pointermove',move);
graph.addEventListener('pointerdown',move);
function move(e){
 if(e.target.closest?.('.term-info'))return clear();
 if(!context)return;
 let {min,max,left,right,btm}=context,x=e.clientX-graph.getBoundingClientRect().left;
 if(x<left-5||x>right+5||e.clientY-graph.getBoundingClientRect().top>btm+6)return clear();
 inspect(min+(max-min)*(x-left)/(right-left));
}
graph.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clear()});
graph.addEventListener('blur',clear);
graph.addEventListener('keydown',e=>{
 if(e.target!==graph)return;
 if(e.key==='Escape'){clear();return}
 if(!context||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();let {min,max,xs}=context;
 inspect(e.key==='Home'?min:e.key==='End'?max:(position??xs[0])+(max-min)/100*(e.key==='ArrowRight'?1:-1));
});
function dynamicRows(c){
 const {grid,series,states,unit,divisor,dynamic,xlabel,ylabel,yfactor,gaps,p}=c;
 const columns=['Status','Flag','Tip IAP ('+unit+')','Starting ICP ('+unit+')','ICP ('+unit+')','Production (mL/min)','Shunt flow (mL/min)','Native absorption (mL/min)','Storage rate (mL/min)','Volume (mL)','Re','Segment','Settings (first row)'];
 const header=[xlabel,'A '+ylabel,'B '+ylabel,'Mode','Release',...['A ','B '].flatMap(prefix=>columns.map(k=>prefix+k))];
 const segments=[1,1];
 return [header,...grid.map((x,j)=>[x,...series.map(r=>r[j].reason?'':r[j][p.y]/yfactor),balanceLabel(dynamic),release,
  ...series.flatMap((r,i)=>{
   const z=r[j],config=j?'':dynamicSummary(states[i]);
   if(z.reason)return [z.status,z.reason,...Array(10).fill(''),config];
   if(j&&gaps[i].has(j))segments[i]++;
   const flags=[z.impossible?'Check geometry':'',z.re>=2000?'Re ≥ 2000':'',Math.abs(z.proximal-z.P0)>10?'Large ICP excursion':''].filter(Boolean);
   return [z.status,flags.join(' | '),z.distal/divisor,z.P0/divisor,z.proximal/divisor,z.production,z.flow,z.native,z.storage,z.volume,z.re,segments[i],config];
  })])];
}
export function curveRows(){
 if(!context)return null;
 if(context.dynamic)return dynamicRows(context);
 const {grid,xlabel,ylabel,series,states,stateAt,p,yfactor,gaps}=context;
 const segments=[1,1];
 const header=[xlabel,'A '+ylabel,'B '+ylabel,'A segment','B segment','A flags','B flags','Release','A settings (first row)','B settings (first row)'];
 const rows=grid.map((x,j)=>{
  const ms=series.map(rr=>rr[j]);
  gaps.forEach((g,i)=>{if(g.has(j))segments[i]++});
  // Never round or re-evaluate x. The drawn series is the export source.
  return [x,...ms.map(m=>m[p.y]/yfactor),...segments,
   ...ms.map((m,i)=>flags(stateAt(i,x),m).join(' | ')),release,
   ...states.map(s=>j?'':summary(s))];
 });
 return [header,...rows];
}
// Inline SVGs share one document namespace. Scope definitions and references
// in the exported copy only, leaving the interactive graph's IDs unchanged.
let exportCount=0;
function exportMarkup(markup){
 const salt=Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');
 const prefix='shuntlab-'+salt+'-'+(++exportCount)+'-';
 return markup.replace(/(id="|url\(#)(area[0-9]+|crosshair)\b/g,'$1'+prefix+'$2');
}
export function imageString(){
 if(!context)return null;
 clear();
 const {w,h,visible,ylabel,xlabel,states,notes,opposite,dynamic}=context;
 const contact=document.querySelector('#simulator .credit-details');
 const escapeXML=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const creditLine=Array.from(contact.querySelectorAll('a,time'),el=>escapeXML(el.textContent.trim())).join('   ·   ');
 const width=Math.max(w+40,650);
 const lines=[];
 const wrap=t=>{
  let row='';
  for(const word of t.split(' ')){
   if((row.length+word.length+1)*7>width-44){lines.push(row);row=''}
   row+=(row?' ':'')+word;
  }
  if(row)lines.push(row);
 };
 states.forEach((s,i)=>{if(visible[i]){
  wrap((i?'B':'A')+' · '+(dynamic?dynamicSummary(s):summary(s)));
  if(dynamic)return;
  // The axis note describes the inverse interval for a gravity sweep.
  for(const flag of flags(s,simulate(s))){
   if(opposite&&flag==='Hypothetical inverse gravity response')continue;
   wrap((i?'B':'A')+' · '+flag);
  }
 }});
 notes.forEach(wrap);
 const end=h+97+lines.length*17;
 const line=(y,t,color='#40566b')=>'<text x="20" y="'+y+'" font-size="12" fill="'+color+'">'+escapeXML(t)+'</text>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+(end+66)+'" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="white"/>'+
 '<text x="20" y="27" font-size="16" fill="#132740" font-weight="bold">'+escapeXML(release+' · '+(dynamic?balanceLabel(dynamic)+' · ':'')+ylabel+' vs '+xlabel)+'</text>'+
 colors.map((c,i)=>visible[i]?'<text x="'+(20+i*144)+'" y="53" fill="'+c+'" font-size="14">Configuration '+(i?'B':'A')+'</text>':'').join('')+
 '<g transform="translate('+(width-w)/2+' 65)">'+exportMarkup(svg.innerHTML)+'</g>'+
 lines.map((t,i)=>line(h+89+17*i,t)).join('')+
 line(end,dynamic?'Dynamic ICP · Constant compliance · Educational use only':'Idealised quasi-steady model · Educational use only')+
 line(end+20,'Developed with Dr Ganesalingam Narenthiran','#26506a')+line(end+40,creditLine)+'</svg>';
}
