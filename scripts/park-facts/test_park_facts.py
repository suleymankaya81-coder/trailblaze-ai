"""Rule tests for the park-facts extractor (synthetic pages; no network, no cache)."""
import json
import os
import sys
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))
import common  # noqa: E402
import extract as x  # noqa: E402
from htmltext import page_blocks  # noqa: E402

NPS = "https://www.nps.gov/test/planyourvisit/x.htm"
REC = "https://www.recreation.gov/camping/campgrounds/1"

FEES = """<html><body><div id="main">
<div class="FeesPassesFeesItem"><h3><button><div class="FeesPassesFeesItem__HeaderText">Private Vehicle<div class="FeesPassesFeesItem__Cost">$35.00</div></div></button></h3>
<div class="FeesPassesFeesItem__Description">Valid for seven days.</div></div>
<div class="FeesPassesFeesItem"><div class="FeesPassesFeesItem__HeaderText">Commercial Van (7-15 seats)<div class="FeesPassesFeesItem__Cost">$75.00</div></div></div>
<div class="FeesPassesPassesItem"><h3 class="FeesPassesPassesItem__Title">Annual Entrance - Park</h3><div class="FeesPassesPassesItem__Cost">$70.00</div>
<div class="FeesPassesPassesItem__Description">Valid for one year. Not transferable.</div></div>
</div><div>Last updated: November 25, 2025</div></body></html>"""


def page(html, url=NPS, day="2026-11-30"):
    return x.Page(url, html, day)


class Blocks(unittest.TestCase):
    def test_nested_markup_and_footer(self):
        html = '<div id="main"><h1>T</h1><p><ul><li><p>One. Two.</p></li></ul></p><table><tr><td>a</td><td>b</td></tr></table><h2>Park footer</h2><p>x</p></div>'
        self.assertEqual(page_blocks(html), [("h1", "T"), ("p", "One. Two."), ("tr", "a | b")])


class Sentences(unittest.TestCase):
    def test_sentence_is_verbatim_and_unique(self):
        p = page('<div id="main"><p>Intro. Vehicle reservations cost $6. They are sold online.</p></div>')
        self.assertEqual(p.sentence(r"^Vehicle reservations cost"), "Vehicle reservations cost $6.")
        self.assertEqual(p.sentence(r"^Vehicle reservations cost", 2), "Vehicle reservations cost $6. They are sold online.")

    def test_two_different_answers_give_nothing(self):
        p = page('<div id="main"><p>The fee is $5.</p><p>The fee is $7.</p></div>')
        self.assertIsNone(p.sentence(r"^The fee is"))

    def test_rows_after_header(self):
        p = page('<div id="main"><table><tr><td>Release Date</td><td>Reservation Dates</td></tr><tr><td>May 1</td><td>May 22 - June 30</td></tr></table><p>end</p></div>')
        self.assertEqual(p.rows_after(r"^Release Date \\| Reservation Dates$"), [["May 1", "May 22 - June 30"]])


class Fees(unittest.TestCase):
    def test_structured_fee_items(self):
        c = x.Collector("test", "Test")
        f = x.fees(c, page(FEES))
        self.assertEqual([(e["label"]["value"], e["price"]["value"]) for e in f["entries"]], [("Private Vehicle", "$35.00")])
        self.assertEqual(f["entries"][0]["detail"]["extraction"], "verbatim")
        self.assertEqual(f["annual_pass"]["price"]["value"], "$70.00")
        self.assertEqual(f["annual_pass"]["detail"]["value"], "Valid for one year.")
        self.assertEqual(f["entries"][0]["price"]["source_url"], NPS)
        self.assertEqual(f["entries"][0]["price"]["retrieved_on"], "2026-11-30")

    def test_no_items_is_a_gap(self):
        c = x.Collector("test", "Test")
        self.assertIsNone(x.fees(c, page('<div id="main"><p>nothing</p></div>')))
        self.assertTrue(any(g[0] == "fees" for g in c.gaps))

    def test_no_entrance_pass_sentence(self):
        # park-facts-wave3: a park whose fees page states no entrance pass is needed at all (no fee items on
        # the page) -- entries stays [], and the verbatim sentence is kept as fees.no_entrance_pass instead of
        # the page being treated as a gap.
        c = x.Collector("test", "Test")
        html = '<div id="main"><p>An entrance pass is not required to access Test National Park.</p></div>'
        f = x.fees(c, page(html))
        self.assertIsNotNone(f)
        self.assertEqual(f["entries"], [])
        self.assertEqual(f["no_entrance_pass"]["value"], "An entrance pass is not required to access Test National Park.")
        self.assertEqual(f["no_entrance_pass"]["extraction"], "verbatim")
        self.assertFalse(any(g[0] == "fees" for g in c.gaps))

    def test_no_entrance_pass_requires_the_exact_sentence(self):
        # A page with neither fee items nor the exact free-entry sentence is still a gap -- the new branch
        # must not swallow every fee-less page as "free".
        c = x.Collector("test", "Test")
        self.assertIsNone(x.fees(c, page('<div id="main"><p>Fees vary by season; check the park website.</p></div>')))


class PaidExtra(unittest.TestCase):
    """pilot-wave-3 update B: fees.paid_extra is added by a one-off data script, not by a new extractor
    rule -- these tests cover the shared shape validator (fact_is_valid/fees_schema_ok) that script uses
    before writing, and that any future park-facts file must satisfy."""

    def valid_fact(self, value="To go into the cave, you must purchase a tour ticket.", url="https://www.nps.gov/maca/planyourvisit/cave-tours.htm"):
        return {"value": value, "source_url": url, "retrieved_on": "2026-12-15", "extraction": "verbatim"}

    def test_fact_is_valid_accepts_a_well_formed_fact(self):
        self.assertTrue(x.fact_is_valid(self.valid_fact()))

    def test_fact_is_valid_rejects_missing_source_url_bad_date_or_unofficial_host(self):
        self.assertFalse(x.fact_is_valid({**self.valid_fact(), "source_url": None}))
        self.assertFalse(x.fact_is_valid({**self.valid_fact(), "retrieved_on": "12/15/2026"}))
        self.assertFalse(x.fact_is_valid({**self.valid_fact(), "source_url": "https://example.com/x"}))
        self.assertFalse(x.fact_is_valid({**self.valid_fact(), "value": ""}))
        self.assertFalse(x.fact_is_valid(None))

    def test_paid_extra_valid_alongside_no_entrance_pass(self):
        fees = {"official_url": self.valid_fact(), "entries": [], "no_entrance_pass": self.valid_fact("An entrance pass is not required to access Mammoth Cave National Park."), "paid_extra": self.valid_fact()}
        self.assertTrue(x.fees_schema_ok(fees))

    def test_paid_extra_valid_alongside_priced_entries(self):
        fees = {"official_url": self.valid_fact(), "entries": [{"label": self.valid_fact("Private Vehicle"), "price": self.valid_fact("$35.00")}], "paid_extra": self.valid_fact()}
        self.assertTrue(x.fees_schema_ok(fees))

    def test_negative_paid_extra_alone_fails(self):
        # No entrance fee items and no no_entrance_pass sentence -- paid_extra must not stand on its own.
        fees = {"official_url": self.valid_fact(), "entries": [], "paid_extra": self.valid_fact()}
        self.assertFalse(x.fees_schema_ok(fees))

    def test_negative_malformed_paid_extra_fails_even_with_no_entrance_pass(self):
        fees = {"official_url": self.valid_fact(), "entries": [], "no_entrance_pass": self.valid_fact("An entrance pass is not required to access Mammoth Cave National Park."), "paid_extra": {**self.valid_fact(), "source_url": "https://example.com"}}
        self.assertFalse(x.fees_schema_ok(fees))

    def test_real_mammoth_cave_and_wind_cave_files_match_the_schema(self):
        # Integration check against this task's actual output files.
        root = Path(x.ROOT) / "src" / "data" / "park-facts"
        for slug, sentence in (("mammoth-cave-national-park", "To go into the cave, you must purchase a tour ticket."), ("wind-cave-national-park", "To go into the cave, you must purchase a ticket.")):
            data = json.loads((root / f"{slug}.json").read_text(encoding="utf8"))
            self.assertTrue(x.fees_schema_ok(data["fees"]), slug)
            self.assertEqual(data["fees"]["paid_extra"]["value"], sentence)
            self.assertEqual(data["fees"]["paid_extra"]["extraction"], "verbatim")


class Campgrounds(unittest.TestCase):
    def test_gateway_filter(self):
        html = '<a href="/camping/campgrounds/1">Blackwoods Campground</a><a href="/camping/campgrounds/2">Apgar Group Sites</a><a href="/camping/campgrounds/3">Big Creek Horse Camp</a><a href="/camping/campgrounds/1">Blackwoods Campground</a>'
        self.assertEqual(common.gateway_campgrounds(html), [("Blackwoods Campground", "https://www.recreation.gov/camping/campgrounds/1")])

    def test_outdated_year(self):
        self.assertTrue(x.stale_year("Season Dates: May 2 through Oct 20, 2025", "2026-11-30"))
        self.assertFalse(x.stale_year("Open year-round", "2026-11-30"))
        self.assertFalse(x.stale_year("5/7 – 9/12 (2027 dates)", "2026-11-30"))

    def test_listing_rules(self):
        ld = '{"@type":"Campground","name":"Test Campground","description":"Sites are released six months in advance on the first of each month. Five Group Sites are reservable in advance.","amenityFeature":[{"name":"Dump Station","value":true}],"makesOffer":{"url":"https://www.recreation.gov/camping/campgrounds/1"}}'
        body = ('<script type="application/ld+json">' + ld + '</script><p>Vehicle and vehicle combinations longer than 21 feet are prohibited between the parking area and the campground.</p>'
                '<p>Most campsites can accommodate RVs up to 30 feet.</p><p>The grocery store opens on May 21.</p>'
                '<ul><li><a href="/camping/campsites/1">Site A1, Loop A, Type Standard Electric</a></li><li><a href="/camping/campsites/2">Site A2, Loop A, Type Tent Only Nonelectric</a></li></ul>')
        c = x.Collector("test", "Test")
        c.pages[REC] = page(body, REC)
        cg = x.recgov_campground(c, "Test Campground", REC, ["Test Campground", "Other Campground"])
        self.assertEqual(cg["reservation_system"]["value"], "Recreation.gov")
        self.assertEqual(cg["reservation_window"]["value"], "Sites are released six months in advance on the first of each month.")
        self.assertEqual(cg["sites"]["value"], 2)
        self.assertEqual(cg["hookups"]["value"], "1 of 2 listed sites are electric sites")
        self.assertEqual(cg["dump_station"]["value"], "Dump station listed")
        self.assertEqual(cg["rv_limit"]["value"], "Most campsites can accommodate RVs up to 30 feet.")
        self.assertNotIn("season", cg)  # the store opening is not a campground season


if __name__ == "__main__":
    unittest.main()
