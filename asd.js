import {simulate,display,release,geometryWarning} from './model.js';
// Pairs from Freimann et al. (2014), abstract, results. Errors are reported
// ± values. Neither their distribution nor a path between points is assumed.
export const asdDOI='10.1007/s00701-014-2201-y';
export const commercial={
 dc:{name:'Medtronic Delta Chamber',short:'Delta Chamber',type:'Membrane',color:'#007976',points:[[2.6,.1],[4,.3]]},
 iasd:{name:'Integra Anti-Siphon Device',short:'Integra ASD',type:'Membrane',color:'#7740c1',points:[[2.5,.2],[.8,.4]]},
 sg:{name:'Codman SiphonGuard',short:'SiphonGuard',type:'Flow regulator',color:'#a45415',points:[[.8,.2],[.2,.1]]}
};
export function benchPoints(key,compare=false){
 if(!Object.hasOwn(commercial,key))throw RangeError('Choose a published ASD profile.');
 return (compare?Object.keys(commercial):[key]).flatMap(id=>{
  const d=commercial[id];
  return d.points.map(([flow,spread],j)=>({id,name:d.name,type:d.type,inflow:10,suction:j?-20:0,flow,spread}));
 });
}
// Vary the proximal pressure only. M is the local zero-flow pressure relative
// to tissue, so D changes one-for-one with M. No valve thresholds are refitted.
export function asdPoint(m,x){
 const D=m.net+(x-m.margin);
 const passage=Math.max(0,D)/m.total;
 const conducting=m.upstream>0?Math.min(passage,Math.max(0,x-m.closing)/m.upstream):passage;
 const rising=x>m.opening+1e-10?conducting:0;
 const falling=x>m.closing+1e-10?conducting:0;
 return {x,proximal:m.proximal+(x-m.margin),passage,rising,falling,conducting};
}
export function pressureSweep(m){
 const d=m.margin-m.net;
 const cross=m.total>m.upstream?m.closing+(m.closing-d)*m.upstream/(m.total-m.upstream):null;
 const low=Math.floor(Math.min(-2,m.margin-2,m.closing-3));
 const high=Math.ceil(Math.max(12,m.margin+4,m.opening+6,d+6));
 const grid=new Set([m.margin,m.opening,m.closing]);
 for(let j=0;j<=240;j++)grid.add(low+(high-low)*j/240);
 for(const x of [cross,d,m.opening+1e-7,m.closing+1e-7])if(Number.isFinite(x)&&x>=low&&x<=high)grid.add(x);
 const rows=[...grid].sort((a,b)=>a-b).map(x=>asdPoint(m,x));
 return {low,high,rows,cross};
}
const svgText=(x,y,t,color='#415875',anchor='middle',size=13)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+color+'" font-size="'+size+'">'+t+'</text>';
const line=(x,y,X,Y,c='#d3deeb',extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" '+extra+'/>';
const dot=(x,y,c,r=4,fill=c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke-width="2" stroke="'+c+'" fill="'+fill+'"/>';
const num=x=>Math.abs(x)<1e-9?'0':Number(x.toPrecision(4)).toString().replace('-','−');
const teal='#007d7b',plum='#7641bb',slate='#667c94';
const csv=rows=>'\ufeff'+rows.map(row=>row.map(x=>typeof x==='number'?x:'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
function frame(width,height,max,ylabel){
 const left=52,right=width-22,top=33,bottom=height-53;
 const step=10**Math.floor(Math.log10(max/4));
 const bound=4*Math.ceil(max/4/step*4)*step/4;
 const Y=y=>bottom-y*(bottom-top)/bound;
 let svg=svgText(left,17,ylabel,'#2e4661','start',14);
 for(let j=0;j<=4;j++){
  const v=j*bound/4;
  svg+=line(left,Y(v),right,Y(v),'#cedde9',j?'stroke-dasharray="4 4"':'')+svgText(left-8,Y(v)+4,num(v),slate,'end',12);
 }
 return {left,right,top,bottom,Y,svg};
}
export function curveSVG(m,sweep,x,unit,k,width=680,height=325){
 const {low,high,rows}=sweep;
 const {left,right,top,bottom,Y,svg}=frame(width,height,Math.max(.1,rows.at(-1).passage*1.02),'Flow (mL/min)');
 const X=v=>left+(v-low)/(high-low)*(right-left);
 let g=svg;
 const target=(high-low)/k/(width<450?4:7);
 const mag=10**Math.floor(Math.log10(target));
 const spacing=[1,2,2.5,5,10].find(v=>v*mag>=target)*mag;
 const first=Math.ceil(low/k/spacing);
 const count=Math.floor(high/k/spacing)-first;
 for(let j=0;j<=count;j++){
  const v=(first+j)*spacing*k;
  g+=svgText(X(v),bottom+18,num(v/k),slate,j===count?'end':'middle',12);
 }
 g+=svgText((right+left)/2,height-5,'Static margin at ASD ('+unit+')','#354e65','middle',width<370?12:14);
 const a=X(m.closing),b=X(m.opening);
 if(b>a)g+='<rect x="'+a+'" y="'+top+'" width="'+(b-a)+'" height="'+(bottom-top)+'" fill="#8356bf" opacity=".10"/>';
 for(const [v,c] of [[a,plum],[b,teal]])g+=line(v,top,v,bottom,c,'stroke-dasharray="3 4"');
 if(b-a>86)g+=svgText((a+b)/2,top+16,'Hysteresis',plum);
 if(a-left>53&&b>a)g+=svgText(a-5,top+16,'Closes',plum,'end',12);
 if(right-b>65)g+=svgText(b+5,top+16,b>a?'Opens':'Threshold',teal,'start',12);
 const path=(coords,c,attr)=>'<path d="'+coords.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(3)+' '+Y(y).toFixed(3)).join('')+'" fill="none" stroke="'+c+'" '+attr+'/>';
 g+=path(rows.map(z=>[z.x,z.passage]),slate,'stroke-width="5" stroke-dasharray="2 5"');
 for(const [field,t,c,attr] of [['rising',m.opening,teal,'stroke-width="3.4"'],['falling',m.closing,plum,'stroke-width="2.2" stroke-dasharray="7 6"']]){
  const above=rows.filter(z=>z.x>t+1e-10).map(z=>[z.x,z[field]]);
  const q=asdPoint(m,t).conducting;
  g+=path([[low,0],[t,0]],c,attr)+path([[t,q],...above],c,attr);
  if(q>0)g+=line(X(t),Y(0),X(t),Y(q),c,'stroke-dasharray="2 3"')+dot(X(t),Y(q),c,4,'white');
  g+=dot(X(t),Y(0),c,3);
 }
 const z=asdPoint(m,x);
 g+=line(X(x),top,X(x),bottom,'#364d61','stroke-dasharray="4 4"')+dot(X(x),Y(z.falling),plum,6,'white')+dot(X(x),Y(z.rising),teal,3);
 return g;
}
export function benchSVG(points,unit,k,width=680,height=325){
 const {left,right,Y,svg,bottom}=frame(width,height,Math.max(...points.map(q=>q.flow+q.spread))*1.03,'Flow (mL/min)');
 let g=svg;
 for(let j=0;j<2;j++){
  const group=points.filter(q=>q.suction===(j?-20:0));
  const cx=left+(right-left)*(j?.75:.25);
  g+=svgText(cx,bottom+19,num((j?-20:0)/k));
  group.forEach(({id,flow,spread},i)=>{
   const c=commercial[id].color;
   const x=cx+(i-(group.length-1)/2)*Math.min(33,(right-left)/8);
   const y0=Y(flow-spread),y1=Y(flow+spread);
   g+='<g><title>'+commercial[id].name+' · '+flow+' ± '+spread+' mL/min</title>'+line(x,y0,x,y1,c,'stroke-width="2"')+line(x-5,y0,x+5,y0,c)+line(x-5,y1,x+5,y1,c)+dot(x,Y(flow),c,4)+svgText(x,y1-9,flow.toFixed(1),c,'middle',12)+'</g>';
  });
 }
 return g+svgText((left+right)/2,height-5,'Siphoning pressure ('+unit+')','#354e65','middle',width<370?12:14);
}

export function mountASD(download){
 const el=id=>document.getElementById('asd'+id),panel=el('Study'),plot=el('Plot'),slider=el('Probe');
 let ctx,inspected=null,oldWidth=0;
 const benchHTML=(points,device,k)=>'<table><thead><tr><th>Bench flow<br>(mL/min)</th><th>0</th><th>'+num(-20/k)+'</th></tr></thead><tbody>'+
 points.filter(z=>z.suction===0).map(({id})=>{
  const d=commercial[id];
  return '<tr'+(id===device?' class="selected"':'')+'><th scope="row" style="color:'+d.color+'">'+d.short+'</th>'+d.points.map(([v,e])=>'<td>'+v.toFixed(1)+' ± '+e.toFixed(1)+'</td>').join('')+'</tr>';
 }).join('')+'</tbody></table>';
 function draw(){
  if(!ctx||panel.hidden)return;
  const {m,unit,k,bench,sweep,points}=ctx;
  const x=inspected??m.margin;
  const width=Math.max(242,Math.round(el('PlotFrame').clientWidth)),height=width<480?276:312;
  oldWidth=width;
  plot.setAttribute('viewBox','0 0 '+width+' '+height);
  plot.setAttribute('aria-label',bench?'Published flows under two suction conditions. Values and variation follow in the table.':'Flow as inlet pressure rises or falls. Inspect pressure with the slider below.');
  plot.innerHTML=bench?benchSVG(points,unit,k,width,height):curveSVG(m,sweep,x,unit,k,width,height);
  if(bench)return;
  slider.min=sweep.low;slider.max=sweep.high;slider.value=x;
  slider.style.setProperty('--pos',100*(x-sweep.low)/(sweep.high-sweep.low)+'%');
  slider.setAttribute('aria-valuetext',display(x/k)+' '+unit);
  const z=asdPoint(m,x);
  const status=q=>q===0?(z.passage===0?'No drive':'Closed'):q<z.passage-1e-10?'Restricted':'Unrestricted';
  el('Values').innerHTML='<div>'+(inspected===null?'Current margin':'Test margin')+'<b>'+display(x/k)+' '+unit+'</b>Inlet '+display(z.proximal/k)+' '+unit+'</div>'+
   ['rising','falling'].map((dir,j)=>'<div>'+(j?'Falling':'Rising')+'<b>'+display(z[dir])+' mL/min</b>'+status(z[dir])+'</div>').join('');
 }
 function refresh(s,id,unit,k,bench,reset=true){
  panel.hidden=!s.asd&&!bench;
  if(panel.hidden){ctx=null;return}
  const m=simulate(s),device=el('BenchDevice').value,d=commercial[device],points=benchPoints(device,el('Compare').checked);
  if(reset)inspected=null;
  ctx={s,id,unit,k,bench,m,points,sweep:pressureSweep(m)};
  for(const b of panel.querySelectorAll('[data-asd-tab]'))b.setAttribute('aria-pressed',b.dataset.asdTab===(bench?'bench':s.asdMode));
  el('Inspect').hidden=el('ModelOpts').hidden=bench;
  el('BenchOpts').hidden=!bench;
  el('Edit').textContent=bench?'Back to simulator':'Edit settings';
  el('Caption').textContent=bench?'Published bench measurements':'Configuration '+id+' · '+(m.custom?'Custom diaphragm':'Idealised diaphragm');
  if(bench){
   el('Protocol').textContent=d.type+' · Inflow held at '+num(10/k)+' '+unit+'. Only the two tested suction settings are shown. Simulator '+id+' stays '+(!s.asd?'off':m.custom?'custom':'idealised')+'.';
   el('Data').innerHTML=benchHTML(points,device,k)+'<p class="asd-source">'+d.name+' · Flow '+(d.points[1][0]>d.points[0][0]?'rose':'fell')+' from '+d.points[0][0].toFixed(1)+' to '+d.points[1][0].toFixed(1)+' mL/min as suction increased.</p>';
   el('Caution').innerHTML='<a href="https://doi.org/'+asdDOI+'" target="_blank" rel="noopener">Freimann et al. (2014) [10]</a> · Whiskers reproduce the reported ± values. Points within each group share one pressure. These data do not identify opening, closing or hysteresis. They are excluded from simulator calculations.';
  }else{
   const p=v=>display(v/k);
   el('GraphText').textContent='Opening '+p(m.opening)+' · Closing '+p(m.closing)+' '+unit+' above external pressure. '+(m.opening>m.closing?'The shaded band shows where history matters. ':'Both pressure directions coincide. ')+
   'The dotted line shows flow with all series resistance and no diaphragm restriction.';
   const d=m.margin-m.net;
   const edge=Math.max(d,m.opening);
   const cross=ctx.sweep.cross;
   let stages='On rising pressure, flow begins above '+p(edge)+' '+unit+'. ';
   if(m.closing<=d||!m.upstream||cross!==null&&cross<=edge)stages+='The diaphragm adds no further restriction once flow starts.';
   else if(cross===null||cross>ctx.sweep.high)stages+='The diaphragm restricts all positive flows in this range.';
   else stages+='The diaphragm restricts flow up to '+p(cross)+' '+unit+', then the open passage sets the flow.';
   el('Data').innerHTML='<p class="asd-source">'+stages+'</p><p class="asd-source">Current flow <strong>'+display(m.flow)+' mL/min</strong> · Without ASD <strong>'+display(m.free)+' mL/min</strong>. '+(m.custom?'The open passage includes the ASD inlet resistance. ':'')+'Inspecting a pressure leaves the configuration unchanged.</p>';
   el('Caution').textContent=(m.impossible?'Geometry warning. '+geometryWarning(m)+'. Values are extrapolations. ':'')+'Teaching model. The sweep varies proximal pressure with posture and outlet fixed. Static margin is the pressure available above tissue before resistive losses. Unrestricted means the diaphragm adds no further limit.';
  }
  draw();
 }
 for(const name of ['Compare','BenchDevice'])el(name).onchange=()=>{const {s,id,unit,k}=ctx;refresh(s,id,unit,k,true)};
 slider.oninput=()=>{inspected=slider.valueAsNumber;draw()};
 slider.onkeydown=e=>{
  if(['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'].includes(e.key)){
   e.preventDefault();const {low,high}=ctx.sweep;
   inspected=Math.min(high,Math.max(low,slider.valueAsNumber+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?1:.1)*ctx.k));draw();
  }
 };
 el('NowButton').onclick=()=>{inspected=null;draw()};
 plot.onclick=e=>{
  if(!ctx||ctx.bench)return;
  const {low,high}=ctx.sweep,r=plot.getBoundingClientRect();
  const t=Math.min(1,Math.max(0,((e.clientX-r.left)*oldWidth/r.width-52)/(oldWidth-74)));
  inspected=low+(high-low)*t;draw();
 };
 new ResizeObserver(()=>{if(oldWidth!==Math.round(el('PlotFrame').clientWidth))draw()}).observe(el('PlotFrame'));
 el('CSV').onclick=()=>{
  const {points,sweep,unit,k,bench,s,id,m}=ctx;
  const rows=bench?[['Profile','Mechanism','Inflow ('+unit+')','Siphoning ('+unit+')','Flow (mL/min)','Reported ± (mL/min)','DOI','Release'],
    ...points.map(q=>[q.name,q.type,q.inflow/k,q.suction/k,q.flow,q.spread,asdDOI,release])]:
   [['Static margin ('+unit+')','Proximal ('+unit+')','Rising (mL/min)','Falling (mL/min)','Open passage (mL/min)','ASD model','Configuration','Release','Geometry','Settings in cmH2O (first row)'],
   ...sweep.rows.map((z,j)=>[z.x/k,z.proximal/k,z.rising,z.falling,z.passage,s.asdMode,id,release,geometryWarning(m)||'Valid',j?'':JSON.stringify(s)])];
  download(csv(rows),'text/csv;charset=utf-8',bench?'ShuntLab-ASD-bench.csv':'ShuntLab-ASD-sweep.csv');
 };
 el('SVG').onclick=()=>{
  const {points,sweep,unit,k,bench,id,m}=ctx;
  const g=bench?benchSVG(points,unit,k,800,350):curveSVG(m,sweep,inspected??m.margin,unit,k,800,350);
  const labels=bench?points.filter(z=>!z.suction).map(({id},j)=>svgText(30+248*j,55,commercial[id].name,commercial[id].color,'start',14)).join(''):
    svgText(30,55,'Rising · solid',teal,'start',14)+svgText(190,55,'Falling · dashed',plum,'start',14)+svgText(370,55,'Open passage · dotted',slate,'start',14);
  const note=bench?'Freimann et al. (2014) · DOI '+asdDOI+' · Inflow 10 cmH₂O · Reported ± values':
   'O / C '+display(m.opening/k)+' / '+display(m.closing/k)+' '+unit+' · Passage R '+display(m.intrinsic/k)+' '+unit+'·min/mL · '+(m.impossible?'Invalid geometry, extrapolation':'Educational model');
  const img='<svg xmlns="http://www.w3.org/2000/svg" width="840" height="510" viewBox="0 0 840 510" font-family="Arial, sans-serif"><rect width="840" height="510" fill="white"/>'+svgText(30,30,release+' · ASD pressure–flow · '+el('Caption').textContent,'#18304a','start',18)+labels+'<g transform="translate(12 73)">'+g+'</g>'+svgText(30,453,note,slate,'start',14)+svgText(30,483,'Developed with Dr Ganesalingam Narenthiran · g_narenthiran@hotmail.com · First released 13 December 2026',slate,'start')+'</svg>';
  download(img,'image/svg+xml;charset=utf-8','ShuntLab-ASD-'+(bench?'bench':id)+'.svg');
 };
 return refresh;
}
