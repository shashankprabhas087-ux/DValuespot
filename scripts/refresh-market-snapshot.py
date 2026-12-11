"""Build the offline market snapshot from NSE end-of-day reports."""
import argparse
import csv
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from io import StringIO
from pathlib import Path
from urllib.request import urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = "https://archives.nseindia.com"
INDICES = {"Nifty 50": "NIFTY", "Nifty Bank": "BANK", "Nifty IT": "IT", "Nifty Next 50": "NEXT"}
SYMBOLS = set(re.findall(r'^\s*\["([^"]+)",', (ROOT / "src/data/stocks.ts").read_text(), re.M))


def quotes(day, index, folder):
    stamp = day.strftime("%d%m%Y")
    path = (
        f"content/indices/ind_close_all_{stamp}.csv"
        if index
        else f"products/content/sec_bhavdata_full_{stamp}.csv"
    )
    try:
        if folder:
            data = (folder / f"{day}-{'indices' if index else 'stocks'}.csv").read_text()
        else:
            with urlopen(f"{ARCHIVE}/{path}", timeout=12) as response:
                data = response.read().decode()
    except OSError:
        return {}

    rows = {}
    for row in csv.reader(StringIO(data), skipinitialspace=True):
        key = row[0] if row else ""
        try:
            if index and key in INDICES and row[1] == day.strftime("%d-%m-%Y"):
                value = float(row[5])
                rows[INDICES[key]] = [
                    str(day), value, round(value - float(row[6]), 2), int(row[8]),
                    float(row[2]), float(row[3]), float(row[4]),
                ]
            if not index and key in SYMBOLS and row[1] == "EQ" and row[2].lower() == day.strftime("%d-%b-%Y").lower():
                rows[key] = [
                    str(day), float(row[8]), float(row[3]), int(row[10]),
                    float(row[4]), float(row[5]), float(row[6]),
                ]
        except (ValueError, IndexError):
            continue
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-cache", type=Path, help="Read previously downloaded CSV files")
    args = parser.parse_args()
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date()
    days = [today - timedelta(days=offset) for offset in range(99, -1, -1)]
    days = [day for day in days if day.weekday() < 5]
    snapshot = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        for group, index in (("indices", True), ("equities", False)):
            bars = {}
            reports = list(pool.map(lambda day: quotes(day, index, args.from_cache), days))
            if not reports[-4:] or not any(reports[-4:]):
                raise SystemExit(f"Recent NSE {group} reports could not be loaded")
            for report in reports:
                for key, row in report.items():
                    bars.setdefault(key, []).append(row)
            snapshot[group] = dict(sorted(bars.items()))
    (ROOT / "src/data/nse-snapshot.json").write_text(json.dumps(snapshot, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
