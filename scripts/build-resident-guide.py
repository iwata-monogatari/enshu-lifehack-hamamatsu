"""Build the home, purpose routes, complete directory and dated update log.
No network access: editorial input lives in data/guide-hubs.json and content/*.json.
"""
import json,re,html
from datetime import date
from pathlib import Path
from guide_photos import with_guide_photo
from page_extras import finish, family_service
from photo_referrals import HOME_PHOTOS, VISIT_PHOTOS, photo_links
from share_metadata import share_metadata
import winter_2027
R=Path(__file__).resolve().parent.parent
H=json.loads((R/'data/guide-hubs.json').read_text(encoding='utf-8'))
T=json.loads((R/'data/topics_master.json').read_text(encoding='utf-8'))
CAT=json.loads((R/'data/categories.json').read_text(encoding='utf-8'))['categories']
SITE='https://hamamatsu.enshu-lifehack.com'
CURRENT = date.fromisoformat(H['checked'])
DISPLAY_DATE = f'{CURRENT.year}年{CURRENT.month}月{CURRENT.day}日'
def esc(v):return html.escape(str(v),quote=True)
def life(s):return '/life/'+s+'/'
def card(link,title,body='',icon='',compact=False):
 return f'<a class="guide-card" href="{esc(link)}"><span class="icon" aria-hidden="true">{icon}</span><strong>{esc(title)}</strong><small>{esc(body)}</small><span class="arrow" aria-hidden="true">詳しく見る →</span></a>'
def layout(path,title,description,body,home=False):
 old=(R/'index.html').read_text(encoding='utf-8')
 bing=re.search(r'<meta name="msvalidate.01"[^>]*>',old)
 headmeta=bing.group() if home and bing else ''
 header=(R/'parts/header.html').read_text(encoding='utf-8').strip()
 footer=(R/'parts/footer.html').read_text(encoding='utf-8').strip()
 return f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)} | 浜松ライフハック</title><meta name="description" content="{esc(description)}">{headmeta}
<link rel="canonical" href="{SITE}{path}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
{share_metadata(SITE,path,title+' | 浜松ライフハック',description)}
<!-- PART:head-css:START --><link rel="stylesheet" href="/assets/site.css?v=20260705a"><!-- PART:head-css:END -->
<link rel="stylesheet" href="/assets/resident-guide.css?v=20261212">{winter_2027.ASSETS if home else ''}</head><body class="hub {'home' if home else 'guide-body'}">
<a href="#main" class="skip-link">本文へ移動</a><!-- PART:header:START -->{header}<!-- PART:header:END -->
<div class="notice"><div class="wrap">浜松市の非公式ガイドです。申請は各公式窓口へ。</div></div>
<main id="main"><div class="wrap">{body}
<nav class="guide-nav" aria-label="サイト案内"><a href="/">トップ</a><a href="/guides/">全ガイドを探す</a><a href="/updates/">確認した最新情報</a><a href="/about/">運営者・編集方針</a></nav>
</div></main><!-- PART:footer:START -->{footer}<!-- PART:footer:END -->
<script defer src="/assets/resident-guide.js?v=20261212"></script><script type="module" src="/assets/search-app.js?v=20261212"></script></body></html>'''
def write(path,title,desc,body,home=False):
 p=R/path.strip('/')/'index.html';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(finish(path, with_guide_photo(path, layout(path,title,desc,body,home))),encoding='utf-8',newline='\n')
EDITED=H['edited']
TERMS=json.loads((R/'data/search-terms.json').read_text(encoding='utf-8'))
LABELS={item['url'].replace(SITE,''):item['label'] for c in CAT for item in c['items']}
def expired(item):
 return bool(item.get('end') and item['end'] < EDITED)

def news(archive=False):
 items=sorted([n for n in H['news'] if expired(n)==archive],
              key=lambda n:n.get('end','9999-12-31'),reverse=archive)
 out=[]
 for n in items:
  end=f' data-end-date="{n["end"]}"' if n.get('end') else ''
  label='案内期間終了・記録' if archive else n['label']
  cls='news-item expired' if archive else 'news-item'
  out.append(f'<article class="{cls}"{end}><span class="news-status">{esc(label)}</span><h3><a href="{life(n["path"])}#guide-update">{esc(n["title"])}</a></h3><p>{esc(n["summary"])}</p><small>確認日：{esc(n.get("checked",H["checked"]))}</small></article>')
 ident=' id="past-notices"' if archive else ' id="current-notices"'
 return f'<div class="news-list"{ident}>'+''.join(out)+'</div>'

def highlights():
 entries=[dict(n) for n in H['notices']]
 for n in H['news']:
  if n.get('end') and 'home' in n:
   entries.append(dict(n,**n['home'],href=life(n['path'])+'#guide-update'))
 rows=''.join(f'<li data-end-date="{esc(n["end"])}"><a href="{esc(n["href"])}"><span>{esc(n["date"])}</span><strong>{esc(n["title"])}</strong><i aria-hidden="true">›</i></a></li>' for n in sorted(entries,key=lambda v:v.get('order',v['end'])) if not expired(n))
 return f'<section class="guide-section dated-links" id="latest" data-current-list><div class="section-top"><h2>これからの予定と締切</h2><a href="/updates/">更新記録を見る <span aria-hidden="true">→</span></a></div><ul>{rows}</ul><p>受付状況は各案内に掲載した公式窓口へご確認ください。</p></section>' if rows else ''

purpose='<div class="guide-grid">'+''.join(card('/guides/'+g['slug']+'/',g['title'],g['description'],g['icon']) for g in H['guides'])+'</div>'
search='''<div id="search" class="city-search">
<form action="/guides/" method="get" role="search">
<label for="site-search-input">困りごとや手続きの名前で探す</label>
<div class="search-line"><input type="search" id="site-search-input" placeholder="例：ごみ、学童、実家の売却" maxlength="100" autocomplete="off" enterkeyhint="search" aria-controls="search-results"><button type="submit"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>検索</button></div>
</form>
<nav class="search-examples" aria-label="よく調べられる言葉"><a href="/life/start-living/certificates/#guide-update">コンビニ交付</a><a href="/life/education/after-school-club/#guide-update">学童の申込み</a><a href="/life/family-grow/sick-child-care/">病児保育</a><a href="/guides/family-home/">親・実家</a></nav>
<noscript><p>検索にはJavaScriptが必要です。<a href="#category-links">13分野の一覧から探す</a></p></noscript>
</div>'''
urgent='<section class="guide-section urgent-panel" id="urgent"><h2>救急・防災</h2><p>命に関わる緊急時は119番。</p><div class="guide-grid">'+''.join(card(life(s),t,d,i) for s,t,d,i in [
('emergency/emergency-medical','救急車を呼ぶか迷う','119・#7119・#8000の使い分け','🚑'),('health-medical/holiday-night-emergency-care','夜間・休日の受診先','当番医・夜間救急室を確認','🏥'),('emergency/hazard-maps','避難先・災害リスク','住所から地図と避難情報を確認','🗺️')])+'</div></section>'
common=[
 ('start-living/garbage-sorting-calendar','ごみの収集日','地区別の日程・分別','🗑️'),
 ('start-living/certificates','住民票・戸籍','印鑑証明・コンビニ交付','📄'),
 ('start-living/moved-in','引っ越し・転入','住所変更の手順','🧭'),
 ('family-grow/nursery-childcare','保育園の申込み','入園・一時預かり','👶'),
 ('parents-care/care-started','親の介護','相談先と申請準備','👵'),
 ('housing/vacant-house','実家・空き家','管理・売却・解体補助','🏠'),
 ('education/after-school-club','学童保育','放課後児童会の申込み','🎒'),
 ('work-life/national-health-insurance-tax','国民健康保険料','計算方法と軽減','💴'),
 ('start-living/water-start-stop-fees','水道の手続き','開始・中止と連絡先','🚰')
]
checks=[('start-living/moved-in','引っ越してきた','住所・水道・ごみ・保険','🧭'),('family-grow/marriage','結婚した','届出後の名義と住所変更','💍'),('family-grow/childbirth','子どもが生まれた','届出・手当・保険・健診','👶'),('work-life/nhk-pension','退職・転職した','健康保険と年金の切替え','💴'),('parents-care/care-started','介護が必要になった','主治医・家族・相談先','👵'),('end-of-life/bereavement-procedures','家族が亡くなった','急ぐ届出と後日の手続き','🕊️'),('moving-out/moving-away','浜松から転出する','転出・片付け・水道中止','📦'),('housing/jikka-checklist','実家に帰省した','家の内外と家族の希望を10項目で確認','🏡')]
accordion=[]
for c in CAT:
 links=''.join(f'<li><a href="{esc(i["url"].replace(SITE,""))}">{esc(i["label"])}</a></li>' for i in c['items'])
 accordion.append(f'<details class="category" data-id="{c["id"]}"><summary><span class="topic-icon" aria-hidden="true">{c["emoji"]}</span><span class="card-text"><span class="card-title">{esc(c["title"])}</span><span class="card-desc">{esc(c["description"])}</span></span><span class="acc-arrow" aria-hidden="true"></span></summary><ul class="subitems">{links}<li class="subitems-more"><a href="{esc(c["url"].replace(SITE,""))}">この分野についてもっと詳しく見る</a></li></ul></details>')
finder=(R/'parts/photo-finder.html').read_text(encoding='utf-8').strip()
home=f'''<section class="city-hero" aria-labelledby="city-title">
<div class="city-copy"><p class="wards">中央区<span aria-hidden="true">・</span>浜名区<span aria-hidden="true">・</span>天竜区</p>
<h1 id="city-title">浜松市の暮らしと手続き</h1>{search}</div>
<figure class="home-hero-photo"><a href="https://hamamatsualb.atawi.link/features/hamamatsu-castle/?utm_source=hamamatsu_lifehack&amp;utm_medium=referral&amp;utm_campaign=local_gallery&amp;utm_content=castle_hero" data-track-click="home_photo_castle_hero" aria-label="浜松懐かし写真館で浜松城の昔の写真を見る"><img src="/assets/hamamatsu-castle-hero.webp" width="720" height="480" fetchpriority="high" decoding="async" alt="青空の下、石垣の上に建つ浜松城の天守と天守門"></a><figcaption><span>浜松城（中央区元城町）</span><a href="https://commons.wikimedia.org/wiki/File:Hamamatsu_Castle,_enkei-3.jpg">撮影 Saigen Jiro（CC0）</a></figcaption></figure>
</section>
<div class="result-area"><button type="button" class="search-clear" hidden>検索をクリア</button><div id="search-results" class="search-results" aria-live="polite" aria-atomic="false"></div></div>
{winter_2027.banner()}
<nav class="fast-links" aria-label="すぐに調べる">
<!-- KC-BANNER:START --><a href="/kurashi-calendar/" aria-label="ごみ・暮らしカレンダー"><span aria-hidden="true">🗓️</span>暮らしカレンダー</a><!-- KC-BANNER:END -->
<a href="#urgent"><span aria-hidden="true">🚑</span>救急・防災</a>
<a href="#category-links"><span aria-hidden="true">📚</span>分野別に探す</a></nav>
<section class="guide-section common-guides"><div class="section-top"><h2>よく使う手続き・相談</h2><a href="/guides/">全{len(T)}件を見る <span aria-hidden="true">→</span></a></div>
<div class="guide-grid">{''.join(card(life(s),t,d,i) for s,t,d,i in common)}</div></section>
{urgent}
{highlights()}
<section class="guide-section" id="purpose"><h2>浜松で、何をしたいですか？</h2>{purpose}</section>
<section class="guide-section"><h2>状況別チェックリスト</h2><p>確認した項目にチェックを付けられます。内容はこの端末のブラウザに保存されます。</p><div class="guide-grid compact">{''.join(card(life(s),t,d,i) for s,t,d,i in checks)}</div></section>
<section class="guide-section" id="category-links"><h2>暮らしの場面・目的から選ぶ</h2><p class="lead">13の分野から、必要な案内を開けます。<a href="/guides/">全{len(T)}ガイドを検索・絞り込み →</a></p><div class="category-accordion">{''.join(accordion)}</div></section>
<section class="guide-section"><h2>窓口は「区」と「手続き」で確認</h2><div class="local-area"><article><h3>中央区</h3><p>中央区役所のほか、東・西・南行政センターなど。用件によって担当窓口が異なります。</p></article><article><h3>浜名区</h3><p>浜名区役所・北行政センターなど。旧区名の案内を見たときは住所と担当を照合します。</p></article><article><h3>天竜区</h3><p>天竜区役所・各地域の窓口。訪問前に取扱業務と交通を確認してから出かけます。</p></article></div><p><a href="{life('start-living/city-hall-branches')}">窓口の場所・取扱業務を調べる →</a></p></section>

{finder}{HOME_PHOTOS}
<section class="guide-section weekend-events" id="weekend-events" data-weekend-events="hamamatsu" aria-labelledby="weekend-events-heading"><h2 id="weekend-events-heading">今週末のイベント</h2><p data-weekend-status role="status">最新の掲載情報は下のリンクからも確認できます。</p><ul data-weekend-list></ul><p><a href="https://enshu-lifehack.com/weekend-events/#hamamatsu">遠州ライフハックで今週末の開催情報を見る</a></p></section><script src="https://enshu-lifehack.com/weekend-events.js" defer></script>

<section class="guide-section guide-note"><h2>このサイトの情報について</h2><p>富士ヶ丘サービス株式会社（代表 大石浩之）が運営する非公式の案内サイトです。手続きの条件や受付状況は、各ページに掲載した公式窓口でご確認ください。</p><p>トップページ編集日：{EDITED}　<a href="/updates/">案内別の確認日・更新記録</a> ／ <a href="/about/">運営者・編集方針</a> ／ <a href="/terms/">利用条件</a></p></section>
<!-- PART:community-links:START --><!-- PART:community-links:END -->'''
write('/','浜松市の暮らしと手続き｜ごみ・住民票・子育て・介護・空き家','浜松市中央区・浜名区・天竜区のごみ収集日、住民票、保育園、親の介護、実家や空き家の相談先を検索。手続きの順番や期限を調べて、市の公式窓口に進めます。',home,True)
for g in H['guides']:
 body=f'<p class="breadcrumb"><a href="/">トップ</a> ／ <a href="/guides/">ガイド</a></p><p class="eyebrow">目的から選ぶ</p><h1><span aria-hidden="true">{g["icon"]}</span> {esc(g["title"])}</h1><p class="lead">{esc(g["lead"])}</p>'
 for s in g['sections']:
  castle = g['slug']=='visit' and s['title']=='浜松城公園を訪ねる'
  anchor = ' id="hamamatsu-castle-park"' if castle else ''
  body+=f'<section class="guide-section"{anchor}><h2>{esc(s["title"])}</h2><p>{esc(s["body"])}</p><ul class="source-links">'+''.join(f'<li><a href="{life(p)}">{esc(t)}</a></li>' for p,t in s['links'])+'</ul>'
  if castle:
   body+=photo_links('visit_photo',('hamamatsu-castle',))
  body+='</section>'
  if g['slug']=='visit' and s['title']=='文化・学びを楽しむ':
   body+=VISIT_PHOTOS
 body+=family_service('/guides/'+g['slug']+'/')
 guide_date = g.get('edited', EDITED if g['slug'] in ('visit','family-home') else '2026年11月18日')
 body+=f'<p class="guide-note">{guide_date}編集。手続きの条件・受付状況・出典はリンク先の各ガイドで確認できます。施設の予約や行政申請をこのサイトで受け付けるものではありません。</p>'
 write('/guides/'+g['slug']+'/',g['title'],g['description'],body)

options=''.join(f'<option>{esc(c)}</option>' for c in dict.fromkeys(x['category'] for x in T))
rows=[]
for t in T:
 label=LABELS.get(t['href'],t['title'])
 query=' '.join([label,t['title'],t['category'],*t.get('synonyms',[]),*TERMS['aliases'].get(t['href'][6:-1],[])])
 rows.append(f'<li data-category="{esc(t["category"])}" data-search="{esc(query)}"><a href="{t["href"]}"><span aria-hidden="true">{t["icon"]}</span> {esc(label)}</a><small>{esc(t["category"])}</small></li>')
body=f'<h1>浜松の暮らし・手続き 全{len(T)}ガイド</h1><p class="lead">目的から選ぶか、言葉と分野で絞り込めます。</p><section class="guide-section" id="directory"><h2>すべてのガイドから探す</h2><div class="directory-controls"><label>言葉で探す<input type="search" id="directory-query" maxlength="100" placeholder="例：ごみ、親、保育園"></label><label>分野<select id="directory-category"><option value="">すべての分野</option>{options}</select></label><button class="directory-clear" type="button">解除</button></div><p id="directory-count" aria-live="polite"></p><p id="directory-empty" hidden>一致するガイドがありません。言葉を短くするか、絞り込みを解除してください。</p><ul class="directory-list">{"".join(rows)}</ul></section><h2>目的別のガイド</h2>{purpose}'
write('/guides/','浜松の暮らし・手続き 全ガイド','全分野のガイドを言葉とカテゴリで絞り込んで探せます。',body)
supp=[t for t in T if t.get('supplement_checked_date')]
body=f'<h1>手続きの日程と更新記録</h1><p class="lead">掲載内容の整理日：{EDITED}。各案内の確認日と公式の情報をご覧ください。終了日の翌日から、日本時間を基準に下の記録欄に移します。</p><h2>これからの日程・手続きの変更点</h2>{news()}<h2>終了した案内</h2>{news(archive=True)}<h2>確認した範囲</h2><p>12月12日は戸籍のコンビニ交付の臨時休止、旅券オンライン申請、保育園の二次受付、学童の新規申込期限、空き家解体補助の事前相談、3区のごみカレンダーを確認しました。残枠や個別の申請可否は担当窓口へお問い合わせください。期限の表示は公式の受付状況とは連動していません。</p><h2>補足したページ</h2><ul class="source-links">'+''.join(f'<li><a href="{t["href"]}#guide-update">{esc(t["title"])}</a></li>' for t in supp)+'</ul><h2>市の新着を直接確認</h2><ul class="source-links"><li><a href="https://www.city.hamamatsu.shizuoka.jp/kurashi-tetsuzuki/oshirase.html">手続き・くらしのお知らせ</a></li><li><a href="https://www.city.hamamatsu.shizuoka.jp/kenko/oshirase.html">健康・医療・福祉のお知らせ</a></li><li><a href="https://www.city.hamamatsu.shizuoka.jp/">浜松市公式サイト</a></li></ul>'
write('/updates/','浜松市の手続きの日程と更新記録','浜松市の証明書、ごみ収集、子育て、補助金の期限と変更点を、終了した案内と分けて確認できます。',body)
body='''<h1>運営者・編集方針</h1><p class="lead">浜松市の制度を、暮らしの困りごとから探しやすくする非公式の案内サイトです。</p><h2>運営者</h2><p>富士ヶ丘サービス株式会社／代表 大石浩之。行政機関ではありません。会社情報は<a href="https://www.fujigaoka-service.co.jp/">運営会社の公式サイト</a>をご覧ください。</p><h2>情報をまとめるときの方針</h2><ul><li>市・県・国、施設や交通事業者などの一次情報を優先し、各ページに確認先を掲載します。</li><li>日付・費用・対象者は年度や制度ごとに区別します。確認できないことを推測で確定しません。</li><li>既存の基礎情報と新しい補足は、確認日と範囲を分けます。個別の申請可否や医療・法律・税務の専門判断は担当窓口へ確認してください。</li><li>申込み・診療・予約を代行するサイトではありません。公式情報への案内です。</li></ul><h2>民間サービスの案内</h2><p>運営会社の不動産・介護相談へのリンクは民間サービスです。利用は任意であり、行政の制度や申請の可否に影響しません。救急・避難の入口には営業案内を配置しません。</p><h2>チェックリストの保存</h2><p>チェック状態は端末のブラウザ内に保存します。チェック内容を行政や運営会社へ送信する機能はありません。共用端末では利用後にリセットしてください。</p><h2>誤り・古い情報に気付いたとき</h2><p>対象ページのURLと、誤りと思われる内容・公式の根拠を添え、<a href="https://www.fujigaoka-service.co.jp/">運営会社の問い合わせ窓口</a>へお知らせください。行政申請や救急相談は各公式窓口へ直接ご連絡ください。</p><p><a href="/terms/">利用条件</a> ／ <a href="/updates/">更新記録</a></p>'''
write('/about/','運営者・編集方針','浜松ライフハックの運営者、出典確認、確認日の考え方、民間サービスと公式手続きの区別。',body)
print('Built home, directory, 3 purpose guides, updates and about')
