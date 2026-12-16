# Start with a place that matters

Ask each person to name one trip that flooding can interrupt. Choose an address or landmark with **Search**. Open **Community** to bring that location into the exercise. On a smaller screen, choose the two-person icon. **Switch to Pin Point** opens a separate map. Save a plan before switching. The browser tries to keep a temporary draft for each map in the current tab.

## Start with a challenge or a blank plan

For a short game, choose **Missions** beside **Flyover**. The [four mission briefs](MISSIONS.md) give the budgets, goals and hints. Invite one person to select the upgrades and another to predict which streets will still be cut. After scoring, swap roles and change a single decision. The free-build plan stays separate.

For an open discussion, choose **Build plan → Find exposed block**. The camera looks for exposed building footprints within 80 m of a possible viewpoint. It uses the current plan’s hourly results and favors clusters away from the edge. It can miss brief flooding or a service that matters to residents. Choose another location if a community priority lies elsewhere.

After placing a project, read the feedback. A message about nearby buildings compares the whole plan against the unbuilt case around the most recent project. Undo that project to check its contribution. An elevated entry can reduce exposure while streets stay flooded. If the count stays the same, check whether peak depth, hours of exposure or road access changed.

## A ten-minute round

1. **Choose a priority.** Start at The Harambee House, Yamacraw Village, or the Pin Point Heritage Museum. Mark a different focus by tapping the map with Community open. Record an anonymous observation. What is missing from the road map? What usually floods first?
2. **Keep the rainfall fixed.** Select the storm name. Start with 10-year rainfall and try a second timing pattern at the same total. For a design comparison, agree on one run, including the tide and power settings. The frequency applies to point rainfall alone.
3. **Build and compare.** Try a drainage upgrade, then a project that can hold water. Use Compare to move through the same storm on both sides. Click land for the first exposure time and total minutes above the assumed entry threshold. A clock reading is elapsed scenario time. The displayed depths, road status and counts use hourly samples. The first exposure and duration use five-minute steps.
4. **Break the plan.** Open Community and run a Stress test. Try No power and then Bridges. The latter takes every mapped bridge link out of service at once, including during dry hours. It measures dependence on those connections. A link is one segment of a road, and a bridge can have several segments. Check the initial number of junctions already lacking a dry path. A zero increase can also mean service had already failed.
5. **Listen to the people left out.** Check where new exposures appear, including in historically redlined areas and areas with a high share of low- or moderate-income residents. In the evacuation drill, compare earlier departures with more shuttle seats. Ask what pickup points, mobility needs and destinations the exercise missed. Save the plan and note. A downloaded file contains the selected place, observations, storm inputs and results.

## Roll 30 years of weather

Open storm settings and choose a rainfall frequency. Both study areas offer [NOAA Atlas 14 estimates](weather/FREQUENCY.md) for 2, 5, 10, 25, 50, 100, 200, 500 and 1,000 years. Start with the central estimate of 100-year rainfall. It has a 1% chance in any one year of being reached or exceeded at the selected point under the fitted historical conditions.

Open **Explore the odds**. Each tile is a year. The upper strip uses the historical chance. The lower strip uses **1×**, **2×** or **4×** that chance, capped at 100%. The strips share the same random draws so you can see what changes when only the rate changes. Choose **Roll again** to play another pair.

For 100-year rainfall, the chance of reaching the amount at least once in 30 years is about **26%** at 1×, **45.5%** at 2× and **70.6%** at 4×. A roll can still show no lit tiles. Ask the group why two rolls can look alike even when the chances differ.

The calculation assumes independent years and a constant annual chance within each strip. It subtracts the chance of 30 consecutive misses from 100%. These multipliers are hypothetical. They leave rainfall intensity, tide and the simulated storm unchanged. They supply no climate projection or probability of flooding a particular building.

## What the water is showing

Moving surface patterns on flooded streets follow the direction of net transfers between neighboring model cells over the sampled hour. Two overlapping texture animations carry the ripples and then reset without a visible jump. The timing and foam are illustrative. You cannot infer current speed, travel safety or an exact flood front from the animation. Water height between stored frames changes smoothly for viewing. A ship wake, rain rings, choppy river surface and wind texture add context without moving water in the flood calculations.

The rendering approach draws on [Alex Vlachos’s flow-map technique](https://cdn.akamai.steamstatic.com/apps/valve/2010/siggraph2010_vlachos_waterflow.pdf) and [GPU Gems on combining waves at different scales](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models). A small, filtered wave texture supplies surface slopes at several scales. A lower-resolution reflected view switches between river level and an approximate inland plane. It can miss or distort reflections where street elevations differ. Detailed mode also adds moving cloud cover and glints. Lightweight omits the mirrored view and reduces shading cost. Both modes use the same wet cells and road graph.

For a familiar skyline, look for the clocks and gold dome of [Savannah City Hall](https://www.savannahga.gov/3803/City-Hall-Restoration), the cathedral's twin belfries and rose window, Forsyth Park's fountain and the lamps along River Street. The added architecture is illustrative. Building and exposure calculations use the mapped footprints.

## Host a comfortable session

- Sound starts muted. The speaker beside Flyover enables synthesized wind, rain, coastal water, drainage, pumps and thunder. Adjust the volume under **Graphics and effects**. A storm can still be heard with rain streaks hidden. Sound does not indicate a real warning.
- Switch off **Lightning glow** for a flash-free session. The glow starts off when the browser requests reduced motion. Pause and move the storm slider to advance by whole hours.
- Detailed mode adds graphics work, particularly during comparison. Automatic can lower resolution and disable reflections if frame times stay high. In a local Chrome test on an Apple M5 at 1512 × 944, both the river and split Chatham Square views reached 60 animation frames per second in Detailed mode. These were short, stationary-camera samples. They do not establish performance on phones, older GPUs or during loading.
- Use the historical lending map for noncommercial workshops under the [Mapping Inequality attribution and license](https://dsl.richmond.edu/panorama/redlining/data). Review the terms before wider distribution or a commercial release. No lending grade or estimated income changes any flood or evacuation calculation.

## The next model investment

Prioritize a small, measurable validation area around a community-selected crossing. Verify ditch and culvert connections, the tide datum and the lag between local gauges and Fort Pulaski. Compare model onset, peak, duration and road closure times with both wet and dry reports. Keep a separate storm for testing. The numerical checks in the [earlier audit](HYDROLOGY.md) cover accounting and sensitivity. Field observations are still needed to judge accuracy.
