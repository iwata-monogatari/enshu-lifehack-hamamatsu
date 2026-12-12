(() => {
  for (const group of document.querySelectorAll('.type-panels')) {
    const panels = [...group.querySelectorAll('.type-panel')];
    const links = [...group.previousElementSibling.querySelectorAll('a')];
    group.dataset.enhanced = 'true';
    const activate = () => {
      const selected = panels.find(panel => '#' + panel.id === location.hash) || panels[0];
      panels.forEach(panel => panel.classList.toggle('is-active', panel === selected));
      links.forEach(link => {
        if (link.hash === '#' + selected.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };
    window.addEventListener('hashchange', activate);
    activate();
  }
  for (const box of document.querySelectorAll('[data-checklist]')) {
    const key = 'hamamatsu-checklist-v1:' + box.dataset.checklist;
    const checks = [...box.querySelectorAll('input[type=checkbox]')];
    let storageAvailable = true;
    try { const values = JSON.parse(localStorage.getItem(key) || '[]'); checks.forEach((c,i)=>c.checked=values.includes(i)); } catch { storageAvailable=false; }
    const show = () => { box.querySelector('.check-progress').textContent = `${checks.filter(c=>c.checked).length} / ${checks.length} 項目を確認済み` + (storageAvailable ? '' : '（このブラウザでは保存できません）'); };
    const save = () => { try { localStorage.setItem(key,JSON.stringify(checks.flatMap((c,i)=>c.checked?[i]:[]))); } catch { storageAvailable=false; } show(); };
    checks.forEach(c=>c.addEventListener('change',save));
    box.querySelector('.check-reset').addEventListener('click',()=>{checks.forEach(c=>c.checked=false);save();});show();
  }
  // The static lists reflect the editorial date. Keep them current between builds.
  function refreshNotices() {
    const today = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
    const archive = document.getElementById('past-notices');
    for (const card of document.querySelectorAll('[data-end-date]')) {
      if (today <= card.dataset.endDate || card.closest('#past-notices')) continue;
      if (archive && card.matches('.news-item')) {
        card.classList.add('expired');
        card.querySelector('.news-status').textContent = '案内期間終了・記録';
        archive.prepend(card);
      } else {
        card.hidden = true;
      }
    }
    for (const block of document.querySelectorAll('[data-current-list]')) {
      block.hidden = !block.querySelector('[data-end-date]:not([hidden])');
    }
  }
  refreshNotices();
  window.addEventListener('pageshow',refreshNotices);
  if (document.querySelector('[data-end-date]')) {
    const midnight = () => {
      const jst = Date.now() + 9 * 60 * 60 * 1000;
      setTimeout(() => { refreshNotices(); midnight(); }, 86400000 - jst % 86400000 + 100);
    };
    midnight();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshNotices(); });
})();
