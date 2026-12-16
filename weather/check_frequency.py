"""Verify NOAA Atlas 14 24-hour AMS depths from saved PFDS responses, offline.

Run from the app root with Python 3.9+. --emit prints JSON to stdout only.
"""
import argparse
import ast
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
YEARS = (2, 5, 10, 25, 50, 100, 200, 500, 1000)
SITES = {"savannah": ("32.0785", "-81.0912"), "pin": ("31.9560", "-81.0902")}
# NOAA PFDS pfds_map_cont.html identifies 24-hr cells as 9-0, 9-1, ...
# code/code_gen_16.js uses 1/2 ... 1/1000 in that order for the AMS table.
ROW = 9


def read_site(site, coordinates):
    path = ROOT / "atlas14" / (site + ".txt")
    # Read literal values only. The service returns JavaScript assignments.
    fields = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            key, value = line.strip().rstrip(";").split(" = ", 1)
            fields[key] = ast.literal_eval(value)
    lat, lon = coordinates
    required = dict(result="values", file="se_ams.h5", lat=lat, lon=lon,
                    type="pf", ser="ams", datatype="depth", unit="english",
                    volume="9", version="2")
    for key, expected in required.items():
        if fields.get(key) != expected:
            raise ValueError(f"{site} invalid PFDS {key}, expected {expected}")
    series = {}
    for name, key in [("inches", "quantiles"), ("low", "lower"), ("high", "upper")]:
        row = [float(v) for v in fields[key][ROW]]
        if len(row) != len(YEARS) or not all(0 < a < b for a, b in zip(row, row[1:])):
            raise ValueError(f"{site} invalid 24-hour row for {key}")
        series[name] = row
    table = dict(lat=float(lat), lon=float(lon))
    for i, year in enumerate(YEARS):
        item = {name: row[i] for name, row in series.items()}
        if not item["low"] < item["inches"] < item["high"]:
            raise ValueError(f"{site} invalid limits for {year} years")
        item["aep"] = 1 / year
        table[str(year)] = item
    return table


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--emit", action="store_true", help="print a rebuilt table")
    args = parser.parse_args()
    data = {site: read_site(site, coords) for site, coords in SITES.items()}
    if args.emit:
        print(json.dumps(data, indent=2))
        return
    bundled = json.loads((ROOT.parent / "data" / "frequency.json").read_text(encoding="utf-8"))
    if bundled != data:
        raise SystemExit("Bundled frequency.json differs from the NOAA responses. Inspect --emit.")
    print("Verified both NOAA Atlas 14 sites, 18 point estimates, 36 limits and 18 annual chances.")


if __name__ == "__main__":
    main()
