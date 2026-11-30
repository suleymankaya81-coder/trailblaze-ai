import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import migrate_price_phrases as m  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


class MigratePricePhrases(unittest.TestCase):
    def test_keys_and_values_use_the_shared_format(self):
        out, n = m.migrate({"Est. from $45/day": "Ca. ab 45 $/Tag", "Check live price": "Live-Preis prüfen"}, "de")
        self.assertEqual(n, 2)
        self.assertEqual(out["Est. from US$45 / day"], "Geschätzt ab 45 US$ / Tag")
        self.assertEqual(out["Check for price"], "Preis prüfen")
        out, _ = m.migrate({"Est. from $110/night · typical rate.": "Est. à partir de 110 $/nuit · tarif typique."}, "fr")
        self.assertEqual(out["Est. from US$110 / night · typical rate."], "Estimation dès 110 US$ / nuit · tarif typique.")

    def test_stored_tables_are_already_migrated(self):
        for loc in ("de", "fr"):
            table = json.load(open(os.path.join(ROOT, f"src/lib/i18n/phrases.{loc}.generated.json"), encoding="utf8"))
            _, n = m.migrate(table, loc)
            self.assertEqual(n, 0, loc)


if __name__ == "__main__":
    unittest.main()
