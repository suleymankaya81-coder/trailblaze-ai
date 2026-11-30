"""Deterministic HTML → text blocks for official park pages (BeautifulSoup + lxml, both already used in scripts/).

page_blocks(html) returns [(kind, text)] in document order, where kind is h1..h6, p, li, tr (cells joined by " | ")
or dt/dd. On nps.gov only <div id="main"> is read and the park footer, hidden elements, scripts and styles are dropped.
Text is verbatim apart from collapsed whitespace. A block nested in another block (a <p> inside an <li>) is emitted
once, by the innermost block; the outer block keeps only its own loose text.
"""
from __future__ import annotations

import re

from bs4 import BeautifulSoup, Comment, NavigableString, Tag

BLOCK = ("h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "dt", "dd", "caption", "figcaption", "blockquote")
DROP = ("script", "style", "noscript", "nav", "footer", "button", "svg", "select", "form", "iframe", "picture")


def clean(s: str) -> str:
    return re.sub(r"\s+", " ", s.replace(" ", " ")).strip()


def _main(html: str) -> Tag:
    soup = BeautifulSoup(html, "lxml")
    root = soup.find(id="main") or soup.body or soup
    for t in root.find_all(DROP):
        t.decompose()
    for t in root.find_all(style=re.compile(r"display\s*:\s*none", re.I)):
        t.decompose()
    for t in root.find_all(class_=re.compile(r"^(ParkFooter|Footer|socialLinks|InPageNav|Alert)", re.I)):
        t.decompose()
    for t in root.find_all(id=re.compile(r"^(alert|parkfooter|ParkFooter)", re.I)):
        t.decompose()
    return root


def _own_text(el: Tag) -> str:
    """Text of el without the text of nested block elements or tables (those are emitted on their own)."""
    parts: list[str] = []
    for node in el.children:
        if isinstance(node, Comment):
            continue
        if isinstance(node, NavigableString):
            parts.append(str(node))
        elif isinstance(node, Tag):
            if node.name in BLOCK or node.name in ("table", "ul", "ol", "dl", "div"):
                parts.append(" ")
                continue
            if node.name == "br":
                parts.append(" ")
                continue
            parts.append(_own_text(node))
    return "".join(parts)


def _walk(el: Tag, out: list[tuple[str, str]]) -> None:
    for node in el.children:
        if isinstance(node, Comment):
            continue
        if isinstance(node, NavigableString):
            if el.name in ("div", "section", "aside", "article", "main", "body", "span") and clean(str(node)):
                out.append(("p", clean(str(node))))
            continue
        if not isinstance(node, Tag):
            continue
        if node.name == "tr" and not node.find(BLOCK + ("table", "div")):
            cells = [clean(c.get_text(" ")) for c in node.find_all(["td", "th"], recursive=False)]
            if any(cells):
                out.append(("tr", " | ".join(cells)))
            continue
        if node.name in BLOCK:
            text = clean(_own_text(node))
            if text:
                out.append((node.name, text))
            _walk(node, out)  # nested blocks (a <p> inside an <li>)
            continue
        _walk(node, out)


def page_blocks(html: str) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    _walk(_main(html), out)
    # drop the park footer if it survived class filtering (everything from the "Park footer" heading on)
    for i, (k, t) in enumerate(out):
        if k.startswith("h") and t == "Park footer":
            return out[:i]
    return out


def page_links(html: str) -> list[tuple[str, str]]:
    return [(a.get("href") or "", clean(a.get_text(" "))) for a in _main(html).find_all("a")]


def page_title(html: str) -> str:
    m = re.search(r"<title>(.*?)</title>", html, re.S)
    return clean(m.group(1)) if m else ""


def last_updated(html: str) -> str | None:
    """nps.gov 'Last updated: <Month D, YYYY>' line, verbatim date string."""
    m = re.search(r"Last updated:\s*([A-Z][a-z]+ \d{1,2}, \d{4})", html)
    return m.group(1) if m else None
