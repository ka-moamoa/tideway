# Historical traffic for the street scene

Tideway uses annual average daily traffic (AADT) to vary the relative density of passing cars. The units are vehicles per day for the year at a station. The [Georgia Department of Transportation traffic application](https://gdottrafficdata.drakewell.com/publicmultinodemap.asp) provides historical traffic statistics. Its [reference guide](https://www.dot.ga.gov/DriveSmart/Data/Documents/TrafficCounts/TrafficCountsApp-Cheatsheet.pdf) describes station-level reports.

Annual figures cannot tell us when a particular person traveled, what happened on a storm day, how fast traffic moved or how long an evacuation took. The cars are scenery. Neither their spacing nor their presence establishes a safe route.

## Input snapshots

The game includes a local extract of public ArcGIS copies of Georgia DOT data. The map runs offline.

- [2023 AADT](https://www.arcgis.com/home/item.html?id=6e0525b81fc94d2dbb0987a1db04b063) supplies the station locations, the main annual volume and its statistics type. The 101 retained records include 37 marked Actual, 63 Estimated and one Calculated. The extract uses AADT, excluding the future projection column.
- [2022 AADT](https://www.arcgis.com/home/item.html?id=f99ab69cff0c4d67b701df15243a7385) supplies the previous annual figures.
- [City of Sandy Springs GDOT archive](https://www.arcgis.com/home/item.html?id=c9ce7fe9c5f94f338422e4d5c7119158) supplies the 2014, 2016 and 2017 values corresponding to storm years in the game.
- [DeKalb GDOT station descriptions](https://www.arcgis.com/home/item.html?id=ddfbbc6ffac5429d8a1666223bf6ae83) assisted in reviewing ambiguous locations, including Barnard Street at Chatham Square. See the study maps’ source notes for [Savannah](DATA.md) and [Pin Point](../pin/DATA.md).

## Matching and limitations

The extract converts 2023 station coordinates into the two study maps’ local metres and attaches each to the closest road polyline within 9 m. It excludes unnamed, service, bridge and ramp matches and selected ambiguous sites. A station’s road name and link index are spatial matches in the game map. Its original ID, longitude, latitude, projected x and z, and distance to that link remain available in the file. The largest retained offset is 8.5 m in Savannah and 1.8 m in Pin Point.

Historical values require a unique matching station ID and a reported location within 15 m of the 2023 point. Values that are absent, zero, negative or ambiguous are omitted. Missing years remain missing. A display using a different year as a reference is an approximation.

| Map | 2014 | 2016 | 2017 | 2022 | 2023 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Savannah | 95 | 95 | 82 | 96 | 96 |
| Pin Point | 5 | 5 | 5 | 5 | 5 |

A single station can fall near a median or one carriageway of a divided road. Its match gives a road-level visual reference. The extract makes no directional allocation, never adds the opposing carriageway to a station value and never doubles a measurement. Several stations can describe different parts of the same road. Nearby streets without stations have no measured volumes in this extract.

## Display in the game

In **Graphics and effects**, choose a traffic reference year or leave Auto selected. The game uses the storm year when available and falls back per station to 2023. Selecting a matched street shows the year actually used. Only the 2023 source supplies the displayed statistics type. Unmatched streets retain their usual decorative traffic.

A reference extends along connected roads with the same name for up to 400 m in Savannah and 1,500 m in Pin Point, measured to segment midpoints. The nearest qualifying opposite carriageway of a divided road can share a reference. The visual density multiplier is `sqrt(AADT / 5000)`, limited to 0.36–2.3. The animation also has spacing, zoom and device limits. This setting changes the number of cars drawn and leaves speed, routing, closures and the simulation unchanged.

## Time of day

The hourly curves in [rhythm.js](../src/rhythm.js) are illustrative. Their values are relative densities based on a typical weekday pattern chosen for the game. The source data contain no hourly or pedestrian counts. A smooth 24-hour cycle adjusts how many cars and groups are visible, with car peaks around 08:00 and 17:00 and a walking peak around 12:30. It preserves the positions and speeds of vehicles that stay visible. Pausing the storm holds the activity pattern while vehicles continue moving.

In Sandbox, the built-in undated storms count from midnight unless opened on a scenic link. Historical storms use the corresponding local time in America/New_York. The Sandbox preview can hold a time independently. Missions, Forecast Challenge and the long-term campaign use their own scenario clocks. The historical campaign uses the local time of each event during replay.

## Rebuilding the extract

From the repository root, run `node geo/traffic.mjs --fetch` to download the source records into the ignored `geo/raw/traffic/` folder and regenerate `data/traffic.json`. Use `node geo/traffic.mjs` to rebuild offline from the cached files. Regenerate after either map’s roads or the network splitting logic change. Rerun the tests, then rebuild the game.
