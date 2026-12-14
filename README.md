# ShuntLab

**An interactive educational simulator of CSF flow through ventriculoperitoneal shunts**

Version 1.9.7 · 14 December 2026 · Dr G Narenthiran

> **Educational use only.** ShuntLab is a teaching and research model. It is not a medical device and must not be used to select, set or adjust a valve for an individual patient.

**Use it online:** https://YOUR-USERNAME.github.io/shunts/
**Use it offline:** download `index.html` and open it in a browser. It needs no installation or internet connection.

---

## What it does

ShuntLab calculates how pressure, posture and valve design determine CSF flow through a shunt, and how ICP and CSF volume change over time.

| Area | What you can explore |
|---|---|
| **Instantaneous simulator** | Flow from Hagen–Poiseuille resistance of the catheter and valve, with hydrostatic pressure from body tilt and catheter geometry |
| **Valves** | Fixed differential-pressure valves with optional separate closing pressure, gravitational units, spring-loaded gravitational valves and anti-siphon devices (ideal or custom diaphragm with hysteresis) |
| **Cardiac pulsation** | Beat-averaged flow computed exactly over each cycle, including valve switching within the beat |
| **ICP and volume over time** | Event-driven solver with constant or exponential (Marmarou) compliance, native CSF absorption and valve switching |
| **VP mode and BMI** | Intra-abdominal pressure estimated from BMI and posture, with equilibrium ICP across a BMI range |
| **Uncertainty** | Monte Carlo analysis of resistance, ICP and intra-abdominal pressure, with percentiles and a fixed seed |
| **Teaching material** | 22 scenarios, worked examples, a glossary, published bench measurements and references |
| **Export** | CSV data and SVG graphs |

Pressures can be shown in cmH₂O or mmHg.

## Requirements

A current browser: Chrome or Edge 111+, Firefox 121+ or Safari 16.2+. Older browsers show a warning.

## How it has been checked

- **Built-in self-tests.** The Evidence section has a **Run self-tests** button that runs 46 checks in the browser, covering worked examples, conservation of volume, agreement with independent numerical integration, and threshold behaviour.
- **External test suite.** Separate Node.js scripts compare the model with Runge–Kutta integration, brute-force pulse averaging, the previous release, and over 490,000 boundary and sweep cases.
- **Independent reviews.** Since version 1.8.1 the code has been reviewed by Claude (Anthropic), Gemini (Google), DeepSeek and ChatGPT (OpenAI). Each finding was reproduced before any change was made, and claims that failed testing were rejected. ChatGPT's final review accepted the model for educational research use and found no mathematical errors in its tests.

[`CHANGELOG.md`](CHANGELOG.md) records every change from version 1.9.0 onwards, with the evidence for each decision.

## Limitations

- Flow is quasi-steady and laminar. A warning appears where the Reynolds number reaches 2,000 or more.
- Device behaviour is idealised from published data. Real valves vary between units and over time.
- The time course stops at an upper simulation boundary of 250 cmH₂O. This is a numerical limit, not a clinical threshold.
- Neither the model nor its predictions have been validated experimentally against individual patients.

The **Equations and limitations** section of the app gives the full list.

## Version history

| Version | Date | Summary |
|---|---|---|
| 1.9.7 | 14 Dec 2026 | Distinct display of close opening and closing pressures |
| 1.9.3–1.9.6 | 14 Dec 2026 | Corrections after four rounds of ChatGPT review: threshold equality, ASD graph history, stop reasons, exponential-compliance accuracy |
| 1.9.1–1.9.2 | 14 Dec 2026 | Corrections after Gemini and DeepSeek reviews; built-in self-tests |
| 1.9.0 | 14 Dec 2026 | Exact pulse averaging, valve hysteresis, exponential compliance, Monte Carlo analysis |
| 1.8.1 | 13 Dec 2026 | First public release (developed with ChatGPT) |

## Author and contact

Dr Ganesalingam Narenthiran, MB ChB BSc(MedSci)(Hons) MRCS(Ed.) FEBNS FRCS(SN)
Email: g_narenthiran@hotmail.com

Feedback, corrections and published data that could improve the model are welcome.
