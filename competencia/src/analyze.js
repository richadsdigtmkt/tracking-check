// Lógica pura del informe: sin llamadas de red, para poder probarla.

const MARKETS = {
  ES: { location: 2724, language: 'es' },
  DE: { location: 2276, language: 'de' },
  AT: { location: 2040, language: 'de' },
  CH: { location: 2756, language: 'de' },
};

/** Deja un dominio limpio (sin protocolo, ruta ni www) o lanza un error con código. */
function normalizeDomain(input) {
  let s = String(input || '').trim().toLowerCase();
  if (!s) throw Object.assign(new Error('domain_empty'), { code: 'domain_empty' });
  s = s.replace(/^[a-z]+:\/\//, '').split(/[/?#]/)[0].replace(/:\d+$/, '').replace(/^www\./, '').replace(/\.$/, '');
  const ok = s.length <= 253 && /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(s);
  if (!ok || /^\d+\.\d+\.\d+\.\d+$/.test(s)) throw Object.assign(new Error('domain_invalid'), { code: 'domain_invalid' });
  return s;
}

const cleanHost = (h) => String(h || '').toLowerCase().replace(/^www\./, '');

/** Una URL o dominio pertenece a un dominio raíz (incluye subdominios). */
function belongsTo(host, root) {
  const h = cleanHost(host);
  return h === root || h.endsWith('.' + root);
}

/** Primera parte del dominio, para no muestrear búsquedas de marca del propio prospecto. */
function brandToken(domain) {
  const label = domain.split('.')[0];
  const first = label.split('-')[0];
  return first.length >= 4 ? first : label.length >= 4 ? label : '';
}

/** Elige las keywords a muestrear: con volumen, sin la marca del prospecto, de mayor a menor volumen. */
function pickKeywords(list, domain, n = 30) {
  const brand = brandToken(domain);
  const seen = new Set();
  const out = [];
  const sorted = [...(list || [])].filter((k) => k && k.keyword).sort((a, b) => (b.search_volume || 0) - (a.search_volume || 0));
  for (const k of sorted) {
    const kw = String(k.keyword).toLowerCase().trim();
    if (!kw || seen.has(kw)) continue;
    if ((k.search_volume || 0) < 20) continue;
    if (brand && kw.replace(/\s+/g, '').includes(brand)) continue;
    seen.add(kw);
    out.push({
      keyword: kw,
      volume: k.search_volume || 0,
      cpc: k.cpc == null ? null : Number(k.cpc),
      low: k.low_top_of_page_bid == null ? null : Number(k.low_top_of_page_bid),
      high: k.high_top_of_page_bid == null ? null : Number(k.high_top_of_page_bid),
      competition: k.competition || null,
    });
    if (out.length >= n) break;
  }
  return out;
}

function median(nums) {
  const a = nums.filter((x) => typeof x === 'number' && isFinite(x) && x > 0).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/** Resumen del mercado a partir de las keywords elegidas. */
function marketSummary(keywords) {
  const volume = keywords.reduce((s, k) => s + (k.volume || 0), 0);
  const cpcMedian = median(keywords.map((k) => k.cpc));
  const lows = keywords.map((k) => k.low).filter((x) => x > 0);
  const highs = keywords.map((k) => k.high).filter((x) => x > 0);
  return {
    keywordCount: keywords.length,
    volume,
    cpcMedian,
    bidLow: lows.length ? Math.min(...lows) : null,
    bidHigh: highs.length ? Math.max(...highs) : null,
  };
}

/**
 * Junta las muestras de SERP: quién sale en los anuncios, en qué keywords y con qué frecuencia.
 * samples: [{ keyword, device, items }] (items tal como los da DataForSEO). Las muestras fallidas no cuentan.
 */
function aggregate(samples, ownDomain, competitors = []) {
  const ok = samples.filter((s) => Array.isArray(s.items));
  const total = ok.length;
  const advertisers = new Map();
  let ownAds = 0;
  let serpsWithAds = 0;
  for (const s of ok) {
    const paid = s.items.filter((it) => it && it.type === 'paid' && it.domain);
    if (paid.length) serpsWithAds++;
    const seenHere = new Set();
    for (const it of paid) {
      const host = cleanHost(it.domain);
      if (belongsTo(host, ownDomain)) {
        if (!seenHere.has(ownDomain)) ownAds++;
        seenHere.add(ownDomain);
        continue;
      }
      if (seenHere.has(host)) continue;
      seenHere.add(host);
      const a = advertisers.get(host) || { domain: host, appearances: 0, keywords: new Set(), titles: new Set() };
      a.appearances++;
      a.keywords.add(s.keyword);
      if (it.title && a.titles.size < 2) a.titles.add(String(it.title).slice(0, 120));
      advertisers.set(host, a);
    }
  }
  const list = [...advertisers.values()]
    .map((a) => ({ domain: a.domain, appearances: a.appearances, share: total ? a.appearances / total : 0, keywords: [...a.keywords], titles: [...a.titles] }))
    .sort((x, y) => y.appearances - x.appearances || x.domain.localeCompare(y.domain));
  const watched = competitors.map((c) => {
    const hits = list.filter((a) => belongsTo(a.domain, c));
    const appearances = hits.reduce((s, a) => s + a.appearances, 0);
    const keywords = [...new Set(hits.flatMap((a) => a.keywords))];
    return { domain: c, detected: appearances > 0, appearances, share: total ? appearances / total : 0, keywords };
  });
  return {
    samples: total,
    serpsWithAds,
    own: { detected: ownAds > 0, appearances: ownAds, share: total ? ownAds / total : 0 },
    advertisers: list,
    watched,
  };
}

module.exports = { MARKETS, normalizeDomain, belongsTo, brandToken, pickKeywords, marketSummary, aggregate, median };
