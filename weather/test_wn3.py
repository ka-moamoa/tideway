"""Offline CLI checks. All precipitation and dates here are synthetic."""
import csv
import json
from pathlib import Path
from subprocess import run
import sys
from tempfile import TemporaryDirectory
import unittest

CLI = Path(__file__).with_name('wn3.py')


class TestImport(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.csv = Path(tmp.name) / 'point.csv'
        self.out = Path(tmp.name) / 'point.json'
        self.rows = [
            dict(product='weathernext_3_0_0_0p1deg', site='pin', init_utc='2025-07-01T00:00:00Z',
                 valid_utc=f'2025-07-0{1+h//24}T{h%24:02}:00:00Z', lead_hours=str(h),
                 latitude='32.0', longitude='-81.1', statistic='mean', member='',
                 unit='m', total_precipitation_1hr=str(h/1000))
            for h in range(24, 0, -1)
        ]

    def invoke(self, source='bigquery', ok=True):
        with self.csv.open('w', newline='') as stream:
            writer = csv.DictWriter(stream, fieldnames=list(self.rows[0]))
            writer.writeheader()
            writer.writerows(self.rows)
        result = run([sys.executable, str(CLI), str(self.csv), '--source', source,
                      '--out', str(self.out)], text=True, capture_output=True)
        if ok:
            self.assertEqual(result.returncode, 0, result.stderr)
            return json.loads(self.out.read_text())
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertFalse(self.out.exists())

    def test_reverse_order_midnight_and_units(self):
        data = self.invoke()
        self.assertEqual(data['schema'], 'savannah-weather/v1')
        self.assertEqual(data['site'], 'pin')
        self.assertEqual(data['rainMm'], list(range(1, 25)))
        self.assertEqual(data['sourceBand'], 'total_precipitation_1hr_mean')
        self.assertIn('Google', data['attribution'])

    def test_member_zero(self):
        for row in self.rows:
            row.update(member='0', statistic='', site='savannah', latitude='32.1')
        self.invoke(ok=False)
        data = self.invoke('gcs')
        self.assertEqual(data['memberIndex'], 0)
        self.assertEqual(data['samplePoint'], {'lat': 32.1, 'lon': -81.1})

    def test_invalid(self):
        for override in [
                dict(latitude='32.1'), dict(longitude='-81.09'), dict(site='unknown'),
                dict(statistic='p50'), dict(member='4'), dict(unit='mm'),
                dict(product='weathernext_2_0_0'), dict(lead_hours='0'), dict(lead_hours='25'),
                dict(valid_utc='2025-07-01T20:00:00Z'), dict(init_utc='2025-07-01T01:00:00Z'),
                dict(init_utc='2025-07-01T03:00:00Z', valid_utc='2025-07-02T03:00:00Z'),
                *[dict(total_precipitation_1hr=x) for x in ['NaN', 'inf', '', '-.1', '1', '1e999']]]:
            with self.subTest(override=override):
                original = self.rows[0].copy()
                self.rows[0].update(override)
                self.invoke(ok=False)
                self.rows[0] = original
        self.rows.pop()
        self.invoke(ok=False)
        self.rows.append(self.rows[0].copy())
        self.invoke(ok=False)


if __name__ == '__main__':
    unittest.main()
