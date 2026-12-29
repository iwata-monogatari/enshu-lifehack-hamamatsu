// Dates run from Dec 29 to Jan 11, with no repeated day of the month.
(() => {
  const scope = document.querySelector('.winter27 main');
  const area = scope.querySelector('#area');
  const buttons = [...scope.querySelectorAll('[data-day]')];
  const list = scope.querySelector('#schedule');
  const original = [...list.children];
  const cards = original.filter(el => el.matches('article'));
  const headings = original.filter(el => el.matches('.group'));
  const dayTitle = scope.querySelector('.day-title');
  const reset = scope.querySelector('#show-all');
  const firstTimes = new Map(cards.map(card => [card, card.querySelector('.when span').textContent]));
  const jstDate = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  let day = null;

  function filter() {
    const label = day ? day.getAttribute('aria-label') : '全日程';
    const ward = area.value;
    for (const btn of buttons) btn.setAttribute('aria-pressed', String(btn === day));
    const matches = cards.filter(card => {
      const ok = (!ward || ward === card.dataset.ward) &&
        (!day || card.dataset.days.split(' ').includes(day.dataset.day));
      card.hidden = !ok;
      return ok;
    });
    const filtered = !!(day || ward);
    scope.querySelector('.sections').hidden = filtered;
    scope.querySelector('.empty').hidden = matches.length !== 0;
    scope.querySelector('#matches').textContent =
      label + '・' + (ward || '全区') + '　' + matches.length + '件';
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
    const today = jstDate.format(new Date());
    const archived = today > buttons.at(-1).dataset.date;
    scope.querySelector('.archive').hidden = !archived;
    for (const b of buttons) {
      if (b.dataset.date === today) b.setAttribute('aria-current','date');
      else b.removeAttribute('aria-current');
    }
    for (const card of cards) {
      card.querySelector('.when small').hidden = archived || today <= card.dataset.last;
    }
  }
  for (const btn of buttons) btn.addEventListener('click', () => {
    day = day === btn ? null : btn;
    filter();
  });
  area.addEventListener('change', filter);
  reset.addEventListener('click', () => {
    day = null;
    area.value = '';
    filter();
    buttons[0].focus({preventScroll:true});
  });
  showStatus();
  filter();
  scope.querySelector('.tools').hidden = false;
  window.addEventListener('pageshow', () => { showStatus(); filter(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showStatus(); });
})();
