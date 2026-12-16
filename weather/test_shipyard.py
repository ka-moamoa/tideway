import json
import unittest
from datetime import datetime, timedelta
from unittest.mock import patch

from shipyard import FIELDS, OUT, UTC, fetch, summarize, url

START = datetime(2024, 8, 5, 12)
HEADER = FIELDS + '\nUTC,m,\n'


class Shipyard(unittest.TestCase):
    def test_quality_ties_and_edge_gaps(self):
        data = summarize(START, HEADER + (
            '2024-08-05T13:00:00Z,10,4\n'
            '2024-08-05T14:00:00Z,9,3\n'
            '2024-08-05T15:00:00Z,8,2\n'
            '2024-08-05T16:00:00Z,NaN,1\n'
            '2024-08-05T17:00:00Z,-1.1,1\n'
            '2024-08-05T16:00:01Z,-1.1,1\n'))
        self.assertEqual((data['passed'], data['total']), (2, 6))
        self.assertEqual(data['peakUtc'], '2024-08-05T16:00:01Z')
        self.assertEqual(data['startGapMinutes'], 241)
        self.assertEqual(data['maxGapMinutes'], 1140)
        self.assertEqual(data['endGapMinutes'], 1140)

    def test_no_usable_readings(self):
        for body in (None, HEADER + '2024-08-05T13:00:00Z,NaN,9\n'):
            data = summarize(START, body)
            self.assertIsNone(data['peakUtc'])
            self.assertEqual(data['maxGapMinutes'], 1440)
            self.assertTrue(data['note'])

    def test_gap_adjacent_to_high(self):
        data = summarize(START, HEADER + (
            '2024-08-05T12:05:00Z,-2.2,1\n'
            '2024-08-05T18:05:00Z,-1.9,1\n'
            '2024-08-05T18:10:00Z,-2.0,1\n'))
        self.assertIn('gap', data['note'])

    def test_fail_on_bad_response(self):
        with patch('shipyard.subprocess.check_output', return_value='Unknown dataset\n404'):
            with self.assertRaises(ValueError):
                fetch(START)
        for body in ('Bad response', HEADER + '2023-08-05T13:00:00Z,1.0,1\n'):
            with self.assertRaises(ValueError):
                summarize(START, body)

    def test_bundled_windows(self):
        from storms import WINDOWS

        data = json.loads(OUT.read_text())
        self.assertEqual(set(data), set(WINDOWS))
        for key, start in WINDOWS.items():
            s = data[key]
            self.assertLessEqual(s['passed'], s['total'])
            self.assertLessEqual(max(s['startGapMinutes'], s['endGapMinutes']), s['maxGapMinutes'])
            if s['passed']:
                self.assertEqual(s['url'], url(start))
                self.assertTrue(start <= datetime.strptime(s['peakUtc'], UTC) <= start + timedelta(days=1))
            else:
                self.assertIsNone(s['peakUtc'])
                self.assertTrue(s['note'])


if __name__ == '__main__':
    unittest.main()
