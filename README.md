# bsmadeezbyjez

Source for [bsmadeezbyjez.com](https://bsmadeezbyjez.com), a set of building services design calculators I built for my final-year B.Eng (Hons) Energy Engineering project at ATU Galway.

## What it does

- **Space heat loss**: fabric and ventilation heat loss with TGD Part L checks, plus radiator and underfloor emitter sizing
- **Pipe sizing**: flow, velocity and pressure drop, with loading units and pump selection from real manufacturer curves
- **Duct sizing**: circular, rectangular and flat oval ducts checked against noise limits
- **Heat pump / AHU / chiller duty**: electrical input from COP/EER
- **Data centre designer**: hall layout, cooling redundancy, chilled water flow and welfare checks, using real manufacturer unit data

## Structure

| Path | Contents |
|---|---|
| `src/` | Main calculator app (HTML, CSS, JS) |
| `heroes-src/` | Calculation engine and per-discipline modules (ventilation, water, AHU) |
| `data-centre-src/` | Data centre designer page |
| `build.mjs` | Build script: bundles and minifies into the deployable site |
| `extras.py` | Helper script for generated pages |

## Build

```
npm install
npm run build
```

The live site is deployed on Netlify. This repository holds the v8 source; the live site is at v12.
