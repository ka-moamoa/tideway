# Offline address pins

The pins support navigation inside Tideway’s 4.8 × 4.4 km downtown study area. A search runs on the device. The index contains public property addresses from the [2025 Parcel Digest](https://pub.sagis.org/arcgis/rest/services/OpenData/Parcels/FeatureServer/27). Credit the [Savannah Area Geographic Information System and Chatham County Board of Assessors](https://pub.sagis.org/arcgis/rest/services/OpenData/Parcels/FeatureServer) (SAGIS, BOA) when sharing this extract. [OpenAddresses’ Chatham County source definition](https://github.com/openaddresses/openaddresses/blob/master/sources/us/ga/chatham.json) identifies the same open parcel service.

The snapshot built on December 15, 2026 queried 10,797 parcels intersecting the map before filtering. It includes 8,589 distinct street labels with a centroid inside the map. The builder standardizes common direction and street suffix variants. It uses the open parcel layer only and excludes the separate county Master Address Database.

## What a match means

Each pin approximates the center of a tax parcel. The spot may land in a courtyard, parking lot or open space. Several buildings or businesses can share a parcel. A street number may differ from the public entrance or postal address. Individual units, some addresses on the same parcel, recent changes and locations outside the map may be missing. Try a nearby street, landmark or square if a search misses.

As a rough geographic check, 543 matching address labels on OpenStreetMap geometries in the map extract gave a median separation of 5.8 m between the parcel pin and mean vertex position. Five matches differed by more than 100 m. This cross-check includes differences between property and building locations as well as potential source errors. It does not measure accuracy against surveyed locations.

Use a pin to move the camera. Flood depths are modeled on a 20 m grid. A pin cannot establish conditions inside a building, accessibility or a safe route.

## Rebuild

Run `python3 geo/addresses.py` from the app directory with Python 3.9 or higher, curl and an internet connection. Then run `npm run build`. The game uses the included snapshot offline.

The builder requests only the parcel identifier used for paging, property street number, directional prefixes and suffixes, street name, street type and a WGS 84 parcel centroid. It omits owners, mailing information, values and unit identifiers. It rejects missing or malformed numbers and drops centroids beyond the map. For repeated labels it chooses the actual centroid nearest the component-wise median. The output `data/addresses.json` stores one row per address as `[label, x, z]`, rounded to whole metres east and south of the origin in [the map projection](DATA.md). Rounding is for storage. It does not imply metre-level accuracy.
