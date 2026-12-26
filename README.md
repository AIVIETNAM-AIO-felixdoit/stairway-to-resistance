![Paper-quilled bacterial colonies climbing blue paper steps, with the title Stairway to Resistance](docs/banner.jpg)

# Stairway to Resistance

**Paint antibiotic onto a giant agar plate and watch bacteria evolve their way across it, or fail to.**

[![Live demo](https://img.shields.io/badge/live_demo-open-2c3ea8)](https://stairway-to-resistance.vercel.app)
[![Demo video](https://img.shields.io/badge/demo_video-YouTube-ff0000?logo=youtube)](https://youtu.be/6gVPWPd_VWo)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)](src/engine.ts)
[![React](https://img.shields.io/badge/React-20232a?logo=react)](src/App.tsx)
[![License: MIT](https://img.shields.io/badge/license-MIT-45535b)](LICENSE)

- **[Live demo](https://stairway-to-resistance.vercel.app)**: runs in the browser, no account
- **[Demo video](https://youtu.be/6gVPWPd_VWo)** (1 min 13 s)
- **[The model](src/engine.ts)**: one TypeScript file with no dependencies
- Built from scratch for **BioDiscovery 2026** on Devpost

## The problem

In 2016, [Baym and colleagues](https://doi.org/10.1126/science.aag0822) let *E. coli* spread over a 120 by 60 cm plate with tenfold dose steps. The bacteria reached 3,000 times the MIC of trimethoprim in 10 days. When the plate went straight from zero to the highest dose, they could not adapt.

The experiment shows that the path to a dose matters as much as the dose, which is hard to get from a textbook definition of resistance. Students can watch the footage, but they cannot move the steps and test the idea. Here they can.

## What you can do

| Watch the front | Trace the winner | Repeat the experiment |
|---|---|---|
| ![Mutants crossing dose bands](docs/01-staircase.png) | ![Family tree of lineages](docs/02-family-tree.png) | ![Replicate results by plate](docs/06-replicates.png) |

1. Pick a plate design, such as the original staircase or one with no middle steps.
2. Press a band to change its dose, even while the bacteria are growing.
3. Paint drug on the agar or drop bacteria anywhere.
4. Colour the plate by resistance or by family.
5. Read the leading strain's history, one mutation at a time.
6. Run 20 replicates of each design, plus your own.

## How it works

```mermaid
flowchart LR
  UI[React interface] -- dose, paint, seed --> W[Web Worker]
  W --> E[engine.ts: plate, lineages, mutation]
  E -- pixels --> C[Canvas]
  E -- lineages and path --> T[Family tree]
  E -- 20 seeds per plate --> R[Replicate table]
```

Each of the 320 by 160 cells is a patch of agar. At every step, each patch with free space tries to colonise one random neighbour. It succeeds with a probability equal to its growth rate at the local dose, taken from the pharmacodynamic function of [Regoes et al. 2004](https://pubmed.ncbi.nlm.nih.gov/15388418/), which is zero at the MIC.

New patches sometimes carry a mutation. 70% of mutations multiply the MIC by a random factor whose logarithm is exponentially distributed, and most of these also slow growth. The other 30% are compensatory and restore part of the lost growth.

## Results

40 replicates per plate, 3,000 steps allowed, same peak dose of 3,000 times the MIC. Reproduce with `npm run validate 40`.

| Plate | Reached the peak | Median step |
|---|---|---|
| Staircase: 3, 30, 300, 3000 | 40 of 40 | 694 |
| No middle steps: 3000 only | 1 of 40 | not reached by half |
| One middle step at 30 | 27 of 40 | 1549 |
| One middle step at 300 | 5 of 40 | not reached by half |

The paper reports the same pattern: no direct adaptation to the highest dose, adaptation once a middle step is added, and less of it when that step is too high. This is agreement in direction, not a fit to the measured data.

## Run it

Node.js 22 or newer.

```bash
npm install
npm run dev
npm test
npm run validate 40
```

The four tests in `tests/` cover the dose response, repeatability from a seed, staircase against cliff, and that no patch lives above its own MIC. `node scripts/check.mjs` drives a production build served by `npm run preview` in Chrome and runs axe-core on seven states of the app. It found no WCAG 2.1 A or AA violations and no console errors.

## Bugs fixed

**Resistance had no ceiling.** One lineage reached 74,537 times the starting MIC. The MIC is now capped at 20,000, the highest dose on the original ciprofloxacin plates.

## Limits

- **Illustrative parameters.** Mutation rate, jump size and growth costs are not measured values, so steps do not convert to days.
- **Simplified plate.** The drug does not diffuse or decay, nutrients are not tracked and there is no gene transfer.
- **Not medical advice.** The model says nothing about how to take or prescribe antibiotics.

What's next:

1. Drug diffusion between bands.
2. Two drugs on one plate, for cross-resistance.
3. A classroom worksheet with questions to test.

## Credits

React, Vite, Tailwind CSS, Vitest, Playwright and axe-core. The typeface is Archivo (SIL Open Font License). Code is under the [MIT License](LICENSE).
