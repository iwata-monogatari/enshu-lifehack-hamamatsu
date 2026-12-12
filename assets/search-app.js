import { searchTopics, normalizeQuery, queryTerms } from '/assets/search-core.mjs?v=20261212';

let pending;
function loadIndex() {
  if (!pending) {
    pending = fetch('/search-index.json?v=20261212').then(async res => {
      if (!res.ok) throw new Error('index unavailable');
      const items = await res.json();
      if (!Array.isArray(items)) throw new Error('invalid index');
      return items;
    }).catch(err => { pending = null; throw err; });
  }
  return pending;
}

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function setupSearch(input, output) {
  let version = 0;
  let timer;
  const reset = document.querySelector('.search-clear');
  function draw(hit) {
    const link = element('a', '', 'search-hit');
    link.href = hit.href;
    const icon = element('span', hit.icon, 'result-ic');
    const arrow = element('span', '›');
    icon.ariaHidden = arrow.ariaHidden = 'true';
    const info = element('span');
    info.append(element('strong', hit.label || hit.title), element('span', hit.category));
    link.append(icon,info,arrow);
    const li = element('li');
    li.append(link);
    return li;
  }
  async function run() {
    clearTimeout(timer);
    const id = ++version;
    const query = input.value.trim();
    reset.hidden = !query;
    output.replaceChildren();
    if (!query) return;
    output.append(element('p','検索しています…'));
    let items;
    try { items = await loadIndex(); }
    catch {
      if (id !== version) return;
      const retry = element('button','再読み込み');
      retry.type = 'button';
      retry.addEventListener('click',run);
      const link = element('a','全ガイドの一覧から探す');
      link.href = '/guides/';
      output.replaceChildren(element('p','検索データを読み込めませんでした。'),retry,link);
      return;
    }
    if (id !== version) return;
    const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo'}).format(new Date());
    const matched = searchTopics(items, query, {limit:items.length, today});
    const heading = element('h2', matched.length
      ? '「' + query + '」' + (matched[0].score < 100 ? 'に近い案内' : 'の検索結果') + '（' + matched.length + '件）'
      : '「' + query + '」に一致する案内がありません');
    output.replaceChildren(heading);
    if (matched.length) {
      const list = element('ul');
      const more = element('button','さらに表示');
      more.type = 'button';
      output.append(list,more);
      let shown = 0;
      function showNext() {
        const hits = matched.slice(shown,shown+6);
        list.append(...hits.map(draw));
        shown += hits.length;
        more.hidden = shown >= matched.length;
        more.textContent = 'さらに表示（残り' + (matched.length - shown) + '件）';
      }
      more.addEventListener('click',() => { const first = shown; showNext(); list.children[first]?.firstChild.focus(); });
      showNext();
    } else {
      output.append(element('p','「ごみ」「学童」など、短い言葉でもう一度お試しください。'));
      const link = element('a','13分野の一覧から探す');
      link.href = '#category-links';
      output.append(link);
    }
  }
  input.form.addEventListener('submit', event => { event.preventDefault(); run(); });
  input.addEventListener('input', event => {
    ++version;
    clearTimeout(timer);
    if (!input.value.trim()) run();
    else if (!event.isComposing) timer = setTimeout(run,120);
  });
  input.addEventListener('compositionend', () => { clearTimeout(timer); timer = setTimeout(run,120); });
  function clear() {
    input.value = '';
    run();
    input.focus();
    if (new URLSearchParams(location.search).has('q')) {
      const url = new URL(location.href);
      url.searchParams.delete('q');
      history.replaceState(null,'',url);
    }
  }
  reset.addEventListener('click',clear);
  input.addEventListener('keydown', event => { if (!event.isComposing && event.key === 'Escape') clear(); });
  const initial = new URLSearchParams(location.search).get('q');
  if (initial) input.value = initial.slice(0,100);
  if (input.value) run();
}

const input = document.getElementById('site-search-input');
if (input) setupSearch(input,document.getElementById('search-results'));

const directory = document.getElementById('directory-query');
if (directory) {
  const category = document.getElementById('directory-category');
  const rows = [...document.querySelectorAll('.directory-list li')].map(row => ({
    row, text: normalizeQuery(row.dataset.search)
  }));
  const filter = () => {
    const terms = queryTerms(directory.value);
    let count = 0;
    for (const {row,text} of rows) {
      row.hidden = (category.value && row.dataset.category !== category.value) || !terms.every(t => text.includes(t));
      if (!row.hidden) count++;
    }
    document.getElementById('directory-count').textContent = count + '件 / 全' + rows.length + '件';
    document.getElementById('directory-empty').hidden = count !== 0;
  };
  directory.addEventListener('input',filter);
  category.addEventListener('change',filter);
  document.querySelector('.directory-clear').addEventListener('click',() => {
    directory.value = category.value = ''; filter(); directory.focus();
  });
  filter();
}
