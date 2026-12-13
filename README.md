# ShuntLab

An interactive educational simulator for cerebrospinal fluid (CSF) shunt hydrodynamics, developed with **Dr Ganesalingam Narenthiran** · [g_narenthiran@hotmail.com](mailto:g_narenthiran@hotmail.com) · 13 December 2026

[Open the simulator](https://rasan17.github.io/shunts/) · [Alternate site](https://csf-shunt-lab.valiantolm8.chatgpt.site) · [Standalone HTML](ShuntLab-Offline.html) · [Zotero bibliography](CSF-Shunt-Hydrodynamics.ris)

## Run the model

For offline use, download the raw **ShuntLab-Offline.html** file and open it in your browser. It includes the calculations, interactive graphs, nine worked examples and seven references. No installation or internet connection is required.

Choose **Load scenario → Flat vs upright** to see how a 50 cm vertical drop and a 20 cmH₂O gravitational threshold change the driving pressure. Edit configurations A and B independently. Select a graph axis to vary one parameter while the others stay fixed. The markers indicate the values selected in the controls. Export the results and curve data as CSV or the chart as SVG.

## Posture, valves and anti-siphon device

- Use **Body angle** to move between supine at 0° and standing at 90°. When linked, the drop between the tips is the upright drop multiplied by sin θ. For bench experiments with a fixed height, uncheck **Link height to angle**.
- Under **Valves & ASD**, a separate fixed DP threshold is added to the gravitational valve’s two settings. For a combined 5/25 cmH₂O valve enter 0 fixed, 5 supine and 25 upright. For a 5 cmH₂O fixed valve and a 0/20 gravity unit, enter 5 fixed, 0 supine and 20 upright. The two examples give the same total opening pressure.
- Enable the **Anti-siphon device** to move an ideal diaphragm from the inlet (0%) to the outlet (100%). The display shows both the distance along the tube and the vertical drop to the device. **Load scenario → Anti-siphon position** compares 20% and 80%. Use **With and without ASD** for a flow comparison with the device disabled in A.
- Select **Pressures & tube** to change endpoint pressures, tubing geometry, viscosity and added open-valve resistance. More graphs include opening pressure against angle and flow against external pressure.

## Interpretation

ShuntLab treats the inlet and outlet as fixed-pressure reservoirs. It uses the signed vertical drop between the tips, a one-way valve threshold and Hagen–Poiseuille resistance for a single uniform tube. The equations use consistent units.

- ΔP = P<sub>proximal</sub> − P<sub>distal</sub> + ρgh − P<sub>opening</sub> − P<sub>gravity</sub>
- R<sub>tube</sub> = 128μL / (πd⁴)
- P<sub>gravity</sub> = G₀ + (G₉₀ − G₀) sin θ
- Q₀ = max(0, ΔP) / (R<sub>tube</sub> + R<sub>open valve</sub>)

The simulator assumes body and valve tilt together. The gravitational response extends the ideal sine law in [Huang et al. (2022)](https://doi.org/10.1016/j.bj.2021.08.001). The pressure-sensitive device is an educational approximation. [Francel et al. (2001)](https://doi.org/10.1007/s003810000415) measured position effects in specific valve assemblies. Those data do not calibrate this model.

Without an ASD, Q = Q₀. With an ASD at fraction f, both the upstream tubing resistance and the tip-to-device vertical drop scale with f. The diaphragm follows both valves and limits its inlet pressure from falling below the chosen external pressure.

- M = P<sub>proximal</sub> + ρgfh − P<sub>opening</sub> − P<sub>gravity</sub> − P<sub>external</sub>
- R<sub>up</sub> = R<sub>open valve</sub> + f R<sub>tube</sub>
- For positive R<sub>up</sub>, Q = min(Q₀, max(0, M) / R<sub>up</sub>). At zero upstream resistance, Q is Q₀ for positive M and zero otherwise.

This simplified pressure floor omits membrane geometry, tissue variability, encapsulation and other device-specific behaviour.

The model assumes steady laminar flow and an unlimited fluid supply. It omits physiological feedback, compliance, pulsatility and valve hysteresis. **Use for education and research only.** Calculated flows cannot predict patient drainage or guide treatment.

**Model & evidence** distinguishes the simulated curves from the bench measurements in [Czosnyka et al. (1997)](https://doi.org/10.1136/jnnp.62.1.43) and [Allin et al. (2006)](https://doi.org/10.1186/1743-8454-3-9). The RIS download contains these and five supporting references. Zotero users can also copy the RIS records from the simulator.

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
| [app.js](app.js) and [plot.js](plot.js) | Interactive controls, comparison curves and exports |
| [reading.js](reading.js) and [references.js](references.js) | Worked examples, assumptions, evidence and RIS records |
| [bundle.mjs](bundle.mjs) | Generates the offline HTML and bibliography |
| [model.test.js](model.test.js) | Tests calculations, extreme inputs, graph values and output files |

The tests check mathematical consistency and file integrity. They do not establish clinical validity.
