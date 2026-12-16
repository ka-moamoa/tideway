# Bring WeatherNext 3 into Tideway

**Forecast Challenge** works offline with four historical WeatherNext 2 Mini simulations for Debby. Tideway spreads each six-hour rainfall amount evenly over the interval. You can replace that input with hourly WeatherNext 3 members for one map and one day. The game ships without WeatherNext 3 data and never needs your Google credentials.

| What you have | How to use it |
| --- | --- |
| A Tideway ensemble JSON | In the matching map, choose **Forecast → Weather → Import WeatherNext 3**. |
| A CSV containing individual members | [Convert the ensemble offline](#convert-an-ensemble-csv). |
| Permission to read Google's raw ensemble archive | [Prepare a pack from Cloud Storage](#read-one-day-from-google-cloud-storage). |
| A single member, mean or percentile | [Use the sandbox converter](#convert-one-series-for-the-sandbox). |

Forecast Challenge uses the original hourly amounts by default. An ensemble member is one complete sequence of rain. The browser tests up to four sequences. For larger packs, it starts with low and high daily totals, then selects distinct patterns of rainfall intensity and timing. Treat the results as stress tests. A route open in three of four selected storms does not establish a 75% chance of access.

The 24 forecast hours start at the initialization shown in UTC. The school's clock and morning update are fictional game events. This exercise does not reproduce the actual local time, tide, surge or historical road closures. One regional rain series drives the whole map in each run.

## Convert an ensemble CSV

Ask a teammate who has access for either a `tideway-ensemble/v1` JSON file or a combined member CSV for a historical storm. Use authorized data and keep credentials with the account holder. From the project root, run this command with Python 3.9 or later. The CSV path uses only the standard library.

```sh
python3 weather/ensemble.py ensemble.csv --out forecast.json
```

Use the [CSV header below](#prepare-the-csv) once. Include 2–64 different raw members from the same initialization and point. For each member, leave `statistic` blank and include each lead hour from 1 through 24 once. Rows can be interleaved. Use 32.1° N, 81.1° W for Savannah or 32.0° N, 81.1° W for Pin Point. Summary statistics from Earth Engine and BigQuery cannot reconstruct these trajectories.

The resulting JSON includes the site, UTC initialization, nearest grid point, source, credit and one `{id, rainMm}` record per member. Each array stores sequential hourly amounts in millimetres. The converter preserves dry members and rejects gaps, duplicate hours, mixed runs or invalid values. Compare the printed total range with your export. The game can check file structure but cannot authenticate its source.

## Read one day from Google Cloud Storage

1. Submit [Google's WeatherNext request form](https://docs.google.com/forms/d/e/1FAIpQLSeCf1JY8G78UDWzbm0ly9kJxfSjUIJT5WyMR_HiNqCm-IHIBg/viewform) with the Google Cloud account you will use. Describe your actual project and need for historical, hourly ensemble rainfall. The [access guide](https://developers.google.com/weathernext/guides/access-forecast) gives a typical review time of 5–7 business days. Google decides which requests to approve.
2. Confirm which billing project your team authorizes. Google's [raw ensemble bucket](https://developers.google.com/weathernext/guides/gcs) uses **Requester Pays**. Reads can incur cloud charges. Your identity needs [permission to charge that project](https://docs.cloud.google.com/storage/docs/requester-pays), including `serviceusage.services.use`.
3. After approval, use a local environment with [Application Default Credentials](https://docs.cloud.google.com/docs/authentication/set-up-adc-local-dev-environment) for that identity. For an interactive workstation with the Google Cloud CLI, sign in locally with `gcloud auth application-default login`. Never put tokens, passwords, service account keys or the ADC file in chat, game assets or Git.
4. From the project root, install the optional readers and replace `YOUR_PROJECT_ID` with the authorized billing project. The example requests a historical 24-hour period during Debby. The cloud read occurs only with the explicit `--gcs` option.

```sh
python3.12 -m venv weather/.venv
weather/.venv/bin/python -m pip install "xarray==2026.12.0" "obstore==0.12.1" "zarr==3.4.2"
mkdir -p weather/raw
weather/.venv/bin/python weather/ensemble.py --gcs --project YOUR_PROJECT_ID \
  --site savannah --init 2024-08-05T12:00:00Z --out weather/raw/forecast.json
```

Open `weather/raw/forecast.json` in **Forecast → Weather → Import WeatherNext 3** on the Savannah map. For Pin Point, use `--site pin`, a fresh filename and the Pin Point map. Keep files in the ignored `weather/raw/` folder until you have checked the applicable terms. The pack contains no billing ID or credentials.

The helper reads the [canonical Zarr archive](https://developers.google.com/weathernext/guides/gcs) at `gs://weathernext_3_0_0_ensembles/zarr/predictions.zarr`, group `res_0p1`. For 2024–25 choose 00, 06, 12 or 18 UTC. From 2026 choose any available hourly initialization. The helper checks readiness, selects one grid point and reads only the first 24 hourly leads of `total_precipitation_1hr` across all 64 samples. Cloud storage transfers chunks covering the requested point. The helper has been tested against a synthetic local Zarr store. A live read still requires approval and billing access.

## Convert one series for the sandbox

From the Tideway source folder, run the command for your export. Give each output a new filename.

```sh
python3 weather/wn3.py point.csv --source bigquery --out run.json
```

Use `--source earth-engine` for an Earth Engine summary or `--source gcs` for a Cloud Storage summary or individual member. The converter prints the model, site, UTC initialization and 24-hour rainfall. Check this total against 1,000 times the sum of the input metres.

1. Open the corresponding Savannah or Pin Point study area. Select the storm name, choose **Import weather or plan**, then open the JSON.
2. Check the site in the displayed model label. Set rainfall scale to 100% to preserve the original amounts. Inspect the sea level, tide and surge controls separately. The file supplies only rain.
3. To compare infrastructure under a 5-, 10- or 50-year rainfall scenario, select a design storm and choose the imported rain timing. This rescales a nonzero hourly profile to the local NOAA Atlas 14 total. The result is a constructed scenario. Its rainfall frequency does not establish a probability for the surge, flooding or damage. See [rainfall frequency notes](FREQUENCY.md).

A single regional grid cell drives the entire map. The 20 m terrain mesh cannot add street-specific rainfall information. Hourly ensemble percentiles can come from different members at different hours. For a continuous simulated storm, prefer an individual member and repeat across members. Use these simulations for discussion only.

## Prepare the CSV

The following header is Tideway's local interchange format. Use UTF-8, one header, exactly 24 data rows per member or statistic, and no extra columns.

```csv
product,site,init_utc,valid_utc,lead_hours,latitude,longitude,statistic,member,unit,total_precipitation_1hr
```

| Column | Required value |
| --- | --- |
| product | `weathernext_3_0_0_0p1deg` for the 0.1° product |
| site | `savannah` for 32.0785, −81.0912 or `pin` for 31.9560, −81.0902 |
| init_utc | One initialization in `YYYY-MM-DDTHH:00:00Z` format. Every three hours in 2024–25, hourly from 2026 where available. |
| valid_utc, lead_hours | End of the hourly interval in the same UTC format, equal to initialization plus the lead. Include integer hours 1 through 24 once each in any order. |
| latitude, longitude | One nearest grid center in decimal degrees, within 0.05° on each axis of the study origin. Use negative west longitudes. |
| statistic, member | Enter one of `mean`, `p10`, `p25`, `p50`, `p75`, `p90` and leave member empty. For raw ensembles, leave statistic empty and give the zero-based sample position 0–63. |
| unit, total_precipitation_1hr | `m` and a finite one-hour native precipitation amount in metres, 0 inclusive to 1 exclusive. Tideway multiplies by 1,000 once. |

The [model specifications](https://developers.google.com/weathernext/guides/models) distinguish this variable from the IMERG and experimental variants. Exclude cumulative totals, rates and six-hour fields. The converter cannot detect mislabeled units or values. It rejects mixed series and incomplete days. Its `savannah-weather/v1` JSON keeps the point, UTC run, member or statistic, source, attribution and 24 sequential hourly millimetre values.

## Optional BigQuery export

For teams with an existing [BigQuery subscription](https://developers.google.com/weathernext/guides/bigquery), this GoogleSQL example selects the closest cell to Pin Point for one archived run. Replace the project and dataset, choose an available initialization and check estimated query charges before running. For Savannah, change both the target and the site string. Download only the final results as CSV with headers. This query follows the documented schema and has not been executed against the restricted service.

```sql
DECLARE target GEOGRAPHY DEFAULT ST_GEOGPOINT(-81.0902, 31.9560);
WITH nearest AS (
  SELECT init_time, geography, forecast
  FROM `YOUR_PROJECT_ID.YOUR_DATASET_ID.weathernext_3_0_0_0p1deg`
  WHERE init_time = TIMESTAMP('2024-08-05 12:00:00 UTC')
    AND ST_DWITHIN(geography, target, 9000)
  ORDER BY ST_DISTANCE(geography, target), ST_X(geography), ST_Y(geography)
  LIMIT 1
)
SELECT 'weathernext_3_0_0_0p1deg' AS product, 'pin' AS site,
       FORMAT_TIMESTAMP('%FT%TZ', t.init_time, 'UTC') AS init_utc,
       FORMAT_TIMESTAMP('%FT%TZ', f.time, 'UTC') AS valid_utc,
       f.hours AS lead_hours, ST_Y(t.geography) AS latitude,
       ST_X(t.geography) AS longitude, 'mean' AS statistic,
       '' AS member, 'm' AS unit,
       f.total_precipitation_1hr_mean AS total_precipitation_1hr
FROM nearest t CROSS JOIN UNNEST(t.forecast) f
WHERE f.hours BETWEEN 1 AND 24
ORDER BY lead_hours
```

For a percentile, change both `'mean'` and the field suffix. For [Earth Engine](https://developers.google.com/earth-engine/datasets/catalog/projects_gcp-public-data-weathernext_assets_weathernext_3_0_0_0p1deg), map `start_time`, `end_time` and `forecast_hour` to the two UTC columns and the lead. For [Cloud Storage](https://developers.google.com/weathernext/guides/gcs), select one sample position or summary. In spatial stores, combine lead time and subtime before selecting hours. Convert longitudes above 180° by subtracting 360°.

## Before sharing

Google's [data terms](https://developers.google.com/weathernext/guides/access-forecast) distinguish historical data at least one hour old under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) from more recent or future times governed by separate real-time terms. Check the entire valid-time range, retain the original source and acknowledgements, and follow the citation instructions for the actual distribution before sharing findings, exports or saved plans. The JSON credit is a provenance record. See the [Earth Engine citation wording](https://developers.google.com/earth-engine/datasets/catalog/projects_gcp-public-data-weathernext_assets_weathernext_3_0_0_0p1deg#citations).

For offline checks with synthetic data, run `python3 -m unittest discover -s weather`. Use `weather/.venv/bin/python -m unittest discover -s weather` after installing the GCS readers to include the two in-memory archive tests. Neither test suite makes cloud requests.
