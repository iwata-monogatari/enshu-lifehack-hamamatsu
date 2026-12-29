(() => {
  const dates = [...document.querySelectorAll('.hours-dates button')];
  const entries = [...document.querySelectorAll('.hours-grid [data-on]')];
  const selected = new URLSearchParams(location.search).get('date');
  const share = document.querySelector('.winter-actions .line-send');
  const canonical = document.querySelector('link[rel=canonical]').href;
  const label = value => value ? Number(value.slice(5,7)) + '月' + Number(value.slice(8)) + '日' : '全日程';
  function choose(date) {
    for (const btn of dates) btn.setAttribute('aria-pressed',String(btn.dataset.date === date));
    for (const entry of entries) {
      const term = entry.querySelector('dt');
      term.dataset.period ||= term.textContent;
      term.textContent = date ? label(date) : term.dataset.period;
      entry.hidden = !!date && !entry.dataset.on.split(' ').includes(date);
    }
    document.querySelector('#hours-result').textContent = label(date) + 'を表示中';
    const url = new URL(canonical);
    if (date) {
      url.searchParams.set('date',date);
      url.hash = 'choose';
    }
    const line = new URL(share.href);
    line.searchParams.set('url',url.href);
    line.searchParams.set('text','浜松の年末年始の営業・休業 2026–2027　' + label(date));
    share.href = line.href;
    const text = date ? label(date) + 'の一覧をLINEで送る' : '家族にLINEで送る';
    share.textContent = text;
    share.setAttribute('aria-label',text + '（新しい画面）');
  }
  for (const btn of dates) btn.addEventListener('click', () => choose(btn.dataset.date));
  choose(dates.some(b => b.dataset.date === selected) ? selected : '');
  document.querySelector('.hours-select').hidden = false;
  let timer;
  function refresh() {
    const now = Date.now() + 9 * 3600000;
    const today = new Date(now).toISOString().slice(0,10);
    for (const btn of dates) {
      if (btn.dataset.date === today) btn.setAttribute('aria-current','date');
      else btn.removeAttribute('aria-current');
    }
    document.querySelector('.archive').hidden = today <= dates.at(-1).dataset.date;
    clearTimeout(timer);
    timer = setTimeout(refresh,86400000 - now % 86400000 + 100);
  }
  refresh();
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
