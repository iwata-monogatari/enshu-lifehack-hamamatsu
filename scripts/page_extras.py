"""Keep the existing structured data and add share previews on rebuilds."""
import json
import re
from html import escape, unescape
from pathlib import Path
from share_metadata import share_metadata

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://hamamatsu.enshu-lifehack.com"
TITLES = json.loads((ROOT / "data/page-titles.json").read_text(encoding="utf-8"))
SCHEMA = re.compile(r'<!-- AISEO:START --><script type="application/ld\+json">(.*?)</script><!-- AISEO:END -->', re.S)
HOME_HELP = {"/guides/family-home/", "/life/housing/sell-house/", "/life/housing/clean-parents-house/",
             "/life/housing/vacant-house/", "/life/end-of-life/inherited-vacant-house/",
             "/life/troubles-consult/vacant-house-consultation/"}


def family_service(path):
    if path not in HOME_HELP:
        return ''
    slug = path.strip('/').split('/')[-1].replace('-', '_')
    return f'''<aside class="family-service" aria-label="運営会社の民間相談">
<p class="service-by">富士ヶ丘サービス株式会社の民間相談</p>
<h2>実家を残すか、売るか迷ったら</h2>
<p>「実家カルテ」では、家の価格の目安や管理の課題、次に確認することをまとめます。売却を決める前でもご相談いただけます。</p>
<a class="service-action" href="https://fudosan.atawi.link/?utm_source=hamamatsu_lifehack&amp;utm_medium=referral&amp;utm_campaign=city_support&amp;utm_content={slug}_karte#apply" data-track-click="guide_karte_{slug}">無料の実家カルテを依頼する <span aria-hidden="true">→</span></a>
<p class="service-note">ご利用は任意です。市の補助金の申請や審査は、浜松市の窓口へお問い合わせください。</p></aside>'''


def finish(path, markup):
    output = ROOT / path.strip("/") / "index.html"
    title = unescape(re.search(r"<title>(.*?)</title>", markup).group(1))
    description = unescape(re.search(r'<meta name="description" content="([^"]*)"', markup).group(1))
    key = path.removeprefix('/life/').strip('/')
    if path.startswith('/life/') and key in TITLES:
        new_title = TITLES[key] + ' | 浜松ライフハック'
        markup = markup.replace('<title>'+escape(title)+'</title>', '<title>'+escape(new_title)+'</title>')
        markup = markup.replace('property="og:title" content="'+escape(title)+'"', 'property="og:title" content="'+escape(new_title)+'"')
        title = new_title
    if 'property="og:image"' not in markup:
        tags = share_metadata(SITE, path, title, description)
        markup = re.sub(r'<link rel="canonical"[^>]*>', lambda m:m[0]+'\n'+tags, markup, count=1)
    old = output.read_text(encoding='utf-8') if output.exists() else ''
    schema = SCHEMA.search(markup) or SCHEMA.search(old)
    if schema:
        # Do not discard editorial Q&A or breadcrumb entries during template updates.
        data = json.loads(schema[1])
        for item in data.get('@graph', []):
            if item.get('@type') == 'WebPage':
                item['name'] = title.removesuffix(' | 浜松ライフハック')
                item['description'] = description
            elif item.get('@type') == 'WebSite' and path == '/':
                item['description'] = description
        encoded = json.dumps(data, ensure_ascii=False, separators=(',',':')).replace('<',r'\u003c')
        block = schema[0].replace(schema[1],encoded)
        if SCHEMA.search(markup):
            markup = SCHEMA.sub(lambda _:block, markup, count=1)
        else:
            markup = markup.replace('</head>',block+'\n</head>',1)
    return markup


if __name__ == '__main__':
    for name in ['terms', 'kurashi-calendar', 'discover/hamamatsu-observatory-festival-2026']:
        page = ROOT / name / 'index.html'
        if page.exists():
            page.write_text(finish('/'+name+'/',page.read_text(encoding='utf-8')),encoding='utf-8',newline='\n')
