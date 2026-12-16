# A fictional transport drill

Use this exercise to ask whether staffing a shuttle, starting earlier or protecting a street helps a group stay connected. No participants, vehicle assignments, departure instructions or pickup locations correspond to real people or agency operations. For actual emergencies, follow [Chatham Emergency Management Agency](https://www.chathamemergency.org/) and local officials.

Choose **Community → Evacuation drill**, select the focus, set a start hour and choose up to four shuttles. Press **Watch plan departures**. Blue cars and yellow shuttles animate the trips that find a connection in the plan. The comparison table includes both the baseline and plan.

## How to read the results

**Reach map edge** counts fictional people whose vehicle finds a modeled path to the map boundary during its assigned wave. Reaching an edge says nothing about the conditions beyond it. **No seat** counts participants without a seat. **Road cutoff** counts participants assigned a vehicle whose road path fails, including any gaps in the modeled network. These three totals sum to the number of participants. The totals summarize the entire drill, independent of the vehicle animation’s current point in time.

**Displacement proxy** is a separate game proxy for possible temporary housing demand. It counts participants whose synthetic origin reaches 15 cm of modeled surface water above the entry adjustment at any hourly snapshot during the 24-hour scenario. A participant can leave in the first wave and still need temporary housing. The total does not measure housing damage, real displacement, mortality or the time until someone can return. Do not add this total to the transport categories.

## Workshop rules

1. The exercise creates 40 parties of three at map tokens drawn from the nearest 120 land footprints within 450 m of the selected point. Even ranks span the distance-sorted pool. A small pool repeats tokens. No eligible footprints produces an empty drill. A footprint supplies a geographic point only. A building can be a business, outbuilding or other non-residential space.
2. Three of each five parties bring cars. This gives 24 cars with 72 participants. The remaining 48 participants are divided into four groups by direction around the selected point. Each shuttle serves one fixed group of 12 at its average location. Up to four shuttles can participate. These invented values are the same across communities. No historic lending grade, income estimate or real household record assigns a party, seat or departure.
3. Across three consecutive one-hour waves, eight cars start per wave. The first three shuttles go in consecutive waves and the fourth joins the first wave. Everyone is assumed to reach their assigned vehicle. The exercise skips walking and the distance to the nearest road. There is no reassignment or later retry after a failed wave.
4. The starting point projects onto the nearest mapped non-bridge road. A reverse, distance-weighted graph search respects one-way links and tests the entire starting link. Each traversed link must remain below the game's closure threshold at both bounding hourly snapshots for that wave. Between-hour conditions are unknown. Pre-identified bridge decks remain unassessed as described in [the graph notes](network.md).
5. Successful trips animate on mapped polylines. Animation lasts 0.66 game hours per trip, with staggered starts. The clock is stylized. The drill does not estimate travel time, traffic queues, walking access, passenger loading, contraflow, destination capacity or shelter availability. Unknown map connectivity, clipped streets and the nearest-road assumption can affect the result.

## Use in a workshop

Try the same start hour with two and four shuttles. If fewer people lack seats but more face a road cutoff, ask which connection fails. Then keep the group fixed and vary the start hour and infrastructure plan. Check whether a raised entry reduces the housing proxy while roads remain cut. Ask residents which gathering points, mobility needs and dependencies are missing. Keep actual pickup details and household information off this public game map.

A future analysis would need agreed local demand ranges and accessible transport assumptions, a road network extending to verified destinations, bridge and closure records, dispatch constraints, time-varying traffic modeling and independent validation. A casualty counter would need a separate defensible life-safety method. These exercise counts cannot provide one.

## Implementation and checks

`src/drill.js` exports `drill(grid, run, buildingCenters, anchor, {hour,buses})`. Inputs are clamped to whole start hours 0 through 20 and zero through four shuttles. Reuse the same grid, center list, anchor and options on the baseline and the plan. The transport assignment depends only on those fixed locations and options. Each call returns the five numeric totals and a list of trips, each containing a shuttle flag, party count, start and end storm hours and a polyline of local [x,z] coordinates.

Run `node drill.test.mjs` to check both maps, directionality, dry connectivity at the test points, closure timing, capacity, participant conservation, repeatability and entry adjustment.
