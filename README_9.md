# ShuntLab

**An interactive educational simulator of CSF flow through ventriculoperitoneal shunts**

Version 2.0.5 · 14 December 2026 · Dr G Narenthiran

> **Educational use only.** ShuntLab is a teaching and research model. It is not a medical device and must not be used to select, set or adjust a valve for an individual patient.

**Use it online:** https://YOUR-USERNAME.github.io/shunts/
**Use it offline:** download `index.html` and open it in a browser. It needs no installation or internet connection.

---

## What it does

ShuntLab calculates how pressure, posture and valve design determine CSF flow through a shunt, and how ICP and CSF volume change over time.

| Area | What you can explore |
|---|---|
| **Instantaneous simulator** | Flow from Hagen–Poiseuille resistance of the catheters plus a separate open-valve resistance parameter, with hydrostatic pressure from body tilt and catheter geometry |
| **Catheters** | Ventricular and distal (peritoneal) catheters with their own lengths and internal diameters, in series. Opens with Bactiseal kit 82-3072 dimensions (ventricular 14 cm × 1.4 mm, distal 120 cm × 1.0 mm); other products differ, so enter those of the catheters you implant. The resistance upstream of an anti-siphon device follows its position along the path |
| **Valves** | Fixed differential-pressure valves with optional separate closing pressure, gravitational units, spring-loaded gravitational valves and anti-siphon devices (ideal or custom diaphragm with hysteresis) |
| **Cardiac pulsation** | Beat-averaged flow computed exactly over each cycle, including valve switching within the beat |
| **ICP and volume over time** | Event-driven solver with constant or exponential (Marmarou) compliance, native CSF absorption and valve switching |
| **VP mode and BMI** | Intra-abdominal pressure estimated from BMI and posture, with equilibrium ICP across a BMI range |
| **Uncertainty** | Monte Carlo analysis (with infeasible geometries counted and excluded by default) of resistance, ICP, intra-abdominal pressure, valve opening pressure (as a spread, or a manufacturer's stated range) and ventricular catheter length, with percentiles and a fixed seed |
| **Teaching material** | 23 scenarios, worked examples, a glossary, published bench measurements and references |
| **Export** | CSV data and SVG graphs |

Pressures can be shown in cmH₂O or mmHg.

## Requirements

A current browser: Chrome or Edge 111+, Firefox 121+ or Safari 16.2+. Older browsers show a warning.

## How it has been checked

- **Built-in self-tests.** The Evidence section has a **Run self-tests** button that runs 66 checks in the browser, covering worked examples, conservation of volume, agreement with independent numerical integration, and threshold behaviour.
- **External test suite.** Separate Node.js scripts compare the model with Runge–Kutta integration, brute-force pulse averaging, the previous release, and over 490,000 boundary and sweep cases.
- **AI-assisted code reviews.** Since version 1.8.1 the code has been reviewed by Claude (Anthropic), Gemini and Google Antigravity (Google), DeepSeek and ChatGPT (OpenAI); ChatGPT and Antigravity ran the code against independent reimplementations. Each finding was reproduced before any change was made, and claims that failed testing were rejected. ChatGPT judged the model suitable for education, hypothesis generation and parametric sensitivity studies.

- **Release audit.** An independent execution-based audit of version 2.0.5 found no defects: 66/66 self-tests, agreement with independent implementations to ≤ 1.4 × 10⁻¹³ (hydraulics) and ≤ 2.1 × 10⁻⁸ cmH₂O (time course vs RK4), and no violations in 20,000 random configurations and 3,000 time courses. Details in [`CHANGELOG.md`](CHANGELOG.md).

**What this verification does and does not show.** These checks confirm that the code computes what the equations say, consistently and within the tolerances tested (for example, ICP within 10⁻⁸ cmH₂O of independent integration). They are *verification*, not *validation*: no part of ShuntLab has been compared with bench measurements of real valves or with patient data beyond the published values it cites. Results should not be used to predict a commercial valve's performance without experimental validation, and must not be used for patient-specific valve selection.

[`CHANGELOG.md`](CHANGELOG.md) records every change from version 1.9.0 onwards, with the evidence for each decision.

## Limitations

- Each catheter is an ideal uniform bore: inlet holes, slits, connectors, kinks and deposits are not modelled.
- Flow is quasi-steady and laminar. A warning appears where the Reynolds number reaches 2,000 or more.
- Device behaviour is idealised from published data. Real valves vary between units and over time.
- The time course stops at an upper simulation boundary of 250 cmH₂O. This is a numerical limit, not a clinical threshold.
- Neither the model nor its predictions have been validated experimentally against individual patients.

The **Equations and limitations** section of the app gives the full list.

## Version history

| Version | Date | Summary |
|---|---|---|
| 2.0.5 | 14 Dec 2026 | Third Antigravity review: time course stopping at its first instant; cycling versus a floor above the closing pressure |
| 2.0.4 | 14 Dec 2026 | Second Antigravity review: simulator and time course agree on tiny diaphragm gaps; export and display regressions from 2.0.3 fixed |
| 2.0.3 | 14 Dec 2026 | Corrections after an execution-based Antigravity review: diaphragm gap below tolerance, horizontal-opening uncertainty, status labels and documentation |
| 2.0.2 | 14 Dec 2026 | Monte Carlo reports and, by default, excludes draws with infeasible sampled geometry; Bactiseal preset tied to kit 82-3072; equations displayed as computed |
| 2.0.1 | 14 Dec 2026 | Monte Carlo varies the ventricular catheter length (diameter fixed) |
| 2.0 | 14 Dec 2026 | Separate ventricular and peritoneal catheters in series, with Bactiseal defaults; correct resistance upstream of an ASD; Monte Carlo wording and precision |
| 1.9.9 | 14 Dec 2026 | Monte Carlo draws of DP opening pressure truncated at zero and kept separate from gravitational units; note on modelling two catheters as one tube |
| 1.9.8 | 14 Dec 2026 | Monte Carlo accepts a valve's stated opening-pressure range |
| 1.9.7 | 14 Dec 2026 | Distinct display of close opening and closing pressures |
| 1.9.3–1.9.6 | 14 Dec 2026 | Corrections after four rounds of ChatGPT review: threshold equality, ASD graph history, stop reasons, exponential-compliance accuracy |
| 1.9.1–1.9.2 | 14 Dec 2026 | Corrections after Gemini and DeepSeek reviews; built-in self-tests |
| 1.9.0 | 14 Dec 2026 | Exact pulse averaging, valve hysteresis, exponential compliance, Monte Carlo analysis |
| 1.8.1 | 13 Dec 2026 | First public release (developed with ChatGPT) |

## Author and contact

Dr Ganesalingam Narenthiran, MB ChB BSc(MedSci)(Hons) MRCS(Ed.) FEBNS FRCS(SN)
Email: g_narenthiran@hotmail.com

Feedback, corrections and published data that could improve the model are welcome.
