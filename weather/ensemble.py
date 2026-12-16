#!/usr/bin/env python3
"""Build a Tideway Forecast Challenge pack from one WeatherNext 3 initialization."""
import argparse
import csv
from datetime import datetime, timedelta, timezone
import json
import math
from pathlib import Path
import re
import sys

from wn3 import FIELDS, GUIDE, SITES, SOURCES, STAMP, parse, utc

BAND = 'total_precipitation_1hr'
PRODUCT = 'weathernext_3_0_0_0p1deg'
BUCKET = 'weathernext_3_0_0_ensembles'
PREFIX = 'zarr/predictions.zarr'
GROUP = 'res_0p1'


def point(site, latitude, longitude):
    # GCS coordinates may be float32 at longitudes near 279 degrees.
    _, target_lat, target_lon = SITES[site]
    lat, lon = round(target_lat, 1), round(target_lon, 1)
    if not (abs(latitude - lat) <= .00005 and abs(longitude - lon) <= .00005):
        raise ValueError(f'expected the nearest 0.1° grid center for {site} at {lat}, {lon}')
    return {'lat': lat, 'lon': lon}


def pack(site, init, grid_point, members):
    if not 2 <= len(members) <= 64:
        raise ValueError('expected 2–64 different ensemble members')
    for index, series in members.items():
        if not 0 <= index <= 63 or len(series) != 24:
            raise ValueError(f'expected 24 hours for each member in 0–63, check {index}')
        for h, mm in enumerate(series, 1):
            if mm is None or not math.isfinite(mm) or not 0 <= mm < 1000:
                raise ValueError(f'member {index}, hour {h} is missing or outside [0, 1000) mm')
    return {
        'schema': 'tideway-ensemble/v1', 'site': site, 'model': 'WeatherNext 3',
        'initUtc': init.strftime(STAMP), 'sourceStepHours': 1, 'gridDegrees': 0.1,
        'samplePoint': grid_point,
        'members': [{'id': i, 'rainMm': members[i]} for i in sorted(members)],
        'sourceProduct': PRODUCT, 'sourceBand': BAND, 'source': SOURCES['gcs'],
        'attribution': '© 2026 Google LLC. WeatherNext 3, Google DeepMind and Google Research. '
                       'One grid point, leads 1–24, hourly metres converted to millimetres.',
        'terms': GUIDE + 'access-forecast',
        'limitations': 'Experimental regional rain only. No flood depths, tides or evacuation guidance.',
    }


def convert(stream):
    reader = csv.reader(stream, strict=True)
    header = next(reader, [])
    if sorted(header) != sorted(FIELDS):
        raise ValueError('expected exactly these columns once each: ' + ','.join(FIELDS))
    run, members = None, {}
    for fields in reader:
        try:
            if len(fields) != len(header):
                raise ValueError('missing or extra fields')
            key, hour, mm = parse(dict(zip(header, fields)))
            site, init, lat, lon, stat, member = key
            if stat or not member:
                raise ValueError('raw ensemble members only, leave statistic blank')
            if run is not None and run != key[:4]:
                raise ValueError('mixed sites, initializations or grid points')
            run = key[:4]
            day = members.setdefault(int(member), [None] * 24)
            if day[hour-1] is not None:
                raise ValueError(f'duplicate member {member}, hour {hour}')
            day[hour-1] = mm
        except (ValueError, OverflowError) as exc:
            raise ValueError(f'line {reader.line_num}: {exc}') from exc
    if run is None:
        raise ValueError('CSV contains no data rows')
    site, init, lat, lon = run
    return pack(site, init, point(site, lat, lon), members)


def extract(ds, site, init):
    """Select one point before reading precipitation from a canonical res_0p1 Dataset."""
    import numpy as np

    _, lat, lon = SITES[site]
    try:
        run = ds.sel(init_time=np.datetime64(init.replace(tzinfo=None), 'h'))
    except KeyError as exc:
        raise ValueError('initialization absent from the canonical store') from exc
    if run['is_processed'].item() != 1:
        raise ValueError('initialization is not ready for this grid')
    if not run['max_lead_hours'].values >= np.timedelta64(24, 'h'):
        raise ValueError('initialization lacks a full 24-hour forecast')
    rain = run[BAND]
    if rain.attrs.get('units', 'm') not in ('m', 'meter', 'meters', 'metre', 'metres'):
        raise ValueError('expected native hourly precipitation in metres')
    leads = np.arange(1, 25).astype('timedelta64[h]')
    subset = rain.sel(lead_time=slice(leads[0], leads[-1])).sel(
        lat=lat, lon=lon % 360, method='nearest')
    if subset.sizes.get('sample') != 64 or not np.array_equal(subset.lead_time.values, leads):
        raise ValueError('expected 64 raw samples with lead hours 1–24')
    grid_point = point(site, float(subset.lat), (float(subset.lon) + 180) % 360 - 180)
    # IDs are zero-based sample positions. Preserve all members, including dry days.
    values = subset.transpose('sample', 'lead_time').values
    return pack(site, init, grid_point, {
        i: [1000 * float(m) for m in day] for i, day in enumerate(values)
    })


def from_gcs(project, site, init):
    if not re.fullmatch(r'[a-z][a-z0-9-]{4,28}[a-z0-9]', project):
        raise ValueError('supply the Google Cloud project ID for Requester Pays')
    if not 2024 <= init.year <= 2032 or (init.year < 2026 and init.hour % 6):
        raise ValueError('canonical archive starts in 2024, with only 00/06/12/18 UTC in 2024–25')
    try:
        import obstore
        import xarray as xr
        import zarr
    except ImportError as exc:
        raise ValueError('install the optional GCS dependencies in weather/WN3.md') from exc
    print('Reading the raw WeatherNext 3 Requester Pays archive. Cloud fees may apply.', file=sys.stderr)
    try:
        store = obstore.store.GCSStore(
            bucket=BUCKET, prefix=PREFIX,
            client_options={'default_headers': {'x-goog-user-project': project}})
        backend = zarr.storage.ObjectStore(store, read_only=True)
        with xr.open_zarr(backend, group=GROUP, consolidated=True,
                          chunks=None, decode_timedelta=True) as ds:
            return extract(ds, site, init)
    except ValueError:
        raise
    except Exception as exc:
        # Avoid dumping remote headers or authentication details into an error report.
        raise ValueError(f'GCS read failed ({type(exc).__name__}). Check local ADC, account '
                         'approval, billing permission and the canonical store layout.') from exc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv', nargs='?', type=Path, help='combined raw member CSV, see weather/WN3.md')
    parser.add_argument('--gcs', action='store_true', help='use local ADC to read Requester Pays GCS')
    parser.add_argument('--project', help='billing project ID for --gcs')
    parser.add_argument('--site', choices=SITES, help='study area for --gcs')
    parser.add_argument('--init', help='initialization for --gcs, e.g. 2024-08-05T12:00:00Z')
    parser.add_argument('--out', type=Path, required=True, help='new JSON filename')
    args = parser.parse_args()
    cloud = [args.project, args.site, args.init]
    if args.gcs:
        if args.csv or not all(cloud):
            parser.error('--gcs requires --project, --site and --init instead of a CSV')
    elif not args.csv or any(x is not None for x in cloud):
        parser.error('supply one CSV or use --gcs with --project, --site and --init')
    try:
        if args.out.suffix.lower() != '.json' or args.out.exists() or not args.out.parent.is_dir():
            raise ValueError('--out must name a new .json file in an existing directory')
        if args.gcs:
            data = from_gcs(args.project, args.site, utc(args.init))
        else:
            with args.csv.open(encoding='utf-8-sig', newline='') as stream:
                data = convert(stream)
        text = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
        with args.out.open('x', encoding='utf-8') as output:
            output.write(text + '\n')
    except (OSError, csv.Error, ValueError, OverflowError) as exc:
        parser.error(str(exc))
    totals = [sum(m['rainMm']) for m in data['members']]
    print(f"WeatherNext 3 · {data['site']} · {data['initUtc']} · {len(totals)} members · "
          f"{min(totals):.2f}–{max(totals):.2f} mm in 24 h")
    if utc(data['initUtc']) + timedelta(hours=25) > datetime.now(timezone.utc):
        print('Includes recent or future valid times. Review real-time terms before sharing.',
              file=sys.stderr)
    else:
        print('Retain attribution when sharing historical data. See weather/WN3.md.', file=sys.stderr)


if __name__ == '__main__':
    main()
