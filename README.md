# ShuntLab 1.8.1

An interactive educational simulator for cerebrospinal fluid (CSF) shunt hydrodynamics, developed with **Dr Ganesalingam Narenthiran MB ChB FEBNS FRCS(SN)** · [g_narenthiran@hotmail.com](mailto:g_narenthiran@hotmail.com) · 13 December 2026

[Open the simulator](https://rasan17.github.io/shunts/) · [Alternate site](https://csf-shunt-lab.valiantolm8.chatgpt.site) · [Standalone HTML](ShuntLab-Offline.html) · [Zotero bibliography](CSF-Shunt-Hydrodynamics.ris)

## Run the model

For offline use, download the raw **ShuntLab-Offline.html** file and open it in your browser. It includes the calculations, 28 simulator plots, a dedicated ASD pressure–flow graph, two time-course charts, a diaphragm hysteresis example, four device comparison views and 22 journal references. No installation or internet connection is required.

Choose **Load scenario → Flat vs upright** to see how a 50 cm vertical drop and a 20 cmH₂O gravitational threshold change the driving pressure. Edit configurations A and B independently. Select a graph axis to vary one parameter while the others stay fixed. The markers indicate the values selected in the controls. Export the results and curve data as CSV or the chart as SVG.

## Version 1.8.1 · 14 December 2026

[Inspect ASD hysteresis](https://csf-shunt-lab.valiantolm8.chatgpt.site/#asd) · [Compare published ASD data](https://csf-shunt-lab.valiantolm8.chatgpt.site/#asd-profiles)

Enable **Anti-siphon device** under **Valves & ASD**. The idealised diaphragm retains the original behaviour. Custom permits separate opening and closing margins above tissue pressure, a linear inlet resistance, and a prior state for snapshot calculations. External pressure, tube position and vertical drop remain independent inputs. Load **ASD hysteresis** for two identical assemblies with different histories. Inspect the graph using its slider or click a pressure and export that view as CSV or SVG.

For the custom relay, write Oₐ and Cₐ for its opening and closing settings. At static margin M ≤ Cₐ it closes, at M > Oₐ it opens, and between the two it retains its prior state. Add the inlet passage resistance Rₐ to both the local path resistance and the total path resistance. At positive flow the local limit is (M − Cₐ) / (Rᵤ + Rₐ), omitted for a zero denominator. The overall limit is the available net pressure divided by (R + Rₐ). Use the smaller value when open, otherwise zero. These are separate constraints on one flow. Without the ASD, Q₀ excludes Rₐ. The pulse uses the periodic state and the time course follows switch events at fixed posture. These are educational assumptions with no fitted device constants.

**Commercial profiles** displays the Delta Chamber, Integra Anti-Siphon Device and SiphonGuard observations from [Freimann et al. (2014)](https://doi.org/10.1007/s00701-014-2201-y). The inflow pressure was 10 cmH₂O. Only the two published conditions at 0 and −20 cmH₂O siphoning pressure are represented. The reported ± terms are retained. These data cannot identify a continuous curve, diaphragm thresholds or a hysteresis loop. Viewing them does not change A or B.

The independent SI audit checks 390,042 inputs, including 30,000 custom diaphragm cases. Numerical consistency does not establish clinical or device validity.

## Version 1.7.1

Use the ⓘ buttons next to graph axes, pressure terms, comparison rows and time-course controls to read definitions, units and equations. The pressure-head, proximal, distal and net-drive explanations show the active configuration’s instantaneous calculation. Enter or Space opens a definition and Escape closes it. These controls stay out of CSV and SVG exports.

## Version 1.7.0

[Load the dynamic BMI comparison](https://csf-shunt-lab.valiantolm8.chatgpt.site/#bmi) or choose **Load scenario → BMI with dynamic ICP**. For your own configurations choose **VP pressures → BMI adjustment → Flow vs BMI**. Switch between **Fixed ICP** (default) and **Dynamic ICP**. Both the custom baseline and the published regression are available.

- **At time** follows the shared ICP and volume solver for 0–240 minutes at each BMI. Use **Edit CSF settings** to adjust starting ICP and volume, production, compliance, native absorption, sinus pressure, outflow resistance, shunt and valve history. Return to the BMI graph to see the result.
- **Equilibrium** follows valve, diaphragm and absorption changes to the reachable limiting pressure. For an affine branch with combined conductance G > 0, the time constant is C/G and the limiting pressure is P + (F − N − Q)/G. If a threshold is reached first, the model switches branches and repeats. Approaching a threshold asymptotically does not trigger a spurious opening. Missing points indicate unavailable results, including volume depletion or no finite equilibrium.
- Plot shunt flow, ICP, native absorption or CSF volume. **Export → Curve data** includes both configurations, units, settings, volume, rates, status and flags. The main simulator cards and configuration export retain the instantaneous calculation.
- In the example, A at BMI 25 approaches 10.171 cmH₂O with 0.122 mL/min through the shunt and 0.208 mL/min native absorption. In B at BMI 35, native absorption is off. Starting at 12 cmH₂O, ICP rises until the valve opens at about 6.71 min and tends to 14.677 cmH₂O at 0.33 mL/min. Inspect both curves at the same BMI to isolate the effect of native absorption.
- The dynamic curves use independent resting runs with fixed posture and constant compliance. They exclude pulse and Valsalva. BMI influences the outlet pressure through a population association. The calculation cannot predict individual responses to weight change or establish a clinical BMI threshold.

**Proximal pressure** is the inlet pressure, represented by ventricular ICP in VP mode. **Pressure head** is the proximal pressure plus the hydrostatic contribution minus the outlet pressure, before any valve threshold or anti-siphon effect.

## Version 1.6.0

Under **VP pressures**, keep **BMI adjustment** enabled and choose **Custom baseline** (default) or **Published regression** in each configuration. Load **Compare BMI models** to see the two methods side by side at BMI 29. The **Tip IAP vs BMI** graph compares local pressures. The **Flow vs BMI** graph shows the effect on flow.

- **Custom baseline** interpolates the editable supine and erect upper IAP values at BMI 25, then adds the BMI offset. At 0° and BMI 29, the initial 5 cmH₂O gives 6.69 cmH₂O.
- **Published regression** uses the complete Sahuquillo equation for resting upper IAP, (0.31 × BMI − 5.5) mmHg. BMI 29 gives 3.49 mmHg (4.74 cmH₂O). This is an intraoperative group estimate. Keeping the same upper reference across angles is a model assumption. The fitted equation includes no posture term. Both modes add pelvic depth and strain separately. Turning BMI adjustment off restores your unadjusted pressure endpoints.

**Compare IAP with Cobb et al.** shows modelled upper and distal IAP at rest alongside the study’s mean bladder pressures of 1.8 mmHg supine and 20.0 mmHg standing. These values use a different reference level and leave the simulation unchanged. For a pelvic tip the default 20 cm erect offset adds 20 cmH₂O to the default 2 cmH₂O upper reference at BMI 25.

For a manual starting pressure, open **ICP & volume → Starting conditions** and edit **Initial ICP**. Select **Follow resting ICP from simulator** to relink it.

## Version 1.5.1

Select **Gravity device → No gravitational device** for A or B. This makes the gravitational contribution zero at every angle. The fixed DP valve, open resistance, pressure inputs, height link and independent diaphragm ASD retain their settings. The time course uses one opening pressure and one closing pressure across postures. When removing the gravity unit with separate closing enabled, the simulator keeps the supine closing pressure up to the fixed DP opening setting.

For a controlled comparison, copy A to B before removing the unit from one configuration. With fixed DP 5 and a neutral 0/20 gravitational accessory, both configurations open at 5 cmH₂O horizontally. Upright the thresholds are 5 without the accessory and 25 with it. The same vertical drop contributes to both. The configuration without a gravity unit remains constant when sweeping accessory settings on the other configuration.

## Version 1.5.0

Choose **Gravity device** separately in A and B. Try SHUNTASSISTANT 2.0 and proSA with both gravity settings at 20 cmH₂O and fixed DP at 5. At 30° with neutral alignment the ideal combined pressures are 15 and 5 cmH₂O. At 90° both are 25. Named profiles enforce catalogue ratings and only permit continuous sweeps shared by both configurations. Edit named settings in the simulator. The time course shares the selected angular law and permits hypothetical closing gaps.

- **Fixed profiles** include paediSHUNTASSISTANT (10), original SHUNTASSISTANT (15–35 in steps of 5) and SHUNTASSISTANT 2.0 (10–35 in steps of 5). The separate differential pressure is added to the sine projection.
- **Adjustable profiles** include proSA and integrated M.blue (0–40). We estimate gravitational pressure as max(0, 40 max(0, sin α) − (40 − G₉₀)) in cmH₂O. The opposing spring approximation gives the 30° onset illustrated by MIETHKE for proSA at 20. Its extension to other settings and M.blue is hypothetical. M.blue uses a fixed integrated DP of 0, 5 or 10, with the 15 variant distinguished because it appears in Figs. 21–22 of the V04 manual but is omitted from the operating description.
- **Compare data** opens interactive reference charts with linked source documents and CSV export. Angle examples use approximate manufacturer illustrations. Pressure versus flow uses nominal vertical ratings at 5 mL/h (20 mL/h for M.blue) and the simulator’s simplifying zero-flow threshold assumption. Additional valve resistance is user specified. No curve has been fitted.
- **Bench flow** shows static means at four pressures and inclinations from [Kimura et al., Table 1](https://doi.org/10.1007/s00701-016-2912-3) for the original SA and proSA at 20. The comparator uses the control rig at 60 cmH₂O to estimate series resistance. Discrepancies include the assumed rig resistance, valve effects and measurement variation. The panel uses source units throughout. It never overwrites the simulator settings.

These are educational engineering approximations. The device names identify the source of nominal settings. No individual device or clinical shunt performance has been validated.

## Version 1.4.4

- **VP pressures → Valsalva manoeuvre → Example settings and measured ICP** distinguishes the seated baseline (−4.2 mmHg), phase I mean (25.1 mmHg) and reported paired rise (+29.4 mmHg) in [Yiangou et al., Table 2](https://pmc.ncbi.nlm.nih.gov/articles/PMC10936629/). Enter only the change in the ICP rise field. The model keeps its illustrative +30 cmH₂O default.
- In **Time course**, a mismatch between starting ICP and unshunted equilibrium with fixed sinus pressure now points to **Link sinus pressure to tilt**. The choice remains optional.
- A new sampling check splits the cardiac cycle at the ideal diaphragm switch and tests very brief openings. It preserves the analytical mean and the existing accuracy checks. All pressure, flow and time-course equations are unchanged.
- Example 3A gives a mean tube speed of 0.578 m/s (57.8 cm/s). [Pomerenk et al. (2023)](https://doi.org/10.1017/jfm.2023.99) give the approximate pipe entrance length used in the flow scales.

## Version 1.4.3

- The VP check uses the rigid tip distance √[(H + z₉₀)² + z₀²] for either sign of the supine offset. The signed pressure head still uses the vertical projection.
- With separate opening and closing, a previously closed valve at exact opening starts closed if pressure is stationary or falling. Rising pressure opens it at time zero.
- Under **Valves & ASD**, enable the anti-siphon device. **Gravity unit after ASD** changes which pressure loads reach the diaphragm. **Set vertical drop separately** lets you model a nonuniform route. The defaults preserve the previous routing. Settings carry into the graphs, time course and exports.
- **Calculation** and the comparison table show tube speed, dynamic pressure and approximate laminar entrance length. Pulse mode adds Womersley number and inertial scales. These estimates help judge the limitations of quasi-steady flow. They do not correct the flow or predict device performance.
- Regression tests cover both signs of the pelvic offset, valve history at threshold, component order, independently set drop, segment lengths and graph output. The independent SI calculation now varies routing and verifies the VP distance.

## Version 1.4.2

Choose **Load scenario → Rest vs Valsalva**, select B and change the strain fraction under **VP pressures**. The controls and configuration CSV report the signed change in net drive before the diaphragm. At 50%, the illustrative +30 and +40 cmH₂O rises become +15 and +20 cmH₂O, reducing drive by 5 cmH₂O. Equal rises cancel in this difference but may change the diaphragm margin. A snapshot cannot resolve brief valve transitions. The pressure and flow equations are unchanged.

[Yiangou et al. (2024)](https://doi.org/10.1080/01658107.2023.2281433) reported a seated phase I mean ICP increase of 29.4 ± 13.5 mmHg over the first two seconds (mean ± SD, 17 manoeuvres in three participants). The adjustable examples represent no measured ICP/IAP pair. Reference 14 remains in the 22-article bibliography.

The displayed date and DC.date identify the release date. The test suite checks the hosted page structure, versioned imports, time-course modules and inline bibliography numbers against the same data that generate the standalone file and RIS.

## Version 1.4.1

In **ICP & volume**, the time cursor and CSV now show a signed balance residual in mL. The solver integrates shunt flow and native absorption separately along each pressure segment. The residual equals produced volume minus absorbed volume, shunted volume and the change in stored volume. The previous release inferred drainage by subtraction. The new check detects discrepancies in volume accounting, but cannot validate a shared pressure law or patient response.

The original sinus pressure remains fixed by default. With no shunt, native absorption and positive production, the equilibrium ICP is sinus pressure + production × outflow resistance. The default is 9.95 cmH₂O. Select **Link sinus pressure to tilt** for separate editable endpoints with sine interpolation using the trunk angle. The illustrative values 7.05 and −14.95 cmH₂O balance the default VP starting ICPs of 12 and −10 at 0.33 mL/min and 15 cmH₂O·min/mL. These assumed values remain fixed when you edit production. [Qvarlander et al. (2013)](https://doi.org/10.1152/japplphysiol.00711.2013) modelled postural venous effects including jugular collapse. This simple interpolation omits that mechanism.

## Version 1.4.0

Open [ICP & volume](https://rasan17.github.io/shunts/#course) to compare the time courses for A and B. Set the starting ICP (or follow the resting simulator value), cranial CSF volume, production, compliance and duration. The initial 120 mL, 0.33 mL/min and 1 mL/cmH₂O are editable examples. Enable or disable shunting and native absorption separately. The time cursor reads both charts. Export the values, settings and valve events with **Time series CSV**.

### Opening and closing

Set combined opening pressures for neutral supine and erect alignment. These are the sums of fixed differential pressure and gravitational load, shared with the instantaneous simulator. For the idealised standalone gravity component set its horizontal load to zero. At an effective inclination α from horizontal, O = O₀ + (O₉₀ − O₀) w, where w = max(0, sin α) within the model’s orientation range. At 30° the 5/25 cmH₂O pair gives 15 cmH₂O. Implant angle and head flexion change α.

By default closing and opening coincide. Enable **Separate closing pressures** to set a common gap or edit both closing endpoints independently. Closing K uses the same angular weighting. For O > K, the valve opens when rising drive reaches O and closes when drive falls to K. The prior valve state matters between these values. While open, forward flow follows max(0, drive − K)/R, subject to the model’s diaphragm limit. This is an illustrative hysteresis law. The instantaneous and cardiac plots continue to use opening pressure alone.

### Pressure and volume balance

At a fixed posture, dV/dt = F − N − Q and P = P₀ + (V − V₀)/C. F is production, Q is shunt flow, C is constant compliance and N = max(0, P − sinus pressure)/outflow resistance when native absorption is enabled. The solver integrates each linear segment analytically, switches at valve and drainage boundaries and stops at zero volume. In **Production only**, 0.33 mL/min adds 9.90 mL in 30 minutes. The **Valve opening** and **Valve closure** examples illustrate threshold crossings.

The initial volume anchors the curve. Pressure changes depend on compliance. This local approximation omits nonlinear compliance, craniospinal redistribution, time-varying posture, arterial pulses and Valsalva during the run. It represents a single fluid compartment. See **Model & evidence** for the assumptions and references.

## Version 1.3.0

Choose **Load scenario → Pulse at the opening threshold**, **Pillow and retromastoid unit** or **Reading upright**. Both new switches start off in the original scenarios. Settings are independent in A and B.

### Arterial ICP pulse

The switch imposes an illustrative cardiac component on proximal pressure. Set the peak-to-peak ICP change, heart rate and time within a two-second trace. Mean ICP comes from the bench inlet or from the VP posture model with any Valsalva increment. Pressures in this formula use one consistent unit. The entered change represents ICP, not arterial blood pressure.

- ICP(t) = mean ICP + (peak-to-peak change / 2) sin(2π × bpm × t / 60).
- The instantaneous pressure updates both the total drive and the upstream anti-siphon margin. At 75 bpm and 4 cmH₂O peak to peak the first peak comes at 0.2 s, 2 cmH₂O above the mean.
- The cycle mean integrates the ideal piecewise linear flow law over a sine wave. The solver splits at valve, diaphragm and branch thresholds. The mean is independent of heart rate at constant amplitude in this approximation. A constant pressure at the opening threshold gives zero flow. Adding the example wave yields a mean of 0.454 mL/min with the default tube and ASD off.
- The time plots show the instantaneous ICP and flow. The other plots use the selected time. Sweeping proximal pressure sets the current inlet pressure directly. The CSV distinguishes instantaneous flow, flow at mean pressure, and cycle mean. Hourly estimates are suppressed during pulsation and strain.

[Qvarlander et al.](https://doi.org/10.1088/0967-3334/31/11/008) studied the relationship between mean ICP and cardiac pulse amplitude. [Koueik et al.](https://doi.org/10.1093/neuros/nyab336) studied the influence of pulsation in a benchtop system. The imposed sine wave omits real waveform shape, compliance, wave travel, inertia, valve response time and feedback.

### ShuntAssistant orientation

Enter the signed implant angle δ relative to vertical with the trunk upright and head neutral. It is the fixed offset relative to the neutral longitudinal body axis. Positive is anterior. Negative is posterior. With **Retromastoid unit** on, set pillow flexion φ₀ and erect flexion φ₉₀ independently. At body angle θ from horizontal the model uses φ = (1 − θ/90°) φ₀ + (θ/90°) φ₉₀. The body-fixed mode uses φ = 0. Zero implant resets only δ.

The signed unit tilt from vertical is β = θ + δ + φ − 90°. With δ = +10° and φ = 20°, the same unit is 60° short of vertical when supine and 30° beyond vertical when erect. A 0/20 cmH₂O ideal gravity unit with 5 cmH₂O fixed DP has combined thresholds of 15.00 and 22.32 cmH₂O respectively. The new opening plots vary implant angle or current neck flexion at fixed trunk angle.

The geometry uses sagittal rotation only. Neck flexion affects the gravity element alone. Linear interpolation is an assumption. Neither the tip separation nor ICP changes with neck flexion. A unit past inverted horizontal has zero added load by extrapolation. ShuntLab models an ideal gravity element and provides no measured Miethke device curve, calibration or placement recommendation.

## Version 1.2.0

Switch on **VP pressures** separately in A and B, or load **Upper peritoneum vs pelvis**, **BMI and abdominal pressure** or **Rest vs Valsalva**. The new mode replaces the bench pressures and geometry for that configuration. Turning it off restores those inputs. Pressure controls accept cmH₂O or mmHg.

- **Posture.** Set supine and erect intracranial pressure (ICP) and upper reference intra-abdominal pressure (IAP). For custom endpoints, the resting pressure before any BMI adjustment is P₀ + (P₉₀ − P₀) sin θ, with θ measured from horizontal. The synthetic defaults draw on separate studies by [Pennacchietti et al.](https://doi.org/10.1007/s00381-022-05659-5) and [Böse et al.](https://doi.org/10.1007/s00701-017-3439-y). The former studied 11 shunted participants aged 4–35.2 years (median 15.8). The latter corrected to different levels by posture. The endpoints and interpolation are illustrative.
- **Distal site.** H is the upright drop to the upper abdominal reference. The additional vertical drop z is zero for an upper tip and z₀ cos θ + z₉₀ sin θ for a pelvic tip. The total drop is H sin θ + z. A depth gradient k adds kz to local IAP in cmH₂O when distances are in cm. At 100% the extra hydrostatic head and local IAP cancel in the overall drive. The chosen ASD position still follows the projected total drop. Keep tube length separate. The regional gradient is adjustable and has no fitted anatomical calibration.
- **BMI.** The custom IAP offset is 0.31 × (BMI − 25) mmHg, based on the intraoperative association in [Sahuquillo et al.](https://doi.org/10.1227/01.NEU.0000311071.33615.E1). Böse et al. found correlations in both positions (upright r = 0.51, supine r = 0.65). Applying the same slope across postures is an extrapolation. Disable the adjustment if the entered values already include body habitus.
- **Valsalva.** A fraction e from 0 to 1 scales two independently chosen increments. ICP = resting ICP + e ΔICP. Local IAP = resting upper IAP from the selected method + kz + e ΔIAP, all in consistent pressure units. The default rises of 30 and 40 cmH₂O are hypothetical. Yiangou et al. reported a mean phase I ICP rise of 29.4 mmHg (approximately 40 cmH₂O). Hourly drainage is omitted during strain. The model gives separate pressure snapshots and cannot estimate the time course or drained volume. See [Yiangou et al.](https://doi.org/10.1080/01658107.2023.2281433) and [Shaw et al.](https://doi.org/10.1080/02640414.2014.889845) for separate observations.

The five additional plots cover ICP and total pressure head against angle, plus flow against BMI, strain fraction and erect pelvic offset. The distal pressure plot shows local tip IAP in VP mode. Assumed inputs remain editable and exported. No patient-specific predictions, coupled ICP feedback or fitted valve performance are provided.

## Version 1.1.4

This release addresses the four reporting findings in the 13 December 2026 audit of 1.1.3. The flow equations, all twelve worked examples and all ten references are unchanged.

- Base-unit inputs and the input comparison retain the stored values. Converted inputs reveal full precision on focus. A warning identifies flow states sensitive to re-entry of the rounded mmHg values.
- The inverse-gravity flag uses each sampled pair of opening settings. The chart and SVG describe the affected range.
- The plot adds samples within continuous branches of curved flow and resistance graphs. Midpoint refinement uses an absolute tolerance of 0.00018 in base output units plus 0.00001 times the absolute midpoint value. This is a sampling criterion, not an error bound over the whole interval. A visible note reports a depth limit of 40 or 8,192 total samples if reached. Select an exact input to calculate its value.
- CSV segment breaks follow the ideal zero-upstream-resistance ASD switch with positive unrestricted flow. Their classification is independent of screen pixels and series visibility. Plot each segment separately.

## Version 1.1.3

The signed valve offset follows Huang et al., Figure 6. Positive means anterior and negative means posterior. Huang uses the head as a reference. ShuntLab uses the body and models a single signed offset. The two references coincide when head and trunk are aligned.

The initial linked upright outlet pressure is 20 cmH₂O (about 14.7 mmHg), close to the mean sitting abdominal pressure in the 13 shunted participants studied by [Kajimoto et al.](https://doi.org/10.3171/jns.2000.93.4.0614). In that group the mean sitting shunt perfusion pressure was −14.2 + 42.9 − 14.7 = 14.0 mmHg. This equals approximately 33% of the 42.9 mmHg hydrostatic pressure before subtracting any valve threshold. The 67% offset concerns pressure only. ShuntLab applies no percentage correction to flow or pressure. The observation is cohort-specific and does not validate the interpolation.

The distal link remains off initially. Worked example 10 retains its original illustrative 15 cmH₂O endpoint. All 12 worked comparisons and the flow equations are unchanged. The upright span warning checks the full geometry in linked mode even when the current drop is zero.

## Version 1.1.2

Pressure and resistance entries in mmHg now accept the full converted range. For example, 29.4223 mmHg is a valid proximal pressure. Entering 29.43 caps the setting at exactly 40 cmH₂O and displays a notice. This allowance extends only to the next hundredth beyond a converted boundary. A larger error or Escape restores the value from before the edit. Home and End on a slider select the exact limits.

Each SVG export has unique identifiers for inline use. Tests cover restricted angle sweeps, valve offset, diaphragm transitions and input bounds. The solver still rejects zero-length tubes, and now also checks total resistance before division. The hydrodynamic equations and all 12 worked examples are unchanged.

## Version 1.1.1

The flow calculations and all twelve worked examples are unchanged. The evidence page now uses the valve angle α in the combined threshold and the body angle θ in the linked height. A negative manual height puts the outlet above the inlet. Either direction is geometrically impossible if |h| exceeds the tube length. The simulator, chart and CSV exports flag this condition.

A collapsed horizontal range falls back to the control limits. If these are unusable, the graph clears and explains why a curve or SVG cannot be exported. Graph tests cover unavailable and restored charts, tick spacing, signed height and scenario selection.

## Version 1.1

The original nine examples retain their inputs and flows. Three more comparisons explore outlet pressure with tilt, gravity unit alignment and an equivalent tube bore. Eighteen graphs are available.

Curve exports now use the same full-precision coordinates and values as the graph. Plot each CSV segment separately across an ideal diaphragm switch. The first data row carries the fixed settings and each row carries model flags. Chart images include settings and warnings. Zero-flow residual pressure is shown separately because the static split across closed elements is indeterminate.

## Posture, valves and anti-siphon device

- Use **Body angle** to move between supine at 0° and standing at 90°. When linked, the drop between the tips is the upright drop multiplied by sin θ. For bench experiments with a fixed height, uncheck **Link height to angle**.
- In bench mode, enable **Link distal pressure to tilt** to interpolate between two absolute outlet pressures. The outlet equals P₀ + (P₉₀ − P₀) sin θ. The inlet stays fixed. The default linked endpoints of 0 and 20 cmH₂O are illustrative. These are absolute pressures. The linked comparison in example 10 uses 0 and 15 cmH₂O. [Cobb et al.](https://doi.org/10.1016/j.jss.2005.06.015) measured posture-related differences in healthy adults. [Kajimoto et al.](https://doi.org/10.3171/jns.2000.93.4.0614) also observed changes in intracranial pressure in shunted participants. Neither study establishes this interpolation.
- **Implant angle** adds a signed angle to body tilt without changing tip height. Explore a +30° anterior offset with **Load scenario → Gravity unit alignment**. At 60° body tilt, a +30° offset puts the valve at its maximum gravitational load.
- Under **Valves & ASD**, a separate fixed DP threshold is added to the gravitational valve’s two settings. For a combined 5/25 cmH₂O valve enter 0 fixed, 5 supine and 25 upright. For a 5 cmH₂O fixed valve and a 0/20 gravity unit, enter 5 fixed, 0 supine and 20 upright. The two examples give the same total opening pressure.
- Enable the **Anti-siphon device** to move an ideal diaphragm from the inlet (0%) to the outlet (100%). The display shows both the distance along the tube and the vertical drop to the device. **Load scenario → Anti-siphon position** compares 20% and 80%. Use **With and without ASD** for a flow comparison with the device disabled in A.
- Select **Pressures & tube** to change endpoint pressures, tubing geometry, viscosity and added open-valve resistance. More graphs include opening pressure against angle and flow against external pressure.

## Interpretation

ShuntLab treats the inlet and outlet as reservoirs with imposed pressures at each posture. It uses the signed vertical drop between the tips, a one-way valve threshold and Hagen–Poiseuille resistance for a single uniform tube. The equations use consistent units.

- ΔP = P<sub>proximal</sub> − P<sub>distal</sub> + ρgh − P<sub>opening</sub> − P<sub>gravity</sub>
- R<sub>tube</sub> = 128μL / (πd⁴)
- Generic and fixed profiles only · P<sub>gravity</sub> = G₀ + (G₉₀ − G₀) max(0, sin(θ + δ + φ))
- Q₀ = max(0, ΔP) / (R<sub>tube</sub> + R<sub>open valve</sub>)

At zero offset and zero neck contribution the body and valve tilt together. The gravitational response extends the ideal sine law in [Huang et al. (2022)](https://doi.org/10.1016/j.bj.2021.08.001). The pressure-sensitive device is an educational approximation. [Francel et al. (2001)](https://doi.org/10.1007/s003810000415) measured position effects in specific valve assemblies. Those data do not calibrate this model.

Without an ASD, Q = Q₀. The fraction f of tubing before the diaphragm sets its share of resistance. The fraction u of the total signed drop defaults to f. It can be set separately, for instance to explore extra coiled tubing distal to the diaphragm. In linked mode u also sets the share of the full tip distance. In manual mode only vertical distances are checked. Each segment must fit its tubing.

P<sub>up</sub> is the combined opening threshold by default. When gravity follows the diaphragm, only fixed DP is deducted upstream. Added valve resistance stays upstream in both layouts. The full opening threshold in Q₀ is unchanged. For the time course, substitute closing pressure K on the open branch. With gravity downstream the upstream part is max(0, K − G), assigning the opening–closing gap to fixed DP first. This split cannot be inferred from the combined pressures alone.

- M = P<sub>proximal</sub> + ρguh − P<sub>up</sub> − P<sub>external</sub>
- R<sub>up</sub> = R<sub>open valve</sub> + f R<sub>tube</sub>
- For positive R<sub>up</sub>, Q = min(Q₀, max(0, M) / R<sub>up</sub>). At zero upstream resistance, Q is Q₀ for positive M and zero otherwise.

This simplified pressure floor omits membrane geometry, tissue variability, encapsulation and other device-specific behaviour.

The instantaneous simulator assumes laminar equilibrium and an unlimited fluid supply. The separate time course adds constant compliance, mass balance and optional valve hysteresis. **Use for education and research only.** Calculated flows cannot predict patient drainage or guide treatment.

**Model & evidence** distinguishes the simulated curves from the bench measurements in [Czosnyka et al. (1997)](https://doi.org/10.1136/jnnp.62.1.43) and [Allin et al. (2006)](https://doi.org/10.1186/1743-8454-3-9). Allin’s discussion gives a typical 2.5–3.5 mmHg·min/mL for 90 cm of nominal 1.2 mm tubing, compared with 1.55 calculated for an ideal tube at 0.70 mPa·s. The equivalent-bore comparison is a sensitivity exercise. The RIS download contains these and nineteen supporting references. Zotero users can also copy the RIS records from the simulator.

The pressure floor cannot reproduce every membrane response to suction. See [Freimann et al.](https://doi.org/10.1007/s00701-014-2201-y). If upstream resistance is exactly zero, equality selects closure and a positive margin allows unrestricted forward flow. The graph leaves a gap at this discontinuity.

## Development

The web version uses native JavaScript modules. Serve the repository root with a static HTTP server. To preview locally with Python 3, run the following from the repository root and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Edit the source files alongside `index.html`. Rebuild the standalone HTML and RIS file and run the tests with Node.js (tested with Node 24). No external packages are required.

```sh
node bundle.mjs
node --test model.test.js
```

| File | Purpose |
| --- | --- |
| [model.js](model.js) | Equations, unit conversions, controls, scenarios and graph definitions |
| [course.js](course.js) and [trends.js](trends.js) | CSF balance, valve events, comparison charts and time series CSV |
| [asd.js](asd.js) | Pressure sweeps, commercial bench data and dedicated ASD exports |
| [app.js](app.js) and [plot.js](plot.js) | Interactive controls, comparison curves and exports |
| [reading.js](reading.js) and [references.js](references.js) | Worked examples, assumptions, evidence and RIS records |
| [bundle.mjs](bundle.mjs) | Generates the offline HTML and bibliography |
| [model.test.js](model.test.js) | Tests calculations, extreme inputs, graph values and output files |

For an additional independent numerical check, run `python3 verify.py .` in the project root. This creates a new results directory in the current folder. It compares the model with a radius-based SI calculation and a bisection solver for the pressure constraints across 200,000 seeded bench configurations, 50,000 seeded VP configurations, 50,000 seeded configurations varying cardiac and head settings plus 50,000 named-device cases, 10,000 cases without a gravitational device and 36 worked configurations. Python 3 and Node.js are required. There are no third-party dependencies.

The tests check mathematical consistency and file integrity. They do not establish clinical validity.
