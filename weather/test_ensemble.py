"""Offline checks for the Forecast Challenge converter. All examples are synthetic."""
import csv
import io
import json
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import warnings

import ensemble
from wn3 import FIELDS, utc

try:
    import numpy as np
    import obstore
    import xarray as xr
    import zarr
except ImportError:
    xr = None

INIT = '2024-08-05T12:00:00Z'


def series(ids=(63, 0)):
    return [
        dict(product=ensemble.PRODUCT, site='savannah', init_utc=INIT,
             valid_utc=f'2024-08-0{5+(h+12)//24}T{(h+12)%24:02}:00:00Z',
             lead_hours=str(h), latitude='32.1', longitude='-81.1', statistic='',
             member=str(i), unit='m', total_precipitation_1hr=str(h/1000 if i else 0))
        for h in range(24, 0, -1) for i in ids
    ]


def csv_text(rows):
    stream = io.StringIO()
    writer = csv.DictWriter(stream, fieldnames=FIELDS[::-1])
    writer.writeheader()
    writer.writerows(rows)
    return stream.getvalue()


def converted(rows):
    return ensemble.convert(io.StringIO(csv_text(rows)))


class TestPacks(unittest.TestCase):
    def test_cli(self):
        with TemporaryDirectory() as temp:
            src = Path(temp)/'point.csv'
            src.write_text(csv_text(series()), encoding='utf-8-sig')
            out = Path(temp)/'weather.json'
            command = [sys.executable, str(Path(__file__).with_name('ensemble.py')), str(src),
                       '--out', str(out)]
            result = run(command, text=True, capture_output=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            data = json.loads(out.read_text())
            self.assertEqual(data['schema'], 'tideway-ensemble/v1')
            self.assertEqual(data['model'], 'WeatherNext 3')
            self.assertEqual(data['site'], 'savannah')
            self.assertEqual(data['initUtc'], INIT)
            self.assertEqual(data['samplePoint'], {'lat': 32.1, 'lon': -81.1})
            self.assertEqual(data['members'], [{'id': 0, 'rainMm': [0]*24},
                                               {'id': 63, 'rainMm': list(range(1, 25))}])
            self.assertEqual(data['sourceBand'], ensemble.BAND)
            self.assertIn('Google', data['attribution'])
            src.write_text(csv_text(series(range(64))))
            self.assertNotEqual(run(command, capture_output=True).returncode, 0)
            self.assertEqual(json.loads(out.read_text()), data)

    def test_pin_64(self):
        rows = series(range(64))
        for row in rows:
            row.update(site='pin', latitude='32', longitude='-81.100006')
        data = converted(rows)
        self.assertEqual(data['samplePoint'], {'lat': 32, 'lon': -81.1})
        self.assertEqual([m['id'] for m in data['members']], list(range(64)))

    def test_malformed(self):
        for patch_row in [
            dict(member='', statistic='mean'), dict(member='64'), dict(statistic='p90'),
            dict(latitude='32.08'), dict(site='pin', latitude='32'), dict(longitude='278.9'),
            dict(init_utc='2024-08-05T06:00:00Z', valid_utc='2024-08-06T06:00:00Z'),
            dict(unit='mm'), dict(total_precipitation_1hr='NaN'), dict(total_precipitation_1hr='1'),
            dict(total_precipitation_1hr='-0.1'), dict(lead_hours='2'),
        ]:
            with self.subTest(override=patch_row), self.assertRaises(ValueError):
                rows = series()
                rows[0].update(patch_row)
                converted(rows)
        for rows in [[], series((2,)), series()[:-1], series() + [series()[0]]]:
            with self.assertRaises(ValueError):
                converted(rows)
        rows = series()
        for row in rows:
            row.update(latitude='32.08')
        with self.assertRaisesRegex(ValueError, 'nearest'):
            converted(rows)

    def test_gcs_preflight(self):
        with self.assertRaisesRegex(ValueError, 'Requester Pays'):
            ensemble.from_gcs('bad project', 'pin', utc(INIT))
        with self.assertRaisesRegex(ValueError, 'canonical archive'):
            ensemble.from_gcs('test-12345', 'pin', utc('2024-08-05T03:00:00Z'))


@unittest.skipIf(xr is None, 'optional GCS packages missing')
class TestCanonical(unittest.TestCase):
    def setUp(self):
        leads = np.arange(1, 49).astype('timedelta64[h]')
        rainfall = np.zeros((1, 48, 64, 2, 2), dtype=float)
        rainfall[0, :, :, 1, 1] = np.arange(1, 49)[:, None]/1000
        rainfall[0, :, 0, 1, 1] = 0
        self.ds = xr.Dataset(
            {ensemble.BAND: (('init_time', 'lead_time', 'sample', 'lat', 'lon'),
                             rainfall, {'units': 'm'})},
            coords={
                'init_time': [np.datetime64(INIT[:-1])], 'lead_time': leads,
                'is_processed': ('init_time', [True]),
                'max_lead_hours': ('init_time', [np.timedelta64(48, 'h')]),
                'lat': np.array([32.0, 32.1], dtype='float32'),
                'lon': np.array([278.8, 278.9], dtype='float32'),
            })

    def test_gcs_read_only_local_zarr(self):
        # Exercise the real selection, time decoding and object store on synthetic data.
        memory = obstore.store.MemoryStore()
        with warnings.catch_warnings():
            warnings.filterwarnings('ignore', message='Consolidated metadata.*')
            self.ds.to_zarr(zarr.storage.ObjectStore(memory), group=ensemble.GROUP,
                            consolidated=True, zarr_format=3)
            with patch.object(obstore.store, 'GCSStore', return_value=memory) as gcs:
                data = ensemble.from_gcs('test-12345', 'savannah', utc(INIT))
        self.assertEqual(gcs.call_args.kwargs['client_options']['default_headers'],
                         {'x-goog-user-project': 'test-12345'})
        self.assertEqual(data, converted(series(range(64))))

    def test_missing_and_invalid_data(self):
        for dataset in [
            self.ds.isel(sample=slice(0, 63)), self.ds.isel(lead_time=slice(1, None)),
            self.ds.assign_coords(is_processed=('init_time', [False])),
            self.ds.assign_coords(max_lead_hours=('init_time', [np.timedelta64(12, 'h')])),
            self.ds.assign_coords(lon=[-81.2, -81.1]).isel(lat=[0]),
        ]:
            with self.assertRaises(ValueError):
                ensemble.extract(dataset, 'savannah', utc(INIT))
        self.ds[ensemble.BAND].values[0, 3, 4, 1, 1] = np.nan
        with self.assertRaisesRegex(ValueError, 'hour 4'):
            ensemble.extract(self.ds, 'savannah', utc(INIT))


if __name__ == '__main__':
    unittest.main()
