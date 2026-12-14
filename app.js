import {mountASD} from './asd.js';
import {definition,termButton} from './terms.js';
import {mountBench} from './devices.js';
import {iapPostures,usesRegression,iapLabel,devices,controlRangeFor,profile,configure,permittedAxis,activation,HG,cases,fields,parameters,vpFields,vpActive,motionFields,motionActive,beatSummary,flowScales,simulate,plots,display,flags,geometryWarning,release,inputRange,inputValue,inputText,roundingRisk} from './model.js';
import {courseDefaults,limits,bmiResponse} from './course.js';
import {createTrends} from './trends.js';
import {ris,refs} from './references.js';
import {draw,curveRows,imageString} from './plot.js';
import {icon} from './icons.js';
import {buildReading} from './reading.js';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const letter=i=>i?'B':'A';
const cloneCase=i=>cases[i].states.map(s=>({...courseDefaults,...s}));
let states=cloneCase(0),active=0,plot=0,visible=[true,true],unit='cmH₂O',factor=1;
const fmt=display;
const signedTerm=(x,d=2)=>x<0?'('+fmt(x,d)+')':fmt(x,d);
const clean=x=>Number(x.toFixed(8));
const resUnit=()=>unit+'·min/mL';
const scale=f=>['R','P'].includes(f.unit)?factor:1;
const unitOf=f=>f.unit==='P'?unit:f.unit==='R'?resUnit():f.unit;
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
function explainTerm(el){
 const term=definition(el.dataset.term);
 if(!term)return;
 show(term.title,'');
 const box=$('#modalBody');
 const line=(content,style='')=>{
  const p=document.createElement('p');p.className=style;p.textContent=content;box.append(p);
 };
 line(term.meaning);
 if(term.formula)line(term.formula,'math');
 if(term.note)line(term.note);
 const units=el.dataset.units;
 if(units&&!units.includes('='))line('Displayed in '+units+'.','note');
 if(['Proximal pressure','Distal pressure','Pressure head','Net driving pressure'].includes(term.title)){
  const m=simulate(states[active]),v=x=>fmt(x/factor);
  const signed=x=>x<0?'('+v(x)+')':v(x);
  line('Configuration '+letter(active)+' · Instantaneous pressure balance','term-example');
  line('Inlet '+v(m.proximal)+' + hydrostatic '+signed(m.height)+' − outlet '+signed(m.distal)+' = '+v(m.head)+' '+unit+' pressure head.');
  line('Subtract the '+v(m.threshold)+' '+unit+' opening threshold to leave '+v(m.net)+' '+unit+' before any anti-siphon effect.');
 }
}
function risFallback(){
 $('#toast').hidden=true;
 show('RIS bibliography','<p>'+refs.length+' journal articles for Zotero. Choose <strong>File → Import… → A file</strong> to open the downloaded RIS. Alternatively, copy the records below and use <strong>File → Import from Clipboard</strong>.</p><textarea aria-label="RIS records" spellcheck="false" readonly></textarea><div class="actions"><button class="button primary" id="copyRIS">'+icon('copy')+'Copy RIS</button><a class="button" href="CSF-Shunt-Hydrodynamics.ris" download>'+icon('download')+'Save RIS file</a></div><p id="copied" role="status" class="note"></p>');
 versionRIS();
 const area=$('textarea'); area.value=ris();
 $('#copyRIS').onclick=async()=>{
  area.select();
  try{await navigator.clipboard.writeText(ris());$('#copied').textContent='Copied all '+refs.length+' references.'}
  catch{const ok=document.execCommand('copy');$('#copied').textContent=ok?'Copied all '+refs.length+' references.':'The records are selected. Press ⌘C or Ctrl+C to copy.'}
 }
}
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
all('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
for(const el of all('[data-definition]'))el.outerHTML=termButton(el.dataset.definition);
buildReading();
// Pin all hosted RIS downloads to the current version. Offline links use #ris.
function versionRIS(){
 all('a[download]').filter(a=>a.getAttribute('href')==='CSF-Shunt-Hydrodynamics.ris').forEach(a=>a.href+='?v='+encodeURIComponent(release.split(' ')[1]));
}
versionRIS();
const fieldHTML=f=>'<div class="field"><div class="labelfield"><label for="in-'+f.id+'">'+f.label+'</label><button class="help" aria-label="About '+f.label.toLowerCase()+'" title="'+f.help+'" data-help="'+f.id+'">'+icon('info')+'</button><input id="in-'+f.id+'" type="number" inputmode="decimal" step="any" aria-describedby="u-'+f.id+' exact-'+f.id+'"><span class="u '+(f.unit==='R'?'long':'')+'" id="u-'+f.id+'"></span></div><input type="range" id="sl-'+f.id+'" class="range" aria-label="'+f.label+' slider"><div class="hint" id="exact-'+f.id+'" hidden></div></div>';
const field=id=>parameters.find(f=>f.id===id);
for(const [container,keys] of Object.entries({
 pulseFields:['pp','bpm','time'],neckFields:['pillow','erectFlex'],
 refGeometry:['refSpan'],pelvicGeometry:['depth0','depth90','transmission'],vpICP:['icp0','icp90'],vpIAPFields:['iap0','iap90'],
 bodyMass:['bmi'],rises:['icpRise','iapRise','effort'],tilt:['angle'],heightSettings:['span','height'],fixed:['open'],valve:['g0','g90'],axis:['offset'],outletEnd:['dist90'],
 asdParams:['asdOpen','asdClose','asdR'],placement:['position'],dropFields:['dropShare'],external:['tissue'],pressures:['prox','dist'],tubing:['len','dia','mu'],valveR:['extra']
}))get(container).innerHTML=keys.map(k=>fieldHTML(field(k))).join('');
for(const id of ['in-offset','sl-offset']){
 const el=get(id);
 el.setAttribute('aria-describedby',[(el.getAttribute('aria-describedby')||''),'offsetSign'].join(' ').trim());
}
function pane(name){
 for(const b of all('[data-pane]')){
  const selected=b.dataset.pane===name;
  b.setAttribute('aria-pressed',selected);
  get(b.dataset.pane).hidden=!selected;
 }
}
$('#linked').onchange=e=>{
 const s=states[active];
 if(!e.target.checked)s.height=simulate(s).height;
 s.linked=e.target.checked;render()
};
$('#distLinked').onchange=e=>{states[active].distLinked=e.target.checked;render()};
for(const key of ['vp','bmiOn','vals','pulse','retro'])get(key).onchange=e=>{
 states[active][key]=e.target.checked;
 if(key==='vp'&&e.target.checked&&plots[plot].key!=='bmi')plot=0;
 if(key==='pulse'){
  if(e.target.checked)plot=23;
  else if(plots[plot].key==='time'&&!states.some(s=>s.pulse))plot=0;
 }
 if(key==='retro'&&(e.target.checked||plots[plot].key==='flexion'))plot=4;
 render();
};
$('#iapMode').onchange=e=>{
 states[active].iapMode=e.target.value;
 render();
};
for(const b of all('[data-tip]'))b.onclick=()=>{
 states[active].pelvis=b.dataset.tip==='pelvis';
 if(states[active].pelvis)$('#siteDetails').open=true;
 render();
};
$('#align').onclick=()=>{states[active].offset=0;render()};
let benchASD=false;
const refreshASD=mountASD(download);
function study(view,scroll=true){
 if($('#chartPanel').classList.contains('big'))expand();
 const s=states[active];
 benchASD=view==='bench';
 if(!benchASD){
  s.asd=true;
  if(view!=='curve')s.asdMode=view;
  pane('devices');
 }
 render();
 if(scroll){$('#asdStudyTitle').focus({preventScroll:true});$('#asdStudy').scrollIntoView({block:'center'})}
}
$('#asdMode').onchange=e=>study(e.target.value,e.target.value==='bench');
$('#asdPrior').onchange=e=>{states[active].asdPrior=e.target.checked;render()};
$('#asdEdit').onclick=()=>{
 benchASD=false;pane('devices');render();
 const target=states[active].asd?$('#asdMode'):$('#asd');
 target.focus({preventScroll:true});target.scrollIntoView({block:'center'});
};
function toggleASD(on){
 benchASD=false;
 states[active].asd=on;pane('devices');render();
}
$('#asd').onchange=e=>toggleASD(e.target.checked);
$('#gravityAfter').onchange=e=>{states[active].gravityAfter=e.target.checked;render()};
$('#independentDrop').onchange=e=>{
 const s=states[active];
 s.independentDrop=e.target.checked;
 if(s.independentDrop)s.dropShare=s.position;
 render();
};
$('#quickASD').onclick=()=>{
 toggleASD(!states[active].asd);
 if(states[active].asd)$('#asdControls').scrollIntoView({block:'nearest'});
};
$('#scenarios').innerHTML='<div class="menu-label">Replace both configurations</div>'+cases.map((c,i)=>'<button data-scenario="'+i+'">'+c.title+'<small>'+c.subtitle+'</small></button>').join('');
$('#morePlots').innerHTML='<button data-asd-view="curve">ASD pressure–flow<small>Enable ASD and inspect the model</small></button><button data-asd-view="bench">Commercial ASD profiles<small>Published bench data</small></button><button data-bmi-open>Dynamic ICP vs BMI</button>'+plots.map((p,i)=>i<4?'':'<button data-plot="'+i+'">'+(p.y==='flow'?'Flow vs '+p.label.toLowerCase():p.short)+'</button>').join('');
const controlRange=f=>controlRangeFor(states[active],f);
function rangeText(f){
 f=controlRange(f);
 const k=scale(f);
 if(k===1)return 'Range '+f.min+' to '+f.max+' '+unitOf(f);
 const {lo,hi}=inputRange(f,k);
 return 'Range ≈ '+Number(lo.toFixed(6))+' to '+Number(hi.toFixed(6))+' '+unitOf(f)+
  ' ('+f.min+' to '+f.max+' cmH₂O'+(f.unit==='R'?'·min/mL':'')+')';
}
// Long numbers can be clipped in compact number fields. Keep a readable
// copy below the slider, including for touch and screen-reader users.
function precisionNote(f,risk=false){
 const k=scale(f),value=states[active][f.id],label=inputText(f,k,value);
 const exact=inputText(f,k,value,true),note=get('exact-'+f.id);
 const rounded=Number(label)!==Number(exact);
 note.hidden=!(label.length>5||rounded&&(risk||Number(label)===0||document.activeElement===get('in-'+f.id)));
 note.textContent=note.hidden?'':'Full value · '+exact+' '+unitOf(f);
}
function syncField(f,keep=false){
 f=controlRange(f);
 const entry=get('in-'+f.id),slider=get('sl-'+f.id),k=scale(f),value=states[active][f.id]/k;
 const {lo,hi,min,max}=inputRange(f,k);
 entry.min=min;entry.max=max;
 slider.min=lo;slider.max=hi;slider.step='any';slider.value=value;
 const label=inputText(f,k,states[active][f.id]);
 if(!keep){entry.value=label;entry.removeAttribute('aria-invalid')}
 entry.title=rangeText(f);
 slider.setAttribute('aria-valuetext',String(value)+' '+unitOf(f));
 precisionNote(f);
 slider.style.setProperty('--pos',((value-lo)/(hi-lo)*100)+'%');
 get('u-'+f.id).textContent=unitOf(f);
}
for(const f of parameters){
 const entry=get('in-'+f.id),slider=get('sl-'+f.id);
 // Valid keystrokes preview the result. Save the pre-edit setting so an
 // invalid final entry cannot leave a partly typed number in the model.
 let original,limited=false;
 entry.onfocus=()=>{
  original={state:states[active],value:states[active][f.id],closing:states[active].asdClose};limited=false;
  if(entry.getAttribute('aria-invalid')!=='true'){
   const full=inputText(f,scale(f),original.value,true);
   if(scale(f)!==1||full.length>5){entry.value=full;entry.select()}
   precisionNote(f);
  }
 };
 const apply=(value,keep=false)=>{
  const s=states[active];
  if(f.id==='asdClose'&&value>s.asdOpen){
   if(keep){entry.setAttribute('aria-invalid','true');return}
   value=s.asdOpen;toast('Closing is limited to the ASD opening setting.');
  }
  s[f.id]=value;
  if(f.id==='asdOpen'){
   // Restore the original pair if a partial keystroke temporarily lowered O.
   s.asdClose=Math.min(value,keep&&original?.state===s?original.closing:s.asdClose);
   syncField(field('asdClose'));
  }
  syncField(f,keep);results()
 };
 const set=v=>{
  const k=scale(f),{lo,hi}=inputRange(controlRange(f),k);
  limited=false;
  apply(inputValue(controlRange(f),k,Math.min(hi,Math.max(lo,v))).value);
 };
 const restore=()=>{
  limited=false;
  if(original?.state===states[active]){
   if(f.id==='asdOpen')states[active].asdClose=original.closing;
   apply(original.value)
  }
  else syncField(f);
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
 entry.onkeydown=e=>{if(e.key==='Enter')entry.blur();else if(e.key==='Escape'){restore();entry.blur()}else adjust(e)};
 entry.oninput=()=>{
  const parsed=inputValue(controlRange(f),scale(f),entry.valueAsNumber);
  if(!parsed){entry.setAttribute('aria-invalid','true');return}
  entry.removeAttribute('aria-invalid');limited=parsed.limited;apply(parsed.value,true)
 };
 entry.onblur=()=>{
  if(entry.getAttribute('aria-invalid')==='true'){
   restore();
   toast(f.id==='asdClose'?'Enter a closing value between zero and the ASD opening setting.':'Invalid entry. '+entry.title+'. The previous setting was restored.',5500);
  }else if(limited){
   const bound=states[active][f.id];
   toast(f.label+' limited to '+bound+' cmH₂O'+(f.unit==='R'?'·min/mL':'')+
    ' (≈ '+Number((bound/scale(f)).toFixed(6))+' '+unitOf(f)+').',5500);
  }
  original=undefined;limited=false;syncField(f);precisionNote(f,roundingRisk(states[active],factor));
 };
}
const bench=mountBench($('#bench'),download);
$('#profile').innerHTML=Object.entries(devices).map(([k,d])=>'<option value="'+k+'">'+d.name+'</option>').join('');
$('#profile').onchange=e=>{
 snapshot();
 const s=states[active],v=configure(s,e.target.value);
 states[active]=v;
 plot=v.device==='none'?0:4;visible[active]=true;pane('devices');
 if(v.device!=='none')bench.choose(v.device);
 render();
 const changes=[];
 if(v.device!=='none'&&(v.g0!==s.g0||v.g90!==s.g90))changes.push('gravity '+v.g0+' / '+v.g90+' cmH₂O');
 if(v.open!==s.open)changes.push('fixed DP '+v.open+' cmH₂O');
 if(v.device==='blue'&&v.gravityAfter!==s.gravityAfter)changes.push('integrated valve before ASD');
 if(v.splitClose&&v.device==='none')changes.push('closing at all tilts '+fmt(v.close0/factor)+' '+unit);
 if(v.splitClose&& !limits(v,simulate(v)).valid)changes.push('review closing pressures in Time course');
 toast(letter(active)+' · '+profile(v).name+(changes.length?' · '+changes.join(', '):'')+' <button id="undo">Undo</button>',6000);
};
$('#rating').onchange=e=>{states[active].g90=Number(e.target.value);render()};
$('#dpRating').onchange=e=>{states[active].open=Number(e.target.value);render()};
$('#toBench').onclick=()=>{bench.choose(states[active].device);$('#bench').scrollIntoView({block:'start'});$('#benchMode').focus({preventScroll:true})};
function syncProfile(){
 const s=states[active],d=profile(s),absent=!!d.absent,named=!!d.ref||absent;
 $('#gravityOrientation').hidden=$('#toBench').hidden=$('#bench').hidden=absent;
 $('#noUnitInfo').hidden=!absent;
 $('#profileNote').hidden=absent;
 $('#named [data-plot="4"]').hidden=absent;
 $('#valve').hidden=absent;
 for(const id of ['g0','g90','offset','pillow','erectFlex']){
  get('in-'+id).disabled=get('sl-'+id).disabled=absent;
 }
 $('#retro').disabled=absent;
 $('#profile').value=s.device||'ideal';
 $('#named').hidden=!named;
 $('#integrated').hidden=!d.dp;
 $('#nominal').hidden=!d.ratings;
 $('#fixed').hidden=!!d.dp;
 $('#clearDP').hidden=!!d.dp;
 $('#genericHint').hidden=named;
 $('#gravityAfter').disabled=absent||!!d.dp;
 $('#gravityAfter').closest('label').hidden=absent||!!d.dp;
 $('#in-g0').closest('.field').hidden=named;
 $('#in-g90').closest('.field').hidden=!!d.ratings;
 $('#genericLabel').hidden=named;
 const dest=named?$('#namedFields'):$('#standardFields');
 if($('#fixed').parentElement!==dest){
  if(named)dest.append($('#fixed'),$('#valve'));
  else{dest.prepend($('#fixed'));dest.append($('#valve'))}
 }
 for(const [el,options,current] of [[$('#rating'),d.ratings,s.g90],[$('#dpRating'),d.dp,s.open]]){
  if(!options)continue;
  el.innerHTML=options.map(x=>'<option value="'+x+'">'+x+' cmH₂O'+(d.dp&&x===15?' · chart variant':'')+(factor!==1?' ≈ '+fmt(x/factor)+' mmHg':'')+'</option>').join('');
  el.value=current;
 }
}
// BMI graph mode belongs to the comparison, not to the IAP method.
// The time-course tab owns all physical parameters in states[A/B].
const bmiPlot=plots.findIndex(p=>p.id==='bmi:flow');
const bmiView={dynamic:false,metric:'flow',timed:false,minutes:30};
const inDynamic=()=>plot===bmiPlot&&bmiView.dynamic;
const dynamicMode=()=>inDynamic()?{minutes:bmiView.timed?bmiView.minutes:null,metric:bmiView.metric}:null;
const toChart=()=>$('#chartPanel').scrollIntoView({block:'start'});
function bmiControls(){
 const mode=dynamicMode();
 $('#bmiPanel').hidden=plot!==bmiPlot;
 $('#tc-backBMI').hidden=!mode;
 $('#simulator').classList.toggle('show-dynamic',!!mode);
 for(const b of all('[data-bmi-open]'))b.setAttribute('aria-pressed',!!mode&&mode.metric==='proximal');
 if(plot!==bmiPlot){$('#bmiReadout').hidden=true;return}
 for(const b of all('[data-mode]'))b.setAttribute('aria-pressed',(b.dataset.mode==='dynamic')===!!mode);
 $('#bmiDynamic').hidden=$('#bmiMetricBox').hidden=$('#bmiReadout').hidden=!mode;
 $('#fixedHint').hidden=!!mode;
 $('#bmiEnable').hidden=states.every(s=>s.vp&&s.bmiOn);
 for(const b of all('[data-bmi-enable]')){
  const s=states[+b.dataset.bmiEnable];
  b.hidden=s.vp&&s.bmiOn;
 }
 if(!mode)return;
 $('#bmiEdit').textContent='Edit CSF settings for '+letter(active);
 $('#bmiMetric').value=mode.metric;
 for(const b of all('[data-horizon]'))b.setAttribute('aria-pressed',(b.dataset.horizon==='time')===bmiView.timed);
 $('#bmiTimer').hidden=!bmiView.timed;
 $('#bmiRange').value=bmiView.minutes;
 $('#bmiRange').style.setProperty('--pos',bmiView.minutes/240*100+'%');
 if(document.activeElement!==$('#bmiMinutes'))$('#bmiMinutes').value=bmiView.minutes;
 $('#bmiGuide').textContent=mode.minutes===null?
 'At equilibrium, production equals native absorption plus shunt flow. Choose At time to explore how compliance affects the approach to balance.':
 'Each run starts at the initial ICP set in ICP & volume. Positive storage raises ICP, and negative storage lowers it.';
 const labels=['Initial ICP ('+unit+')',(bmiView.timed?'ICP at '+bmiView.minutes+' min':'Equilibrium ICP')+' ('+unit+')','Shunt flow (mL/min)','Native absorption (mL/min)','Production (mL/min)','Storage rate (mL/min)','CSF volume (mL)','Native absorption','Valve state'];
 const help=['Initial ICP',bmiView.timed?'ICP':'Equilibrium ICP','Shunt flow','Native absorption','Production','Storage rate','CSF volume','Native absorption','Valve state'];
 const values=[],messages=[];
 states.forEach((s,i)=>{
  if(!visible[i]||!s.vp||!s.bmiOn)return;
  try{
   const m=bmiResponse(s,mode.minutes);
   if(m.reason){messages.push(letter(i)+' · '+m.reason);return}
   values.push({id:letter(i),bmi:s.bmi,cells:[fmt(m.P0/factor),fmt(m.proximal/factor),fmt(m.flow,3),fmt(m.native,3),fmt(m.production,3),Math.abs(m.storage)<1e-9?'0.000':fmt(m.storage,3),fmt(m.volume),s.nativeOn?'On':'Off',m.status]});
  }catch(e){messages.push(letter(i)+' · '+e.message)}
 });
 const table=values.length?'<table><thead><tr><th scope="col">Selected BMI'+termButton('BMI','kg/m²')+'</th>'+values.map(v=>'<th scope="col">'+v.id+' · '+v.bmi+'</th>').join('')+'</tr></thead><tbody>'+labels.map((text,j)=>'<tr'+([1,2].includes(j)?' class="bmi-key"':'')+'><th scope="row">'+text+termButton(help[j],text.match(/\(([^)]+)\)$/)?.[1]||'')+'</th>'+values.map(v=>'<td>'+v.cells[j]+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'';
 $('#bmiReadout').innerHTML=table+messages.map(msg=>'<p class="hint">'+msg+'</p>').join('')+
 '<p class="hint">These results use the settings in <a href="#course">ICP &amp; volume</a>. Other simulator panels show instantaneous values at the imposed pressures.</p>';
}
$('#bmiMetric').onchange=e=>{bmiView.metric=e.target.value;chart()};
$('#bmiRange').oninput=e=>{bmiView.minutes=e.target.valueAsNumber;chart()};
$('#bmiMinutes').onchange=e=>{
 const x=e.target.valueAsNumber;
 if(!Number.isFinite(x)||x<0||x>240){e.target.value=bmiView.minutes;return toast('Enter a time between 0 and 240 minutes.')}
 bmiView.minutes=x;chart();
};
$('#bmiMinutes').onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){e.target.value=bmiView.minutes;e.target.blur()}};
// Native buttons sit outside the SVG, so exports stay free of controls.
function axisHelp(p,mode){
 const box=$('#axisHelp'),graph=$('#graph'),x=$('#svg [data-axis="x"]'),y=$('#svg [data-axis="y"]');
 if(!x||!y){box.replaceChildren();delete box.dataset.last;return}
 const output=mode?{flow:'Shunt flow',proximal:'ICP',native:'Native absorption',volume:'CSF volume'}[mode.metric]:
  {flow:'Flow rate',threshold:'Combined opening threshold',distal:'Distal pressure',proximal:'Proximal pressure',head:'Pressure head',total:'Open resistance'}[p.y];
 const info=(name,node)=>termButton(name,node.textContent.match(/\(([^)]+)\)$/)?.[1]||'');
 const html=info(p.label,x)+info(output,y);
 const key=JSON.stringify([p.label,output,x.textContent,y.textContent]);
 if(box.dataset.last!==key){box.innerHTML=html;box.dataset.last=key}
 const [bx,by]=box.children;
 if(!bx||!by)return;
 const r=graph.getBoundingClientRect(),xr=x.getBoundingClientRect(),yr=y.getBoundingClientRect();
 const place=(el,left,top)=>{
  el.style.left=Math.max(0,Math.min(r.width-26,left))+'px';
  el.style.top=Math.max(0,Math.min(r.height-26,top))+'px';
 };
 place(bx,xr.right-r.left+1,(xr.top+xr.bottom)/2-r.top-13);
 place(by,(yr.left+yr.right)/2-r.left-13,yr.top-r.top-26);
}
function chart(){
 if(!permittedAxis(states,plots[plot].key))plot=4;
 for(const b of all('[data-plot]')){
  b.disabled=!permittedAxis(states,plots[+b.dataset.plot].key);
  if(b.disabled)b.title='This setting has no shared continuous range across A and B.';
  else b.removeAttribute('title');
 }
 const p=plots[plot];
 bmiControls();
 $('#chartTitle').textContent=plot===bmiPlot?(inDynamic()?'BMI response':'Flow vs BMI'):p.y==='proximal'?'Intracranial pressure':p.y==='head'?'Pressure including height':p.y==='flow'?'Flow curves':p.y==='threshold'?'Opening pressure':p.y==='distal'?'Distal pressure':'Resistance curves';
 all('[data-plot]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.plot===plot&&(!inDynamic()||bmiView.metric==='flow')));
 $('#more').setAttribute('aria-pressed',plot>=4);
 all('[data-line]').forEach(b=>b.setAttribute('aria-pressed',visible[+b.dataset.line]));
 const drawn=draw(states,plot,unit,factor,visible,dynamicMode());
 if(drawn)axisHelp(p,dynamicMode());
 $('#axisHelp').hidden=!drawn;
 return drawn;
}
function card(key,label,value,units,meta){
 return '<div class="metric"><div class="metric-head"><span>'+icon(key)+'</span><div>'+label+termButton(label,units)+'</div></div><div class="primary-val"><span>'+value+'</span><small>'+units+'</small></div><div class="metric-meta">'+meta+'</div></div>'
}
function rows(){
 const beats=states.some(s=>s.pulse);
 const vals=states.map(s=>{const m=simulate(s);return {...m,...flowScales(s,m),...(beats?beatSummary(s):{})}});
 const input=[
  ['Combined opening, neutral supine',unit,...states.map(s=>(s.open+s.g0)/factor)],
  ['Combined opening, neutral erect',unit,...states.map(s=>(s.open+s.g90)/factor)],
  ['Separate closing in time course','1 = yes',...states.map(s=>+s.splitClose)],
  ...['c0','c90','closing'].map((key,i)=>[['Supine closing','Erect closing','Current closing'][i]+' (time course)',unit,...states.map((s,j)=>{const v=limits(s,vals[j]);return v.valid?v[key]/factor:null})]),
  ['Arterial ICP pulse','1 = yes',...states.map(s=>+s.pulse)],
  ['Retromastoid unit','1 = yes',...states.map(s=>s.device==='none'?null:+s.retro)],
  ...motionFields.filter(f=>states.some(s=>motionActive(s,f.id))).map(f=>[f.label,unitOf(f),...states.map(s=>motionActive(s,f.id)?s[f.id]/scale(f):null)]),
  ['VP pressure mode','1 = yes',...states.map(s=>+s.vp)],
  ['Pelvic site','1 = pelvis, 0 = upper',...states.map(s=>s.vp?+s.pelvis:null)],
  ['BMI adjustment','1 = yes',...states.map(s=>s.vp?+s.bmiOn:null)],
  ...(states.some(s=>s.vp&&s.bmiOn)?[['Published IAP regression','1 = published, 0 = custom',...states.map(s=>s.vp&&s.bmiOn?+usesRegression(s):null)]]:[]),
  ['Valsalva enabled','1 = yes',...states.map(s=>s.vp?+s.vals:null)],
  ['Height linked to angle','1 = yes',...states.map(s=>+(s.vp||s.linked))],
  ['Distal pressure linked to tilt','1 = yes',...states.map(s=>+(s.vp||s.distLinked))],
  ['Anti-siphon enabled','1 = yes',...states.map(s=>+s.asd)],
  ...(states.some(s=>s.asd)?[
   ['Custom diaphragm','1 = yes',...states.map(s=>s.asd?+(s.asdMode==='custom'):null)],
   ...(states.some(s=>s.asd&&s.asdMode==='custom')?[
    ...['asdOpen','asdClose','asdR'].map(id=>[field(id).label,unitOf(field(id)),...states.map(s=>s.asd&&s.asdMode==='custom'?s[id]/factor:null)]),
    ['ASD previously open','1 = yes',...states.map(s=>s.asd&&s.asdMode==='custom'?+s.asdPrior:null)]
   ]:[]),
   ['Gravity unit after ASD','1 = yes',...states.map(s=>s.asd&&s.device!=='none'?+s.gravityAfter:null)],
   ['Independent drop to ASD','1 = yes',...states.map(s=>s.asd?+s.independentDrop:null)],
   ['Drop to ASD','% of height',...states.map((s,i)=>s.asd?100*vals[i].dropFraction:null)]
  ]:[]),
  ...(states.some(s=>s.vp)?vpFields.map(f=>[f.label,unitOf(f),...states.map(s=>vpActive(s,f.id)?s[f.id]/scale(f):null)]):[]),
  ...fields.map(f=>[f.id==='dist'?'Distal pressure (fixed or supine)':f.label,unitOf(f),...states.map(s=>{
   if(s.device==='none'&&f.id==='offset')return null;
   if(s.vp&&['prox','dist','dist90','height','span'].includes(f.id))return null;
   if((f.id==='dist90'&&!s.distLinked)||(f.id==='height'&&s.linked)||(f.id==='span'&&!s.linked)||(['position','tissue'].includes(f.id)&&!s.asd))return null;
   return s[f.id]/scale(f)
  })])
 ];
 const output=[
 [beats?'Instantaneous flow':'Flow rate','mL/min','flow',1],['Hourly equivalent','mL/h','hour',1],
 ['Current proximal pressure',unit,'proximal',factor],
 ...(beats?[
 ['Mean ICP before cardiac pulse',unit,'meanICP',factor],['Cardiac pressure change',unit,'pulsation',factor],
 ['Lowest ICP',unit,'icpMin',factor],['Highest ICP',unit,'icpMax',factor],
 ['Flow at mean ICP','mL/min','atMean',1],['Cycle mean flow','mL/min','flowMean',1],
 ['Minimum flow','mL/min','flowMin',1],['Maximum flow','mL/min','flowMax',1],['Peak Reynolds number','','peakRe',1]]:[]),
 ...(states.some(s=>s.vp)?[
 ['Resting ICP',unit,'restICP',factor],['Upper IAP before any extra BMI adjustment',unit,'refIAP',factor],
 ['Additional BMI adjustment',unit,'bmiDelta',factor],['Resting upper IAP',unit,'restUpper',factor],['Site depth below reference','cm','siteDrop',1],
 ['Pressure from site depth',unit,'siteDelta',factor],['Valsalva ICP increment',unit,'strainICP',factor],
 ['Valsalva IAP increment',unit,'strainIAP',factor],
 ['Change in net drive from strain before ASD',unit,'strainDrive',factor]]:[]),
 ['Current distal pressure',unit,'distal',factor],['Applied neck flexion','°','flexion',1],
 ['Unit axis from horizontal','°','valveAngle',1],['Signed tilt from vertical','°','verticalAngle',1],
 ['Current vertical drop','cm','height',1],['Proximal − distal',unit,'gradient',factor],['Pressure including height',unit,'head',factor],
 ['Gravitational valve at current angle',unit,'gravity',factor],
 ['Combined opening threshold',unit,'threshold',factor],['Net drive before ASD',unit,'net',factor],
 ['Flow without ASD','mL/min','free',1],['ASD distance from inlet','cm','distance',1],
 ['Upstream threshold at ASD',unit,'beforeASD',factor],['Vertical drop to ASD','cm','drop',1],['Static margin at ASD',unit,'margin',factor],
 ...(states.some(s=>s.asd&&s.asdMode==='custom')?[
  ['Open passage flow','mL/min','series',1],['ASD regulating head',unit,'available',factor],
  ['ASD passage loss',unit,'passageLoss',factor],['ASD gate open','1 = yes','gateOpen',1]
 ]:[]),
 ['Flowing pressure loss at ASD',unit,'asdLoss',factor],
 ['Unallocated static pressure',unit,'unallocated',factor],
 ['Catheter resistance',resUnit(),'tube',factor],['Total open resistance',resUnit(),'total',factor],
 ['Pressure loss in catheter',unit,'tubeLoss',factor],['Resistive loss in valve',unit,'valveLoss',factor],
 ['Reynolds number','','re',1],
 ['Mean tube speed','m/s','velocity',1],['Dynamic pressure scale',unit,'dynamicHead',factor],
 ['Approx. laminar entrance length','cm','entryLength',1],
 ...(states.some(s=>s.vp)?[['Straight-line VP distance','cm','tipSpan',1]]:[]),
 ...(beats?[['Womersley number','','womersley',1],['Inertial time scale','ms','inertiaMs',1],['Inertial ratio ωτ','','inertiaRatio',1]]:[])
 ].map(([label,units,key,k])=>[label,units,...vals.map((v,i)=>(v[key]===undefined||(states[i].device==='none'&&['flexion','valveAngle','verticalAngle'].includes(key))||(key==='hour'&&(v.strain>0||states[i].pulse))||(!states[i].asd&&['distance','beforeASD','drop','margin','available','gateOpen','passageLoss'].includes(key))||(key==='asdLoss'&&(!states[i].asd||!v.flow)))?null:v[key]/k)]);
 return {input,output}
}
function dataTable(data,inputs=false){
 const cell=x=>x===null?'—':inputs?String(x).replaceAll('-','−'):fmt(x);
 return '<table><thead><tr><th scope="col">Quantity</th><th scope="col"><b class="dot a"></b>A</th><th scope="col"><b class="dot b"></b>B</th><th scope="col">B − A'+termButton('B − A')+'</th></tr></thead><tbody>'+data.map(([name,u,a,b])=>'<tr><td>'+name+termButton(name,u)+' <span>'+u+'</span></td><td>'+cell(a)+'</td><td>'+cell(b)+'</td><td>'+(a===null||b===null?'—':(b-a>(inputs?0:1e-9)?'+':'')+fmt(!inputs&&Math.abs(b-a)<1e-9?0:b-a))+'</td></tr>').join('')+'</tbody></table>';
}
function deviceSummary(s,m){
 const val=x=>Number(x.toFixed(2)),p=x=>val(x/factor),theta=val(s.angle)+'°';
 const d=profile(s);
 if(d.ref){
  $('#profileNote').textContent=(d.dp?'Integrated DP. ':'Separate DP. ')+
   'Horizontal gravity adds zero. '+(d.spring?'0–40 cmH₂O. Estimated onset '+(s.g90?fmt(activation(s),1)+'° from horizontal. ':'off. '):'Ideal sine projection. ')+
   'Nominal rating at '+d.ref+' mL/h used as a threshold. Flow is illustrative.'+
   (d.dp?' The IFU description lists 0, 5 and 10. Figures 21–22 also show 15 cmH₂O.':'');
 }
 const state=!s.asd?'Off':m.net<=0?'No drive':!m.flow?'Closed':m.asdLoss>0?'Limiting':'Open';
 all('[data-angle]').forEach(b=>b.setAttribute('aria-pressed',s.angle===+b.dataset.angle));
 for(const key of ['vp','vals','bmiOn','pulse','retro'])get(key).checked=s[key];
 $('#pulseControls').hidden=$('#pulseSummary').hidden=!s.pulse;
 $('#neckControls').hidden=$('#headKey').hidden=$('#neckPlot').hidden=!s.retro;
 if(s.pulse){
  const q=beatSummary(s),sc=flowScales(s,m);
  const dt=fmt(s.time,3)+' s';
  $('#beatTitle').textContent=letter(active)+' · Cardiac cycle';
  $('#beatTime').textContent=s.bpm+' bpm · '+dt+' · '+(m.strain>0?'strain held fixed':'instantaneous');
  $('#beatICP').textContent=fmt(m.proximal/factor)+' '+unit;
  $('#beatFlow').textContent=fmt(m.flow)+' mL/min';
  $('#beatAvg').textContent=fmt(q.flowMean)+' mL/min';
  $('#beatRange').textContent='ICP '+fmt(q.icpMin/factor)+' to '+fmt(q.icpMax/factor)+' '+unit+
   ' · Flow '+fmt(q.flowMin)+' to '+fmt(q.flowMax)+' mL/min. At mean ICP alone, flow is '+fmt(q.atMean)+' mL/min. Womersley number '+fmt(sc.womersley)+' · ωτ '+fmt(sc.inertiaRatio)+'. The ideal beat omits fluid inertia and phase lag.';
  $('#pulseNow').textContent='ICP '+fmt(m.proximal/factor)+' '+unit+' · Cycle '+fmt(60/s.bpm,3)+' s';
 }
 $('#vpControls').hidden=$('#vpSummary').hidden=!s.vp;
 $('#benchInputs').hidden=$('#benchTips').hidden=s.vp;
 $('#vpHint').textContent=s.vp?'Illustrative pressures replace the bench inputs for this configuration.':'Explore ICP, abdominal pressure, tip position, BMI and Valsalva.';
 if(s.vp){
  all('[data-tip]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.tip==='pelvis')===s.pelvis));
  $('#pelvicGeometry').hidden=!s.pelvis;
  $('#strainControls').hidden=!s.vals;
  $('#bmiControls').hidden=!s.bmiOn;
  const signed=x=>(x>0?'+':'')+fmt(x/factor);
  const published=usesRegression(s);
  const reference=iapPostures(s);
  $('#cobbUnit').textContent=unit;
  $('#cobbRows').innerHTML=[['Model · upper',reference.upper],['Model · '+(s.pelvis?'pelvic tip':'upper tip'),reference.tip],['Cobb · bladder',reference.bladder]]
   .map(([name,values])=>'<tr><th scope="row">'+name+termButton(name,unit)+'</th>'+values.map(v=>'<td>'+fmt(v/factor)+'</td>').join('')+'</tr>').join('');
  $('#iapMode').value=s.iapMode;
  $('#vpIAP').hidden=published;
  $('#vpEndpointTitle').textContent=published?'Supine & erect ICP':'Supine & erect ICP and IAP';
  $('#endpointHint').textContent=published?'Resting ICP varies with tilt. The published equation supplies upper IAP. Switch back to Custom baseline to restore your IAP values.':
   'Resting pressures interpolate with tilt. '+(s.bmiOn?'Enter upper IAP at BMI 25. Turn off BMI adjustment for values that already reflect BMI.':'Enter upper IAP directly. No BMI adjustment applies.');
  $('#iapRest').textContent=fmt(m.restUpper/factor)+' '+unit;
  $('#bmiNote').textContent=published?
   'Sahuquillo et al. [12] · 0.31 × '+fmt(s.bmi,1)+' − 5.5 = '+fmt(m.restUpper/HG)+' mmHg. Intraoperative estimate held constant across tilt. Depth and strain apply separately.':
   signed(m.bmiDelta)+' '+unit+' from BMI relative to 25. Edit the baseline under Supine & erect ICP and IAP. Depth and strain apply separately.';
  $('#localPressure').textContent='Tip drop '+fmt(m.height)+' cm · Local IAP '+fmt(m.distal/factor)+' '+unit;
  $('#vpTitle').textContent=letter(active)+' · '+(s.pelvis?'Pelvis':'Upper peritoneum')+' · '+unit;
  $('#vpState').textContent=theta+' · '+(m.strain>0?'Valsalva '+s.effort+'%':'Rest');
  $('#icpNow').textContent=fmt(m.proximal/factor);
  $('#iapNow').textContent=fmt(m.distal/factor);
  $('#upperNow').textContent=fmt((m.restUpper+m.strainIAP)/factor);
  if(s.vals){
   $('#strainChange').textContent=signed(m.strainDrive)+' '+unit;
   $('#strainCalculation').textContent='At '+fmt(s.effort,2)+'% · ICP '+signed(m.strainICP)+' · IAP '+signed(m.strainIAP)+' '+unit;
  }
  $('#vpBalance').textContent=(s.pelvis?'Pelvic offset '+fmt(m.siteDrop)+' cm adds '+signed(m.siteDelta)+' '+unit+' to IAP. Net change in drive '+signed(m.siteDrop-m.siteDelta)+' '+unit+'. ':'The upper peritoneum is the pressure reference. ')+
   (s.vals?'Strain adds '+signed(m.strainICP)+' to ICP and '+signed(m.strainIAP)+' to IAP ('+unit+'). Change in drive '+signed(m.strainDrive)+' '+unit+'. '+
    (m.net<=0?'No forward flow at this instant. ':'')+(s.asd?'The diaphragm also responds to local pressure. ':'')+'Snapshot only.':published?'Resting ICP follows body angle. The published upper IAP has no tilt term.':'Resting ICP and IAP follow the selected posture settings.');
 }
 $('#linked').checked=s.linked;
 $('#distLinked').checked=s.distLinked;
 $('#outletLink').hidden=!s.distLinked;
 const distLabel=s.distLinked?'Supine distal':'Distal pressure';
 $('label[for="in-dist"]').textContent=distLabel;
 $('#sl-dist').setAttribute('aria-label',distLabel+' slider');
 $('#outletNow').textContent='Distal · '+p(m.distal)+' '+unit+(s.distLinked?' at '+theta:' fixed');
 $('#outletNote').textContent=s.distLinked?'Distal pressure varies with tilt. The upright endpoint is under Posture.':'Fixed tip pressures model a bench test. Higher abdominal pressure or lower intracranial pressure can reduce upright drive.';
 $('#benchNote').textContent=s.distLinked?'The outlet follows the chosen endpoints. Inlet pressure still stays fixed.':'Fixed tip pressures can overstate upright drive. The distal link models only the outlet change. See the sitting pressure comparison in Model & evidence.';
 if(s.vp)$('#benchNote').textContent='VP scenario. ICP and local IAP are imposed independently. BMI and strain are sensitivity assumptions. The ASD external pressure stays independent.';
 const degree=x=>String(val(x)).replace('-','−')+'°';
 const signed=x=>(val(x)>0?'+':'')+degree(x);
 const tilt=signed(m.verticalAngle)+' from vertical';
 const v=limits(s,m);
 $('#combinedNow').textContent='Combined opening · supine '+fmt(v.o0/factor)+' · erect '+fmt(v.o90/factor)+' '+unit+(s.splitClose?(v.valid?' · Closing now '+fmt(v.closing/factor)+' '+unit:' · Check closing pressures'):'');
 $('#historyFlag').hidden=!states.some(x=>x.splitClose);
 $('#noUnitInfo .dynamic-link').textContent=s.splitClose?(v.valid?'Closing pressure · '+fmt(v.closing/factor)+' '+unit+' · Edit':'Check closing pressure in Time course'):'Set closing pressure and plot ICP';
 $('#axisReading').textContent=tilt;
 $('#axisDetails').textContent=degree(m.valveAngle)+' from horizontal';
 $('#axisOpening').textContent='Gravity '+fmt(m.gravity/factor)+' '+unit+' · Total '+fmt(m.threshold/factor);
 $('#axisHint').textContent='Body '+degree(s.angle)+' · Implant '+signed(s.offset)+(s.retro?' · Neck '+signed(m.flexion):' · Body-fixed')+'. Negative tilt is short of vertical, positive is past vertical.';
 const line=(a,r,color,w,dash='')=>'<path transform="rotate('+(-a)+')" d="M0 0H'+r+'" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" stroke-dasharray="'+dash+'"/>';
 $('#axisIcon').setAttribute('aria-label','Unit '+tilt+', body '+degree(s.angle)+' from horizontal, neck contribution '+degree(m.flexion));
 $('#axisIcon').innerHTML='<g transform="translate(56 56)"><circle r="50" fill="white" stroke="#dbe6eb"/><path d="M-47 0H47" stroke="#dbe6eb"/><path d="M0 -52V52" stroke="#7c90a4" stroke-width="2" stroke-dasharray="2 3"/>'+
  line(s.angle,49,'#445a70',3,'4 4')+(s.retro?line(s.angle+m.flexion,40,'#b75a04',3):'')+
  line(m.valveAngle,32,'currentColor',5)+'<circle transform="rotate('+(-m.valveAngle)+')" cx="32" r="5" fill="currentColor" stroke="white" stroke-width="1.5"/><circle r="4" fill="white" stroke="#334c62" stroke-width="2"/></g>';
 $('#offsetNow').hidden=!s.retro&&s.offset===0;
 $('#offsetNow').textContent='Unit '+tilt;
 $('#align').disabled=s.offset===0;

 $('#in-height').closest('.field').hidden=s.linked;
 $('#in-span').closest('.field').hidden=!s.linked;
 $('#headNow').textContent=s.linked?val(m.height)+' cm':'';
 $('#asd').checked=s.asd;
 $('#asdControls').hidden=!s.asd;
 $('#browseASD').hidden=s.asd;
 $('#asdMode').value=benchASD?'bench':s.asdMode;
 $('#asdIntro').textContent=s.asd?'The diaphragm responds to pressure relative to surrounding tissue.':'Enable for idealised or custom behaviour. Bench data are available separately.';
 $('#asdModeHint').textContent=benchASD?'Bench comparison only. '+letter(active)+' still uses the '+(m.custom?'custom':'idealised')+' diaphragm below.':m.custom?'Illustrative settings above external pressure. Lowering opening also caps closing.':'No intrinsic threshold or added resistance. The pressure floor equals external pressure.';
 $('#customASD').hidden=!m.custom;
 $('#asdPrior').checked=s.asdPrior;
 $('#asdPrior').disabled=s.asdOpen===s.asdClose;
 $('#asdGap').textContent='Gap '+fmt((s.asdOpen-s.asdClose)/factor)+' '+unit+'. '+(s.asdOpen===s.asdClose?'No hysteresis.':'This sets the initial state between thresholds. Pulses use repeated cycles.');
 refreshASD(s,letter(active),unit,factor,benchASD);
 $('#gravityAfter').checked=s.gravityAfter;
 $('#independentDrop').checked=s.independentDrop;
 $('#dropControls').hidden=!s.independentDrop;
 $('#deviceOrder').textContent=(d.absent?'Fixed DP → ASD':s.gravityAfter?'Fixed DP → ASD → gravity':'Fixed DP → gravity → ASD')+' · '+p(m.beforeASD)+' '+unit+' upstream threshold';
 $('#openNow').textContent=d.absent?'Fixed DP at every angle · '+p(s.open)+' '+unit:'Total at '+theta+' · '+p(s.open)+' + '+p(m.gravity)+(Math.abs(p(s.open)+p(m.gravity)-p(m.threshold))>.001?' ≈ ':' = ')+p(m.threshold)+' '+unit;
 $('#locationNow').textContent=val(m.distance)+' cm along tube · '+val(m.drop)+' cm vertical drop from inlet';
 $('#dropNow').textContent=val(m.height)+' cm';
 $('#angleNow').textContent=theta+' · '+(!s.vp&&!s.linked?'Manual height':!s.angle?'Supine':s.angle===90?'Upright':'Inclined');
 $('#thresholdNow').textContent=p(m.threshold)+' '+unit;
 $('#partsNow').textContent=d.absent?'Fixed DP only':p(s.open)+' fixed + '+p(m.gravity)+' gravity';
 $('#asdNow').textContent=state;
 $('#quickASD').setAttribute('aria-controls','asdControls');
 $('#quickASD').textContent=s.asd?'Disable ASD':'Enable ASD';
 $('#asdMeta').textContent=s.asd?(m.custom?'Custom · ':'Ideal · ')+val(s.position)+'% · '+val(m.distance)+' cm from inlet · '+(d.absent?'ASD after fixed DP':s.gravityAfter?'ASD before gravity':'ASD after gravity'):'';
 $('#asdBalance').hidden=!s.asd;
 $('#asdBalance').textContent='Without ASD, flow would be '+fmt(m.free)+' mL/min. '+
  (m.custom?'Static margin '+fmt(m.margin/factor)+' '+unit+' · '+(m.gateOpen?'ASD gate open. ':'ASD gate closed. ')+'Inlet passage loss '+fmt(m.passageLoss/factor)+' '+unit+'. ':'')+
  (m.net<=0?'There is no forward drive.':m.unallocated>0?'No flow. The remaining '+fmt(m.unallocated/factor)+' '+unit+' cannot be apportioned between closed elements.':
  m.asdLoss>0?'The flowing diaphragm loss is '+fmt(m.asdLoss/factor)+' '+unit+', leaving '+fmt(m.flow*m.total/factor)+' '+unit+' for the series resistances.':'The diaphragm does not limit this flow.');
 // Angle guide around the outlet. The marked point is a fraction of the
 // path from the inlet. In manual mode the guide shows orientation only.
 const r=s.angle*Math.PI/180,x=14+67*Math.cos(r),y=79-67*Math.sin(r),f=s.position/100;
 const guide=$('#sketch');
 guide.setAttribute('aria-label','Body angle '+theta+' from horizontal. '+(s.asd?'Diamond at '+val(s.position)+'% from the inlet.':'Anti-siphon off.'));
 guide.innerHTML='<g fill="none" stroke="#b4c6d4" stroke-width="1.4" stroke-linecap="round"><path d="M14 12V79H81" stroke-dasharray="3 4"/><path d="M14 12 A67 67 0 0 1 81 79" stroke="#d8e4ee"/>'+
 '<path d="M14 79L42 79A28 28 0 0 0 '+(14+28*Math.cos(r))+' '+(79-28*Math.sin(r))+'Z" fill="currentColor" stroke="none" opacity=".13"/>'+
 '<path d="M14 79L'+x+' '+y+'" stroke="currentColor" stroke-width="5"/>'+
 '<circle cx="14" cy="79" r="5" fill="white" stroke="currentColor" stroke-width="3"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="#234563" stroke="white" stroke-width="2"/>'+
 (s.asd?'<path transform="translate('+(x+(14-x)*f)+' '+(y+(79-y)*f)+')" d="M0 -7L7 0 0 7 -7 0Z" fill="#f9bd51" stroke="#6e4b16" stroke-width="1.5"/>':'')+'</g>';
}
function results(){
 const s=states[active],m=simulate(s);
 deviceSummary(s,m);
 $('#comparisonNames').textContent=states.map((v,i)=>letter(i)+' · '+profile(v).name+(v.asd?(v.asdMode==='custom'?' · Custom ASD':' · Ideal ASD'):'')+(v.vp?' · '+iapLabel(v):'')).join('     /     ');
 if(s.device!=='none')bench.refresh(s,active);
 const tag=m.net<=0?(m.net===0?'At threshold':'Valve closed'):m.unallocated>0?'ASD closed':m.asdLoss>0?'ASD limiting':'Valve open';
 $('#metrics').innerHTML=card('flow',s.pulse?'Flow now':'Flow rate',fmt(m.flow),'mL/min',s.pulse?'<span>At '+fmt(s.time,3)+' s</span>':m.strain>0?'<span>Strain snapshot</span>':'<span>'+fmt(m.hour,1)+' mL/h</span>')+
 card('gauge',s.asd?'Drive before ASD':'Net driving pressure',fmt(m.net/factor),unit,'<span class="status '+(m.flow>0?'':'closed')+'">'+tag+'</span>')+
 card('res','Open resistance',fmt(m.total/factor),resUnit(),m.custom?'Includes ASD '+fmt(m.intrinsic/factor):s.extra?'Tube '+fmt(m.tube/factor)+' + valve '+fmt(s.extra/factor):'Catheter only');
 $('#mobileResult').innerHTML='<div><b class="dot '+(active?'b':'a')+'"></b> '+letter(active)+' &nbsp; <strong>'+fmt(m.flow)+'</strong> mL/min</div><div>ΔP<sub>'+(s.asd?'pre-ASD':'net')+'</sub> &nbsp;<strong>'+fmt(m.net/factor)+'</strong> '+unit+'</div>';
 const warnings=[];
 states.forEach((v,i)=>{
  const o=simulate(v);
  const risk=roundingRisk(v,factor);
  if(i===active&&factor!==1)for(const f of parameters)if(scale(f)!==1)precisionNote(f,risk);
  if(risk)warnings.push(letter(i)+' · Retyping rounded mmHg values can change the flow state. Use the full values shown with the controls or export the configuration CSV.');
  if(v.vp&&o.strain>0)warnings.push(letter(i)+' · Valsalva is a pressure snapshot. The model cannot estimate volume during the manoeuvre.');
  if(usesRegression(v))warnings.push(letter(i)+' · Published regression uses an intraoperative group estimate as the upper reference at all angles. It cannot predict individual IAP.');
  else if(v.vp&&v.bmiOn&&v.bmi!==25)warnings.push(letter(i)+' · BMI is an illustrative pressure adjustment. The same numerical slope in both positions remains unvalidated.');
  if(v.g90<v.g0)warnings.push(letter(i)+' · The upright setting is below the supine setting. This inverse response is hypothetical.');
  if(o.impossible)warnings.push(letter(i)+' · '+geometryWarning(o)+'. This configuration is a mathematical extrapolation.');
  if(o.singular&&o.custom)warnings.push(letter(i)+' · Zero upstream resistance. The custom diaphragm can switch abruptly or cycle.');
  if(o.singular&&!o.custom)warnings.push(letter(i)+' · At the inlet with zero upstream resistance, the ideal ASD closes at equality and jumps to unrestricted flow above it. Retyping rounded pressures can switch states.');
  if(o.valveAngle>180)warnings.push(letter(i)+' · Beyond 180° from horizontal the model assumes zero additional gravity load. This is an extrapolation.');
  if(v.pulse&&o.re<2000&&beatSummary(v).peakRe>=2000)warnings.push(letter(i)+' · The pulse reaches Re ≥ 2,000. The laminar assumption may fail during part of the beat.');
  if(o.re>=2000)warnings.push(letter(i)+' · Re ≈ '+Math.round(o.re)+'. Laminar flow may no longer hold.');
 });
 $('#warnings').hidden=!warnings.length;
 $('#warnings').innerHTML=icon('warn')+'<div>'+warnings.map(t=>'<p>'+t+'</p>').join('')+'</div>';

 $('#balanceTag').textContent=letter(active);
 const term=(label,value,bracket=false)=>'<div class="term"><span>'+label+termButton(label,unit)+'</span><b>'+(bracket?signedTerm:fmt)(value/factor,scale(fields[0])===1&&Number.isInteger(value)?0:2)+'</b><small>'+unit+'</small></div>';
 const op=t=>'<span class="op">'+t+'</span>';
 $('#equation').innerHTML=term(s.vp||s.pulse?'ICP':'Proximal',m.proximal)+op('+')+term('Hydrostatic',m.height,true)+op('−')+term(s.vp?'Tip IAP':'Distal',m.distal,true)+op('−')+term(m.gravity?'Combined':'Opening',m.threshold)+op('=')+term(s.asd?'Pre-ASD':'Net drive',m.net);
 const data=rows();$('#table').innerHTML=dataTable(data.output);$('#inputsTable').innerHTML=dataTable(data.input,true);
 chart()
}
function render(){
 document.body.classList.toggle('editB',!!active);
 document.documentElement.style.setProperty('--active',active?'var(--b)':'var(--a)');
 all('[data-edit]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.edit===active));
 $('#duplicate span').textContent='Copy '+letter(active)+' to '+letter(1-active);
 syncProfile();parameters.forEach(f=>syncField(f));results();
}
$('#units').onchange=e=>{unit=e.target.value;factor=unit==='mmHg'?HG:1;render()};
$('#showMath').onclick=()=>{
 const s=states[active],m=simulate(s),p=x=>fmt(x/factor),n=x=>Number(x.toPrecision(6));
 const sc=flowScales(s,m);
 const scales='<h3>Flow scales</h3><p>Mean tube speed '+fmt(m.velocity,3)+' m/s · Re '+fmt(m.re,1)+' · Dynamic pressure '+p(sc.dynamicHead)+' '+unit+'. '+
  (sc.entryLength?'Approximate laminar entrance length '+fmt(sc.entryLength)+' cm. ':'')+
  (s.pulse?'Womersley number '+fmt(sc.womersley)+' · τ '+fmt(sc.inertiaMs)+' ms · ωτ '+fmt(sc.inertiaRatio)+'. ':'')+
  'These estimates do not change the calculated flow.</p>';
 const asdMath=!s.asd?'':m.custom?(
  '<h3>Custom diaphragm</h3><p>Opening '+p(m.opening)+' and closing '+p(m.closing)+' '+unit+' above tissue pressure. The prior state was '+(m.prior?'open':'closed')+'.</p>'+
  '<div class="math">M = '+p(m.proximal)+' + ('+p(m.drop)+') − '+p(m.beforeASD)+' − ('+p(s.tissue)+') = '+p(m.margin)+' '+unit+
  '<br>M − closing = '+p(m.available)+' '+unit+'<br>Rᵤ = '+n(s.extra/factor)+' + '+s.position/100+' × '+n(m.tube/factor)+' + '+n(m.intrinsic/factor)+' = '+n(m.upstream/factor)+' '+resUnit()+
  '<br>Open passage = '+n(m.series)+' mL/min</div><p>'+
  (m.net<=0?'No forward drive.':!m.gateOpen?'Closed. The static margin has not cleared the applicable threshold.':m.upstream?'The smaller of the open passage flow and (M − closing) / Rᵤ = '+n(m.available/m.upstream)+' mL/min sets flow.':'Zero upstream resistance. The open passage sets the flow.')+
  '</p><p>ASD passage loss '+p(m.passageLoss)+' '+unit+'. '+(m.flow?'Additional diaphragm loss '+p(m.asdLoss)+' '+unit+'.':'At zero flow the pressure split is unknown.')+'</p>'):('<h3>Diaphragm limit</h3><p>At '+fmt(s.position)+'% of the tubing, the projected drop is '+fmt(m.drop)+' cm. The upstream threshold includes '+(s.device==='none'||s.gravityAfter?'fixed DP only':'fixed DP and gravity')+'. The static margin is</p><div class="math">M = '+p(m.proximal)+' + ('+p(m.drop)+') − '+p(m.beforeASD)+' − ('+p(s.tissue)+') = '+p(m.margin)+' '+unit+'<br>R<sub>up</sub> = '+n(s.extra/factor)+' + '+n(s.position/100)+' × '+n(m.tube/factor)+' = '+n(m.upstream/factor)+' '+resUnit()+'</div><p>'+(m.net<=0?'There is no net forward drive. The local diaphragm margin cannot create flow.':m.margin<=0?'The static margin is zero or negative. This ideal diaphragm closes.':m.upstream===0?'The margin is positive and upstream resistance is zero. Flow is unrestricted.':!Number.isFinite(m.margin/m.upstream)?'The diaphragm cap exceeds unrestricted flow.':'The smaller of the unrestricted flow and M / R<sub>up</sub> = '+n(m.margin/m.upstream)+' mL/min sets the flow.')+'</p><p>'+(m.unallocated?'Unallocated static pressure = '+p(m.unallocated)+' '+unit+'. The model cannot localise the drop at zero flow.':m.flow?'Flowing pressure loss at ASD = '+p(m.asdLoss)+' '+unit+'.':'No flowing ASD loss is defined.')+'</p>');
 show('Calculation · Configuration '+letter(active),
 '<h3>Posture and opening pressure</h3><div class="math">h = '+(s.vp?fmt(m.baseHeight)+' + ('+fmt(m.siteDrop)+')':s.linked?s.span+' × sin('+s.angle+'°)':'manual')+' = '+fmt(m.height)+' cm<br>'+(s.device==='none'?'No gravitational device<br>G = 0 '+unit+'<br>Opening = fixed DP = '+p(s.open)+' '+unit:'Valve axis α = '+fmt(s.angle,2)+'° + '+signedTerm(s.offset)+'° + '+fmt(m.flexion)+'° neck = '+fmt(m.valveAngle)+'°<br>Signed tilt from vertical = α − 90° = '+fmt(m.verticalAngle)+'°<br>'+profile(s).name+(profile(s).spring?' · estimated spring response<br>G = max(0, '+p(s.g90)+' − '+p(40)+' × (1 − '+n(m.projection)+')) = '+p(m.gravity)+' '+unit+'<br>':'<br>G = '+p(s.g0)+' + ('+p(s.g90)+' − '+p(s.g0)+') × '+n(m.weight)+' = '+p(m.gravity)+' '+unit+'<br>')+'Combined = '+p(s.open)+' + '+p(m.gravity)+' = '+p(m.threshold)+' '+unit)+'</div>'+
 (s.vp?'<h3>VP boundary pressures</h3><p>'+iapLabel(s)+' · '+(usesRegression(s)?'Upper IAP = 0.31 × '+s.bmi+' − 5.5 = '+fmt(m.restUpper/HG)+' mmHg [12]. Only resting ICP interpolates with tilt.':'Resting endpoints interpolate with sin θ.')+' Values below in '+unit+'.</p><div class="math">ICP = resting '+p(m.restICP)+' + strain '+p(m.strainICP)+' = '+p(m.meanICP)+'<br>Tip IAP = upper reference '+p(m.refIAP)+(s.bmiOn&&!usesRegression(s)?' + BMI ('+p(m.bmiDelta)+')':'')+' + depth ('+p(m.siteDelta)+') + strain '+p(m.strainIAP)+' = '+p(m.distal)+'</div>':
 '<h3>Outlet pressure</h3><div class="math">'+(s.distLinked?p(s.dist)+' + ('+p(s.dist90)+' − '+signedTerm(s.dist/factor)+') × sin('+s.angle+'°) = ':'Fixed at ')+p(m.distal)+' '+unit+'</div>')+
 (s.pulse?'<h3>Cardiac variation</h3><div class="math">ICP = '+p(m.meanICP)+' + ('+p(s.pp/2)+') sin(2π × '+s.bpm+' × '+s.time+' / 60) = '+p(m.proximal)+' '+unit+'</div><p>Mean flow over one beat is '+fmt(beatSummary(s).flowMean)+' mL/min. The pressure balance below is for the selected instant.</p>':'')+
 '<h3>Driving pressure before ASD</h3><p>Apply the vertical head once. Subtract the outlet pressure and both opening thresholds.</p><div class="math">'+p(m.proximal)+' + ('+p(m.height)+') − ('+p(m.distal)+') − '+p(s.open)+' − '+p(m.gravity)+' = <b>'+p(m.net)+' '+unit+'</b></div>'+
 '<h3>Resistance in series</h3><p>Convert the inputs to metres and Pa·s before applying the Hagen–Poiseuille equation.</p><div class="math">R<sub>tube</sub> = 128 × '+n(s.mu/1000)+' × '+n(s.len/100)+' / (π × '+n(s.dia/1000)+'⁴)<br>= '+(m.tube*98.0665*6e7).toExponential(5)+' Pa·s/m³<br>= '+n(m.tube/factor)+' '+resUnit()+'<br>R<sub>total</sub> = '+n(m.tube/factor)+' + '+n(s.extra/factor)+(m.custom?' + '+n(m.intrinsic/factor)+' (ASD)':'')+' = <b>'+n(m.total/factor)+' '+resUnit()+'</b></div>'+
 '<h3>Flow without ASD</h3><div class="math">Q₀ = max(0, '+n(m.net/factor)+') / '+n(m.bare/factor)+' = '+n(m.free)+' mL/min</div>'+asdMath+'<div class="math">Q = <b>'+n(m.flow)+' mL/min</b>'+(s.pulse||m.strain>0?' · snapshot':' ≈ '+fmt(m.hour,1)+' mL/h')+'</div><p>The catheter pressure loss Q × R<sub>tube</sub> is '+p(m.tubeLoss)+' '+unit+'. '+(m.net<=0?'The ideal valve blocks reverse flow.':'The additional resistive loss through the valve is '+p(m.valveLoss)+' '+unit+'.')+'</p>'+scales+'<p class="note">Displayed values are rounded. Hourly equivalents require constant pressures and are omitted during strain or pulsation.</p><a href="#evidence">View model assumptions</a>');
};
function closeMenus(){all('.menu').forEach(m=>m.hidden=true);all('[data-menu]').forEach(b=>b.setAttribute('aria-expanded',false))}
function route(){
 if(location.hash==='#asd-profiles')benchASD=true;
 if(location.hash==='#asd')benchASD=false;
 const id=['examples','evidence','course'].includes(location.hash.slice(1))?location.hash.slice(1):'simulator';
 if($('#chartPanel').classList.contains('big'))expand();
 modal.close();closeMenus();
 all('.page').forEach(p=>p.hidden=p.id!==id);
 all('nav a').forEach(a=>a.hash==='#'+id?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(id==='simulator')render();
 if(id==='course')trends.refresh();
 if(id==='simulator'&&inDynamic())toChart();
 else if(id==='simulator'&&['#asd','#asd-profiles'].includes(location.hash)&&!$('#asdStudy').hidden)requestAnimationFrame(()=>$('#asdStudy').scrollIntoView({block:'center'}));
 else window.scrollTo(0,0);
}
function scenario(i){
 const choice=cases[i],target=plots.findIndex(p=>p.id===choice?.plot);
 if(!choice||target<0)return toast('This scenario has no matching plot. Choose another scenario.');
 benchASD=false;states=cloneCase(i);active=0;visible=[true,true];plot=target;
 Object.assign(bmiView,{dynamic:!!choice.dynamic,timed:false,metric:'flow',minutes:30});
 pane(choice.pane);
 if(location.hash&&location.hash!=='#simulator')location.hash='simulator';
 else {render();if(inDynamic())toChart();else window.scrollTo(0,0)}
 if(choice.diaphragm)requestAnimationFrame(()=>$('#asdStudy').scrollIntoView({block:'center'}));
 toast('Loaded '+cases[i].title.toLowerCase()+' in A and B.');
}
let pausedPanels=[];
function expand(){
 const on=$('#chartPanel').classList.toggle('big');
 const label=on?'Close expanded chart':'Expand chart';
 $('#expand').title=label;$('#expand').setAttribute('aria-label',label);
 $('#expand').innerHTML=icon(on?'x':'expand');
 if(on){
  pausedPanels=all('.mast,.intro,.controlpanel,.metrics,.posturePanel,.vp-summary,.course-banner,.asd-study,.balance,.compare,.notice,footer').filter(el=>!el.inert);
  pausedPanels.forEach(el=>el.inert=true);
 }else{
  pausedPanels.forEach(el=>el.inert=false);
  pausedPanels=[];
 }
 $('#expand').focus({preventScroll:true});chart()
}
function download(content,type,file){
 let url=URL.createObjectURL(new Blob([content],{type}));
 let a=document.createElement('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),15000);
}
function exportData(which){
 if(which!=='results'&&!chart())return toast('Open the simulator with the graph visible before exporting.');
 if(which==='figure'){
  const svg=imageString();
  if(!svg)return toast('Open the simulator with the graph visible before exporting.');
  return download(svg,'image/svg+xml;charset=utf-8','ShuntLab-chart.svg')
 }
 let {input,output}=rows();
 let rowsOut=which==='curves'?curveRows():[['Quantity','Unit','A','B'],['ASD model','',...states.map(s=>s.asd?s.asdMode:'off')],['Gravity profile','',...states.map(s=>profile(s).name)],['IAP method','',...states.map(iapLabel)],['Angular law','',...states.map(s=>s.device==='none'?'No gravitational loading':profile(s).spring?'Estimated opposing spring':'Ideal sine projection')],['Rating reference','mL/h',...states.map(s=>profile(s).ref??'')],...input,...output,
 ['Geometry valid','',...states.map(s=>simulate(s).impossible?'No':'Yes')],
 ['Model flags','',...states.map(s=>flags(s,simulate(s)).join(' | '))],
 ['Release','',release,release],
 ['Use','Idealised quasi-steady educational model only','','']];
 if(!rowsOut)return toast('Open the simulator with the graph visible before exporting.');
 let data=rowsOut.map(row=>row.map(x=>x===null?'':typeof x==='number'?String(x):'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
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
  fetch(el.href,{cache:'no-cache'}).then(async r=>{
   if(!r.ok)throw Error('Offline copy unavailable');
   const html=await r.text();
   if(!html.includes('const mod_model=')||!html.includes('</html>'))throw Error('Unexpected page');
   // A stale page must never be handed out as the current release.
   if(!html.includes("const release='"+release+"';"))
    return toast('The downloaded version differs from this simulator. Refresh the page and try again.',7000);
   download(html.slice(0,html.indexOf('</html>')+7)+'\n','text/html;charset=utf-8','ShuntLab-Offline.html');
  }).catch(()=>toast('Unable to download. <a style="color:white;text-decoration:underline" href="ShuntLab-Offline.html?v='+encodeURIComponent(release.split(' ')[1])+'" target="_blank" rel="noopener">Open the standalone page</a>'));
  return
 }
 closeMenus();
 if(el.tagName==='A'&&el.hasAttribute('download')&&el.getAttribute('href')==='#ris'){
  e.preventDefault();download(ris(),'application/x-research-info-systems;charset=utf-8','CSF-Shunt-Hydrodynamics.ris')
 }
 if(el.classList.contains('download'))return toast(refs.length+' RIS references for Zotero. <button id="viewRIS">View or copy records</button>',8000);
 if(['openRIS','viewRIS','fallback'].includes(el.id))return risFallback();
 if(el.id==='bmiEdit'&&inDynamic())trends.inspect(dynamicMode().minutes);
 if(d.asdView)return study(d.asdView);
 if(d.asdTab)return study(d.asdTab,false);
 if(d.bmiOpen!==undefined){
  plot=bmiPlot;bmiView.dynamic=true;bmiView.metric='proximal';
  chart();toChart();return;
 }
 if(d.bmiEnable!==undefined){
  snapshot();active=+d.bmiEnable;visible[active]=true;
  Object.assign(states[active],{vp:true,bmiOn:true});
  render();toast('VP pressures and BMI enabled in '+letter(active)+'. <button id="undo">Undo</button>');return;
 }
 if(d.mode){bmiView.dynamic=d.mode==='dynamic';chart();return}
 if(d.horizon){bmiView.timed=d.horizon==='time';chart();return}
 if(d.scenario!==undefined)return scenario(+d.scenario);
 if(d.export)return exportData(d.export);
 if(d.term)return explainTerm(el);
 if(d.help){const f=parameters.find(f=>f.id===d.help);return show(f.label,'<p>'+f.help+'</p><p class="note">'+rangeText(f)+'. These are exploratory limits.'+(scale(f)!==1?' Entries just beyond a converted endpoint, up to the next hundredth, are capped at the exact limit.':'')+'</p>')}
 if(d.paneLink){pane(d.paneLink);$('#in-dist').focus();return}
 if(d.pane)return pane(d.pane);
 if(d.angle!==undefined){states[active].angle=+d.angle;render();return}
 if(el.id==='clearDP'){states[active].open=0;render();return}
 if(d.edit!==undefined){benchASD=false;active=+d.edit;visible[active]=true;render();return}
 if(d.plot!==undefined&&plots[+d.plot]){plot=+d.plot;if(plot===bmiPlot)bmiView.metric='flow';chart();if(el.classList.contains('viewPlot'))$('#chartPanel').scrollIntoView({block:'center'});return}
 if(d.line!==undefined){
  const i=+d.line;
  if(visible[i]&&!visible[1-i])visible[1-i]=true;
  visible[i]=!visible[i];chart();return
 }
 if(el.id==='duplicate'){snapshot();states[1-active]={...states[active]};visible=[true,true];render();return toast('Copied '+letter(active)+' to '+letter(1-active)+'. <button id="undo">Undo</button>')}
 if(el.id==='reset'){benchASD=false;snapshot();states[active]=cloneCase(0)[active];render();return toast('Configuration '+letter(active)+' reset. <button id="undo">Undo</button>')}
 if(el.id==='undo'){states=undo;$('#toast').hidden=true;render();return}
 if(el.id==='expand')expand();
 if(el.hash&&el.hash===location.hash){e.preventDefault();route()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(modal.open)return;
  if($('.menu:not([hidden])')){let b=$('[data-menu][aria-expanded=true]');closeMenus();b?.focus()}
  else if($('#chartPanel').classList.contains('big'))expand();
 }
});
const trends=createTrends({
 current:()=>({states,active,unit,factor}),
 choose:i=>{active=i;visible[i]=true},
 units:u=>{unit=u;factor=u==='mmHg'?HG:1;$('#units').value=u},
 copy:()=>{states[1-active]={...states[active]};visible=[true,true]},
 download,toast
});
window.addEventListener('hashchange',route);
new ResizeObserver(()=>{if(!$('#simulator').hidden)chart()}).observe($('#graph'));
// Only an initial link to the worked example loads the preset. In-page
// navigation and browser Back preserve the user's edits to A and B.
if(['#asd','#asd-profiles'].includes(location.hash)){
 const i=cases.findIndex(c=>c.diaphragm);
 states=cloneCase(i);plot=1;benchASD=location.hash==='#asd-profiles';pane('devices');
}
if(location.hash==='#bmi'){
 const i=cases.findIndex(c=>c.dynamic);
 benchASD=false;states=cloneCase(i);plot=bmiPlot;bmiView.dynamic=true;pane(cases[i].pane);
}
route();
