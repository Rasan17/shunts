import {iapLabel,profile,base,display,release,geometryWarning} from './model.js';
import {courseDefaults,courseBounds,solveCourse,resting,limits,setTotals,venousBoundary} from './course.js';
import {termButton} from './terms.js';
import {icon} from './icons.js';

const letters=['A','B'],colours=['#007f80','#7342c2'];
const spec={
 initial:['Initial ICP','P'],volume:['Initial cranial CSF','mL'],production:['CSF production','mL/min'],compliance:['Compliance','C'],
 sinus:['Sinus pressure','P'],sinus0:['Supine sinus','P'],sinus90:['Erect sinus','P'],
 rout:['Outflow resistance','R'],angle:['Body angle','°'],o0:['Supine opening','P'],o90:['Erect opening','P'],
 close0:['Supine closing','P'],close90:['Erect closing','P'],duration:['Duration','min']
};
const bounds={...courseBounds,angle:[0,90],o0:[0,95],o90:[0,95]};
const format=(v,d=2)=>display(v,d);
const field=k=>'<div class="tc-field" id="tc-wrap-'+k+'"><div><label for="tc-'+k+'">'+spec[k][0]+'</label>'+termButton(['o0','o90'].includes(k)?spec[k][0]+' (total)':spec[k][0])+'</div><input id="tc-'+k+'" type="number" inputmode="decimal" step="any" required><span id="tc-unit-'+k+'"></span></div>';
const tick=(k,title)=>'<label class="checkline"><input id="tc-'+k+'" type="checkbox">'+title+'</label>';
const graph=(key,title)=>'<section class="panel tc-plot"><div class="row"><h2>'+title+termButton(title)+'</h2><span id="tc-val-'+key+'"></span></div><svg id="tc-plot-'+key+'" role="img" aria-label="'+title+' over time in minutes"></svg></section>';
// Keep the advice specific to the configuration whose starting ICP differs.
const linkTitle='Link sinus pressure to tilt';
export function equilibriumNote(r,pressure){
 if(!r.s.nativeOn||r.s.shuntOn||r.nativeEq===null||Math.abs(r.P0-r.nativeEq)<=.01)return '';
 const mode=r.s.sinusLinked?'Sinus pressure follows body tilt.':
  'Sinus pressure is fixed across postures. To vary it with posture, select “'+linkTitle+'” under Starting conditions.';
 return 'Starting ICP '+pressure(r.P0)+' differs from the unshunted equilibrium of '+pressure(r.nativeEq)+'. '+mode;
}
const markup=`
 <div class="intro">
  <div><h1>ICP &amp; CSF volume</h1><p>Time course at a fixed posture · <a href="#simulator">Edit shunt and tip settings</a></p></div>
  <div class="actions">
   <a href="#simulator" id="tc-backBMI" class="button" hidden>Return to BMI graph</a>
   <div class="unitbox"><select id="tc-units" aria-label="Time course pressure units"><option>cmH₂O</option><option>mmHg</option></select>${icon('chev')}</div>
   <button id="tc-copy" class="button">Copy A to B</button>
   <button id="tc-export" class="button primary">${icon('download')}Time series CSV</button>
  </div>
 </div>
 <div class="tc-layout">
  <aside class="panel tc-controls">
   <div class="config" role="group" aria-label="Edit time course configuration">
    <button data-tc="0"><b class="dot a"></b>Configuration A</button><button data-tc="1"><b class="dot b"></b>Configuration B</button>
   </div>
   <h3>Starting conditions</h3>
   ${field('initial')}${tick('followICP','Follow resting ICP from simulator')}
   <p class="hint" id="tc-initialHint"></p>
   ${field('volume')}${field('production')}${field('compliance')}
   <p class="hint">Compliance sets the volume change per pressure unit. The initial volume anchors the curve.</p>
   ${tick('nativeOn','Native CSF absorption')}
   <div id="tc-native">
    ${tick('sinusLinked',linkTitle)}
    ${field('sinus')}
    <div id="tc-venous" hidden>
     ${field('sinus0')}${field('sinus90')}
     <p class="hint">The starting pair balances the default VP example without a shunt. Both values are hypothetical. Tilt uses the body angle alone.</p>
    </div>
    ${field('rout')}
    <p class="hint" id="tc-equilibrium"></p>
   </div>
   <h3>Posture and valve</h3>
   ${field('angle')}
   <input class="range" type="range" min="0" max="90" step="1" id="tc-tilt" aria-label="Time course body angle slider">
   <div class="tc-angles"><button data-deg="0">Supine 0°</button><button data-deg="45">45°</button><button data-deg="90">Erect 90°</button></div>
   <p class="hint" id="tc-body"></p>
   ${tick('shuntOn','Shunt drainage')}
   <div id="tc-valve">
    <h4 id="tc-openingHeading">Combined opening pressures</h4>
    ${field('o0')}${field('o90')}
    <p class="hint" id="tc-alignmentHint">Use totals with a neutral, aligned unit. The fixed DP is already included. Tilt and neck flexion change the current threshold.</p>
    <p class="hint" id="tc-split"></p>
    ${tick('splitClose','Separate closing pressures')}
    <div id="tc-closing" hidden>
     ${field('close0')}${tick('parallelClose','Same opening–closing gap when erect')}${field('close90')}
     ${tick('priorOpen','Previously open in hysteresis range')}
     <p class="hint">Closing pressure cannot exceed opening pressure. At opening equality, a previously closed valve opens only if pressure is rising. At or below closing it stays closed unless pressure rises through opening.</p>
    </div>
   </div>
   <p id="tc-error" role="alert" hidden></p>
   <p class="hint">Angle and opening settings are shared with the simulator. Dynamic ICP on the BMI graph uses these same settings, including initial ICP, production, absorption, compliance and closing pressure.</p>
   <a class="dynamic-link" href="#evidence">Equations and limitations</a>
  </aside>
  <div class="tc-output">
   <section class="panel tc-toolbar">
    <div class="row"><div class="tc-legend"><span>A</span><span>B</span>${tick('compare','Compare A and B')}</div>${field('duration')}</div>
    <div class="tc-stats"><div><span>Opens at</span><strong id="tc-open"></strong></div><div><span>Closes at</span><strong id="tc-close"></strong></div><div><span>Vertical drop</span><strong id="tc-drop"></strong></div><div><span>Outlet pressure</span><strong id="tc-distal"></strong></div></div>
    <p id="tc-mode" class="hint"></p>
   </section>
   <div id="tc-warnings" role="status" hidden></div>
   ${graph('p','Intracranial pressure')}${graph('volume','Cranial CSF volume')}
   <section class="panel tc-cursor">
    <div class="row"><label for="tc-at">Inspect at <b id="tc-minute"></b></label><button id="tc-end" class="textbtn">Go to end</button></div>
    <input type="range" class="range" id="tc-at" min="0" max="1000" step="1" value="1000">
    <div id="tc-readout"></div>
    <p class="hint" id="tc-balance"></p>
    <div id="tc-events"></div>
   </section>
   <p class="tc-note">This illustrative single compartment uses constant compliance. The trend excludes cardiac pulsation and Valsalva. It cannot predict an individual’s ICP, ventricular size or shunt output.</p>
  </div>
 </div>
 <section class="panel tc-checks">
  <h2>Worked time courses</h2>
  <p>Load a check into the selected configuration, including its shunt settings. The other configuration is unchanged.</p>
  <div class="actions"><button class="button" data-check="balance">Production only</button><button class="button" data-check="opens">Valve opening</button><button class="button" data-check="closes">Valve closure</button><button id="tc-undo" class="textbtn" hidden>Undo example</button></div>
  <p id="tc-example"></p>
 </section>`;

function graphLayout(el,key,series,duration,unit,factor){
 const pressure=key==='p',scale=pressure?factor:1;
 const values=series.flatMap(r=>r.samples.map(z=>z[key]/scale));
 const min=Math.min(...values),max=Math.max(...values);
 const w=Math.max(270,el.clientWidth),h=Math.max(168,el.clientHeight),L=w<450?61:74,R=w-14,T=15,B=h-34;
 const spread=Math.max(max-min,.05),lo=min-.12*spread,hi=max+.12*spread;
 const X=t=>L+t/duration*(R-L),Y=v=>B-(v/scale-lo)/(hi-lo)*(B-T);
 const tickText=(v,span)=>String(+v.toFixed(span<.1?3:span<2?2:span<15?1:1)).replace('-','−');
 let svg='<title>'+(pressure?'ICP ('+unit+')':'Cranial CSF volume (mL)')+' against minutes</title>';
 for(let i=0;i<=4;i++){
  const y=B-i/4*(B-T),v=lo+i/4*(hi-lo);
  svg+='<path d="M'+L+' '+y+'H'+R+'" stroke="#dce6ef"/><text x="'+(L-9)+'" y="'+(y+4)+'" text-anchor="end">'+tickText(v,hi-lo)+'</text>';
 }
 const count=w<500?4:6;
 for(let i=0;i<=count;i++){
  const x=L+i/count*(R-L);
  svg+='<text x="'+x+'" y="'+(B+21)+'" text-anchor="'+(i===count?'end':'middle')+'">'+tickText(i*duration/count,duration)+'</text>';
 }
 if(lo<0&&hi>0)svg+='<path d="M'+L+' '+Y(0)+'H'+R+'" stroke="#839aad" stroke-dasharray="3 4"/>';
 for(const r of series){
  const colour=colours[r.index],dash=r.index&&series.length>1?' stroke-dasharray="8 5"':'';
  const path=r.samples.map((z,i)=>(i?'L':'M')+X(z.t).toFixed(3)+' '+Y(z[key]).toFixed(3)).join('');
  svg+='<path d="'+path+'" fill="none" stroke="'+colour+'" stroke-width="2.7" stroke-linejoin="round"'+dash+'/>';
  for(const e of r.events)svg+='<circle cx="'+X(e.t)+'" cy="'+Y(r.at(e.t)[key])+'" r="4.2" fill="white" stroke="'+colour+'" stroke-width="2"/>';
 }
 el.setAttribute('viewBox','0 0 '+w+' '+h);
 el.innerHTML=svg+'<g class="tc-marker"></g>';
 const marker=el.querySelector('.tc-marker');
 return {fraction:ev=>Math.max(0,Math.min(1,((ev.clientX-el.getBoundingClientRect().left)*w/el.getBoundingClientRect().width-L)/(R-L))),
  mark(time){
   const x=X(time);
   marker.innerHTML='<path d="M'+x+' '+T+'V'+B+'" stroke="#688195" stroke-dasharray="3 3"/>'+
    series.filter(r=>time<=r.end).map(r=>'<circle cx="'+x+'" cy="'+Y(r.at(time)[key])+'" r="4.5" fill="'+colours[r.index]+'" stroke="#fff" stroke-width="1.5"/>').join('');
  }};
}
export function createTrends(host){
 const page=document.getElementById('course');
 page.innerHTML=markup;
 const $=k=>document.getElementById('tc-'+k);
 let duration=30,compare=false,cursor=1,runs=[],plots={},undo=null;
 const keys=Object.keys(spec);
 const flags=['followICP','nativeOn','sinusLinked','shuntOn','splitClose','parallelClose','priorOpen'];
 const state=()=>{const {states,active}=host.current();return states[active]};
 const rangeFor=id=>{
  const s=state();
  if(s.device==='none'){
   if(id==='o0')return [0,35];
   if(id==='close0')return [0,s.open];
  }
  return bounds[id];
 };
 function divisor(key){
  const {factor}=host.current();
  return spec[key][1]==='P'||spec[key][1]==='R'?factor:spec[key][1]==='C'?1/factor:1;
 }
 function unitText(key){
  const {unit}=host.current(),u=spec[key][1];
  return u==='P'?unit:u==='R'?unit+'·min/mL':u==='C'?'mL/'+unit:u;
 }
 function valueOf(key){
  const s=state(),m=resting(s),v=limits(s,m);
  if(key==='initial'&&s.followICP)return m.proximal;
  if(key==='duration')return duration;
  if(key==='o0'||key==='o90')return v[key];
  if(key==='close90'&&s.parallelClose)return v.c90;
  return s[key];
 }
 const setText=(id,x)=>{$(id).textContent=x};
 function sync(){
  const {active,unit,factor}=host.current(),s=state(),m=resting(s);
  page.style.setProperty('--active',colours[active]);
  page.querySelectorAll('[data-tc]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.tc===active));
  $('units').value=unit;
  for(const button of page.querySelectorAll('.tc-plot .term-info')){
   button.dataset.units=button.dataset.term==='Intracranial pressure'?unit:'mL';
  }
  setText('copy','Copy '+letters[active]+' to '+letters[1-active]);
  for(const id of keys){
   const d=divisor(id),el=$(id),raw=valueOf(id)/d;
   if(document.activeElement!==el)el.value=String(+raw.toFixed(6));
   const [min,max]=rangeFor(id);el.min=min/d;el.max=max/d;
   el.title='Range '+format(+el.min,4)+' to '+format(+el.max,4)+' '+unitText(id);
   setText('unit-'+id,unitText(id));
   const help=$('wrap-'+id).querySelector('.term-info');
   if(help)help.dataset.units=unitText(id);
  }
  for(const flag of flags)$(flag).checked=s[flag];
  setText('initialHint',s.followICP?'Editing Initial ICP turns off automatic updates from the simulator.':'Manual starting pressure. Tick the box above to follow resting ICP again.');
  $('initial').setAttribute('aria-describedby','tc-initialHint');
  $('native').hidden=!s.nativeOn;
  $('wrap-sinus').hidden=s.sinusLinked;
  $('venous').hidden=!s.sinusLinked;
  const {sinus,nativeEq}=venousBoundary(s);
  const pressure=x=>format(x/factor)+' '+unit;
  setText('equilibrium',(s.sinusLinked?'At this tilt the sinus pressure is '+pressure(sinus)+'. ':'Sinus pressure stays fixed as posture changes. ')+
   (nativeEq===null?'With no production or shunt, any ICP at or below sinus pressure is steady.':'With the shunt off, ICP tends towards '+pressure(nativeEq)+'.'));
  $('valve').hidden=!s.shuntOn;
  $('closing').hidden=!s.splitClose;
  const absent=s.device==='none';
  $('wrap-o90').hidden=$('wrap-close90').hidden=$('alignmentHint').hidden=absent;
  $('parallelClose').closest('label').hidden=absent;
  $('parallelClose').disabled=absent;
  $('close90').disabled=absent||s.parallelClose;
  setText('openingHeading',absent?'Fixed valve':'Combined opening pressures');
  $('wrap-o0').querySelector('label').textContent=absent?'Fixed DP opening':spec.o0[0];
  $('wrap-close0').querySelector('label').textContent=absent?'Closing pressure':spec.close0[0];
  $('compare').checked=compare;
  $('tilt').value=s.angle;
  $('tilt').style.setProperty('--pos',s.angle/90*100+'%');
  page.querySelectorAll('[data-deg]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.deg===s.angle));
  setText('body',absent?'No gravitational device. Body tilt still affects linked height and pressure settings.':'Unit '+format(m.valveAngle,1)+'° from horizontal · '+format(m.verticalAngle,1)+'° from vertical. '+(s.retro?'Neck contribution '+format(m.flexion,1)+'°.':'Body-fixed unit.'));
  const d=profile(s);
  $('o0').disabled=!!d.ref;
  $('o90').disabled=absent||!!d.ref;
  setText('split',absent?'One opening pressure and one closing pressure apply at every tilt.':d.name+' · Fixed DP '+format(s.open/factor)+' + gravity '+format(s.g0/factor)+' / '+format(s.g90/factor)+' '+unit+' at 0° / 90°. '+(d.ref?'Edit this profile under Valves & ASD. Closing and hysteresis are hypothetical.':'Editing totals preserves fixed DP where possible.'));
 }
 const residualText=x=>x===0?'0':x.toExponential(2).replaceAll('-','−');
 function mark(){
  if(!runs.length)return;
  const {unit,factor}=host.current(),time=cursor*duration;
  $('at').value=cursor*1000;$('at').style.setProperty('--pos',100*cursor+'%');
  setText('minute',format(time,3)+' min');
  const rows=runs.map(r=>[letters[r.index],time>r.end?null:r.at(time)]);
  for(const key of ['p','volume']){
   plots[key].mark(time);
   const scale=key==='p'?factor:1;
   setText('val-'+key,rows.map(([id,v])=>id+' '+(v?format(v[key]/scale):'stopped')).join('   ·   ')+' '+(key==='p'?unit:'mL'));
  }
  $('readout').innerHTML=rows.map(([id,z])=>'<div class="tc-totals"><b>'+id+' · '+(z?z.status:'Stopped')+'</b>'+(z?
   '<span>Shunt flow'+termButton('Shunt flow','mL/min')+' <b>'+format(z.flow,3)+' mL/min</b></span><span>Produced'+termButton('Produced','mL')+' <b>'+format(z.produced)+' mL</b></span><span>Absorbed'+termButton('Absorbed','mL')+' <b>'+format(z.absorbed)+' mL</b></span><span>Shunted'+termButton('Shunted','mL')+' <b>'+format(z.shunted)+' mL</b></span><span>Residual'+termButton('Residual','mL')+' <b>'+residualText(z.residual)+' mL</b></span>':'')+'</div>').join('');
 }
 function draw(){
  if(page.hidden||!runs.length)return;
  const {unit,factor}=host.current();
  for(const key of ['p','volume']){
   const el=$('plot-'+key);
   plots[key]=graphLayout(el,key,runs,duration,unit,factor);
   const inspect=event=>{cursor=plots[key].fraction(event);mark()};
   el.onpointerdown=inspect;
   el.onpointermove=e=>{if(e.pointerType==='mouse'||e.buttons)inspect(e)};
  }
  mark();
 }
 function refresh(){
  if(page.hidden)return;
  sync();
  const {states,active,unit,factor}=host.current(),list=compare?[0,1]:[active];
  const s=states[active],m=resting(s),v=limits(s,m),pressure=x=>format(x/factor)+' '+unit;
  setText('open',s.shuntOn?pressure(v.opening):'Off');
  setText('close',s.shuntOn?(v.valid?pressure(v.closing):'Check input'):'Off');
  setText('drop',format(m.height)+' cm');
  setText('distal',pressure(m.distal));
  setText('mode',letters[active]+' · '+s.angle+'° body tilt · '+(s.vp?'VP '+(s.pelvis?'pelvis':'upper peritoneum')+' · '+iapLabel(s):'Bench outlet')+' · '+(s.asd?(s.device==='none'?'Fixed DP → ASD':s.gravityAfter?'Fixed DP → ASD → gravity':'Fixed DP → gravity → ASD')+' · Drop to ASD '+format(m.drop)+' cm':'ASD off')+(m.custom?' · Custom diaphragm O/C '+format(m.opening/factor)+' / '+format(m.closing/factor)+' '+unit+' · ASD inlet resistance '+format(m.intrinsic/factor)+' '+unit+'·min/mL':'')+' · Open resistance '+format(m.total/factor,3)+' '+unit+'·min/mL. '+(s.device==='none'?'Only the fixed valve sets the thresholds.':'Pressure thresholds refer to the combined valve.'));
  const problems=[],warnings=[];
  runs=[];
  for(const i of list){
   try{
    const r=solveCourse(states[i],duration);r.index=i;runs.push(r);
    const label=letters[i]+' · ',z=r.m;
    if(r.maxResidual>1e-7)warnings.push(label+'Volume balance residual exceeds 10⁻⁷ mL. Check the exported series before interpreting the result.');
    const note=equilibriumNote(r,pressure);
    if(note)warnings.push(label+note);
    if(r.s.shuntOn&&r.s.asd&&r.s.gravityAfter&&r.lim.closing<r.lim.opening)
     warnings.push(label+'Closing threshold before ASD '+pressure(r.upstreamClosing)+'. The model assigns the opening–closing gap to fixed DP first, then gravity.');
    if(z.impossible)warnings.push(label+geometryWarning(z)+'.');
    if(r.s.pulse||r.s.vals&&r.s.vp)warnings.push(label+'Resting trend excludes the cardiac wave and Valsalva increments.');
    if(r.stopped)warnings.push(label+r.stopped+' Stopped at '+format(r.end,4)+' min. The curve beyond this point is undefined.');
    if(r.boundary)warnings.push(label+'The ideal zero-resistance diaphragm is at its switching boundary. Flow is an average that balances production and absorption.');
    if(r.s.g90<r.s.g0||r.lim.c90<r.lim.c0)warnings.push(label+'An inverse orientation response is hypothetical.');
    if(r.s.shuntOn&&r.s.asd&&r.m.upstream===0&&!r.boundary)warnings.push(label+'An ideal diaphragm at zero upstream resistance has a flow discontinuity.');
    if(z.valveAngle>180)warnings.push(label+'Beyond 180° zero additional gravity load is an extrapolation.');
    if(r.samples.some(row=>row.flow*4*1000/(6e7*Math.PI*(r.s.dia/1000)*(r.s.mu/1000))>=2000))warnings.push(label+'Peak Reynolds number reaches 2,000. Laminar flow may fail.');
    if(r.samples.some(row=>Math.abs(row.p-r.P0)>10))warnings.push(label+'Large pressure excursion. Constant compliance is a local approximation.');
   }catch(e){problems.push(letters[i]+' · '+e.message)}
  }
  setText('error',problems.join(' '));$('error').hidden=!problems.length;
  setText('warnings',[...problems,...warnings].join(' '));$('warnings').hidden=!warnings.length&&!problems.length;
  $('export').disabled=!!problems.length;
  if(problems.length){
   runs=[];for(const k of ['p','volume']){setText('plot-'+k,'');setText('val-'+k,'Check inputs')}
   for(const k of ['readout','events','minute','balance'])setText(k,'');
   return;
  }
  setText('balance','Residual = produced − absorbed − shunted − change in volume. Largest absolute residual in exported samples · '+runs.map(r=>letters[r.index]+' '+residualText(r.maxResidual)+' mL').join(' · '));
  setText('events',runs.map(r=>letters[r.index]+' · '+(r.events.length?r.events.map(e=>e.kind+' at '+format(e.t,4)+' min, ICP '+pressure(e.p)).join(' · '):r.s.shuntOn?'Valve remains '+r.start.status.toLowerCase()+'.':'Shunt off.')).join('   '));
  draw();
 }
 function warn(txt){setText('error',txt);$('error').hidden=false;host.toast(txt)}
 function apply(key,x){
  const s=state();
  if(key==='duration')duration=x;
  else if(key==='o0'||key==='o90'){
   const low=key==='o0'?x:s.open+s.g0,high=s.device==='none'?low:key==='o90'?x:s.open+s.g90;
   Object.assign(s,setTotals(s,low,high));
  }else{
   if(key==='initial')s.followICP=false;
   s[key]=x;
  }
 }
 for(const key of keys){
  const el=$(key);
  let original;
  el.onfocus=()=>{original=valueOf(key)/divisor(key);el.value=String(original);el.select()};
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}if(e.key==='Escape'){el.value=String(original);el.blur()}};
  el.onchange=()=>{
   const x=el.valueAsNumber,d=divisor(key),[lo,hi]=rangeFor(key);
   if(x===original)return;
   try{
    if(!Number.isFinite(x)||x<lo/d-1e-8||x>hi/d+1e-8)throw RangeError(el.title);
    apply(key,Math.max(lo,Math.min(hi,x*d)));
    refresh();
   }catch(e){el.value=String(valueOf(key)/d);warn(e.message)}
  };
  el.onblur=()=>{el.value=String(+(valueOf(key)/divisor(key)).toFixed(6))};
 }
 for(const id of flags)$(id).onchange=()=>{
  const s=state(),on=$(id).checked;
  if(id==='followICP'&&!on)s.initial=resting(s).proximal;
  if(id==='splitClose'&&on){
   const low=s.open+s.g0,high=s.open+s.g90;
   if(!limits({...s,splitClose:true},resting(s)).valid){
    s.close0=low;s.close90=high;s.parallelClose=true;
   }
  }
  if(id==='parallelClose'&&!on)s.close90=Math.min(s.open+s.g90,Math.max(0,limits(s,resting(s)).c90));
  s[id]=on;refresh();
 };
 $('compare').onchange=()=>{compare=$('compare').checked;refresh()};
 $('tilt').oninput=()=>{state().angle=+$('tilt').value;refresh()};
 $('units').onchange=()=>{host.units($('units').value);refresh()};
 $('at').oninput=()=>{cursor=+$('at').value/1000;mark()};
 $('end').onclick=()=>{cursor=1;mark()};
 $('copy').onclick=()=>{host.copy();compare=true;refresh();host.toast('Copied the selected configuration and its time settings.')};
 page.querySelectorAll('[data-tc]').forEach(b=>b.onclick=()=>{host.choose(+b.dataset.tc);refresh()});
 page.querySelectorAll('[data-deg]').forEach(b=>b.onclick=()=>{state().angle=+b.dataset.deg;refresh()});
 page.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>{
  const {active}=host.current(),choice=b.dataset.check;
  undo={active,state:{...state()},duration,compare};$('undo').hidden=false;
  Object.assign(state(),base,courseDefaults,choice==='balance'?{shuntOn:false,nativeOn:false}:choice==='opens'?{prox:4,splitClose:true,nativeOn:false}:{splitClose:true,sinus:0,rout:5});
  duration=30;compare=false;cursor=1;
  setText('example',choice==='balance'?'Without drainage, 0.33 mL/min adds 9.90 mL in 30 min.':choice==='opens'?'Starting at 4 cmH₂O, the valve opens after 3.0303 min.':'Opening at 5 and closing at 3 cmH₂O lets the valve close after 3.5111 min.');
  refresh();page.scrollIntoView({block:'start'});
 });
 $('undo').onclick=()=>{
  if(!undo)return;
  host.choose(undo.active);host.current().states[undo.active]=undo.state;
  duration=undo.duration;compare=undo.compare;undo=null;$('undo').hidden=true;setText('example','');refresh();
 };
 $('export').onclick=()=>{
  if(!runs.length)return;
  const {factor,unit}=host.current();
  const rows=[['Configuration','Time (min)','ICP ('+unit+')','Cranial CSF (mL)','Production (mL/min)','Shunt (mL/min)','Absorption (mL/min)','Produced (mL)','Shunted (mL)','Absorbed (mL)','Valve state','Opening ('+unit+')','Closing ('+unit+')','Body angle (deg)','Unit angle from horizontal (deg)','Event','Release','Assumptions and flags (first row)','Settings in base units (first row)','Balance residual (mL)','Sinus pressure ('+unit+')','Unshunted equilibrium ICP ('+unit+')','Closing before ASD ('+unit+')','Drop to ASD (cm)','IAP method','Resting distal pressure ('+unit+')','Initial ICP source']];
  for(const r of runs){
   r.samples.forEach((z,j)=>rows.push([letters[r.index],z.t,z.p/factor,z.volume,r.s.production,z.flow,z.native,z.produced,z.shunted,z.absorbed,z.status,
    r.s.shuntOn?r.lim.opening/factor:'',r.s.shuntOn?r.lim.closing/factor:'',r.s.angle,r.s.device==='none'?'':r.m.valveAngle,
    r.events.filter(e=>e.t===z.t).map(e=>e.kind).join(' + ')||(z.t===r.end&&r.stopped?'Volume depleted':''),release,
    j?'':'Educational trend. Fixed posture, constant compliance, no pulsation or strain. '+$('warnings').textContent,
    j?'':JSON.stringify({...r.s,initial:r.P0,pressureUnit:'cmH2O',complianceUnit:'mL/cmH2O',duration,pulse:false,vals:false,close0:r.lim.c0,close90:r.lim.c90}),
    z.residual,r.s.nativeOn?r.sinus/factor:'',r.nativeEq===null?'':r.nativeEq/factor,
    r.s.shuntOn&&r.s.asd?r.upstreamClosing/factor:'',r.s.shuntOn&&r.s.asd?r.m.drop:'',iapLabel(r.s),r.m.distal/factor,r.s.followICP?'Resting simulator ICP':'Manual']));
  }
  const content=rows.map(row=>row.map(v=>typeof v==='number'?String(v):'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
  host.download('\ufeff'+content+'\r\n','text/csv;charset=utf-8','ShuntLab-time-course.csv');
 };
 new ResizeObserver(draw).observe($('plot-p'));
 return {refresh,inspect(time){
  if(time!==null){
   duration=Math.max(duration,time);
   cursor=time/duration;
  }
 }};
}
