# Rainfall frequency experiments

Open a study area. Select the storm name and choose a rainfall frequency. Start with a 2-year event, then try 10, 50 and 100 years. Reserve the rarest amounts for stress tests. Pick a **Rain timing** profile, leave **Depth to test** on **Central estimate** and keep **Rainfall scale** at 100% for the first run. Hold drainage, sea level and high-tide timing fixed while comparing plans. Then vary one condition, such as a clogged ditch or a power outage. Discuss which services fail first and whether the same investment still helps.

| Rain scenario | Chance in any one year at the point | Downtown Savannah, in | Pin Point, in |
|---|---:|---:|---:|
| 2-year | 50% | 4.13 (3.54–4.87) | 4.24 (3.48–5.17) |
| 5-year | 20% | 5.53 (4.71–6.53) | 5.76 (4.72–7.03) |
| 10-year | 10% | 6.71 (5.68–7.96) | 7.04 (5.73–8.63) |
| 25-year | 4% | 8.45 (6.94–10.5) | 8.90 (7.09–11.4) |
| 50-year | 2% | 9.88 (7.90–12.4) | 10.4 (8.12–13.6) |
| 100-year | 1% | 11.4 (8.78–14.7) | 12.1 (9.10–16.1) |
| 200-year | 0.5% | 13.1 (9.60–17.3) | 13.9 (10.0–18.9) |
| 500-year | 0.2% | 15.4 (10.8–21.0) | 16.4 (11.4–22.9) |
| 1,000-year | 0.1% | 17.3 (11.8–23.7) | 18.4 (12.5–26.0) |

The numbers in parentheses are NOAA's 90% confidence limits on the estimated rainfall depth. Individual storms can exceed them. A 50-year rain can happen twice in the same decade. The 2% chance describes at least one exceedance of this 24-hour depth at one location in a year under the fitted historical conditions. It does not describe water depth in a home, a road closure or the combined probability of heavy rain and surge. See the [NOAA glossary](https://www.weather.gov/owp/hdsc_glossary).

The rarest estimates carry wide intervals. For Pin Point, the 1,000-year central estimate is 18.4 inches. Its limits span 12.5 to 26.0 inches. Replay one plan at both limits and see whether the same road loses access. The limits describe uncertainty in the fitted depth. They do not assign separate return periods to the low and high experiments. A rainfall depth estimated for a rare event does not require that event to have appeared in the local record.

## Reproduce the estimates

The game uses NOAA Atlas 14, Southeast Volume 9, Version 2. On the [Precipitation Frequency Data Server](https://hdsc.nws.noaa.gov/pfds/pfds_map_cont.html?bkmrk=ga) select **Annual maximum**, depth, English units, and enter the point. Read all nine columns on the 24-hour row, from 1/2 through 1/1000. The server defaults to a different series, partial duration, whose average intervals between events give different estimates.

Direct NOAA responses used on December 15, 2026 are [downtown Savannah](https://hdsc.nws.noaa.gov/cgi-bin/hdsc/new/cgi_readH5.py?lat=32.0785&lon=-81.0912&type=pf&data=depth&units=english&series=ams) and [Pin Point](https://hdsc.nws.noaa.gov/cgi-bin/hdsc/new/cgi_readH5.py?lat=31.9560&lon=-81.0902&type=pf&data=depth&units=english&series=ams). Both report `se_ams.h5`. The 24-hour depths come from zero-based row 9 of `quantiles`, `lower` and `upper`. The [NOAA table headers](https://hdsc.nws.noaa.gov/pfds/code/code_gen_16.js) order the annual maxima columns by 2, 5, 10, 25, 50, 100, 200, 500 and 1,000 years. The bundled `data/frequency.json` preserves inch values and annual exceedance probabilities as fractions.

The source archive contains both original NOAA responses under `weather/atlas14/`. Run `python3 weather/check_frequency.py` from the source root to compare their coordinates, units, edition, depths, confidence limits and probabilities to the game table offline. Add `--emit` to print a rebuilt table. Run `node extension.test.mjs` to check hourly rain totals for all sites, periods, limits and timing profiles.

Applying each center's point value uniformly to its map is a workshop approximation. A catchment-scale design needs appropriate spatial rainfall, locally approved temporal distributions and hydrologic review.

## Separate the amount of rain from when it falls

Use a complete, nonnegative hourly rainfall pattern with a positive sum. For each of the 24 hours, divide that hour’s rain by the day’s total, then multiply the share by the selected depth in inches times 25.4. Verify that the new increments add to the target millimeters. The pattern determines the hour of the largest burst. A daily total alone cannot specify drainage overload or the severity of subhourly rainfall. Alternative patterns can come from [NOAA regional temporal distributions](https://hdsc.nws.noaa.gov/pfds/pfds_temporal.html), local gauges or individual forecast trajectories.

The included Debby WeatherNext 2 Mini example has only four modeled six-hour amounts per run, each divided evenly across six hours. Its within-block timing is artificial. A burst near high tide can have different effects from a burst near low tide. For an added surge, future sea level or changed rainfall multiplier, describe the result as a compound or sensitivity test. A changed rain total no longer has the table's annual probability. Current frequency estimates alone cannot assign future climate probabilities.

## Using WeatherNext 3

[Google's model documentation](https://developers.google.com/weathernext/guides/models) and [release notes](https://developers.google.com/weathernext/release-notes) describe hourly precipitation on a 0.1° grid and 64 ensemble members. Short forecast archives cannot independently establish rare rainfall thresholds. Use NOAA for the local reference depth and several intact forecast members for timing. Normalize each member separately before comparing impacts. A mean smooths bursts and a series of independent hourly percentiles need not be a physically consistent storm.

For a historical initialization, select 24 consecutive hourly increments at the nearest grid cell. Convert total_precipitation_1hr from meters to millimeters by multiplying by 1,000. Use the game's [weather JSON format](../README.md#weather-file-format) and record the initialization, coordinates, statistic or member and attribution. Keep the original unscaled inputs for comparison. See the [archive and access guide](https://developers.google.com/weathernext/guides/gcs) for data layout, access and costs. Historical data and real-time predictions have different terms. Use local official guidance for actual emergencies.
