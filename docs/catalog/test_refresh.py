"""Offline checks for the local report. Run python3 -B docs/catalog/test_refresh.py."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import refresh


class RefreshTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.report = Path(folder.name) / "report.html"
        self.report.write_text(refresh.START + "{}" + refresh.END)
        feeds = patch.dict(refresh.FEEDS, {"rackets": ("test", "Badminton Racquet")}, clear=True)
        feeds.start()
        self.addCleanup(feeds.stop)

    def update(self, name="TEST", key=1):
        def get(url):
            if url.endswith(".atom"):
                return f"""<feed xmlns="http://www.w3.org/2005/Atom" xmlns:s="urn:shop">
                  <entry>
                    <id>https://www.yonex.com/products/{key}</id>
                    <link rel="alternate" href="https://www.yonex.com/products/test"/>
                    <title>{name}</title><s:type>Badminton Racquet</s:type>
                    <published>2026-01-01T00:00:00Z</published>
                    <s:variant><title>Blue</title><s:price currency="JPY">0</s:price>
                    <s:sku/></s:variant>
                  </entry>
                </feed>""".encode()
            product = dict(product_name="Yonex Test", brand="YONEX", stock=5, status="UNAVAILABLE")
            return json.dumps(dict(total=1, data=[dict(product=product)])).encode()

        refresh.refresh(self.report, get)
        payload = self.report.read_text().split(refresh.START)[1].split(refresh.END)[0]
        return json.loads(payload)["rows"][0]

    def test_identity_and_history(self):
        first = self.update()
        self.assertEqual(first["change"], "Baseline")
        self.assertEqual(first["matches"], ["Yonex Test"])
        self.assertEqual(first["variants"], [["Blue", "", "JPY", "0"]])
        self.assertEqual(self.update()["change"], "Unchanged")
        self.assertEqual(self.update(key=2)["change"], "First seen")
        self.assertEqual(self.update()["change"], "Unchanged")
        renamed = self.update("TEST &lt;/script&gt;")
        self.assertEqual(renamed["change"], "Changed")
        self.assertEqual(renamed["name"], "TEST </script>")

    def test_empty_feed_preserves_snapshot(self):
        self.update()
        before = self.report.read_bytes()
        with self.assertRaisesRegex(ValueError, "Empty rackets"):
            refresh.refresh(self.report, lambda url: b"<feed/>" if url.endswith(".atom") else
                            b'{"total":1,"data":[{"product":{"brand":"YONEX","stock":0}}]}')
        self.assertEqual(self.report.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
