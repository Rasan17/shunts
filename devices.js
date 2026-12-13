import {termButton} from './terms.js';
import {base,devices,profile,simulate,release} from './model.js';

// Original plots of a few source anchors. All source comparisons retain
// their original units. No imported artwork, curve fitting or live requests.
const docs='https://www.miethke.com/fileadmin/user_upload/';
const adjustable=docs+'user_upload/Downloads/Verstellbare_Ventile/';
const fixed=docs+'user_upload/Downloads/nicht_verstellbare_Ventile/';
const legacy=fixed+'SA/V00415-11_GBA_30_11_1120_FG_Web.pdf#page=17';
export const instructions={
 paedi:legacy,sa:legacy,sa2:fixed+'SA_2.0/IFU_34_DE_EN_FR_ES_PT_IT_V04_WEB.pdf#page=16',
 prosa:adjustable+'proSA/IFU_38_DE_EN_FR_ES_V09_WEB.pdf',
 blue:adjustable+'M.blue/IFU_11_DE_EN_FR_ES_PT_IT_V04_WEB.pdf#page=26'
};
const paper='https://jair.repo.nii.ac.jp/record/2001821/files/MDK1678-zenbunps.pdf';
const angleExamples={
 sa2:{open:5,g90:25,values:[5,11,17.5,23,27,29,30],url:docs+'csm_Sa2.0_Brochure_Eng.pdf#page=4',page:'SA 2.0 brochure, p. 4'},
 prosa:{open:0,g90:20,values:[0,0,0,8,15,19,20],url:adjustable+'proSA/csm_proSA_pressure_level_recommendation.pdf#page=2',page:'proSA pressure levels, p. 2'},
 blue:{open:5,g90:20,values:[5,5,5,14,20,24,25],url:adjustable+'M.blue/M.blue_Brochure_EN.pdf#page=15',page:'M.blue brochure, p. 15'}
};
// Kimura et al., Table 1. Means only. Rows correspond to applied total
// pressures 10,20,30,40 and columns to 0,30,60,90 degrees.
const means={
 sa:[[2,0,0,0],[4.2,1,.1,0],[7.1,4,1.9,1.2],[9.7,6.7,4.7,3.9]],
 prosa:[[3.8,.7,.1,0],[7.4,2.4,.8,.4],[10.5,4.5,2.4,1.7],[13.2,6.7,4.4,3.5]]
};
const title=k=>devices[k].name;
const deg='Unit inclination (°)';
const pressure='Opening pressure (cmH₂O)';
const delta='Applied pressure (cmH₂O)';
const axis='Flow (mL/min)';
const illustrative='Approximate brochure values';
const measured='Measured means';
const tag=p=>p+' cmH₂O';
function grid(n,h){return Array.from({length:n},(_,i)=>i*h)}
function calculate(study){
 const points=study.points.map(([x,lo,hi=lo])=>({x,lo,hi,y:study.at(x)}));
 return {...study,points};
}
export function brochure(k){
 const e=angleExamples[k];
 const params={...base,device:k,g90:e.g90,open:e.open};
 return calculate({x:deg,y:pressure,xmax:90,ticks:grid(7,15),label:illustrative,url:e.url,source:e.page,
  name:title(k)+' · DP '+e.open+' + gravity '+tag(e.g90),
  text:'Fixed reference example with aligned axes. Dots are approximate readings of the manufacturer’s illustration. Intermediate readings have limited precision. The line uses the simulator’s '+(devices[k].spring?'estimated spring law.':'ideal sine law.'),
  at:x=>simulate({...params,angle:x}).threshold,
  points:e.values.map((v,i)=>[15*i,v])});
}
// Compare the threshold-plus-series-loss assumption with IFU ratings.
// This is an isolated vertical accessory. Only M.blue includes its fixed DP.
export function referenceFlow(s){
 const d=profile(s);
 if(!d.ref)throw RangeError('Choose a named profile for the reference-flow check.');
 const rating=s.g90+(d.dp?s.open:0);
 const range=d.ref===5;
 return calculate({x:'Flow (mL/h)',y:'Valve pressure (cmH₂O)',xmax:25,ticks:grid(6,5),
  label:range?'IFU rating and approximate rise':'IFU nominal rating',url:instructions[s.device],source:d.name+' instructions for use',
  name:d.name+' · vertical '+tag(rating)+' · R = '+Number(s.extra.toFixed(5))+' cmH₂O·min/mL',
  text:(d.dp?'Includes integrated fixed DP. The M.blue rating is specified at 20 mL/h. No 5 mL/h value is inferred.':
   'Excludes separate fixed DP. Rated at 5 mL/h. The manual describes about 1–2 cmH₂O more at 20 mL/h. The bar shows this approximate rise, not a confidence interval.')+
   ' The line treats the rating as a zero-flow threshold and assigns all entered open-valve resistance to this unit. Change it under Pressures & tube. Tube and diaphragm losses are excluded. The comparison never changes the simulation.',
  at:x=>rating+s.extra*x/60,
  points:range?[[5,rating],[20,rating+1,rating+2]]:[[20,rating]]});
}
export function experiment(k,mode,fixed){
 const across=mode==='pressure';
 const angles=[0,30,60,90],heads=[10,20,30,40];
 if(!Object.hasOwn(means,k)||!['pressure','tilt'].includes(mode)||!(across?angles:heads).includes(fixed))throw RangeError('Unknown bench condition.');
 const setting={...base,device:k,g90:20,open:0};
 const R=60/21.5;
 return calculate({x:across?delta:deg,y:axis,xmax:across?40:90,ticks:across?grid(5,10):grid(7,15),
  label:measured,url:paper,source:'Kimura et al. [22], Table 1',
  name:title(k)+' · gravity 20 cmH₂O · '+(across?fixed+'°':tag(fixed)+' applied'),
  text:'Static rig, gravity unit alone. Dots are published means. The line uses Q = max(0, ΔP − G) / R. ΔP already includes height. We approximate rig resistance by the control at 60 cmH₂O (60 / 21.5 ≈ 2.79 cmH₂O·min/mL). This assumes a zero intercept and no additional valve loss. The differences include rig and valve effects. No motion, patient prediction or fitting to valve results.',
  at:x=>Math.max(0,(across?x:fixed)-simulate({...setting,angle:across?fixed:x}).gravity)/R,
  points:(across?heads:angles).map((x,i)=>[x,across?means[k][i][angles.indexOf(fixed)]:means[k][heads.indexOf(fixed)][i]])});
}
const num=v=>Number(v.toFixed(3)).toString().replace('-','−');
const option=(k,v)=>'<option value="'+k+'">'+v+'</option>';
const link=(url,name)=>{
 const a=document.createElement('a');
 a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=name;
 return a.outerHTML;
};
function chart(c,narrow){
 const W=narrow?330:540,H=218,L=36,B=176,T=14,R=W-17;
 const X=x=>L+x/c.xmax*(R-L);
 const samples=grid(181,c.xmax/180).map(x=>[x,c.at(x)]);
 const top=Math.max(...samples.map(a=>a[1]),...c.points.map(a=>a.hi),.2);
 const step=[.05,.1,.25,.5,1,2,3,4,5,6,8,10,12,15,20].find(x=>x*5>=top)||Math.ceil(top/5);
 const Y=y=>B-y/(step*5)*(B-T);
 const label=(x,y,txt,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+txt+'</text>';
 const ticks=grid(6,step).map(y=>'<path stroke="#dbe5ed" d="M'+L+' '+Y(y)+'H'+R+'"/>'+label(L-7,Y(y)+4,num(y),'end')).join('');
 const line=samples.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(3)+' '+Y(y).toFixed(3)).join('');
 return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+c.name+'. '+c.y+' vs '+c.x+'. See the data table below." fill="#455b73" font-size="12">'+ticks+
  c.ticks.map(x=>label(X(x),B+18,x)).join('')+label((L+R)/2,H-2,c.x)+
  '<path fill="none" stroke="#007f80" stroke-width="2.5" stroke-linejoin="round" d="'+line+'"/>'+
  c.points.map(p=>{
   const x=X(p.x),y=Y(p.lo),h=Y(p.hi);
   const desc=p.x+' · '+p.lo+(p.hi!==p.lo?'–'+p.hi:'')+' / model '+num(p.y);
   return '<g stroke="#7342c2" stroke-width="2" fill="white"><title>'+desc+'</title>'+
    (p.hi===p.lo?'<circle cx="'+x+'" cy="'+y+'" r="4.3"/>':'<path d="M'+x+' '+y+'V'+h+'m-5 0h10M'+(x-5)+' '+y+'h10" fill="none" stroke-width="3"/>')+'</g>';
  }).join('')+'</svg>';
}
export function comparisonCSV(c){
 const data=[[c.x,'Model · '+c.y,c.label+' · lower or single',c.label+' · upper or single','Source','Reference setup','URL','Method','Release']];
 c.points.forEach(p=>data.push([p.x,p.y,p.lo,p.hi,c.source,c.name,c.url,c.text,release]));
 return '\ufeff'+data.map(r=>r.map(v=>typeof v==='number'?v:'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
export function mountBench(host,download){
 host.innerHTML='<div class="row"><h2>Published device comparisons</h2><button class="textbtn" id="saveCheck">Data CSV</button></div>'+
  '<div class="study-controls"><label>Compare<select id="benchMode">'+option('angle','Opening vs angle')+option('flow','Valve pressure vs flow')+option('tilt','Bench flow vs angle')+option('pressure','Bench flow vs pressure')+'</select></label>'+
  '<label id="studyDevice">Reference device<select id="benchDevice"></select></label>'+
  '<label id="fixedStudy"><span></span><select id="condition"></select></label></div>'+
  '<div class="study-name" id="benchTitle"></div><div id="benchLegend"></div><div id="studyChart"></div>'+
  '<div id="benchNoteText" class="hint"></div><details><summary>Values and differences</summary><div id="studyRows"></div></details>'+
  '<details><summary>Manufacturer documents</summary><p class="hint">Pressure units follow the source figures. The profiles describe nominal settings. Supply and labelling may vary by edition and region.</p><div id="manuals"></div></details>';
 const el=id=>host.querySelector('#'+id),mode=el('benchMode'),sel=el('benchDevice'),condition=el('condition');
 el('manuals').innerHTML=Object.entries(instructions).filter(([k])=>k!=='paedi').map(([k,url])=>link(url,(k==='sa'?'paediSHUNTASSISTANT / ':'')+title(k))).join('');
 let s=base,letter='A',study,last;
 function render(force=false){
  const m=mode.value;
  const token=[m,sel.value,condition.value,host.clientWidth<485,...(m==='flow'?[letter,s.device,s.g90,s.open,s.extra]:[])].join('|');
  if(!force&&token===last)return;
  last=token;
  const useState=m==='flow'&&profile(s).ref;
  const k=useState?s.device:sel.value;
  el('studyDevice').hidden=!!useState;
  study=m==='angle'?brochure(k):m==='flow'?referenceFlow(useState?s:{...base,extra:s.extra,device:k,g90:k==='paedi'?10:20}):experiment(k,m,+condition.value);
  const c=study;
  el('benchTitle').textContent=(useState?'From '+letter+' · ':m==='flow'?'Example using R from '+letter+' · ':'Reference only · ')+c.name;
  el('benchLegend').innerHTML='<span>Model</span><span>'+c.label+'</span>';
  const info=axis=>termButton(axis.split(' (')[0],axis.split('(')[1].slice(0,-1));
  el('studyChart').innerHTML='<b>'+c.y+info(c.y)+'</b>'+chart(c,host.clientWidth<485);
  el('benchNoteText').innerHTML=c.text+' '+link(c.url,c.source);
  const diff=p=>num(p.y-p.lo);
  el('studyRows').innerHTML='<table><thead><tr><th>'+c.x+info(c.x)+'</th><th>Model'+termButton('Model')+'</th><th>Source'+termButton('Source')+'</th><th>Model − source'+termButton('Model − source')+'</th></tr></thead><tbody>'+
   c.points.map(p=>'<tr><td>'+p.x+'</td><td>'+num(p.y)+'</td><td>'+p.lo+(p.hi===p.lo?'':'–'+p.hi)+'</td><td>'+(p.hi===p.lo?diff(p):num(p.y-p.hi)+' to '+diff(p))+'</td></tr>').join('')+'</tbody></table><p class="hint">All outputs in '+c.y.split('(')[1].slice(0,-1)+'. '+(m==='angle'?'Differences from the sketch are approximate.':'')+'</p>';
 }
 function options(prefer){
  const m=mode.value;
  const keys=m==='angle'?Object.keys(angleExamples):m==='flow'?Object.keys(instructions):Object.keys(means);
  sel.innerHTML=keys.map(k=>option(k,title(k))).join('');
  sel.value=keys.includes(prefer)?prefer:keys[0];
  el('fixedStudy').hidden=['angle','flow'].includes(m);
  el('fixedStudy').querySelector('span').textContent=m==='tilt'?'Applied pressure':'Inclination';
  condition.innerHTML=(m==='tilt'?[10,20,30,40]:[0,30,60,90]).map(x=>option(x,m==='tilt'?tag(x):x+'°')).join('');
  condition.value=m==='tilt'?'20':'90';
  render(true);
 }
 mode.onchange=()=>options(sel.value);
 condition.onchange=sel.onchange=()=>render(true);
 el('saveCheck').onclick=()=>download(comparisonCSV(study),'text/csv;charset=utf-8','ShuntLab-'+mode.value+'-reference.csv');
 new ResizeObserver(()=>{if(study&&host.clientWidth)render()}).observe(host);
 return {choose(device){
  mode.value=device==='sa'?'tilt':device==='paedi'?'flow':'angle';
  options(device);
 },refresh(state,active){
  s=state;letter=active?'B':'A';
  if(!study)options('sa2');else render();
 }};
}
