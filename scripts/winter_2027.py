"""Use the manual guide's own dates and labels for the seasonal home links."""
import json
from html import escape
from html.parser import HTMLParser
from pathlib import Path

EVENTS = '/life/play-out/new-year-events-2027/'
HOURS = '/life/play-out/new-year-hours-2027/'
ASSETS = '''<link rel="stylesheet" href="/assets/winter-2027.css?v=20261229b">
<script defer src="/assets/new-year-events-2027.js?v=20261229b"></script>'''


class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.dates = {}
        self.cards = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'button' and 'data-day' in a:
            self.dates[a['data-day']] = a['data-date']
        elif tag == 'article' and 'data-days' in a:
            self.cards.append([a['id'], a['data-short'], a['data-days'], int(a['data-start'])])


def banner():
    calendar = Calendar()
    source = Path(__file__).resolve().parents[1] / EVENTS.strip('/') / 'index.html'
    calendar.feed(source.read_text(encoding='utf-8'))
    if not calendar.cards or not calendar.dates:
        raise ValueError('The winter feature needs dated events.')
    data = escape(json.dumps(calendar.cards, ensure_ascii=False, separators=(',', ':')), quote=True)
    return f'''<aside id="winter-feature" aria-label="浜松の年末年始" data-end-date="{max(calendar.dates.values())}" data-first="{min(calendar.dates.values())}" data-events="{data}">
<a class="season-heading" href="{EVENTS}" data-track-click="ny27_banner">
<img src="/assets/hamamatsu-newyear-2027.webp" width="1774" height="887" decoding="async" alt="">
<span><small>12/29（火）〜 1/11（月・祝）</small><strong>年末年始のイベント<span aria-hidden="true"> ›</span></strong></span></a>
<div class="near-days" hidden role="group" aria-label="今日と明日の催し"></div>
<a class="hours-link" href="{HOURS}" data-track-click="ny27_hours" data-end-date="2027-01-03">営業・休業を確認<span aria-hidden="true"> →</span></a>
</aside>'''
