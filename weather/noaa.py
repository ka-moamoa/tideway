"""Fetch a continuous day of verified Fort Pulaski water levels and tide predictions."""
import argparse
import json
import math
import subprocess
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlencode, quote


def urls(start):
    params = dict(station='8670870', begin_date=start.strftime('%Y%m%d %H:%M'),
                  end_date=(start+timedelta(days=1)).strftime('%Y%m%d %H:%M'),
                  datum='NAVD', units='metric', time_zone='gmt', format='json',
                  application='SavannahFloodLab')
    base = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?'
    return [base + urlencode(dict(params, **options), quote_via=quote)
            for options in [dict(product='water_level'), dict(product='predictions', interval='6')]]


def read(url):
    return json.loads(subprocess.check_output(
        ['curl', '--fail', '--silent', '--show-error', '--max-time', '30', '--retry', '2', url]))


def prepare(start, obs, pred):
    rows, tide = obs['data'], pred['predictions']
    if len(rows) != 241 or len(tide) != 241 or obs['metadata']['id'] != '8670870':
        raise ValueError('Expected 241 readings from Fort Pulaski')
    inferred = []
    for i, (o, p) in enumerate(zip(rows, tide)):
        stamp = (start + timedelta(minutes=6*i)).strftime('%Y-%m-%d %H:%M')
        if o['t'] != stamp or p['t'] != stamp or o['q'] != 'v':
            raise ValueError(f'Missing or unverified data at {stamp}')
        if o['f'] == '1,0,0,0':
            inferred.append(i)
        elif o['f'] != '0,0,0,0':
            raise ValueError(f'Unexpected quality flags for {stamp}')
        if not all(math.isfinite(float(r['v'])) for r in (o, p)):
            raise ValueError(f'Nonfinite reading at {stamp}')
    observed_url, predicted_url = urls(start)
    return {
        'schema': 'savannah-water/v1', 'initUtc': start.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'station': obs['metadata'], 'datum': 'NAVD88', 'stepMinutes': 6,
        'observedM': [float(r['v']) for r in rows],
        'predictedM': [float(p['v']) for p in tide],
        'inferredIndices': inferred,
        'observedSource': observed_url, 'predictedSource': predicted_url,
        'attribution': 'NOAA CO-OPS, Fort Pulaski, GA, station 8670870. Verified water levels and astronomical predictions in metres NAVD88.',
        'limitations': 'Coastal stage at the station. Transferring this record upstream to Savannah omits phase, river flow and channel effects. Observed stage already includes tides and meteorological effects.',
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--init', default='2024-08-05T12:00:00Z')
    parser.add_argument('--out', type=Path, default=Path('pulaski-replay.json'))
    args = parser.parse_args()
    start = datetime.strptime(args.init, '%Y-%m-%dT%H:00:00Z')
    data = prepare(start, *(read(url) for url in urls(start)))
    args.out.write_text(json.dumps(data, indent=2, allow_nan=False) + '\n')
