// 端末内の検索と分野別一覧で共用する。検索語は外部へ送信しない。
export function normalizeQuery(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96))
    .replace(/こども|子供/g, '子ども').replace(/空家/g, '空き家')
    .replace(/申し?込み?/g, '申込').replace(/引っ?越し?/g, '引越')
    .replace(/[\s、,・／/。？?！!]+/gu, '');
}

export function queryTerms(raw) {
  const parts = String(raw ?? '').slice(0, 100).normalize('NFKC')
    .split(/[\s、,・/]+/u).map(normalizeQuery).filter(Boolean);
  const specific = parts.filter(term => !['浜松市', '浜松'].includes(term));
  return [...new Set(specific.length ? specific : parts)].slice(0, 10);
}

function fields(item) {
  return [
    [item.label, 6], [item.title, 5], ...(item.synonyms || []).map(s => [s, 6]),
    [item.category, 2], [item.lead, 1]
  ].filter(([text]) => text).map(([text, weight]) => [normalizeQuery(text), weight]);
}

function bestMatch(list, term) {
  let best = 0;
  for (const [value, weight] of list) {
    if (value === term) best = Math.max(best, weight * 4);
    else if (value.includes(term)) best = Math.max(best, weight * 2);
  }
  return best;
}

// Prefer coverage across distinct terms. A generic word such as 申込 alone
// must not outrank a guide that also matches 学童.
function rank(item, terms) {
  if (!terms.length) return 0;
  const list = fields(item);
  const compact = terms.join('');
  const full = bestMatch(list, compact);
  const scores = terms.map(t => bestMatch(list, t));
  if (full || scores.every(Boolean)) {
    return 100 + full * 2 + scores.reduce((a,b) => a + b, 0);
  }
  if (terms.length > 1 || compact.length < 4) return 0;
  // Last resort for a single natural-language phrase. Ignore two-character
  // coincidences in long queries and do not match fragments of numbers.
  if (/[0-9]/.test(compact)) return 0;
  for (let size = Math.min(8, compact.length - 1); size >= 3; size--) {
    let best = 0;
    for (let i = 0; i <= compact.length - size; i++) {
      const piece = compact.slice(i, i + size);
      if (!['浜松市','したい','すると','申込み','について','できます'].includes(piece)) {
        best = Math.max(best, bestMatch(list, piece));
      }
    }
    if (best) return size * 8 + best;
  }
  return 0;
}

export function scoreItem(item, rawQuery) {
  return rank(item, queryTerms(rawQuery));
}

export function searchTopics(items, rawQuery, opts = {}) {
  const terms = queryTerms(rawQuery);
  if (!terms.length) return [];
  const ranked = items.filter(i => !i.end || !opts.today || i.end >= opts.today)
    .map(item => ({item, score:rank(item, terms)}))
    .filter(r => r.score >= (opts.threshold ?? 1))
    .sort((a,b) => b.score - a.score);
  const strong = ranked[0]?.score >= 100;
  return ranked.filter(r => !strong || r.score >= 100)
    .slice(0, opts.limit ?? 8).map(({item, score}) => ({...item,score}));
}
