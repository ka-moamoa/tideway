# Savannah weather inputs

The Debby scenario pairs a regional WeatherNext rainfall experiment with a measured downstream coastal boundary for **8 a.m. August 5 to 8 a.m. August 6, 2024, Eastern Daylight Time**. Both files start at 12:00 UTC on August 5. The rainfall was generated after the event. The [National Weather Service account of Debby](https://www.weather.gov/chs/Debby2024) provides historical context. The local inundation simulation is illustrative. It has not been validated against street flooding, road closures or property damage.

## What the two files represent

**Rainfall.** In `debby.json`, `rainMm` holds the incremental millimetres falling in each of the next 24 hours. Entry 0 represents the interval from hour 0 to hour 1. The four WeatherNext 2 Mini runs averaged **152.75 mm (6.01 in)** over the day at 32° N, 81° W. Individual totals range from 127.35 to 181.59 mm. This range shows how much these runs differ. Four samples cannot establish a confidence interval or reliable flood probabilities.

| Local time, EDT | Six-hour mean rainfall |
|---|---:|
| Aug 5, 8 a.m. – 2 p.m. | 27.52 mm |
| Aug 5, 2 p.m. – 8 p.m. | 53.11 mm |
| Aug 5, 8 p.m. – Aug 6, 2 a.m. | 45.82 mm |
| Aug 6, 2 a.m. – 8 a.m. | 26.30 mm |

**Check against a local gauge.** The [Savannah airport station](https://www.ncei.noaa.gov/cdo-web/datasets/LCD/stations/WBAN%3A03822/detail) reported **8.52 in (216.41 mm)** over a nearly coincident day. Even the wettest Mini run was below that point measurement. The six hours ending at 7:53 p.m. EDT on August 5 accounted for 113.03 mm at the airport, compared with 53.11 mm in the model's corresponding interval. A smooth mean can miss bursts that exceed a drain's capacity. Treat this comparison as a reason to test heavier, shorter rain and check more gauges. One airport observation cannot establish a correction factor for a regional cell or explain downtown flood depths.

To reproduce the comparison, sum the 24 routine [KSAV precipitation reports](https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SAV&data=p01i&data=metar&year1=2024&month1=8&day1=5&hour1=12&year2=2024&month2=8&day2=6&hour2=12&tz=Etc%2FUTC&format=onlycomma&latlon=no&elev=no&missing=M&trace=T&direct=no&report_type=3) from the Iowa Environmental Mesonet. The [p01i field](https://mesonet.agron.iastate.edu/request/download.phtml?network=GA_ASOS) uses inches. We counted one trace as zero. Observations end at 53 minutes past the hour, seven minutes earlier than the model boundaries. The last observation's 24-hour accumulation agrees with the hourly sum.

The [Hugging Face walkthrough](https://huggingface.co/blog/huggingface/forecasting-weather-with-transformers) illustrates how to generate several possible weather trajectories. Our CPU run used the [community Mini checkpoint](https://huggingface.co/weathernext-community/weathernext2-mini/tree/d6dc14db73874d36285b9cfd34c4e1fd8723605c), a 1° research variant of WeatherNext Cyclones, with seeds 7–10. The model's intended initialization uses HRES analyses. To examine Debby with open historical inputs, we used [ERA5 reanalysis via ARCO](https://github.com/google-research/arco-era5) from 06:00 and 12:00 UTC, averaged 0.25° cells by spherical overlap, and selected the checkpoint's 13 pressure levels. Reanalysis may incorporate information unavailable in real time. Forecast accuracy under this substitution has not been assessed.

Each run predicts four successive six-hour precipitation totals. The exporter converts metres to millimetres, floors negative model rain at zero, then evenly divides each six-hour ensemble mean among the six hours. This preserves volume to rounding precision while losing within-interval bursts. One roughly 100 km grid cell supplies the whole area. `memberRain6hMm` retains each trajectory. To assess sensitivity, simulate each complete member separately and compare the resulting impacts. Flooding driven by mean rain can differ from mean flooding across members.

**Coastal water.** In `pulaski.json`, `observedM` is the NOAA CO-OPS verified water level at [Fort Pulaski, station 8670870](https://tidesandcurrents.noaa.gov/stationhome.html?id=8670870), in metres relative to NAVD88. `predictedM` gives the corresponding astronomical tide prediction. Both span 241 samples every six minutes, including both endpoints. At elapsed hour h, interpolate at index 10 × h. The observed peak of **1.562 m NAVD88** occurred at 10:18 p.m. EDT on August 5. NOAA marks three verified values as inferred, at indices 161–163, covering 12:06–12:18 a.m. EDT August 6. The JSON includes the exact retrieval URLs. See NOAA's [product description](https://api.tidesandcurrents.noaa.gov/api/prod/) and [quality flags](https://api.tidesandcurrents.noaa.gov/api/prod/responseHelp.html).

Observed water already includes astronomical tides and weather effects. Avoid adding the predicted tide or a second storm surge to it. Any imposed sea-level offset creates a separate sensitivity test. Water level relative to a vertical datum differs from depth above land. Transferring the coastal record directly upriver omits local phase, channel and river-flow effects. An operational model would need a calibrated estuarine boundary and terrain in a common vertical datum. Pairing observations after initialization with modeled rain makes this a retrospective scenario.

## Reproduce the files

Browser playback requires neither Python nor a cloud account. The optional generation pipeline was exercised with Python 3.12, curl, CPU PyTorch and the versions in `requirements.txt`. Run these commands from this directory. Allow about 1 GB of transfer for two global ERA5 snapshots and about 320 MB for the model, plus Python dependencies. The first command runs the six offline checks with standard-library Python.

```sh
python3 -B -m unittest -v test_weather.py
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python era5.py --init 2024-08-05T12:00:00Z
.venv/bin/python mini.py --download --members 4 --seed 7 --out replay.json
.venv/bin/python noaa.py --init 2024-08-05T12:00:00Z --out pulaski-replay.json
```

The Mini script verifies the five checkpoint files by SHA-256. Re-running seed 7 on the test machine reproduced all four six-hour values exactly at the stored precision. Re-running the NOAA export reproduced the packaged JSON byte for byte. Hardware, library versions and archive updates may alter results. The bundled files remain untouched when using the output paths above. To try another archive date, use the same UTC initialization for the ERA5 and NOAA scripts. NOAA retrieval requires a full day of verified records.

## Use a higher-resolution archive

For WeatherNext 3, see [Forecast Challenge ensemble packs and sandbox imports](WN3.md). Both study areas support raw member CSVs and an optional Cloud Storage reader. To use the timing of a rain series with an Atlas 14 amount, see [rainfall frequency](FREQUENCY.md). The separate Earth Engine adapter below targets downtown Savannah.

`earth_engine.py` is an optional adapter for an existing [authorized Earth Engine project](https://developers.google.com/weathernext/guides/access-forecast). It samples the ensemble mean at 32.0809° N, 81.0912° W and exports the same hourly rain schema. The [WeatherNext 3 collection](https://developers.google.com/earth-engine/datasets/catalog/projects_gcp-public-data-weathernext_assets_weathernext_3_0_0_0p1deg) has hourly precipitation on a 0.1° grid. The [WeatherNext 2 Mean collection](https://developers.google.com/earth-engine/datasets/catalog/projects_gcp-public-data-weathernext_assets_weathernext_2_0_0_mean) has six-hour precipitation on a 0.25° grid. Both source bands use metres. Consult the collection's citation and usage provisions before publishing any results. The adapter limits exports to full days ending over 48 hours ago.

With existing Earth Engine credentials and access, substitute your authorized project ID.

```sh
.venv/bin/python -m pip install earthengine-api
.venv/bin/python earth_engine.py --project YOUR_PROJECT --version 3 --init 2024-08-05T12:00:00Z --out wn3.json
```

The cloud call was not run. Offline tests cover both versions' conversions, lead-time ordering, missing and invalid data, ineligible run dates, the bundled ensemble's conservation of rainfall, and the matched gauge record. No cloud data or credentials are needed to use the bundled experiment.

## Credits

Google DeepMind, WeatherNext Cyclones Mini, converted for Transformers by the WeatherNext community, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Alet et al.](https://doi.org/10.1038/s41586-026-10953-2) and the [model card](https://huggingface.co/weathernext-community/weathernext2-mini) for methods, limitations and upstream acknowledgments.

Contains modified Copernicus Climate Change Service information 2024, ERA5 via Google ARCO, regridded to one degree. Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains. See [Hersbach et al.](https://doi.org/10.1002/qj.3803). Coastal water data come from NOAA's Center for Operational Oceanographic Products and Services.
