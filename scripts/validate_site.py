#!/usr/bin/env python3
"""Dependency-free structural validation for the static GitHub Pages site."""
from __future__ import annotations

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


class SiteParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.screens: list[str] = []
        self.local_assets: list[str] = []
        self.inline_scripts = 0
        self.script_depth = 0
        self.buttons_without_type: list[str] = []
        self.html_attrs: dict[str, str] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {key: value or "" for key, value in attrs}
        if tag == "html":
            self.html_attrs = values
        if values.get("id"):
            self.ids.append(values["id"])
        if "data-screen" in values:
            self.screens.append(values["data-screen"])
        for attribute in ("src", "href"):
            value = values.get(attribute, "")
            if value and not value.startswith(("#", "data:", "http:", "https:", "mailto:", "tel:", "javascript:")):
                self.local_assets.append(value.split("?", 1)[0].split("#", 1)[0])
        if tag == "script":
            self.script_depth += 1
            if not values.get("src"):
                self.inline_scripts += 1
        if tag == "button" and values.get("type") not in {"button", "submit", "reset"}:
            self.buttons_without_type.append(values.get("aria-label") or values.get("id") or "unnamed button")

    def handle_endtag(self, tag: str) -> None:
        if tag == "script" and self.script_depth:
            self.script_depth -= 1


def fail(message: str) -> None:
    print(f"FAIL: {message}")
    sys.exit(1)


index = ROOT / "index.html"
if not index.is_file():
    fail("index.html is missing")

parser = SiteParser()
parser.feed(index.read_text(encoding="utf-8"))
parser.close()

if parser.html_attrs.get("lang") != "fa" or parser.html_attrs.get("dir") != "rtl":
    fail("root document must declare lang=fa and dir=rtl")

counts = Counter(parser.ids)
duplicates = [identifier for identifier, count in counts.items() if count > 1]
if duplicates:
    fail(f"duplicate element IDs: {', '.join(duplicates)}")

if parser.screens != [str(number) for number in range(7)]:
    fail(f"expected seven ordered screens (0..6), found: {parser.screens}")

if parser.inline_scripts:
    fail("inline scripts are not allowed; keep JavaScript in app.js")

if parser.buttons_without_type:
    fail(f"buttons missing an explicit type: {', '.join(parser.buttons_without_type)}")

for required in ("app.js", "styles.css", ".nojekyll"):
    if not (ROOT / required).is_file():
        fail(f"required file is missing: {required}")

for asset in parser.local_assets:
    candidate = (ROOT / asset).resolve()
    if ROOT.resolve() not in candidate.parents and candidate != ROOT.resolve():
        fail(f"local asset escapes the site root: {asset}")
    if not candidate.is_file():
        fail(f"local asset does not exist: {asset}")

workflow = ROOT / ".github/workflows/pages.yml"
if not workflow.is_file():
    fail("GitHub Pages workflow is missing")
workflow_text = workflow.read_text(encoding="utf-8")
for token in ("branches: [main]", "workflow_dispatch:", "pages: write", "id-token: write", "actions/upload-pages-artifact@v4", "actions/deploy-pages@v4"):
    if token not in workflow_text:
        fail(f"Pages workflow is missing required configuration: {token}")

print(f"OK: {len(parser.ids)} unique IDs, {len(parser.screens)} ordered screens, {len(parser.local_assets)} local references.")
print("OK: no inline scripts, every button has a type, all local assets exist, Pages workflow is configured.")
