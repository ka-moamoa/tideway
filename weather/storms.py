"""Rebuild paired KSAV rainfall and Fort Pulaski water records for 24 h replays.

Run python3 weather/storms.py --cache weather/raw/storms --out data/storms.json
from the repo root. Requires curl. Remove the local cache to refresh source data.
All datetime objects here are naive UTC except the source timestamps in LCD.
"""
import argparse
import csv
from datetime import datetime, timedelta
import io
import json
import math
from pathlib import Path
import re
import subprocess
import time

import noaa


# Selected 24 h teaching windows, not complete storm histories.
WINDOWS = {
    # The June gauge record stops at 23:30 UTC on June 23. End at 23:00.
    'june': datetime(2014, 6, 22, 23),
    'matthew': datetime(2016, 10, 7, 12),
    'irma': datetime(2017, 9, 11),
    'dorian': datetime(2019, 9, 4, 12),
    'nicole': datetime(2022, 11, 10, 6),
    'idalia': datetime(2023, 8, 30, 6),
    'debby': datetime(2024, 8, 5, 12),
    'helene': datetime(2024, 9, 26, 10),
    'november': datetime(2024, 11, 7),
    'may': datetime(2025, 5, 11, 16),
    'august': datetime(2025, 8, 8, 12),
    'october': datetime(2025, 10, 5, 6),
}
LCD = 'https://www.ncei.noaa.gov/data/local-climatological-data/access/2016/72207003822.csv'
IEM = 'https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?'


def rain_url(event, start):
    # IEM lacks two routine messages in the Matthew window. Use the complete
    # NOAA NCEI Local Climatological Data series for that entire window.
    if event == 'matthew':
        return LCD
    # Retain the three-day archive query used when selecting the window.
    first = start.replace(hour=0)
    if event not in ('june', 'dorian', 'helene', 'may'):
        first -= timedelta(days=1)
    last = first + timedelta(days=3)
    return (IEM + 'station=SAV&data=p01i&data=metar'
            f'&year1={first.year}&month1={first.month}&day1={first.day}&hour1=0'
            f'&year2={last.year}&month2={last.month}&day2={last.day}&hour2=0'
            '&tz=Etc%2FUTC&format=onlycomma&latlon=no&elev=no&missing=M'
            '&trace=T&direct=no&report_type=3')


def rain(start, url, raw_csv):
    """Use one routine amount per UTC hour, never overlapping special reports."""
    amounts, minutes, traces = [None]*24, [None]*24, []
    for row in csv.DictReader(io.StringIO(raw_csv)):
        if url == LCD:
            if row['REPORT_TYPE'] != 'FM-15':
                continue
            if row['STATION'] != '72207003822':
                raise ValueError('Expected KSAV LCD records')
            # LCD DATE is local standard time year-round (EST, including summer).
            stamp = datetime.fromisoformat(row['DATE']) + timedelta(hours=5)
            value = row['HourlyPrecipitation']
        else:
            if row['station'] != 'SAV':
                raise ValueError('Expected SAV ASOS records')
            stamp = datetime.fromisoformat(row['valid'])
            value = row['p01i']
        if not start <= stamp < start + timedelta(days=1):
            continue
        i = (stamp - start) // timedelta(hours=1)
        if amounts[i] is not None or not 50 <= stamp.minute <= 59:
            raise ValueError(f'Duplicate or irregular routine report at {stamp}')
        if url != LCD:
            tokens = row['metar'].split()
            if 'KSAV' not in tokens or 'PNO' in tokens or 'P////' in tokens:
                raise ValueError(f'Unavailable KSAV gauge at {stamp}')
        if value == 'T':
            traces.append(i)
            amounts[i] = 0.0  # Below measurable precision, retain the trace flag.
        elif re.fullmatch(r'\d+\.\d{2}', value or ''):
            amounts[i] = round(float(value)*25.4, 3)
        else:
            raise ValueError(f'Missing or flagged rainfall at {stamp}: {value!r}')
        minutes[i] = stamp.minute
    if None in amounts:
        raise ValueError(f'Missing KSAV rain hour {amounts.index(None)} from {start}')
    return dict(rainSource='NOAA NCEI LCD' if url == LCD else 'IEM ASOS',
                rainUrl=url, rainMm=amounts, traceIndices=sorted(traces),
                rainEndMinutes=minutes)


def water(start, obs, pred):
    """Retain NOAA's quality flags on verified data. Never repair or smooth it."""
    rows, tides = obs['data'], pred['predictions']
    if obs['metadata']['id'] != '8670870' or len(rows) != 241 or len(tides) != 241:
        raise ValueError('Expected 241 Fort Pulaski samples including both endpoints')
    inferred, rates = [], []
    for i, (row, tide) in enumerate(zip(rows, tides)):
        stamp = (start + timedelta(minutes=6*i)).strftime('%Y-%m-%d %H:%M')
        if row['t'] != stamp or tide['t'] != stamp or row['q'] != 'v':
            raise ValueError(f'Missing, misaligned or unverified data at {stamp}')
        if not all(math.isfinite(float(r['v'])) for r in (row, tide)):
            raise ValueError(f'Nonfinite water level at {stamp}')
        if row['f'] == '1,0,0,0':
            inferred.append(i)
        elif row['f'] == '0,0,1,0':
            rates.append(i)
        elif row['f'] != '0,0,0,0':
            raise ValueError(f'Unexpected quality flags at {stamp}')
    observed_url, predicted_url = noaa.urls(start)
    return dict(station=obs['metadata'], datum='NAVD88', stepMinutes=6,
                observedUrl=observed_url, predictedUrl=predicted_url,
                observedM=[float(r['v']) for r in rows],
                predictedM=[float(r['v']) for r in tides],
                inferredIndices=inferred, rateFlagIndices=rates)


def fetch(url, path):
    if path.exists():
        return path.read_text(encoding='utf-8-sig')
    data = subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                    '--max-time', '90', '--retry', '3', '--retry-delay', '8', url])
    if url.startswith(IEM):
        time.sleep(7)  # Space out requests to the shared archive.
    path.write_bytes(data)
    return data.decode('utf-8-sig')


def build(cache):
    cache.mkdir(parents=True, exist_ok=True)
    for event, start in WINDOWS.items():
        url = rain_url(event, start)
        source = cache / ('sav2016.csv' if url == LCD else event + '.rain')
        observed_url, predicted_url = noaa.urls(start)
        yield dict(id=event, initUtc=start.strftime('%Y-%m-%dT%H:%M:%SZ'),
                   **rain(start, url, fetch(url, source)),
                   **water(start, json.loads(fetch(observed_url, cache / (event + '.obs24'))),
                           json.loads(fetch(predicted_url, cache / (event + '.pred')))))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--cache', type=Path, default=Path(__file__).parent / 'raw' / 'storms')
    args = parser.parse_args()
    records = [json.dumps(record, separators=(',', ':'), allow_nan=False)
               for record in build(args.cache)]
    args.out.write_text('[\n' + ',\n'.join(records) + '\n]\n')
