// Canonical pressure unit: conventional cmH2O. Flow unit: mL/min.
// Geometry: cm of uniform tubing and mm of internal diameter. Viscosity in mPa s.
export const PA_CM=98.0665, PA_HG=133.322387415, HG=PA_HG/PA_CM;
export const base={prox:10,dist:0,height:0,open:5,len:60,dia:1.2,mu:.7,extra:0,grav:0};
export const cases=[
 {title:'Catheter diameter',subtitle:'1.20 mm vs 1.00 mm',states:[base,{...base,dia:1}]},
 {title:'Flat vs upright',subtitle:'0 vs 50 cm height, with a 0/20 unit',states:[base,{...base,height:50,grav:20}]},
 {title:'Gravitational compensation',subtitle:'50 cm height, with and without 20 cmH₂O',states:[{...base,height:50},{...base,height:50,grav:20}]},
 {title:'Opening threshold',subtitle:'At the threshold vs 1 cmH₂O above',states:[{...base,prox:5},{...base,prox:6}]},
 {title:'Catheter length',subtitle:'60 cm vs 120 cm of tubing',states:[base,{...base,len:120}]},
 {title:'Added valve resistance',subtitle:'Ideal valve vs an extra 1 cmH₂O·min/mL',states:[base,{...base,extra:1}]}
];
export const fields = [
 ['prox','Proximal pressure','P',-20,40,.1,'Inlet pressure at the proximal tip. Use the same pressure reference as the distal tip.'],
 ['dist','Distal pressure','P',-15,35,.1,'Outlet compartment pressure at the distal tip. Raising it opposes forward flow.'],
 ['height','Hydrostatic height','cm',-30,80,1,'Vertical drop from inlet to outlet. Positive when the distal tip is lower. Enter the actual vertical separation, not the tube length.'],
 ['open','Valve opening pressure','P',0,35,.1,'Fixed differential-pressure threshold. An optional gravitational contribution can be added separately below.'],
 ['len','Catheter length','cm',10,160,1,'Total length of the uniform tube. Doubling the length doubles tube resistance.'],
 ['dia','Internal diameter','mm',.5,2,.01,'The lumen diameter, not the outer diameter. Tube resistance varies as the inverse fourth power of this value.'],
 ['mu','Fluid viscosity','mPa·s',.5,2,.01,'Dynamic viscosity. Bloomfield et al. reported 0.7–1.0 mPa·s at 37 °C under their test conditions.'],
 ['grav','Gravitational threshold','P',0,50,.1,'Additional pressure opposing flow at the chosen orientation. Set manually and independently of height. Enter zero for an inactive unit.'],
 ['extra','Open-valve resistance','R',0,40,.01,'Additional linear resistance in series, excluding the tubing. Zero models a pure threshold valve. No device measurement is assumed.']
].map(([id,label,unit,min,max,step,help])=>({id,label,unit,min,max,step,help}));
export function simulate(s){
 const length=s.len/100, diameter=s.dia/1000, viscosity=s.mu/1000;
 const rSI=128*viscosity*length/(Math.PI*diameter**4);
 const tube=rSI*1e-6/(60*PA_CM);
 const total=tube+s.extra;
 const gradient=s.prox-s.dist;
 const head=gradient+s.height;
 const threshold=s.open+s.grav;
 const net=Math.abs(head-threshold)<1e-10 ? 0 : head-threshold;
 const flow=Math.max(0,net)/total;
 const velocity=flow/6e7/(Math.PI*(diameter/2)**2);
 const re=1000*velocity*diameter/viscosity;
 return {tube,total,gradient,head,threshold,net,flow,hour:60*flow,tubeLoss:tube*flow,
 valveLoss:s.extra*flow,re,velocity, impossible:Math.abs(s.height)>s.len+1e-9};
}
export const plots=[
 ['prox','Pressure','Proximal pressure',0,20],
 ['height','Height','Hydrostatic height',-10,60],
 ['dia','Diameter','Internal diameter',.6,1.6],
 ['len','Length','Catheter length',20,140],
 ['dist','Distal pressure','Distal pressure',-5,20],
 ['open','Opening pressure','Valve opening pressure',0,20],
 ['mu','Viscosity','Fluid viscosity',.5,1.5],
 ['grav','Gravitational threshold','Gravitational threshold',0,30],
 ['extra','Open-valve resistance','Open-valve resistance',0,10],
 ['dia','Resistance vs diameter','Internal diameter',.6,1.6,'total'],
 ['len','Resistance vs length','Catheter length',20,140,'total']
].map(([key,short,label,from,to,y='flow'])=>({key,short,label,from,to,y,field:fields.find(f=>f.id===key)}));
export function sample(s,plot,x) { return simulate({...s,[plot.key]:x})[plot.y]; }
