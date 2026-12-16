# How Tideway calculates impacts

Two plans receive the same rainfall and coastal water levels. Only the player’s projects differ. **All project rates, dimensions, costs and impact thresholds are workshop assumptions.** Neither study area has been calibrated against local water depths or engineering designs. Use the results to identify questions for residents and engineers. They cannot support evacuation decisions, insurance estimates or construction.

## Four ways to make a storm

- **Synthetic storms.** Coastal storm opens at hour 14. Rewind to begin with dry land. Cloudburst, king tide and major hurricane also combine two rainfall pulses with a 12.42-hour tide of 1.17 m amplitude and a smooth surge pulse. The high tide shift moves the tide relative to the rain. Setting surge to zero leaves the tide in place. Raising sea level is a sensitivity test without an assigned future date.
- **2- through 1,000-year rainfall.** The model rescales a centered storm, the Debby mean or a single run, or a nonzero imported profile to a local [NOAA Atlas 14 depth](weather/FREQUENCY.md). The annual chance applies to the central estimate of point rainfall over 24 hours under historical conditions. Testing a confidence limit or changing the rainfall scale changes the amount. The tide and surge are synthetic. No return period is assigned to the resulting flood.
- **Debby.** Four [WeatherNext 2 Mini](https://huggingface.co/weathernext-community/weathernext2-mini) runs use historical ERA5 fields. A separate [NOAA Fort Pulaski record](https://tidesandcurrents.noaa.gov/stationhome.html?id=8670870) supplies observed total water level, including weather and tide. The solver interpolates between six-minute readings. It adds no extra tide or surge. A sea-level offset shifts the entire record. The gauge uses NAVD88. Neither agreement with the local terrain datum nor the transfer of levels and timing to either map has been verified.
- **Imported weather.** A [weather file](README.md#weather-file-format) supplies 24 hourly rain increments. The player sets the synthetic coastal conditions separately. Imported WeatherNext 3 data follow this same path. A saved plan stores the map, settings, actions and local notes. Loading it recalculates impacts.

## Water on the ground

Downtown Savannah and Pin Point each cover 4.8 by 4.4 km. Each map has a 241 by 221 grid of USGS terrain samples spaced 20 m apart. All land receives the same hourly rain. Every five minutes 88% of the rain reaches the surface. Projects can intercept or return water. The solver deducts up to 0.9 mm/h of background loss plus drainage and powered removal, limited by available water. At full maintenance normal drains remove up to 9 mm/h. High coastal water reduces the drain rate to as little as 4% of capacity.

Water moves north, south, east or west. The driving difference is the higher water surface minus the highest of the lower surface and the two ground or barrier crests. A positive difference transfers 22% of that difference as depth, limited to 24.5% of the donor’s depth per side. Changes apply simultaneously. Tidal cells impose one external water level and can supply up to 130 mm per side per step. Ponds and the map edge are closed to flow. Diagnostic runs at shorter steps scale the transfer coefficient and coastal cap in proportion to elapsed time.

The grid smooths curbs, ditches and road crowns. Buildings do not obstruct water. Dry initialization can introduce an artificial adjustment. Closed edges can trap water. The model lacks surveyed outfalls, pipe backflow, groundwater, upstream river flow and two-dimensional momentum. The Pin Point tidal mask does not represent tidal lag between creeks. Animated water, sound and rain are visual and audio cues.

## Where did the water go?

Open **View breakdown → Water balance** for the plan’s cubic meters across the day. Add gross rain and incoming coastal water. Subtract the initial 12% loss, drainage including background loss, mechanical removal, outgoing coastal water, remaining project storage and final surface water. The difference is the residual. The solver counts actual removals and gives every land sample 400 m², including edge samples. A small residual checks arithmetic. It cannot confirm where water went in the real world.

## The 13 build options

| Project | Credits | Effect in the game |
|---|---:|---|
| Improve drains | 1 | Raise local ditch and inlet capacity to as much as 18 mm/h within 115 m. High water still slows removal. |
| Rain gardens | 2 | Capture up to 52 mm within 90 m. Hold it for the day. |
| Detention park | 4 | Store up to 190 mm within 110 m, then release slowly. |
| Stormwater pump | 4 | Remove up to 42 mm/h within 145 m with power. The game skips downstream discharge. |
| Raise road | 3 | Snap to a road. Lift samples by 0.61 m along a straight strip about 270 m long. The 23 m half-width can catch nearby crossings. Water passes underneath. |
| Flood barrier | 3 | Add 1.22 m to flow crests along a rotatable strip about 280 m long. The grid can widen or break a barrier. Check nearby depths and overtopping. |
| Elevate buildings | 3 | Raise entry thresholds by 0.915 m within 85 m. Outdoor water and road access remain unchanged. |
| Rain barrel network | 1 | Capture up to 18 mm within 86 m. No emptying during the day. |
| Floodable plaza | 3 | Store up to 140 mm within 75 m, then release slowly. |
| Pump microgrid | 2 | Preserve up to 70% of overlapping pump capacity within 170 m during a blackout. Other electrical tools receive no backup. |
| Amphibious block | 5 | Apply a fixed 1.5 m entry adjustment within 115 m. Floating mechanics and utilities are omitted. |
| Drain drones | 3 | Remove up to 22 mm/h within 140 m during the six wettest hours, assuming perfect timing and available grid power. |
| Sponge street vault | 4 | Store up to 230 mm within 122 m, then release slowly. Requires grid power. |

Circular drainage, pumping, backup and storage effects taper near the edge. Radii are approximate because the solver selects grid samples. Overlapping entries, road lifts and repeated projects of one type take the largest effect per cell. Gardens and barrels share one capture limit. Detention parks, plazas and powered vaults share a second limit. Each group takes the largest applicable capacity, with a separate intake rate up to 65 mm/h. Capture acts first. Detention takes water through hour 16 and returns up to 6 mm/h to the surface afterward. The 12 credits do not price land, displacement, construction, power or maintenance.

## Reading each score

**Hourly results.** The model saves hours 0 through 24. A building counts when depth at the nearest grid cell to its footprint’s average outline vertex reaches 0.15 m above its entry adjustment, about 6 inches. Impacts counts each exposed footprint once. The peak map combines different hours. Small structures and nonresidential buildings count. A center falling on a water cell has no modeled land exposure. A pin cannot establish what happened at an address.

**Road access.** A road link is interrupted at 0.20 m, about 8 inches after the lift. Tagged bridges bypass the deck test. An isolated point had a directed dry-weather path to a map edge and loses it. There are 3,528 initially connected interior points downtown and 178 on the Pin Point map. Check [the network rules](network.md) and the separate [fictional transport drill](DRILL.md). Neither an open link nor a path to an edge establishes safe travel.

**Challenge.** Spare at least five baseline exposures with zero new exposures and no increase in peak isolation. The challenge and main comparison use hourly snapshots. Even when a plan succeeds, check where outdoor peak water rises by more than one inch.

**Between hours.** Short peaks can fall between snapshots. The breakdown also counts buildings exposed at any five-minute step. Community comparisons use that finer interval. Click a ground cell for the first step over the entry threshold and the sum of all exposed intervals, including separate flood pulses. The timer advances continuously during playback, while impact totals and road status update on the hour. The redlining and income groups can overlap. An individual footprint can appear in both rows. Neither community layer changes the water, budget or assignments.

**Stress test.** Compare the original baseline, current plan and the same plan under grid failure, zero normal drainage upkeep or both. Improved drains still work. The separate Bridges test keeps the water unchanged and removes every tagged bridge link from the graph. The downtown window has 55 bridge links, Pin Point has two. A bridge can be represented by several links. Within 300 m, a building exposed for two hours contributes two building-hours. Two exposed buildings for one hour each do too. Exposure uses five-minute steps. Isolation uses hourly road samples. Road hours cut counts blocked hourly samples on the nearest link, and longest cut counts its longest consecutive run. The nearest link may be on another block or an unassessed bridge. A small change can mean service was already lost.

## Campaign neighborhoods

The [campaign](CAMPAIGN.md) adds fictional civic and transport rules to the same solver. The six characters, their work, the illustrated lots, grant eligibility, pickup requests and clocks are invented for play. A 3D site does not imply land availability or approval.

A rain park replaces the local garden’s capacity with 90 mm and later 115 mm. These values are game parameters. The 90 m radius and taper are unchanged. The reported volume sums actual water captured in those cells, multiplied by cell area. The three catchments on each map do not overlap. The small visible park represents a block investment. The market and bus stop do not change runoff.

Each block gets two months of repairs if it has any wet buildings, then one month per five wet buildings (up to eight), one per four hours cut and one per wet added entry (up to six). Partial groups round up. A rebuilding grant removes up to six months and raises entrances for subsequent storms. Repairs finish between rounds. This clock does not estimate real recovery or displacement.

An evacuation call offers one extra vehicle. Each three-floor addition contributes one flexible request. A late coach cannot serve urgent riders. The route must be open on the directed road graph at both ends of its hour. The animation compresses the trip into that interval. Reaching the map edge has no bearing on actual evacuation safety or shelter availability. Bus decisions are scored separately from building, road and entry goals.

## How this build differs from the earlier review

The [pre-revision audit](HYDROLOGY.md) tested the original downtown solver. This version separates capture from detention, scales transfer for shorter test steps, tracks water balance and five-minute exposures, and tests local service failures. The original audit numbers remain historical diagnostics. Surveyed connections, pump receiving waters, subhourly road checks and independent validation remain outstanding.
