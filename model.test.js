import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {base,simulate,beatSummary,flowScales,vpFields,motionFields,neckAngle,cases,plots,sample,fields,HG,axisValue,display,flags,release,inputRange,inputValue,inputText,roundingRisk} from './model.js';
import {refs,ris} from './references.js';
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,'Expected '+b+', got '+a);
const check=(x)=>simulate({...base,...x});
test('Independent radius formulation, SI conversions and equivalent hourly rate',()=>{
 const r=0.0006, visc=0.0007,L=0.6;
 const q=Math.PI*r**4*(5*98.0665)/(8*visc*L)*6e7;
 near(check().flow,q);near(check().hour,q*60);near(check().total,1.40253102583);
 near(check().re,90.061071429);near(HG,1.35951);
});
test('At and below threshold no reverse flow, above threshold positive',()=>{
 for(const prox of [-20,0,4.9999,5])assert.equal(check({prox}).flow,0);
 near(check({prox:6}).flow,0.712996705);
 near(check({dist:5}).net,0);near(check({open:10}).flow,0);
 near(check({open:0,prox:-10,height:15,linked:false}).net,5);
});
test('Gravity acts once and sign changes are respected',()=>{
 near(check({angle:90,g90:20}).net,35);
 near(check({height:-10,linked:false}).net,-5);
 near(check({prox:25,dist:15}).flow,check().flow);
 near(check({prox:10*HG,dist:5*HG,open:2*HG}).net/HG,3);
});
test('Tube length, viscosity and fourth power of diameter',()=>{
 near(check({len:120}).tube,2*check().tube);
 near(check({mu:1.4}).flow,0.5*check().flow);
 near(check({dia:.6}).tube,16*check().tube);
 near(check({dia:1}).flow,1.71922430783);
});
test('One cmH2O min/mL extra valve resistance and dissipative pressure balance',()=>{
 let s=check({extra:1});near(s.flow,2.08113857687);near(s.tubeLoss+s.valveLoss,5);
 near(check({extra:1,open:20}).valveLoss,0);
});
test('Fixed-pressure starting values for all twenty-one comparisons',()=>{
 const numbers=[[3.564984,1.719224],[3.564984,24.954885],[39.214819,24.954885],[0,.712997],[3.564984,1.782492],[3.564984,2.081139],[14.259934,22.089181],[0,17.824918],[24.954885,17.824918],[24.954885,14.259934],[3.564984,0],[2.376656,1.146150],[2.138990,2.138990],[2.138990,0],[1.425993,0],[1.425993,0],[0,1.088772],[26.865354,25.171525],[.224029,1.608029],[1.425993,0],[0,1.281220]];
 assert.equal(cases.length,numbers.length);
 cases.forEach((c,i)=>c.states.forEach((s,j)=>near(simulate(s).flow,numbers[i][j],.000001)));
});
test('All 28 curves pass through operating points and respond to the correct input',()=>{
 assert.equal(plots.length,28);
 for(let p of plots)for(let c of cases)for(let s of c.states){
  near(sample(s,p,axisValue(s,p)),simulate(s)[p.y]);
  const x=sample(s,p,p.from),y=sample(s,p,p.to);
  assert.ok(Number.isFinite(x+y));
  if(['flow','threshold','total'].includes(p.y))assert.ok(Math.min(x,y)>=0);
  if(['effort','depth90','time','flexion'].includes(p.key))continue;
  if(['angle','position','offset'].includes(p.key))continue;
  if(p.y==='distal'?p.key==='bmi':p.y==='total'?p.key==='len':['height','prox','dia'].includes(p.key))assert.ok(y>=x);else assert.ok(y<=x);
 }
});
test('Gravity combines the selected endpoints with the fixed DP exactly once',()=>{
 for(const [angle,sin] of [[0,0],[30,.5],[45,Math.SQRT1_2],[60,Math.sqrt(3)/2],[90,1]]){
  const m=check({angle});
  near(m.height,50*sin);near(m.threshold,5+20*sin);near(m.net,5+30*sin);
  near(check({angle,g0:5,g90:25,open:0}).flow,m.flow);
  near(check({angle,g0:4,g90:4}).threshold,9);
  near(check({angle,linked:false,height:3}).net,8-20*sin);
  near(check({angle,g90:0}).net,5+50*sin);
 }
});
test('Diaphragm location, local floor and downstream pressure agree independently',()=>{
 const s={angle:90,asd:true};
 let low=check(s),high=check({...s,position:80});
 near(low.flow,0);near(low.margin,-10);near(low.asdLoss,0);near(low.unallocated,35);
 near(high.distance,48);near(high.drop,40);near(high.margin,20);
 near(high.flow,25/1.40253102583);near(high.asdLoss,10);
 const inlet=10+40-25-high.flow*high.upstream;
 const outlet=0-10+high.flow*high.tube*.2;
 near(inlet,5);near(outlet,-5);near(inlet-outlet,high.asdLoss);
 near(check({...s,position:80,extra:1}).flow,20/(1+.8*high.tube));
 near(check({...s,position:80,tissue:-5}).flow,high.free);
 near(check({...s,position:80,asd:false,tissue:25}).flow,high.free);
 near(check({...s,position:100,tissue:0}).flow,high.free);
 near(check({asd:true,position:0,tissue:5}).flow,0);
 near(check({asd:true,position:0,tissue:4}).flow,check().flow);
 near(check({asd:true,position:0,tissue:4,extra:1}).flow,1);
});
test('The direction of the position effect is conditional, and the off state is invariant',()=>{
 for(const angle of [0,12.5,55,90]){
  for(const position of [0,5,20,50,100]){
   near(check({angle,position,tissue:20}).flow,check({angle}).flow);
  }
 }
 near(check({asd:true,angle:0,position:80,tissue:1}).flow,check().flow);
 assert.ok(check({asd:true,position:10,tissue:4}).flow>check({asd:true,position:80,tissue:4}).flow);
});
test('Axis sweeps preserve the physical meaning of height and angle',()=>{
 const s={...base,angle:30,asd:true,position:80};
 const [tilt,,height,position,threshold]=plots;
 near(axisValue(s,height),25);
 near(sample(s,height,50),check({...s,linked:false,height:50}).flow);
 near(sample(s,tilt,90),17.82491762359);
 near(sample(s,threshold,90),25);
 near(sample(s,position,20),0);
 near(sample(s,tilt,30),sample(s,height,25));
});
test('All 524,288 input corners are finite, forward only and conserve the positive pressure budget',()=>{
 for(const distLinked of [true,false])for(const linked of [true,false])for(const asd of [true,false])for(let k=0;k<2**fields.length;k++){
  const s={linked,asd,distLinked};
  fields.forEach((f,i)=>s[f.id]=k&(1<<i)?f.max:f.min);
  const m=simulate(s);
  assert.ok(m.flow>=0&&m.flow<=m.free&&m.total>0&&m.re>=0);
  assert.ok(Object.values(m).every(x=>typeof x==='boolean'||Number.isFinite(x)));
  near(m.tubeLoss+m.valveLoss+m.asdLoss+m.unallocated,Math.max(m.net,0));
  if(asd&&m.flow>0)assert.ok(m.margin>=m.flow*m.upstream-1e-10);
  assert.equal(m.impossible,Math.abs(m.height)>s.len||(s.linked&&s.span>s.len));
 }
});
test('RIS asset and clipboard have identical tagged content and verified identifiers',()=>{
 assert.equal(fs.readFileSync(new URL('./CSF-Shunt-Hydrodynamics.ris',import.meta.url),'utf8'),ris());
 const expected=['9010399 10.1136/jnnp.62.1.43','16808836 10.1186/1743-8454-3-9','22295926 10.3171/2011.11.PEDS11255','33803977 10.3390/jcm10061210','9732257 10.1159/000028659','34411787 10.1016/j.bj.2021.08.001','11305770 10.1007/s003810000415','16140336 10.1016/j.jss.2005.06.015','11014539 10.3171/jns.2000.93.4.0614','25123252 10.1007/s00701-014-2201-y'];
 expected.push('29288392 10.1007/s00701-017-3439-y','18300901 10.1227/01.NEU.0000311071.33615.E1','36098768 10.1007/s00381-022-05659-5','38487358 10.1080/01658107.2023.2281433','24575741 10.1080/02640414.2014.889845');
 expected.push('20938063 10.1088/0967-3334/31/11/008','34528096 10.1093/neuros/nyab336');
 expected.push('632857 10.3171/jns.1978.48.3.0332','35618965 10.1186/s40635-022-00452-9','32299464 10.1186/s12987-020-00189-1');
 expected.push('24052030 10.1152/japplphysiol.00711.2013','27553048 10.1007/s00701-016-2912-3');
 assert.deepEqual(refs.map(r=>r.pmid+' '+r.doi),expected);
 assert.equal(ris().match(/^TY  - JOUR/gm).length,expected.length);assert.equal(ris().match(/^ER  - /gm).length,expected.length);
 assert.equal(ris().match(/^AU  - /gm).length,114);assert.match(ris(),/Gándara/);
});
test('Standalone has inline scripts and no external asset dependencies',()=>{
 const s=fs.readFileSync(new URL('./ShuntLab-Offline.html',import.meta.url),'utf8');
 assert.doesNotMatch(s,/<script [^>]*src=|fetch\(|^import |href="(?!#|data:|https:|mailto:)|src="(?!data:)/m);
 assert.match(s,/function simulate\(s\)/);
 assert.match(s,/application\/x-research-info-systems/);
 assert.match(s,/function draw\(states/);
 assert.match(s,/function buildReading\(/);
 assert.ok(refs.every(r=>s.includes(r.doi)));
});
test('Contributor credit appears in the simulator, model notes and SVG export, independently of the study authors',()=>{
 const read=name=>fs.readFileSync(new URL('./'+name,import.meta.url),'utf8');
 const name='Dr Ganesalingam Narenthiran';
 for(const file of ['index.html','ShuntLab-Offline.html']){
  assert.ok(read(file).includes('developed with <strong class="contributor">'+name+'</strong>'));
 }
 assert.ok(read('reading.js').includes(name+'</strong> contributed to the model design'));
 assert.ok(read('plot.js').includes('Developed with '+name));
 assert.ok(!ris().includes('Narenthiran'));
});
test('The model credit carries the fixed publication date in both versions and on exported charts',()=>{
 const read=name=>fs.readFileSync(new URL('./'+name,import.meta.url),'utf8');
 for(const file of ['index.html','ShuntLab-Offline.html']){
  const page=read(file);
  assert.match(page,/<meta name="DC.date" content="2026-12-13">/);
  assert.match(page,/<time datetime="2026-12-13">[^\n]*13 December 2026<\/time>/);
 }
 assert.ok(read('reading.js').includes('#simulator .credit-details'));
 assert.ok(read('plot.js').includes("contact.querySelectorAll('a,time')"));
});
test('The published contact address is a working mail link in the browser and standalone files',()=>{
 const email='g_narenthiran@hotmail.com';
 for(const file of ['index.html','ShuntLab-Offline.html']){
  const html=fs.readFileSync(new URL('./'+file,import.meta.url),'utf8');
  assert.ok(html.includes('<a href="mailto:'+email+'"><i data-icon="mail"></i>'+email+'</a>'));
  assert.equal(html.match(/href="mailto:/g).length,1);
 }
 assert.ok(!ris().includes(email));
});

test('Validate programmatic inputs before the equations and flag linked geometry',()=>{
 for(const f of fields)for(const v of [NaN,Infinity,-Infinity,undefined,'',f.min-1,f.max+1])assert.throws(()=>check({[f.id]:v}),RangeError);
 for(const k of ['asd','distLinked','linked'])assert.throws(()=>check({[k]:0}),TypeError);
 assert.throws(()=>simulate(null),TypeError);
 assert.equal(check({len:20,angle:0}).spanInvalid,true);
 assert.equal(check({len:20,angle:0,linked:false}).impossible,false);
 assert.equal(display(-.001),'−0.0010');assert.equal(display(-1e-7),'−1.0e−7');
});
test('Absolute outlet endpoints interpolate exactly once and are independent of signed height',()=>{
 for(const angle of [0,15,30,45,75,90]){
  const k=Math.sin(angle*Math.PI/180);
  const s={...base,angle,distLinked:true,dist:-5,dist90:25};
  near(simulate(s).distal,-5+30*k);
  near(simulate(s).net,10);
  near(check({...s,linked:false,height:-10}).net,-50*k);
  near(sample(s,plots[7],2),check({...s,dist:2,distLinked:false}).flow);
  near(sample(s,plots[17],angle),-5+30*k);
 }
});
test('Only gravity follows the offset. Test both sides of vertical, baseline and Huang example',()=>{
 for(const [angle,offset,load] of [[0,30,10],[60,30,20],[90,30,10*Math.sqrt(3)],[90,90,0],[0,-45,0],[30,-60,0]]){
  const m=check({angle,offset,g0:3,g90:23,distLinked:true});
  near(m.gravity,3+load);near(m.threshold,8+load);
  near(m.height,check({angle}).height);near(m.distal,check({angle,distLinked:true}).distal)
 }
 near(check({offset:10}).threshold,8.47296355334);
 near(check({offset:30}).threshold,15);
 near(check({len:90}).tube/HG,1.54746676284);near(check({len:90,dia:1}).tube/HG,3.20882707943)
});
test('Zero upstream resistance has explicit switching and no inferred closed pressure split',()=>{
 const s={...base,g90:0,angle:90,asd:true,position:0};
 const m=simulate(s);
 assert.equal(m.singular,true);near(m.flow,0);near(m.unallocated,55);near(m.asdLoss,0);
 near(check({...s,position:1}).flow,35.64983524717761);
 near(check({...s,prox:10.01}).flow,39.22194873894482);
 near(check({...s,prox:10+5e-11}).flow,0);
});
async function withChart(run){
 const els=new Map();
 const get=k=>{if(!els.has(k))els.set(k,{innerHTML:'',clientWidth:720,clientHeight:300,addEventListener(){},replaceChildren(){},setAttribute(n,v){this[n]=v},querySelectorAll(){return []}});return els.get(k)};
 globalThis.document={querySelector:get};
 try{
  await run(await import('./plot.js?test='+chartInstance++),get);
 }finally{delete globalThis.document}
}
let chartInstance=0;
test('Charts guard missing geometry, preserve operating points, split jumps and carry warnings',()=>withChart(({draw,curveRows,imageString},get)=>{
  assert.equal(curveRows(),null);assert.equal(imageString(),null);
  const s={...base,g90:0,angle:90,asd:true,position:0};
  const pair=[s,{...s,asd:false}];
  for(const d of [HG,1]){
   draw(pair,1,d===HG?'mmHg':'cmH₂O',d,[true,true]);
   const rows=curveRows().slice(1),current=rows.find(r=>r[0]===10/d);
   assert.ok(current);assert.equal(current[1],0);near(current[2],39.21481877189538);
   assert.ok(rows.some(r=>r[3]===2));assert.ok(rows.every(r=>r[4]===1));
   assert.match(imageString(),/Gap at the ideal ASD switch/);
  }
  draw(pair,3,'cmH₂O',1,[true,true]);
  assert.ok(curveRows().slice(1).some(r=>r[3]===2),'Position sweep splits at inlet');
  const extreme={...base,angle:90,len:10,span:80,dia:2,mu:.5,g90:0,open:0,prox:40,dist:-15};
  draw([extreme,base],0,'cmH₂O',1,[true,true]);
  assert.match(imageString(),/Laminar flow may fail/);assert.match(imageString(),/span exceeds/);
  assert.ok(curveRows().slice(1).some(r=>r[5].includes('Laminar')));
  for(const c of cases)for(const d of [HG,1])for(const [index,p] of plots.entries()){
   const pair=c.states;
   assert.ok(draw(pair,index,d===1?'cmH₂O':'mmHg',d,[true,true]));
   const rows=curveRows().slice(1);
   assert.doesNotMatch(imageString(),/Infinity|NaN|undefined/);
   assert.ok(rows.every(r=>r.slice(0,5).every(Number.isFinite)));
   for(let i=0;i<2;i++){
    const s=pair[i];
    if(!s.asd&&['position','tissue'].includes(p.key))continue;
    const x=axisValue(s,p)/(['P','R'].includes(p.field.unit)?d:1);
    const row=rows.find(r=>r[0]===x);assert.ok(row);
    near(row[i+1],simulate(s)[p.y]/(p.y==='flow'?1:d));
   }
  }
  // M=2.5, D=5, f=0.25 and extra R=1 give the cap crossing at tube R=2.
  const nonlinear={...base,tissue:2.5,extra:1,asd:true,position:25};
  draw([nonlinear,base],5,'cmH₂O',1,[true,true]);
  const crossing=1.2*(simulate(nonlinear).tube/2)**.25;
  assert.ok(curveRows().slice(1).some(r=>Math.abs(r[0]-crossing)<1e-10));
  // Two transitions within a 0.375° cell and a zero-resistance diaphragm.
  const narrow={...base,angle:0,span:0,asd:true,position:0,prox:30-1e-6,offset:30.15};
  draw([narrow,base],0,'cmH₂O',1,[true,true]);
  assert.ok(curveRows().some(r=>r[3]===3));
  get('#graph').clientWidth=0;
  assert.equal(draw(pair,1,'mmHg',HG,[true,true]),false);
  assert.equal(curveRows(),null);assert.equal(imageString(),null);
  assert.equal(get('#svg').innerHTML,'');
  get('#graph').clientWidth=720;
  assert.ok(draw(pair,1,'mmHg',HG,[true,true]));
  assert.match(imageString(),/mmHg/);
}));
test('Each scenario declares its own unique plot match and control pane',()=>{
 const original=[5,0,0,1,6,1,0,3,0,0,4,14,17,19,0,24,4,4,27,19,1];
 assert.equal(new Set(plots.map(p=>p.id)).size,plots.length);
 cases.forEach((c,i)=>{
  assert.equal(c.plot,plots[original[i]].id);
  assert.equal(c.pane,[0,4,5,9,11].includes(i)?'fluid':'devices');
 });
});
test('The threshold annotation uses the valve angle while height uses body tilt',()=>{
 const text=fs.readFileSync(new URL('./reading.js',import.meta.url),'utf8');
 assert.ok(text.includes('P<sub>fixed DP</sub> + G(α)'));
 assert.ok(text.includes('h = h₉₀ sin θ'));
 const m=check({angle:0,offset:30});
 near(m.threshold,15);near(m.height,0);
});
test('Absolute tip separation is symmetric and height remains signed in chart and exports',()=>withChart(({draw,curveRows,imageString})=>{
 for(const sign of [-1,1]){
  const s={...base,height:sign*30,len:20,linked:false};
  const m=simulate(s);
  near(m.net,5+sign*30);
  assert.match(flags(s,m)[0],/Absolute vertical tip separation exceeds tube length/);
  assert.match(flags(s,m)[0],sign<0?/above inlet/:/below inlet/);
  for(const h of [0,19.99,20])assert.equal(check({...s,height:sign*h}).impossible,false);
  assert.ok(draw([s,base],2,'cmH₂O',1,[true,true]));
  assert.equal(curveRows().find(r=>r[0]===s.height)[5],flags(s,m).join(' | '));
  assert.ok(imageString().includes(flags(s,m)[0]));
 }
 const extremes=[-30,80].map(height=>({...base,height,linked:false}));
 assert.ok(draw(extremes,2,'cmH₂O',1,[true,true]));
 const rows=curveRows();
 assert.equal(rows[1][0],-30);assert.equal(rows.at(-1)[0],80);
 assert.match(flags(base,check({span:70,len:60,angle:0}))[0],/Upright span/);
}));
test('Nonpositive, tiny and invalid tick requests always give a finite, positive step',()=>withChart(({nice})=>{
 for(const x of [0,-1,-Infinity,Infinity,NaN,Number.MIN_VALUE,1e-13,.1,1.3,12,Number.MAX_VALUE]){
  const step=nice(x);
  assert.ok(Number.isFinite(step)&&step>0);
  if(Number.isFinite(x)&&x>0)assert.ok(step>=x*(1-1e-12));
 }
 assert.equal(nice(2.1),2.5);
}));
test('Collapsed axes stay in range, unavailable plots clear both exports and redraw recovers',()=>withChart(({draw,curveRows,imageString},get)=>{
 const original=plots[1],pair=[base,base],visible=[true,true];
 const render=(d=1)=>draw(pair,1,d===1?'cmH₂O':'mmHg',d,visible);
 try{
  for(const d of [1,HG])for(const delta of [0,1e-12]){
   plots[1]={...original,from:10,to:10+delta};
   assert.ok(render(d));
   const rows=curveRows().slice(1);
   near(rows[0][0],original.field.min/d);near(rows.at(-1)[0],original.field.max/d);
   assert.ok(rows.every(row=>row.slice(0,5).every(Number.isFinite)));
   assert.match(get('#graphNote').textContent,/full control range/);
   assert.doesNotMatch(imageString(),/NaN|Infinity|undefined/);
  }
  for(const [min,max] of [[10,10],[11,10],[10,10+1e-12],[NaN,10],[10,Infinity]]){
   plots[1]={...original,field:{...original.field,min,max}};
   assert.equal(render(),false);
   assert.equal(curveRows(),null);assert.equal(imageString(),null);
   assert.equal(get('#svg').innerHTML,'');
   assert.match(get('#graphNote').textContent,/no usable range/);
  }
  assert.equal(draw(pair,plots.length,'cmH₂O',1,visible),false);
  assert.equal(curveRows(),null);assert.equal(imageString(),null);
 }finally{plots[1]=original}
 assert.ok(render());assert.ok(curveRows().length>240);
 assert.ok(imageString().includes(release));
}));
test('Converted fields accept full precision, including exact endpoints, and only the outward hundredth',()=>{
 for(const f of fields){
  const k=['P','R'].includes(f.unit)?HG:1;
  const {min,max,lo,hi}=inputRange(f,k);
  assert.ok(min<=lo&&hi<=max&&lo-min<.01&&max-hi<.01);
  for(const [x,expected] of [[lo,f.min],[hi,f.max],[min,f.min],[max,f.max]]){
   assert.deepEqual(inputValue(f,k,x),{value:expected,limited:x<lo||x>hi});
  }
  for(const x of [NaN,Infinity,-Infinity,min-.0001,max+.0001])assert.equal(inputValue(f,k,x),null);
  assert.equal(inputValue(f,1,f.max+.0001),null);
  assert.equal(inputValue(f,1,f.min-.0001),null);
  for(const x of [lo+.0001,hi-.0001]){
   const r=inputValue(f,k,x);assert.equal(r.value,x*k);assert.equal(r.limited,false);
  }
 }
 const f=fields.find(f=>f.id==='prox');
 assert.equal(inputValue(f,HG,29.42).value,29.42*HG);
 assert.equal(inputValue(f,HG,29.4223).value,29.4223*HG);
 assert.deepEqual(inputValue(f,HG,29.43),{value:40,limited:true});
 assert.equal(inputValue(f,HG,29.44),null);
 assert.deepEqual(inputValue(f,HG,-14.72),{value:-20,limited:true});
 assert.equal(inputValue(f,HG,-14.73),null);
});
test('A zero-length tube is rejected and a positive local margin cannot create net drive',()=>{
 assert.throws(()=>check({len:0,extra:0}),/Invalid len/);
 for(const dist of [5,10]){
  for(const position of [0,50,100]){
   const m=check({asd:true,dist,position,tissue:0});
   assert.ok(m.margin>0&&m.net<=0);assert.equal(m.flow,0);assert.equal(m.free,0);
   assert.ok(m.total>0&&Number.isFinite(m.total));
  }
 }
});
test('Angle sweep resolves net, ASD closure and cap crossings inside a restricted angular range',()=>withChart(({draw,curveRows,imageString})=>{
 const p=plots[0],angle=u=>Math.asin(u)*180/Math.PI;
 const pair=[{...base,angle:45,prox:5-30*.43},{...base,angle:55,asd:true,position:20,tissue:-4}];
 try{
  plots[0]={...p,from:15,to:75};
  for(const d of [1,HG]){
   assert.ok(draw(pair,0,d===1?'cmH₂O':'mmHg',d,[true,true]));
   const rows=curveRows().slice(1);
   assert.equal(rows[0][0],15);assert.equal(rows.at(-1)[0],75);
   // D_A = 30(sin θ − 0.43), M_B = 9 − 10 sin θ, M_B − 0.2 D_B = 8 − 16 sin θ.
   for(const u of [.43,.9,.5])assert.ok(rows.some(r=>Math.abs(r[0]-angle(u))<1e-7));
   assert.ok(rows.every(r=>r.slice(0,5).every(Number.isFinite)));
   assert.doesNotMatch(imageString(),/NaN|Infinity|undefined/);
  }
  const root=33.1267,radians=Math.PI/180;
  const shifted={...base,angle:45,offset:30,prox:5-50*Math.sin(root*radians)+20*Math.sin((root+30)*radians)};
  assert.ok(draw([shifted,pair[1]],0,'cmH₂O',1,[true,true]));
  assert.ok(curveRows().slice(1).some(r=>Math.abs(r[0]-root)<1e-7));
 }finally{plots[0]=p}
}));
test('Two inline SVG exports use disjoint IDs and resolve every fill locally without changing the live graph',()=>withChart(({draw,imageString},get)=>{
 assert.ok(draw(cases[0].states,0,'cmH₂O',1,[true,true]));
 const before=get('#svg').innerHTML;
 const seen=new Set();
 for(let i=0;i<2;i++){
  const svg=imageString();
  const ids=Array.from(svg.matchAll(/\bid="([^"]+)"/g),m=>m[1]);
  const refs=Array.from(svg.matchAll(/url\(#([^)]+)\)/g),m=>m[1]);
  assert.equal(ids.length,3);assert.equal(refs.length,2);
  for(const id of ids){assert.ok(!seen.has(id));seen.add(id)}
  for(const ref of refs)assert.ok(ids.includes(ref));
  assert.doesNotMatch(svg,/id="(?:area[01]|crosshair)"|url\(#area/);
 }
 assert.equal(get('#svg').innerHTML,before);
 assert.ok(before.includes('id="crosshair"'));
}));
test('The hosted page, imported modules and standalone download identify the same release',()=>{
 const read=name=>fs.readFileSync(new URL('./'+name,import.meta.url),'utf8');
 const page=read('index.html'),version=release.split(' ')[1];
 assert.ok(page.includes('href="ShuntLab-Offline.html?v='+version+'"'));
 assert.ok(page.includes('src="app.js?v='+version+'"'));
 const {imports}=JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1]);
 for(const name of ['model','icons','terms','references','plot','reading','course','trends','devices','asd']){
  const path='./'+name+'.js';
  assert.equal(imports[path],path+'?v='+version);
 }
 const html=read('ShuntLab-Offline.html');
 assert.ok(html.includes("const release='"+release+"';"));
 assert.doesNotMatch(html,/type="importmap"|fetch\(/);
});
test('Huang Fig. 6 sign convention, direction labels and exported axes agree',()=>withChart(({draw,imageString,curveRows})=>{
 const anterior={...base,offset:10},posterior={...base,offset:-10};
 near(simulate(anterior).threshold,8.47296355334);
 near(simulate(posterior).threshold,5);
 near(check({offset:30}).threshold,15);
 near(check({offset:30,angle:60}).threshold,25);
 near(check({offset:-30,angle:60}).threshold,15);
 const desc=fields.find(f=>f.id==='offset').help;
 assert.match(desc,/Positive means anterior.*negative means posterior/);
 assert.ok(draw([anterior,posterior],plots.findIndex(p=>p.key==='offset'),'cmH₂O',1,[true,true]));
 const svg=imageString(),row=curveRows()[1];
 assert.match(svg,/\+10° anterior/);assert.match(svg,/-10° posterior/);
 assert.match(row[8],/\+10° anterior/);assert.match(row[9],/-10° posterior/);
}));
test('The 20 cmH₂O linked endpoint is optional and example 10 retains its explicit 15 cmH₂O',()=>{
 assert.equal(base.distLinked,false);assert.equal(base.dist90,20);
 near(check({angle:90}).distal,0);
 near(check({angle:30,distLinked:true}).distal,10);
 near(check({angle:90,distLinked:true}).distal,20);
 near(check({angle:90,distLinked:true,dist:5}).distal,20);
 near(check({angle:90,distLinked:true}).flow,10.694950574153);
 const b=cases[9].states[1];assert.equal(b.dist90,15);near(simulate(b).flow,14.2599341,1e-6);
 near(simulate({...b,angle:30}).distal,7.5);
 near(14.7*HG,20,.02);near(20*HG,27.2,.02);
});
test('Kajimoto group means reproduce pre-valve pressures, independent of valve and flow',()=>{
 for(const [icp,hp,iap,pp] of [[4.6,3.3,5.7,2.2],[-14.2,42.9,14.7,14]]){
  const given={prox:icp*HG,dist:iap*HG,distLinked:false,linked:false,height:hp*HG};
  const m=check(given);
  near(m.head/HG,pp);near(m.net,m.head-m.threshold);
  const closed=check({...given,open:35,asd:true});
  near(closed.head/HG,pp);near(closed.flow,0);
  if(hp===42.9){
   assert.equal(Math.round(100*m.head/(hp*HG)),33);
   assert.equal(Math.round(100*(1-m.head/(hp*HG))),67);
  }
 }
 const notes=fs.readFileSync(new URL('./reading.js',import.meta.url),'utf8');
 assert.ok(notes.includes('−14.2 + 42.9 − 14.7 = 14.0 mmHg'));
 assert.ok(notes.includes('no percentage reduction in flow'));
});
test('The upright span is checked in linked mode even with level tips',()=>{
 const s={...base,span:50,len:45,angle:0};
 const m=simulate(s);
 near(m.height,0);assert.ok(m.spanInvalid);
 assert.match(flags(s,m)[0],/90°/);
 assert.equal(simulate({...s,linked:false,height:0}).impossible,false);
 assert.equal(simulate({...s,len:50}).impossible,false);
});

const inlet={...base,asd:true,position:0,angle:90,g90:0};
test('Exact field values preserve the ideal inlet switch in both units',()=>{
 const f=fields.find(f=>f.id==='prox');
 for(const prox of [10,10.00001]){
  const s={...inlet,prox};
  assert.equal(inputText(f,1,prox),String(prox));
  for(const k of [1,HG]){
   const text=inputText(f,k,prox,true);
   const restored=inputValue(f,k,Number(text)).value;
   const m=check({...s,prox:restored});
   near(m.flow,prox===10?0:39.21482590186243);
   assert.equal(m.flow>0,prox>10);
  }
 }
 assert.equal(roundingRisk(inlet,HG),true);
 assert.equal(roundingRisk({...inlet,prox:10.00001},HG),true);
 assert.equal(roundingRisk(base,HG),false);
 assert.equal(roundingRisk(inlet,1),false);
 for(const f of fields)for(const value of [f.min,f.max,f.min+.000000000005]){
  assert.equal(Number(inputText(f,1,value)),value);
 }
});
test('Swept valve flags follow both gravity axes through equality, independent of starting order',()=>withChart(({draw,curveRows,imageString})=>{
 const pair=[{...base,g0:10,g90:20},{...base,g0:25,g90:7.77}];
 for(const k of [1,HG])for(const key of ['g0','g90']){
  const p=plots.findIndex(p=>p.key===key);
  draw(pair,p,k===1?'cmH₂O':'mmHg',k,[true,true]);
  const rows=curveRows().slice(1);
  for(const [i,s] of pair.entries()){
   const bound=(key==='g0'?s.g90:s.g0)/k;
   assert.ok(rows.some(r=>r[0]===bound));
   for(const r of rows){
    const expected=key==='g0'?r[0]>bound:r[0]<bound;
    assert.equal(r[5+i].includes('Hypothetical inverse gravity response'),expected);
   }
  }
  assert.match(imageString(),key==='g0'?/supine opening exceeds/:/upright opening is below/);
 }
}));
test('Adaptively sampled lines track the two steep audit intervals before selecting the input',()=>withChart(({draw,curveRows,imageString})=>{
 for(const d of [1,HG])for(const [s,key,target,expected] of [
  [{...inlet,prox:10.01},'extra',.01,1],
  [{...inlet,position:80,prox:9.99},'position',.10,28.519868197742753]
 ]){
  const p=plots.findIndex(p=>p.key===key),factor=key==='extra'?d:1;
  draw([s,base],p,d===1?'cmH₂O':'mmHg',d,[true,true]);
  const rows=curveRows().slice(1),x=target/factor;
  const i=rows.findIndex(r=>r[0]>=x);
  const [a,l]=rows[i-1],[b,r]=rows[i];
  assert.ok(a<x&&b>=x);
  near(l+(r-l)*(x-a)/(b-a),expected,.001);
  assert.ok(rows.length<8192);
  assert.doesNotMatch(imageString(),/Sampling limit reached|Infinity|NaN/);
  for(let j=1;j<rows.length;j++){
   const [a,l]=rows[j-1],[b,r]=rows[j],mid=a+(b-a)/2;
   if(mid===a||mid===b||rows[j][3]!==rows[j-1][3])continue;
   const exact=sample(s,plots[p],mid*factor);
   assert.ok(Math.abs((l+r)/2-exact)<=.000180001+Math.abs(exact)*1e-5);
  }
 }
}));
test('A small ASD discontinuity retains its segment when resizing or hiding a series',()=>withChart(({draw,curveRows,imageString},get)=>{
 const a={...inlet,span:0,dist:4.99},b={...inlet,asd:false};
 for(const [w,h] of [[720,200],[720,300],[720,550],[310,230]])for(const d of [1,HG])for(const visible of [[true,true],[true,false],[false,true]]){
  Object.assign(get('#graph'),{clientWidth:w,clientHeight:h});
  const unit=d===1?'cmH₂O':'mmHg';
  draw([a,b],1,unit,d,visible);
  const rows=curveRows().slice(1),i=rows.findIndex(r=>r[1]>0);
  assert.ok(i>0);assert.equal(rows[i-1][3],1);assert.equal(rows[i][3],2);
  near(rows[i][1],.00712996712);
  assert.equal(rows.at(-1)[3],2);assert.ok(rows.every(r=>r[4]===1));
  assert.equal(imageString().includes('Gap at the ideal ASD switch'),visible[0]);
  // Simultaneous opening of drive and local margin is continuous.
  draw([{...a,dist:5},{...a,dist:6}],1,unit,d,visible);
  assert.ok(curveRows().slice(1).every(r=>r[3]===1&&r[4]===1));
 }
}));

test('VP local pressures and common datum agree from horizontal through standing',()=>{
 const s={...base,vp:true,pelvis:true,depth0:-4,depth90:20,len:90,asd:true,position:67};
 for(let angle=0;angle<=90;angle++){
  const w={...s,angle},m=simulate(w),t=Math.sin(angle*Math.PI/180);
  near(m.proximal,12-22*t);
  near(m.siteDrop,-4*Math.cos(angle*Math.PI/180)+20*t);
  near(m.distal,5-3*t+m.siteDrop);near(m.height,40*t+m.siteDrop);
  near(m.head,7+21*t);near(m.net,2+t);
  near(m.margin,m.proximal+.67*m.height-m.threshold-5);
  const shifted=simulate({...w,icp0:15,icp90:-7,iap0:8,iap90:5,tissue:8});
  near(m.margin,shifted.margin);near(m.flow,shifted.flow);
 }
});
test('Pelvis changes local IAP and gravity once, with independent catheter geometry',()=>{
 const s={vp:true,angle:90,pelvis:true},m=check(s);
 near(m.distal,22);near(m.height,60);near(m.net,3);
 near(check({...s,transmission:50}).net,13);
 near(check({...s,transmission:0}).net,23);
 near(check({...s,transmission:120}).net,-1);
 near(check({...s,angle:0,depth0:6}).distal,11);
 assert.equal(check({...s,angle:0,depth0:6}).spanInvalid,true);
 assert.equal(check({...s,angle:0,depth0:-6}).spanInvalid,true);
 assert.equal(check({...s,angle:0,len:59}).spanInvalid,true);
 near(check({...s,angle:0,vp:false}).flow,simulate(base).flow);
});
test('BMI changes IAP only, with a reversible reference and explicit posture assumption',()=>{
 for(const angle of [0,45,90]){
  const s={vp:true,angle,pelvis:true,bmi:35},m=check(s);
  near(m.bmiDelta/HG,3.1);
  near(m.distal-check({...s,bmiOn:false}).distal,3.1*HG);
  near(m.net,check({...s,bmi:25}).net-3.1*HG);
  near(check({...s,bmi:20}).bmiDelta,-1.55*HG);
  near(m.proximal,check({...s,bmi:40}).proximal);
 }
});
test('Valsalva scales independent increments and updates the ASD margin',()=>{
 for(const angle of [0,30,90])for(const pelvis of [true,false]){
  const s={vp:true,pelvis,angle,asd:true,position:25};
  const m=check(s);
  for(const effort of [0,25,100]){
   const v=check({...s,vals:true,effort});
   near(v.proximal,m.proximal+effort*.3);near(v.distal,m.distal+effort*.4);
   near(v.net,m.net-effort*.1);near(v.margin,m.margin+effort*.3);
   near(v.height,m.height);
   near(check({...s,vals:true,effort,icpRise:40}).net,m.net);
  }
 }
});
test('VP validation rejects missing flags, non-finite pressure and out-of-range inputs',()=>{
 for(const [key,x] of [['icp0',NaN],['icp90',-41],['depth0',Infinity],['depth90',51],['effort',101],['bmi',1],['bmiOn',0],['vals',1],['pelvis',null],['transmission',-1]]){
  assert.throws(()=>check({vp:true,[key]:x}));
 }
});
test('VP graphs preserve arbitrary local pressures, flags and mixed A/B comparisons',()=>withChart(({draw,curveRows,imageString})=>{
 const a={...base,vp:true,asd:true,angle:90,pelvis:true,icp90:45,iap90:40,bmi:35,vals:true,icpRise:110,iapRise:190,refSpan:95};
 for(const d of [1,HG])for(const [i,p] of plots.entries()){
  assert.ok(draw([a,base],i,d===1?'cmH₂O':'mmHg',d,[true,true]));
  const factor=['P','R'].includes(p.field.unit)?d:1,rows=curveRows().slice(1);
  const x=axisValue(a,p)/factor,row=rows.find(r=>r[0]===x);
  assert.ok(row,p.id);near(row[1],simulate(a)[p.y]/(p.y==='flow'?1:d));
  assert.doesNotMatch(imageString(),/NaN|undefined|Infinity/);
  assert.match(rows[0][8],/VP pelvis/);
  if(p.key==='effort'){
   assert.ok(!rows[0][5].includes('Valsalva snapshot'));assert.ok(rows.at(-1)[5].includes('Valsalva snapshot'));
  }
 }
}));

test('Chart accessibility identifies disabled VP settings and omits hidden comparisons',()=>withChart(({draw},get)=>{
 const vp={...base,vp:true};
 for(const [key,other,description] of [['effort',base,'VP pressures off'],['bmi',{...vp,bmiOn:false},'BMI adjustment off'],['depth90',vp,'an upper tip'],['tissue',base,'ASD off']]){
  const run=visible=>draw([{...vp,pelvis:true,asd:true},other],plots.findIndex(p=>p.key===key),'cmH₂O',1,visible);
  assert.ok(run([true,true]));
  assert.ok(get('#svg')['aria-label'].includes(' with '+description));
  assert.ok(run([true,false]));
  assert.ok(!get('#svg')['aria-label'].includes(' with '+description));
 }
}));

test('Fixed implant plus retromastoid flexion preserves head and trunk references',()=>{
 const s={...base,offset:10,retro:true,pillow:20,erectFlex:40,vp:true,pelvis:true};
 for(const [angle,f,b] of [[0,20,-60],[45,30,-5],[90,40,50]]){
  const m=simulate({...s,angle}),fixed=simulate({...s,angle,retro:false});
  near(m.flexion,f);near(m.verticalAngle,b);near(m.valveAngle,90+b);
  near(m.gravity,20*Math.cos(b*Math.PI/180));near(fixed.verticalAngle,angle-80);
  for(const key of ['proximal','distal','height','total','drop'])near(m[key],fixed[key]);
 }
 const m=check({angle:90,retro:true,erectFlex:30,offset:-30});
 near(m.verticalAngle,0);near(m.threshold,25);
 near(check({angle:90,retro:true,offset:90,erectFlex:90}).gravity,0);
 near(check({angle:0,retro:true,offset:-35,pillow:30}).gravity,0);
});
test('Wave is superimposed once on mean VP pressure including strain, or on a bench inlet',()=>{
 for(const vp of [false,true]){
  const s={...base,vp,vals:true,effort:50,angle:45,pelvis:true,bmi:32,asd:true,position:75,retro:true};
  const m=simulate(s);
  for(const [time,x] of [[0,0],[.2,2],[.4,0],[.6,-2],[.8,0],[1,2],[2,0]]){
   const a=simulate({...s,pulse:true,time});
   near(a.pulsation,x);near(a.proximal,m.proximal+x);near(a.meanICP,m.proximal);
   near(a.net,m.net+x);near(a.margin,m.margin+x);
   for(const key of ['threshold','distal','height','upstream','gravity'])near(a[key],m[key]);
  }
 }
});
test('Analytic rectification, constant flow branches and frequency invariance',()=>{
 const R=simulate(base).total;
 for(const bpm of [30,61.5,75,200])for(const time of [0,.33,1.25,2]){
  const a={...base,pulse:true,prox:5,pp:4,bpm,time};
  const stats=beatSummary(a);
  near(stats.flowMean,2/(Math.PI*R));near(stats.flowMax,2/R);near(stats.flowMin,0);
  near(stats.atMean,0);near(stats.icpMin,3);near(stats.icpMax,7);
  near(beatSummary({...a,prox:10}).flowMean,5/R);near(beatSummary({...a,prox:2}).flowMean,0);
  near(beatSummary({...a,pp:0}).flowMean,0);
  near(beatSummary({...a,asd:true,prox:10,position:0,tissue:5}).flowMean,(2.5+2/Math.PI)/R);
 }
});
test('Beat averages agree with independent time sampling, including diaphragm branch changes',()=>{
 const N=65536;
 for(const change of [{},{asd:true,angle:90,gravityAfter:true,independentDrop:true,dropShare:11},{asd:true,position:100,tissue:2},{asd:true,position:36,tissue:2,extra:1},
   {asd:true,position:0,tissue:4.4},{vp:true,pelvis:true,asd:true,position:73,tissue:3,angle:37,retro:true},
   {vp:true,vals:true,effort:12,asd:true,tissue:1,position:15,angle:90,retro:true,offset:19}]){
  const s={...base,...change,pulse:true,pp:18.3};
  const m=simulate({...s,pulse:false}),b=beatSummary(s);
  let sum=0;
  for(let j=0;j<N;j++){
   const d=s.pp/2*Math.cos(2*Math.PI*(j+.5)/N);
   const q=Math.max(0,(m.net+d)/m.total),p=m.margin+d;
   sum+=!s.asd?q:p<=0?0:m.upstream===0?q:Math.min(q,p/m.upstream);
  }
  // For a monotone half-wave the full-cycle midpoint grid has absolute
  // error bounded by the flow range / N, even across a diaphragm jump.
  near(b.flowMean,sum/N,m.singular?b.flowMax/N+1e-8:1e-7);
  assert.ok(b.flowMin<=b.flowMean&&b.flowMean<=b.flowMax);
 }
});
test('New controls reject nonfinite and out-of-range entries and ignore inactive controls',()=>{
 for(const f of motionFields)for(const value of [NaN,undefined,Infinity,f.min-1,f.max+1]){
  assert.throws(()=>check({pulse:true,retro:true,[f.id]:value}),RangeError);
  near(check({[f.id]:value}).flow,simulate(base).flow);
 }
 for(const k of ['pulse','retro'])assert.throws(()=>check({[k]:1}),TypeError);
});
test('Time curves include each extremum and break at singular ASD switches',()=>withChart(({draw,curveRows,imageString})=>{
 const a={...base,pulse:true,bpm:127,pp:6,time:.17,asd:true,position:0,tissue:5};
 for(const d of [HG,1])for(const index of [23,24]){
  assert.ok(draw([a,base],index,d===1?'cmH₂O':'mmHg',d,[true,true]));
  const rows=curveRows().slice(1);
  for(let i=0;i<17;i++){
   const row=rows.find(r=>Math.abs(r[0]-i*15/a.bpm)<1e-12);
   assert.ok(row);near(row[1],index===23?(10+3*Math.sin(Math.PI*i/2))/d:simulate({...a,time:row[0]}).flow);
  }
  if(index===24)assert.ok(new Set(rows.map(r=>r[3])).size>=8);
  assert.match(rows[0][8],/127 bpm/);assert.doesNotMatch(imageString(),/NaN|undefined|Infinity/);
 }
}));
test('Head, pulse and VP plots retain selected values including arbitrary pressure sweeps',()=>withChart(({draw,curveRows,imageString})=>{
 const a={...base,pulse:true,bpm:67.2,time:.6,pp:18,vp:true,pelvis:true,angle:65,offset:7.35,retro:true,pillow:15,erectFlex:47,asd:true};
 for(const d of [HG,1])for(const [i,p] of plots.entries()){
  assert.ok(draw([a,base],i,d===1?'cmH₂O':'mmHg',d,[true,true]));
  const rows=curveRows().slice(1),x=axisValue(a,p)/(['P','R'].includes(p.field.unit)?d:1);
  const row=rows.find(r=>r[0]===x);assert.ok(row,p.id);
  near(row[1],simulate(a)[p.y]/(p.y==='flow'?1:d));assert.match(rows[0][8],/retromastoid/);
  if(i===4)near(Math.max(...rows.map(r=>r[1])),25/d);
  assert.doesNotMatch(imageString(),/NaN|undefined|Infinity/);
 }
 const a2={...base,pulse:true,prox:40,time:.2,pp:30};
 near(sample(a2,plots[1],30),25/simulate(base).total);
 near(sample(a2,plots[1],55),50/simulate(base).total);
}));
import {solveCourse,courseDefaults,limits,resting,setTotals} from './course.js';
const runTrend=(s={},t=30)=>solveCourse({...base,...s},t);
test('Neutral totals, offsets and linked closing endpoints apply exactly once',()=>{
 for(const [angle,w] of [[0,0],[30,.5],[90,1]]){
  const r=runTrend({angle,splitClose:true});
  near(r.lim.opening,5+20*w);near(r.lim.closing,3+20*w);
 }
 const s=runTrend({retro:true,pillow:20,offset:10,splitClose:true,parallelClose:false,close90:19});
 near(s.lim.opening,15);near(s.lim.closing,11);
 near(runTrend({angle:90,retro:true,erectFlex:30,splitClose:true}).lim.closing,3+10*Math.sqrt(3));
 const totals=setTotals(base,2,22);near(totals.open,2);near(totals.g0,0);near(totals.g90,20);
 assert.throws(()=>setTotals(base,2,70));
});
test('CSF storage alone predicts 9.90 mL at 30 min and inverse compliance scaling',()=>{
 for(const compliance of [.3,1,3,10]){
  const r=runTrend({nativeOn:false,shuntOn:false,compliance});
  near(r.last.volume,129.9);near(r.last.p,10+9.9/compliance);
  near(r.at(11).volume,123.63);near(r.last.shunted,0);
 }
});
test('Native absorption follows the one-way Davson relation and a known exponential',()=>{
 const r=runTrend({shuntOn:false,prox:18,rout:10,sinus:4,compliance:2});
 for(const z of r.samples)near(z.p,7.3+(18-7.3)*Math.exp(-z.t/20));
 const q=runTrend({shuntOn:false,prox:3,production:.5});
 near(q.at(4).p,5);near(q.at(4).absorbed,0);
 near(q.at(14).p,12.5-7.5*Math.exp(-10/15));
});
test('Hysteretic opening and closure times and open branch match analytic solutions',()=>{
 const a=runTrend({prox:4,nativeOn:false,splitClose:true}),R=a.m.total;
 assert.equal(a.events.length,1);near(a.events[0].t,1/.33);
 near(a.at(2).p,4.66);near(a.at(2).flow,0);
 const eq=3+.33*R;
 near(a.at(10).p,eq+(5-eq)*Math.exp(-(10-1/.33)/R));
 const b=runTrend({splitClose:true,sinus:0,rout:5});
 const k=1/5+1/R,peq=(.33+3/R)/k,t=Math.log((10-peq)/(3-peq))/k;
 near(b.events[0].t,t);near(b.at(t+2).p,1.65+1.35*Math.exp(-2/5));
 assert.equal(b.last.status,'Closed');near(b.last.flow,0);
});
test('Prior state inside a closing gap. Reopening is pressure dependent',()=>{
 const s={prox:4,production:0,nativeOn:false,splitClose:true};
 near(runTrend(s).last.p,4);near(runTrend({...s,priorOpen:true}).last.p,3+Math.exp(-30/simulate(base).total));
 near(runTrend({...s,prox:2,priorOpen:true}).last.p,2);near(runTrend({...s,prox:10}).start.flow,7/simulate(base).total);
});
test('No history gap recovers steady flow at the starting pressure even with VP or ASD',()=>{
 for(const angle of [0,30,90])for(const vp of [false,true])for(const asd of [false,true])for(const position of [0,10,55,100]){
  const s={...base,angle,vp,asd,position,pelvis:true,extra:.1,prox:20};
  near(runTrend(s).start.flow,simulate(s).flow);
  const r=runTrend({...s,vals:true,pulse:true,retro:true,pillow:0,erectFlex:0});
  near(r.P0,simulate(s).proximal);near(r.start.flow,simulate(s).flow);
 }
});
test('Finite compartment stops at depletion. A singular ASD reports a balancing average',()=>{
 const r=runTrend({angle:90,volume:.2});
 assert.ok(r.end>0&&r.end<1&&r.stopped);near(r.last.volume,0);near(r.at(30).volume,0);
 const q=runTrend({prox:22,asd:true,position:0,tissue:5,angle:90,extra:0,nativeOn:false},90);
 near(q.last.p,30);near(q.last.flow,.33);assert.ok(q.boundary);
});
test('Reject incompatible closing pressure, invalid compliance, volume, time and production',()=>{
 for(const s of [{compliance:0},{volume:-1},{production:NaN},{rout:0},{splitClose:true,close0:6},{splitClose:true,parallelClose:false,close90:26}]){
  assert.throws(()=>runTrend(s),RangeError);
 }
 assert.throws(()=>runTrend({},Infinity));
});
test('Conservation and stability in 5000 seeded time courses with tilt, absorption and valve state',()=>{
 let seed=32121;
 const u=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
 for(let j=0;j<5000;j++){
  const s={...base,angle:u()*90,offset:180*u()-90,retro:u()>.5,pillow:90*u(),erectFlex:90*u(),
   vp:u()>.5,pelvis:u()>.5,asd:u()>.5,position:j%4===0?0:j%4===1?100:u()*100,tissue:25*u(),
   gravityAfter:u()>.5,independentDrop:u()>.5,dropShare:100*u(),
   extra:j%2?u()*3:0,g0:10*u(),g90:50*u(),open:15*u(),dia:.5+1.5*u(),len:10+150*u(),mu:.5+1.5*u(),
   initial:u()*80-30,followICP:false,shuntOn:u()>.1,nativeOn:u()>.2,splitClose:u()>.25,parallelClose:false,priorOpen:u()>.5,
   production:2*u(),volume:.1+160*u(),compliance:.01+5*u(),sinus:20*u()-5,rout:.1+50*u()};
  s.close0=u()*(s.open+s.g0);s.close90=u()*(s.open+s.g90);
  const r=runTrend(s,1+239*u());
  let last;
  for(const z of r.samples){
   assert.ok(Number.isFinite(z.p+z.volume+z.produced+z.absorbed+z.shunted+z.flow));
   assert.ok(z.volume>=0&&z.flow>=0&&z.native>=0);
   near(z.volume-r.V0,z.produced-z.absorbed-z.shunted,1e-7);
   near(z.p-r.P0,(z.volume-r.V0)/s.compliance,1e-7);
   if(last)assert.ok(z.shunted>=last.shunted-1e-7&&z.absorbed>=last.absorbed-1e-7);
   last=z;
  }
 }
});

test('Fixed venous pressure retains the unshunted drift and the piecewise Davson solution',()=>{
 const r=runTrend({vp:true,angle:90,shuntOn:false},120);
 near(r.P0,-10);near(r.sinus,5);near(r.nativeEq,9.95);
 near(r.at(30).p,-.1);near(r.at(30).absorbed,0);
 near(r.last.p,9.95-4.95*Math.exp(-(120-15/.33)/15));
 for(const z of r.samples){assert.equal(z.shunted,0);near(z.residual,0)}
});
test('Linked venous pressure uses the trunk, independent inputs and optional native outflow',()=>{
 const s={vp:true,sinusLinked:true,shuntOn:false,retro:true,offset:-32,pillow:70,erectFlex:52};
 for(let angle=0;angle<=90;angle++){
  const r=runTrend({...s,angle},240);
  near(r.sinus,7.05-22*Math.sin(angle*Math.PI/180));
  near(r.nativeEq,r.P0);near(r.last.p,r.P0);near(r.last.volume,r.V0);
  near(r.last.absorbed,79.2);near(r.last.shunted,0);near(r.maxResidual,0);
 }
 const m=runTrend({...s,sinus0:4,sinus90:-12,angle:30,production:.5,rout:8});
 near(m.sinus,-4);near(m.nativeEq,0);near(m.P0,1);near(m.last.p,Math.exp(-30/8));
 const zero=runTrend({...s,production:0,angle:90,initial:-20,followICP:false});
 assert.equal(zero.nativeEq,null);near(zero.last.p,-20);
 const off=runTrend({...s,nativeOn:false,angle:90});
 assert.equal(off.nativeEq,null);near(off.last.p,-.1);near(off.last.absorbed,0);
 for(const bad of [{sinus0:NaN},{sinus90:60.1},{sinusLinked:1}])assert.throws(()=>runTrend(bad));
});
test('Analytic cumulative flow for an open shunt and a valve opening after a delay',()=>{
 for(const delay of [false,true]){
  const r=runTrend({nativeOn:false,splitClose:true,prox:delay?4:10},240);
  const R=r.m.total,q0=(delay?2:7)/R;
  for(const z of r.samples){
   const h=Math.max(0,z.t-(delay?1/.33:0));
   const expected=.33*h+(q0-.33)*R*(-Math.expm1(-h/R));
   near(z.shunted,expected);near(z.absorbed,0);near(z.residual,0);
  }
 }
});
test('Independent numerical quadrature checks both integrated rates across branch switches',()=>{
 // Gauss integration uses only instantaneous outputs inside each sample interval.
 const nodes=[-.8611363115940526,-.3399810435848563,.3399810435848563,.8611363115940526];
 const w=[.3478548451374539,.6521451548625461,.6521451548625461,.3478548451374539];
 for(const s of [{},{splitClose:true,sinus:0,rout:5},{splitClose:true,prox:4,nativeOn:false},
  {prox:22,asd:true,position:0,tissue:5,angle:90,extra:0,nativeOn:false},
  {angle:90,position:15,tissue:0,extra:1,asd:true},{angle:90,volume:.2},
  {vp:true,sinusLinked:true,angle:45,splitClose:true,asd:true,position:80},
  {angle:90,shuntOn:false,splitClose:true,close0:10}]){
  const r=runTrend(s,30);
  let q=0,n=0,last=0;
  for(const z of r.samples){
   const half=(z.t-last)/2;
   for(let i=0;i<4;i++){
    const sample=r.at(last+half*(1+nodes[i]));
    q+=half*w[i]*sample.flow;n+=half*w[i]*sample.native;
   }
   near(z.shunted,q,2e-9);near(z.absorbed,n,2e-9);near(z.residual,0,1e-9);
   last=z.t;
  }
 }
});
test('Slow uptake, rapid transients and long runs retain a bounded residual',()=>{
 for(const s of [{compliance:50,rout:500,shuntOn:false,prox:18},
  {compliance:.01,production:5,rout:.1,initial:100,followICP:false,sinus:-40,mu:.5,dia:2,len:10},
  {vp:true,sinusLinked:true,angle:90,initial:50,followICP:false,volume:1},
  {vp:true,angle:40,asd:true,position:15,tissue:4,sinusLinked:true}]){
  const r=runTrend(s,240);
  near(r.maxResidual,0,1e-7);near(r.maxResidual,Math.max(...r.samples.map(z=>Math.abs(z.residual))));
  for(const z of r.samples)assert.equal(z.residual,z.produced-z.absorbed-z.shunted-(z.volume-r.V0));
 }
});

import {buildReading} from './reading.js';
import {createTrends,equilibriumNote} from './trends.js';

test('One document shell and one set of assets in each distribution',()=>{
 const read=name=>fs.readFileSync(new URL('./'+name,import.meta.url),'utf8');
 for(const name of ['index.html','ShuntLab-Offline.html']){
  const online=name==='index.html',page=read(name);
  // The offline bundle includes JS strings with HTML templates. Count static
  // elements only, leaving the actual script tags in place.
  const html=page.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi,'$1</script>');
  const count=(re,n)=>assert.equal((html.match(re)||[]).length,n,name+' '+re);
  assert.match(html,/^<!doctype html>\s*<html lang="en-GB">/i);
  count(/<!doctype html>/gi,1);
  for(const tag of ['html','head','body','footer']){
   count(new RegExp('<'+tag+'\\b','gi'),1);count(new RegExp('</'+tag+'>','gi'),1);
  }
  count(/<link\b[^>]*rel="icon"/gi,1);
  count(/<link\b[^>]*rel="stylesheet"/gi,+online);
  count(/<style\b/gi,+!online);
  count(/<script\b[^>]*type="importmap"/gi,+online);
  count(/<script\b[^>]*type="module"/gi,+online);
  count(/<script\b/gi,online?2:1);
  count(/<a\b[^>]*href="ShuntLab-Offline\.html[^"]*"/gi,+online);
  count(/id="strainControls"/g,1);
  const footer=html.match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert.ok(footer.includes(release));
  assert.deepEqual(footer.match(/ShuntLab \d+\.\d+\.\d+/g),[release]);
  if(online){
   const ver=release.split(' ')[1];
   assert.ok(html.includes('href="styles.css?v='+ver+'"'));
   assert.ok([...page.matchAll(/\?v=(\d+\.\d+\.\d+)/g)].every(x=>x[1]===ver));
   const imports=JSON.parse(page.match(/<script type="importmap">(.+?)<\/script>/)[1]).imports;
   for(const target of Object.keys(imports))assert.ok(read(target.slice(2)).length>0);
  }
 }
 assert.equal(typeof createTrends,'function');assert.equal(typeof solveCourse,'function');
});
test('Inline citations are in range and consistently numbered in the rendered evidence and RIS',()=>{
 const nodes={evidence:{},examples:{}},previous=globalThis.document;
 try{
  globalThis.document={getElementById:id=>nodes[id],querySelector:()=>({outerHTML:''})};
  buildReading();
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
 const [evidence,biblio]=nodes.evidence.innerHTML.split('<section class="panel" id="bibliography">');
 const text=[evidence,nodes.examples.innerHTML,fs.readFileSync(new URL('./index.html',import.meta.url),'utf8'),
    ...[...vpFields,...fields,...motionFields].map(f=>f.help)].join(' ');
 const numbers=new Set();
 for(const citation of text.matchAll(/\[(\d+(?:,\s*\d+)*)(?:,\s*(?:Fig|Table|p\.)[^\]]*)?\]/g)){
  for(const num of citation[1].split(',').map(Number))numbers.add(num);
 }
 assert.deepEqual([...numbers].sort((a,b)=>a-b),refs.map((_,i)=>i+1));
 const doi=[...ris().matchAll(/^DO  - (.+)$/gm)].map(m=>m[1]);
 for(const [i,r] of refs.entries()){
  assert.ok(biblio.includes('['+(i+1)+'] '+r.title+'</h4>'));
  assert.equal(doi[i],r.doi);
 }
 assert.match(text,/Yiangou et al\. \[14, Table 2\]/);
 assert.equal(refs[13].pmid,'38487358');assert.equal(doi[13],'10.1080/01658107.2023.2281433');
 near(29.4*HG,39.969594,1e-6);
});
test('Strain reports the signed difference before the diaphragm at fixed posture and cardiac phase',()=>{
 for(const angle of [0,37,90])for(const pelvis of [false,true])for(const pulse of [false,true]){
  const s={vp:true,angle,pelvis,pulse,bmi:32,time:.2,asd:true,position:40};
  const rest=check(s);
  for(const [effort,icpRise,iapRise,expected] of [[50,30,40,-5],[25,46,10,9],[100,40,40,0],[0,150,200,0],[100,0,40,-40]]){
   const z=check({...s,vals:true,effort,icpRise,iapRise});
   near(z.strainDrive,expected);near(z.net-rest.net,expected);
   near(z.proximal-rest.proximal,icpRise*effort/100);
   near(z.distal-rest.distal,iapRise*effort/100);
   assert.ok(z.flow>=0);if(z.net<=0)near(z.flow,0);
  }
 }
 const z=check({vp:true,vals:true,effort:50});
 near(z.net,-3);near(z.flow,0);
 const s={vp:true,asd:true,position:10,tissue:8,icpRise:20,iapRise:20};
 const a=check(s),b=check({...s,vals:true});
 near(a.flow,0);near(a.net,b.net);near(b.margin-a.margin,20);assert.ok(b.flow>0);
});
test('Rigid VP distance is independent of tilt and the sign of the supine component',()=>{
 const span=Math.sqrt(60**2+30**2);
 for(const depth0 of [-30,30])for(let angle=0;angle<=90;angle++){
  const s={vp:true,pelvis:true,refSpan:40,depth90:20,depth0,len:62,angle};
  const m=check(s);
  near(m.tipSpan,span);near(m.height,60*Math.sin(angle*Math.PI/180)+depth0*Math.cos(angle*Math.PI/180));
  assert.ok(m.impossible&&m.spanInvalid);
  assert.match(flags(s,m).join(),/Straight-line VP tip distance .67.08/);
  assert.ok(!check({...s,len:span}).impossible);
  assert.ok(!check({...s,pelvis:false}).impossible);
  assert.ok(!check({...s,probe:{key:'height',x:2}}).impossible);
 }
});
test('At opening equality the prior state and closed-branch trend determine the first segment',()=>{
 const s={prox:5,splitClose:true,close0:3,sinus:0,rout:5,priorOpen:false};
 for(const production of [0,.33,1]){
  const r=runTrend({...s,production});
  assert.equal(r.start.status,'Closed');near(r.start.flow,0);
  assert.equal(r.events.length,0);near(r.last.p,5*production+(5-5*production)*Math.exp(-6));
  const o=runTrend({...s,production,priorOpen:true});
  assert.equal(o.start.status,'Open');near(o.start.flow,2/check().total);
 }
 const rising=runTrend({...s,production:1.1});
 assert.equal(rising.start.status,'Open');near(rising.start.flow,2/check().total);
 assert.deepEqual(rising.events[0],{kind:'Opened',t:0,p:5});
 const nominal=runTrend({...s,production:.33,sinus:.05,rout:15});
 assert.equal(nominal.start.status,'Closed');near(nominal.last.p,5);
 assert.equal(runTrend({...s,priorOpen:true,prox:3}).start.status,'Closed');
});
test('Only the upstream pressure load enters the diaphragm margin, even with separate closing',()=>{
 const s={...base,asd:true,angle:90};
 const pre=simulate(s),post=check({...s,gravityAfter:true});
 near(pre.margin,-10);near(pre.flow,0);near(post.margin,10);near(post.flow,35/pre.total);
 near(post.free,pre.free);near(post.net,pre.net);near(post.upstream,pre.upstream);
 for(const gravityAfter of [true,false])for(const independentDrop of [true,false]){
  const v={...s,gravityAfter,independentDrop,dropShare:16,tissue:11,extra:.3};
  near(runTrend(v).start.flow,simulate(v).flow);
  const t=runTrend({...v,splitClose:true});
  const up=gravityAfter?3:23;
  near(t.upstreamClosing,up);
  near(t.start.flow,Math.min(37/(pre.tube+.3),Math.max(0,10+(independentDrop?8:10)-11-up)/(.3+.2*pre.tube)));
  assert.ok(t.maxResidual<1e-7);
 }
 const q=runTrend({...s,splitClose:true,parallelClose:false,close90:10,gravityAfter:true});
 near(q.upstreamClosing,0);
 near(check({...s,asd:false,gravityAfter:true}).flow,pre.free);
});
test('Separate drop models spare tubing and checks both segment lengths',()=>{
 const s={asd:true,angle:90,len:100,span:50,position:20,independentDrop:true,dropShare:35};
 const a=check(s),b=check({...s,independentDrop:false});
 near(a.drop,17.5);near(b.drop,10);near(a.upstream,b.upstream);near(a.margin-b.margin,7.5);
 assert.ok(!a.impossible);assert.ok(check({...s,dropShare:41,angle:0}).segmentInvalid);
 assert.ok(check({...s,position:80,dropShare:59}).segmentInvalid);
 assert.ok(!check({...s,position:80,dropShare:60}).segmentInvalid);
 assert.ok(!check({...s,position:0,asd:false}).impossible);
 near(check({...s,linked:false,height:-20}).drop,-7);
 for(const dropShare of [-1,101,NaN])assert.throws(()=>check({...s,dropShare}),RangeError);
 for(const key of ['independentDrop','gravityAfter'])assert.throws(()=>check({[key]:1}),TypeError);
});
test('Routing choices propagate through charts, curve data and SVG captions',()=>withChart(({draw,curveRows,imageString})=>{
 const s={...base,asd:true,angle:50,offset:25,independentDrop:true,dropShare:25,gravityAfter:true};
 const states=[s,{...s,gravityAfter:false,retro:true,pillow:5,erectFlex:35}];
 for(const axis of [0,3,7,11,16]){
  draw(states,axis,'cmH₂O',1,[true,true]);
  const rows=curveRows().slice(1);
  assert.ok(rows.length>=241);
  for(const [x,a,b] of rows){
   near(a,sample(states[0],plots[axis],x),1e-6);
   near(b,sample(states[1],plots[axis],x),1e-6);
  }
  assert.match(imageString(),/DP → ASD → G/);
 }
}));
test('Flow scale estimates are consistent with SI units and do not change the steady or beat laws',()=>{
 const s={...base,angle:90,g90:0,pulse:true,pp:0};
 const m=simulate(s),z=flowScales(s,m);
 near(z.womersley,2.009773757);near(z.inertiaMs,64.285714286);
 near(z.inertiaRatio,z.womersley**2/8);near(z.dynamicHead,1.702717132);
 near(z.entryLength,5.944030714);near(m.flow,check({...s,pulse:false}).flow);
 const w={...s,dia:2};
 near(flowScales(w,simulate(w)).inertiaRatio,1.40249672);
 assert.equal(flowScales(w,simulate(w)).entryLength,undefined);
 assert.equal(flowScales(base,simulate(base)).inertiaRatio,undefined);
 near(beatSummary({...s,pp:3}).flowMean,beatSummary({...s,pp:3,bpm:135}).flowMean);
});

test('A switch-aware independent beat check resolves even brief openings of the inlet ASD',()=>{
 // At f=0, zero added R and a horizontal gravity unit, the ASD opens
 // when ICP exceeds external pressure + fixed DP. The negative outlet
 // keeps forward drive positive throughout, isolating the diaphragm step.
 const ref={...base,asd:true,position:0,extra:0,pulse:true,pp:4,prox:10,dist:-10,bpm:75};
 for(const tissue of [2.8,3,3.000001,4.4,5,6.5,6.999999,7,7.2]){
  const s={...ref,tissue};
  const period=60/s.bpm;
  // Start at peak pressure, use symmetry and locate the switch in time.
  // Integrate actual simulator outputs on the conducting interval only.
  const cutoff=(s.tissue+s.open-s.prox)/(s.pp/2);
  const duration=period*Math.acos(Math.max(-1,Math.min(1,cutoff)))/(2*Math.PI);
  const midpoint=n=>{
   if(!duration)return 0;
   let sum=0;
   for(let j=0;j<n;j++){
    const time=period/4+duration*(j+.5)/n;
    sum+=simulate({...s,time}).flow;
   }
   return 2*duration*sum/(n*period);
  };
  const sampled=(4*midpoint(256)-midpoint(128))/3;
  const b=beatSummary(s);
  near(b.flowMean,sampled,1e-9);
  if(tissue===6.999999)assert.ok(b.flowMean>0&&duration<period/5000);
  if(tissue>=7)assert.equal(b.flowMean,0);
 }
});
test('Only a mismatched unshunted run with fixed sinus pressure offers the link control',()=>{
 const s={vp:true,angle:90,shuntOn:false};
 const note=(changes={},k=1)=>equilibriumNote(runTrend({...s,...changes}),x=>display(x/k)+(k===1?' cmH₂O':' mmHg'));
 assert.match(note(),/Starting ICP −10.00 cmH₂O.*9.95 cmH₂O.*Link sinus pressure to tilt/);
 assert.match(note({},HG),/−7.36 mmHg.*7.32 mmHg.*Link sinus pressure to tilt/);
 assert.equal(note({sinusLinked:true}),'');
 const linked=note({sinusLinked:true,sinus90:0});
 assert.match(linked,/follows body tilt/);
 assert.doesNotMatch(linked,/Link sinus pressure to tilt/);
 for(const cfg of [{nativeOn:false},{shuntOn:true},{production:0},{followICP:false,initial:9.95}])assert.equal(note(cfg),'');
});
test('Published Valsalva increments, velocity units and supporting reference are explicit',()=>{
 const read=name=>fs.readFileSync(new URL('./'+name,import.meta.url),'utf8');
 for(const name of ['index.html','ShuntLab-Offline.html','reading.js']){
  const t=read(name);
  assert.ok(t.includes('−4.2')&&t.includes('25.1')&&t.includes('+29.4 ± 13.5 mmHg'));
  assert.match(t,/rise from the seated baseline/);
 }
 const cite=refs.find(r=>r.pmid==='38487358');
 assert.deepEqual([cite.volume,cite.issue,cite.start,cite.end],[48,2,122,133]);
 assert.ok(ris().includes('SP  - 122\r\nEP  - 133\r\nDO  - '+cite.doi));
 const s=cases[2].states[0],m=simulate(s);
 const cmPerSecond=m.flow/60/(Math.PI*(s.dia/20)**2);
 near(m.velocity,cmPerSecond/100);
 assert.equal(cmPerSecond.toFixed(1),'57.8');
 assert.ok(read('reading.js').includes('0.578 m/s (57.8 cm/s)'));
 assert.ok(read('reading.js').includes('https://doi.org/10.1017/jfm.2023.99'));
});

import {devices,configure,permittedAxis,activation,controlRangeFor} from './model.js';
import {experiment,brochure,referenceFlow,comparisonCSV,instructions} from './devices.js';
test('Catalogue settings survive device changes, boundaries and converted display',()=>{
 for(const [device,d] of Object.entries(devices)){
  for(const g90 of [0,9,10,15,20,24.95,25,30,35,40,60]){
   const s=configure({...base,g90,open:7.2,g0:2,gravityAfter:true},device);
   assert.doesNotThrow(()=>roundingRisk(s,HG));
   assert.equal(s.g0,d.ref||d.absent?0:2);
   if(d.ratings)assert.ok(d.ratings.includes(s.g90));
   if(d.dp){assert.equal(s.open,5);assert.equal(s.gravityAfter,false)}
   if(d.spring)assert.equal(s.g90,Math.min(40,g90));
   near(simulate(s).threshold,s.g0+s.open);
   near(simulate({...s,angle:90}).threshold,s.g90+s.open);
   if(d.ref)assert.throws(()=>setTotals(s,1,12));
  }
 }
 for(const opt of [{device:'missing'},{device:'toString'},{device:'sa2',g90:21},{device:'sa',g90:10},{device:'paedi'},{device:'prosa',g90:40.01},{device:'blue',open:1},{device:'blue',gravityAfter:true},{device:'sa',g0:1}])assert.throws(()=>check(opt));
 for(const open of [0,5,10,15])near(check({device:'blue',open,angle:90}).threshold,open+20);
 const f=controlRangeFor({device:'prosa'},fields.find(f=>f.id==='g90'));
 assert.equal(f.max,40);assert.equal(inputValue(f,HG,29.43).value,40);
 assert.equal(inputValue(f,HG,29.44),null);
});
test('Spring onset, signed posture, retromastoid flexion and fixed-unit projection',()=>{
 const s={device:'prosa',angle:30};
 near(activation({...base,...s}),30);near(check(s).threshold,5);
 near(check({...s,device:'sa'}).threshold,15);
 near(check({...s,angle:45}).gravity,20*Math.SQRT2-20);
 near(check({...s,angle:0,retro:true,pillow:45}).gravity,20*Math.SQRT2-20);
 near(check({...s,angle:90,offset:45}).gravity,20*Math.SQRT2-20);
 near(check({...s,angle:90,offset:85}).gravity,0);
 near(check({...s,angle:20,offset:-45}).gravity,0);
 for(const device of ['prosa','blue'])for(let g90=0;g90<=40;g90++)for(let angle=0;angle<=90;angle++){
  const m=check({device,angle,g90});
  near(m.gravity,Math.max(0,40*Math.cos((90-angle)*Math.PI/180)-(40-g90)));
  assert.ok(m.weight>=0&&m.weight<=1);
 }
});
test('Profile and time course share opening, closing weight and conservation',()=>{
 for(const device of Object.keys(instructions))for(const angle of [0,30,45,90]){
  const s={...configure({...base,...courseDefaults},device),angle,splitClose:true,parallelClose:false,close0:3,close90:10,asd:true,position:50};
  const m=simulate(s),r=solveCourse(s,60);
  near(r.lim.opening,m.threshold);near(r.lim.closing,3+7*m.gravity/s.g90);
  assert.ok(r.lim.closing<=r.lim.opening);
  assert.ok(r.samples.every(z=>Math.abs(z.residual)<1e-8));
 }
});
test('Profiles only offer compatible sweeps and include exact activation knots',()=>withChart(({draw,curveRows,imageString})=>{
 const a={...base,device:'prosa',g90:17,retro:true,pillow:10,erectFlex:41,asd:true,independentDrop:true,dropShare:25};
 const b={...base,device:'blue',pulse:true,angle:43,offset:11};
 for(const states of [[a,b],[a,configure(base,'paedi')],[b,configure(base,'sa2')]])for(const d of [1,HG])for(const [i,p] of plots.entries()){
  const ok=permittedAxis(states,p.key);
  assert.equal(!!draw(states,i,d===1?'cmH₂O':'mmHg',d,[true,true]),ok);
  if(!ok){assert.equal(curveRows(),null);continue}
  const [, ...rows]=curveRows();
  assert.ok(rows.every(row=>row.slice(0,3).every(Number.isFinite)));
  if(p.key==='g90')assert.ok(rows.at(-1)[0]*d<=40+1e-9);
  if(p.key==='angle'&&p.y==='threshold'&&states[0]===a)
   assert.ok(rows.some(row=>Math.abs(row[0]-(activation(a)-10)/(1+31/90))<1e-9));
  if(p.key==='angle')assert.ok(imageString().includes(devices[states[0].device].name));
 }
}));
test('Published examples keep rating references, theoretical values and static means separate',()=>{
 near(brochure('sa2').at(30),17.5);near(brochure('prosa').at(30),0);near(brochure('blue').at(90),25);
 for(const k of Object.keys(instructions)){
  const ref=referenceFlow(configure({...base,extra:6},k));
  const [a,b]=ref.points;
  if(k==='blue'){near(a.x,20);near(a.lo,25);near(a.y,27);assert.equal(b,undefined)}
  else{near(a.x,5);near(b.x,20);near(a.y-a.lo,.5);near(b.lo-a.lo,1);near(b.hi-a.lo,2)}
  assert.ok(!/NaN|undefined|Infinity/.test(comparisonCSV(ref)));
 }
 for(const k of ['sa','prosa'])for(const [i,p] of [10,20,30,40].entries())for(const [j,x] of [0,30,60,90].entries()){
  const one=experiment(k,'tilt',p).points[j],two=experiment(k,'pressure',x).points[i];
  near(one.y,two.y);near(one.lo,two.lo);
 }
 near(experiment('prosa','tilt',20).points[1].lo,2.4);
 near(experiment('sa','pressure',60).points[1].lo,.1);
 near(experiment('prosa','tilt',20).at(30),21.5/3);
 near(experiment('sa','tilt',20).at(30),21.5/6);
 assert.throws(()=>experiment('sa2','tilt',20));
});

test('No gravitational device isolates fixed DP and preserves the hydrostatic effect',()=>{
 const s=configure({...base,offset:15,retro:true,pillow:12,erectFlex:32,gravityAfter:true},'none');
 assert.equal(devices[s.device].name,'No gravitational device');
 assert.equal(s.retro,false);assert.equal(s.gravityAfter,false);
 for(const key of ['g0','g90','offset','pillow','erectFlex'])assert.equal(s[key],0);
 for(let angle=0;angle<=90;angle++){
  const m=simulate({...s,angle});
  const h=50*Math.cos((90-angle)*Math.PI/180);
  near(m.gravity,0);near(m.threshold,5);near(m.height,h);
  near(m.flow,(5+h)/1.40253102583,1e-8);
  near(m.flow,simulate({...base,g90:0,angle}).flow);
  near(m.beforeASD,5);
 }
 near(simulate({...s,angle:90}).flow,39.2148188,.00001);
 assert.equal(roundingRisk(s,HG),false);
 assert.throws(()=>referenceFlow(s));
});
test('No unit leaves the diaphragm, imposed wave, VP pressures and tubing independent',()=>{
 for(const vp of [true,false])for(const angle of [0,38,90])for(const asd of [false,true])for(const position of [0,31,100]){
  const a={...base,offset:45,retro:true,g0:7,g90:38,gravityAfter:true,open:3,extra:.8,asd,position,angle,pulse:true,pp:8,independentDrop:true,dropShare:44,vp,pelvis:true,vals:true,effort:20,bmi:29,transmission:55,depth90:10,distLinked:true};
  const s=configure(a,'none');
  const expected={...a,g0:0,g90:0,retro:false,offset:0,gravityAfter:false};
  for(const k of ['open','extra','angle','asd','position','independentDrop','dropShare','tissue','vp','pulse','distLinked'])assert.equal(s[k],a[k]);
  const ref=simulate(expected);
  for(const v of [s,{...a,device:'none'}]){
   const m=simulate(v);
   for(const k of ['proximal','distal','threshold','height','tube','net','gravity','free','flow','margin','beforeASD','asdLoss'])near(m[k],ref[k]);
   near(beatSummary(v).flowMean,beatSummary(expected).flowMean);
  }
 }
});
test('Removing and reattaching an accessory preserves the other configuration and fixed DP edits',()=>{
 const a={...base,g0:2,g90:28,offset:17,retro:true,pillow:23,erectFlex:12,gravityAfter:true};
 const b={...a,g90:35,offset:-3};
 const offA=configure(a,'none'),offB=configure(b,'none');
 assert.equal(JSON.parse(JSON.stringify(offA)).g90,0);
 assert.deepEqual(configure({...offA,open:7},'ideal'),{...a,open:7});
 assert.deepEqual(configure({...offB},'ideal'),b);
 assert.equal(configure(offB,'sa2').g90,35);
 assert.equal(configure(offA,'blue').gravityAfter,false);
 assert.equal(configure(configure(offB,'none'),'prosa').g90,35);
 assert.equal(offA.g90,0);assert.equal(a.g90,28);
});
test('No unit has one opening and one closing pressure, including in the volume solver',()=>{
 const prev={...base,...courseDefaults,splitClose:true,parallelClose:false,close0:3,close90:23};
 const off=configure(prev,'none');
 assert.equal(off.close90,3);
 assert.equal(configure({...prev,close0:9},'none').close0,5);
 assert.deepEqual(setTotals(off,7,7),{open:7,g0:0,g90:0});
 assert.throws(()=>setTotals(off,7,8));assert.throws(()=>setTotals(off,36,36));
 for(const angle of [0,1,45,90])for(const asd of [false,true]){
  const s={...off,angle,asd,parallelClose:false,close90:23};
  const run=solveCourse(s,30),ref=solveCourse({...s,device:'ideal',close90:3},30);
  near(run.lim.opening,5);near(run.lim.closing,3);near(run.lim.c90,3);
  assert.equal(run.samples.length,ref.samples.length);
  run.samples.forEach((z,i)=>{near(z.p,ref.samples[i].p);near(z.flow,ref.samples[i].flow);near(z.residual,0,1e-8)});
 }
});
test('No-device comparisons keep an invariant line on accessory axes and identify both setups in exports',()=>withChart(({draw,curveRows,imageString})=>{
 const n=configure({...base,angle:41,retro:true,offset:13},'none'),b={...base,angle:60,retro:true};
 for(const states of [[n,b],[b,n],[n,n],[n,configure(b,'sa2')]])for(const [i,p] of plots.entries())for(const d of [1,HG]){
  const ok=permittedAxis(states,p.key);
  assert.equal(!!draw(states,i,d===1?'cmH₂O':'mmHg',d,[true,true]),ok);
  if(!ok){assert.equal(curveRows(),null);continue}
  const [,first,...rows]=curveRows();
  assert.match(first.at(states[0]===n?-2:-1),/No gravitational device/);
  assert.ok(rows.every(row=>row.slice(0,3).every(Number.isFinite)));
  if(['g0','g90','offset','flexion'].includes(p.key)){
   assert.notEqual(states[0],states[1]);
   const col=states[0]===n?1:2;
   assert.ok(rows.every(row=>row[col]===first[col]));
  }
  if(p.key==='angle'&&p.y==='flow')assert.match(imageString(),/No gravitational device/);
 }
}));

import {usesRegression,iapLabel,vpActive} from './model.js';
test('BMI method defaults, published intercept, reference values and disabling the adjustment',()=>{
 const s={...base,vp:true,bmi:29},b={...s,iapMode:'regression'};
 assert.equal(base.iapMode,'custom');
 assert.equal(iapLabel(s),'Custom baseline');
 assert.equal(iapLabel(b),'Published regression');
 near(simulate(s).distal,6.6857924);
 near(simulate(b).distal,4.7446899);
 near(simulate(b).distal/HG,3.49);
 near(simulate({...b,bmi:25}).distal/HG,2.25);
 assert.equal(simulate(b).bmiDelta,0);
 assert.equal(usesRegression({...b,bmiOn:false}),false);
 assert.equal(vpActive(b,'iap0'),false);
 assert.equal(vpActive(b,'iap90'),false);
 assert.equal(vpActive(b,'icp0'),true);
 assert.equal(vpActive({...b,bmiOn:false},'iap0'),true);
 near(simulate({...b,bmiOn:false,iap0:8}).distal,8);
 near(simulate({...b,vp:false,dist:7}).distal,7);
 near(simulate({...s,iapMode:undefined}).distal,6.6857924);
 for(const iapMode of ['wrong',null,false,0])assert.throws(()=>simulate({...s,iapMode}),/IAP method/);
});
test('Regression is independent of hidden endpoints and adds pelvic and strain terms exactly once',()=>{
 for(const angle of [0,15,30,45,89,90])for(const bmi of [15,20,25,29,38.5,55]){
  const a={...base,vp:true,bmi,angle,pelvis:true,transmission:65,depth0:-2,vals:true,effort:30,pulse:true,pp:5};
  const b={...a,iapMode:'regression',iap0:60,iap90:-20};
  const t=angle*Math.PI/180,depth=20*Math.sin(t)-2*Math.cos(t);
  const p=(bmi*31-550)*HG/100;
  const m=simulate(b),custom=simulate(a);
  near(m.restUpper,p);near(m.distal,p+.65*depth+12);
  near(custom.restUpper,5-3*Math.sin(t)+(bmi-25)*.31*HG);
  near(m.proximal,custom.proximal);
  near(m.net,custom.net+custom.distal-m.distal);
  near(resting(b).distal,p+.65*depth);
  near(beatSummary(b).atMean,simulate({...b,pulse:false}).flow);
 }
});
test('Initial ICP override and automatic rest link work with both BMI methods in the time course',()=>{
 for(const iapMode of ['custom','regression']){
  const state={...base,vp:true,iapMode,bmi:29,icp0:14,icp90:-4,pulse:true,vals:true,angle:30};
  const linked=solveCourse({...state,initial:17,followICP:true}),manual=solveCourse({...state,initial:17,followICP:false});
  near(linked.P0,5);near(manual.P0,17);near(manual.at(0).p,17);
  near(manual.m.distal,iapMode==='regression'?4.7446899:3.5+1.6857924);
  near(manual.m.distal,linked.m.distal);assert.ok(manual.maxResidual<1e-8);
 }
});
test('BMI curves and SVG describe the selected method and honour unit conversion',()=>withChart(({draw,curveRows,imageString})=>{
 const pair=cases.find(c=>c.plot==='bmi:distal').states;
 for(const index of [27,19,0,17])for(const factor of [1,HG]){
  assert.ok(draw(pair,index,factor===1?'cmH₂O':'mmHg',factor,[true,true]));
  const [header,...rows]=curveRows(),svg=imageString();
  assert.match(rows[0][8],/Custom baseline/);assert.match(rows[0][9],/Published regression/);
  assert.match(svg,/Published regression/);assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
  if(index===27){
   const row=rows.find(r=>r[0]===29);
   near(row[1],6.6857924/factor);near(row[2],4.7446899/factor);
   for(const r of rows)near(r[2],(.31*r[0]-5.5)*HG/factor);
   assert.ok(header[2].includes(factor===1?'cmH₂O':'mmHg'));
  }
 }
}));
import {iapPostures} from './model.js';
test('Cobb bladder comparators use the displayed unit and never change upper or tip settings',()=>{
 const s={...base,vp:true,pelvis:true,angle:35,vals:true,effort:85,pulse:true};
 const before=simulate(s),measure=iapPostures(Object.freeze(s));
 assert.deepEqual(simulate(s),before);
 assert.deepEqual(measure.upper,[5,2]);assert.deepEqual(measure.tip,[5,22]);
 near(measure.bladder[0],2.447118);near(measure.bladder[1],27.1902);
 const r=iapPostures({...s,iapMode:'regression',bmi:29,transmission:50});
 near(r.upper[0],4.7446899);near(r.upper[1],4.7446899);near(r.tip[1],14.7446899);
 assert.deepEqual(r.bladder,measure.bladder);
});

import {bmiResponse} from './course.js';
test('Dynamic BMI example agrees with two independent mass balance calculations and opening time',()=>{
 const [a,b]=cases.find(c=>c.dynamic).states;
 const R=1.40253102583;
 const first=bmiResponse(a);
 near(first.flow,2/(15+R));near(first.proximal,10+R*first.flow);
 near(first.native,.33-first.flow);near(first.storage,0);
 const threshold=5+5+.31*HG*10,opens=(threshold-12)/.33;
 near(bmiResponse(b,0).flow,0);near(bmiResponse(b,5).proximal,13.65);
 near(bmiResponse(b,opens-.00001).flow,0);
 near(bmiResponse(b,10).flow,.33*(1-Math.exp(-(10-opens)/R)));
 near(bmiResponse(b).proximal,threshold+.33*R);near(bmiResponse(b).flow,.33);
 near(bmiResponse({...b,compliance:2},10).flow,0);
 near(bmiResponse({...b,compliance:2}).proximal,bmiResponse(b).proximal);
 near(bmiResponse({...b,compliance:2}).volume,120+2*(bmiResponse(b).proximal-12));
 near(bmiResponse({...a,bmi:35}).flow,0);near(bmiResponse({...a,bmi:35}).proximal,12);
});
test('The dynamic BMI limit is distinct from a long finite run and preserves initial valve history',()=>{
 const s={...base,vp:true,shuntOn:false,sinus:0,compliance:50,rout:500,icp0:0};
 near(bmiResponse(s).proximal,165);
 near(bmiResponse(s,240).proximal,165*(1-Math.exp(-240/25000)));
 const gap={...base,vp:true,splitClose:true,icp0:9,sinus:4.05,close0:3};
 near(bmiResponse(gap).flow,0);near(bmiResponse(gap).proximal,9);
 near(bmiResponse({...gap,priorOpen:true}).flow,1/(15+simulate(gap).total));
 near(bmiResponse({...gap,priorOpen:true}).storage,0);
 const noOut={...s,nativeOn:false};
 assert.equal(bmiResponse(noOut).status,'Unbounded');near(bmiResponse(noOut,20).proximal,.132);
 near(bmiResponse({...noOut,production:0}).proximal,0);
 const depleted={...base,vp:true,volume:.1,icp0:22};
 assert.equal(bmiResponse(depleted).status,'Depleted');
 assert.equal(bmiResponse(depleted,20).status,'Depleted');
 near(bmiResponse(depleted,0).volume,.1);
 for(const time of [-1,NaN,Infinity,241,'5'])assert.throws(()=>bmiResponse(s,time));
 assert.throws(()=>bmiResponse({...s,shuntOn:true,splitClose:true,close0:7}));
});
test('Dynamic BMI uses the resting boundary, independent of strain and pulse, and handles the ideal diaphragm',()=>{
 const s={...base,vp:true,angle:90,position:0,extra:0,asd:true,tissue:0,g90:0,icp90:6,nativeOn:false};
 const x=bmiResponse(s);
 assert.equal(x.status,'ASD balance');near(x.flow,.33);near(x.proximal,5);
 for(const iapMode of ['custom','regression'])for(const minutes of [0,.01,30,null]){
  const v={...s,iapMode,bmi:33,pelvis:true,followICP:false,initial:13};
  assert.deepEqual(bmiResponse({...v,vals:true,pulse:true},minutes),bmiResponse(v,minutes));
 }
});
test('Dynamic BMI agrees with full time series and a separate pressure-root calculation in 1000 trials',()=>{
 let seed=1777;
 const u=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<1000;i++){
  const s={...base,vp:true,angle:90*u(),pelvis:u()>.5,bmi:15+40*u(),iapMode:u()>.5?'custom':'regression',
   production:.05+u(),compliance:.01+5*u(),rout:.5+40*u(),sinusLinked:u()>.5,volume:1000,asd:u()>.5,
   position:5+90*u(),extra:3*u(),gravityAfter:u()>.5,nativeOn:u()>.3,shuntOn:true,mu:.5+u(),
   dia:.7+u(),independentDrop:true,dropShare:100*u(),pulse:u()>.5,vals:u()>.5};
  const t=.1+239.9*u(),at=bmiResponse(s,t),ref=solveCourse(s,t).last;
  near(at.proximal,ref.p);near(at.flow,ref.flow);near(at.native,ref.native);near(at.volume,ref.volume);
  const eq=bmiResponse(s);
  assert.equal(eq.reason,'');
  // Solve the continuous monotone law at imposed ICP by bisection, without
  // calling any time solver or sharing the branch conductance calculation.
  const sinus=s.sinusLinked?7.05-22*Math.sin(s.angle*Math.PI/180):5;
  let lo=-500,hi=500;
  for(let j=0;j<55;j++){
   const p=(lo+hi)/2;
   const q=simulate({...s,vals:false,pulse:false,probe:{key:'prox',x:p}}).flow;
   if(q+(s.nativeOn?Math.max(0,p-sinus)/s.rout:0)<s.production)lo=p;else hi=p;
  }
  near(eq.proximal,(lo+hi)/2,1e-7);near(eq.storage,0,1e-8);
 }
});
test('Dynamic BMI graph, units and CSV track selected points, disabled settings, gaps and fixed-mode recovery',()=>withChart(({draw,curveRows,imageString},get)=>{
 const pair=cases.find(c=>c.dynamic).states;
 for(const metric of ['flow','proximal','native','volume'])for(const minutes of [null,0,5,10])for(const d of [1,HG]){
  const mode={metric,minutes},unit=d===1?'cmH₂O':'mmHg';
  assert.ok(draw(pair,19,unit,d,[true,true],mode));
  const [header,...rows]=curveRows();
  assert.ok(rows.every(row=>row.length===header.length));
  for(const [i,s] of pair.entries()){
   const row=rows.find(z=>z[0]===s.bmi),m=bmiResponse(s,minutes);
   near(row[i+1],m[metric]/(metric==='proximal'?d:1));
   near(row[header.indexOf('AB'[i]+' ICP ('+unit+')')],m.proximal/d);
   near(row[header.indexOf('AB'[i]+' Storage rate (mL/min)')],m.storage);
  }
  assert.match(imageString(),/Dynamic ICP/);assert.doesNotMatch(imageString(),/NaN|Infinity|undefined/);
  if(minutes===10&&metric==='flow'){
   const kink=25+(.33*10+2)/(.31*HG);
   assert.ok(rows.some(row=>Math.abs(row[0]-kink)<1e-6));
  }
 }
 const view={minutes:null,metric:'flow'};
 for(const a of [{...pair[0],volume:.5},{...pair[1],shuntOn:false},{...base},{...pair[0],splitClose:true,close0:7}]){
  assert.ok(draw([a,pair[1]],19,'cmH₂O',1,[true,true],view));
  const [header,...rows]=curveRows();
  assert.ok(rows.some(r=>r[1]===''&&r[6]));
  assert.ok(rows.every(r=>r.length===header.length&&Number.isFinite(r[2])));
  assert.doesNotMatch(get('#svg').innerHTML,/NaN|Infinity|undefined/);
 }
 assert.ok(draw(pair,19,'cmH₂O',1,[true,true]));
 near(curveRows().find(row=>row[0]===25)[1],simulate(pair[0]).flow);
}));
test('Approaching opening asymptotically from below never flips a hysteretic valve at equality',()=>{
 for(const icp0 of [0,10,11.99,11.999,11.999999]){
  const s={...base,vp:true,icp0,open:7,splitClose:true,close0:5,sinusLinked:true,compliance:.01};
  const settled=bmiResponse(s),run=solveCourse(s,240);
  near(settled.proximal,12);near(settled.flow,0);
  assert.equal(settled.status,'Closed');assert.equal(run.events.length,0);
  assert.ok(bmiResponse({...s,open:6.99999}).flow>.12);
  const crossing=solveCourse({...s,open:6.99999},240);
  if(icp0<11.99999)assert.equal(crossing.events[0].kind,'Opened');
  else assert.equal(crossing.start.status,'Open');
 }
});
test('The pressure and pressure head graphs explain the correct boundary and threshold',()=>withChart(({draw,imageString})=>{
 const a=cases[12].states[0];
 near(simulate(a).proximal,-10);near(simulate(a).head,28);near(simulate(a).net,3);
 draw([a,base],1,'cmH₂O',1,[true,true]);
 assert.match(imageString(),/ventricular ICP/);
 draw([a,base],22,'cmH₂O',1,[true,true]);
 assert.match(imageString(),/Pressure head = inlet pressure/);
}));

import {termButton,definition} from './terms.js';
test('All simulator axes, dynamic measures, comparison terms and time controls have accessible definitions',()=>{
 const labels=[...plots.map(p=>p.label),'Current proximal pressure','Pressure including height','Current distal pressure','Combined opening threshold','Open resistance','Shunt flow','ICP','Native absorption','CSF volume','Equilibrium ICP','Initial ICP','Storage rate','Valve state','Compliance','Outflow resistance','Residual','Sinus pressure','Duration','Pressure head','B − A','Model − source','Valve pressure','Applied pressure','Unit inclination'];
 const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
 const table=app.slice(app.indexOf(' const output=['),app.indexOf(' return {input,output}'));
 for(const match of table.matchAll(/\['([^']+)',(?:unit|'[^']*'|resUnit\(\)),'\w+',(1|factor)\]/g))labels.push(match[1]);
 assert.ok(labels.length>90);
 for(const label of new Set(labels)){
  const h=definition(label);
  assert.ok(h&&h.meaning.length>30,label);
  const html=termButton(label,'cmH₂O');
  assert.match(html,/aria-haspopup="dialog"/);assert.match(html,/aria-label="About /);
  assert.match(html,/class="ico i-info"/);
 }
 assert.equal(termButton('missing'),'');
 assert.match(definition('Proximal pressure').meaning,/ventricular/);
 assert.match(definition('Pressure head').formula,/ρgh − distal/);
 assert.equal(definition('Pressure head'),definition('Pressure including height'));
 assert.match(definition('Pressure head').note,/28 cmH₂O/);
 assert.match(definition('Pressure head').note,/3 cmH₂O/);
});
test('Informational controls do not enter exported charts or data',()=>withChart(({draw,imageString,curveRows})=>{
 for(const idx of [1,22,19]){
  draw(cases.find(c=>c.dynamic).states,idx,'cmH₂O',1,[true,true],idx===19?{metric:'flow',minutes:5}:null);
  assert.doesNotMatch(imageString(),/term-info|data-term=|<button/);
  assert.doesNotMatch(JSON.stringify(curveRows()),/term-info|data-term=|<button/);
 }
}));

import {asdPoint,pressureSweep,curveSVG,benchSVG,benchPoints,asdDOI} from './asd.js';
const [closedASD,openASD]=cases.find(c=>c.diaphragm).states;
test('Custom diaphragm retains charge-free ideal limit and ignores inactive settings',()=>{
 for(const angle of [0,45,90])for(const position of [0,12,100]){
  const s={...closedASD,angle,position,asdOpen:0,asdClose:0,asdR:0};
  const a=simulate(s),b=simulate({...s,asdMode:'ideal'});
  for(const key of ['flow','margin','total','free','upstream','asdLoss'])near(a[key],b[key]);
  near(simulate({...openASD,asd:false,position,angle}).flow,simulate({...base,angle}).flow);
 }
});
test('Pressure hysteresis with fixed boundaries and correct direction at equality',()=>{
 const a=simulate(closedASD),b=simulate(openASD);
 near(a.margin,3);near(a.flow,0);near(b.flow,1.28121979477);
 near(b.upstream,.5+.2*b.tube);near(b.total,b.tube+.5);
 near(b.free,5/b.tube);near(b.series,5/(b.tube+.5));
 near(b.tubeLoss+b.valveLoss+b.asdLoss+b.passageLoss,b.net);
 near(simulate({...closedASD,prox:11}).flow,0);
 assert.ok(simulate({...openASD,prox:11}).flow>0);
 near(simulate({...openASD,prox:9}).flow,0);
 assert.ok(simulate({...closedASD,prox:11.001}).flow>0);
 assert.throws(()=>simulate({...closedASD,asdOpen:1}),/closing/);
 assert.throws(()=>simulate({...closedASD,asdR:-1}),/resistance/);
 assert.throws(()=>simulate({...closedASD,asdMode:'dc'}),/bench/);
});
test('ASD graph reproduces both histories, series limit and pressure bounds',()=>{
 for(const pos of [0,20,50,100])for(const resistance of [0,.5,12]){
  const s={...closedASD,position:pos,asdR:resistance},m=simulate(s),sweep=pressureSweep(m);
  for(const q of sweep.rows){
   const run=prior=>simulate({...s,asdPrior:prior,probe:{key:'prox',x:q.proximal}});
   near(q.rising,run(false).flow,1e-8);near(q.falling,run(true).flow,1e-8);
   assert.ok(q.rising<=q.falling&&q.falling<=q.passage+1e-12);
  }
  for(const width of [242,375,900])assert.doesNotMatch(curveSVG(m,sweep,m.margin,'mmHg',HG,width),/NaN|undefined|Infinity/);
 }
});
test('ASD commercial reference values match Freimann abstract with no artificial interpolation',()=>{
 assert.equal(asdDOI,refs[9].doi);
 const data=benchPoints('dc',true);
 assert.deepEqual(data.map(p=>[p.inflow,p.suction,p.flow,p.spread]),[
  [10,0,2.6,.1],[10,-20,4,.3],[10,0,2.5,.2],[10,-20,.8,.4],[10,0,.8,.2],[10,-20,.2,.1]
 ]);
 for(const key of ['dc','iasd','sg']){
  const pair=benchPoints(key);assert.equal(pair.length,2);
  assert.doesNotMatch(benchSVG(pair,'mmHg',HG,258),/NaN|undefined|Infinity|<path/);
 }
 assert.throws(()=>benchPoints('unknown'));
});
test('Pulse integration handles both switching directions and beats inside the gap',()=>{
 for(const previous of [false,true])for(const [prox,pp] of [[10,1],[10,6],[9,4],[11,4],[12,8],[8,6]]){
  const s={...closedASD,prox,pp,asdPrior:previous,pulse:true,bpm:60};
  const z=beatSummary(s);
  let sum=0,latched=previous;
  const N=12000;
  for(let j=0;j<2*N;j++){
   // Midpoints skip a threshold that is touched only at the exact trough.
   // Apply both actual extrema before sampling the next quarter cycle.
   if(j%N===N/4&&prox+pp/2-7>4)latched=true;
   if(j%N===3*N/4&&prox-pp/2-7<=2)latched=false;
   const time=(j+.5)/N;
   const margin=prox+pp/2*Math.sin(2*Math.PI*time)-7;
   if(margin>4)latched=true;
   if(margin<=2)latched=false;
   if(j<N)continue;
   const m=simulate({...s,time});
   assert.equal(m.gateOpen,latched);
   assert.ok(m.flow>=z.flowMin-1e-9&&m.flow<=z.flowMax+1e-9);
   sum+=m.flow/N;
  }
  near(z.flowMean,sum,.0005);
 }
});
test('Independent ASD events in finite and equilibrium traces preserve mass',()=>{
 const s={...closedASD,nativeOn:false,production:.33,compliance:1};
 const r=solveCourse(s,60),eq=bmiResponse(s);
 near(r.start.flow,0);near(r.events[0].t,1/.33);assert.equal(r.events[0].kind,'ASD opened');
 near(r.events[0].p,11);near(eq.proximal,9+.33*simulate(s).upstream);
 near(r.last.p,eq.proximal);near(r.last.flow,.33);
 assert.ok(r.maxResidual<1e-10);
 const h=solveCourse({...openASD,production:0,rout:2,sinus:1},15);
 assert.ok(h.events.some(v=>v.kind==='ASD closed'&&Math.abs(v.p-9)<1e-8));
 assert.ok(h.maxResidual<1e-10);near(h.last.flow,0);
 const stationary={...s,production:0,prox:11};
 near(solveCourse(stationary).start.flow,0);
 assert.ok(solveCourse({...stationary,asdPrior:true}).start.flow>0);
});
test('No spurious equilibrium when a zero-inlet-resistance custom relay cycles',()=>{
 const s={...closedASD,position:0,asdR:0,nativeOn:false,production:.33};
 const r=solveCourse(s,25);assert.ok(r.events.length>=4);assert.ok(r.maxResidual<1e-9);
 assert.equal(bmiResponse(s).status,'Cycling');
});
test('Custom stress sample with DP history, gravity order and dynamic pressure',()=>{
 let seed=17;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<3000;i++){
  const s={...closedASD,position:rand()*100,asdOpen:rand()*9,asdClose:0,asdPrior:rand()<.5,
   asdR:rand(),open:rand()*10,g90:rand()*30,priorOpen:rand()<.4,angle:rand()*90,
   prox:rand()*30-10,dist:10*rand(),tissue:rand()*10,nativeOn:rand()<.5,
   compliance:rand()*5+.02,sinus:rand()*15-5,production:rand(),splitClose:rand()<.5,gravityAfter:rand()<.5};
  s.asdClose=rand()*s.asdOpen;s.close0=s.open*rand();
  const run=solveCourse(s,40),end=bmiResponse(s);
  assert.ok(run.maxResidual<1e-8);
  assert.ok(run.samples.every(v=>Number.isFinite(v.p+v.flow)&&v.flow>=0));
  if(!end.reason)assert.ok(Math.abs(end.storage)<1e-8);
 }
});

test('Main simulator labels custom diaphragm switching independently of the ideal model',()=>withChart(({draw,imageString})=>{
 draw([closedASD,openASD],1,'cmH₂O',1,[true,true]);
 assert.match(imageString(),/A gap marks a diaphragm switch/);
 assert.doesNotMatch(imageString(),/Gap at the ideal ASD switch/);
}));
