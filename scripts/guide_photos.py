"""Keep the regional photo navigation in regenerated pages."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PHOTO_PARTS = {
    "/guides/visit/": "parts/guide-photo-matsuri-1981.html",
    "/life/start-living/public-transit/": "parts/guide-photo-bus-terminal-2005.html",
    "/": "parts/photo-finder.html"
}


def with_guide_photo(href, html):
    part = PHOTO_PARTS.get(href)
    if not part:
        return html
    home = href == "/"
    marker = 'class="local-finder"' if home else 'class="guide-photo"'
    if marker in html:
        return html
    start = html.index("<main")
    closing_tag = "</section>" if home else "</h1>"
    end = html.index(closing_tag, start) + len(closing_tag)
    fragment = (ROOT / part).read_text(encoding="utf-8").strip()
    return html[:end] + "\n" + fragment + "\n" + html[end:]
