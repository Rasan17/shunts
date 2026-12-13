import {plots,sample,axisValue,sweep} from './model.js';
const colors=['#009693','#8055d7'], dark=['#007873','#6b43ba'];
const graph=document.querySelector('#graph'), svg=document.querySelector('#svg'),tip=document.querySelector('#hover');
const n=(x,d=2)=>Math.abs(x)>1e-12&&Math.abs(x)<.005?x.toPrecision(2):x.toFixed(d).replace('-','−');
const nice=x=>{let m=10**Math.floor(Math.log10(x));return [1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*m>=x-1e-12)*m};
const tick=x=>Math.abs(x)<1e-10?'0':Number(x.toPrecision(4)).toString().replace('-','−');
let context,position;
export function draw(states,index,unit,divisor,visible){
 let p=plots[index],factor=p.field.unit==='P'||p.field.unit==='R'?divisor:1, yfactor=p.y==='flow'?1:divisor;
 let xunit=p.field.unit==='P'?unit:p.field.unit==='R'?unit+'·min/mL':p.field.unit;
 let yunit=p.y==='flow'?'mL/min':p.y==='threshold'?unit:unit+'·min/mL';
 let xlabel=p.label+' ('+xunit+')',ylabel=(p.y==='flow'?'Flow rate':p.y==='threshold'?'Combined opening':'Open resistance')+' ('+yunit+')';
 let w=graph.clientWidth,h=graph.clientHeight;
 if(!w || !h)return;
 let small=w<480,tiny=w<360;
 let xs=states.map(s=>axisValue(s,p)/factor);
 let lo=Math.min(p.from/factor,...xs),hi=Math.max(p.to/factor,...xs);
 const dx=p.key==='angle'?(small?30:15):p.key==='position'?20:nice((hi-lo)/(small?5:8));
 let min=Math.floor(lo/dx+1e-8)*dx,max=Math.ceil(hi/dx-1e-8)*dx;
 min=Math.max(p.field.min/factor,min);max=Math.min(p.field.max/factor,max);
 const pointActive=states.map(s=>s.asd||!['position','tissue'].includes(p.key));
 const value=(i,x)=>sample(states[i],p,x*factor)/yfactor;
 const grid=Array.from({length:241},(_,i)=>min+(max-min)*i/240);
 // Include transitions in drive, local margin and the diaphragm flow cap.
 // For an angle sweep the pressure terms are affine in sin(theta).
 for(const [i,s] of states.entries()){
  const breaks=x=>{
   const m=sweep(s,p,x*factor);
   return [m.net,m.margin,m.margin*m.total-m.net*m.upstream]
  };
  const a=breaks(min),b=breaks(max);
  if(p.y==='flow')for(let j=0;j<(s.asd?3:1);j++){
   if(a[j]*b[j]>=0)continue;
   const fraction=a[j]/(a[j]-b[j]);
   const x=p.key==='angle'?Math.asin(fraction)*180/Math.PI:min+(max-min)*fraction;
   grid.push(x);
  }
  if(pointActive[i])grid.push(xs[i]);
 }
 grid.sort((a,b)=>a-b);
 let high=0,invalid=false,turbulent=false;
 states.forEach((s,i)=>{if(visible[i])for(const x of grid){
  let m=sweep(s,p,x*factor);
  high=Math.max(high,m[p.y]/yfactor);
  if(p.y==='flow'){invalid ||= m.impossible;turbulent ||= m.re>=2000}
 }});
 let count=h>440?7:5,dy=nice((high||1)*1.05/count),top=dy*count;
 let left=(tiny?45:57)+Math.max(0,tick(top).length-3)*6,right=w-(small?15:22),btm=h-51,upper=17;
 let X=x=>left+(x-min)/(max-min)*(right-left),Y=y=>btm-y/top*(btm-upper);
 let axis='#546980',line='#dfe7ef',size=small?12:13;
 let text=(x,y,t,anchor='middle',style='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+style+'>'+t+'</text>';
 let path=(d,attr)=>'<path d="'+d+'" '+attr+'/>';
 let a='<title>'+ylabel+' vs '+xlabel+'</title><defs>'+colors.map((c,i)=>'<linearGradient id="area'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+c+'" stop-opacity="'+(i?.09:.145)+'"/><stop offset="100%" stop-color="'+c+'" stop-opacity=".01"/></linearGradient>').join('')+'</defs>';
 a+='<g font-family="Arial,sans-serif" font-size="'+size+'" fill="'+axis+'">';
 for(let j=0;j<=count;j++){
  let v=j*dy,y=Y(v);
  a+=path('M'+left+' '+y+'H'+right,'stroke="'+(j?line:'#c6d3de')+'" '+(j?'stroke-dasharray="4 4"':''));
  a+=text(left-11,y+4,tick(v),'end');
 }
 let last=-1e4;
 for(let k=Math.ceil(min/dx-1e-7);k*dx<=max+1e-7;k++){
  let x=k*dx,pos=X(x);
  if(pos-last<(small?29:40))continue;
  last=pos;
  a+=path('M'+pos+' '+upper+'V'+btm,'stroke="#e6ecf2" stroke-dasharray="4 4"');
  a+=text(pos,btm+20,tick(x));
 }
 const middle=(btm+upper)/2;
 a+=text(0,0,ylabel,'middle','transform="translate(13 '+middle+') rotate(-90)" fill="#42576c" font-weight="500"');
 a+=text((right+left)/2,h-4,xlabel,'middle','fill="#42576c" font-weight="500"');
 const points=states.map((s,i)=>({x:X(xs[i]),y:Y(value(i,xs[i])),v:value(i,xs[i])}));
 const paths=states.map((s,i)=>grid.map((x,j)=>(j?'L':'M')+X(x).toFixed(2)+' '+Y(value(i,x)).toFixed(2)).join(''));
 const overlap=visible.every(Boolean)&&paths[0]===paths[1];
 for(let i=0;i<2;i++)if(visible[i]){
  a+=path(paths[i]+'L'+right+' '+btm+'H'+left+'Z','fill="url(#area'+i+')"');
  if(!pointActive[i])continue;
  let {x,y}=points[i];
  a+=path('M'+x+' '+y+'V'+btm,'stroke="'+colors[i]+'" stroke-width="1.4" opacity=".58" stroke-dasharray="4 4"');
 }
 for(let i=0;i<2;i++)if(visible[i])a+=path(paths[i],'stroke="'+colors[i]+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(i?2.75:3.2)+'" '+(i?'stroke-dasharray="8 7"':''));
 let labels=[];
 for(let i=0;i<2;i++)if(visible[i]){
  if(!pointActive[i])continue;
  let {x,y,v}=points[i],str=n(v),width=str.length*7.6+16;
  let close=visible[1-i]&&pointActive[1-i]&&Math.abs(x-points[1-i].x)<width+20&&Math.abs(y-points[1-i].y)<46;
  let ascend=value(i,max)>value(i,min);
  let anchor=x+width+14>right||(ascend&&x-width-14>left)?x-width-11:x+11;
  const below=close&&points[1-i].y<y&&y<btm-12;
  if(below&&ascend&&x+width+14<right)anchor=x+11;
  let ay=Math.max(1,Math.min(y-(below?-7:32),btm-24));
  if(i&&close&&labels.length&&Math.abs(ay-labels[0][1])<26){
   ay=labels[0][1]-27;if(ay<0)ay=labels[0][1]+27;
  }
  if(i===1&&pointActive[0]&&Math.abs(x-points[0].x)<1&&Math.abs(y-points[0].y)<1&&visible[0]){
   a+='<circle cx="'+x+'" cy="'+y+'" r="8.5" fill="none" stroke="'+colors[i]+'" stroke-width="2"/>';continue;
  }
  a+='<circle cx="'+x+'" cy="'+y+'" r="11" fill="'+colors[i]+'" opacity=".13"/><circle cx="'+x+'" cy="'+y+'" r="6" stroke="white" stroke-width="2.4" fill="'+colors[i]+'"/>';
  labels.push([anchor,ay,width,i,str]);
 }
 for(let [ax,ay,ww,i,str] of labels){
  a+='<rect x="'+ax+'" y="'+ay+'" width="'+ww+'" height="24" rx="6" fill="'+(i?'#f1ecff':'#dcf5f1')+'"/>';
  a+=text(ax+ww/2,ay+16,str,'middle','font-size="13" font-weight="bold" fill="'+dark[i]+'"');
 }
 a+='</g><g id="crosshair" pointer-events="none"></g>';
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('aria-label',ylabel+' against '+xlabel+'. '+points.map((v,i)=>(i?'B':'A')+' '+n(v.v)+(pointActive[i]?' at '+n(xs[i]):' with ASD off')).join('. '));
 svg.innerHTML=a;
 context={min,max,left,right,btm,upper,value,X,Y,visible,xunit,yunit,p,grid,factor,yfactor,xs,w,h,xlabel,ylabel};
 const notes=[];
 if(p.key==='height')notes.push('The height sweep varies the actual vertical drop at each fixed body angle.');
 if(['position','tissue'].includes(p.key)){
  const off=states.map((s,i)=>!s.asd&&visible[i]?(i?'B':'A'):'').filter(Boolean);
  if(off.length)notes.push('ASD off in '+off.join(' and ')+'. Enable it to explore its effect.');
  if(p.key==='position'&&states.some((s,i)=>visible[i]&&s.asd))notes.push('0% is the inlet and 100% is the outlet. The diamond in the angle guide marks the ASD.');
 }
 if(p.key==='angle'&&p.y==='flow'&&states.some((s,i)=>visible[i]&&!s.linked))notes.push('Manual height stays fixed during the tilt sweep.');

 if(!high)notes.push(p.y==='threshold'?'The opening pressure is zero at every angle.':'No forward flow in this range.');
 if(overlap)notes.push('The curves coincide when '+p.label.toLowerCase()+' is varied. Both calculations use the same horizontal-axis value at each point.');
 if(invalid)notes.push('Where |height| exceeds tube length, the curve is a mathematical extrapolation.');
 if(turbulent)notes.push('Some flows reach Re ≥ 2,000. The laminar assumption may fail.');
 document.querySelector('#graphNote').hidden=!notes.length;
 document.querySelector('#graphNote').textContent=notes.join(' ');
 clear();
}
function clear(){position=undefined;tip.hidden=true;document.querySelector('#crosshair')?.replaceChildren()}
function inspect(x){
 let {min,max,left,right,btm,upper,value,X,Y,visible,xunit,yunit,p,w,h}=context;
 position=Math.max(min,Math.min(max,x));
 let px=X(position),a='<path d="M'+px+' '+upper+'V'+btm+'" stroke="#526780" stroke-dasharray="3 3"/>';
 let ht='<b>'+p.label+' · '+n(position)+' '+xunit+'</b>';
 for(let i=0;i<2;i++)if(visible[i]){
  let v=value(i,position);
  a+='<circle cx="'+px+'" cy="'+Y(v)+'" r="5" fill="'+colors[i]+'" stroke="white" stroke-width="2"/>';
  ht+='<div><span class="dot '+(i?'b':'a')+'"></span>'+(i?'B':'A')+' &nbsp; '+n(v)+' '+yunit+'</div>';
 }
 document.querySelector('#crosshair').innerHTML=a;
 tip.innerHTML=ht;tip.hidden=false;
 let ww=tip.offsetWidth;
 tip.style.left=Math.max(0,Math.min(w-ww,px+ww+14>w?px-ww-12:px+12))+'px';tip.style.top='6px';
}
graph.addEventListener('pointermove',move);
graph.addEventListener('pointerdown',move);
function move(e){
 if(!context)return;
 let {min,max,left,right,btm}=context,x=e.clientX-graph.getBoundingClientRect().left;
 if(x<left-5||x>right+5||e.clientY-graph.getBoundingClientRect().top>btm+6)return clear();
 inspect(min+(max-min)*(x-left)/(right-left));
}
graph.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clear()});
graph.addEventListener('blur',clear);
graph.addEventListener('keydown',e=>{
 if(e.key==='Escape'){clear();return}
 if(!context||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();let {min,max,xs}=context;
 inspect(e.key==='Home'?min:e.key==='End'?max:(position??xs[0])+(max-min)/100*(e.key==='ArrowRight'?1:-1));
});
export function curveRows(){
 const {grid,xlabel,ylabel,value}=context;
 return [[xlabel,'A '+ylabel,'B '+ylabel],...Array.from(new Set(grid.map(x=>+x.toPrecision(10)))).map(x=>[x,value(0,x),value(1,x)])]
}
export function imageString(){
 clear();
 const {w,h,visible,ylabel,xlabel}=context;
 const contact=document.querySelector('#simulator .credit-details');
 const escapeXML=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const creditLine=Array.from(contact.querySelectorAll('a,time'),el=>escapeXML(el.textContent.trim())).join('   ·   ');
 const width=Math.max(w+40,creditLine.length*7.3+40, (xlabel.length+ylabel.length+16)*9+40);
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+(h+162)+'" font-family="Arial,sans-serif"><rect width="100%" height="100%" fill="white"/><text x="20" y="27" font-size="16" fill="#132740" font-weight="bold">ShuntLab · '+ylabel+' vs '+xlabel+'</text>'+colors.map((c,i)=>visible[i]?'<text x="'+(20+i*144)+'" y="53" fill="'+c+'" font-size="14">Configuration '+(i?'B':'A')+'</text>':'').join('')+'<g transform="translate('+(width-w)/2+' 65)">'+svg.innerHTML+'</g><text x="20" y="'+(h+102)+'" font-size="12" fill="#526378">Idealised steady-state model · Educational use only</text><text x="20" y="'+(h+123)+'" font-size="12" fill="#26506a" font-weight="bold">Developed with Dr Ganesalingam Narenthiran</text><text x="20" y="'+(h+143)+'" font-size="12" fill="#425d74">'+creditLine+'</text></svg>';
}
