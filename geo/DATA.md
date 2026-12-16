# Savannah map sources and limits

The study area covers 4.8 km east to west and 4.4 km north to south. The extract contains downtown Savannah, the riverfront, part of Hutchinson Island and adjoining neighborhoods. It does not cover the entire city or coastal evacuation network. The map is a snapshot assembled on December 15, 2026.

## Credits and reuse

- Streets, buildings, water and parks are adapted from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), using [Overpass](https://overpass-api.de/) with a source timestamp of 2026-12-15 21:58:39 UTC. The derived vector database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Retain these credits and share derivatives of this database under the same license.
- Additional heights come from Microsoft ML Buildings via the [Overture Maps Foundation](https://docs.overturemaps.org/attribution/) [buildings release 2026-11-18.0](https://docs.overturemaps.org/examples/overture-tiles/), under ODbL 1.0. The processing script matches Microsoft height estimates to OSM footprints by OSM way ID. It does not use nearest-neighbor matching.
- Bare-earth elevation comes from the U.S. Geological Survey [3D Elevation Program](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). This is a separate [public-domain](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) terrain grid.

## What the numbers mean

The origin is 32.0785° N, 81.0912° W. The local coordinates are metres east and south using a tangent-plane approximation of 94,412.51 m per degree of longitude and 110,888.16 m per degree of latitude. Bounds are −2,400 to +2,400 m east and −2,000 to +2,400 m south.

- There are 8,628 clipped footprint polygons. Adjacent structures, outbuildings and parts counted separately can affect totals. These polygons cannot establish occupancy, building elevations above grade, damage, replacement costs or the number of households. Of the heights, 594 come from OSM height tags or a rendering assumption of 3.5 m per floor. One implausible 23-storey tag was excluded by a cap of 18 storeys. Another 5,238 use Microsoft estimates. The remaining 2,796 have a zero sentinel so that the renderer can supply illustrative heights.
- There are 2,508 road lines, 505 walking or cycling lines, 52 park polygons and 46 water polygons. Each road retains its clipped vertices, OSM road class, name, one-way and bridge flags. Selected mapped access restrictions and parking or driveway aisles are filtered out. Direction flags do not encode turn restrictions, traffic or emergency contraflow. Map data can be incomplete. The two river channels are grouped separately from the 44 other water polygons, including ponds and canal segments. This grouping is a simulation assumption, not a survey of tidal connections.
- Footprints and other polygon exteriors are simplified with a 0.6 m tolerance, rounded to 0.1 m, and omit courtyards. Road and path vertices are rounded to 0.1 m. Display precision does not establish survey accuracy.
- The 241 × 221 elevation samples are spaced 20 m apart, bilinearly resampled by the federal image service and rounded to 0.01 m. The northwestern corner is the first sample. Rows proceed south. The source can smooth small features such as levees, drainage swales and curbs. Values over water do not measure river depth. Do not combine these values directly with tidal gauge datums without a verified vertical transformation. The grid does not include a surveyed stormwater network.

## Rebuilding the extract

In a Python environment with curl installed, run the following from this folder. The first two scripts need internet access and cache downloaded inputs under `raw/`. The OSM and elevation services change over time. A fresh download will not necessarily reproduce the snapshot.

```sh
python3 -m pip install -r requirements.txt
python3 fetch.py
python3 heights.py
python3 prepare.py --heights
```

The output is `savannah-height.json`. To omit optional Microsoft estimates, skip `heights.py` and run `python3 prepare.py` for `savannah.json`. The Overture script uses byte ranges from a fixed release for nine tiles and never requests the entire archive. If that release is retired, verify the replacement schema, licensing and attribution before refreshing.

## Aerial layer

The six JPEG tiles in `data/` are USDA National Agriculture Imagery Program imagery, Georgia flight of July 26, 2025. [Microsoft Planetary Computer collection](https://planetarycomputer.microsoft.com/dataset/naip) items `ga_m_3208164_nw_17_030_20250726` and `ga_m_3208164_sw_17_030_20250726` supply the RGB bands. The public data API returned local crops resampled for on-screen display. Run `python3 aerial.py` from the application root to request them again. The browser draws stylized roads, materials and tree cover on top. The imagery is independent of the modeled flood and alone cannot date the storm or establish a flood line.

The distributed vector and elevation file is `data/city.json`. It is the combined output from `savannah-height.json`. Copy a rebuilt file there to update the map, then check extent, labels, tests and landmark alignment before rebuilding the HTML.
