# ShuntLab

An interactive educational simulator for cerebrospinal fluid (CSF) shunt hydrodynamics, developed with **Dr Ganesalingam Narenthiran** · [g_narenthiran@hotmail.com](mailto:g_narenthiran@hotmail.com) · 13 December 2026

[Open the simulator](https://csf-shunt-lab.valiantolm8.chatgpt.site) · [Standalone HTML](ShuntLab-Offline.html) · [Zotero bibliography](CSF-Shunt-Hydrodynamics.ris)

## Run the model

For offline use, download the raw **ShuntLab-Offline.html** file and open it in your browser. It includes the calculations, interactive graphs, six worked examples and five references. No installation or internet connection is required.

Choose **Load scenario → Flat vs upright** to see how a 50 cm vertical drop and a 20 cmH₂O gravitational threshold change the driving pressure. Edit configurations A and B independently. Select a graph axis to vary one parameter while the others stay fixed. The markers indicate the values selected in the controls. Export the results and curve data as CSV or the chart as SVG.

## Interpretation

ShuntLab treats the inlet and outlet as fixed-pressure reservoirs. It uses the signed vertical drop between the tips, a one-way valve threshold and Hagen–Poiseuille resistance for a single uniform tube. The equations use consistent units.

- ΔP = P<sub>proximal</sub> − P<sub>distal</sub> + ρgh − P<sub>opening</sub> − P<sub>gravity</sub>
- R<sub>tube</sub> = 128μL / (πd⁴)
- Q = max(0, ΔP) / (R<sub>tube</sub> + R<sub>open valve</sub>)

The gravitational threshold is set independently of height. The model assumes steady laminar flow and an unlimited fluid supply. It omits physiological feedback, compliance, pulsatility and valve hysteresis. **Use for education and research only.** Calculated flows cannot predict patient drainage or guide treatment.

**Model & evidence** distinguishes the simulated curves from the bench measurements in [Czosnyka et al. (1997)](https://doi.org/10.1136/jnnp.62.1.43) and [Allin et al. (2006)](https://doi.org/10.1186/1743-8454-3-9). The RIS download contains these and three supporting references. Zotero users can also copy the RIS records from the simulator.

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
