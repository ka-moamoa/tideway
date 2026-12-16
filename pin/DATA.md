# Pin Point, Chatham County

Pin Point is a separate 4.8 × 4.4 km study window. The grid includes Pin Point Avenue, part of Diamond Causeway, nearby marsh and water, and neighboring road networks. Its extent is a technical choice. It does not identify a community boundary. Totals for the full map include places outside Pin Point. Discuss appropriate priority locations with the Pin Point Betterment Association and residents before using these views for a community exercise. No group has validated the simulated outcomes.

## Geography and camera targets

The grid origin is 31.9560° N, 81.0902° W. The local projection approximates one degree of longitude as 94,538.21 m and one degree of latitude as 110,886.02 m. East and south are positive. The clip runs from −2,400 to +2,400 m east and −2,000 to +2,400 m south. The terrain has 241 × 221 samples at 20 m spacing. Keep Pin Point and downtown projects separate, since identical model coordinates refer to different places.

- The **Pin Point Heritage Museum** viewpoint is within the former A.S. Varn & Son complex near 9924 Pin Point Avenue. The [Coastal Heritage Society](https://chsgeorgia.org/pin-point-heritage-museum/) describes the museum and community history. The camera targets a structure in the complex. The parcel pin falls farther south.
- The **Sweetfield of Eden Baptist Church** viewpoint uses the 9630 Lehigh Avenue parcel associated with the [Pin Point Community historical marker](https://www.georgiahistory.com/ghmi_marker_updated/pin-point-community/). No designation as an emergency destination is implied.
- **Pin Point Neighborhood Park**, **Frank Downing Fishing Pier**, **Rodney J Hall Boat Ramp**, **Hodge Turner Park** and a portion of **Wormsloe State Historic Site** are viewing targets from mapped park polygons. The **Moon River** viewpoint is over water. **Diamond Causeway** is centered on the eastern junction with Pin Point Avenue.
- The ten manually selected camera positions in `places.json` support navigation, not route guidance or emergency pickup. Parcel pins represent approximate parcel centers. The 961 base addresses omit individual units and may be missing, offset or out of date. No personal names or contact details are included.

## Public inputs and transformations

Snapshot assembled December 15, 2026. Please retain these credits when sharing.

- **Savannah Area Geographic Information System (SAGIS)**. [Building footprints](https://pub.sagis.org/arcgis/rest/services/OpenData/Community/MapServer/8), [road centerlines](https://pub.sagis.org/arcgis/rest/services/OpenData/Transportation/MapServer/1), [parks](https://pub.sagis.org/arcgis/rest/services/OpenData/Community/MapServer/7) and the SAGIS / Chatham County Board of Assessors [2025 Parcel Digest](https://pub.sagis.org/arcgis/rest/services/OpenData/Parcels/FeatureServer/27). Data is clipped to the study window. The address process and limitations follow the [downtown parcel workflow](../geo/ADDRESSES.md) with a different origin and extent.
- **USGS 3D Elevation Program**. [Bare-earth surface](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) exported as 32-bit floating-point TIFF and resampled bilinearly. The service includes negative values over water. Those values cannot establish navigable depth. Obtain local vertical datum control before applying measured tidal levels or relying on simulated depths.
- **USGS National Hydrography Dataset via SAGIS**. [Large](https://pub.sagis.org/arcgis/rest/services/OpenData/Hydrology/MapServer/8) and [small](https://pub.sagis.org/arcgis/rest/services/OpenData/Hydrology/MapServer/7) water features were clipped. Stream polygons (FType 460) are treated as tidal boundary cells and lakes/ponds (390) as inland water. Marsh polygons are left as terrain to allow water exchange. Polygon holes are split to preserve islands. The tidal mask covers 6,639 grid nodes. Imposing one external stage on all these locations is a workshop assumption. Tidal lag, marsh storage, narrow creeks, ditches, culverts and tide gates need local surveys and calibration.
- **USDA National Agriculture Imagery Program**. RGB imagery from the [Microsoft Planetary Computer NAIP collection](https://planetarycomputer.microsoft.com/dataset/naip), tiles `ga_m_3108108_nw_17_030_20250726` and `ga_m_3108108_sw_17_030_20250726`. Eight image cutouts were combined into six browser textures with 4,096 × 3,755 total pixels. The image is a single observation and may show water or vegetation that differs from the simulation.
- The model contains **2,084 footprint parts** after clipping, suppressing parts under 12 m², simplifying and rounding. They include nonresidential buildings, sheds, auxiliary structures and potential over-water features. Six centers fall on water cells that lack a modeled land exposure estimate. Illustrative heights range from 3.2 to 7.5 m based on footprint size. These are not counts of homes, families or occupants.
- There are **244 road polylines**, with forward direction from OneWayCode F. An incomplete road segment was excluded. The directed network contains 246 links, 26 boundary nodes and 178 interior nodes connected to an edge when dry. A path to an edge may lead to another exposed area. Entry permissions, individual driveways, evacuation controls, regional destinations, transit and traffic are outside this extract.
- The [Georgia DOT Diamond Causeway project](https://www.dot.ga.gov/applications/geopi/Pages/Dashboard.aspx?ProjectId=0008651) identifies the Skidaway Narrows crossing. The Moon River and Skidaway crossings have approximate bridge extents inferred from imagery and terrain profiles. Deck samples under `bridges` are illustrative centerlines with invented vertical profiles for display. Both bridge spans are excluded from depth-based closure tests. Flooding on approaches still counts. This omission may overstate connectivity.

## Rebuild

From this directory, install Python dependencies from `../geo/requirements.txt` in a virtual environment and ensure curl is available. Run the following commands. The first three contact public services. The scripts retain raw inputs under `raw/`; exclude that cache from redistribution. Fresh data may produce different totals.

```sh
python3 source.py
python3 aerial.py
python3 addresses.py
python3 build.py
node check.mjs
```

Run the application build from its parent project after regenerating the files. The standalone HTML uses the bundled data and needs no external map service at runtime.
