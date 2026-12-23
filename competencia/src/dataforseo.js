// Cliente mínimo de DataForSEO. Solo dos endpoints:
//  - Keywords For Site (Google Ads): keywords, volumen y CPC de un dominio. 1 llamada por informe.
//  - SERP orgánica avanzada en directo: incluye los anuncios (items de tipo "paid"). 1 llamada por keyword y dispositivo.
const BASE = (process.env.DFS_BASE || 'https://api.dataforseo.com').replace(/\/$/, '');

function auth() {
  const login = process.env.DFS_LOGIN || '';
  const password = process.env.DFS_PASSWORD || '';
  if (!login || !password) return null;
  return 'Basic ' + Buffer.from(`${login}:${password}`).toString('base64');
}

const configured = () => !!auth();

async function post(path, task, timeoutMs = 60_000) {
  const header = auth();
  if (!header) throw new Error('DataForSEO no está configurado');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(BASE + path, {
      method: 'POST',
      headers: { Authorization: header, 'Content-Type': 'application/json' },
      body: JSON.stringify([task]),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`DataForSEO HTTP ${r.status}`);
    const j = await r.json();
    const t = j.tasks && j.tasks[0];
    if (!t) throw new Error('DataForSEO sin respuesta');
    if (t.status_code !== 20000) throw new Error(`DataForSEO ${t.status_code}: ${t.status_message}`);
    return { result: t.result || [], cost: Number(t.cost || 0) };
  } finally {
    clearTimeout(timer);
  }
}

async function keywordsForSite(domain, locationCode, languageCode) {
  const { result, cost } = await post('/v3/keywords_data/google_ads/keywords_for_site/live', {
    target: domain,
    target_type: 'site',
    location_code: locationCode,
    language_code: languageCode,
    sort_by: 'search_volume',
  });
  return { keywords: result || [], cost };
}

async function serp(keyword, locationCode, languageCode, device) {
  const { result, cost } = await post('/v3/serp/google/organic/live/advanced', {
    keyword,
    location_code: locationCode,
    language_code: languageCode,
    device,
    depth: 10,
    resolve_poisoned_results: false,
  });
  const r = result[0] || {};
  return { items: r.items || [], cost };
}

module.exports = { configured, keywordsForSite, serp };
