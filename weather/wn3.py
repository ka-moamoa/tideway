#!/usr/bin/env python3
"""Convert a local, authorized WeatherNext 3 point CSV to Tideway JSON. See WN3.md."""
import argparse
import csv
from datetime import datetime, timedelta, timezone
import json
import math
from pathlib import Path
import re
import sys

FIELDS = ('product', 'site', 'init_utc', 'valid_utc', 'lead_hours', 'latitude',
          'longitude', 'statistic', 'member', 'unit', 'total_precipitation_1hr')
SITES = {'savannah': ('Savannah', 32.0785, -81.0912),
         'pin': ('Pin Point', 31.9560, -81.0902)}
STATS = ('mean', 'p10', 'p25', 'p50', 'p75', 'p90')
GUIDE = 'https://developers.google.com/weathernext/guides/'
SOURCES = {'bigquery': GUIDE + 'bigquery', 'gcs': GUIDE + 'gcs',
           'earth-engine': 'https://developers.google.com/earth-engine/datasets/catalog/'
                           'projects_gcp-public-data-weathernext_assets_weathernext_3_0_0_0p1deg'}
STAMP = '%Y-%m-%dT%H:%M:%SZ'


def utc(value):
    stamp = datetime.strptime(value, STAMP).replace(tzinfo=timezone.utc)
    if value != stamp.strftime(STAMP) or stamp.minute or stamp.second:
        raise ValueError('expected an exact UTC hour YYYY-MM-DDTHH:00:00Z')
    return stamp


def number(value):
    if not re.fullmatch(r'[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?', value):
        raise ValueError(f'expected a decimal number, received {value[:30]!r}')
    n = float(value)
    if not math.isfinite(n):
        raise ValueError('nonfinite number')
    return n


def parse(row):
    if row['product'] != 'weathernext_3_0_0_0p1deg' or row['unit'] != 'm':
        raise ValueError('expected weathernext_3_0_0_0p1deg with hourly precipitation in m')
    init, valid = utc(row['init_utc']), utc(row['valid_utc'])
    if init.year < 2024 or (init.year < 2026 and init.hour % 3):
        raise ValueError('unsupported WeatherNext 3 initialization cycle')
    if not re.fullmatch(r'[1-9]|1[0-9]|2[0-4]', row['lead_hours']):
        raise ValueError('lead_hours must be an integer from 1 through 24')
    hour = int(row['lead_hours'])
    if valid != init + timedelta(hours=hour):
        raise ValueError('valid_utc must equal init_utc plus lead_hours')
    site = row['site']
    if site not in SITES:
        raise ValueError('site must be savannah or pin')
    _, target_lat, target_lon = SITES[site]
    lat, lon = number(row['latitude']), number(row['longitude'])
    # Each study origin must fall within half a 0.1-degree grid interval.
    if abs(lat - target_lat) > .050001 or abs(lon - target_lon) > .050001:
        raise ValueError('choose the nearest grid point for the site, with west longitude negative')
    stat, member = row['statistic'], row['member']
    if member:
        if stat or not re.fullmatch(r'[0-9]|[1-5][0-9]|6[0-3]', member):
            raise ValueError('member requires a single zero-based sample index 0–63 and a blank statistic')
    elif stat not in STATS:
        raise ValueError('supply one ensemble statistic or one member index')
    rain = number(row['total_precipitation_1hr']) * 1000
    if not 0 <= rain < 1000:
        raise ValueError('hourly accumulation must be at least 0 and below 1 metre')
    return (site, init, lat, lon, stat, member), hour, rain


def convert(stream, source):
    reader = csv.reader(stream, strict=True)
    header = next(reader, [])
    if sorted(header) != sorted(FIELDS):
        raise ValueError('expected exactly these columns once each: ' + ','.join(FIELDS))
    series, hours = None, {}
    for fields in reader:
        try:
            if len(fields) != len(header):
                raise ValueError('missing or extra fields')
            key, hour, mm = parse(dict(zip(header, fields)))
            if series and key != series:
                raise ValueError('mixed sites, runs, points, members or statistics')
            if hour in hours:
                raise ValueError(f'duplicate lead {hour}')
            hours[hour], series = mm, key
        except (ValueError, OverflowError) as exc:
            raise ValueError(f'line {reader.line_num}: {exc}') from exc
    missing = sorted(set(range(1, 25)) - hours.keys())
    if missing:
        raise ValueError(f'missing lead hours {missing}')
    site, init, lat, lon, stat, member = series
    if member and source != 'gcs':
        raise ValueError('individual members require --source gcs')
    label = stat or f'member {member}'
    return {
        'schema': 'savannah-weather/v1', 'site': site,
        'model': f'WeatherNext 3 · {SITES[site][0]} · {label}',
        'initUtc': init.strftime(STAMP), 'sourceStepHours': 1, 'gridDegrees': 0.1,
        'samplePoint': {'lat': lat, 'lon': lon},
        'statistic': stat or 'member', 'memberIndex': int(member) if member else None,
        'rainMm': [hours[h] for h in range(1, 25)],
        'source': SOURCES[source], 'sourceProduct': 'weathernext_3_0_0_0p1deg',
        'sourceBand': 'total_precipitation_1hr' + ('_' + stat if stat else ''),
        'attribution': '© 2026 Google LLC. WeatherNext 3, Google DeepMind and Google Research. '
                       'Single grid point, hours 1–24, hourly metres converted to millimetres. '
                       'Check applicable historical or real-time terms and required citations before sharing.',
        'terms': GUIDE + 'access-forecast',
        'limitations': 'Experimental regional rainfall only. No local flood depths, tide or evacuation guidance.',
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv', type=Path)
    parser.add_argument('--source', required=True, choices=SOURCES)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.out.suffix.lower() != '.json':
            raise ValueError('--out must name a .json file')
        with args.csv.open(encoding='utf-8-sig', newline='') as stream:
            data = convert(stream, args.source)
        payload = json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2)
        with args.out.open('x', encoding='utf-8') as output:
            output.write(payload + '\n')
    except (OSError, ValueError, csv.Error) as exc:
        parser.error(str(exc))
    print(f"{data['model']} · {data['initUtc']} · {sum(data['rainMm']):.2f} mm in 24 h")
    print('Check source-specific terms before sharing. See WN3.md.', file=sys.stderr)


if __name__ == '__main__':
    main()
