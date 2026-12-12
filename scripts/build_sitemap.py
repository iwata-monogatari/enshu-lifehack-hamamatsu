#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""topics_master.json + トップページ/利用規約からsitemap.xmlを生成する。
実行: python3 scripts/build_sitemap.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://hamamatsu.enshu-lifehack.com'
PUBLISHABLE_STATUSES = ('ai-checked', 'machine-verified', 'human-verified', 'published')

def main():
    ledger = json.loads((ROOT / 'data/topics_master.json').read_text(encoding='utf-8'))
    published = [t for t in ledger if t.get('status') in PUBLISHABLE_STATUSES]
    hubs=json.loads((ROOT / 'data/guide-hubs.json').read_text(encoding='utf-8'))
    urls = ['/', '/terms/', '/about/', '/updates/', '/guides/'] + ['/guides/'+g['slug']+'/' for g in hubs['guides']] + sorted(t['href'] for t in published)
    extra = ['/kurashi-calendar/'] + ['/'+p.parent.relative_to(ROOT).as_posix()+'/' for p in sorted((ROOT/'discover').glob('*/index.html'))]
    urls.extend(u for u in extra if (ROOT/u.strip('/')/'index.html').exists() and u not in urls)
    edited = {"/", "/guides/", "/guides/family-home/", "/guides/visit/", "/updates/", "/kurashi-calendar/",
              "/life/family-grow/nursery-childcare/", "/life/education/after-school-club/"}
    from page_extras import HOME_HELP
    edited.update(HOME_HELP)
    edited.update(t["href"] for t in published if t.get("supplement_checked_date") == "2026-12-12")
    edited.add("/life/moving-out/")
    from xml.etree import ElementTree as ET
    old = ROOT / 'sitemap.xml'
    lastmods = {}
    if old.exists():
        for entry in ET.parse(old).getroot():
            url, when = entry.findtext('{*}loc'), entry.findtext('{*}lastmod')
            if url and when:
                lastmods[url] = when
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        when = lastmods.get(SITE+u,'')
        if u in edited:
            when = max(when,'2026-12-12')
        date = f'<lastmod>{when}</lastmod>' if when else ''
        lines.append(f'<url><loc>{SITE}{u}</loc>{date}</url>')
    lines.append('</urlset>')
    out = ROOT / 'sitemap.xml'
    out.write_text('\n'.join(lines) + '\n', encoding='utf-8', newline='\n')
    print(f'生成完了: {out}（{len(urls)}件）')

if __name__ == '__main__':
    main()
