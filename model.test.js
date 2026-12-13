import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {base,simulate,cases,plots,sample,fields,HG} from './model.js';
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
 near(check({open:0,prox:-10,height:15}).net,5);
});
test('Gravity acts once and sign changes are respected',()=>{
 near(check({height:50,grav:20}).net,35);
 near(check({height:-10}).net,-5);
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
test('All six worked examples, both configurations',()=>{
 const numbers=[[3.564984,1.719224],[3.564984,24.954885],[39.214819,24.954885],[0,.712997],[3.564984,1.782492],[3.564984,2.081139]];
 assert.equal(cases.length,numbers.length);
 cases.forEach((c,i)=>c.states.forEach((s,j)=>near(simulate(s).flow,numbers[i][j],.000001)));
});
test('All eleven curves pass through operating points and respond to the correct input',()=>{
 assert.equal(plots.length,11);
 for(let p of plots)for(let c of cases)for(let s of c.states){
  near(sample(s,p,s[p.key]),simulate(s)[p.y]);
  const x=sample(s,p,p.from),y=sample(s,p,p.to);
  assert.ok(Number.isFinite(x+y)&&Math.min(x,y)>=0);
  if(p.y==='total'?p.key==='len':['height','prox','dia'].includes(p.key))assert.ok(y>=x);else assert.ok(y<=x);
 }
});
test('All 512 extreme combinations are finite, forward only, and conserve pressure when open',()=>{
 for(let k=0;k<2**fields.length;k++){
  let s=Object.fromEntries(fields.map((f,i)=>[f.id,k&(1<<i)?f.max:f.min])),m=simulate(s);
  assert.ok(m.flow>=0&&m.total>0&&m.re>=0);
  assert.ok(Object.values(m).every(x=>typeof x==='boolean'||Number.isFinite(x)));
  near(m.tubeLoss+m.valveLoss,Math.max(m.net,0));
  assert.equal(m.impossible,Math.abs(s.height)>s.len)
 }
});
test('RIS asset and clipboard have identical tagged content and verified identifiers',()=>{
 assert.equal(fs.readFileSync(new URL('./CSF-Shunt-Hydrodynamics.ris',import.meta.url),'utf8'),ris());
 const expected=['9010399 10.1136/jnnp.62.1.43','16808836 10.1186/1743-8454-3-9','22295926 10.3171/2011.11.PEDS11255','33803977 10.3390/jcm10061210','9732257 10.1159/000028659'];
 assert.deepEqual(refs.map(r=>r.pmid+' '+r.doi),expected);
 assert.equal(ris().match(/^TY  - JOUR/gm).length,5);assert.equal(ris().match(/^ER  - /gm).length,5);
 assert.equal(ris().match(/^AU  - /gm).length,24);assert.match(ris(),/Gándara/);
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
