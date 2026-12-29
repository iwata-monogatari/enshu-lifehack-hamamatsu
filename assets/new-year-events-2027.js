// Dates run from Dec 29 to Jan 11, with no repeated day of the month.
(() => {
  const home = document.querySelector('#winter-feature');
  const scope = document.querySelector('.winter27 main');
  const eventsPath = '/life/play-out/new-year-events-2027/';
  const msDay = 86400000;
  const jst = () => Date.now() + 9 * 3600000;
  const iso = instant => new Date(instant).toISOString().slice(0,10);
  const dayLabel = stamp => {
    const date = new Date(stamp);
    return (date.getUTCMonth()+1) + '/' + date.getUTCDate() + '（' + '日月火水木金土'[date.getUTCDay()] + '）';
  };
  function watchClock(render) {
    let alarm;
    function tick() {
      clearTimeout(alarm);
      render();
      alarm = setTimeout(tick, 3600000 - jst() % 3600000 + 100);
    }
    tick();
    window.addEventListener('pageshow', tick);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  }
  // Link to absolute local dates, so a shared "tomorrow" still works next week.
  function nearby(root, items, first, last, choose, ward = '') {
    const slot = root.querySelector('.near-days');
    const now = jst();
    const children = [];
    for (const offset of [0,1]) {
      const stamp = now + msDay * offset;
      const date = iso(stamp);
      if (date < first || date > last) continue;
      const num = String(new Date(stamp).getUTCDate());
      const rows = items.filter(row => row[2].split(' ').includes(num));
      const start = row => row[0] === 'kanzanji' && num === '1' ? 20 :
        row[0] === 'castle' && num !== '1' ? 830 : row[3];
      rows.sort((a,b) => start(a)-start(b));
      const hour = offset ? 0 : new Date(now).getUTCHours() * 100;
      const pick = rows.find(row => start(row) >= hour) || rows.at(-1);
      const btn = document.createElement(choose ? 'button' : 'a');
      btn.dataset.quick = date;
      if (choose) {
        btn.type = 'button';
        btn.addEventListener('click', () => choose(date));
      } else {
        btn.href = eventsPath + '?date=' + date + '#choose';
        btn.dataset.trackClick = offset ? 'ny27_tomorrow' : 'ny27_today';
      }
      const label = document.createElement('strong');
      label.textContent = (offset ? '明日 ' : '今日 ') + dayLabel(stamp) + ' ' + rows.length + '件';
      const sample = document.createElement('span');
      const name = pick && pick[0] === 'kanzanji' && num === '1' ? '愛宕神社の手筒花火' : pick?.[1];
      sample.textContent = name || ward + 'の掲載なし';
      btn.append(label, sample);
      children.push(btn);
    }
    slot.replaceChildren(...children);
    slot.hidden = !children.length;
  }
  if (home) {
    const items = JSON.parse(home.dataset.events);
    watchClock(() => {
      const today = iso(jst());
      home.hidden = today > home.dataset.endDate || today < home.dataset.first;
      if (!home.hidden) nearby(home, items, home.dataset.first, home.dataset.endDate);
    });
    return;
  }
  if (!scope) return;
  const area = scope.querySelector('#area');
  const buttons = [...scope.querySelectorAll('[data-day]')];
  const list = scope.querySelector('#schedule');
  const original = [...list.children];
  const cards = original.filter(el => el.matches('article'));
  const headings = original.filter(el => el.matches('.group'));
  const dayTitle = scope.querySelector('.day-title');
  const reset = scope.querySelector('#show-all');
  const firstTimes = new Map(cards.map(card => [card, card.querySelector('.when span').textContent]));
  const query = new URLSearchParams(location.search);
  const genres = [...scope.querySelectorAll('button[data-genre]')];
  // The original single-genre links and combinations use the same query key.
  const requested = query.getAll('genre');
  const selected = new Set(genres.map(b => b.dataset.genre).filter(key => key && requested.includes(key)));
  const choices = () => genres.filter(b => selected.has(b.dataset.genre));
  function matchesOptions(card) {
    if (area.value && card.dataset.ward !== area.value) return false;
    const tags = card.dataset.genres.split(' ');
    for (const key of selected) if (!tags.includes(key)) return false;
    return true;
  }
  let day = buttons.find(btn => btn.dataset.date === query.get('date')) || null;
  area.value = [...area.options].find(o => o.value === query.get('area'))?.value || '';
  let relative = false;
  const share = scope.querySelector('.winter-actions .line-send');
  const canonical = document.querySelector('link[rel=canonical]').href;
  function updateShare() {
    const url = new URL(canonical);
    const label = ['浜松の年末年始イベント 2026–2027'];
    if (day) {
      url.searchParams.set('date', day.dataset.date);
      label.push(day.getAttribute('aria-label'));
    }
    if (area.value) {
      url.searchParams.set('area', area.value);
      label.push(area.value);
    }
    for (const genre of choices()) {
      url.searchParams.append('genre', genre.dataset.genre);
      label.push(genre.textContent);
    }
    if (url.search) url.hash = 'choose';
    const dest = new URL(share.href);
    dest.searchParams.set('url',url.href);
    dest.searchParams.set('text',label.join('　'));
    share.href = dest.href;
    share.textContent = url.search ? '絞り込み結果をLINEで送る' : '家族にLINEで送る';
    share.setAttribute('aria-label', label.join(' ') + 'をLINEで送る（新しい画面）');
  }
  function refreshShortcuts() {
    const items = cards.filter(matchesOptions)
      .map(c => [c.id,c.dataset.short,c.dataset.days,Number(c.dataset.start)]);
    nearby(scope,items,buttons[0].dataset.date,buttons.at(-1).dataset.date, date => {
      relative = date === iso(jst()) ? 'today' : 'tomorrow';
      day = buttons.find(b => b.dataset.date === date);
      filter();
    },selected.size ? 'この条件で' : area.value);
    scope.querySelector('.day-note').hidden = scope.querySelector('.near-days').hidden;
  }

  function filter() {
    const label = day ? day.getAttribute('aria-label') : '全日程';
    const ward = area.value;
    for (const btn of scope.querySelectorAll('[data-quick]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.quick === day?.dataset.date));
    }
    updateShare();
    for (const btn of genres) {
      const key = btn.dataset.genre;
      btn.setAttribute('aria-pressed', String(key ? selected.has(key) : !selected.size));
    }
    for (const btn of buttons) btn.setAttribute('aria-pressed', String(btn === day));
    const matches = cards.filter(card => {
      const ok = matchesOptions(card) &&
        (!day || card.dataset.days.split(' ').includes(day.dataset.day));
      card.hidden = !ok;
      return ok;
    });
    const purpose = choices().map(b => b.textContent).join('・');
    const filtered = !!(day || ward || purpose);
    scope.querySelector('.sections').hidden = filtered;
    scope.querySelector('.empty').hidden = matches.length !== 0;
    const result = scope.querySelector('#matches');
    const where = label + '・' + (ward || '全区');
    const count = '　' + matches.length + '件';
    if (purpose) {
      const summary = document.createElement('span');
      summary.textContent = purpose + count;
      result.replaceChildren(where, ' ', summary);
    } else {
      result.textContent = where + count;
    }
    dayTitle.hidden = !day || !matches.length;
    dayTitle.textContent = day ? label + 'の予定' : '';
    for (const card of matches) {
      let start = firstTimes.get(card);
      if (day && card.id === 'kanzanji' && day.dataset.day === '1') start = '0:20頃 手筒花火';
      if (day && card.id === 'castle' && day.dataset.day !== '1') start = '8:30開城';
      card.querySelector('.when span').textContent = start;
    }
    // On New Year's Day the fireworks start just after midnight.
    function order(card) {
      if (card.id === 'kanzanji' && day.dataset.day === '1') return 20;
      return Number(card.dataset.start);
    }
    if (day) {
      headings.forEach(h => { h.hidden = true; });
      list.append(...matches.sort((a,b) => order(a) - order(b)));
    } else {
      list.append(...original);
      for (const h of headings) {
        let sibling = h.nextElementSibling;
        while (sibling && sibling.matches('article') && sibling.hidden) {
          sibling = sibling.nextElementSibling;
        }
        h.hidden = !sibling || !sibling.matches('article');
      }
    }
    reset.disabled = !filtered;
  }

  function showStatus() {
    const today = iso(jst());
    if (relative) {
      const relativeDate = iso(jst() + (relative === 'tomorrow' ? msDay : 0));
      day = buttons.find(b => b.dataset.date === relativeDate) || null;
    }
    const archived = today > buttons.at(-1).dataset.date;
    scope.querySelector('.archive').hidden = !archived;
    for (const b of buttons) {
      if (b.dataset.date === today) b.setAttribute('aria-current','date');
      else b.removeAttribute('aria-current');
    }
    for (const card of cards) {
      card.querySelector('.when small').hidden = archived || today <= card.dataset.last;
    }
    refreshShortcuts();
    filter();
  }
  for (const btn of buttons) btn.addEventListener('click', () => {
    relative = false;
    day = day === btn ? null : btn;
    filter();
  });
  area.addEventListener('change', () => { refreshShortcuts(); filter(); });
  for (const btn of genres) btn.addEventListener('click', () => {
    const key = btn.dataset.genre;
    if (!key) selected.clear();
    else if (selected.has(key)) selected.delete(key);
    else selected.add(key);
    refreshShortcuts();
    filter();
  });
  reset.addEventListener('click', () => {
    relative = false;
    day = null;
    area.value = '';
    selected.clear();
    refreshShortcuts();
    filter();
    buttons[0].focus({preventScroll:true});
  });
  watchClock(showStatus);
  scope.querySelector('.tools').hidden = false;
})();
