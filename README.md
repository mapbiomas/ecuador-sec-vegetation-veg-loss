<p align="center">
  <img src="https://github.com/user-attachments/assets/da7fdaf6-597c-481a-a477-dcc8f228b86f" width="220" style="margin-right: 20px;"/>
  <img src="https://github.com/user-attachments/assets/52c8495f-1446-4b26-9025-f2393127f6e5" width="220"/>
</p>

# 🌿 MapBiomas Ecuador – Secondary Vegetation and Vegetation Loss

Google Earth Engine scripts used by **MapBiomas Ecuador** ([EcoCiencia](https://www.ecociencia.org/)) to map, year by year, the **loss of natural vegetation** and the **recovery of secondary vegetation** in Ecuador, from the MapBiomas Ecuador land-cover maps.

## 🌱 Method

No new classification is made: each pixel of the land-cover map is followed through the time series. The land-cover classes are grouped into **anthropic**, **natural vegetation** and **not included** (water, glaciers, rock...), and the changes between them are labeled with **trajectory rules** that require several years before and after a change to confirm it (method of MapBiomas Brazil, adapted for Ecuador).

```mermaid
flowchart LR
    A[("Land-cover map<br/>(integration)")] --> B["Group classes<br/>anthropic / natural"]
    B --> C["Trajectory<br/>rules"]
    C --> D["Spatial<br/>filter"]
    D --> E(["Vegetation loss and<br/>secondary vegetation"])
```

| Class | Value |
|---|---|
| Anthropic | `1` |
| Primary vegetation | `2` |
| Secondary vegetation | `3` |
| Loss of primary vegetation | `4` |
| Recovery of secondary vegetation | `5` |
| Loss of secondary vegetation | `6` |
| Not included | `7` |

Natural vegetation at the start of the series is taken as primary until a change happens, and secondary vegetation does not describe ecological quality (it can include regeneration, restoration or the spread of other species). The accuracy of the product depends on the land-cover map it is derived from.

## 🗂️ Collections

| Collection | Folder | Period | Status |
|---|---|---|---|
| Collection 3 | [`collection_3/`](collection_3/) | 1985–2024 | Published – see its [README](collection_3/README.md) |

## 📂 Repository structure

```
lulc_30m/
├── readme.md                        # This page
└── collection_3/
    ├── README.md                    # Detailed description of each step
    ├── 00_VegSec_ecuador.js         # Trajectory rules
    ├── 00_VegSec_vis_ecuador.js     # Viewer
    ├── 01-VegSec_spatial_filter.js  # Spatial filter
    └── 02_VegSec_statistics.js      # Areas per year (CSV)
```

## 🔗 Related

- MapBiomas Ecuador land-cover and land-use scripts (general map): `ecuador-lulc` repository.
- MapBiomas Ecuador platform: [ecuador.mapbiomas.org](https://ecuador.mapbiomas.org/).

## 👥 Authors

MapBiomas Ecuador team (EcoCiencia), with the MapBiomas Network.

### Contact and more information

This initiative is part of the MapBiomas Network, coordinated by MapBiomas Ecuador. More information at [ecuador.mapbiomas.org](https://ecuador.mapbiomas.org/).
