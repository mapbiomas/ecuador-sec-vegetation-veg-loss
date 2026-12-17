<p align="center">
  <img src="https://github.com/user-attachments/assets/da7fdaf6-597c-481a-a477-dcc8f228b86f" width="220" style="margin-right: 20px;"/>
  <img src="https://github.com/user-attachments/assets/52c8495f-1446-4b26-9025-f2393127f6e5" width="220"/>
</p>

# 🌿 Secondary Vegetation and Vegetation Loss (Collection 3)

Scripts used by **MapBiomas Ecuador – Collection 3** to map, year by year from 1985 to 2024, the **loss of primary and secondary vegetation** and the **recovery of secondary vegetation**, from the trajectory of each pixel in the land-cover map of Collection 3.

> **Status:** published. Collection 4 scripts are not available yet.

## 🌎 Overview

The product is derived from the integrated land-cover map: no new classification is made. Each pixel is followed through the time series, and its changes between anthropic use and natural vegetation are labeled with trajectory rules (method of MapBiomas Brazil, adapted for Ecuador).

```mermaid
flowchart LR
    L[("Land cover<br/>Collection 3<br/>1985–2024")] --> P00["00<br/>Temporal filter<br/>+ aggregation<br/>+ trajectory rules"]
    P00 --> P01["01<br/>Spatial filter"]
    P01 --> P02["02<br/>Statistics<br/>(CSV)"]
    P01 --> V["00 vis<br/>Viewer"]
```

## 🔍 How each step works

| Script | What it does |
|---|---|
| **00 – Secondary vegetation** | 1. Removes one-year isolated pixels of the land cover (1986–2022). 2. Aggregates the land-cover classes into anthropic (1), natural vegetation (2) and not included (7). 3. Applies trajectory rules with windows of 3 to 5 years. 4. Uses the anthropic frequency: natural vegetation that was anthropic before is secondary. 5. Adjusts the last years, which cannot be confirmed. |
| **01 – Spatial filter** | Removes small patches of change: where the pixels that were loss (4, 6) in any year form a patch of `groupSize` (2) pixels or fewer, 4 and 6 become 7; the same for secondary vegetation (3, 5). Optionally, some years use another patch size. |
| **02 – Statistics** | Area (km²) of each class per year in Ecuador, exported as a CSV table to Google Drive, and area charts per class. |
| **00 vis – Viewer** | Shows the land cover and the transitions; clicking on the map shows the trajectory of the pixel in two charts. |

**Aggregation of the land-cover classes:**

| Group | Land-cover classes | Value |
|---|---|---|
| Anthropic | Forest plantation (9), mosaic of uses (21), urban infrastructure (24), other non-vegetated anthropic area (25), mining (30), aquaculture (31), banana (74) | `1` |
| Natural vegetation | Forest (3), open forest (4), mangrove (5), flooded forest (6), non-forest wetland (11), grassland (12), other non-forest natural formation (13), Andean herbaceous and shrubby vegetation (81), flooded Andean herbaceous and shrubby vegetation (82) | `2` |
| Not included | Beach, dune and sand spot (23), rocky outcrop (29), river, lake and ocean (33), glacier (34), other non-vegetated natural area (68) | `7` |
| Not observed | 0, 27 | `0` |

**Output classes:**

| Class | Description | Value |
|---|---|---|
| Anthropic | Area under human use | `1` |
| Primary vegetation | Natural vegetation never anthropic since 1985 | `2` |
| Secondary vegetation | Natural vegetation on an area that was anthropic before | `3` |
| Loss of primary vegetation | Year when primary vegetation becomes anthropic | `4` |
| Recovery of secondary vegetation | Year when an anthropic area becomes natural vegetation again | `5` |
| Loss of secondary vegetation | Year when secondary vegetation becomes anthropic | `6` |
| Not included | Water, glaciers, rock, beaches and other areas outside the analysis | `7` |

**Main trajectory rules** (`2` natural, `1` anthropic):

| Rule | Before | After |
|---|---|---|
| Loss of primary vegetation (confirmed by 2 anthropic years) | `2 2 1 1` | `2 2 4 1` |
| Recovery (2 anthropic years, then 3 natural years) | `1 1 2 2 2` | `1 1 5 3 3` |
| Loss of secondary vegetation | `3 4 1` | `3 6 1` |
| Short interruptions of natural vegetation are removed | `2 2 1 2` | `2 2 2 2` |
| Loss in the last year (3 previous natural years) | `2 2 2 1` | `2 2 2 4` |

**Examples of one pixel:**

```
input:   2 2 2 1 1 1 1 2 2 2 2 2          output:  2 2 2 4 1 1 1 5 3 3 3 3
input:   2 2 2 1 1 1 1 2 2 2 1 1 1 1      output:  2 2 2 4 1 1 1 5 3 3 6 1 1 1
```

Natural vegetation at the start of the series is taken as **primary** until a change happens, even if it was disturbed before 1985. **Secondary vegetation does not describe ecological quality**: it can include regeneration, restoration or the spread of other species.

## 📂 Scripts

All assets are under `projects/mapbiomas-ecuador/assets/MAPBIOMAS-LULC/COLLECTION3/PRODUCTS/SECONDARY-VEGETATION/loss-natural-vegetation-secondary-vegetation-ft/`.

| Script | Input | Output |
|---|---|---|
| [`00_VegSec_ecuador.js`](00_VegSec_ecuador.js) | Integration `COLLECTION3/INTEGRATION/ECUADOR-3` | `Ecuador_VegSec_<v>` |
| [`01-VegSec_spatial_filter.js`](01-VegSec_spatial_filter.js) | `Ecuador_VegSec_<v>` | `Ecuador_VegSec_ft_<v>` |
| [`02_VegSec_statistics.js`](02_VegSec_statistics.js) | `Ecuador_VegSec_ft_<v>` (or `Ecuador_VegSec_<v>`) | Google Drive: `VEGSEC_STATISTICS_ft_<v>.csv` |
| [`00_VegSec_vis_ecuador.js`](00_VegSec_vis_ecuador.js) | Integration and transitions | – (viewer) |

**Versions** (defaults): 00 writes `999` → 01 reads `999` and writes `998` → 02 and the viewer read `998`. With `product: 'original'`, 02 and the viewer read the output of 00 instead.

## 🚀 How to use

1. Sign in to the [GEE Code Editor](https://code.earthengine.google.com/).
2. Open the scripts in order, set `PARAMS` and click **Run**.
3. Start the exports from the **Tasks** tab: 00, then 01, then 02.
4. Use the viewer to check the trajectories of single pixels.

## 🧰 Requirements

- A [Google Earth Engine](https://earthengine.google.com/) account.
- Code Editor module `users/mapbiomasecuador/LULC:MODULES/Palettes.js` (color palette).
- Input assets: MapBiomas Ecuador Collection 3 integration and country boundary.

## 👥 Authors

- MapBiomas Ecuador team (EcoCiencia)
- Method of MapBiomas Brazil (MapBiomas Network)

### Contact and more information

This initiative is part of the MapBiomas Network, coordinated by MapBiomas Ecuador. More information at [ecuador.mapbiomas.org](https://ecuador.mapbiomas.org/).
