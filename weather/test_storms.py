"""Offline checks for station alignment, source flags and archived replay values."""
from datetime import datetime, timedelta
import json
import math
from pathlib import Path
import unittest

import noaa
from storms import LCD, WINDOWS, rain, rain_url, water


DATA = Path(__file__).resolve().parents[1] / 'data'


class StormLibrary(unittest.TestCase):
    def test_shipped_windows(self):
        # 24 routine rain reports (inches), maximum verified station height (m NAVD88).
        checks = dict(june=(6.37, 1.432), matthew=(11.50, 2.592), irma=(4.76, 2.494),
                      dorian=(0.45, 1.677),
                      nicole=(1.12, 1.939), idalia=(1.51, 1.511), debby=(8.52, 1.562),
                      helene=(3.27, 1.764), november=(4.40, 1.240), may=(3.14, 1.319),
                      august=(0.93, 1.504), october=(2.42, 1.664))
        records = json.loads((DATA / 'storms.json').read_text())
        self.assertEqual([r['id'] for r in records], list(WINDOWS))
        for record in records:
            event = record['id']
            with self.subTest(event=event):
                start = WINDOWS[event]
                self.assertEqual(record['initUtc'], start.isoformat() + 'Z')
                self.assertEqual(record['rainUrl'], rain_url(event, start))
                self.assertEqual([record['observedUrl'], record['predictedUrl']], noaa.urls(start))
                self.assertEqual(record['station']['id'], '8670870')
                self.assertEqual(record['datum'], 'NAVD88')
                self.assertEqual(record['stepMinutes'], 6)
                for key, size in [('rainMm', 24), ('observedM', 241), ('predictedM', 241)]:
                    self.assertEqual(len(record[key]), size)
                    self.assertTrue(all(math.isfinite(n) for n in record[key]))
                self.assertGreaterEqual(min(record['rainMm']), 0)
                self.assertAlmostEqual(sum(record['rainMm']), checks[event][0]*25.4)
                self.assertEqual(max(record['observedM']), checks[event][1])
                self.assertEqual(record['rainEndMinutes'],
                                 [53]*5 + [51] + [53]*18 if event == 'matthew' else [53]*24)
                self.assertTrue(all(record['rainMm'][i] == 0 for i in record['traceIndices']))
                inferred = dict(idalia=[79], debby=[161, 162, 163], october=[68, 69])
                rates = dict(november=[78, 79], august=[90, 91], october=[11, 12, 29, 30])
                self.assertEqual(record['inferredIndices'], inferred.get(event, []))
                self.assertEqual(record['rateFlagIndices'], rates.get(event, []))
                if event == 'debby':
                    reference = json.loads((DATA / 'pulaski.json').read_text())
                    for key in ('initUtc', 'observedM', 'predictedM'):
                        self.assertEqual(record[key], reference[key])

    def test_iem_missing_duplicate_and_trace(self):
        start = datetime(2024, 11, 7)
        url = rain_url('november', start)
        header = 'station,valid,p01i,metar\n'
        rows = [f'SAV,2024-11-07 {hour:02}:53,0.10,KSAV AO2\n' for hour in range(24)]
        rows[1] = rows[1].replace('0.10', 'T')
        source = header + ''.join(rows)
        result = rain(start, url, source)
        self.assertEqual(result['traceIndices'], [1])
        self.assertEqual(result['rainMm'], [2.54, 0.0] + [2.54]*22)
        for invalid in [source.replace(rows[0], ''), source + rows[0],
                        source.replace('AO2', 'PNO'), source.replace('AO2', 'P////'),
                        source.replace('0.10', 'M'), source.replace('0.10', ''),
                        source.replace('0.10', '-1.00'), source.replace('SAV,', 'CHS,')]:
            with self.assertRaises(ValueError):
                rain(start, url, invalid)

    def test_lcd_standard_time_even_in_summer(self):
        start = WINDOWS['matthew']
        local = datetime(2016, 10, 7, 7, 53)
        source = 'STATION,DATE,REPORT_TYPE,HourlyPrecipitation\n'
        for i in range(24):
            stamp = (local + timedelta(hours=i)).isoformat()
            source += f'72207003822,{stamp},FM-15,0.12\n72207003822,{stamp},FM-16,0.02\n'
        self.assertEqual(rain(start, LCD, source)['rainMm'], [3.048]*24)
        with self.assertRaises(ValueError):
            rain(start, LCD, source.replace('0.12', '0.12s'))

    def test_tides_must_align_and_be_verified(self):
        start = WINDOWS['matthew']
        rows = [dict(t=(start+timedelta(minutes=i*6)).strftime('%Y-%m-%d %H:%M'),
                     v='0.1', q='v', f='0,0,0,0') for i in range(241)]
        rows[0]['f'] = '1,0,0,0'
        rows[2]['f'] = '0,0,1,0'
        pred = dict(predictions=[dict(t=r['t'], v='0.05') for r in rows])
        obs = dict(metadata=dict(id='8670870'), data=rows)
        result = water(start, obs, pred)
        self.assertEqual(result['inferredIndices'], [0])
        self.assertEqual(result['rateFlagIndices'], [2])
        for invalid in [dict(v='nan'), dict(q='p'), dict(f='0,1,0,0'), dict(t=rows[1]['t'])]:
            with self.assertRaises(ValueError):
                water(start, dict(obs, data=[dict(rows[0], **invalid)] + rows[1:]), pred)
        with self.assertRaises(ValueError):
            water(start, obs, dict(predictions=pred['predictions'][:-1]))


if __name__ == '__main__':
    unittest.main()
