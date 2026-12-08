# Kelp in Hot Water

[Launch the interactive Earth Engine app](https://mb5370-global-analysis.projects.earthengine.app/view/kelp-in-hot-water-a-global-conservation-atlas)

**Kelp in Hot Water: A Global Conservation Atlas** is my final project for MB5370 Techniques in Marine Science at James Cook University. It brings together modelled kelp habitat, sea-surface temperature anomalies, and marine protected areas to explore how conditions differ across three kelp-growing regions.

## Explore the atlas

Use the study-region buttons to switch between **California**, **Tasmania**, and **southern Chile**, or choose **Global overview**. The Layers menu lets you compare the temperature anomaly surface with modelled habitat and protected area boundaries.

The app displays sea-surface temperature anomalies for June 2023–May 2024. These are estimates of coastal temperature exposure. The kelp layer represents modelled habitat, and the protected area boundaries provide conservation context.

## Source code

Open [Kelp_Global_Heat_Protection.js](Kelp_Global_Heat_Protection.js) in the Google Earth Engine Code Editor. The script uses NOAA OISST v2.1, NOAA ETOPO1, and the World Database on Protected Areas. It also references the project-hosted kelp habitat asset `projects/mb5370-global-analysis/assets/global_kelp_distribution`. Running the source in your own Earth Engine workspace requires access to that asset. The published app can be viewed directly.

For related coursework, see [Global Scale Analysis](https://github.com/jvkedavis/Global-Spatial-Analysis).
