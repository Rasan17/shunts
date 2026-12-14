# ShuntLab change log (versions 1.9.0 to 1.9.7)

Newest changes first. Each version lists what changed and why. The 1.9.1–1.9.7 sections also record which external review points were accepted or rejected, and on what evidence.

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
