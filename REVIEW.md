# Flood model decisions for Tideway

**Keep the five-minute calculation for community workshops.** The revised model's aggregate exposure and access results changed little at smaller steps in the default coastal scenario. This supports using the quicker calculation for exploration. It gives no measure of real flood accuracy at an individual address.

## What changed after the research review

- **Catch short exposures.** The hourly downtown map missed one footprint and up to 6 cm of peak water at one grid sample in the original test. The breakdown now reports both hourly and five-minute exposure counts. Click a block for its first threshold crossing and total time over the entry threshold. The displayed exposure count still matches the hourly map and the original teaser.
- **Keep time consistent.** Surface exchange and coastal inflow now scale with the calculation interval. Previously, simply halving the step reduced peak downtown isolation from 1,300 to 1,101. With scaling, the result at the shorter interval is 1,296.
- **Track where water goes.** Rain gardens hold captured water separately from detention storage. A timed release can no longer empty a rain garden. Open View breakdown for the volume ledger. All six runs below closed within two parts per million of rainfall plus incoming coastal water. Conservation can reveal arithmetic errors. It cannot verify storm inputs, elevations or drainage rates.
- **Test service loss directly.** Check new exposure, building-hours, road interruption and initial connectivity. Run a separate outage, maintenance failure, combined failure or bridge closure. This lets participants see why an intervention might fail instead of relying on an opaque combined score.

## Results with the revised solver

Both maps use the hypothetical coastal scenario, 206 mm of rain over 24 hours, 65% drainage upkeep and a 2.65 m surge. There are no projects. Building counts use the 15 cm entry threshold and include all internal steps. Peak isolation is the largest simultaneous number of previously connected junctions that lose their path to a map edge at hourly samples. The last column repeats the calculation with all tagged bridge links closed. That is an intentionally severe stress test.

| Window | Minutes per step | Footprints exposed | Peak isolated | Peak isolated with bridges closed |
|---|---:|---:|---:|---:|
| Downtown | 5 | 1,318 | 1,300 | 1,397 |
| Downtown | 2.5 | 1,317 | 1,296 | 1,393 |
| Downtown | 1.25 | 1,315 | 1,296 | 1,393 |
| Pin Point | 5 | 268 | 138 | 141 |
| Pin Point | 2.5 | 268 | 138 | 141 |
| Pin Point | 1.25 | 268 | 138 | 141 |

The two study windows differ in size of road inventory and completeness. Downtown, 130 interior network points already lack a mapped path to the boundary in dry conditions. None do in the Pin Point extract. These points are excluded from new isolation. A missing road connection may be a mapping error. Neither a map boundary nor a dry segment establishes a safe destination.

## What to fund next

**First, check one crossing in each study area with residents and public works staff.** Record the ditch or creek connections, culvert dimensions, road crown, inlet elevations, tide reference and actual maintenance condition. A 20 m grid can close a real flow path or create a false one. [Savannah's stormwater plans](https://www.savannahga.gov/3068/Stormwater-Plans) provide a starting inventory. Confirm jurisdiction and assets separately in Pin Point.

**Next, test the model against observations.** [Chatham's Smart Sea Level Sensors team](https://sealevelsensors.org/faq/) describes substantial local variation in water level and timing. Align heights to one datum, compare local gauges against Fort Pulaski, and test different boundary timing at each site. Hold out complete storms for evaluation. Report the error in onset, depth, duration and road closure times, including false alarms at documented dry locations.

**Then decide on the solver.** If local timing and flow paths remain poor, compare the current calculation with an independently validated hydraulic model of that catchment. A higher-resolution animation alone cannot fix missing culverts or an incorrect tidal boundary. For emergency planning, add verified destinations, bridge conditions, travel demand and accessible pickup options before interpreting evacuation outcomes.

## Reproduce the checks

In the source archive run `node audit/current.mjs` from the Tideway folder. The reference output is `audit/current.csv`. To reproduce the earlier downtown audit, change to `audit` and run `node previous.mjs`. That script instruments an archived copy of the earlier solver. It leaves the playable model unchanged.
