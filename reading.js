import {refs} from './references.js';
import {cases} from './model.js';
import {icon} from './icons.js';
export function buildReading(){
 const examples=[
 ['How much does a narrower lumen change flow?',
 'Use a 60 cm tube, viscosity 0.70 mPa·s, proximal pressure 10 cmH₂O and outlet pressure 0 cmH₂O. Both tips are level. The ideal valve opens at 5 cmH₂O and contributes no further resistance.',
 'ΔP = 10 + 0 − 0 − 5 = 5 cmH₂O<br>A · d = 1.20 mm &nbsp; R = 1.40253 &nbsp; Q = 5 / 1.40253 = 3.565 mL/min<br>B · d = 1.00 mm &nbsp; R = 2.90829 &nbsp; Q = 5 / 2.90829 = 1.719 mL/min',
 'Resistance is in cmH₂O·min/mL. Reducing the diameter from 1.20 to 1.00 mm multiplies tube resistance by 1.20⁴ = 2.0736. At this fixed gradient, flow falls by about 52%.'],
 ['What changes between flat and upright?',
 'Keep the proximal and distal pressures fixed at 10 and 0 cmH₂O. Use a 5 cmH₂O differential-pressure valve with a separate gravitational contribution of 0 cmH₂O flat and 20 cmH₂O upright. The vertical drop increases from 0 to 50 cm.',
 'Flat · 10 + 0 − 0 − (5 + 0) = 5 cmH₂O<br>Upright · 10 + 50 − 0 − (5 + 20) = 35 cmH₂O<br>Q = 5 / R and 35 / R. At R = 1.40253, Q ≈ 3.565 and 24.955 mL/min.',
 'For the same tip heights, orientation, thresholds and total resistance, moving the gravitational unit from the retromastoid region to the xiphisternum leaves both answers unchanged in this model. The hydrostatic contributions along successive segments add to the same endpoint difference. Local pressures, tissue forces and alignment can differ in practice. This comparison assumes matched alignment, as discussed by Allin et al. [2]. Head flexion can change that alignment [6]. The outlet stays at zero in this bench example. A rise in abdominal pressure can reduce the calculated upright drive [8, 9].'],
 ['What does the gravitational unit contribute?',
 'Hold both setups upright at a 50 cm drop, with the same 10 cmH₂O inlet, 0 cmH₂O outlet and 5 cmH₂O base threshold. Add 20 cmH₂O only to B.',
 'A · 55 / 1.40253 ≈ 39.215 mL/min<br>B · 35 / 1.40253 ≈ 24.955 mL/min',
 'The 20 cmH₂O increment is an illustrative input from the scenario. The proGAV study reported a 30 cmH₂O shift for its tested orientation change. No device response curve is fitted here.'],
 ['What happens at the opening threshold?',
 'Set both tips level, outlet pressure to zero and opening pressure to 5 cmH₂O. Compare inlet pressures of 5 and 6 cmH₂O.',
 'A · max(0, 5 − 5) / 1.40253 = 0 mL/min<br>B · max(0, 6 − 5) / 1.40253 ≈ 0.713 mL/min',
 'At or below the threshold this one-way approximation gives zero flow. It treats opening and closing pressures as equal. A real valve can follow different curves as pressure rises and falls.'],
 ['What happens if tube length doubles?',
 'Double the 1.20 mm tube from 60 to 120 cm. The vertical separation remains zero, the net pressure is 5 cmH₂O and viscosity is 0.70 mPa·s.',
 'A · 5 / 1.40253 ≈ 3.565 mL/min<br>B · 5 / 2.80506 ≈ 1.782 mL/min',
 'Tube resistance doubles. Flow halves here because the tube accounts for all the open resistance. A finite series resistance would reduce that effect.'],
 ['How does open resistance differ from opening pressure?',
 'Use the 60 cm, 1.20 mm tube and 5 cmH₂O net driving pressure. Add an illustrative open-valve resistance of 1 cmH₂O·min/mL in B.',
 'A · 5 / 1.40253 ≈ 3.565 mL/min<br>B · 5 / (1.40253 + 1) ≈ 2.081 mL/min<br>B · tube loss ≈ 2.919 cmH₂O, valve resistive loss ≈ 2.081 cmH₂O',
 'The two pressure losses sum to 5 cmH₂O. The fixed opening threshold has already been subtracted. The added resistance changes the slope of the pressure–flow line.'],
 ['How does opening pressure change at intermediate angles?',
 'Enter the total valve settings directly. Set the fixed DP valve to zero, the supine opening to 5 and the upright opening to 25 cmH₂O. Use a 50 cm upright drop, 10 cmH₂O inlet and 0 cmH₂O outlet. The diaphragm is off.',
 '30° · sin 30° = 0.5, h = 25 cm, G = 5 + 20 × 0.5 = 15 cmH₂O<br>Q = (10 + 25 − 15) / 1.40253 ≈ 14.260 mL/min<br>60° · sin 60° ≈ 0.866, h ≈ 43.30 cm, G ≈ 22.32 cmH₂O<br>Q ≈ (10 + 43.30 − 22.32) / 1.40253 ≈ 22.089 mL/min',
 'The projection uses the sine of tilt. A 30° tilt gives half the upright increment. With a separate 5 cmH₂O fixed valve and a 0/20 gravity accessory, the combined opening pressures are identical.'],
 ['How does diaphragm position affect flow?',
 'Hold both configurations upright with a 50 cm drop, 60 cm tube, 10 cmH₂O inlet, 0 cmH₂O outlet, 25 cmH₂O combined opening and 5 cmH₂O outside the device. Move the diaphragm from 20% to 80% of the tube length measured from the inlet.',
 'Unrestricted drive = 10 + 50 − 0 − 25 = 35 cmH₂O<br>A · 12 cm along the tube, 10 cm down. Margin = 10 + 10 − 25 − 5 = −10 cmH₂O, so Q = 0.<br>B · 48 cm along the tube, 40 cm down. Margin = 10 + 40 − 25 − 5 = 20 cmH₂O.<br>Q = min(35 / 1.40253, 20 / (0.8 × 1.40253)) ≈ 17.825 mL/min.',
 'This example assumes evenly distributed vertical drop and an ideal pressure floor. Placement changes both the local pressure and the upstream resistance. This is a mathematical demonstration only.'],
 ['What pressure does the diaphragm take up?',
 'Use the same upright setup. In A, disable the diaphragm. In B, place it at 80% with an external pressure of 5 cmH₂O.',
 'A · 35 / 1.40253 ≈ 24.955 mL/min<br>B · Q ≈ 17.825 mL/min, Q × R ≈ 25 cmH₂O<br>Diaphragm loss = 35 − 25 = 10 cmH₂O<br>At its inlet, 10 + 40 − 25 − (0.8 × 25) = 5 cmH₂O.',
 'The diaphragm limits flow to keep its inlet at the external reference. A real membrane has its own mechanics. These figures do not predict the performance of a particular device.'],
 ['What changes when the outlet pressure rises?',
 'Keep the fixed 5 cmH₂O valve, 0/20 gravity unit, 10 cmH₂O inlet and 50 cm upright drop. In A hold the outlet at 0. In B link it to tilt with illustrative endpoints of 0 and 15 cmH₂O.',
 'Upright A · D = 10 + 50 − 0 − 25 = 35 cmH₂O, Q ≈ 24.955 mL/min<br>Upright B · D = 10 + 50 − 15 − 25 = 20 cmH₂O, Q ≈ 14.260 mL/min<br>At 30° in B, the distal pressure is 7.5 cmH₂O.',
 'This example uses 15 cmH₂O to illustrate a lower outlet pressure. Change B to the usual starting value of 20 cmH₂O and upright flow falls to 10.695 mL/min. The inlet stays fixed here. In the sitting measurements from Kajimoto et al. [9], intracranial pressure also fell.'],
 ['Does the gravity unit follow the head or the trunk?',
 'Set body tilt to 0° with a 5 cmH₂O fixed threshold, 0/20 accessory, 10 cmH₂O inlet and zero outlet. In A align the unit. In B give it a +30° anterior offset. The tips stay level.',
 'A · G = 0, total opening = 5 cmH₂O, Q ≈ 3.565 mL/min<br>B · G = 20 × sin 30° = 10 cmH₂O, total opening = 15 cmH₂O, Q = 0<br>With +30° offset the opening peaks at 60° body tilt, when the unit reaches 90°.',
 'Huang et al. [6, Fig. 6] use positive angles for anterior inclination and negative angles for posterior inclination. Try +10° with the body horizontal to obtain 8.47 cmH₂O. At −10° the opening remains 5 cmH₂O. The offset stays constant during a body angle sweep. The model does not assign an angle or an outcome to an anatomical site.'],
 ['Why can measured resistance exceed the tube calculation?',
 'Compare two 90 cm tubes at 0.70 mPa·s with no added open-valve resistance, a drive of 5 cmH₂O and the ASD off. B uses a hypothetical effective bore to demonstrate sensitivity.',
 'A · 1.20 mm → 1.547 mmHg·min/mL, Q ≈ 2.377 mL/min<br>B · 1.00 mm → 3.209 mmHg·min/mL, Q ≈ 1.146 mL/min<br>R(B) / R(A) = 1.20⁴ = 2.0736.',
 'Allin et al. [2] discuss 2.5–3.5 mmHg·min/mL for nominal 90 cm tubing. An effective diameter describes equivalent resistance. It cannot identify the actual bore or the source of extra losses.']
 ];
 document.getElementById('examples').innerHTML=`
 <div class="intro"><div><h1>Worked examples</h1><p>Check the arithmetic, then load a pair of configurations into the simulator.</p></div></div>
 <div class="notice">${icon('flask')}<div><strong>Steady-state experiments.</strong> Each angle is a separate calculation with an unlimited supply and imposed endpoint pressures. High calculated flow can persist only while those conditions hold. The figures do not predict sustained drainage in a person.</div></div>
 `+examples.map(([title,setup,eq,note],i)=>`<article class="panel"><div class="row"><h2>${title}</h2><button class="button small" data-scenario="${i}">${icon('layers')}Load comparison</button></div><p>${setup}</p><div class="math">${eq}</div><p>${note}</p></article>`).join('');
 document.getElementById('evidence').innerHTML=`
 <div class="intro"><div><h1>Model &amp; evidence</h1><p>How the simulator calculates flow, and what laboratory studies measured.</p></div></div>
 <section class="panel">
  <h2>${icon('flask')} What the model represents</h2>
  <p>Imagine two large reservoirs joined by a rigid tube and a one-way valve. The reservoirs maintain fixed pressures as fluid flows. The model calculates the instantaneous steady flow compatible with those boundary conditions. It has no patient inputs or treatment targets.</p>
  <p><strong>Dr Ganesalingam Narenthiran</strong> contributed to the model design, including the comparison of retromastoid and xiphisternal placement of the gravitational unit, the posture controls and the adjustable anti-siphon position. The <a href="#examples">worked examples</a> explore how posture, tip separation and valve orientation affect the calculated pressure and flow.</p>
  ${document.querySelector('#simulator .credit-details').outerHTML}
  <h3>Pressure balance</h3>
  <div class="math">ΔP<sub>tips</sub> = P<sub>proximal</sub> − P<sub>distal</sub><br>ΔP<sub>net</sub> = ΔP<sub>tips</sub> + ρgh − (P<sub>opening</sub> + P<sub>gravity</sub>)</div>
  <p>Enter local pressures relative to a common reference. The signed vertical drop h is positive when the outlet is below the inlet and negative when it is above. A negative height opposes forward flow. With ρ = 1,000 kg/m³ and g = 9.80665 m/s², a 1 cm drop adds 1 cmH₂O. If the endpoint pressures already include a common-level hydrostatic correction, avoid counting it twice. See Sahuquillo et al. [4], Figure 2.</p>
  <h3>Posture and gravitational valve</h3>
  <div class="math">α = body angle θ + valve offset δ<br>G(α) = G₀ + (G₉₀ − G₀) max(0, sin α)<br>P<sub>threshold</sub> = P<sub>fixed DP</sub> + G(α)<br>Linked height h = h₉₀ sin θ</div>
  <p>Body angle θ runs from 0° supine to 90° standing. At zero offset the valve follows the body. An offset of −90° to +90° changes the valve axis independently, giving a range of −90° to 180° for α. The added load is zero below horizontal, peaks at 90° and falls beyond 90°. G₀ and G₉₀ describe the unit at its own horizontal and vertical orientations. Huang et al. [6] describe the theoretical sine response of a gravity accessory with zero supine contribution. We generalise that relation to two user-defined endpoints. A nonzero supine value represents a baseline threshold. A lower upright setting is a hypothetical inverse response. Actual valves can vary with design, implantation angle and head orientation.</p>
  <p>For a 5/25 cmH₂O combined valve, set fixed DP to 0 and enter 5 supine and 25 upright. For a separate 5 cmH₂O valve with a 0/20 accessory, enter 5 fixed, 0 supine and 20 upright. Both give the same combined threshold. To remove gravity, set both gravitational pressures to zero.</p>
  <p>Linked height assumes the tips are level when supine and move together through the selected angle. Uncheck <strong>Link height to angle</strong> to enter the signed vertical drop independently. The guide shows tilt, with the dark dot at the inlet and the ring at the outlet. The gold diamond marks the diaphragm along this idealised path. Manual height can differ from the projection in the guide.</p>
  <p><strong>Alignment and position.</strong> Allin et al. [2] distinguish the location of the gravity unit from its alignment with the long axis of the body. Following Huang et al. [6, Fig. 6], positive offset means anterior inclination and negative offset means posterior inclination. Huang measures inclination relative to the head. Here the reference is the body, so the angles agree when head and trunk are aligned. The offset can illustrate the net tilt of a retroauricular unit during neck flexion. The simulator does not model neck movement separately.</p>
  <h3>Distal pressure and posture</h3>
  <div class="math">Linked outlet P(θ) = P₀ + (P₉₀ − P₀) sin θ</div>
  <p>Fixed pressure is the default bench condition. With an abdominal outlet, holding distal pressure at zero can overstate upright drive if intra-abdominal pressure rises. <strong>Link distal pressure to tilt</strong> interpolates between two absolute endpoint pressures. This is an illustrative interpolation, independent of the height control. Enter the actual tip-to-tip vertical drop once. Shortening the drop to represent abdominal pressure as well as entering a higher outlet pressure would count that effect twice.</p>
  <p>The initial linked endpoint at 90° is <strong>20 cmH₂O</strong>, close to the mean sitting intra-abdominal pressure of 14.7 mmHg in Kajimoto et al. [9]. Cobb et al. [8] reported a standing mean of <strong>20 mmHg</strong> (27.2 cmH₂O) in healthy adults. The studies differ in posture and population. The endpoint is an illustrative absolute pressure. Neither study validates the sine interpolation or supplies an individual setting.</p>
  <h4>How much hydrostatic pressure remained when sitting?</h4>
  <p>Kajimoto et al. [9] measured pressures in 13 people with ventriculoperitoneal shunts. Their shunt perfusion pressure corresponds to <strong>Pressure including height</strong> in the comparison table, before subtracting the model’s opening threshold. The following calculations use the reported group means in mmHg.</p>
  <div class="math">Shunt perfusion pressure = intracranial pressure + hydrostatic pressure − intra-abdominal pressure<br>Supine · 4.6 + 3.3 − 5.7 = 2.2 mmHg<br>Sitting · −14.2 + 42.9 − 14.7 = 14.0 mmHg</div>
  <p>On sitting, intracranial pressure fell and abdominal pressure rose. Together the sitting pressures offset about <strong>67%</strong> of the hydrostatic head. The remaining 14.0 / 42.9 was about <strong>33%</strong>. This ratio compares pressures in one cohort. It gives no percentage reduction in flow.</p>
  <p class="note">ShuntLab holds proximal pressure fixed during a tilt sweep. Linking the outlet alone therefore cannot reproduce both measured changes. The simulator applies no 67% correction.</p>
  <h3>Hagen–Poiseuille resistance</h3>
  <div class="math">R<sub>tube</sub> = 128 μL / (πd⁴) = 8 μL / (πr⁴)<br>R<sub>total</sub> = R<sub>tube</sub> + R<sub>open valve</sub></div>
  <p>Here μ is dynamic viscosity, L is total tube length, d is internal diameter and r is radius. Flow is fully developed, steady and laminar, with a Newtonian fluid and no slip at the wall [4, 5]. The default viscosity of 0.70 mPa·s is the low end of the range in Bloomfield et al. [5]. The open-valve resistance defaults to zero to isolate the tube. No brand-specific value is built in.</p>
  <p>Lengths and diameters are converted to metres, and viscosity to Pa·s. Divide the SI resistance in Pa·s/m³ by 60,000,000 × 98.0665 to obtain cmH₂O·min/mL. The pressure selector uses 1 mmHg ≈ 1.35951 cmH₂O and converts resistance as well as pressure. Switching units preserves the unrounded state.</p>
  <p><strong>Entering converted values.</strong> Select a pressure or resistance field in mmHg to see the stored value at full precision. For example, the upper proximal limit of 40 cmH₂O is approximately 29.422365 mmHg. Entering 29.42 keeps that value. Entering 29.43 applies the exact upper limit and shows a notice. This allowance extends only to the first hundredth beyond a converted endpoint. Larger errors restore the previous setting. Use the slider’s Home or End key to select an exact limit.</p>
  <h3>One-way flow</h3>
  <div class="math">Q₀ = max(0, ΔP<sub>net</sub>) / R<sub>total</sub><br>ΔP<sub>tube</sub> = Q × R<sub>tube</sub> &nbsp; · &nbsp; ΔP<sub>valve, resistive</sub> = Q × R<sub>open valve</sub></div>
  <p>The signed pressure margin can be negative. The ideal valve blocks reverse flow. With no diaphragm, Q = Q₀. During forward flow the two resistive pressure drops then sum to the net drive. The opening threshold and open-valve resistance enter the calculation separately. This piecewise linear approximation draws on the near-linear static curves reported by Allin et al. [2].</p>
  <h3>Optional anti-siphon device (ASD)</h3>
  <p><strong>Ideal diaphragm approximation.</strong> Pressure-sensitive diaphragms respond to local tissue pressure and can shield the upstream system from distal suction [6]. This simulator represents that behaviour using a pressure floor. We derived this simplifying rule for teaching. The published studies did not supply this equation or validate these numerical predictions.</p>
  <p>The fixed and gravitational valves precede the diaphragm. The position fraction f is the percentage divided by 100. It runs from the inlet (0) to the outlet (1). We allocate fraction f of both the total tube resistance and the signed drop to the upstream segment. A coiled or nonuniform path can have a different vertical profile. The external pressure is adjustable and stays fixed when the device moves.</p>
  <div class="math">M = P<sub>proximal</sub> + ρgfh − P<sub>threshold</sub> − P<sub>external</sub><br>R<sub>up</sub> = R<sub>open valve</sub> + f R<sub>tube</sub><br>Q = min(Q₀, max(0, M) / R<sub>up</sub>) &nbsp; for R<sub>up</sub> &gt; 0<br>When Q &gt; 0, ΔP<sub>ASD</sub> = ΔP<sub>net</sub> − Q R<sub>total</sub></div>
  <p>M is the pressure margin at the diaphragm before any resistive losses. During forward flow its inlet must remain at or above the external pressure. At M ≤ 0 this idealisation closes. At zero upstream resistance and positive M the flow is Q₀. The open resistance metric excludes the diaphragm. When the diaphragm stops flow, any positive residual drive remains unallocated. The static drop across each closed element cannot be inferred from flow alone.</p>
  <p><strong>Inlet boundary.</strong> With position and extra resistance both zero, the model chooses closure at equality and unrestricted flow immediately above it. A gap separates those branches on a graph. A pressure within 10⁻¹⁰ cmH₂O of zero is treated as zero. Small edits, including typing a rounded converted value, can therefore change the state. This abrupt switch is an idealisation.</p>
  <p><strong>Bench comparison.</strong> At otherwise fixed settings, increasing suction by lowering distal pressure cannot lower the calculated flow. Freimann et al. [10] observed different responses to increased suction in two membrane designs, including a fall in flow in one. The pressure floor cannot reproduce that response.</p>
  <p>The model omits diaphragm area ratios, membrane preload, encapsulation, intermittent closure, local compression and flow-regulating bypasses. It cannot establish a safe or effective implantation site. Changing the location of a purely gravitational unit at constant alignment has no independent effect in this model.</p>
 </section>
 <section class="panel"><h2>${icon('book')} Published bench measurements</h2>
 <p><strong>UK Shunt Evaluation Laboratory, 1997 [1].</strong> Czosnyka and colleagues tested seven valve models. A long distal catheter increased resistance by 100–200% in their experiments. This motivates including catheter resistance explicitly. The simulator does not apply a fixed percentage increase.</p>
 <p><strong>Miethke proGAV, 2006 [2].</strong> Allin and colleagues tested three valves. These values describe the apparatus in that study.</p>
 <table><thead><tr><th>Test condition</th><th>Reported finding</th></tr></thead><tbody>
 <tr><td>Static open resistance without distal catheter</td><td>0.53 ± 0.04 mmHg·min/mL</td></tr>
 <tr><td>Resistance with a 76 cm distal catheter</td><td>≈ 3.0 mmHg·min/mL</td></tr>
 <tr><td>Operating pressure shift with the gravitational unit vertical</td><td>+30 cmH₂O</td></tr></tbody></table>
 <p class="note">The paper gives ±0.04 as a 95% confidence limit. The value with the catheter already includes the valve. Adding it to a calculated tube resistance would count tubing twice. The simulated curves contain no measured points or fitted device data.</p>
 <p><strong>Separate 90 cm estimate [2].</strong> In their discussion, Allin et al. give a typical resistance of 2.5–3.5 mmHg·min/mL for approximately 90 cm of nominally 1.2 mm tubing. At 0.70 mPa·s the ideal tube gives 1.55 mmHg·min/mL. Inverting the formula gives an equivalent bore of roughly 0.98–1.06 mm for the cited range. That calculation cannot establish the manufactured diameter. Connectors can increase measured resistance [3]. Other local losses, tolerances and test conditions may also matter. The 76 cm result above is a different experiment on a complete assembly.</p>
 <p><strong>Position experiment, 2001 [7].</strong> Francel and colleagues kept the proximal tip fixed and varied valve height from 4 cm above to 8 cm below it. They measured higher outflow with lower placement in the assemblies tested. Their experiment moved the valve assembly. Our placement slider moves a separate ideal diaphragm, so the results are not directly comparable.</p>
 </section>
 <section class="panel"><h2>Interpreting the graphs</h2>
 <p>Choose A or B to edit that configuration. Select a horizontal axis to vary a single input across both curves, holding all other inputs fixed within each configuration. The markers represent the actual settings. Select a legend entry to hide or restore its curve. Use the pointer or the left and right arrow keys to inspect the same input on both lines.</p>
 <p>When configurations differ only in the variable on the horizontal axis, the curves coincide and the markers can still be distinct. The angle sweep recalculates opening pressure, any linked height and any linked outlet pressure. A distal-pressure sweep overrides the link for each sampled value. The height sweep holds valve orientation fixed. Its usual range is −10 to 60 cm. It expands to include the selected heights within the full −30 to 80 cm control range. An ASD position sweep leaves a disabled device off. Additional graphs include combined opening against angle and resistance against diameter or length. Curve CSV values retain the precision of the graph data. Plot each segment separately to preserve gaps. Settings in the first data row use the labelled base units. The sweep axes and result rows use the selected units.</p>
 <h3>Limits of interpretation</h3>
 <ul><li>Fixed pressures and an unlimited fluid supply omit CSF production, absorption, compliance, ventricular collapse and pressure feedback. The hourly figure is a unit conversion. It cannot estimate a patient’s hourly output.</li>
 <li>The valve has no hysteresis, opening transient, pulsatile response, leak or flow-regulating bypass. Anti-siphon action is optional and idealised. Actual gravitational units depend on alignment and design [1, 2].</li>
 <li>One uniform tube omits side holes, connectors, bends, tissue compression, partial blockage, ageing, air bubbles and separate proximal and distal bores [1, 3]. The absolute vertical separation |h| cannot exceed the tube length L, whether the outlet is above or below the inlet. In linked mode the same tube must span the full upright distance at 90°. The warning can therefore appear at 0° even though the current vertical drop is zero.</li>
 <li>Re = ρvd/μ, using mean speed v = 4Q/(πd²) in SI units. A warning at Re ≥ 2,000 is a conservative prompt to check the laminar approximation, not a transition law. Fully developed flow may be absent even below this value.</li>
 <li>The worked examples test algebra and unit conversions. They do not validate performance for any device or person. Use this tool for education and research only. It cannot guide valve selection, placement, adjustment or patient care.</li></ul>
 </section>
 <section class="panel" id="bibliography"><div class="row refs-top"><h2>${icon('book')} References</h2><div class="actions"><button id="fallback" class="button small">${icon('copy')}View or copy RIS</button><a class="button small primary download" href="CSF-Shunt-Hydrodynamics.ris" download>${icon('download')}Download RIS</a></div></div>
 <p>Ten records checked against PubMed. To import into Zotero, choose <strong>File → Import… → A file</strong>. If the download is unavailable, use <strong>View or copy RIS</strong>, then import from the clipboard.</p>
 ${refs.map((r,i)=>`<div class="ref"><h4>[${i+1}] ${r.title}</h4><p class="note">${r.authors.map(a=>{const [family,given]=a.split(', ');return family+' '+given.split(/[ -]/).map(s=>s[0]).join('')}).join(', ')}. <em>${r.journal}</em>. ${r.year}, ${r.volume}${r.issue?'('+r.issue+')':''}, ${r.start}${r.end?'–'+r.end:''}.</p><p>${r.note}</p><a target="_blank" rel="noopener noreferrer" href="https://doi.org/${r.doi}">DOI ${r.doi}</a> <a target="_blank" rel="noopener noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/">PubMed ${r.pmid}</a></div>`).join('')}
 </section>`;
}
