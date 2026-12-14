"""Independent regression audit. Python 3 standard library + Node.js 22 or later.
Pass a trusted ShuntLab checkout or use the current directory.
The output is saved in a fresh subdirectory of the current working directory.
"""
import math, random, json, subprocess, sys, csv, hashlib
from pathlib import Path

root=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
model = (root/'dist' if (root/'dist/model.js').exists() else root)
from tempfile import mkdtemp
out=Path(mkdtemp(prefix='ShuntLab-check-',dir=Path.cwd()))
print('Output directory',out)
def node(src,data):
    return json.loads(subprocess.run(['node','--input-type=module','-e',src],cwd=model,input=json.dumps(data),text=True,stdout=subprocess.PIPE,check=True).stdout)
fields,cases,base,hg,vpfields=node("import {fields,cases,base,HG,vpFields} from './model.js';console.log(JSON.stringify([fields,cases,base,HG,vpFields]))",[])
assert len(fields)==16 and math.isclose(hg,1.35951,abs_tol=1e-12)
def evaluate(states):
    return node("""import {simulate} from './model.js';
        import {readFileSync} from 'node:fs';
        console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(simulate)))""",states)

# Independent reference in SI. Use circular radius, a complementary-angle projection,
# and bisection on the inlet and outlet pressure inequalities. Never call JS to
# compute reference values. This tests the stated assumptions, not their clinical validity.
def solve(s):
    pa=1000*9.80665/100
    radius=s['dia']/2000
    viscosity=s['mu']/1000
    r=8*viscosity*(s['len']/100)/(math.pi*radius**4)
    rv=s['extra']*pa*60*1e6
    tilt=0.0 if s['angle']==0 else math.cos(math.radians(90-s['angle']))
    h=(s['span']*tilt if s['linked'] else s['height'])/100
    flex=((90-s['angle'])*s['pillow']+s['angle']*s['erectFlex'])/90 if s.get('retro') else 0
    vertical=(s['angle']-90)+s['offset']+flex
    scale=max(0,math.cos(math.radians(vertical))) if abs(vertical)<90 else 0
    threshold=s['open']+s['g0']*(1-scale)+s['g90']*scale
    if s.get('device')=='none':
        # The numerical axis placeholders follow the trunk with no implant
        # offset or neck flexion. The UI and CSV omit unused unit angles.
        vertical=s['angle']-90
        flex=0
        threshold=s['open']
    if s.get('device') in ('prosa','blue'):
        threshold=s['open']+max(0,40*scale-(40-s['g90']))
    head=1000*9.80665*h
    up=(s['prox']-threshold)*pa
    end=((1-tilt)*s['dist']+tilt*s['dist90'] if s['distLinked'] else s['dist'])*pa
    if s.get('vp'):
        # Project the two site offsets independently, in metres.
        dz=(s['depth0']*math.sin(math.radians(90-s['angle']))+s['depth90']*tilt)/100 if s['pelvis'] else 0
        h=s['refSpan']/100*tilt+dz
        head=1000*9.80665*h
        strain=s['effort']/100 if s['vals'] else 0
        up=((1-tilt)*s['icp0']+tilt*s['icp90']+s['icpRise']*strain-threshold)*pa
        end=((1-tilt)*s['iap0']+tilt*s['iap90']+s['iapRise']*strain)*pa
        end+=1000*9.80665*dz*s['transmission']/100
        if s['bmiOn'] and s.get('iapMode')=='regression':
            end=(s['bmi']*0.31-5.5)*133.322387415 + (s['iapRise']*strain + dz*s['transmission'])*pa
        elif s['bmiOn']:end+=(s['bmi']-25)*0.31*133.322387415
    ripple=s['pp']/2*math.cos(math.tau*s['time']/(60/s['bpm'])-math.pi/2) if s.get('pulse') else 0
    up+=pa*ripple
    f=s['position']/100
    v=s['dropShare']/100 if s['asd'] and s.get('independentDrop') else f
    # Move the gravity load to the outlet side of the pressure inequalities.
    downstream=(threshold-s['open'])*pa if s['asd'] and s.get('gravityAfter') else 0
    available=up+downstream
    free=max(0,up+head-end)/(r+rv)
    wall=s['tissue']*pa
    custom=s['asd'] and s.get('asdMode')=='custom'
    switch=hold=0
    if custom:
        rv+=s['asdR']*pa*60*1e6
        prior=s['asdPrior']
        # Track the last extreme visited on a periodic beat. At an
        # excursion outside the band the stored history is superseded.
        if s.get('pulse') and s['pp']>0:
            centre=(available+head*v-wall)/pa-ripple
            a=s['pp']/2
            rising=math.cos(math.tau*s['time']/(60/s['bpm']))>=0
            for peak in ([centre+a,centre-a] if rising else [centre-a,centre+a]):
                if peak>s['asdOpen']:prior=True
                if peak<=s['asdClose']:prior=False
        hold=pa*s['asdClose']
        switch=hold if prior else pa*s['asdOpen']
    # A flow is feasible iff pressure just before the diaphragm can supply
    # both the downstream fluid and (when enabled) the external reference.
    low=0.0
    high=0.01 # m^3/s, far above all in-range flows
    if not (s['asd'] and available+v*head<=wall+switch+1e-11):
        for _ in range(75):
            q=(low+high)/2
            pin=available+head*v-q*(r*f+rv)
            pout=end+downstream-head*(1-v)+q*r*(1-f)
            if pin>=pout and (not s['asd'] or pin>=wall+hold): low=q
            else: high=q
    speed=low/(math.pi*radius**2)
    return dict(flow=low*6e7,hour=low*3.6e9,free=free*6e7,tube=r/(6e7*pa),
                total=(r+rv)/(6e7*pa),net=(up+head-end)/pa,height=h*100,
                proximal=up/pa+threshold,distal=end/pa,threshold=threshold,margin=(available+v*head-wall)/pa,drop=v*h*100,
                re=2*radius*1000*speed/viscosity,velocity=speed,verticalAngle=vertical,flexion=flex,pulsation=ripple)

seed=13122026
gen=random.Random(seed)
maxerr={}; fail=[]; budget=0.0; n=0
stats={'closed by drive':0,'closed by diaphragm':0,'limiting':0,'open without limitation':0}
def batch(states):
    global n,budget
    results=evaluate(states)
    for s,m in zip(states,results):
        n+=1
        assert all(v is not None and math.isfinite(v) for v in m.values())
        if s.get('vp'):
            expected=math.sqrt((s['refSpan']+s['depth90'])**2+s['depth0']**2) if s['pelvis'] else s['refSpan']
            assert math.isclose(m['tipSpan'],expected,abs_tol=1e-10)
            assert m['spanInvalid']==(expected>s['len']+1e-9)
        ref=solve(s)
        for k,v in ref.items():
            e=abs(m[k]-v)
            maxerr[k]=max(maxerr.get(k,0),e)
            if not math.isclose(v,m[k],rel_tol=1e-10,abs_tol=1e-8):
                fail.append((n,k,m[k],v,s))
        err=abs(max(0,m['net'])-m['tubeLoss']-m['valveLoss']-m['passageLoss']-m['asdLoss']-m['unallocated'])
        budget=max(err,budget)
        assert 0<=m['flow']<=m['free']+1e-9
        if m['net']<=0:key='closed by drive'
        elif m['flow']==0:key='closed by diaphragm'
        elif m['asdLoss']>0:key='limiting'
        else:key='open without limitation'
        stats[key]+=1
    return results
worked=[s for case in cases for s in case['states']]
outputs=batch(worked)
with (out/'examples.csv').open('w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['Example','Config','reference_mL_min','app_mL_min','total_cmH2O_min_per_mL','pre_ASD_cmH2O','ASD_residual_cmH2O'])
    for i,(s,m) in enumerate(zip(worked,outputs)):
        w.writerow([cases[i//2]['title'],'AB'[i%2],solve(s)['flow'],m['flow'],m['total'],m['net'],m['asdLoss']])
# Half the states are uniform across all numeric inputs. For the other half,
# favour positive drive so both diaphragm regimes are well represented.
def state(i):
    s={x['id']:gen.uniform(x['min'],x['max']) for x in fields}
    s.update(linked=bool(i&1),asd=bool(i&2),distLinked=bool(i&16))
    s.update(gravityAfter=bool(i&256),independentDrop=bool(i&512),dropShare=gen.uniform(0,100))
    if i%8>=4:
        s.update(prox=gen.uniform(5,35),dist=gen.uniform(-10,5),open=gen.uniform(0,8),
            g0=gen.uniform(0,5),g90=gen.uniform(5,25),tissue=gen.uniform(0,12),
            extra=0 if i%16>=8 else gen.uniform(0,2))
    return s
for k in range(200):
    batch([state(k*1000+i) for i in range(1000)])
# Additional VP cases, independent of the original 200,000 bench inputs.
def vpstate(i):
    v=state(i)
    v.update({x['id']:gen.uniform(x['min'],x['max']) for x in vpfields})
    v.update(vp=True,pelvis=bool(i&32),bmiOn=bool(i&64),vals=bool(i&128),iapMode='regression' if i&1024 else 'custom')
    if i%5==0:v.update(angle=0)
    if i%5==1:v.update(angle=90)
    if i%3==0:v.update(transmission=100,position=0,extra=0)
    return v
for k in range(50):
    batch([vpstate(k*1000+i) for i in range(1000)])
# Independent examples with additive cardiac ICP and head-mounted orientation.
def motionstate(i):
    v=vpstate(i) if i&1 else state(i)
    v.update(pulse=bool(i%5),retro=bool(i%7),pp=gen.uniform(0,30),bpm=gen.uniform(30,200),
        time=gen.uniform(0,2),pillow=gen.uniform(0,90),erectFlex=gen.uniform(0,90))
    if i%4==0:v.update(asd=True,position=0,extra=0)
    return v
for k in range(50):
    batch([motionstate(k*1000+i) for i in range(1000)])
# Independent catalogue controls with mixed postures, pulse and valve order.
def namedstate(i):
    v=motionstate((i*13+i//5)//7)
    device=['paedi','sa','sa2','prosa','blue'][i%5]
    v.update(device=device,g0=0)
    if device=='paedi':v.update(g90=10)
    elif device=='sa':v.update(g90=gen.randrange(15,40,5))
    elif device=='sa2':v.update(g90=gen.randrange(10,40,5))
    else:v.update(g90=gen.uniform(0,40))
    if device=='blue':v.update(open=gen.choice([0,5,10,15]),gravityAfter=False)
    return v
for k in range(50):
    batch([namedstate(k*1000+i) for i in range(1000)])
# Omit the gravitational unit while deliberately leaving unrelated and
# stale numerical orientation inputs in the requests to test isolation.
for k in range(10):
    batch([dict(motionstate(k*1000+i), device='none') for i in range(1000)])
# A separate custom sample preserves the earlier random sequence.
def customstate(i):
    v=motionstate(i)
    o=gen.uniform(0,15)
    v.update(asd=True,asdMode='custom',asdOpen=o,asdClose=gen.uniform(0,o) if i%4 else o,
             asdPrior=bool(i&2),asdR=gen.uniform(0,5) if i%3 else 0)
    return v
for k in range(30):
    batch([customstate(k*1000+i) for i in range(1000)])
# Default upright example, gravity accessory zeroed, independent of trial generator
edge={**base,'angle':90,'g90':0,'position':0,'asd':True}
probes={
 'inlet, exact balance':edge,
 'one percent along tube':dict(edge,position=1),
 'inlet, plus 0.01 cmH2O':dict(edge,prox=10.01),
 'inlet, re-enter 7.36 mmHg':dict(edge,prox=7.36*hg),
 'ASD bypassed':dict(edge,asd=False),
 'below numerical margin cutoff':dict(edge,prox=10+0.5e-10),
 'above numerical margin cutoff':dict(edge,prox=10+2e-10),
 'default diaphragm, 0 deg':dict(base,asd=True),
 'default diaphragm, 90 deg':dict(base,asd=True,angle=90),
 'short tube, impossible upright span':dict(base,len=20,span=50),
 'extreme, invalid geometry':dict(base,angle=90,span=80,prox=40,dist=-15,open=0,g90=0,mu=.5,dia=2,len=10),


}
with (out/'probes.csv').open('w',newline='') as f:
    w=csv.writer(f)
    keys=['net','margin','upstream','free','flow','asdLoss','re','impossible']
    w.writerow(['case']+keys+['inputs_JSON'])
    for (name,s),m in zip(probes.items(),evaluate(list(probes.values()))):
        w.writerow([name]+[m[k] if m[k] is not None else 'nonfinite' for k in keys]+[json.dumps(s)])
# Exercise all integer angles over the requested range
angles=[dict(base,angle=i) for i in range(91)]
for i,m in enumerate(evaluate(angles)):
    assert abs(m['net']-(5+30*math.sin(math.radians(i))))<1e-10
    assert abs(m['threshold']-(5+20*math.sin(math.radians(i))))<1e-10
results=dict(seed=seed,comparisons=n,regimes=stats,maxAbsoluteError=maxerr,maxPositivePressureBalanceError=budget,
             failed_fields=len(fail),first_failures=fail[:3],integerAnglesChecked=len(angles),
             sha256={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted(model.iterdir())
                      if f.is_file() and f.suffix in ('.html','.css','.js','.ris','.svg')})
(out/'comparison.json').write_text(json.dumps(results,indent=2)+'\n')
print(json.dumps({k:v for k,v in results.items() if k!='sha256'},indent=2))
if fail or budget>1e-8: sys.exit(1)
