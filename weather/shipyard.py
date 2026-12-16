"""Build Pin Point timing checks with python3 weather/shipyard.py.

Georgia Tech, Diamond Causeway at Shipyard Creek, via SECOORA ERDDAP.
The station uses its own vertical datum. Keep only the time of the highest
passing sample within each replay, never a height for the simulation.
"""
import csv
import json
import math
import subprocess
from datetime import datetime, timedelta
from pathlib import Path

SOURCE = 'https://erddap.secoora.org/erddap/tabledap/georgiatech-diamond-causeway-at-'
FIELDS = 'time,water_surface_above_station_datum,water_surface_above_station_datum_qc_agg'
UTC = '%Y-%m-%dT%H:%M:%SZ'
DAY = timedelta(days=1)
FIRST_OBS = datetime(2019, 5, 12, 21, 40, 9)  # ERDDAP time_coverage_start
OUT = Path(__file__).resolve().parents[1] / 'data' / 'shipyard.json'


def url(start):
    return (f'{SOURCE}.csv?{FIELDS}&time%3E={start.strftime(UTC)}'
            f'&time%3C={(start + DAY).strftime(UTC)}')


def fetch(start):
    if start + DAY < FIRST_OBS:
        return None
    result = subprocess.check_output([
        'curl', '--silent', '--show-error', '--max-time', '30', '--retry', '2',
        '--write-out', '\n%{http_code}', url(start)], text=True)
    body, code = result.rsplit('\n', 1)
    if code == '404' and 'Your query produced no matching results' in body:
        return None
    if code != '200':
        raise ValueError(f'Shipyard Creek HTTP {code} for {start}')
    return body


def summarize(start, body):
    end = start + DAY
    passing = []
    total = 0
    if body is not None:
        rows = csv.reader(body.splitlines())
        if next(rows, None) != FIELDS.split(',') or next(rows, None) != ['UTC', 'm', '']:
            raise ValueError('Unexpected Shipyard Creek fields or units')
        for timestamp, value, flag in rows:
            time = datetime.strptime(timestamp, UTC)
            if not start <= time <= end:
                raise ValueError(f'Out-of-window sample at {timestamp}')
            total += 1
            # Aggregate QARTOD flag 1 = pass. Skip untested, suspect, failed and missing.
            if flag == '1' and value and math.isfinite(float(value)):
                passing.append((time, float(value)))

    passing.sort()
    # Earliest passing sample in a tie. Include both uncovered edges in the gaps.
    high = max(range(len(passing)), key=lambda i: passing[i][1], default=None)
    peak = passing[high][0] if high is not None else None
    times = [start] + [time for time, _ in passing] + [end]
    gaps = [math.ceil((b - a).total_seconds() / 60) for a, b in zip(times, times[1:])]
    note = None
    if end < FIRST_OBS:
        note = 'The Shipyard Creek record begins in May 2019.'
    elif not total:
        note = 'No Shipyard Creek readings in this window.'
    elif not passing:
        note = 'No Shipyard Creek readings passed quality checks.'
    elif max(gaps[high], gaps[high + 1]) >= 60:
        side = 'before' if gaps[high] >= gaps[high + 1] else 'after'
        note = (f'The gap just {side} the highest passing reading lasted about '
                f'{max(gaps[high], gaps[high + 1])} minutes. The local high may have gone unrecorded.')
    return {
        'url': url(start) if total else SOURCE + '.html',
        'peakUtc': peak.strftime(UTC) if peak else None,
        'passed': len(passing), 'total': total,
        'maxGapMinutes': max(gaps), 'startGapMinutes': gaps[0], 'endGapMinutes': gaps[-1],
        'note': note,
    }


if __name__ == '__main__':
    from storms import WINDOWS

    data = {key: summarize(start, fetch(start)) for key, start in WINDOWS.items()}
    OUT.write_text(json.dumps(data, indent=2, allow_nan=False) + '\n')
