import json
import math
import unittest
from pathlib import Path
from earth_engine import export, validate_run

STAMP = '2024-08-05T12:00:00Z'


class Weather(unittest.TestCase):
    def test_backwards_wn2(self):
        rows = [{'hour': h, 'metres': h / 1000} for h in [24, 18, 12, 6]]
        data = export(2, STAMP, rows)
        self.assertEqual(data['rainMm'], [1]*6 + [2]*6 + [3]*6 + [4]*6)
        self.assertEqual(sum(data['rainMm']), 60)

    def test_wn3(self):
        rows = [{'hour': h, 'metres': h / 1000} for h in range(1, 25)]
        self.assertEqual(export(3, STAMP, rows)['rainMm'], list(range(1, 25)))

    def test_malformed(self):
        valid = [{'hour': h, 'metres': .001} for h in [6, 12, 18, 24]]
        for rows in (valid[1:], valid + [valid[0]], valid + [{'hour': 3, 'metres': 0}]):
            with self.assertRaises(ValueError):
                export(2, STAMP, rows)
        for bad in [None, math.nan, math.inf, -.01, True, '6']:
            with self.assertRaises(ValueError):
                export(2, STAMP, valid[:3] + [{'hour': 24, 'metres': bad}])

    def test_invalid_dates(self):
        for stamp in ['2024-08-05T11:00:00Z', '2023-08-05T12:00:00Z', '2099-08-05T12:00:00Z']:
            with self.assertRaises(ValueError):
                validate_run(3, stamp)

    def test_boundary(self):
        data = json.loads(Path(__file__).with_name('pulaski.json').read_text())
        self.assertEqual(data['initUtc'], STAMP)
        self.assertEqual(data['datum'], 'NAVD88')
        self.assertEqual(data['stepMinutes'], 6)
        for name in ['observedM', 'predictedM']:
            self.assertEqual(len(data[name]), 241)
            self.assertTrue(all(math.isfinite(x) for x in data[name]))
        self.assertEqual(data['inferredIndices'], [161,162,163])
        self.assertEqual(max(data['observedM']), 1.562)
        self.assertEqual(data['observedM'][143], 1.562)

    def test_hindcast(self):
        data = json.loads(Path(__file__).with_name('debby.json').read_text())
        self.assertEqual(data['model'], 'WeatherNext 2 Mini')
        self.assertEqual(data['initUtc'], STAMP)
        self.assertEqual(data['memberSeeds'], [7, 8, 9, 10])
        self.assertEqual(data['members'], 4)
        self.assertEqual(len(data['rainMm']), 24)
        self.assertEqual(len(data['memberTotalsMm']), 4)
        self.assertEqual(len(data['memberRain6hMm']), 4)
        for row, total in zip(data['memberRain6hMm'], data['memberTotalsMm']):
            self.assertEqual(len(row), 4)
            self.assertTrue(all(math.isfinite(x) and x >= 0 for x in row))
            self.assertAlmostEqual(sum(row), total, places=5)
        for i, mm in enumerate(data['rainMm']):
            expected = sum(m[i//6] for m in data['memberRain6hMm'])/4/6
            self.assertAlmostEqual(mm, expected, places=5)
        self.assertAlmostEqual(sum(data['rainMm']), sum(data['memberTotalsMm'])/4, places=4)


if __name__ == '__main__':
    unittest.main()
