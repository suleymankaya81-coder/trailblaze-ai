#!/usr/bin/env python3
"""Build src/data/park-facts/<slug>.json from the cached official pages (fetch.py). No network, no AI.

Every value is a Fact: {"value", "source_url", "retrieved_on", "extraction"} where extraction is
  parsed    – taken from a structured element (CSS selector, table cell, JSON-LD, link) by an explicit rule
  verbatim  – a whole sentence copied from the page unchanged (free-text facts are never paraphrased)
A rule that finds nothing, or finds two different answers, leaves the field out and records it in gaps.md.
Season statements that name a year earlier than the retrieval year are treated as outdated and left out.

Outputs: src/data/park-facts/<slug>.json (one per site slug), scripts/park-facts/gaps.md,
scripts/park-facts/coverage.json, scripts/park-facts/snapshot.json (content hash per source page; diff.py).
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import re
import sys
from pathlib import Path

from bs4 import BeautifulSoup

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from common import cached_html, cached_meta, gateway_campgrounds, load_sources  # noqa: E402
from htmltext import clean, last_updated, page_blocks  # noqa: E402

ROOT = HERE.parent.parent
OUT = ROOT / "src" / "data" / "park-facts"
SCHEMA_VERSION = 1
MONTH = r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?"
SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9“\"(])")


class Missing(Exception):
    pass


class Page:
    def __init__(self, url: str, html: str | None = None, retrieved_on: str | None = None):
        if html is not None:  # tests: a page from a string
            meta = {"status": 200, "fetched_on": retrieved_on or "2026-11-30", "sha256": hashlib.sha256(html.encode()).hexdigest()}
        else:
            html, meta = cached_html(url), cached_meta(url)
        if html is None or meta is None:
            raise Missing(f"not fetched: {url}")
        if meta["status"] != 200:
            raise Missing(f"HTTP {meta['status']}: {url}")
        self.url = url
        self.html = html
        self.meta = meta
        self.retrieved_on = meta["fetched_on"]
        self.blocks = page_blocks(html)
        self.soup = BeautifulSoup(html, "lxml")
        self.last_updated = last_updated(html)

    # ---- Facts -------------------------------------------------------------------------------------------------
    def fact(self, value, extraction: str) -> dict:
        assert extraction in ("parsed", "verbatim", "manual-from-source")
        return {"value": value, "source_url": self.url, "retrieved_on": self.retrieved_on, "extraction": extraction}

    # ---- Rules -------------------------------------------------------------------------------------------------
    def matching(self, pattern: str, kinds: tuple[str, ...] | None = None) -> list[str]:
        rx = re.compile(pattern, re.I)
        out: list[str] = []
        for k, t in self.blocks:
            # a pattern may be anchored to the start of the block or of any sentence in it
            if (kinds is None or k in kinds) and (rx.search(t) or any(rx.search(x) for x in SENTENCE_SPLIT.split(t))):
                if t not in out:
                    out.append(t)
        return out

    def sentence(self, pattern: str, count: int = 1, kinds: tuple[str, ...] | None = None) -> str | None:
        """The sentence that contains `pattern` (plus the next count-1 sentences of the same block), verbatim.
        None when no block matches, or when two different blocks give two different sentences."""
        found: list[str] = []
        rx = re.compile(pattern, re.I)
        for block in self.matching(pattern, kinds):
            parts = SENTENCE_SPLIT.split(block)
            for i, s in enumerate(parts):
                if rx.search(s) or (i == 0 and rx.search(block) and not any(rx.search(x) for x in parts)):
                    found.append(" ".join(parts[i:i + count]).strip())
                    break
        norm = {f.rstrip(". ") for f in found}
        return found[0] if len(norm) == 1 else None

    def rows_after(self, header: str) -> list[list[str]]:
        """Table rows (cells) following the row that matches `header`, until the next non-row block or a 1-cell row."""
        rows: list[list[str]] = []
        on = False
        for k, t in self.blocks:
            if not on:
                on = k == "tr" and re.search(header, t, re.I) is not None
                continue
            if k != "tr":
                break
            cells = [c.strip() for c in t.split(" | ")]
            if len(cells) < 2:
                break
            rows.append(cells)
        return rows

    def link(self, href_pattern: str) -> str | None:
        rx = re.compile(href_pattern)
        main = self.soup.find(id="main") or self.soup
        for a in main.find_all("a", href=True):
            if rx.search(a["href"]):
                return a["href"].split("|")[0]
        return None

    def jsonld(self, type_name: str) -> dict | None:
        for s in self.soup.find_all("script", type="application/ld+json"):
            try:
                d = json.loads(s.string or "")
            except json.JSONDecodeError:
                continue
            if d.get("@type") == type_name:
                return d
        return None


class Collector:
    def __init__(self, code: str, name: str):
        self.code, self.name = code, name
        self.gaps: list[tuple[str, str]] = []
        self.pages: dict[str, Page] = {}

    def page(self, url: str) -> Page | None:
        if url not in self.pages:
            try:
                self.pages[url] = Page(url)
            except Missing as e:
                self.gap("source page", str(e))
                return None
        return self.pages[url]

    def gap(self, field: str, reason: str) -> None:
        self.gaps.append((field, reason))

    def put(self, obj: dict, key: str, page: Page | None, value, extraction: str, field_label: str, reason: str = "rule found no single answer") -> None:
        if page is not None and value not in (None, "", [], {}):
            obj[key] = page.fact(value, extraction)
        else:
            self.gap(field_label, reason)


# ---------------------------------------------------------------------------------------------------------------
# Fees (structured NPS "FeesPasses" component, identical on every park fees page)
# ---------------------------------------------------------------------------------------------------------------
FEE_TITLES = ("Private Vehicle", "Motorcycle", "Per Person")
OFFICIAL_HOSTS = ("www.nps.gov", "www.recreation.gov")


def fact_is_valid(f: dict | None) -> bool:
    """Same invariant as src/lib/data/parkFacts.ts's isFact(): a non-empty value, an official https source
    URL and a well-formed ISO retrieval date, with a recognised extraction marker."""
    if not isinstance(f, dict):
        return False
    value = f.get("value")
    has_value = bool(value) if isinstance(value, str) else value is not None
    url_ok = isinstance(f.get("source_url"), str) and f["source_url"].startswith("https://") and any(h in f["source_url"] for h in OFFICIAL_HOSTS)
    date_ok = bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", f.get("retrieved_on") or ""))
    try:
        if date_ok:
            dt.date.fromisoformat(f["retrieved_on"])
    except ValueError:
        date_ok = False
    return has_value and url_ok and date_ok and f.get("extraction") in ("parsed", "verbatim", "manual-from-source")


def fees_schema_ok(fees: dict | None) -> bool:
    """pilot-wave-3 update B: fees.paid_extra (a verbatim NPS sentence that some part of the visit is paid
    separately, e.g. a cave tour) is allowed only alongside a non-empty `entries` or a valid
    `no_entrance_pass` fact -- same invariant as validateParkFacts() in parkFacts.ts. A fees block with
    neither is not a valid shape to write to a park-facts file."""
    if not isinstance(fees, dict):
        return False
    entries = fees.get("entries") or []
    no_entrance_pass = fees.get("no_entrance_pass")
    paid_extra = fees.get("paid_extra")
    if paid_extra is not None:
        if not fact_is_valid(paid_extra):
            return False
        if not entries and not (no_entrance_pass and fact_is_valid(no_entrance_pass)):
            return False
    return True


def own_text(el) -> str:
    return clean("".join(s for s in el.find_all(string=True, recursive=False)))


def fees(c: Collector, p: Page) -> dict | None:
    out: dict = {"official_url": p.fact(p.url, "parsed"), "entries": []}
    for item in p.soup.select(".FeesPassesFeesItem"):
        head = item.select_one(".FeesPassesFeesItem__HeaderText")
        cost = item.select_one(".FeesPassesFeesItem__Cost")
        desc = item.select_one(".FeesPassesFeesItem__Description")
        title = own_text(head) if head else ""
        # Seasonal items carry the season in the title, e.g. "Private Vehicle (May 22-Oct 31)"; keep it verbatim.
        if re.sub(r"\s*\([^)]*\)\s*$", "", title) not in FEE_TITLES or not cost:
            continue
        entry = {"label": p.fact(title, "parsed"), "price": p.fact(clean(cost.get_text()), "parsed")}
        if desc and clean(desc.get_text(" ")):
            entry["detail"] = p.fact(clean(desc.get_text(" ")), "verbatim")
        out["entries"].append(entry)
    for item in p.soup.select(".FeesPassesPassesItem"):
        title_el = item.select_one(".FeesPassesPassesItem__Title")
        title = clean(title_el.get_text(" ")) if title_el else ""
        cost = item.select_one(".FeesPassesPassesItem__Cost")
        desc = item.select_one(".FeesPassesPassesItem__Description")
        if title.startswith("Annual Entrance - Park") and cost:
            out["annual_pass"] = {"price": p.fact(clean(cost.get_text()), "parsed")}
            if desc:
                first = SENTENCE_SPLIT.split(clean(desc.get_text(" ")))[0]
                out["annual_pass"]["detail"] = p.fact(first, "verbatim")
        if title == "Nonresident Fees" and desc:
            first = SENTENCE_SPLIT.split(clean(desc.get_text(" ")))[0]
            out["nonresident"] = p.fact(first, "verbatim")
    if not out["entries"]:
        # Great Smoky Mountains: no entrance fee; a parking tag is required (explicit rules for that page).
        tags = [t for t in p.matching(r"^(Daily|Weekly|Annual) - \$\d+$", ("p",))]
        if tags:
            for t in tags:
                label, price = t.split(" - ")
                out["entries"].append({"label": p.fact(f"Parking tag ({label.lower()})", "parsed"), "price": p.fact(price, "parsed")})
            rule = p.sentence(r"A parking tag is required to park anywhere")
            if rule:
                out["requirement"] = p.fact(rule, "verbatim")
            note = p.sentence(r"America the Beautiful entrances passes .* not accepted in place of a parking tag")
            if note:
                out["pass_note"] = p.fact(note, "verbatim")
    if not out["entries"]:
        # Parks with no entrance fee at all: the page states it in one sentence ("An entrance pass is not required to access ...").
        free = p.sentence(r"^An entrance pass is not required to access ")
        if free:
            out["no_entrance_pass"] = p.fact(free, "verbatim")
            return out
    if not out["entries"]:
        c.gap("fees", "no fee items on the fees page")
        return None
    if "annual_pass" not in out:
        c.gap("fees.annual_pass", "no park annual pass item on the fees page")
    return out


# ---------------------------------------------------------------------------------------------------------------
# Reservations (per-park explicit rules) and entry statements
# ---------------------------------------------------------------------------------------------------------------
def sentence_or_gap(c: Collector, p: Page | None, pattern: str, label: str = "detail", count: int = 1, kinds=None) -> str | None:
    if p is None:
        return None
    s = p.sentence(pattern, count, kinds)
    if s is None:
        c.gap(label, f"no single sentence matching /{pattern}/ on {p.url}")
    return s


def acadia_reservations(c: Collector) -> list[dict]:
    fees_page = c.page("https://www.nps.gov/acad/planyourvisit/fees.htm")
    page = c.page("https://www.nps.gov/acad/planyourvisit/vehicle_reservations.htm")
    if not fees_page or not page:
        return []
    items = fees_page.soup.select(".FeesPassesReservationsItem")
    if len(items) != 1:
        c.gap("reservations", f"expected one reservation item on the fees page, found {len(items)}")
        return []
    it = items[0]
    title = clean(it.select_one(".FeesPassesReservationsItem__Title").get_text(" "))
    title = re.sub(r"(Reservations?) Reservation$", r"\1", title)  # component appends the word "Reservation"
    r: dict = {"id": "cadillac-summit-road"}
    c.put(r, "name", fees_page, title, "parsed", "reservation.name")
    short = it.select_one(".FeesPassesReservationsItem__ShortDescription")
    c.put(r, "covers", fees_page, clean(short.get_text(" ")) if short else None, "parsed", "reservation.covers")
    c.put(r, "season", page, sentence_or_gap(c, page, r"^Vehicle reservations are required for Cadillac Summit Road from", "reservation.season"), "verbatim", "reservation.season")
    cost = it.select_one(".FeesPassesReservationsItem__Cost__Value")
    c.put(r, "price", fees_page, clean(cost.get_text()) if cost else None, "parsed", "reservation.price")
    unit = sentence_or_gap(c, page, r"^Vehicle reservations are per vehicle, not per person")
    if unit:
        r["price_note"] = page.fact(unit, "verbatim")
    release = [s for s in page.matching(r"percent of the Cadillac Summit Road .* available for purchase at 10 am", ("p", "li"))]
    c.put(r, "release", page, release if len(release) == 2 else None, "verbatim", "reservation.release", "expected the two release sentences (30 % / 70 %)")
    book = it.select_one(".FeesPassesReservationsItem__CTA a")
    c.put(r, "where_to_book", fees_page, book["href"] if book and "recreation.gov" in book["href"] else None, "parsed", "reservation.where_to_book")
    sold = sentence_or_gap(c, page, r"^They are not available for purchase at the park")
    if sold:
        r["booking_note"] = page.fact(sold, "verbatim")
    more = it.select_one(".FeesPassesReservationsItem__MoreLink")
    c.put(r, "official_url", fees_page, more["href"] if more else None, "parsed", "reservation.official_url")
    without = sentence_or_gap(c, page, r"^Vehicle reservations are not required for any other areas of the park")
    if without:
        r["without_reservation"] = page.fact(without, "verbatim")
    limit = sentence_or_gap(c, page, r"^Vehicles over 21 feet long")
    if limit:
        r["vehicle_limit"] = page.fact(limit, "verbatim")
    return [r]


def rocky_reservations(c: Collector) -> list[dict]:
    p = c.page("https://www.nps.gov/romo/planyourvisit/timed-entry-permit-system.htm")
    if not p:
        return []
    release_rows = p.rows_after(r"^Release Date \| Reservation Dates$")
    release = [f"{r[0]}: {r[1]}" for r in release_rows if len(r) == 2]
    extra = p.sentence(r"Additional timed entry reservations will be released")
    if extra:
        release.append(extra)
    price = sentence_or_gap(c, p, r"only cost associated with making a timed entry reservation", "reservation.price")
    book = p.link(r"recreation\.gov/timed-entry/\d+")
    out = []
    for rid, name_rx, season_rx, covers_rx in (
        ("timed-entry", r"^Timed Entry \(does not include access to Bear Lake Road\)$",
         r"^Timed Entry reservations are needed to enter Rocky Mountain National Park between",
         r"^Timed Entry reservations provide access to all areas"),
        ("timed-entry-bear-lake-road", r"^Timed Entry\+ Bear Lake Road$",
         r"^Timed Entry\+ Bear Lake Road Reservations are needed to enter the Bear Lake Road Corridor between",
         r"^Timed Entry \+ Bear Lake Road Reservations provide reservation holders access"),
    ):
        r: dict = {"id": rid}
        names = p.matching(name_rx, ("li",))
        c.put(r, "name", p, names[0] if len(names) == 1 else None, "parsed", f"{rid}.name")
        c.put(r, "covers", p, sentence_or_gap(c, p, covers_rx, f"{rid}.covers"), "verbatim", f"{rid}.covers")
        c.put(r, "season", p, sentence_or_gap(c, p, season_rx, f"{rid}.season"), "verbatim", f"{rid}.season")
        c.put(r, "price", p, price, "verbatim", f"{rid}.price")
        c.put(r, "release", p, release if len(release_rows) >= 3 else None, "parsed", f"{rid}.release", "release table not found")
        c.put(r, "where_to_book", p, book, "parsed", f"{rid}.where_to_book")
        only = p.sentence(r"^Timed entry reservations can only be made on Recreation\.gov")
        if only:
            r["booking_note"] = p.fact(only, "verbatim")
        r["official_url"] = p.fact(p.url, "parsed")
        out.append(r)
    without = p.sentence(r"^Didn't get a timed entry reservation\?", 3)
    if without:
        out[0]["without_reservation"] = p.fact(without, "verbatim")
    bl = p.sentence(r"you can enter the Bear Lake Road Corridor before 5 a\.m\. or after 6 p\.m\.")
    if bl:
        out[1]["without_reservation"] = p.fact(bl, "verbatim")
    return out


def zion_reservations(c: Collector) -> list[dict]:
    p = c.page("https://www.nps.gov/zion/planyourvisit/angels-landing-hiking-permits.htm")
    if not p:
        return []
    r: dict = {"id": "angels-landing"}
    c.put(r, "name", p, "Angels Landing permit" if p.matching(r"^Angels Landing Permits & Hiking$", ("h1",)) else None, "parsed", "angels-landing.name")
    covers = p.matching(r"^You need a permit to hike Angels Landing$", ("h4",))
    c.put(r, "covers", p, covers[0] if covers else None, "verbatim", "angels-landing.covers")
    c.gap("angels-landing.season", "the page describes four seasonal lotteries but states no single season window")
    fee = p.sentence(r"It costs \$6 to apply for a seasonal permit")
    per = p.sentence(r"receipt for the \$3 per-person permit fee")
    c.put(r, "price", p, " ".join(x for x in (fee, per) if x) if fee and per else None, "verbatim", "angels-landing.price")
    rows = p.rows_after(r"^Hike Dates \| Lottery Opens")
    release = [f"Hikes {r_[0]}: lottery opens {r_[1]}, closes {r_[2]}, permits issued {r_[3]}" for r_ in rows if len(r_) == 4]
    day_before = p.sentence(r"^You can apply for a permit the day before your planned hike", 2)
    if day_before:
        release.append(day_before)
    c.put(r, "release", p, release if rows and day_before else None, "parsed", "angels-landing.release", "seasonal table or day-before sentence missing")
    c.put(r, "where_to_book", p, p.link(r"recreation\.gov/permits/\d+") or ("https://www.recreation.gov" if p.matching(r"use recreation\.gov to apply") else None), "parsed", "angels-landing.where_to_book")
    r["official_url"] = p.fact(p.url, "parsed")
    return [r]


def arches_reservations(c: Collector) -> list[dict]:
    p = c.page("https://www.nps.gov/arch/planyourvisit/fiery-furnace-permit.htm")
    if not p:
        return []
    r: dict = {"id": "fiery-furnace"}
    c.put(r, "name", p, "Fiery Furnace self-guided exploration permit" if p.matching(r"Self-Guided Fiery Furnace Exploration Permit") else None, "parsed", "fiery-furnace.name")
    c.put(r, "covers", p, sentence_or_gap(c, p, r"^If you want to enter the Fiery Furnace on your own", "fiery-furnace.covers"), "verbatim", "fiery-furnace.covers")
    c.gap("fiery-furnace.season", "no season window stated on the permit page")
    price = p.matching(r"^\$\d+ per person\.?$", ("li",))
    c.put(r, "price", p, price[0] if len(price) == 1 else None, "verbatim", "fiery-furnace.price")
    rel = sentence_or_gap(c, p, r"^Permits must be reserved online at least two days prior", "fiery-furnace.release")
    c.put(r, "release", p, [rel] if rel else None, "verbatim", "fiery-furnace.release")
    c.put(r, "where_to_book", p, p.link(r"recreation\.gov/") or ("https://www.recreation.gov" if p.matching(r"from Recreation\.gov") else None), "parsed", "fiery-furnace.where_to_book")
    how = p.sentence(r"^You must reserve a Self-Guided Fiery Furnace Exploration Permit online")
    if how:
        r["booking_note"] = p.fact(how, "verbatim")
    r["official_url"] = p.fact(p.url, "parsed")
    return [r]


ENTRY_RULES = {
    "yell": ("https://www.nps.gov/yell/planyourvisit/permitsandreservations.htm", r"^Visiting Yellowstone does not require a reservation to enter", False),
    "grca": ("https://www.nps.gov/grca/planyourvisit/permitsandreservations.htm", r"Reservations are not needed for entry", False),
    "yose": ("https://www.nps.gov/yose/planyourvisit/reservations.htm", r"will no longer use a timed reservation system in 2026", False),
    "zion": ("https://www.nps.gov/zion/planyourvisit/permitsandreservations.htm", r"^No tickets, permits, or reservations needed to enter Zion", False),
    "glac": ("https://www.nps.gov/glac/planyourvisit/vehicle-reservations.htm", r"^Vehicle reservations will not be required in 2026", False),
    "grte": ("https://www.nps.gov/grte/planyourvisit/permitsandreservations.htm", r"^Grand Teton does not offer entrance reservations or timed entry", False),
}


def entry_statement(c: Collector) -> dict | None:
    rule = ENTRY_RULES.get(c.code)
    if not rule:
        return None
    url, pattern, _ = rule
    p = c.page(url)
    s = sentence_or_gap(c, p, pattern, "entry.statement")
    if not s:
        return None
    return {"statement": p.fact(re.sub(r"^[►•]\s*", "", s), "verbatim")}


RESERVATION_RULES = {"acad": acadia_reservations, "romo": rocky_reservations, "zion": zion_reservations, "arch": arches_reservations}


# ---------------------------------------------------------------------------------------------------------------
# Campgrounds: recreation.gov listing (uniform) + park NPS table where one exists
# ---------------------------------------------------------------------------------------------------------------
def norm_name(s: str) -> str:
    s = re.sub(r"^Rocky Mountain National Park ", "", s)
    s = re.sub(r"\s*\((?:UT|WY|AZ|NC|Yellowstone|Great Smoky Mountains National Park)\)$", "", s)
    s = s.replace("Abram'S", "Abrams").replace("Rv Park", "RV Park")
    return s.strip()


def key(s: str) -> str:
    s = norm_name(s).lower()
    s = re.sub(r"\b(campground|recreational vehicle park|rv park|campsites?)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


def stale_year(text: str, retrieved_on: str) -> bool:
    years = [int(y) for y in re.findall(r"\b(20\d\d)\b", text)]
    return bool(years) and max(years) < int(retrieved_on[:4])


def recgov_campground(c: Collector, name: str, url: str, others: list[str] = ()) -> dict | None:
    p = c.page(url)
    if not p:
        return None
    ld = p.jsonld("Campground") or {}
    cg: dict = {"id": url.rsplit("/", 1)[1]}
    label = norm_name(ld.get("name") or name)
    cg["name"] = p.fact(label, "parsed")
    offer = ld.get("makesOffer") or {}
    c.put(cg, "reservation_system", p, "Recreation.gov" if offer.get("url", "").startswith("https://www.recreation.gov/camping/campgrounds/") else None,
          "parsed", f"{label}.reservation_system", "no Recreation.gov offer in the listing")
    desc = clean(ld.get("description") or "")
    # sentences of the listing: JSON-LD description first, then the page's own text blocks (campsite rows excluded)
    body = [t for k, t in p.blocks if k in ("p", "li") and not t.startswith("Site ")]
    sentences: list[str] = []
    for block in [desc, *body]:
        for x in SENTENCE_SPLIT.split(block):
            x = x.strip()
            if x and x not in sentences:
                sentences.append(x)
    # Reservation window: a sentence that states a time span (N months/days ahead, a rolling N-month window), about
    # campsites/reservations, and not about group sites.
    # a sentence that names another campground of the park (and not this one) is about that campground
    own = key(name)[:6]
    other_rx = [re.escape(norm_name(o).replace(" Campground", "")) for o in others if key(o) != key(name)]
    def about_other(x: str) -> bool:
        return bool(other_rx) and any(re.search(rf"\b{r}\b", x) for r in other_rx) and own not in re.sub(r"[^a-z]", "", x.lower())
    sentences = [x for x in sentences if not about_other(x)]
    window = None
    span = r"\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|thirty)(?:\s*\(\d+\))?[- ](?:months?|days?)[- ]?(?:in advance|ahead|before|prior|rolling)|\b\d+-month rolling"
    for s in sentences:
        if re.search(span, s, re.I) and re.search(r"\b(reserv\w*|campsites?|sites?|book\w*|campground dates)\b", s, re.I) \
                and not re.search(r"\bgroup\b|cancel|refund|no-show|change fee|check-?out|maximum stay|limited to \d+ (?:days|nights)", s, re.I):
            window = s.strip()
            break
    if window:
        cg["reservation_window"] = p.fact(window, "verbatim")
    sites = re.findall(r'<a href="/camping/campsites/\d+">([^<]+)</a>', p.html)
    if sites:
        cg["sites"] = p.fact(len(sites), "parsed")
        electric = [s for s in sites if re.search(r"(?<!Non)electric", s, re.I) and "Nonelectric" not in s]
        cg["hookups"] = p.fact(
            f"{len(electric)} of {len(sites)} listed sites are electric sites" if electric else f"No electric sites among the {len(sites)} listed sites",
            "parsed")
    else:
        c.gap(f"{label}.sites", "no campsite list in the Recreation.gov listing")
    amen = {a.get("name"): a.get("value") for a in ld.get("amenityFeature", []) if isinstance(a, dict)}
    if amen.get("Dump Station") is True:
        cg["dump_station"] = p.fact("Dump station listed", "parsed")
    for s in sentences:
        # a length stated for the campground's sites (not a road restriction elsewhere in the park)
        # (a limit verb, an RV/trailer/vehicle word, the campground or its sites; never a road, parking area or a
        # sentence that depends on the previous one)
        if re.search(r"\b\d{2}\s*(?:-|\s)?(?:feet|foot|ft)\b", s, re.I) and re.search(r"\b(RVs?|trailers?|vehicles?|length|towed units?|motorhomes?)\b", s, re.I) \
                and re.search(r"\b(maximum|max\.?|up to|longer than|over|accommodate\w*|limit\w*)\b", s, re.I) \
                and re.search(r"\b(sites?|campsites?|campground|pads?|spurs?|driveways?)\b", s, re.I) \
                and not re.search(r"\b(road|parking area|bridge|tunnel|between the|However|Also)\b", s) and not re.search(r"\broad\b", s, re.I):
            cg["rv_limit"] = p.fact(s.strip(), "verbatim")
            break
    for s in sentences:
        # an opening statement ("is open …", "opens …", "Season Dates: …"), never a recommendation
        if (re.search(rf"\b(is open|are open|opens?|season dates)\b.*\b{MONTH} \d", s, re.I) or re.search(r"\bopen year[- ]round\b", s, re.I)) \
                and not re.search(r"recommend|suggest|busiest|peak season|store|shop|restaurant|lodge|visitor center|marina", s, re.I) \
                and re.search(r"campground|campsites?|\bsites\b|season dates|rv park", s, re.I):
            if not stale_year(s, p.retrieved_on):
                cg["season"] = p.fact(s.strip(), "verbatim")
            break
    cg["official_url"] = p.fact(url, "parsed")
    return cg


def apply_park_table(c: Collector, cgs: list[dict]) -> None:
    """Season / RV length / hookups / dump station / window from the park's own campground table (NPS), when present."""
    by_key = {key(cg["name"]["value"]): cg for cg in cgs}

    def find(name: str) -> dict | None:
        k = key(name)
        return by_key.get(k) or next((v for kk, v in by_key.items() if kk.startswith(k) or k.startswith(kk)), None)

    if c.code == "acad":
        p = c.page("https://www.nps.gov/acad/planyourvisit/hours.htm")
        if p:
            heads = p.matching(r"^Campgrounds \((20\d\d)\)$", ("tr",))
            year = re.search(r"20\d\d", heads[0]).group(0) if len(heads) == 1 else None
            for row in p.rows_after(r"^Campgrounds \(20\d\d\)$"):
                cg = find(row[0])
                if cg and len(row) == 3 and year and int(year) >= int(p.retrieved_on[:4]):
                    cg["season"] = p.fact(f"{row[1]} to {row[2]} ({year})", "parsed")
    elif c.code == "yell":
        p = c.page("https://www.nps.gov/yell/planyourvisit/campgrounds.htm")
        if p:
            tbl = next((t for t in p.soup.find_all("table") if t.find(string=re.compile("Nightly Fee")) and not t.find("table")), None)
            if tbl is None:
                c.gap("campgrounds.table", "Yellowstone campground table not found")
                return
            rows = tbl.find_all("tr")
            head = rows[0].find_all(["td", "th"])
            cols = [clean(h.get_text(" ")) or (h.find("img").get("alt", "") if h.find("img") else "") for h in head]
            ycol = next((i for i, x in enumerate(cols) if re.fullmatch(r"20\d\d Dates", x)), None)
            year = cols[ycol][:4] if ycol is not None else None
            idx = {name: cols.index(name) for name in ("RV hookup logo", "dump station logo", "max RV length symbol") if name in cols}
            notes_cell = next((clean(r.get_text(" ")) for r in rows if re.match(r"^1 Winter limit", clean(r.get_text(" ")))), "")
            notes = dict(re.findall(r"(\d) ([^0-9]+?)(?=\s\d\s|$)", notes_cell))
            window = p.sentence(r"Reservations open on a rolling basis")
            for r in rows[1:]:
                cells = [clean(x.get_text(" ")) for x in r.find_all(["td", "th"])]
                if len(cells) != len(cols):
                    continue
                cg = find(cells[0])
                if not cg:
                    continue
                if ycol is not None and re.match(r"^\d{1,2}/\d{1,2} – \d{1,2}/\d{1,2}$", cells[ycol]):
                    cg["season"] = p.fact(f"{cells[ycol]} ({year} dates)", "parsed")
                if "max RV length symbol" in idx:
                    m = re.match(r"^(\d+)(?:\s+(\d))?$", cells[idx["max RV length symbol"]])
                    if m:
                        txt = f"RV + vehicle max length {m.group(1)} ft"
                        if m.group(2) and notes.get(m.group(2)):
                            txt += f" ({notes[m.group(2)].strip()})"
                        cg["rv_limit"] = p.fact(txt, "parsed")
                if "RV hookup logo" in idx and cells[idx["RV hookup logo"]] == "●":
                    cg["hookups"] = p.fact("Full hookups", "parsed")
                if "dump station logo" in idx and cells[idx["dump station logo"]] == "●":
                    cg["dump_station"] = p.fact("Dump station listed", "parsed")
                if window and "reservation_window" not in cg:
                    cg["reservation_window"] = p.fact(window, "verbatim")
    elif c.code == "grte":
        p = c.page("https://www.nps.gov/grte/planyourvisit/camping.htm")
        if p:
            for row in p.rows_after(r"^Campground \| Type \| Reserve \| Amenities/Restrictions$"):
                cg = find(row[0])
                if not cg or len(row) != 4:
                    continue
                m = re.search(r"(\d+)-foot length limit", row[3])
                if m:
                    cg["rv_limit"] = p.fact(f"{m.group(1)}-foot length limit", "parsed")
                if "dump station" in row[3]:
                    cg["dump_station"] = p.fact("Dump station" + (" (limited)" if "dump station(limited)" in row[3].replace(" ", "") else "") + " listed", "parsed")
                if re.search(r"full hookups?|Full hookup", row[1] + " " + row[3]):
                    cg["hookups"] = p.fact("Full hookup sites listed", "parsed")
    elif c.code == "yose":
        p = c.page("https://www.nps.gov/yose/planyourvisit/campgrounds.htm")
        if p:
            tentative = bool(p.matching(r"^tentatively in 20\d\d$", ("p",)))
            year = re.search(r"20\d\d", (p.matching(r"^tentatively in 20\d\d$", ("p",)) or ["0000"])[0]).group(0)
            seq = [t for k, t in p.blocks if k == "p"]
            for i, t in enumerate(seq):
                cg = find(t) if re.fullmatch(r"[A-Z][A-Za-z0-9 ]{2,40}", t) else None
                if not cg or i + 1 >= len(seq):
                    continue
                window = seq[i + 1:i + 12]
                opens = window[0]
                if re.fullmatch(rf"(?:All year|{MONTH} \d{{1,2}}–{MONTH} \d{{1,2}}|{MONTH} \d{{1,2}}–\d{{1,2}})", opens) and int(year) >= int(p.retrieved_on[:4]):
                    cg["season"] = p.fact(f"{opens} ({'tentative, ' if tentative else ''}{year})", "parsed")
                rv = next((x for x in window if re.fullmatch(r"\d+ ft/\d+ ft", x)), None)
                if rv:
                    a, b = rv.split("/")
                    cg["rv_limit"] = p.fact(f"RV {a.strip()} / trailer {b.strip()}", "parsed")
                ahead = next((x for x in window if re.search(r"months? ahead", x)), None)
                if ahead and "reservation_window" not in cg:
                    cg["reservation_window"] = p.fact(ahead, "verbatim")
            hook = p.sentence(r"No campsites in Yosemite have hook-ups of any kind")
            if hook:
                for cg in cgs:
                    cg["hookups"] = p.fact(hook, "verbatim")


def campgrounds(c: Collector, gateway: str) -> list[dict]:
    g = c.page(gateway)
    if not g:
        return []
    listed = gateway_campgrounds(g.html)
    names = [n for n, _ in listed]
    out = [cg for name, url in listed if (cg := recgov_campground(c, name, url, names))]
    apply_park_table(c, out)
    for cg in out:
        for f in ("season", "reservation_window", "rv_limit"):
            if f not in cg:
                c.gap(f"{cg['name']['value']}.{f}", "not stated in a parseable form on the listing or the park table")
    return out


# ---------------------------------------------------------------------------------------------------------------
# Access: seasonal roads and shuttles (verbatim NPS sentences, explicit patterns per park)
# ---------------------------------------------------------------------------------------------------------------
ACCESS_RULES: dict[str, list[tuple[str, str, str, int]]] = {
    "acad": [("https://www.nps.gov/acad/planyourvisit/blackwoods-campground.htm", "shuttle", r"^Free, wheelchair-accessible Island Explorer shuttle buses", 2)],
    "yell": [
        ("https://www.nps.gov/yell/planyourvisit/parkroads.htm", "road", r"^The only road generally open year-round to regular vehicles", 1),
        ("https://www.nps.gov/yell/planyourvisit/parkroads.htm", "road", r"^Most park roads are closed to regular vehicles from early November", 1),
    ],
    "grca": [
        ("https://www.nps.gov/grca/planyourvisit/shuttle-buses.htm", "road", r"Hermit Road is CLOSED to private vehicles from", 1),
        ("https://www.nps.gov/grca/planyourvisit/permitsandreservations.htm", "road", r"^North Rim Entrance Station \(", 1),
    ],
    "yose": [
        ("https://www.nps.gov/yose/planyourvisit/tioga.htm", "road", r"^Tioga Road is typically open to vehicles", 1),
        ("https://www.nps.gov/yose/planyourvisit/tioga.htm", "road", r"^Glacier Point Road is typically open to vehicles", 1),
    ],
    "zion": [
        ("https://www.nps.gov/zion/planyourvisit/zion-canyon-shuttle-system.htm", "shuttle", r"^From early March through late November, access into Zion Canyon is by shuttle bus only", 1),
        ("https://www.nps.gov/zion/planyourvisit/zion-canyon-shuttle-system.htm", "road", r"^Private vehicles are only allowed to drive the Scenic Drive during the non-shuttle season", 1),
    ],
    "glac": [("https://www.nps.gov/glac/planyourvisit/gtsrinfo.htm", "road", r"^The lower elevation sections of Going-to-the-Sun Road remain open all year", 2)],
    "romo": [("https://www.nps.gov/romo/planyourvisit/hours.htm", "road", r"Trail Ridge Road is a seasonal road that is closed to through travel", 1)],
    "grsm": [
        ("https://www.nps.gov/grsm/planyourvisit/seasonalroads.htm", "road", r"^Primary roads such as Newfound Gap Road", 1),
        ("https://www.nps.gov/grsm/planyourvisit/seasonalroads.htm", "road", r"closed to vehicles each Wednesday", 1),
    ],
    "grte": [
        ("https://www.nps.gov/grte/planyourvisit/roads.htm", "road", r"^The Teton Park Road is closed November 1 to April 30", 1),
        ("https://www.nps.gov/grte/planyourvisit/roads.htm", "road", r"^The Moose-Wilson Road is closed November 1", 1),
    ],
    "arch": [
        ("https://www.nps.gov/arch/planyourvisit/hours.htm", "hours", r"^Arches National Park is normally open year-round", 1),
        ("https://www.nps.gov/arch/planyourvisit/hours.htm", "hours", r"^The park is very busy between March and October", 2),
    ],
}


def access(c: Collector) -> list[dict]:
    out = []
    if c.code == "acad":
        # "Open & Close Dates" table on the hours page: Park Roads rows (name | opens | closes)
        p = c.page("https://www.nps.gov/acad/planyourvisit/hours.htm")
        if p and p.matching(r"^Open & Close Dates$", ("h2",)):
            for row in p.rows_after(r"^Park Roads$"):
                if len(row) == 3 and re.match(r"^Park Loop Road", row[0]):
                    out.append({"topic": "road", "text": p.fact(f"{row[0]}: open {row[1]}, close {row[2]}", "parsed"), "official_url": p.fact(p.url, "parsed")})
    for url, topic, pattern, count in ACCESS_RULES.get(c.code, []):
        p = c.page(url)
        s = sentence_or_gap(c, p, pattern, f"access.{topic}", count)
        if s:
            s = re.sub(r"^(?:NOTE:\s*)", "", s)
            if stale_year(s, p.retrieved_on):
                c.gap(f"access.{topic}", f"outdated year in: {s[:80]}")
                continue
            out.append({"topic": topic, "text": p.fact(s, "verbatim"), "official_url": p.fact(p.url, "parsed")})
    if not out:
        c.gap("access", "no seasonal road or shuttle sentence extracted")
    return out


# ---------------------------------------------------------------------------------------------------------------
def build(code: str, park: dict) -> tuple[dict, Collector]:
    c = Collector(code, park["name"])
    facts: dict = {"schema_version": SCHEMA_VERSION, "park": {"code": code, "name": park["name"], "nps_url": f"https://www.nps.gov/{code}/"},
                   "slugs": park["slugs"]}
    fees_page = c.page(next(p["url"] for p in park["pages"] if p["role"] == "fees"))
    if fees_page:
        f = fees(c, fees_page)
        if f:
            facts["fees"] = f
    e = entry_statement(c)
    if e:
        facts["entry"] = e
    facts["reservations"] = RESERVATION_RULES[code](c) if code in RESERVATION_RULES else []
    if not facts["reservations"] and code not in RESERVATION_RULES:
        c.gap("reservations", "no reservation or timed-entry system on the fetched official pages" + (" (entry statement recorded)" if e else ""))
    facts["campgrounds"] = campgrounds(c, park["gateway"])
    facts["access"] = access(c)
    facts["sources"] = [{"url": p.url, "retrieved_on": p.retrieved_on, "sha256": p.meta["sha256"], **({"page_last_updated": p.last_updated} if p.last_updated else {})}
                        for p in sorted(c.pages.values(), key=lambda x: x.url)]
    facts["retrieved_on"] = min(p.retrieved_on for p in c.pages.values())
    return facts, c


def coverage(facts: dict) -> dict:
    res = facts.get("reservations", [])
    cgs = facts.get("campgrounds", [])
    rf = ("name", "covers", "season", "price", "release", "where_to_book", "official_url")
    cf = ("name", "season", "reservation_system", "reservation_window", "rv_limit", "hookups", "dump_station", "sites", "official_url")
    return {
        "reservations": len(res), "reservation_fields": f"{sum(1 for r in res for f in rf if f in r)}/{len(res) * len(rf)}",
        "campgrounds": len(cgs), "campground_fields": f"{sum(1 for cg in cgs for f in cf if f in cg)}/{len(cgs) * len(cf)}",
        "fees": len(facts.get("fees", {}).get("entries", [])), "annual_pass": "annual_pass" in facts.get("fees", {}),
        "entry_statement": "entry" in facts, "access": len(facts.get("access", [])),
    }


def main() -> int:
    sources = load_sources()
    OUT.mkdir(parents=True, exist_ok=True)
    gaps_md = ["# Park facts: gaps", "", "Fields a rule could not fill with certainty (left empty; nothing is shown for them).", ""]
    cov: dict = {}
    snapshot: dict = {}
    for code, park in sources["parks"].items():
        facts, c = build(code, park)
        for slug in park["slugs"]:
            (OUT / f"{slug}.json").write_text(json.dumps({**facts, "slug": slug}, indent=1, ensure_ascii=False) + "\n", encoding="utf8")
        cov[code] = {"name": park["name"], "slugs": park["slugs"], **coverage(facts), "gaps": len(c.gaps),
                     "pages": sorted(c.pages)}
        gaps_md += [f"## {park['name']} ({', '.join(park['slugs'])})", ""]
        gaps_md += [f"- **{f}**: {r}" for f, r in c.gaps] or ["- none"]
        gaps_md.append("")
        for p in c.pages.values():
            text = "\n".join(f"{k}\t{t}" for k, t in p.blocks) if p.blocks else json.dumps(p.jsonld("Campground") or {}, sort_keys=True)
            snapshot[p.url] = {"retrieved_on": p.retrieved_on, "sha256": p.meta["sha256"], "content_sha256": hashlib.sha256(text.encode()).hexdigest()}
    (HERE / "gaps.md").write_text("\n".join(gaps_md), encoding="utf8")
    (HERE / "coverage.json").write_text(json.dumps(cov, indent=1) + "\n", encoding="utf8")
    (HERE / "snapshot.json").write_text(json.dumps(dict(sorted(snapshot.items())), indent=1) + "\n", encoding="utf8")
    for code, v in cov.items():
        print(f"{code}: res {v['reservations']} ({v['reservation_fields']}), cg {v['campgrounds']} ({v['campground_fields']}), fees {v['fees']}, entry {v['entry_statement']}, access {v['access']}, gaps {v['gaps']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
