# What does “lost access” mean?

Can a vehicle still follow a chain of modeled streets to the edge of the study area? A dry street can lose access if its only connection floods. A flooded link can cause no isolation at all when a detour exists.

The model splits road lines at shared vertices and uses the supplied one-way flags. It includes service roads. It treats crossings with no shared vertex as separate levels. Each end, including a dead end, counts as a network node. Before each storm, the model finds which interior nodes can reach the perimeter on dry roads. The perimeter itself and already disconnected nodes stay out of the count.

For each hourly snapshot the model checks the water depth every four meters or less along a road and at every bend. Several samples can share the same 20-meter grid cell. When any sampled depth after subtracting the road lift reaches **20 cm**, the model flags that whole link. This is a game assumption. Bridge decks lack measured heights, so the model skips the depth test on tagged bridges. Connecting roads still count.

Starting at the perimeter, a reverse search follows the remaining road links against permitted travel directions. This finds every interior node from which a vehicle could reach any edge. The number that could do so when dry and cannot do so now is the lost access count. A road being raised in one cell can remain cut elsewhere along its length.

**This is a connectivity experiment.** A map edge may lead to another flooded street. Counts describe junctions and road ends. A separate [fictional drill](DRILL.md) explores transport capacity and timing. The road graph omits turn restrictions, congestion, actual transit schedules, walk access, changing traffic controls, bridge clearance, current speed and damage to pavement. In an emergency, use [Chatham County guidance](https://www.chathamemergency.org/PrepareNow/EvacuationResources) and [never cross floodwater](https://www.weather.gov/tsa/hydro_tadd).

## Reproduce the checks

Run `node network.test.mjs` from the project directory. Pass a Savannah JSON file as the first argument if it lives outside `data/city.json`. Tests cover one-way roads, detours, shared vertices, disconnected streets, blocked interiors, road lifting, bridge handling, nearest-point placement and independent playback frames. The optional Savannah check uses an artificial pattern of wet cells to exercise the graph. It measures computational performance only.
