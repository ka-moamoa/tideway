"""Export an archived 24-hour WeatherNext ensemble mean near Savannah.

Requires an authorized Google Earth Engine project with WeatherNext access.
Never prompts for credentials. No Google dependencies for offline tests.
"""
import argparse
import json
import math
from datetime import datetime, timezone, timedelta
from pathlib import Path

POINT = {'lat': 32.0809, 'lon': -81.0912}
CATALOG = 'https://developers.google.com/earth-engine/datasets/catalog/projects_gcp-public-data-weathernext_assets_'
PRODUCTS = {
    2: ('weathernext_2_0_0_mean', 'total_precipitation_6hr', 6, .25),
    3: ('weathernext_3_0_0_0p1deg', 'total_precipitation_1hr_mean', 1, .1),
}


def validate_run(version, stamp):
    init = datetime.strptime(stamp, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    start = 2022 if version == 2 else 2024
    period = 6 if version == 2 else 3 if init.year < 2026 else 1
    if init.year < start or init.minute or init.second or init.hour % period:
        raise ValueError(f'Choose a valid WeatherNext {version} initialization time.')
    # The WN2 Earth Engine listing describes a 48-hour historical boundary.
    # Keep all valid times beyond that buffer in both product modes.
    if init + timedelta(hours=24 + 48) >= datetime.now(timezone.utc):
        raise ValueError('Use an archived run whose entire horizon is more than 48 hours old.')


def export(version, stamp, rows):
    validate_run(version, stamp)
    dataset, band, step, grid = PRODUCTS[version]
    values = {}
    for row in rows:
        hour, value = row.get('hour'), row.get('metres')
        if type(hour) is not int or hour in values:
            raise ValueError(f'Duplicate or invalid lead hour {hour!r}')
        if type(value) not in (int, float) or not math.isfinite(value) or value < 0:
            raise ValueError(f'Missing, negative or nonfinite precipitation at hour {hour}')
        values[hour] = value
    expected = list(range(step, 25, step))
    if sorted(values) != expected:
        raise ValueError(f'Expected a full set of lead hours {expected}, received {sorted(values)}')
    source = CATALOG + dataset
    return {
        'schema': 'savannah-weather/v1', 'model': f'WeatherNext {version}',
        'initUtc': stamp, 'sourceStepHours': step, 'gridDegrees': grid,
        'samplePoint': POINT, 'members': 64, 'statistic': 'ensemble mean',
        'rainMm': [round(values[h] * 1000 / step, 6) for h in expected for _ in range(step)],
        'source': source, 'sourceBand': band,
        'attribution': '© 2026 Google LLC. Historical WeatherNext data, CC BY 4.0. '
                       'Converted from metres to hourly millimetres. See the source page for mandatory citation wording before sharing results.',
        'limitations': 'Experimental regional weather only. The model does not predict street depths. '
                       + ('Six-hour totals were split uniformly across each interval.' if step == 6 else 'Hourly ensemble mean.'),
    }


def fetch(project, version, stamp):
    validate_run(version, stamp)
    import ee
    ee.Initialize(project=project)
    dataset, band, step, _ = PRODUCTS[version]
    pt = ee.Geometry.Point([POINT['lon'], POINT['lat']])
    selected = (ee.ImageCollection('projects/gcp-public-data-weathernext/assets/' + dataset)
                .filter(ee.Filter.eq('start_time', stamp))
                .filter(ee.Filter.gte('forecast_hour', step))
                .filter(ee.Filter.lte('forecast_hour', 24))
                .filterBounds(pt).select([band]).sort('forecast_hour'))

    def read(image):
        image = ee.Image(image)
        data = image.reduceRegion(reducer=ee.Reducer.first(), geometry=pt,
                                  crs=image.projection(), maxPixels=16)
        return ee.Dictionary({'hour': image.get('forecast_hour'), 'metres': data.get(band)})

    return selected.toList(25).map(read).getInfo()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', required=True, help='Authorized Earth Engine project ID')
    parser.add_argument('--init', required=True, help='UTC init, e.g. 2024-08-05T12:00:00Z')
    parser.add_argument('--version', type=int, choices=(2, 3), default=3)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    rows = fetch(args.project, args.version, args.init)
    data = export(args.version, args.init, rows)
    args.out.write_text(json.dumps(data, indent=2, allow_nan=False, ensure_ascii=False) + '\n')
