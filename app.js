import {HG,cases,fields,simulate,plots} from './model.js';
import {ris} from './references.js';
import {draw,curveRows,imageString} from './plot.js';
import {icon} from './icons.js';
import {buildReading} from './reading.js';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const letter=i=>i?'B':'A';
const cloneCase=i=>cases[i].states.map(s=>({...s}));
let states=cloneCase(0),active=0,plot=0,visible=[true,true],unit='cmH₂O',factor=1;
const fmt=(x,d=2)=>Math.abs(x)>0&&Math.abs(x)<.005?x.toPrecision(2):x.toFixed(d).replace('-','−');
const clean=x=>Number(x.toFixed(8));
const resUnit=()=>unit+'·min/mL';
const scale=f=>['R','P'].includes(f.unit)?factor:1;
const unitOf=f=>f.unit==='P'?unit:f.unit==='R'?resUnit():f.unit;
const num=(x,f)=>{const places=(['dia','mu','extra'].includes(f.id)||scale(f)!==1)?2:0;
 return scale(f)===1 && Math.abs(Number(x.toFixed(places))-x)>1e-9 ? String(+x.toFixed(4)) : x.toFixed(places)};
const get=x=>document.getElementById(x);
const modal=$('#modal');
let timer;
function toast(content,delay=3400){
 clearTimeout(timer);$('#toast').innerHTML=content;$('#toast').hidden=false;
 timer=setTimeout(()=>$('#toast').hidden=true,delay);
}
function show(title,html){
 $('#modalTitle').textContent=title;$('#modalBody').innerHTML=html;modal.showModal();
}
function risFallback(){
 $('#toast').hidden=true;
 show('RIS bibliography','<p>Five journal articles for Zotero. Choose <strong>File → Import… → A file</strong> to open the downloaded RIS. Alternatively, copy the records below and use <strong>File → Import from Clipboard</strong>.</p><textarea aria-label="RIS records" spellcheck="false" readonly></textarea><div class="actions"><button class="button primary" id="copyRIS">'+icon('copy')+'Copy RIS</button><a class="button" href="CSF-Shunt-Hydrodynamics.ris" download>'+icon('download')+'Save RIS file</a></div><p id="copied" role="status" class="note"></p>');
 const area=$('textarea'); area.value=ris();
 $('#copyRIS').onclick=async()=>{
  area.select();
  try{await navigator.clipboard.writeText(ris());$('#copied').textContent='Copied all five references.'}
  catch{const ok=document.execCommand('copy');$('#copied').textContent=ok?'Copied all five references.':'The records are selected. Press ⌘C or Ctrl+C to copy.'}
 }
}
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
all('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
buildReading();
const fieldHTML=f=>'<div class="field"><div class="labelfield"><label for="in-'+f.id+'">'+f.label+'</label><button class="help" aria-label="About '+f.label.toLowerCase()+'" title="'+f.help+'" data-help="'+f.id+'">'+icon('info')+'</button><input id="in-'+f.id+'" type="number" inputmode="decimal" step="any" aria-describedby="u-'+f.id+'"><span class="u '+(f.unit==='R'?'long':'')+'" id="u-'+f.id+'"></span></div><input type="range" id="sl-'+f.id+'" class="range" aria-label="'+f.label+' slider"></div>';
$('#pressures').innerHTML=fields.slice(0,4).map(fieldHTML).join('');
$('#tubing').innerHTML=fields.slice(4,7).map(fieldHTML).join('');
$('#valve').innerHTML=fields.slice(7).map(fieldHTML).join('');
$('#scenarios').innerHTML='<div class="menu-label">Replace both configurations</div>'+cases.map((c,i)=>'<button data-scenario="'+i+'">'+c.title+'<small>'+c.subtitle+'</small></button>').join('');
$('#morePlots').innerHTML=plots.map((p,i)=>i<4?'':'<button data-plot="'+i+'">'+(p.y==='flow'?'Flow vs '+p.label.toLowerCase():p.short)+'</button>').join('');
function syncField(f,keep=false){
 const entry=get('in-'+f.id),slider=get('sl-'+f.id),k=scale(f),value=states[active][f.id]/k;
 const lo=clean(f.min/k),hi=clean(f.max/k);
 const down=Math.floor(hi*100+1e-6)/100,up=Math.ceil(lo*100-1e-6)/100;
 entry.min=+lo.toFixed(2);entry.max=+hi.toFixed(2);
 slider.min=lo;slider.max=hi;slider.step='any';slider.value=value;
 if(!keep){entry.value=num(value,f);entry.removeAttribute('aria-invalid')}
 entry.title='Range '+up+' to '+down+' '+unitOf(f);
 slider.setAttribute('aria-valuetext',num(value,f)+' '+unitOf(f));
 slider.style.setProperty('--pos',((value-lo)/(hi-lo)*100)+'%');
 get('u-'+f.id).textContent=unitOf(f);
}
for(const f of fields){
 const entry=get('in-'+f.id),slider=get('sl-'+f.id);
 const set=(v,keep=false)=>{
  states[active][f.id]=Math.min(f.max,Math.max(f.min,v*scale(f)));
  syncField(f,keep);results()
 };
 const inc=()=>scale(f)===1?f.step:.01;
 const adjust=(e)=>{
  if(!['ArrowUp','ArrowRight','ArrowLeft','ArrowDown','Home','End'].includes(e.key))return;
  if(e.target===entry&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  e.preventDefault();
  set(e.key==='Home'?+slider.min:e.key==='End'?+slider.max:clean(states[active][f.id]/scale(f)+(e.key==='ArrowUp'||e.key==='ArrowRight'?1:-1)*inc()*(e.shiftKey?10:1)));
 };
 slider.onkeydown=adjust;
 slider.oninput=()=>{let step=scale(f)===1?f.step:.1;set(+slider.value===+slider.max||+slider.value===+slider.min?+slider.value:clean(Math.round(+slider.value/step)*step))};
 entry.onkeydown=e=>{if(e.key==='Enter')entry.blur();else if(e.key==='Escape'){syncField(f);entry.blur()}else adjust(e)};
 entry.oninput=()=>{
  const x=entry.valueAsNumber;
  if(!Number.isFinite(x)||x<+entry.min||x>+entry.max){entry.setAttribute('aria-invalid','true');return}
  entry.removeAttribute('aria-invalid');set(x,true)
 };
 entry.onblur=()=>{
  if(entry.getAttribute('aria-invalid')==='true')toast('Outside the allowed range. '+entry.title+'. The last valid value was kept.');
  syncField(f);
 };
}
function chart(){
 const p=plots[plot];
 $('#chartTitle').textContent=p.y==='flow'?'Flow curves':'Resistance curves';
 all('[data-plot]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.plot===plot));
 $('#more').setAttribute('aria-pressed',plot>=4);
 all('[data-line]').forEach(b=>b.setAttribute('aria-pressed',visible[+b.dataset.line]));
 draw(states,plot,unit,factor,visible);
}
function card(key,label,value,units,meta){
 return '<div class="metric"><div class="metric-head"><span>'+icon(key)+'</span>'+label+'</div><div class="primary-val"><span>'+value+'</span><small>'+units+'</small></div><div class="metric-meta">'+meta+'</div></div>'
}
function rows(){
 const vals=states.map(simulate);
 const input=fields.map(f=>[f.label,unitOf(f),...states.map(s=>s[f.id]/scale(f))]);
 const output=[
 ['Flow rate','mL/min','flow',1],['Hourly equivalent','mL/h','hour',1],
 ['Proximal − distal',unit,'gradient',factor],['Pressure including height',unit,'head',factor],
 ['Combined opening threshold',unit,'threshold',factor],['Net driving pressure',unit,'net',factor],
 ['Catheter resistance',resUnit(),'tube',factor],['Total open resistance',resUnit(),'total',factor],
 ['Pressure loss in catheter',unit,'tubeLoss',factor],['Resistive loss in valve',unit,'valveLoss',factor],
 ['Reynolds number','','re',1]
 ].map(([label,units,key,k])=>[label,units,...vals.map(v=>v[key]/k)]);
 return {input,output}
}
function dataTable(data){
 return '<table><thead><tr><th scope="col">Quantity</th><th scope="col"><b class="dot a"></b>A</th><th scope="col"><b class="dot b"></b>B</th><th scope="col">B − A</th></tr></thead><tbody>'+data.map(([name,u,a,b])=>'<tr><td>'+name+' <span>'+u+'</span></td><td>'+fmt(a)+'</td><td>'+fmt(b)+'</td><td>'+(b-a>1e-9?'+':'')+fmt(Math.abs(b-a)<1e-9?0:b-a)+'</td></tr>').join('')+'</tbody></table>';
}
function results(){
 const s=states[active],m=simulate(s);
 const tag=m.net>0?'Valve open':m.net===0?'At threshold':'Valve closed';
 $('#metrics').innerHTML=card('flow','Flow rate',fmt(m.flow),'mL/min','<span>'+fmt(m.hour,1)+' mL/h</span>')+
 card('gauge','Net driving pressure',fmt(m.net/factor),unit,'<span class="status '+(m.net>0?'':'closed')+'">'+tag+'</span>')+
 card('res','Total resistance',fmt(m.total/factor),resUnit(),s.extra?'Tube '+fmt(m.tube/factor)+' + valve '+fmt(s.extra/factor):'Catheter only');
 $('#mobileResult').innerHTML='<div><b class="dot '+(active?'b':'a')+'"></b> '+letter(active)+' &nbsp; <strong>'+fmt(m.flow)+'</strong> mL/min</div><div>ΔP<sub>net</sub> &nbsp;<strong>'+fmt(m.net/factor)+'</strong> '+unit+'</div>';
 const warnings=[];
 states.forEach((v,i)=>{
  const o=simulate(v);
  if(o.impossible)warnings.push(letter(i)+' · Tip separation exceeds tube length. The result is a mathematical extrapolation.');
  if(o.re>=2000)warnings.push(letter(i)+' · Re ≈ '+Math.round(o.re)+'. Laminar flow may no longer hold.');
 });
 $('#warnings').hidden=!warnings.length;
 $('#warnings').innerHTML=icon('warn')+'<div>'+warnings.map(t=>'<p>'+t+'</p>').join('')+'</div>';
 $('#advTag').hidden=!s.grav&&!s.extra;
 $('#balanceTag').textContent=letter(active);
 const term=(label,value)=>'<div class="term"><span>'+label+'</span><b>'+fmt(value/factor,scale(fields[0])===1&&Number.isInteger(value)?0:2)+'</b><small>'+unit+'</small></div>';
 const op=t=>'<span class="op">'+t+'</span>';
 $('#equation').innerHTML=term('Proximal',s.prox)+op('+')+term('Hydrostatic',s.height)+op('−')+term('Distal',s.dist)+op('−')+term(s.grav?'Combined':'Opening',m.threshold)+op('=')+term('Net drive',m.net);
 const data=rows();$('#table').innerHTML=dataTable(data.output);$('#inputsTable').innerHTML=dataTable(data.input);
 chart()
}
function render(){
 document.body.classList.toggle('editB',!!active);
 document.documentElement.style.setProperty('--active',active?'var(--b)':'var(--a)');
 all('[data-edit]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.edit===active));
 $('#duplicate span').textContent='Copy '+letter(active)+' to '+letter(1-active);
 fields.forEach(f=>syncField(f));results();
}
$('#units').onchange=e=>{unit=e.target.value;factor=unit==='mmHg'?HG:1;render()};
$('#showMath').onclick=()=>{
 const s=states[active],m=simulate(s),p=x=>fmt(x/factor),n=x=>Number(x.toPrecision(6));
 show('Calculation · Configuration '+letter(active),
 '<h3>Driving pressure</h3><p>Apply the vertical head once. Subtract the outlet pressure and both opening thresholds.</p><div class="math">'+p(s.prox)+' + ('+p(s.height)+') − ('+p(s.dist)+') − '+p(s.open)+' − '+p(s.grav)+' = <b>'+p(m.net)+' '+unit+'</b></div>'+
 '<h3>Resistance in series</h3><p>Convert the inputs to metres and Pa·s before applying the Hagen–Poiseuille equation.</p><div class="math">R<sub>tube</sub> = 128 × '+n(s.mu/1000)+' × '+n(s.len/100)+' / (π × '+n(s.dia/1000)+'⁴)<br>= '+(m.tube*98.0665*6e7).toExponential(5)+' Pa·s/m³<br>= '+n(m.tube/factor)+' '+resUnit()+'<br>R<sub>total</sub> = '+n(m.tube/factor)+' + '+n(s.extra/factor)+' = <b>'+n(m.total/factor)+' '+resUnit()+'</b></div>'+
 '<h3>Forward flow</h3><div class="math">Q = max(0, '+n(m.net/factor)+') / '+n(m.total/factor)+'<br>= <b>'+n(m.flow)+' mL/min</b> ≈ '+fmt(m.hour,1)+' mL/h</div><p>The catheter pressure loss Q × R<sub>tube</sub> is '+p(m.tubeLoss)+' '+unit+'. '+(m.net<=0?'The ideal valve blocks reverse flow.':'The additional resistive loss through the valve is '+p(m.valveLoss)+' '+unit+'.')+'</p><p class="note">Displayed values are rounded. The hourly equivalent assumes both pressures remain fixed for an hour.</p><a href="#evidence">View model assumptions</a>');
};
function closeMenus(){all('.menu').forEach(m=>m.hidden=true);all('[data-menu]').forEach(b=>b.setAttribute('aria-expanded',false))}
function route(){
 const id=['examples','evidence'].includes(location.hash.slice(1))?location.hash.slice(1):'simulator';
 modal.close();closeMenus();
 all('.page').forEach(p=>p.hidden=p.id!==id);
 all('nav a').forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(id==='simulator')render();
 window.scrollTo(0,0);
}
function scenario(i){
 states=cloneCase(i);active=0;visible=[true,true];plot=0;
 $('#advanced').open=states.some(s=>s.grav||s.extra);
 if(location.hash&&location.hash!=='#simulator')location.hash='simulator';
 else {render();window.scrollTo(0,0)}
 toast('Loaded '+cases[i].title.toLowerCase()+' in A and B.');
}
function expand(){
 const on=$('#chartPanel').classList.toggle('big');
 const label=on?'Close expanded chart':'Expand chart';
 $('#expand').title=label;$('#expand').setAttribute('aria-label',label);
 $('#expand').innerHTML=icon(on?'x':'expand');
 if(on){all('.mast,.intro,.controlpanel,.metrics,.balance,.compare,.notice,footer').forEach(el=>el.inert=true)}
 else {all('[inert]').forEach(el=>el.inert=false)}
 $('#expand').focus({preventScroll:true});chart()
}
function download(content,type,file){
 let url=URL.createObjectURL(new Blob([content],{type}));
 let a=document.createElement('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),15000);
}
function exportData(which){
 if(which==='figure')return download(imageString(),'image/svg+xml;charset=utf-8','ShuntLab-chart.svg');
 let {input,output}=rows();
 let rowsOut=which==='curves'?curveRows():[['Quantity','Unit','A','B'],...input,...output,
 ['Height within tube length','',...states.map(s=>simulate(s).impossible?'No':'Yes')],
 ['Use','Idealised steady-state educational model only','','']];
 let data=rowsOut.map(row=>row.map(x=>typeof x==='number'?+x.toPrecision(10):'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 download('\ufeff'+data+'\r\n','text/csv;charset=utf-8','ShuntLab-'+which+'.csv');
}
let undo;
function snapshot(){undo=states.map(s=>({...s}))}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a');
 if(!el){closeMenus();return}
 const d=el.dataset;
 if(d.menu){const menu=get(d.menu),want=menu.hidden;closeMenus();menu.hidden=!want;el.setAttribute('aria-expanded',want);return}
 if(el.classList.contains('offline')){
  e.preventDefault();closeMenus();
  fetch(el.href).then(async r=>{
   if(!r.ok)throw Error('Offline copy unavailable');
   const html=await r.text();
   if(!html.includes('const mod_model=')||!html.includes('</html>'))throw Error('Unexpected page');
   download(html.slice(0,html.indexOf('</html>')+7)+'\n','text/html;charset=utf-8','ShuntLab-Offline.html');
  }).catch(()=>toast('Unable to download. <a style="color:white;text-decoration:underline" href="ShuntLab-Offline.html" target="_blank" rel="noopener">Open the standalone page</a>'));
  return
 }
 closeMenus();
 if(el.tagName==='A'&&el.hasAttribute('download')&&el.getAttribute('href')==='#ris'){
  e.preventDefault();download(ris(),'application/x-research-info-systems;charset=utf-8','CSF-Shunt-Hydrodynamics.ris')
 }
 if(el.classList.contains('download'))return toast('Five RIS references for Zotero. <button id="viewRIS">View or copy records</button>',8000);
 if(['openRIS','viewRIS','fallback'].includes(el.id))return risFallback();
 if(d.scenario!==undefined)return scenario(+d.scenario);
 if(d.export)return exportData(d.export);
 if(d.help){const f=fields.find(f=>f.id===d.help);return show(f.label,'<p>'+f.help+'</p><p class="note">Control range '+fmt(f.min/scale(f))+' to '+fmt(f.max/scale(f))+' '+unitOf(f)+'. These are exploratory limits.</p>')}
 if(d.edit!==undefined){active=+d.edit;visible[active]=true;render();return}
 if(d.plot!==undefined){plot=+d.plot;chart();return}
 if(d.line!==undefined){
  const i=+d.line;
  if(visible[i]&&!visible[1-i])visible[1-i]=true;
  visible[i]=!visible[i];chart();return
 }
 if(el.id==='duplicate'){snapshot();states[1-active]={...states[active]};visible=[true,true];render();return toast('Copied '+letter(active)+' to '+letter(1-active)+'. <button id="undo">Undo</button>')}
 if(el.id==='reset'){snapshot();states[active]=cloneCase(0)[active];render();return toast('Configuration '+letter(active)+' reset. <button id="undo">Undo</button>')}
 if(el.id==='undo'){states=undo;$('#toast').hidden=true;render();return}
 if(el.id==='expand')expand();
 if(el.hash&&el.hash===location.hash){e.preventDefault();route()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if($('.menu:not([hidden])')){let b=$('[data-menu][aria-expanded=true]');closeMenus();b?.focus()}
  else if($('#chartPanel').classList.contains('big'))expand();
 }
});
window.addEventListener('hashchange',route);
new ResizeObserver(()=>{if(!$('#simulator').hidden)chart()}).observe($('#graph'));
route();
