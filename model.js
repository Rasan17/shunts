// Pressures in conventional cmH2O. Geometry in cm (length) and mm (ID).
export const PA_CM=98.0665, PA_HG=133.322387415, HG=PA_HG/PA_CM;
export const release='ShuntLab 1.8.1';
export function display(x,d=2){
 return (Math.abs(x)>0&&Math.abs(x)<.005?x.toPrecision(2):x.toFixed(d)).replaceAll('-','−');
}
// VP mode has its own reference geometry and resting endpoints. Toggling it
// off restores the original bench configuration, including both pressure links.
export const vpDefaults={vp:false,pelvis:false,bmiOn:true,iapMode:'custom',vals:false,
 icp0:12,icp90:-10,iap0:5,iap90:2,refSpan:40,depth0:0,depth90:20,
 transmission:100,bmi:25,effort:100,icpRise:30,iapRise:40};
export const motionDefaults={pulse:false,pp:4,bpm:75,time:0.2,retro:false,pillow:20,erectFlex:30};
// Catalogue values are nominal vertical contributions in cmH2O.
// "spring" denotes an engineering approximation, not an empirical fit.
export const devices={
 none:{name:'No gravitational device',absent:true},
 ideal:{name:'Generic · idealised'},
 paedi:{name:'paediSHUNTASSISTANT',ratings:[10],ref:5},
 sa:{name:'SHUNTASSISTANT · original',ratings:[15,20,25,30,35],ref:5},
 sa2:{name:'SHUNTASSISTANT 2.0',ratings:[10,15,20,25,30,35],ref:5},
 prosa:{name:'proSA',spring:true,ref:5},
 blue:{name:'M.blue',spring:true,dp:[0,5,10,15],ref:20}
};
export function profile(s){
 const key=s.device===undefined?'ideal':s.device;
 if(typeof key!=='string'||!Object.hasOwn(devices,key))throw RangeError('Unknown gravity profile.');
 return devices[key];
}
// Cache the removed accessory only in memory. Object spread preserves this
// per-configuration value through copies and undo. JSON/CSV omit it.
const previousUnit=Symbol('previous unit');
const noUnit={g0:0,g90:0,offset:0,retro:false,pillow:0,erectFlex:0,gravityAfter:false};
export const unitAxis=key=>['g0','g90','offset','flexion'].includes(key);
export function effectiveSetup(s){
 return s.device==='none'?{...s,...noUnit}:s;
}
export function configure(s,device){
 const d=profile({device});
 if(d.absent){
  const prior=(s.device==='none'?s[previousUnit]:null)??Object.fromEntries(Object.keys(noUnit).map(k=>[k,s[k]]));
  const v={...s,device,...noUnit,[previousUnit]:prior};
  if('close0' in s){
   v.close0=Math.min(s.open,s.close0);
   v.close90=v.close0;
   v.parallelClose=true;
  }
  return v;
 }
 if(s.device==='none'){
  s={...s,...(s[previousUnit]??{g0:0,g90:base.g90,pillow:base.pillow,erectFlex:base.erectFlex})};
  delete s[previousUnit];
 }
 if(d===devices.ideal)return {...s,device};
 const open=d.dp&&!d.dp.includes(s.open)?5:s.open;
 const g90=d.ratings?!d.ratings.includes(s.g90)?d.ratings.length===1?10:20:s.g90:Math.min(40,s.g90);
 // An integrated unit cannot straddle a separate diaphragm.
 return {...s,device,open,g0:0,g90,gravityAfter:d.dp?false:s.gravityAfter};
}
export function permittedAxis(states,key){
 // In mixed comparisons the setup without a unit stays flat on unit axes.
 if(unitAxis(key)){
  states=states.filter(s=>s.device!=='none');
  if(!states.length)return false;
 }
 if(!['open','g0','g90'].includes(key))return true;
 return states.every(s=>{
  const d=profile(s);
  return key==='open'?!d.dp:key==='g0'?!d.ref:!d.ratings;
 })&&!(key==='g90'&&states.some(s=>profile(s).spring)&&states.some(s=>s.g90>40));
}
export function activation(s){
 return profile(s).spring?Math.asin(1-s.g90/40)*180/Math.PI:0;
}
export const asdDefaults={asdMode:'ideal',asdOpen:4,asdClose:2,asdR:0.5,asdPrior:false};
export const base={...asdDefaults,device:'ideal',...motionDefaults,...vpDefaults,prox:10,dist:0,distLinked:false,dist90:20,offset:0,height:0,span:50,linked:true,angle:0,open:5,g0:0,g90:20,
 len:60,dia:1.2,mu:.7,extra:0,asd:false,position:20,tissue:5,gravityAfter:false,independentDrop:false,dropShare:20};
const upright={...base,angle:90};
const bmiPair={...base,vp:true,bmi:29};
const vpUpright={...upright,vp:true};
const cranial={...base,retro:true,offset:10,pillow:20,erectFlex:20};
const straight={...cranial,pillow:0,erectFlex:0};
const diaphragmDemo={...base,asd:true,asdMode:'custom',tissue:2};
export const cases=[
 {title:'Catheter diameter',subtitle:'1.20 mm vs 1.00 mm',plot:'dia:flow',pane:'fluid',states:[base,{...base,dia:1}]},
 {title:'Flat vs upright',subtitle:'0° vs 90° with a 0/20 gravity unit',plot:'angle:flow',pane:'devices',states:[base,upright]},
 {title:'Gravitational compensation',subtitle:'Upright with 0 vs 20 cmH₂O added',plot:'angle:flow',pane:'devices',states:[{...upright,g90:0},upright]},
 {title:'Opening threshold',subtitle:'At the threshold vs 1 cmH₂O above',plot:'prox:flow',pane:'devices',states:[{...base,prox:5},{...base,prox:6}]},
 {title:'Catheter length',subtitle:'60 cm vs 120 cm of tubing',plot:'len:flow',pane:'fluid',states:[base,{...base,len:120}]},
 {title:'Added valve resistance',subtitle:'Ideal valve vs an extra 1 cmH₂O·min/mL',plot:'prox:flow',pane:'fluid',states:[base,{...base,extra:1}]},
 {title:'Intermediate tilt',subtitle:'30° vs 60° with a 5/25 valve',plot:'angle:flow',pane:'devices',states:[{...base,angle:30,open:0,g0:5,g90:25},{...base,angle:60,open:0,g0:5,g90:25}]},
 {title:'Anti-siphon position',subtitle:'Upright at 20% vs 80% along the tube',plot:'position:flow',pane:'devices',states:[{...upright,asd:true},{...upright,asd:true,position:80}]},
 {title:'With and without ASD',subtitle:'Upright with the device at 80% in B',plot:'angle:flow',pane:'devices',states:[upright,{...upright,asd:true,position:80}]},
 {title:'Distal pressure with tilt',subtitle:'Fixed vs 0 to 15 cmH₂O with posture',plot:'angle:flow',pane:'fluid',states:[upright,{...upright,distLinked:true,dist90:15}]},
 {title:'Gravity unit alignment',subtitle:'Aligned vs +30° with the body horizontal',plot:'angle:threshold',pane:'devices',states:[base,{...base,offset:30}]},
 {title:'Nominal vs effective bore',subtitle:'90 cm tubing, 1.20 vs 1.00 mm',plot:'dia:total',pane:'fluid',states:[{...base,len:90},{...base,len:90,dia:1}]},
 {title:'Upper peritoneum vs pelvis',subtitle:'Same tubing, 20 cm deeper at 90°',plot:'angle:distal',pane:'devices',states:[vpUpright,{...vpUpright,pelvis:true}]},
 {title:'BMI and abdominal pressure',subtitle:'BMI 25 vs 35 with the same openings',plot:'bmi:flow',pane:'devices',states:[vpUpright,{...vpUpright,bmi:35}]},
 {title:'Rest vs Valsalva',subtitle:'Supine with independent ICP and IAP rises',plot:'angle:flow',pane:'devices',states:[{...base,vp:true},{...base,vp:true,vals:true}]},
 {title:'Pulse at the opening threshold',subtitle:'Pulsatile ICP vs constant mean pressure',plot:'time:flow',pane:'devices',states:[{...base,prox:5,pulse:true},{...base,prox:5}]},
 {title:'Pillow and retromastoid unit',subtitle:'20° neck flexion vs neutral at 0°',plot:'angle:threshold',pane:'devices',states:[cranial,straight]},
 {title:'Reading upright',subtitle:'20° neck flexion vs neutral at 90°',plot:'angle:threshold',pane:'devices',states:[{...cranial,angle:90},{...straight,angle:90}]},
 {title:'Compare BMI models',subtitle:'BMI 29 · custom vs published IAP',plot:'bmi:distal',pane:'devices',states:[bmiPair,{...bmiPair,iapMode:'regression'}]},
 {title:'BMI with dynamic ICP',subtitle:'Native absorption on in A, off in B',plot:'bmi:flow',pane:'devices',dynamic:true,
  states:[{...base,vp:true,sinusLinked:true},{...base,vp:true,bmi:35,sinusLinked:true,nativeOn:false}]},
 {title:'ASD hysteresis',subtitle:'Same pressure, two prior states',plot:'prox:flow',pane:'devices',diaphragm:true,
  states:[diaphragmDemo,{...diaphragmDemo,asdPrior:true}]}
];
export const fields = [
 ['prox','Proximal pressure','P',-20,40,.1,'Inlet pressure at the catheter tip. In VP mode this represents ventricular ICP. In bench mode it is the upstream reservoir pressure. With pulsation on this sets the mean. Use the same pressure reference as the distal tip.'],
 ['dist','Distal pressure','P',-15,35,.1,'Outlet compartment pressure at the distal tip. Raising it opposes forward flow. When linked to angle, this field specifies the supine endpoint.'],
 ['dist90','Upright distal','P',-15,35,.1,'Absolute outlet pressure at 90°, using the same reference as the supine value. The starting value of 20 cmH₂O (about 14.7 mmHg) illustrates the seated group mean in Kajimoto et al. [9]. It is adjustable and only used with the distal link. The worked comparison uses 15 cmH₂O.'],
 ['offset','Implant angle','°',-90,90,1,'Positive means anterior inclination and negative means posterior inclination, following Huang et al. [6, Fig. 6]. Enter the implant angle from vertical with the trunk upright and neck neutral. This is also the offset from the neutral longitudinal body axis. Add neck flexion separately only for a retromastoid unit.'],
 ['span','Upright height','cm',0,80,1,'Vertical drop between tips at 90°. When linked, the current drop is this height multiplied by the sine of the body angle. The tube must accommodate the full upright span even if the current angle is 0°.'],
 ['height','Manual height','cm',-30,80,1,'Signed vertical drop between tips at the current angle. A lower outlet gives a positive drop. A higher outlet gives a negative drop. The absolute vertical separation cannot exceed tube length. In manual mode body tilt no longer changes this drop.'],
 ['angle','Body angle','°',0,90,1,'Tilt from horizontal. Supine is 0° and standing is 90°. Adjust valve angle offset to tilt the gravity unit relative to the body.'],
 ['open','Fixed DP valve','P',0,35,.1,'The fixed differential-pressure threshold applies at every angle. Without a gravitational device it sets the full opening pressure. For the generic profile, use zero if the entered gravity values already include fixed DP.'],
 ['g0','Supine opening','P',0,60,.1,'Opening pressure of the gravitational unit at 0°. Use zero for an ideal gravity-only accessory. A nonzero value represents a baseline threshold.'],
 ['g90','Upright opening','P',0,60,.1,'Opening pressure of the same unit at 90°. The fixed DP setting is added separately. Set both gravity values to zero to remove the unit.'],
 ['len','Catheter length','cm',10,160,1,'Total length of the uniform tube. Doubling the length doubles tube resistance.'],
 ['dia','Internal diameter','mm',.5,2,.01,'Lumen diameter. Tube resistance varies as the inverse fourth power of this value.'],
 ['mu','Fluid viscosity','mPa·s',.5,2,.01,'Dynamic viscosity. Bloomfield et al. reported 0.7–1.0 mPa·s at 37 °C under their test conditions.'],
 ['extra','Open-valve resistance','R',0,40,.01,'Linear series resistance upstream of the diaphragm, excluding tubing. Zero models a pure threshold valve.'],
 ['position','ASD position','%',0,100,1,'Distance along the tubing from inlet (0%) to outlet (100%). Sets the share of tube resistance before the diaphragm. By default it also sets the share of vertical drop. The fixed valve and extra resistance always precede the diaphragm.'],
 ['tissue','External pressure','P',-5,25,.1,'Pressure outside the diaphragm, relative to the same reference as the tips. The example value is illustrative. This idealised device limits flow to maintain its inlet at or above this pressure.']
].map(([id,label,unit,min,max,step,help])=>({id,label,unit,min,max,step,help}));
export const vpFields=[
 ['icp0','Supine ICP','P',-40,60,.1,'Resting inlet pressure with the body horizontal. The VP example uses 12 cmH₂O.'],
 ['icp90','Erect ICP','P',-40,60,.1,'Resting inlet pressure at 90°. A negative gauge pressure is allowed.'],
 ['iap0','Supine IAP','P',-20,60,.1,'Resting upper abdominal reference pressure at 0°, before any BMI adjustment or strain.'],
 ['iap90','Erect IAP','P',-20,60,.1,'Resting upper abdominal reference pressure at 90°. Do not enter an already depth-corrected pelvic pressure.'],
 ['refSpan','Head to upper tip','cm',0,100,1,'Upright drop from the proximal tip to the upper abdominal reference. The reference is level with the inlet when supine.'],
 ['depth0','Supine offset','cm',-30,30,1,'Vertical displacement of the pelvic site below the upper reference when supine. Negative means above.'],
 ['depth90','Erect offset','cm',0,50,1,'Additional vertical drop to the pelvic tip when standing. This is a geometric assumption, not additional tube length.'],
 ['transmission','IAP gradient','%',0,120,1,'Percentage of a water column added to local abdominal pressure per centimetre of depth. 100% means 1 cmH₂O/cm. Explore other values as hypotheses.'],
 ['bmi','BMI','kg/m²',15,55,.5,'Both methods use the study slope of 0.31 mmHg per BMI unit. Only the published regression uses the study intercept. Turn off BMI adjustment for pressures that already reflect BMI.'],
 ['effort','Strain fraction','%',0,100,1,'Apply the same percentage to each independently entered rise. This is a pressure snapshot. The fraction measures neither elapsed time nor physical effort.'],
 ['icpRise','ICP rise','P',0,150,1,'Assumed rise above resting ICP at 100% strain. The default +30 cmH₂O is illustrative. Yiangou et al. [14] reported a mean phase I rise of +29.4 mmHg (about +40 cmH₂O) above the seated baseline. Enter the increase only.'],
 ['iapRise','IAP rise','P',0,200,1,'Assumed rise above resting IAP at 100% strain. No fixed transfer ratio to the cranial compartment is assumed.']
].map(([id,label,unit,min,max,step,help])=>({id,label,unit,min,max,step,help}));
export const motionFields=[
 ['pp','ICP peak to peak','P',0,30,.1,'Full trough-to-peak change in intracranial pressure over one heartbeat. The sinusoidal amplitude is half this value. This is not arterial blood pressure.'],
 ['bpm','Heart rate','bpm',30,200,1,'Sets the period of the imposed wave. This instantaneous model has no frequency-dependent flow resistance.'],
 ['time','Time','s',0,2,.005,'Instant within the two-second graph. Zero is a rising crossing of the mean. The chosen time also sets the pressure on the other plots.'],
 ['pillow','Pillow flexion','°',0,90,1,'Neck flexion relative to a neutral head with the trunk supine. This changes head-mounted valve orientation without changing tip heights.'],
 ['erectFlex','Erect flexion','°',0,90,1,'Forward neck flexion relative to neutral with the trunk vertical, for example while reading. The implant angle remains fixed.']
].map(([id,label,unit,min,max,step,help])=>({id,label,unit,min,max,step,help}));
const dropField={id:'dropShare',label:'Drop to ASD',unit:'%',min:0,max:100,step:1,
 help:'Fraction of the signed inlet-to-outlet height reached at the diaphragm. A higher share than the tubing fraction can represent extra tubing coiled downstream. The share stays fixed with tilt.'};
export const asdFields=[
 ['asdOpen','ASD opening','P',0,30,.1,'Intrinsic margin above tissue pressure needed to open a closed custom diaphragm. A static snapshot opens strictly above this value.'],
 ['asdClose','ASD closing','P',0,30,.1,'An open diaphragm closes at or below this local margin. The closing value also sets its minimum pressure during flow. It cannot exceed opening.'],
 ['asdR','ASD resistance','R',0,40,.01,'Linear resistance in the custom ASD inlet passage. It contributes to both local and whole-shunt pressure loss, just once on each path.']
].map(([id,label,unit,min,max,step,help])=>({id,label,unit,min,max,step,help}));
export const parameters=[...asdFields,...fields,...vpFields,...motionFields,dropField];
export const motionActive=(s,key)=>['pillow','erectFlex'].includes(key)?s.retro:s.pulse;
// Published regression replaces the entire resting upper IAP, including the intercept.
// Without BMI adjustment both modes revert to the original user-entered endpoints.
export function usesRegression(s){return !!(s.vp&&s.bmiOn&&s.iapMode==='regression')}
export function iapLabel(s){
 return !s.vp?'Bench':!s.bmiOn?'Entered IAP (BMI off)':usesRegression(s)?'Published regression':'Custom baseline';
}
export const vpActive=(s,key)=>!!s.vp&&(!['iap0','iap90'].includes(key)||!usesRegression(s))&&(!['depth0','depth90','transmission'].includes(key)||s.pelvis)&&
 (key!=='bmi'||s.bmiOn)&&(!['effort','icpRise','iapRise'].includes(key)||s.vals);
// Physical bounds are exact in base units. In converted fields accept the
// adjacent outward hundredth for typing only, never as a physical setting.
export function inputRange(f,k){
 const lo=f.min/k,hi=f.max/k;
 return {lo,hi,min:k===1?lo:Math.floor(lo*100)/100,max:k===1?hi:Math.ceil(hi*100)/100};
}
export function inputValue(f,k,x){
 const {lo,hi,min,max}=inputRange(f,k);
 if(!Number.isFinite(x)||x<min||x>max)return null;
 const value=x<=lo?f.min:x>=hi?f.max:Math.max(f.min,Math.min(f.max,x*k));
 return {value,limited:x<lo||x>hi};
}
// Base-unit fields round-trip directly. In converted fields the compact
// label is for display only. Editing always starts from the stored setting.
export function inputText(f,k,baseValue,editing=false){
 const value=baseValue/k;
 if(editing)return String(value);
 if(k!==1)return value.toFixed(2);
 const label=value.toFixed(['dia','mu','extra'].includes(f.id)?2:0);
 return Number(label)===value?label:String(value);
}
export function controlRangeFor(s,f){
 return f.id==='g90'&&profile(s).spring?{...f,max:40}:f;
}
export function roundingRisk(s,k){
 if(k===1)return false;
 const regime=m=>m.net<=0?'no drive':m.flow===0?'closed':m.asdLoss>0?'limiting':'open';
 const current=regime(simulate(s)),rounded={...s};
 for(const f of parameters){
  if(asdFields.includes(f)&&(!s.asd||s.asdMode!=='custom'))continue;
  if(vpFields.includes(f)&&!s.vp||motionFields.includes(f)&&!motionActive(s,f.id))continue;
  if(!['P','R'].includes(f.unit))continue;
  // Catalogue selects store exact nominal values even when displayed in mmHg.
  if(!permittedAxis([s],f.id))continue;
  const v=inputValue(controlRangeFor(s,f),k,Number(inputText(f,k,s[f.id]))).value;
  if(v===s[f.id])continue;
  if(f.id==='asdOpen'&&v<s.asdClose||f.id==='asdClose'&&v>s.asdOpen)return true;
  rounded[f.id]=v;
  if(regime(simulate({...s,[f.id]:v}))!==current)return true;
 }
 return regime(simulate(rounded))!==current;
}
const snap=v=>Math.abs(v)<1e-10?0:v;
// The interface enforces these bounds, but callers may also use the module directly.
function validate(s){
 if(!s||typeof s!=='object')throw new TypeError('Supply a shunt configuration.');
 const d=profile(s);
 if(d.ref&&(s.g0!==0||(d.ratings?!d.ratings.includes(s.g90):s.g90>40)))
  throw RangeError('Invalid gravity setting for '+d.name+'.');
 if(d.dp&&(!d.dp.includes(s.open)||s.gravityAfter))throw RangeError('Invalid integrated M.blue configuration.');
 for(const f of fields){
  const v=s[f.id];
  if(!Number.isFinite(v)||v<f.min||v>f.max)throw new RangeError('Invalid '+f.id+' input.');
 }
  if(s.asdMode!==undefined&&!['ideal','custom'].includes(s.asdMode))throw RangeError('Unknown ASD model. Commercial profiles are bench observations only.');
 if(s.asd&&s.asdMode==='custom'){
  for(const f of asdFields)if(!Number.isFinite(s[f.id])||s[f.id]<f.min||s[f.id]>f.max)throw RangeError('Invalid '+f.label+'.');
  if(s.asdClose>s.asdOpen)throw RangeError('ASD closing must not exceed opening.');
  if(typeof s.asdPrior!=='boolean')throw TypeError('Invalid ASD history.');
 }
 if(s.probe&&(!['prox','dist','height'].includes(s.probe.key)||!Number.isFinite(s.probe.x)||Math.abs(s.probe.x)>500))throw new RangeError('Invalid pressure graph probe.');
 if(s.independentDrop&&(!Number.isFinite(s.dropShare)||s.dropShare<0||s.dropShare>100))throw new RangeError('Invalid dropShare input.');
 for(const key of ['pulse','retro','independentDrop','gravityAfter'])if(s[key]!==undefined&&typeof s[key]!=='boolean')throw new TypeError('Invalid '+key+' flag.');
 if(s.pulse||s.retro)for(const f of motionFields)if(motionActive(s,f.id)&&(!Number.isFinite(s[f.id])||s[f.id]<f.min||s[f.id]>f.max))throw new RangeError('Invalid '+f.id+' input.');
 if(s.vp!==undefined&&typeof s.vp!=='boolean')throw new TypeError('Invalid VP mode.');
 if(s.vp){
  if(s.iapMode!==undefined&&!['custom','regression'].includes(s.iapMode))throw TypeError('Invalid IAP method.');
  for(const k of ['pelvis','bmiOn','vals'])if(typeof s[k]!=='boolean')throw new TypeError('Invalid '+k+' flag.');
  for(const f of vpFields)if(!Number.isFinite(s[f.id])||s[f.id]<f.min||s[f.id]>f.max)throw new RangeError('Invalid '+f.id+' input.');

 }
 for(const k of ['linked','asd','distLinked'])if(typeof s[k]!=='boolean')throw new TypeError('Invalid '+k+' flag.');
}
// The local abdominal pressure and catheter head use the same signed
// displacement. At 100% gradient these two terms cancel in total drive.
export function vpBoundary(s,t){
 const c=s.angle===90?0:Math.cos(s.angle*Math.PI/180);
 const z=s.pelvis?s.depth0*c+s.depth90*t:0;
 const baseHeight=s.refSpan*t;
 const restICP=s.icp0+(s.icp90-s.icp0)*t;
 const published=usesRegression(s);
 const refIAP=published?(.31*s.bmi-5.5)*HG:s.iap0+(s.iap90-s.iap0)*t;
 const bmiDelta=s.bmiOn&&!published?(s.bmi-25)*.31*HG:0;
 const restUpper=refIAP+bmiDelta;
 const siteDelta=z*s.transmission/100;
 const strain=s.vals?s.effort/100:0;
 const strainICP=strain*s.icpRise,strainIAP=strain*s.iapRise;
 const proximal=restICP+strainICP,distal=restUpper+siteDelta+strainIAP;
 const height=baseHeight+z;
 // h is a signed projection. The rigid chord has the same length for ±depth0,
 // even if no posture in the 0–90° sweep projects that entire length vertically.
 const tipSpan=s.pelvis?Math.hypot(s.refSpan+s.depth90,s.depth0):s.refSpan;
 return {baseHeight,siteDrop:z,restICP,refIAP,bmiDelta,restUpper,siteDelta,strainICP,strainIAP,strain,strainDrive:strainICP-strainIAP,
  proximal:s.probe?.key==='prox'?s.probe.x:proximal,distal:s.probe?.key==='dist'?s.probe.x:distal,
  height:s.probe?.key==='height'?s.probe.x:height,tipSpan,spanInvalid:s.probe?.key!=='height'&&tipSpan>s.len+1e-9};
}
// Cohort means are read-only comparators. They never enter a pressure calculation.
// Return all quantities in cmH2O, with posture defined explicitly at each endpoint.
export function iapPostures(s){
 const pair=[0,90].map(angle=>vpBoundary({...s,vp:true,angle,vals:false,probe:undefined},angle/90));
 return {upper:pair.map(m=>m.restUpper),tip:pair.map(m=>m.distal),bladder:[1.8*HG,20*HG]};
}
// Forward sagittal flexion rotates the head-mounted unit, not the trunk.
// The linear blend between the two chosen positions is a scenario assumption.
export function neckAngle(s){
 if(s.device==='none'||!s.retro)return 0;
 if(s.angle===90)return s.erectFlex;
 return s.pillow+(s.erectFlex-s.pillow)*(s.angle/90);
}
function heartbeat(s){
 if(!s.pulse)return 0;
 const cycles=s.time*s.bpm/60;
 // Preserve the specified baseline at exact half-cycle crossings.
 return Number.isInteger(2*cycles)?0:s.pp/2*Math.sin(2*Math.PI*cycles);
}
export function simulate(s){
 validate(s);
 s=effectiveSetup(s);
 const length=s.len/100, diameter=s.dia/1000, viscosity=s.mu/1000;
 const rSI=128*viscosity*length/(Math.PI*diameter**4);
 const tube=rSI*1e-6/(60*PA_CM);
 const custom=s.asd&&s.asdMode==='custom';
 const intrinsic=custom?s.asdR:0,opening=custom?s.asdOpen:0,closing=custom?s.asdClose:0;
 const bare=tube+s.extra,total=bare+intrinsic;
 // Invalid resistance is an input/model error, never a closed-valve result.
 if(!Number.isFinite(total)||total<=0)throw new RangeError('Total resistance must be finite and positive.');
 const tilt=Math.sin(s.angle*Math.PI/180);
 const vp=s.vp?vpBoundary(s,tilt):null;
 const height=vp?vp.height:s.probe?.key==='height'?s.probe.x:s.linked?s.span*tilt:s.height;
 const meanICP=vp?vp.restICP+vp.strainICP:s.prox;
 const pulsation=heartbeat(s);
 const proximal=s.probe?.key==='prox'?s.probe.x:meanICP+pulsation;
 // Huang et al. [6] give a sine projection on 0..180 degrees, with no
 // incremental load on negative inclinations. Keep the baseline G0 separate.
 const flexion=neckAngle(s),valveAngle=s.angle+s.offset+flexion;
 const verticalAngle=valveAngle-90;
 const projection=s.device==='none'?0:Math.sin(Math.max(0,Math.min(valveAngle,180-valveAngle))*Math.PI/180);
 const spring=profile(s).spring;
 // A 40 cmH2O full-scale load opposed by a constant preload. Use the
 // complement form to retain small upright settings at exactly 90 degrees.
 const gravity=spring?Math.max(0,s.g90-40*(1-projection)):s.g0+(s.g90-s.g0)*projection;
 // A freely chosen closing gap follows the same fractional activation.
 const weight=spring?(s.g90?gravity/s.g90:projection):projection;
 const distal=vp?vp.distal:s.probe?.key==='dist'?s.probe.x:s.distLinked?s.dist+(s.dist90-s.dist)*tilt:s.dist;
 const threshold=s.open+gravity;
 const gradient=proximal-distal,head=gradient+height;
 const net=snap(head-threshold);
 const free=Math.max(0,net)/bare,series=Math.max(0,net)/total;
 // Idealised diaphragm, downstream of fixed DP and the extra resistance. At positive flow the
 // inlet pressure must be >= external pressure. No fitted device constants.
 const f=s.position/100,distance=f*s.len;
 const dropFraction=s.asd&&s.independentDrop?s.dropShare/100:f;
 const drop=dropFraction*height;
 const beforeASD=s.asd&&s.gravityAfter?s.open:threshold;
 const upstream=s.extra+f*tube+intrinsic;
 const margin=snap(proximal+drop-beforeASD-s.tissue);
 // A pressure relay acts on the static margin, with the hold threshold
 // subtracted only from the regulating branch. Never subtract it again from D.
 const available=snap(margin-closing);
 let prior=custom&&s.asdPrior;
 const midMargin=meanICP+drop-beforeASD-s.tissue;
 if(custom&&s.pulse&&s.pp>0&&s.probe?.key!=='prox'){
  const rising=Math.cos(2*Math.PI*s.time*s.bpm/60)>=0;
  prior=pulseHistory(s,midMargin,rising);
 }
 const gateOpen=!s.asd||(available>0&&(prior||snap(margin-opening)>0));
 const flow=!gateOpen?0:!s.asd||upstream===0?series:Math.min(series,available/upstream);
 // A positive, unused drive at zero flow does not identify the individual
 // drops across closed valves. Keep that residual out of the flowing loss.
 const asdLoss=s.asd&&flow>0?Math.max(0,snap(net-flow*total)):0;
 const unallocated=flow===0?Math.max(net,0):0;
 const singular=s.asd&&upstream===0;
 const spanInvalid=vp?vp.spanInvalid:s.linked&&s.span>s.len+1e-9;
 // In linked mode the selected drop share projects the same fraction of
 // the chord at every angle. In manual mode only vertical bounds are known.
 const extent=s.probe?.key==='height'?Math.abs(height):vp?vp.tipSpan:s.linked?s.span:Math.abs(height);
 const segmentInvalid=!!(s.asd&&s.independentDrop&&(dropFraction*extent>distance+1e-9||
   (1-dropFraction)*extent>s.len-distance+1e-9));
 const velocity=flow/6e7/(Math.PI*(diameter/2)**2);
 const re=1000*velocity*diameter/viscosity;
 return {...vp,custom,opening,closing,available,gateOpen,prior,intrinsic,bare,series,passageLoss:flow*intrinsic,meanICP,pulsation,flexion,verticalAngle,proximal,tube,total,gradient,head,threshold,net,flow,hour:60*flow,tubeLoss:tube*flow,
 valveLoss:s.extra*flow,re,velocity,dropFraction,beforeASD,segmentInvalid,height,gravity,free,drop,distance,upstream,margin,asdLoss,
 valveAngle,projection,weight,distal,unallocated,singular,spanInvalid,
 impossible:spanInvalid||segmentInvalid||Math.abs(height)>s.len+1e-9};
}
// Scale estimates only. Do not add them to pressure losses or filter the beat.
export function flowScales(s,m){
 const d=s.dia/1000,mu=s.mu/1000,rho=1000;
 const omega=2*Math.PI*(s.pulse?s.bpm:0)/60,tau=rho*d*d/(32*mu);
 return {dynamicHead:.5*rho*m.velocity**2/PA_CM,
  ...(m.re>0&&m.re<2000?{entryLength:.05*m.re*d*100}:{}),
  ...(s.pulse?{womersley:d/2*Math.sqrt(omega*rho/mu),inertiaRatio:omega*tau,inertiaMs:1000*tau}:{})};
}
// Periodic relay history. Only a cycle entirely inside the dead band
// needs the user-supplied history. Equality at opening requires a crossing.
function pulseHistory(s,mean,rising){
 const opens=snap(mean+s.pp/2-s.asdOpen)>0;
 const closes=snap(mean-s.pp/2-s.asdClose)<=0;
 return opens&&closes?!rising:opens?true:closes?false:s.asdPrior;
}
// Over a beat the entire varying inlet pressure appears once in D and M.
// For x = A sin u the through-flow is piecewise affine in x. Split a
// monotone half-wave at drive, diaphragm and branch crossings, then integrate
// sin u exactly. Count both halves by dividing the half-wave integral by π.
export function beatSummary(s){
 const m=simulate(s);
 const centre=s.pulse?simulate({...s,pulse:false}):m;
 const A=s.pulse?s.pp/2:0;
 const fixed={flowMean:centre.flow,flowMin:centre.flow,flowMax:centre.flow,atMean:centre.flow,
   icpMin:centre.meanICP-A,icpMax:centre.meanICP+A,peakRe:centre.re};
 if(A===0)return fixed;
 const {total:R,upstream:U,net:D,available:M}=centre;
 const width=centre.opening-centre.closing;
 const branches=[true,false].map(rising=>centre.custom&&pulseHistory(s,centre.margin,rising)?0:width);
 const cuts=[-Math.PI/2,Math.PI/2];
 const split=x=>{if(x>-A&&x<A)cuts.push(Math.asin(x/A))};
 split(-D);
 if(s.asd){
  split(-M);split(width-M);
  if(R>U)split((D*U-M*R)/(R-U));
 }
 cuts.sort((a,b)=>a-b);
 let mean=0;
 for(let j=1;j<cuts.length;j++){
  const a=cuts[j-1],b=cuts[j],mid=(a+b)/2,half=(b-a)/2;
  if(half<=0)continue;
  const x=A*Math.sin(mid);
  const weight=s.asd?branches.filter(gap=>M+x>gap).length/2:1;
  if(D+x<=0||!weight)continue;
  const limited=s.asd&&U>0&&(M+x)*R<(D+x)*U;
  const avg=x*(Math.sin(half)/half);
  mean+=weight*2*half*Math.max(0,(limited?(M+avg)/U:(D+avg)/R))/Math.PI;
 }
 const probe=x=>simulate({...s,asdPrior:centre.custom?pulseHistory(s,centre.margin,true):false,probe:{key:'prox',x}});
 const hi=probe(fixed.icpMax),lo=probe(fixed.icpMin);
 return {...fixed,flowMin:lo.flow,flowMax:hi.flow,peakRe:hi.re,flowMean:Math.max(lo.flow,Math.min(hi.flow,mean))};
}
export const plots=[
 ['angle','Angle','Body angle',0,90],
 ['prox','Pressure','Proximal pressure',0,20],
 ['height','Height','Hydrostatic height',-10,60],
 ['position','ASD position','ASD position from inlet',0,100],
 ['angle','Opening pressure vs angle','Body angle',0,90,'threshold'],
 ['dia','Diameter','Internal diameter',.6,1.6],
 ['len','Length','Catheter length',20,140],
 ['dist','Distal pressure','Distal pressure',-5,20],
 ['open','Fixed DP','Fixed DP valve',0,20],
 ['mu','Viscosity','Fluid viscosity',.5,1.5],
 ['g0','Supine opening','Supine opening',0,30],
 ['g90','Upright opening','Upright opening',0,30],
 ['tissue','External pressure','External pressure',0,15],
 ['extra','Open-valve resistance','Open-valve resistance',0,10],
 ['dia','Resistance vs diameter','Internal diameter',.6,1.6,'total'],
 ['len','Resistance vs length','Catheter length',20,140,'total'],
 ['offset','Implant angle','Implant angle',-90,90],
 ['angle','Distal pressure vs angle','Body angle',0,90,'distal'],
 ['angle','ICP vs angle','Body angle',0,90,'proximal'],
 ['bmi','BMI','BMI',18,40],
 ['effort','Valsalva strain','Valsalva strain',0,100],
 ['depth90','Pelvic offset','Erect pelvic offset',0,40],
 ['angle','Pressure head vs angle','Body angle',0,90,'head'],
 ['time','ICP vs time','Time',0,2,'proximal'],
 ['time','Flow vs time','Time',0,2],
 ['flexion','Opening vs neck flexion','Neck flexion',0,90,'threshold'],
 ['offset','Opening vs implant angle','Implant angle',-90,90,'threshold'],
 ['bmi','Tip IAP vs BMI','BMI',18,40,'distal']
].map(([key,short,label,from,to,y='flow'])=>({id:key+':'+y,key,short,label,from,to,y,field:key==='flexion'?{id:key,label,unit:'°',min:0,max:90}:parameters.find(f=>f.id===key)}));
export function axisValue(s,p){
 if(p.key==='flexion')return neckAngle(s);
 if(p.key==='time')return s.pulse?s.time:0;
 if(p.key==='prox')return simulate(s).proximal;
 if(p.key==='effort')return s.vp&&s.vals?s.effort:0;
 if(p.key==='height')return simulate(s).height;
 if(p.key==='dist')return simulate(s).distal;
 return s[p.key]??vpDefaults[p.key]
}
export function sweepState(s,p,x){
 if(s.device==='none'&&unitAxis(p.key))return effectiveSetup(s);
 if(p.key==='flexion')return s.retro?{...s,pillow:x,erectFlex:x}:s;
 if(p.key==='prox'&&s.pulse)return {...s,asdPrior:simulate(s).prior,probe:{key:'prox',x}};
 if(['height','prox','dist'].includes(p.key)&&(s.vp||x<p.field.min-1e-8||x>p.field.max+1e-8)){
  return {...s,linked:p.key==='height'?false:s.linked,probe:{key:p.key,x}};
 }
 if(p.key==='effort'&&s.vp)return {...s,vals:true,effort:Math.max(0,Math.min(100,x))};
 const v={...s,[p.key]:Math.max(p.field.min,Math.min(p.field.max,x))};
 if(p.key==='height')v.linked=false;
 if(p.key==='dist')v.distLinked=false;
 return v;
}
export function sweep(s,p,x){return simulate(sweepState(s,p,x))}
export function sample(s,plot,x){return sweep(s,plot,x)[plot.y]}
// The sign controls hydrostatic head. Geometry depends on magnitude only.
export function geometryWarning(m){
 if(m.spanInvalid&&m.baseHeight!==undefined)return 'Straight-line VP tip distance ('+display(m.tipSpan)+' cm) exceeds tube length';
 if(m.spanInvalid)return 'Upright span exceeds tube length. Linked geometry must also fit at 90°';
 if(m.segmentInvalid)return 'The selected drop to the ASD requires more tubing on one side of the diaphragm';
 if(!m.impossible)return '';
 return 'Absolute vertical tip separation exceeds tube length (outlet '+(m.height<0?'above':'below')+' inlet)';
}
export function flags(s,m){
 s=effectiveSetup(s);
 const a=[];
 if(m.custom)a.push('Custom ASD · hypothetical thresholds and inlet resistance');
 if(s.pulse)a.push('Imposed cardiac ICP wave. Instantaneous quasi-steady flow');
 if(s.retro)a.push('Head-mounted unit. Flexion changes orientation only');
 if(m.valveAngle>180)a.push('Beyond inverted horizontal. Assumed zero added gravity load');
 if(s.vp&&m.strain>0)a.push('Valsalva snapshot only. No sustained volume estimate');
 if(usesRegression(s))a.push('Sahuquillo intraoperative regression used as upper IAP at every tilt. No fitted posture term');
 else if(s.vp&&s.bmiOn&&s.bmi!==25)a.push('Illustrative BMI sensitivity, extrapolated across posture');
 if(m.impossible)a.push(geometryWarning(m));
 if(m.re>=2000)a.push('Re ≥ 2,000. Laminar flow may fail');
 if(m.singular)a.push('Zero upstream resistance. Equality closes the ideal ASD');
 if(m.unallocated>0)a.push('Closed ASD. Static pressure split unknown');
 if(s.g90<s.g0)a.push('Hypothetical inverse gravity response');
 return a;
}
