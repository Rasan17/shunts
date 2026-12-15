# ShuntLab change log (versions 1.9.0 to 2.0.9)

Newest changes first. Each version lists what changed and why. The 1.9.1–2.0.5 sections also record which external review points were accepted or rejected, and on what evidence.

## 2.0.9 — ChatGPT retest of 2.0.8

ChatGPT confirmed that the 2.0.7 regression is resolved and that F1–F3 meet their references. It found two further errors at an inlet resistance of about 10⁻¹⁵ cmH₂O·min/mL, both also present in 2.0.5. Both were reproduced on its 72-case grid (23 failures in 2.0.8).

| ID | Problem | 2.0.8 | 2.0.9 | Reference |
|---|---|---|---|---|
| A | Diaphragm-limited interval one floating-point step wide (90 cm × 1.0 mm, U = 10⁻¹⁵): branch chosen from a midpoint that rounded onto an endpoint; diaphragm closed and cycled | ICP 12.80, flow 1.79, 8 switches | ICP 11.000, flow 0.33, 0 switches | 11.000, 0.33, 0 |
| B | Exponential compliance (60 cm × 1.2 mm, U = 10⁻¹⁵): drainage integral subtracted two nearly equal numbers | Drainage 1.017 mL; balance residual 9.83 mL | 10.845 mL; residual < 10⁻¹³ mL | 10.845 mL; 0 |

**Changes.**
- *Branch choice:* the flow branch on each segment is chosen from the interval between adjacent knots, not from a midpoint.
- *Unrepresentable limited interval:* if b + (b − a)·U/(R − U) rounds to b, the pressure holds at b with the diaphragm open, its exact behaviour to within U·F, and the run reports "Open". U = 0 exactly keeps its singular branch.
- *Exponential drainage integral:* for xh > 1 it uses L = xh + ln(1 + diff·(e^(−xh) − 1)/α), which cancels up·h exactly. This is ChatGPT's proposed regrouping.
- Two built-in self-tests added (71 in total).

**Checks.**
- ChatGPT's `extended.cjs --strict` (72 cases: 4 tubes, 2 compliance laws, 9 resistances): 0 failures; largest deviation 1.8 × 10⁻¹⁵ cmH₂O, 1.4 × 10⁻¹⁵ mL/min, 2.0 × 10⁻¹⁴ mL drainage.
- `cutoff.cjs --strict`: 0 mismatches. F1–F3 checks: within reference.
- 3,000 random ordinary time courses against 2.0.5: identical pressures, identical event counts, flows within 2.5 × 10⁻¹⁴ mL/min.
- Self-tests 71/71; all regression suites and both click-throughs pass.

## 2.0.8 — ChatGPT retest of 2.0.7

**Confirmed regression in 2.0.7.** ChatGPT's retest confirmed F1–F3 fixed, and found that my 2.0.7 fix for F2 was wrong: rounding an inlet resistance below 10⁻⁵ cmH₂O·min/mL to zero let a custom diaphragm reach its closing pressure and cycle, when the exact solution stays open at b + U·F. Example (custom ASD 4/2 at the inlet, tissue 4, DP 5, inlet 12, U = 9 × 10⁻⁶): 2.0.7 gave ICP 12.25 and flow 0 after 9 switches; the reference is ICP 11.00000297, flow 0.33, no switches. Reproduced exactly.

**Fix.**
- The resistance cutoff is removed; U stays strictly positive in the relay equations and U = 0 keeps its singular branch.
- F2 is now handled at its source: flow is affine in P on each segment, so the reported flow is q + g·ΔP from the segment's own pressure change, and the equilibrium flow uses the same branch. This keeps the digits that (P − b)/U loses.
- The diaphragm's tolerance comparison against unmerged thresholds (F1) now applies only at t = 0. Afterwards the exact comparison of 2.0.5 is kept, because on the limited branch P exceeds b by U·F, which can be far below 10⁻¹⁰.
- Three built-in self-tests added (69 in total): ideal ASD with U = 10⁻¹⁵, and the custom-diaphragm case on both sides of the former cutoff (U = 5 × 10⁻⁶ and 1.1 × 10⁻⁵).

**Checks.**
- ChatGPT's `cutoff.cjs --strict`: 0 mismatches (U = 5, 9, 10, 11 × 10⁻⁶).
- ChatGPT's F1–F3 checks: all within reference tolerance.
- The custom diaphragm now stays open with flow 0.33 for every U from 10⁻¹⁵ to 10⁻⁴; U = 0 reports "Cycling", as in 2.0.5.
- 3,000 random time courses compared with 2.0.5: identical pressures; flows within 1.7 × 10⁻¹⁰ mL/min, the difference being 2.0.8's improved precision at tiny U.
- Self-tests 69/69, all regression suites, and the click-through of all scenarios and the Teaching page pass.

## 2.0.7 — ChatGPT execution audit of 2.0.5

ChatGPT ran the 2.0.5 JavaScript in Node.js against independent hydraulic, RK4, pulse and sampling calculations (15,000 random configurations, 1.2 million ASD points, 66/66 self-tests). It found three discrepancies, all confined to inputs within about 10⁻¹⁰ cmH₂O of a switching threshold or to resistances near 10⁻¹⁵. Each was reproduced exactly before it was fixed (`audit-2.0.5-repro.js`).

| ID | Finding | Before | After | Reference |
|---|---|---|---|---|
| F1a | Time course reversed the start-up ASD state after merging thresholds (P = 10.00000000008) | Q₀ 0; ICP(1 min) 10.000 | Q₀ 2.10246243; ICP 8.36476524 | 2.10246243; 8.36476524 |
| F1b | Same, opposite direction (P = 10.00000000016) | Q₀ 2.10246243; ICP 8.365 | Q₀ 0; ICP 10.000 | 0; 10.000 |
| F2 | Added resistance 10⁻¹⁵: ASD-limited flow lost to rounding; equilibrium refused at 10⁻⁷ and 10⁻¹⁵ | Q(30) 0; no equilibrium | 0.33000000; equilibrium 0.33 | 0.33 |
| F3 | Pulse mean used a different opening boundary from the instantaneous gate (pp 4 × 10⁻¹⁰) | 1.78249176 | 1.18832784 | 1.18832784 |
| F3′ | Same, pp 10⁻⁹ | 1.78249176 | 1.55399694 | 1.55399694 |

**Changes.**
- *Start of the time course:* the valve and diaphragm states, and the diaphragm checks at each event, are decided from the unmerged thresholds with the simulator's 10⁻¹⁰ cmH₂O tolerance. Merging nearby thresholds is kept for the integration itself.
- *Small upstream resistance:* in the time course, an upstream resistance below 10⁻⁵ cmH₂O·min/mL was treated as zero. **This caused a regression and was replaced in 2.0.8.**
- *Pulse averaging:* the cycle mean applies the same dead band as `simulate()`, with integration cuts at both edges of each band.

**Unchanged.** Self-tests 66/66; regression suites (worked examples, time course vs RK4, 10,824 coincident-threshold cases, 2,700 boundary cases, 480,800-point ASD sweep, two-catheter runs, pulse brute force) and the click-through of all scenarios and the Teaching page pass with no errors. For pp 10⁻³ cmH₂O the cycle mean moves by 2 × 10⁻⁷ mL/min, the dead band's own width.

## 2.0.6 — Teaching page

**Added.** A **Teaching** page (new tab in the top menu): a seven-step animated sequence for lectures.

1. Differential-pressure valve, lying flat
2. Standing up: the siphon
3. Add an anti-siphon device
4. Anti-siphon device under scar (raised tissue pressure)
5. Gravitational unit instead
6. Raised abdominal pressure
7. Free play

The patient tilts on a table (0–90°, with an *Animate tilt* button); flow dots move at a speed proportional to the computed flow; the ventricle-to-tip column is drawn; readouts show ICP, column, abdominal pressure, opening pressure, net drive and flow against CSF production (0.33 mL/min); a flow–angle graph marks the current posture. Teaching defaults: VP shunt, Bactiseal kit 82-3072 catheters, 10 cmH₂O DP valve, ICP 17 cmH₂O supine and −5 cmH₂O erect, abdominal pressure 5/2 cmH₂O, idealised gravitational unit 0/20 cmH₂O, idealised anti-siphon device at 20% of the tube with tissue pressure 5 cmH₂O. All are adjustable under *Devices and pressures*.

**Unchanged.** The page only builds settings and calls the existing `simulate()`. Every calculation module is byte-identical to 2.0.5 apart from the version string in `mod_model`. Self-tests 66/66; regression suites and the 23-scenario click-through pass with no console errors.

## Verification status of 2.0.5 (release)

An independent execution-based audit by Google Antigravity found **no new defects** in 2.0.5 (HTML SHA-256 prefix 5be4764602acf845). It ran the unmodified model modules in Node.js against independent Python and Node.js implementations:

| Area | Scope | Result |
|---|---|---|
| Built-in self-tests | 66 | 66/66 pass |
| Earlier fixes | 5 from 2.0.3, 2 from 2.0.4 | 7/7 still fixed, no regressions |
| Hydraulics, units, ASD upstream resistance | 2,007 configurations | ≤ 1.4 × 10⁻¹³ |
| Valve logic, gravity, springs, thresholds | 933 + 1,232 configurations | 0 mismatches |
| ASD law and pressure–flow sweeps | 1,000 configurations, 2,807 sweeps | 0 mismatches |
| Time course vs independent RK4 | 96 runs + 1,000 extreme exponential runs | ≤ 2.1 × 10⁻⁸ cmH₂O; volume residual ≤ 5.5 × 10⁻¹¹ mL |
| Pulse averaging vs brute force | 207 + 1,300 configurations | converges; 0 phase or bound mismatches |
| Monte Carlo vs exact and independent sampling | 105,500 + 50,000 draws | consistent within sampling error |
| Random stress tests | 20,000 static, 3,000 time courses, 23 scenarios | 0 exceptions or invariant violations |

Not executed by the reviewer: browser rendering and event handling (covered by this author's headless click-through of 23 scenarios), the pre-flight browser check, online citation lookup, and the browser download dialog.

**Scope of this verification.** It shows that the code solves its stated idealised equations correctly. It is not validation: against cited bench data the idealised model departs by, for example, −38% to −56% in tubing resistance (Allin et al.), up to 7.6 mL/min for a spring-loaded gravitational unit near 30° (Kimura et al.), and in sign for flow-regulating anti-siphon devices (Freimann et al.). See the app's Equations and limitations section.

**Review history.** Claude (Anthropic) assessed 1.8.1 and implemented all changes; Gemini (Google) reviewed 1.9.0; DeepSeek reviewed 1.9.1 (claims not borne out by testing were rejected); ChatGPT (OpenAI) audited 1.9.2–2.0.1 by execution; Google Antigravity audited 2.0.2–2.0.5 by execution. Every accepted finding was reproduced before it was fixed.

---


## 2.0.5 (14 December 2026): corrections after Antigravity's review of 2.0.4

Antigravity confirmed the five 2.0.3 findings fixed (5/5) and 63/63 self-tests, with agreement to floating-point tolerance across 20,000 static configurations, 3,000 time courses, 2,500 targeted ASD sweeps and 1,000 extreme exponential runs. Deeper boundary probing of the time course found two edge cases. Both were reproduced and accepted.

| # | Finding | Reproduced in 2.0.4 | Change | Result in 2.0.5 |
|---|---|---|---|---|
| 1 | **Crash when a run stops at its first instant** (affects results). Exponential compliance, P₀ 5, start 5.01 + 10⁻¹² cmH₂O, DP threshold 5.01, no inflow | The start is merged with the coinciding threshold (5.01), which is also the P₀ + 0.01 stop; the run stops before its first segment and the state lookup failed: "Cannot read properties of undefined (reading 'sliding')" | A run with no segment reports its starting state (the lookup no longer assumes a segment exists) | Clean stop at t = 0, p = 5.01, "P₀ limit reached", flow 0. New self-test |
| 2 | **"Cycling" reported where the run reaches the floor first** (affects results). Zero-resistance custom ASD with its closing pressure b (11 cmH₂O) below the floor: zero volume at 12.6 (constant compliance) or P₀ + 0.01 = 12.01 (exponential) | Equilibrium status "Cycling"; the time course correctly stops at 20.328330 min (volume depleted) and 12.410248 min (P₀ limit), with no switching | The cycling test also requires b above the floor, since a cycle needs ICP to reach b | "Depleted" and "P₀ limit", matching the time course. Two new self-tests |

### Retested

Self-tests 66/66 in Node and in the browser (the existing genuine cycling case still reports "Cycling"); worked examples 21/21; t10, t12, t14 at 0 errors; 2.0.5 vs 1.8.1 on 20,000 single-tube configurations with 0 unexplained differences; time course vs RK4 and exponential checks unchanged; equilibrium status survey (t9) without exceptions; click-through of 23 scenarios with 0 errors.

---


## 2.0.4 (14 December 2026): corrections after Antigravity's review of 2.0.3

Antigravity confirmed all eight 2.0.2 findings fixed (8/8), 60/60 self-tests, and agreement with its independent implementations (static ≤ 2.27 × 10⁻¹³; time course vs RK4 ≤ 2.11 × 10⁻⁸ cmH₂O; 0 violations in 20,000 static configurations, 3,000 time courses and 500 ASD sweeps). It found five new issues, two of them regressions introduced in 2.0.3. All five were reproduced and accepted.

| # | Finding | Reproduced in 2.0.3 | Change | Result in 2.0.4 |
|---|---|---|---|---|
| 1 | **Regression: empty net-drive summary exported as 0** (affects results). No feasible draws | The 2.0.3 change from NaN to null left the CSV dividing null by the unit factor; null / factor = 0, so "0" was written in both units while flow cells were blank | The export maps null to null before unit conversion | Blank cells in cmH₂O and mmHg. New self-test (model side) |
| 2 | **Horizontal opening counted G₀ with no gravitational unit** (affects results). Direct call with device "none", DP 5, G₀ 10 | horizontalOpening 15 while the simulator's threshold was 5; Monte Carlo median 7.130 vs 3.565 mL/min | horizontalOpening uses the effective set-up and ignores G₀ when no unit is fitted. (Through the interface, "none" already zeroes G₀; this affected direct calls) | 5; median 3.564626 in both forms. New self-test |
| 3 | **Simulator and time course disagreed for a diaphragm gap below 10⁻¹⁰** (affects results) | Inlet 9 + 1.2 × 10⁻¹⁰, custom ASD 2 + 5 × 10⁻¹¹ / 2: simulator 0, time course 2.851987 mL/min at t = 0. The 2.0.3 comment claiming the simulator already merged such gaps was wrong | The simulator now also merges a gap within 10⁻¹⁰ (opening = closing), matching the time course; the comment is corrected | Both 2.851987 mL/min. New self-test |
| 4 | **Regression: "ASD gate open" shown for a configuration without an ASD** (affects interpretation) | The 2.0.3 rename to asdOpenNow was not added to the mask that blanks ASD rows when the ASD is off | The mask includes the new key | Blank ("—") when the ASD is off |
| 5 | Range hint said the single calculation uses "the DP setting" | Confirmed | Now "the horizontal opening as set (DP + G₀)" | — |

**Lesson recorded.** Findings 1 and 4 were introduced by the previous fixes. Both lay in interface code (CSV assembly, table masking) that the model-level self-tests do not reach; the reviewer caught them by executing the exact extracted expressions. Future changes to exported or displayed fields should be checked in the export path as well as in the model.

### Retested

Self-tests 63/63 in Node and in the browser; worked examples 21/21; t10, t11, t12, t14 at 0 errors; 2.0.4 vs 1.8.1 on 20,000 single-tube configurations with 0 unexplained differences; RK4, pulse and exponential checks unchanged; the 2.0.2 findings rechecked (still fixed); click-through of 23 scenarios with 0 errors.

---


## 2.0.3 (14 December 2026): corrections after an execution-based review by Google Antigravity

Antigravity extracted the model modules, ran the 57 self-tests (57/57) and checked them against independent Python reimplementations: 2,007 catheter configurations (max 1.3 × 10⁻¹³), 933 valve configurations, 1,000 ASD configurations and 807 ASD sweeps (0 mismatches), 96 RK4 integrations (max 2.1 × 10⁻⁸ cmH₂O), 207 pulse-averaging checks, Monte Carlo against independent sampling, and 20,000 random configurations plus 3,000 time courses (0 invariant violations). It reported eight findings. All eight were reproduced with identical figures and accepted.

| # | Finding | Reproduced in 2.0.2 | Change | Result in 2.0.3 |
|---|---|---|---|---|
| 1 | **Diaphragm gap below 10⁻¹⁰ locks the ASD closed** in the time course (affects results) | Custom ASD 2 + 5 × 10⁻¹¹ / 2: ICP **84.20** cmH₂O at 240 min, 0 mL drained, equilibrium "Outside simulated range" (reference with equal thresholds: 9.627835, 74.57 mL) | The relay test now uses the 10⁻¹⁰ tolerance used elsewhere (`opening > closing + 1e-10`). Previously the trigger was merged with the closing pressure while the relay stayed on, so the diaphragm closed immediately after opening | **9.627835** cmH₂O, 74.57 mL, "Open". New self-test |
| 2 | **Monte Carlo bias when the horizontal opening is entered in G₀** (affects results). Scenario 7 form (DP 0, G₀ 5, G₉₀ 25) vs DP 5, G₀ 0, G₉₀ 20 at 30°, threshold SD 2 | Median **13.27** vs 14.24 mL/min; 97.5th percentile 14.21 vs 16.96: truncation at zero acted on the DP field alone | The shift and the zero truncation now act on the horizontal (supine) opening, DP + G₀ of a generic gravitational unit; ranges and defaults refer to it. The angle-dependent increment G(α) − G₀ is still never reduced, so the 1.9.9 fix (no cancellation of the gravitational unit) is preserved | Both forms give **14.2377** (11.4938–16.9620). ChatGPT's 1.9.8 cases still give 0%. Against 2.0.2, Monte Carlo results changed in 22 of 400 random configurations, all with G₀ > 0. New self-test |
| 3 | Asymptotic approach to P₀ reported "Depleted" | Confirmed (production 5.01/15, P₀ 5) | Status "P₀ limit", as for finite-time hits | "P₀ limit" |
| 4 | "ASD gate open = 1" exported while the DP valve is closed | Confirmed (inlet 3, DP 5, tissue −5) | The comparison table and CSV report the diaphragm closed whenever the DP valve is closed (glossary updated) | 0 |
| 5 | Literal "NaN" in the CSV when no draw is feasible | Confirmed (7 cells) | Empty summaries are null: blank cells in the CSV, "—" in the panel | Blank. New self-test |
| 6 | Hysteresis flag said "Closing pressure exceeds opening" for a negative derived closing pressure | Confirmed (c₉₀ = −10) | The flag names the violation: "Derived closing pressure is negative (upright/supine)" or "exceeds opening" | Correct text |
| 7 | Outdated documentation: R_up = R_open valve + f R_tube; exponential integrals "by Gauss–Legendre quadrature"; "one uniform tube omits … separate proximal and distal bores" | Confirmed | Equations give the segment sum for two catheters; the closed-form integral is described (quadrature only near x = 0); the limitation describes the two-catheter model | — |
| 8 | ASCII hyphen in the ASD caption for negative pressures; duplicate "Monte Carlo draws" / "MC draws" CSV rows | Confirmed | The caption uses the shared formatter (Unicode minus); the duplicate row is removed | — |

**Bench comparisons (part h), informative.** Antigravity quantified the idealised model against cited data: 90 cm × 1.2 mm tubing gives 1.55 mmHg·min/mL vs Allin's bench 2.5–3.5 (−38% to −56%); the spring law gives G = 0 for proSA at 30° where Kimura's bench valve still restricts flow (largest error +7.6 mL/min); the pressure-floor ASD increases flow with suction (+21%), matching the direction of the Delta Chamber but opposite to the Integra ASD and SiphonGuard in Freimann's data; brochure gravity curves are reproduced within 0.72 cmH₂O. These are known departures of an idealised model and are already described qualitatively in the app; no change made.

### Retested

Self-tests 60/60 in Node and in the browser; worked examples 21/21; t10 (2,700), t12 (10,824), t11 (480,800 points), t14 (5,000 two-catheter configurations) at 0 errors; 2.0.3 vs 1.8.1 on 20,000 single-tube configurations with 0 unexplained differences; RK4, pulse and exponential checks unchanged; Monte Carlo control test and click-through of 23 scenarios with 0 errors.

---


## 2.0.2 (14 December 2026): corrections after ChatGPT's review of 2.0.1

ChatGPT confirmed the two-catheter model: its junction test reproduced (total R 3.16886, upstream R 0.18926 vs 0.45269 for an equivalent uniform tube, flow 1.057 vs 0.442 mL/min); 55/55 self-tests; 20,000 two-catheter formula checks; 1,208,000 sweep points; 137,700 threshold checks; 3,000 time courses within 5.27 × 10⁻⁹ cmH₂O; 3,000 pulse comparisons; no material change for single tubes. All findings below were reproduced and accepted.

| Finding | Reproduced in 2.0.1 | Change | Result in 2.0.2 |
|---|---|---|---|
| **Priority: infeasible geometry in Monte Carlo draws.** Ventricular 15 cm × 1.4 mm (SD 3 cm), distal 45 cm × 1.1 mm, 90°, manual drop 50 cm, ideal ASD at 25% | **989 of 5,000** draws failed the app's own geometry check (ventricular segment shorter than the 12.5 cm drop to the diaphragm) yet entered the summary; flow 1.900 / 2.630 / **4.387** mL/min (2.5th / 50th / 97.5th); the CSV said only that the starting geometry was valid | Each draw is checked. Failures are counted by reason (span, ASD segment, height) and, by default, excluded, so the summary is conditional on feasible sampled geometry; the panel states the number summarised. "No feasible draws" is reported explicitly. An option keeps them as a labelled extrapolation. The CSV records draws, draws summarised, counts by reason and the rule | Feasible-only: **4,011** draws, 1.874 / 2.503 / **3.117** mL/min (identical to the reviewer's feasible subset); including them reproduces 2.0.1. Two new self-tests |
| **Bactiseal preset mixed two products.** 2.0 and 2.0.1 used a 15 cm ventricular catheter | Confirmed: kit 82-3072 contains a **14 cm** ventricular and a 120 cm distal catheter (FDA GUDID); its bores are 1.4 / 1.0 mm (registry protocol NCT04496414). The 15 cm length belongs to the Bactiseal Clear ventricular catheter (NS0338), whose bore the reviewer gives as 1.27 mm; this author could not confirm that bore | The preset, start-up scenario, button, field help and Equations text now name kit 82-3072 (ventricular 14 cm × 1.4 mm, distal 120 cm × 1.0 mm) and state that other Bactiseal products differ. The trimmed comparison is labelled "as supplied (120 cm) vs trimmed to 90 cm". No Clear-catheter preset was added | — |
| **Displayed upstream resistance used the length fraction.** The ASD panels printed 0.142857 × 3.16886 = 0.189263 (the product is 0.45269) | Confirmed: the solver was right, the displayed working was not | Both ASD explanation panels show the upstream tube resistance as computed: "(ventricular part + distal part)" for two catheters, the length fraction for one. The Evidence routing text gives R_v(min(x, L_v)) + R_d(max(0, x − L_v)), with valve and ASD inlet resistance added and height set separately | — |
| **Inertia formulas.** Glossary gave ωτ = α²/6 for one bore | Confirmed: Bactiseal pair at 75 bpm gives ωτ 0.481 (code) vs 0.468 from the narrow-bore identity | Formulas labelled "single bore"; two-catheter τ = (I_v + I_d)/(R_v + R_d) given; the Womersley number is stated to be for the narrower bore | — |
| **README** | 22 scenarios (now 23); resistance described for "catheters and valve"; "without numerical error"; URL placeholder | Corrected to 23 scenarios; Hagen–Poiseuille for tubing plus a separate open-valve parameter; agreement "within the tolerances tested". The URL placeholder remains until the author supplies the address | — |

### Retested

Self-tests 57/57 in Node and in the browser; worked examples 21/21; t10, t12 at 0 errors; t14 (5,000 two-catheter configurations) unchanged; 2.0.2 vs 1.8.1 on 20,000 single-tube configurations with 0 unexplained differences; RK4, pulse and exponential checks unchanged; click-through of 23 scenarios with 0 errors.

---


## 2.0.1 (14 December 2026): ventricular catheter length in Monte Carlo

The author noted that the implanted ventricular catheter length is usually an approximation, while its internal diameter is fixed.

| Item | Detail |
|---|---|
| **New spread** | "Ventricular length SD" (cm, default 1). Each draw takes a normal value about the entered length, redrawn until it lies in (0, 40] cm. The diameter is not varied |
| **What stays fixed** | The valve and anything downstream stay in place: a diaphragm in the distal catheter keeps its distance from the junction and its share of the vertical drop; one inside the ventricular catheter keeps its fractional position |
| **Unaffected** | Single-tube configurations (ventricular length 0): no draw is made, so their results and random sequence are identical to 2.0 |
| **Reporting** | Results table and CSV row "Ventricular length drawn" (e.g. "15 ± 1.00 SD", "fixed" or "single tube"). The panel note says that, with diameters exact, the resistance CV stands for valve variation, deposits and trimming |

**Effect sizes.** Bactiseal catheters, no ASD, ICP 12: flow 95% range ±0.4% at SD 1 cm, ±1.3% at SD 3 cm, because the ventricular catheter is about 3% of tube resistance. With a diaphragm-limited ASD in the distal catheter (15 cm × 1.4 mm + 90 cm × 1.1 mm), SD 2 cm gives 0.686–0.888 mL/min about a median of 0.772.

**Checks.** Two new self-tests (55/55 in Node and in the browser): a length draw keeps a distal diaphragm's distance from the junction; SD 0 reproduces the result without the option. All regression tests unchanged; click-through of 23 scenarios with 0 errors.

---


## 2.0 (14 December 2026): ventricular and peritoneal catheters in series

ChatGPT's review of 1.9.9 confirmed all 1.9.8 corrections (50/50 self-tests; 604,000 pressure–flow and 137,700 threshold comparisons; ICP within 1.22 × 10⁻⁹ cmH₂O of its own integration) and recommended separate catheter modelling for version 2.0. The author agreed, and asked for Bactiseal dimensions as defaults.

### A. Two catheters (accepted; the author's request)

| Item | Detail |
|---|---|
| **Inputs** | Ventricular catheter length (0–40 cm) and internal diameter (0.5–2.5 mm), and distal (peritoneal) catheter length and diameter (the former single-tube inputs, relabelled) |
| **Resistance** | Each segment by Hagen–Poiseuille, R = 128μL/(πd⁴), summed in series |
| **Anti-siphon device position** | Measured along the whole path. The tube resistance upstream of the diaphragm is summed segment by segment, instead of taken in proportion to length. This was ChatGPT's main point: in its example (15 cm × 1.4 mm + 90 cm × 1.1 mm) the ventricular catheter is 14.3% of the length but 5.97% of the resistance |
| **Other quantities** | Velocity, Reynolds number and entry length use the narrower lumen. Inertial time scale τ = (I_v + I_d)/(R_v + R_d), with I = 4ρL/(3A) per segment, which reduces to ρd²/(24μ) for equal diameters. Geometry checks (whether the tubing spans the vertical drop) use the total physical length |
| **Defaults** | The app opens on a new scenario, "Bactiseal catheters": ventricular 15 cm × 1.4 mm, peritoneal 120 cm vs 90 cm (trimmed) × 1.0 mm. Sources: Integra FDA 510(k) K110751 (ventricular 1.4 mm ID, 2.7 mm OD, 14 cm endoscopic; peritoneal 1.0 mm ID, 2.2 mm OD, 120 cm) and registry protocol NCT04496414 (ventricular 1.4/2.7 mm, abdominal 1.0/2.2 mm); 15 cm ventricular catheter per the Bactiseal Clear product listing. A "Use Bactiseal catheters" button restores them; Reset returns to them |
| **Compatibility** | A ventricular length of 0 gives the single uniform tube of earlier versions, by the original formula. All 22 earlier scenarios and the worked examples keep that setting, so their values are unchanged |
| **Documentation** | Equations section, field help, the explanation panel (segment resistances shown separately), exports and the limitations entry rewritten. The effective-length equivalence is kept only as a cross-check, with the caveat that it does not preserve the pressure at an intermediate diaphragm |

**Verification (new test t14).** 5,000 random two-catheter configurations: resistance and upstream resistance match the segment formulas (relative error ≤ 3.2 × 10⁻¹⁵); without an ASD, flow equals that of the effective single tube (≤ 8.5 × 10⁻¹⁴ mL/min); a vanishing ventricular catheter converges to the single tube; τ reduces to ρd²/(24μ) for equal diameters (8.3 × 10⁻¹⁶); no negative flow, no flow above the free-flow limit, flow monotone in ICP; 200 two-catheter time courses conserve volume to 6.5 × 10⁻¹³ mL. Reviewer's values reproduced: total resistance 3.16886 cmH₂O·min/mL; with the diaphragm at the end of the ventricular catheter and flow limited by it, two catheters give 2.39 times the single-tube flow (1.617 vs 0.676 mL/min; reviewer 1.057 vs 0.442, ratio 2.39). Three new self-tests.

### B–D. Other review points (accepted)

| Point | Change |
|---|---|
| **B. 95% interval and truncation.** After truncation at zero, a 0–4 cmH₂O interval holds 97.44% of draws (reproduced: 97.42% by simulation) | The panel, results table and glossary state that the 95% interval applies before truncation at zero, with this example |
| **C. Precision.** An ICP SD of 0.00004 cmH₂O was shown and exported as 0 | Spreads and ranges are shown and exported to six significant figures |
| **D1. Changelog claim for 1.9.9.** The 1.9.9 entry said no Monte Carlo result changed where the DP setting exceeds 5 SD. ChatGPT found three such configurations | Corrected here: the claim held for this author's 300 configurations, but the revised closing-pressure floor (a negative shift cannot take the closing pressure below the gravitational part) can also change results where the setting exceeds 5 SD |
| **D2. "Less than 0.1 mmHg".** ChatGPT obtained 0.107 mmHg at 1.0 mPa·s | The single-tube approximation no longer needs this justification and the statement has been removed |

### Retested

Self-tests 53/53 in Node and in the browser; worked examples 21/21; boundary grids t10 (2,700) and t12 (10,824) at 0 errors; ASD sweep t11 (480,800 points); 2.0 vs 1.8.1 on 20,000 single-tube configurations with 0 unexplained differences; RK4, pulse and exponential checks unchanged; browser test of the Monte Carlo controls and the Bactiseal button; click-through of 23 scenarios with 0 errors.

---


## 1.9.9 (14 December 2026): Monte Carlo corrections after ChatGPT's review of 1.9.8, and a catheter note

ChatGPT's review of 1.9.8 passed every existing test (48/48 self-tests; 604,000 pressure–flow and 137,700 threshold comparisons; ICP within 1.22 × 10⁻⁹ cmH₂O of its own integration; ± SD mode identical to 1.9.7) and reproduced the new range results within sampling error. Its findings were reproduced and accepted.

| Finding | Reproduced in 1.9.8 | Change | Result in 1.9.9 |
|---|---|---|---|
| **A. Negative DP draws cancel the gravitational unit.** ICP 20, outlet 0, height 0, gravitational unit 20 cmH₂O | The random shift was added to the *total* opening pressure (DP + gravitational), so a negative draw reduced the gravitational part. P(flow > 0): range 0–4 as 95% interval **2.42%**; DP 0 ± 1 SD **50.44%** (both identical to ChatGPT's figures) | (1) The shift now acts on the DP valve alone: its opening pressure is limited to ≥ 0 before the gravitational unit's pressure is added, and the closing pressure moves by the same limited shift without falling below the gravitational part (unless it was already lower). (2) Normal draws of the DP opening pressure, in ± SD and 95%-interval modes, are truncated at zero: a negative value is redrawn | Both cases **0%**, as is the uniform case. Two new self-tests. Results without uncertainty are unchanged. Against 1.9.8, Monte Carlo results changed (beyond 10⁻⁹ rounding) in 93 of 300 random configurations, all where a negative DP draw was possible; none changed where the setting exceeds 5 SD |
| **B. CSV kept the inactive threshold SD in range modes** | Confirmed | The spreads row reads "threshold SD not used (stated range)"; the opening-pressure row states the distribution, including truncation at 0 | — |
| **C. A manufacturer's range does not fix the distribution** | Agreed | The glossary and Evidence text state that a stated range is a tolerance, that uniform and 95%-interval options are different assumptions, and that the 95% option allows about 5% of valves outside the range (cf. NIST/GUM guidance on type B uncertainty) | — |
| **D. Display and documentation** | Very small, nearly equal values still printed identically, because values below 0.005 use significant figures; the Evidence section described all threshold sampling as normal; the README did not separate verification from validation | The formatter now adds significant figures for small values (0.00411 / 0.00412); narrow ranges in the results table use it too; Evidence text rewritten; the README now distinguishes code verification from experimental validation. The README's web address remains a placeholder until the author supplies it | — |

### Catheter note

A new limitation entry, "One tube for two catheters", linked from the length and diameter fields, explains that the model uses one uniform tube and gives two exact equivalents for a ventricular catheter of different diameter: an effective length at the peritoneal diameter, L_eff = L_perit + L_vent·(d_perit/d_vent)⁴ (example: 95.7 cm at 1.1 mm), or an effective diameter at the real total length (1.126 mm at 105 cm), which keeps the geometry check correct. It quantifies the error of the simple approximations (total length about +10%, peritoneal length alone about −6% in tube resistance) and notes when a smaller resistance CV is appropriate. No calculation changed.

### Retested

Self-tests 50/50 in Node and in the browser; worked examples 21/21; boundary grids t10 (2,700) and t12 (10,824) at 0 errors; 20,000 random states with 0 violations; 1.9.9 vs 1.8.1 on 20,000 configurations with 0 unexplained differences; exponential time course exact; browser test of the Monte Carlo controls and click-through of 22 scenarios with 0 errors.

---


## 1.9.8 (14 December 2026): opening-pressure ranges in Monte Carlo

Some manufacturers specify a valve's opening pressure as a range rather than a single value. The Monte Carlo panel can now use that range.

| Feature | Detail |
|---|---|
| **Opening pressure** menu | "± SD" (as before: the setting plus a normal shift), "Range, uniform" (every value in the range equally likely), or "Range, 95%" (the range is the central 95% of a normal distribution centred on its midpoint) |
| **Lowest / Highest opening** | Stored with each configuration's valve, so A and B can be different valves. Until a range is entered it defaults to the setting ± 1 cmH₂O. Either bound may be entered first; one that passes the other moves it too |
| **What is varied** | The DP valve's horizontal opening pressure. A gravitational unit adds to each draw. The closing pressure moves with the opening pressure, as in ± SD mode |
| **Reporting** | The results table and the CSV state the basis ("8.00 to 12.00 · uniform"). A warning appears if a configuration's DP setting lies outside its range. Ranges in mmH₂O are divided by 10 |
| **Unchanged** | The single calculation elsewhere in the app still uses the DP setting. ± SD mode gives results identical to 1.9.7 (300 random configurations, maximum difference 0) |

### Checks

- Range 8–12 cmH₂O, uniform, ICP 10.5, no other spread: P(flow > 0) = 0.638 (5,000 draws) against the exact 0.625; within sampling error.
- Range as 95% interval: 0.682 against the exact Φ(0.49) = 0.688.
- A zero-width range reproduces the single calculation exactly.
- Self-tests 48/48 in Node and in the browser (two new). Browser test of the controls, and headless click-through of 22 scenarios, with 0 errors.

---


## 1.9.7 (14 December 2026): adaptive precision for diaphragm labels

ChatGPT's optional cosmetic point, accepted: the custom diaphragm's opening and closing pressures could print as the same rounded value when set very close together.

| Change | Where |
|---|---|
| A shared formatter, `distinct(a, b)`, adds decimal places (up to 8) whenever two different values would print identically: 1 and 0.999 → "1.000 / 0.999"; 1.0004 and 1 → "1.0004 / 1.0000"; ordinary values unchanged ("4.80 / 2.00"); equal values unchanged | Status line, ASD graph caption, ASD readout ("O / C") and the custom-diaphragm explanation panel |

No calculation changed. Self-tests 46/46 in Node and in the browser; headless click-through of 22 scenarios with 0 errors. (The first build of this change failed the click-through because the formatter was not exported to every module; this was corrected before release.)

---


## 1.9.6 (14 December 2026): caption precision

ChatGPT's review of 1.9.5 found both 1.9.4 issues resolved (0 of 500 caption discrepancies; 0 numerical errors in 604,000 comparisons; 0 of 27,540 coincident-threshold errors; 18/18 BMI table checks in both units; 46/46 self-tests) and accepted 1.9.5 for educational research use. It noted one display refinement, accepted:

| Issue | Change |
|---|---|
| With opening and closing pressures of 5.000 and 4.999 cmH₂O, the ASD caption read "between 5.00 and 5.00 cmH₂O" | When two different pressures would print identically, the caption adds decimal places (up to 8) until they differ: "between 4.999 and 5.000 cmH₂O" |

No calculation changed. Self-tests 46/46 in the browser; headless click-through of 22 scenarios with 0 errors.

---


## 1.9.5 (14 December 2026): reporting corrections after the third ChatGPT review

ChatGPT's reassessment of 1.9.4 confirmed both numerical corrections: 0 of 27,540 coincident-threshold tests and 0 of 110,160 single-threshold tests in error, the problem case at 0 mL drained and ICP 10.0109 cmH₂O, all three stop labels correct in both units, a fast-transient residual of 5.07 × 10⁻¹¹ mL, and 45/45 self-tests. It raised two reporting issues. Both were reproduced and accepted.

| Issue | Reproduced in 1.9.4 | Change | Result in 1.9.5 |
|---|---|---|---|
| **ASD caption misses a narrow hysteresis band.** DP opening 5.0, closing 4.9; at inlet 4.95 rising 0, falling 0.03565 mL/min, but the caption said both directions give the same flow (2 of 500 configurations in ChatGPT's test) | History was detected only at grid points shared by both curves (241 points). A band narrower than the grid step can fall between them. In a grid of 90 narrow-band cases (gap 0.001–0.1 cmH₂O, current inlet outside the band), **24** were missed | As ChatGPT recommended, the caption also compares the two curves midway between every pair of neighbouring switching pressures | **0 of 90** missed; **0** false alarms in configurations without hysteresis. New test t13; new self-test (DP 5.0/4.999) |
| **BMI equilibrium table hides the configuration.** Equilibrium beyond 250 cmH₂O | The column was removed and only a note appeared beneath the table | The column is kept, with "—" for values that do not exist, the production and native-absorption setting, and the status (e.g. "Outside simulated range") in the status row. The note beneath now gives the status and the reason | — |

### Self-tests

46 checks (45 in 1.9.4). New: the narrow DP hysteresis band is detected by the ASD caption.

### Retested

Worked examples 21/21; self-tests 46/46 in Node and in the browser; t10 (2,700), t12 (10,824), t11 (480,800 points) and t13 (90) all at 0 errors; 1.9.5 vs 1.8.1 on 20,000 configurations with 0 unexplained differences; time course vs RK4 and exponential residuals unchanged; headless click-through of 22 scenarios with 0 errors.

### Questions for the next reviewer

1. Rerun your 500-configuration caption test. Do the two discrepancies remain?
2. Does the BMI table now show the "Outside simulated range" configuration clearly?

---


## 1.9.4 (14 December 2026): corrections after the second ChatGPT review

ChatGPT confirmed that 1.9.3 fixed every finding from its first report (0 of 110,160 initial conditions incorrect; 0 of 244 ASD plot points discrepant; Example 22 correct). Each new point below was reproduced in 1.9.3 before any change. All were accepted.

| Point | Reproduced in 1.9.3 | Change | Result in 1.9.4 |
|---|---|---|---|
| **Priority 1. Coincident thresholds.** Inlet/outlet 10.4/5.4, DP 5/2 previously open, ASD 4.8/2 previously closed, tissue 3.6. The DP closing condition and the ASD opening condition both hold at 10.4 | Initial flow **1.577** mL/min; **6.864 mL** drained; ICP **7.716** at 30 min. The solver snapped to the first matching threshold (10.4) and then compared it strictly with a separately computed 10.399999999999999 | Switching pressures computed by different routes (DP opening, DP closing, ASD closing, ASD trigger) are grouped before events are sorted or states decided: values within the simulator's 10⁻¹⁰ cmH₂O tolerance become one pressure | 0 mL/min, **0 mL** drained, ICP **10.0109** = 9.95 + 0.45 e^(−2). New coincident-threshold grid (t12): 10,824 starts where two or more switching conditions hold exactly; 1.9.3 gave 4 false openings, 1.9.4 gives 0, with 0 missed openings on rising pressure. Earlier grids (t10, t11) unchanged at 0 |
| **Caption contradicted the curves.** Ideal diaphragm with DP hysteresis 5/2, inlet 4 | Rising 0, falling **1.426** mL/min, yet the caption said "Both pressure directions coincide" (it looked only at the diaphragm's thresholds) | Whether history matters is now decided from both curves. The caption names the range and which component sets each transition | Caption reads "Rising and falling pressure give different flows between 2 and 5 cmH₂O (shaded): the DP valve sets both transitions" |
| **Marker labels** (suggestion) | "Opens"/"Closes" did not say which component switched; at 320 px "Closes" was dropped | Labels read "DP opens", "ASD opens", "DP closes" or "ASD closes", from the state change at that pressure. A label that does not fit to the left of its line moves inside the band | Checked by rendering at 680 and 320 px (four configurations) |
| **Laminar range in the ASD sweep.** 10 cm × 2 mm tube, μ 0.50 mPa·s, DP 5, ideal ASD | The sweep reached Re ≈ 4,900–5,900 with no warning | Each sweep point carries its Reynolds number. The caption warns at Re ≥ 2,000 (the main graph's threshold), and the CSV has rising and falling Reynolds number columns | Warning shown |
| **Stop reasons.** Upper-limit stop exported as "Volume depleted"; equilibrium beyond 250 cmH₂O reported "Unbounded" | Reproduced: shunt off, sinus 5, production 0.5, R_out 500 (true equilibrium 255 cmH₂O) gave "Unbounded" | The ceiling message calls 250 cmH₂O a numerical simulation boundary with no clinical meaning. Runs carry a stop label ("Upper pressure limit reached", "P₀ limit reached" or "Volume depleted") to the readout and CSV. The equilibrium status is "Outside simulated range" at the ceiling and "P₀ limit" at the exponential lower limit. Added to the limitations | Stop time 21.18091 min = 5 log₁₀(25)/0.33 (to 10⁻⁹); 255 cmH₂O case reports "Outside simulated range" |
| **Fast exponential transients** | The reviewer's case: 3.29 × 10⁻⁶ mL residual. A random search of 3,000 exponential runs found a worst case of **3.9 × 10⁻⁴ mL** (PVI 2.1, ICP 82 cmH₂O, short wide tube) | The flow integral over an exponential-compliance segment now uses its closed form, ∫u dt = ln(1 + kk·u₀·(eˣ − 1)/α)/(λ·kk), instead of Gauss–Legendre quadrature (kept only near x = 0). The 10⁻⁷ mL warning threshold is unchanged | Worst residual over the same 3,000 runs: **1.6 × 10⁻¹¹ mL** |
| **Monte Carlo net drive while pulsing** | Flow is a beat mean but drive was unlabelled | Labelled "instantaneous, at the set time" in the panel and the export, with a basis row | — |
| Longer rapid-cycling runs can reach the step guard | Acknowledged by the reviewer as working correctly | No change: the run stops with a message | — |

### Self-tests

45 checks (41 in 1.9.3). New: the coincident-threshold case, history detection in the ASD graph with an ideal diaphragm and DP hysteresis, the upper-boundary stop time, and the fast exponential transient's volume residual.

### Retested

Worked examples 21/21; self-tests 45/45 in Node and in the browser; boundary grid t10 (2,700), coincident grid t12 (10,824) and ASD sweep t11 (480,800 points) all at 0 errors; 20,000 random states with 0 violations; simulator vs time course 4.5 × 10⁻¹⁵; time course vs RK4 9.9 × 10⁻⁵ (constant) and 1.1 × 10⁻⁴ (exponential, residual 7.0 × 10⁻¹²); 1.9.4 vs 1.8.1 on 20,000 configurations with 0 unexplained differences; headless click-through of 22 scenarios, all plots, both units and the exports with 0 errors.

### Questions for the next reviewer

1. Rerun the 27,540 coincident-threshold tests. Do any of the 866 errors remain?
2. Does the caption now agree with both curves in every configuration you tried, including DP-controlled transitions?
3. Do the stop labels and the "Outside simulated range" status read correctly in the CSV and the BMI equilibrium table?
4. Does the fast transient you reported (3.29 × 10⁻⁶ mL) now fall below the 10⁻⁷ mL warning?

---


## 1.9.3 (14 December 2026): corrections after external review (ChatGPT)

Every finding in the ChatGPT audit of 1.9.2 (HTML SHA-256 prefix a1fccaef3e3b) was reproduced with the 1.9.2 code before any change. All three main findings matched the reported numbers to the third decimal. None were rejected.

### Main findings: all accepted

| Finding | Reproduced in 1.9.2 | Change | Result in 1.9.3 |
|---|---|---|---|
| **01. Rounding can open a closed switch.** ASD hysteresis A, inlet 10.4, tissue 0.6, ASD opening 4.8, diaphragm previously closed, falling ICP | 10.4 − 5 − 0.6 = 4.800000000000001. The simulator rounds this to equality (closed). The time course compared unrounded values and opened: **7.012 mL** drained, ICP **7.716** at 30 min. Without an ASD (inlet 10.4, outlet 5.6, DP 4.8/2): **6.675 mL** drained | The time course now uses the simulator's tolerance (10⁻¹⁰ cmH₂O). A starting pressure within it of any switching threshold (DP opening, DP closing, ASD closing, ASD trigger) is treated as equal to it. At equality the prior state and the direction of pressure change decide, as at every later event. Only the working pressure moves; P₀ and the volume reference are unchanged | **0 mL** drained; ICP **10.0109** at 30 min = 9.95 + 0.45 e^(−2) exactly. Case without ASD: 0 mL. Boundary grid of 2,700 exact-equality starts (DP valve, DP valve with separate closing, custom ASD; 5 thresholds × 5 outlets × 6 productions × 3 sinus × 2 R_out): **1.9.2 had 167 false openings and 298 missed openings at t = 0; 1.9.3 has 0 and 0** |
| **02. ASD graph holds one threshold fixed.** DP opening 5 with separate closing 2, ASD 1/0.5, inlet 7 | Main simulator **2.628** mL/min; ASD graph and CSV **1.051** mL/min. The graph shifted every point from the starting margin, so the DP valve's closing pressure never applied | The ASD graph now sweeps **inlet pressure** along two histories: rising from DP valve and diaphragm closed, falling from both open. Each point inherits both switch states from the previous one. Switching pressures are located by bisection. Curves, markers, hysteresis band, slider readout, stage text and CSV all come from these same states. The horizontal axis is now inlet pressure; the readout gives the ASD margin on each branch | Inlet 7 rising: **2.628** mL/min, equal to the simulator to 10⁻¹². 400 random configurations × 1,202 points each (480,800 comparisons) against an independent step-through of the simulator: **0 disagreements** away from a switching pressure |
| **Example 22 omits native absorption** | Equilibrium 5.7843 cmH₂O with native absorption (default) vs 5.9320 without; text gave 5.93 | Text now solves 0.33 = (P − 5)/15 + (P − 5)/2.8243 → **5.78 cmH₂O** (native 0.052, shunt 0.278 mL/min), and gives 5.93 as a separate experiment with native absorption off | Self-test added |

### Engineering notes (p. 4)

| Note | Assessment | Change |
|---|---|---|
| Exponential compliance, both outflows off, PVI 5, 240 min: 30% error | Reproduced: ICP 9 × 10¹⁶ cmH₂O vs exact 6.9 × 10¹⁶. Cancellation in 1 − share | 1 − share is now computed in closed form, (kk·u + diff·e^(−x))/α, with no cancellation. Relative error vs exact exponential growth: **≤ 4 × 10⁻¹⁶**. Runs stop with a message above max(250, P(0) + 50) cmH₂O, beyond the model's range |
| Rapid cycling: a time-zero compact request rejected because of later events | Not reproduced (no settings given), but the code path was real: the 64-event guard applied beyond the requested time | A compact request that has reached its target time is no longer rejected by later switching inside the 0.1 min look-ahead |
| Exported curves lack closing settings and valve history | Confirmed | The configuration summary in exports records DP closing pressures (or "closing = opening") and the valve's prior state |
| Monte Carlo CSV omits net-drive percentiles; 120 ms delay can mix old results | Confirmed | Net-drive median and 2.5/97.5th percentiles, seed (20261214) and flow basis (instantaneous or cycle-mean) added. Monte Carlo is recomputed synchronously before any export |
| Status flag "gate open" while the DP valve is closed | Confirmed (labelling only; flow was correct) | Results text reads "ASD closed with the DP valve". The ASD readout separates DP valve state, diaphragm state and actual flow |
| Side panels refresh before result cards | Confirmed | The bench panel and the ASD panel are each guarded; a failure there shows a message and cannot leave the result cards stale |
| Exact rigid-tube attenuation 17.8%, lag 33.5° | Confirmed with the Womersley solution (α = 2.010: 17.76%, 33.51°) | Added beside the first-order estimate (17.0%, 33.9°) |
| Test independence | Fair. The in-app RK4 shares hydraulic parameters; the external tests (t1–t11) are the independent ones | Retained; two new external tests (t10, t11) added |
| Sahuquillo P ≈ 0.000021 vs 0.018 | Agrees with the earlier finding (2.06 × 10⁻⁵); already stated in the app | No change |

### Self-tests

41 checks (34 in 1.9.2). New: both threshold-equality cases from Finding 01, a DP valve at equality with rising ICP opening at t = 0, the ASD graph at inlet 7 vs the simulator, Example 22 with native absorption, and exponential growth at PVI 5.

### Retested

Worked examples 21/21; self-tests 41/41 (Node); 20,000 random states with 0 invariant violations; simulator vs time course 3.6 × 10⁻¹⁵; time course vs RK4 9.9 × 10⁻⁵ (constant) and 1.1 × 10⁻⁴ (exponential); pulse mean vs brute force; 1.9.3 vs 1.8.1 on 20,000 configurations with 0 unexplained differences; boundary grid (t10) and ASD sweep (t11) as above; headless click-through of 22 scenarios, all plots, both units and the exports with 0 errors. All earlier results are unchanged from 1.9.2.

### Questions for the next reviewer

1. Rerun your 110,160-point boundary grid on 1.9.3. Do any false openings or missed openings at t = 0 remain?
2. Rerun the ASD sweep comparison (244 rising rows). Do any rows disagree with the main simulator?
3. Does the inlet-pressure axis on the ASD graph read clearly, and are the "Opens"/"Closes" markers correct when the DP valve, not the diaphragm, sets the rising transition?
4. Is the 250 cmH₂O ceiling an acceptable limit for an educational model?

---


## 1.9.2 (14 December 2026): corrections after external review (DeepSeek)

I checked each point against the code, and ran tests wherever a claim was testable.

### Points rejected after testing

| DeepSeek claim | Test | Outcome |
|---|---|---|
| The 1e-7 equilibrium tolerance can throw on a legitimate equilibrium | 18,355 random equilibrium runs | Never triggered. Largest residual 7 × 10⁻¹³. The tolerance was still made scale-relative (harmless hardening) |
| `bmiResponse(s, 0.05)` silently clamps the time to 0.1 min | Compared with the exact solution | Returns the value at 0.05 min exactly. The solver integrates to 0.1 min but evaluates at the requested time |
| `c90 ≥ −1e-10` lets a large parallel gap make closing pressure negative | Large gap tested directly | Rejected as invalid. The tolerance only absorbs rounding; a comment now explains why the two ends differ |
| Switch to "none", export, re-import loses the previous gravity unit | — | ShuntLab has no import function, so the path does not exist. Undo and copy keep it in memory |
| Refinement for angle sweeps of distal pressure and head is wasted work | — | Those curves are sinusoidal in angle, so refinement improves the plotted line |
| Add the spring vs ideal difference at 45° | — | Already in Model & evidence (8.28 vs 14.14 cmH₂O at G₉₀ = 20) |
| Scenario titles inserted unescaped | — | Fixed strings in the source, with no user text. No change |

### Points accepted and fixed

| Point | Change |
|---|---|
| No tests shipped inside the app | New **Built-in self-tests** under Model & evidence: 34 checks run in the browser in about 0.5 s. They cover unit conversion, 15 worked-example values, time course vs an independent RK4 integrator (constant and exponential compliance), volume residuals, simulator vs time course, pulse mean vs brute force (three relay configurations), 500-state invariants, Monte Carlo reproducibility and equilibrium independence from the compliance law |
| A chart error could hide valid results; the resize observer was unguarded | `chart()` now catches errors and shows "Chart unavailable… numerical results above are unaffected." Tested by forcing a failure |
| `roundingRisk` could propagate an exception | Wrapped; a failed rounding probe now simply gives no warning |
| Zero fixed DP and Zero implant had no Undo | Both now snapshot state and offer Undo |
| Minimum browser undocumented | Pre-flight check shows a banner on older browsers (needs Chrome/Edge 111+, Firefox 121+, Safari 16.2+). Also stated in the limitations |
| Constant-compliance 10 cmH₂O warning looked arbitrary | Rationale documented: from 10 cmH₂O with P₀ = 0, a 10 cmH₂O excursion spans at least a twofold change in Marmarou compliance |
| Cited literature inputs are point values | Stated in the Monte Carlo panel |
| Spring `weight` comment misleading | Comment rewritten: the closing law follows the opening law's activation, including while the spring preload holds the unit shut |
| Unit-conversion chain not shown | Inline comment added |
| `iapAuto` not type-checked; ASD bench handlers without a context guard | Strict boolean test; `if(!ctx)return` guard |

Retested: 21 worked examples (Node); self-tests 34/34 (Node and browser); headless click-through of 22 scenarios, all plots, both units and three exports with 0 errors; Undo for both new actions; forced chart failure; old-browser banner.

---

## 1.9.1 (14 December 2026): corrections after external review (Gemini)

Each point was checked against the code before any change was made. All five were valid.

| Point | Finding | Change |
|---|---|---|
| Pressure-balance pop-up wording | Valid. With the valve open on its closing branch, the text named the opening threshold while the number came from the closing threshold | The pop-up now uses `activeThreshold` and says "closing threshold" when that applies |
| Time-course footnote and CSV header | Valid. Both said "constant compliance" even in exponential mode | Both now state the selected law; the CSV also gives PVI and P₀ or C |
| Marmarou reference note | Valid. It still said only constant compliance was used | Note updated |
| Monte Carlo resistance spread excludes the custom ASD inlet resistance | Valid as a disclosure point; the exclusion itself is intentional | Kept the exclusion, because the inlet resistance is a separate hypothetical input. The panel hint now says so |
| Tube inertial time scale | Valid. τ = ρd²/(32μ) used plug-flow inertance ρL/A. For a fully developed parabolic profile at low frequency, inertance is 4ρL/(3A), giving τ = ρd²/(24μ) and ωτ = α²/6 | Switched to the laminar value. At 75 bpm, 1.2 mm, 0.7 mPa·s: τ 64 → 86 ms, ωτ 0.50 → 0.67; first-order attenuation 11% → 17% and lag 27° → 34°. Plug-flow values are still shown for comparison. Flow calculations are unaffected (diagnostic only) |

Retested: all 21 worked examples; syntax; ωτ = α²/6 confirmed numerically (0.673); headless click-through of 22 scenarios, all plots, both units and exports with 0 errors; pop-up, footnote and CSV checked in the browser.

---

# ShuntLab 1.9.0 — change log

Released 14 December 2026. Base: ShuntLab 1.8.1 (single offline HTML file).
All 21 worked examples from 1.8.1 give identical results. A new 22nd example covers flow versus CSF production.

## 1. Valve hysteresis in every calculation

**What was wrong.** Separate closing pressures worked only in the time course. Single points, sweeps and the cardiac pulse used the opening threshold alone, so the two modules could disagree for the same settings.

**Change.**
- `valveClosing(s, threshold, weight)` (model module) is now the only closing law. The time course's `limits()` calls it.
- `simulate()`: a valve is open if head > opening, or if it was previously open and head > closing. An open valve uses the closing threshold (`activeThreshold`). This matches the time course's open-branch rule Q = max(0, head − K)/R.
- Previous state: static calculations use `priorOpen` (new checkbox under Valves & ASD, shared with the time course). With a pulse, `cycleStates()` derives the periodic state of the valve and the custom diaphragm at the trough and the peak. A closed valve resets the diaphragm, as in the time course.
- `beatSummary()` rewritten. It integrates the rising and falling half-beats separately. It splits each at the drive, valve-gap, diaphragm, diaphragm-gap and branch-crossing points, and integrates sin u exactly on every piece.
- Plots draw a gap and open/closed markers at a hysteretic valve jump. The equation panel and the Calculation view show "Closing" when the open-branch threshold applies.

**Behaviour change.** Results are unchanged when closing = opening (the default). In 20,000 random configurations, the only differences from 1.8.1 were 3 pulse cases with a custom diaphragm whose valve closes at the trough. 1.8.1 kept the diaphragm state through valve closure; 1.9.0 resets it, as the time course does.

**Claims to check.**
- Instantaneous flow equals time-course flow at the same pressure and valve state.
- Cycle-mean flow equals a brute-force time average with sequential relay states.

## 2. Flow relative to CSF production

**What was wrong.** With zero open-valve resistance, the default snapshot implied about 11× CSF production (214 mL/h), and the upright examples 75–120×.

**Change.**
- New "Flow ÷ CSF production" readout on the flow card and in the comparison table.
- A warning appears when flow exceeds 3× production with zero valve resistance.
- New "Use proGAV measured 0.53 mmHg·min/mL [2]" button under Pressures & tube.
- New scenario "Realistic valve resistance" and worked example 22. At steady drainage Q = F, so the drive is only F × R ≈ 0.93 cmH₂O, and ICP settles within about 1 cmH₂O of the opening pressure.
- Defaults are unchanged (extra resistance 0), so all published worked examples stay reproducible.

## 3. Exponential (Marmarou) compliance

**What was wrong.** The time course used constant compliance only, which is unreliable for large ICP excursions.

**Change.**
- New options under Starting conditions: compliance model (Constant / Exponential), pressure–volume index (PVI, default 25 mL) and reference pressure P₀ (default 0 cmH₂O).
- Law: P − P₀ = (P(0) − P₀)·10^(ΔV/PVI), giving C(P) = 0.4343·PVI/(P − P₀).
- Solver: with u = P − P₀, u′ = λu(α − k·u) on each branch (λ = ln10/PVI). The substitution w = 1/u makes this linear, so pressure and event times are exact.
- Absorbed and drained volumes use eight-point Gauss–Legendre quadrature of the closed-form curve. The volume residual checks them.
- The run stops 0.01 cmH₂O above P₀, where compliance becomes unbounded. Without this stop, floating-point conditioning produced residuals of about 10⁻² mL. With it, residuals are at most 5 × 10⁻¹² mL.
- Equilibrium pressure is independent of the compliance law, and the tests confirm this.

## 4. Monte Carlo uncertainty

**Change.**
- New "Uncertainty" panel beside the results. It uses a seeded sampler (mulberry32 with Box–Muller), with 500, 1,000 or 5,000 draws.
- Normal shifts are applied to mean ICP, outlet pressure and both valve thresholds. A mean-one log-normal multiplier is applied to tube and open-valve resistance (not the ASD passage).
- With a pulse on, each draw uses the cycle-mean flow.
- Reports the median and 2.5–97.5 percentiles of flow and net drive, P(flow > 0) and P(flow > production). These are also included in the results CSV.
- Optional IAP spread reconstructed from Sahuquillo et al. 2008 (n = 60, BMI 28.1 ± 4.8, slope 0.31, r = 0.52):
  - residual SD s_e = b·s_x·√(1 − r²)/r·√((n − 1)/(n − 2)) ≈ 2.47 mmHg
  - prediction SD = s_e·√(1 + 1/n + (x − x̄)²/((n − 1)s_x²)), about 3.4 cmH₂O at mean BMI
- Caveat, stated in the app: the abstract gives P = 0.018 for r = 0.52, but r = 0.52 with n = 60 implies P ≈ 2 × 10⁻⁵. So the reported r may be imprecise.
- This is prior-predictive propagation, not a posterior.

## 5. Robustness and documentation

- `results()` is wrapped. A calculation error shows a message instead of blanking the simulator.
- VP mode is labelled as imposed ICP (no feedback from drainage) in the bench note and the limitations list.
- Limitations now include the quasi-steady pulse error and out-of-plane head rotation (see 1.9.1 for corrected figures).
- Layout fixes found in browser testing: the "Monte Carlo" label beside its switch, and the width of the compliance-model dropdown.
- Version 1.9.0; page date metadata fixed (14 December 2026). A "Changes in version 1.9.0" section is added under Model & evidence.

## Verification (all run on the released file)

| Check | Result |
|---|---|
| 21 original worked examples + new example 22 | All reproduce |
| 1.9.0 vs 1.8.1, 20,000 random configurations | 0 differences in instantaneous flow; 3 pulse differences, all from the intended diaphragm reset |
| Random-input invariants (20,000 cases, incl. hysteresis) | 0 exceptions, 0 negative flows, 0 flows above the no-ASD flow, pressure balance exact to 1e-8, monotone in proximal and distal pressure, prior-open never lowers flow |
| Simulator vs time course at the same state (944 points) | Max difference 3.6 × 10⁻¹⁵ mL/min |
| Cycle mean vs brute force with both relays | Converges: 7 × 10⁻⁵ → 4.6 × 10⁻⁶ → 1.7 × 10⁻⁷ at 2 × 10³ → 2 × 10⁴ → 2 × 10⁶ steps |
| Constant-compliance time course vs RK4 (367 cases) | Max 9.9 × 10⁻⁵ cmH₂O (event timing); residual ≤ 2.3 × 10⁻¹³ mL |
| Exponential time course vs RK4 (177 cases) | Max 1.1 × 10⁻⁴ cmH₂O; residual ≤ 4.6 × 10⁻¹² mL; exact closed-form agreement with no outflow |
| Monte Carlo | Zero spread reproduces the deterministic value; reproducible; linear-case 95% half-width 2.781 vs 2.795 analytic |
| Headless browser: 22 scenarios × all plots × both units, all pages, new controls, 3 exports | 0 console or page errors; about 0.18 s per scenario |

## Suggested review questions for a second model

1. Do `simulate()` and `integrate()` apply the same open-branch threshold and the same upstream-closing split when gravity is downstream of the ASD?
2. Is the periodic relay logic in `cycleStates()` correct, including the diaphragm reset when the valve is closed at the trough?
3. In `expState()` and the exponential hit-time formula: w(t)/w₀ = 1 − λ·diff·t·φ(ct), with c = λ(diff + k·u₀) and φ(x) = (1 − e^(−x))/x. Is the event time t = −log1p(−Dₙα/diff)/c right?
4. Is the reconstructed Sahuquillo prediction SD formula appropriate?
5. (1.9.2) Do the built-in self-tests in `mod_selftest` test the solvers independently, or do any of them reuse the code they are meant to check?
6. (1.9.2) Is the `chart()` error containment sufficient, given that `resultsCore()` computes all numbers before drawing?
