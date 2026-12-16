# ShuntLab 2.1.4 | Release assessment

16 December 2026 · [Open ShuntLab](https://csf-shunt-lab.valiantolm8.chatgpt.site/)

**Freeze 2.1.4 for teaching and exploratory computational research.** The public site and the archived offline application include both endpoint corrections below. Keep the archive unchanged for studies using this version. Apply later corrections under a new version and document which analyses need repeating. No physical device testing or clinical validation was performed. A commercial device prediction would need matched experimental controls and independent measurements.

## Review of the supplied material

The uploaded Claude model was 2.1.2. Its SHA-256 matched the file assessed for 2.1.3. The accompanying Google Antigravity review concerns that same version. I reran the original 93 checks and the independent comparison scripts. I retained the bounded diaphragm calculation. The fixes from 2.1.3 remain in 2.1.4, including the following confirmed cases.

| Test | 2.1.2 | Independent expectation and 2.1.4 |
|---|---:|---:|
| Coincident opening and switching, 30-minute ICP | 12.828164635 | 6.123677444 cmH₂O |
| Flow-based mechanism with irrelevant diaphragm placement, valid Monte Carlo draws | 0/1,000 | 1,000/1,000 |
| Downstream estimates with no remaining tube in the targeted set | 566 | 0 |
| Valve and tube resistance in the active configuration | 1.403 | 2.123 cmH₂O·min/mL |

The graph scale, rounded mmHg warnings, reference metadata, export units and repeated endpoints were also checked. The earlier assessment in `baseline/ShuntLab-2.1.3-audit.md` gives the full fixtures, independent equations and code locations for those tests. Google's main finding needs the exact threshold. Its six-decimal approximation gives a different branch. The other reviewers' exact random samples were unavailable.

## New findings from the follow-up tests

**Confirmed · Affects the displayed and exported final flow.** A course in 2.1.3 could report zero flow when stopped at the precise opening time recorded in a longer simulation. The longer simulation at that same time returned 1.4 mL/min. Subtracting elapsed time from the requested stop time could round the remaining interval below the computed delay. Version 2.1.4 compares absolute event times in the same arithmetic used to record them. See the offline file at line 2475 in 2.1.3 and line 2481 in 2.1.4.

**Confirmed · Affects the last flow and state at an ideal diaphragm.** When the final sample landed on a diaphragm boundary with zero upstream resistance, 2.1.3 omitted the balance that the next segment would enforce. Version 2.1.4 applies the same boundary rule at the endpoint. See line 2584 in 2.1.3 and lines 2356, 2522 and 2594 in 2.1.4. The file `results/course.diff` shows both changes.

Use one 60 cm tube, 1.2 mm internal diameter, viscosity 0.7 mPa·s, inlet pressure as given below, outlet pressure and height zero. Disable gravity, pressure pulsation, native absorption and extra valve resistance. Set compliance to 1 mL/cmH₂O for linear cases. Start with 120 mL. Pressures are in cmH₂O and flows in mL/min.

| Input case | Stop time, min | 2.1.3 flow | Expected and 2.1.4 | Old error |
|---|---:|---:|---:|---:|
| Switching, linear, initial pressure T − 6 | 18.18181818181818 | 0 | 1.400000 | −1.400000 |
| Switching, exponential, initial pressure T − 5 | 9.596530789564401 | 0 | 1.400000 | −1.400000 |
| Ideal diaphragm, production 0.33 | 3.0303030303030303 | 0 | 0.330000 | −0.330000 |
| Ideal diaphragm, production 2 | 0.5 | 0 | 1.425993 | −1.425993 |

- Switching cases start closed on a primary path of resistance 2, added resistance 26, trip flow 1.4 and reset at 40%. Closing pressure is 5, production 0.33. For tube resistance R = 1.4025310258329589, opening pressure T = 5 + 1.4(R + 2) = 9.763543436166142. Flow immediately after opening is (T − 5)/(R + 2). The exponential case uses pressure–volume index 25 mL and reference pressure −10.
- Diaphragm cases have initial pressure 6, fixed DP 5, tissue pressure 2, device position 0% and a linear compliance law. The boundary is 7. At time 1/F, where F is production, the right-hand flow equals min(F, 2/R). The first case holds pressure at the boundary and the second proceeds on the unrestricted branch.

## Executed checks

| Check | Result |
|---|---|
| Browser self-tests on published 2.1.4 | 115 of 115 passed in Chrome |
| Source project and byte-identical rebuild | 119 of 119 tests passed on each |
| Exact switching times across both compliance laws | 537 endpoint disagreements in 2.1.3, zero in 2.1.4 across 6,000 deliberately selected runs |
| Independent 20-minute solutions, 6,000 runs | Maximum absolute ICP error 2.84 × 10⁻¹⁴ cmH₂O and flow error 2.44 × 10⁻¹⁵ mL/min |
| Independent steady-flow calculations, 15,000 configurations | Maximum absolute error 1.42 × 10⁻¹⁴ mL/min |
| Bounded diagnostic, 10,000 eligible cases against bisection | Maximum absolute error 4.13 × 10⁻¹⁴ mL/min |
| Random comparison against 2.1.2, 1,500 courses at five times | No change in sampled pressure, volume or flow outside the deliberate edge tests |
| Exports with a simulated document | 80 chart and export combinations and 12 overlays checked |

The 6,000 runs deliberately force equal opening and trip thresholds. Their mismatch rate cannot estimate frequency in ordinary use. They use 1,000 seeded catheter and valve configurations, each tested with two compliance laws and production at 0.5, 1 and 1.25 times the trip flow. The independent solutions use exponential decay towards equilibrium for constant compliance and the closed-form logistic pressure solution for exponential compliance. Neither uses the app's integrator to generate expected pressure. The switch tests separately compare endpoint and interior readings. The pressure calculation at 20 minutes already agreed in 2.1.3.

## Reproduce the checks

Open the versioned HTML directly and choose **Model & evidence → Run self-tests**. For command-line reproduction, run from the extracted folder. The checks were run with Node.js 24.24.0 and Python 3.12.16, without third-party packages.

```sh
node switching.cjs ShuntLab-2.1.4-Offline.html baseline/ShuntLab-2.1.3-Offline.html
node check.cjs ShuntLab-2.1.4-Offline.html baseline/ShuntLab-2.1.2-Offline.html baseline/Antigravity-proposal.txt
python3 tests119.py ShuntLab-2.1.4-Offline.html
node baseline/check-2.1.2.cjs baseline/ShuntLab-2.1.2-Offline.html
```

Use the top-level HTML for offline use. The website folder contains the web version. The baseline folder is for historical comparisons only. The results folder contains the logs. SHA256SUMS records the archive contents. This release updated the public site, with no separate GitHub push. Firefox, Safari, every possible parameter combination and measurements on physical shunts were outside this retest.

Offline SHA-256 `2416eaf66aa4753a2785ad1a5facb9ccd275eca044d4867cf914fe44608d9fee`

Published source commit `6dd7b4f8e3c7d66174d6f5d6068cf62dc472d14b`
