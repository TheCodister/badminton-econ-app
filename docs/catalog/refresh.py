"""Refresh the offline Yonex comparison. Public GETs only. Python 3.9+."""
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen

REPORT = Path(__file__).with_name("report.html")
API = "https://badminton-econ-app-express-backend.vercel.app"
FEEDS = {
    "rackets": ("badminton-racquets", "Badminton Racquet"),
    "shoes": ("badminton-shoes", "Badminton Footwear"),
    "shuttlecocks": ("shuttlecocks", "Badminton Shuttlecocks"),
}
START = '<script type="application/json" id="snapshot">'
END = "</script>"


def fetch(url):
    with urlopen(url, timeout=20) as response:
        data = response.read(2_000_001)
    if len(data) > 2_000_000:
        raise ValueError(f"Unexpected response size from {url}")
    return data


def name_key(title):
    # A hint for a human. Never collapse generations or merge products by name.
    return re.sub(r"[^A-Z0-9]", "", title.upper().removeprefix("YONEX ").removesuffix(" (STRUNG)"))


def parse(data, category):
    if b"<!DOCTYPE" in data.upper():
        raise ValueError("Unexpected document type")
    root = ET.fromstring(data)
    entries = root.findall("{*}entry")
    if not entries:
        raise ValueError(f"Empty {category} feed")
    for entry in entries:
        if entry.findtext("{*}type") != FEEDS[category][1]:
            raise ValueError(f"Unexpected category in {category}")
        source_id = entry.findtext("{*}id", "").split("/")[-1]
        link = entry.find("{*}link[@rel='alternate']").get("href")
        title = entry.findtext("{*}title", "").strip()
        published = datetime.fromisoformat(entry.findtext("{*}published").replace("Z", "+00:00"))
        if not (source_id.isdigit() and title and published.tzinfo and
                re.fullmatch(r"https://www\.yonex\.com/products/[\w-]+", link)):
            raise ValueError(f"Unexpected identity in {category}")
        options = []
        for item in entry.findall("{*}variant"):
            price = item.find("{*}price")
            options.append([item.findtext("{*}title", "").strip(), item.findtext("{*}sku", "").strip(),
                            price.get("currency"), price.text])
        if not options:
            raise ValueError(f"Missing variants for {source_id}")
        yield dict(id=source_id, name=title, category=category, url=link,
                   date=published.astimezone(timezone.utc).isoformat(), variants=sorted(options))


def scan(previous, get=fetch):
    history = dict(previous.get("history", {}))
    rows, ids, stock = [], set(), Counter()
    for category, (slug, _) in FEEDS.items():
        feed = get(f"https://www.yonex.com/collections/{slug}.atom")
        catalog = json.loads(get(f"{API}/{category}?brand=YONEX&limit=100"))
        products = [item["product"] for item in catalog["data"]]
        if (not products or len(products) != catalog["total"] or
                any(p["brand"] != "YONEX" for p in products)):
            raise ValueError(f"Check catalog filter and pagination for {category}")
        stock["catalog"] += len(products)
        stock["conflicts"] += sum(p["stock"] > 0 and p["status"] == "UNAVAILABLE" for p in products)
        for row in parse(feed, category):
            key = row["id"]
            if key in ids:
                raise ValueError(f"Duplicate source ID {key}")
            ids.add(key)
            digest = hashlib.sha256(json.dumps(row, sort_keys=True).encode()).hexdigest()
            row["change"] = ("Baseline" if not previous else "First seen" if key not in history
                             else "Changed" if history[key] != digest else "Unchanged")
            history[key] = digest
            row["matches"] = [p["product_name"] for p in products
                              if name_key(p["product_name"]) == name_key(row["name"])]
            rows.append(row)
    rows.sort(key=lambda r: r["date"], reverse=True)
    return dict(at=datetime.now(timezone.utc).isoformat(), rows=rows, history=history, **stock)


def refresh(report=REPORT, get=fetch):
    before, rest = report.read_text(encoding="utf8").split(START, 1)
    old, after = rest.split(END, 1)
    result = scan(json.loads(old), get)
    # External text stays inside a JSON block. The UI renders fields as text nodes.
    payload = json.dumps(result, separators=(",", ":")).replace("<", r"\u003c")
    temp = report.with_suffix(".html.tmp")
    temp.write_text(before + START + payload + END + after, encoding="utf8")
    temp.replace(report)
    print(report, Counter(row["change"] for row in result["rows"]))


if __name__ == "__main__":
    refresh()
