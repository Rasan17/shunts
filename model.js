// Pressures in conventional cmH2O. Geometry in cm (length) and mm (ID).
export const PA_CM=98.0665, PA_HG=133.322387415, HG=PA_HG/PA_CM;
export const base={prox:10,dist:0,height:0,span:50,linked:true,angle:0,open:5,g0:0,g90:20,
 len:60,dia:1.2,mu:.7,extra:0,asd:false,position:20,tissue:5};
const upright={...base,angle:90};
export const cases=[
 {title:'Catheter diameter',subtitle:'1.20 mm vs 1.00 mm',states:[base,{...base,dia:1}]},
 {title:'Flat vs upright',subtitle:'0° vs 90° with a 0/20 gravity unit',states:[base,upright]},
 {title:'Gravitational compensation',subtitle:'Upright with 0 vs 20 cmH₂O added',states:[{...upright,g90:0},upright]},
 {title:'Opening threshold',subtitle:'At the threshold vs 1 cmH₂O above',states:[{...base,prox:5},{...base,prox:6}]},
 {title:'Catheter length',subtitle:'60 cm vs 120 cm of tubing',states:[base,{...base,len:120}]},
 {title:'Added valve resistance',subtitle:'Ideal valve vs an extra 1 cmH₂O·min/mL',states:[base,{...base,extra:1}]},
 {title:'Intermediate tilt',subtitle:'30° vs 60° with a 5/25 valve',states:[{...base,angle:30,open:0,g0:5,g90:25},{...base,angle:60,open:0,g0:5,g90:25}]},
 {title:'Anti-siphon position',subtitle:'Upright at 20% vs 80% along the tube',states:[{...upright,asd:true},{...upright,asd:true,position:80}]},
 {title:'With and without ASD',subtitle:'Upright with the device at 80% in B',states:[upright,{...upright,asd:true,position:80}]}
];
export const fields = [
 ['prox','Proximal pressure','P',-20,40,.1,'Inlet pressure at the proximal tip. Use the same pressure reference as the distal tip.'],
 ['dist','Distal pressure','P',-15,35,.1,'Outlet compartment pressure at the distal tip. Raising it opposes forward flow.'],
 ['span','Upright height','cm',0,80,1,'Vertical drop between tips at 90°. When linked, the current drop is this height multiplied by the sine of the body angle.'],
 ['height','Manual height','cm',-30,80,1,'Signed vertical drop between tips at the current angle. A lower outlet gives a positive drop. In manual mode tilt affects the valve only.'],
 ['angle','Body angle','°',0,90,1,'Tilt from horizontal. Supine is 0° and standing is 90°. The gravitational valve is assumed to tilt with the body.'],
 ['open','Fixed DP valve','P',0,35,.1,'A separate differential-pressure opening threshold added at every angle. Set to zero if entering combined opening pressures below.'],
 ['g0','Supine opening','P',0,60,.1,'Opening pressure of the gravitational unit at 0°. Use zero for an ideal gravity-only accessory. A nonzero value represents a baseline threshold.'],
 ['g90','Upright opening','P',0,60,.1,'Opening pressure of the same unit at 90°. The fixed DP setting is added separately. Set both gravity values to zero to remove the unit.'],
 ['len','Catheter length','cm',10,160,1,'Total length of the uniform tube. Doubling the length doubles tube resistance.'],
 ['dia','Internal diameter','mm',.5,2,.01,'Lumen diameter. Tube resistance varies as the inverse fourth power of this value.'],
 ['mu','Fluid viscosity','mPa·s',.5,2,.01,'Dynamic viscosity. Bloomfield et al. reported 0.7–1.0 mPa·s at 37 °C under their test conditions.'],
 ['extra','Open-valve resistance','R',0,40,.01,'Linear series resistance upstream of the diaphragm, excluding tubing. Zero models a pure threshold valve.'],
 ['position','ASD position','%',0,100,1,'Distance along the tubing from inlet (0%) to outlet (100%). The same fraction of the vertical drop and tube resistance occurs before the diaphragm. The valves are upstream.'],
 ['tissue','External pressure','P',-5,25,.1,'Pressure outside the diaphragm, relative to the same reference as the tips. The example value is illustrative. This idealised device limits flow to maintain its inlet at or above this pressure.']
].map(([id,label,unit,min,max,step,help])=>({id,label,unit,min,max,step,help}));
const snap=v=>Math.abs(v)<1e-10?0:v;
export function simulate(s){
 const length=s.len/100, diameter=s.dia/1000, viscosity=s.mu/1000;
 const rSI=128*viscosity*length/(Math.PI*diameter**4);
 const tube=rSI*1e-6/(60*PA_CM);
 const total=tube+s.extra;
 const tilt=Math.sin(s.angle*Math.PI/180);
 const height=s.linked?s.span*tilt:s.height;
 const gravity=s.g0+(s.g90-s.g0)*tilt;
 const threshold=s.open+gravity;
 const gradient=s.prox-s.dist,head=gradient+height;
 const net=snap(head-threshold);
 const free=Math.max(0,net)/total;
 // Idealised diaphragm, downstream of the valves. At positive flow the
 // inlet pressure must be >= external pressure. No fitted device constants.
 const f=s.position/100,drop=f*height, distance=f*s.len;
 const upstream=s.extra+f*tube;
 const margin=snap(s.prox+drop-threshold-s.tissue);
 // At zero upstream resistance the static margin alone determines patency.
 const flow=!s.asd?free:margin<=0?0:upstream===0?free:Math.min(free,margin/upstream);
 const asdLoss=s.asd?Math.max(0,snap(net-flow*total)):0;
 const velocity=flow/6e7/(Math.PI*(diameter/2)**2);
 const re=1000*velocity*diameter/viscosity;
 return {tube,total,gradient,head,threshold,net,flow,hour:60*flow,tubeLoss:tube*flow,
 valveLoss:s.extra*flow,re,velocity,height,gravity,free,drop,distance,upstream,margin,asdLoss,
 impossible:Math.abs(height)>s.len+1e-9};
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
 ['len','Resistance vs length','Catheter length',20,140,'total']
].map(([key,short,label,from,to,y='flow'])=>({key,short,label,from,to,y,field:fields.find(f=>f.id===key)}));
export function axisValue(s,p){return p.key==='height'?simulate(s).height:s[p.key]}
export function sweep(s,p,x){
 return simulate(p.key==='height'?{...s,linked:false,height:x}:{...s,[p.key]:x});
}
export function sample(s,plot,x){return sweep(s,plot,x)[plot.y]}
