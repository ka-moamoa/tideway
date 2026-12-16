# Debby rainfall sensitivity in downtown Savannah

The four WeatherNext 2 Mini runs produced **9 to 529 exposed buildings** in the same flood model. Feeding the model their average rainfall produced **38**. The spread matters because water must pass a depth threshold to count as an exposure or block a road. To compare plans, test each one under multiple rainfall sequences.

| Rainfall input | 24-hour rain (in) | Buildings exposed | Peak road links cut | Peak isolated junctions |
|---|---:|---:|---:|---:|
| Run 1 | 7.15 | 529 | 882 | 587 |
| Run 2 | 5.01 | 9 | 9 | 12 |
| Run 3 | 5.36 | 16 | 35 | 21 |
| Run 4 | 6.53 | 65 | 136 | 61 |
| Mean rainfall of all four runs | 6.01 | 38 | 83 | 46 |
| Mean rainfall scaled to 142% | 8.54 | 568 | 879 | 596 |

All six simulations use the same [NOAA Fort Pulaski water levels](https://tidesandcurrents.noaa.gov/stationhome.html?id=8670870) from 8 a.m. EDT August 5 to 8 a.m. EDT August 6, 2024. The gauge provides a downstream boundary. Three of its 241 verified samples carry an inferred-value flag. Each run uses 65% drainage condition, no sea-level offset, power available and no added projects. Each six-hour rainfall amount is spread evenly across the interval.

A building counts once if its center reaches 0.15 m of modeled depth in any hourly snapshot. A road link counts as cut if a sampled point reaches 0.20 m. An isolated junction or road end loses its dry-weather path to the map edge. The two peak counts are hourly maxima that can occur at different times. The map covers 8,628 buildings and 3,528 initially connected interior road points. Bridges remain in the network with unassessed deck elevations.

The 142% test approximates the [Savannah airport total of 8.52 inches](https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SAV&data=p01i&data=metar&year1=2024&month1=8&day1=5&hour1=12&year2=2024&month2=8&day2=6&hour2=12&tz=Etc%2FUTC&format=onlycomma&latlon=no&elev=no&missing=M&trace=T&direct=no&report_type=3) over a day ending seven minutes earlier. It retains the timing of the modeled mean. The airport measures one point, while the model samples a 1° regional grid. This experiment illustrates sensitivity to rainfall amount and timing. The counts are hypothetical and cannot establish damage, safe routes or flood probabilities.
