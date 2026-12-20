"""Check the compact music player links under a project-site URL prefix."""

import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlsplit


class PlayerPage(HTMLParser):
    def __init__(self, frame_id):
        super().__init__()
        self.frame_id = frame_id
        self.base = None
        self.sources = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "base" and self.base is None and "href" in attrs:
            self.base = attrs["href"]
        if tag == "iframe" and attrs.get("id") == self.frame_id:
            self.sources.append(attrs.get("src"))


def check_embeds(root):
    site = "https://example.invalid/all-med-research-summaries/"
    target = "prototype/radio.html"
    if not (root / target).is_file():
        raise SystemExit(f"{root / target} is missing")
    for page, frame_id in (("prototype/index.html", "classical-radio"),
                           ("prototype/music.html", "player")):
        path = root / page
        html = PlayerPage(frame_id)
        html.feed(path.read_text(encoding="utf-8"))
        html.close()
        if len(html.sources) != 1 or not html.sources[0]:
            raise SystemExit(f"{path}: expected one iframe #{frame_id} with a src")
        base = urljoin(site + page, html.base or "")
        src = urlsplit(urljoin(base, html.sources[0]))
        if src._replace(query="", fragment="").geturl() != site + target:
            raise SystemExit(f"{path}: #{frame_id} resolves to {src.geturl()}, expected {site + target}")
        if parse_qs(src.query, keep_blank_values=True).get("mini") != ["1"]:
            raise SystemExit(f"{path}: #{frame_id} must open the radio in compact mode (mini=1)")
        print(f"{path}: #{frame_id} links to the compact radio")


if __name__ == "__main__":
    check_embeds(Path(sys.argv[1]))
