// 実家ガイド。保存対象はチェックの有無だけ。診断・試算には通信を使わない。
(() => {
  'use strict';
  const root = document.querySelector('.jikka #main');
  const one = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));
  all('[data-js]').forEach(el => { el.hidden = false; });
  all('[data-print]').forEach(el => el.addEventListener('click', () => window.print()));

  if (one('#list')) {
    const key = 'hamamatsu.jikka.checklist.v1';
    const items = all('#list input');
    const unavailable = () => {
      one('#memory').textContent = 'このブラウザでは保存できません。画面を閉じる前に印刷するか、紙に控えてください。';
    };
    function refresh() {
      const count = items.filter(el => el.checked).length;
      one('#done').textContent = count + ' / 10 項目を確認';
      one('progress').value = count;
    }
    function save() {
      refresh();
      try {
        if (items.some(el => el.checked)) {
          localStorage.setItem(key, items.map(el => Number(el.checked)).join(''));
        } else {
          localStorage.removeItem(key);
        }
      } catch { unavailable(); }
    }
    try {
      const bits = localStorage.getItem(key);
      if (/^[01]{10}$/.test(bits)) items.forEach((el, i) => { el.checked = bits[i] === '1'; });
    } catch { unavailable(); }
    refresh();
    one('#list').addEventListener('change', save);
    one('#clear-list').addEventListener('click', () => {
      items.forEach(el => { el.checked = false; });
      save();
    });
  }

  if (one('#estimate')) {
    const fields = all('.amounts input');
    const yen = n => n.toLocaleString('ja-JP') + '円';
    function calculate() {
      const values = fields.map(el => {
        const raw = el.value.normalize('NFKC').trim();
        const valid = !raw || /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw);
        el.setAttribute('aria-invalid', String(!valid));
        if (!valid) return NaN;
        return raw ? Number(raw.replaceAll(',', '')) : null;
      });
      const [month, tax, policy, work] = values.map(n => n ?? 0);
      const count = values.filter(v => v !== null).length;
      const invalid = values.some(Number.isNaN);
      one('#total').textContent = invalid ? '金額を確認してください' :
        count ? '年間の小計　' + yen(month * 12 + tax + policy + work) : '年間の小計　―';
      one('#breakdown').textContent = invalid ? '0以上の整数で入力してください。単位や小数、マイナス記号は使えません。' :
        count ? count + '項目を集計　月額分 ' + yen(month) + ' × 12 ＋ 年額分 ' + yen(tax + policy + work) :
        '分かる費用を入れると、ここに小計が出ます。';
    }
    fields.forEach(el => el.addEventListener('input', calculate));
    one('#example').addEventListener('click', () => { fields[0].value = '2500'; calculate(); });
    one('#clear-money').addEventListener('click', () => {
      fields.forEach(el => { el.value = ''; });
      calculate();
    });
    calculate();
  }

  if (one('#quiz')) {
    const groups = all('#quiz fieldset');
    const result = one('#result');
    const answers = () => groups.map(g => g.querySelector(':checked')?.value);
    function update() {
      const count = answers().filter(v => v !== undefined).length;
      one('#answered').textContent = count + ' / 5 問に回答';
      one('progress').value = count;
      one('#error').textContent = '';
      result.hidden = true;
    }
    function decide([condition, resident, owner, use, upkeep]) {
      if (condition === '0') return ['近づかず、安全の確保を優先', '建材の落下や塀の倒壊が心配なときは、敷地に立ち入って調べず、所在地を担当する市の窓口や専門業者に相談しましょう。', '#help', '市の窓口を確認する'];
      if (resident === '0') return ['住み続けるために必要なことを聞く', '住んでいる方の希望を出発点に、日々の困りごとを一つ聞きましょう。家の状態が分からない場合は、安全に見られる範囲で確認を。', 'jikka-checklist', '帰省時の10項目を開く'];
      if (resident === '2') return ['まず、暮らしている人の希望を聞く', '家の使い方を変える前に、今後も住みたいか、手伝ってほしいことがあるかを聞いてみましょう。', 'jikka-inheritance', '家族との会話例を読む'];
      if (condition === '2') return ['現地の様子を確かめる', 'しばらく見ていない家は、外から様子を確認しましょう。遠方なら、所有者に相談して地域の見守りサービスも検討できます。', 'jikka-checklist', '家の内外で確認すること'];
      if (owner === '1') return ['土地と建物の名義を確かめる', '名義人や以前の相続が未確認です。登記事項証明書を確認し、手続きや期限を司法書士などに相談しましょう。', '#help', '登記の相談先を見る'];
      if (owner === '2') return ['家族で希望をすり合わせる', '誰が使いたいか、誰が管理できるかを分けて聞きましょう。争いがあるときは、処分を進めず法律相談を利用してください。', 'jikka-inheritance', '話す順番と相談先を確認する'];
      if (upkeep === '2') return ['まず、年間の維持費を出す', '税金や保険料、草刈りなどを年単位で整理し、誰がどのくらい負担できるかを話しましょう。', 'akiya-costs', '維持費を試算する'];
      if (use === '0' && upkeep === '0') return ['残して使う準備を進める', '使い道と管理のめどがあります。利用を始める日と、それまでの見回り・修繕の担当を決めておきましょう。', 'jikka-checklist', '管理のチェック項目を見る'];
      if (use === '0') return ['残す場合の管理委託を比べる', '使う予定はあっても、今の管理には負担があります。外に頼みたい作業を絞り、見守り・草刈り・修繕を分けて見積もりましょう。', 'akiya-costs', '見守りの料金例を確認'];
      if (use === '1') return ['保有と、現状のまま売る場合を比較', '今のところ使う予定がありません。1年分の維持費と、現状のまま売った場合の手取り見込みを並べましょう。解体を先に決める必要はありません。', 'akiya-costs', '売却と管理の費用を比べる'];
      return ['いったん保留し、見直す日を決める', '使い道は未定です。次に話す日を決め、それまでの管理担当と費用を確認しましょう。負担が大きければ一部を委託する方法もあります。', 'akiya-costs', '管理の費用を調べる'];
    }
    one('#quiz').addEventListener('change', update);
    one('#clear-quiz').addEventListener('click', () => {
      all('#quiz input').forEach(el => { el.checked = false; });
      update();
      groups[0].querySelector('input').focus();
    });
    one('#show').addEventListener('click', () => {
      const values = answers();
      const missing = values.indexOf(undefined);
      if (missing !== -1) {
        groups[missing].querySelector('legend').after(one('#error'));
        one('#error').textContent = '問' + (missing + 1) + 'の回答を選んでください。';
        groups[missing].querySelector('input').focus();
        return;
      }
      const [title, note, path, label] = decide(values);
      one('#result h3').textContent = title;
      one('#result p').textContent = note;
      one('#result a').textContent = label;
      one('#result a').href = path.startsWith('#') ? path : '/life/housing/' + path + '/';
      one('#result a[href="#karte"]').hidden = !(values[3] === '1' && path === 'akiya-costs' && values[4] !== '2');
      result.hidden = false;
      result.focus({preventScroll:true});
      result.scrollIntoView({block:'center'});
    });
    update();
  }
})();
