const express = require('express');
const crypto = require('crypto');
const dfs = require('./dataforseo');
const { MARKETS, normalizeDomain, pickKeywords, marketSummary, aggregate } = require('./analyze');
const { T, emailHtml, summaryView, notifyText } = require('./report');

const PORT = process.env.PORT || 8080;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const LEAD_WEBHOOK_URL = process.env.LEAD_WEBHOOK_URL || '';
const LEAD_WEBHOOK_SECRET = process.env.LEAD_WEBHOOK_SECRET || '';
// Si no hay TOKEN_SECRET, se deriva del secreto del webhook para que no cambie en cada despliegue.
const TOKEN_SECRET = process.env.TOKEN_SECRET || (LEAD_WEBHOOK_SECRET ? crypto.createHash('sha256').update('competencia:' + LEAD_WEBHOOK_SECRET).digest('hex') : crypto.randomBytes(32).toString('hex'));
// Topes de gasto: informes nuevos al día (los de caché no cuentan), por IP y por email.
const REPORTS_PER_DAY = Number(process.env.REPORTS_PER_DAY || 10);
const REPORTS_PER_IP = Number(process.env.REPORTS_PER_IP || 2);
const REPORTS_PER_EMAIL = Number(process.env.REPORTS_PER_EMAIL || 2);
const KEYWORDS = Number(process.env.KEYWORDS || 30);
const DEVICES = (process.env.DEVICES || 'desktop,mobile').split(',').map((s) => s.trim()).filter(Boolean);
const SERP_CONCURRENCY = Number(process.env.SERP_CONCURRENCY || 8);
const CACHE_DAYS = Number(process.env.CACHE_DAYS || 7);
const MIN_FORM_MS = 3000;
const MAX_FORM_MS = 24 * 3600_000;
const PROBE_RE = /\{\{|\}\}|\$\{|<%|%>|#\{|<script|javascript:|process\.env|\bENV\[/i;
const TEST_DOMAIN_RE = /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|org|net)|test|invalid|localhost)$/i;
const sheetSafe = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

const MSG = {
  es: {
    domain: 'Escribe una web válida, por ejemplo tuempresa.com.',
    email: 'Escribe un email válido para recibir el informe.',
    privacy: 'Tienes que aceptar la política de privacidad.',
    expired: 'La página ha caducado. Recárgala y vuelve a enviar.',
    limit: 'Ya has pedido varios informes hoy. Si necesitas más, escríbeme directamente.',
    busy: 'Hoy se han hecho muchos informes. Déjame tus datos en el formulario de contacto y te lo preparo yo.',
    error: 'No hemos podido completar el análisis ahora mismo. Inténtalo en unos minutos.',
  },
  de: {
    domain: 'Bitte geben Sie eine gültige Website ein, zum Beispiel ihrefirma.de.',
    email: 'Bitte geben Sie eine gültige E-Mail-Adresse für den Bericht ein.',
    privacy: 'Bitte bestätigen Sie die Datenschutzerklärung.',
    expired: 'Die Seite ist abgelaufen. Bitte laden Sie sie neu und senden Sie erneut.',
    limit: 'Sie haben heute bereits mehrere Berichte angefordert. Wenn Sie mehr brauchen, schreiben Sie mir direkt.',
    busy: 'Heute wurden schon viele Berichte erstellt. Hinterlassen Sie Ihre Daten im Kontaktformular, dann erstelle ich ihn für Sie.',
    error: 'Die Analyse konnte gerade nicht abgeschlossen werden. Bitte versuchen Sie es in ein paar Minuten erneut.',
  },
};

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '10kb' }));

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// --- token firmado del formulario (igual que en Tracking-Check) ---
function signToken() {
  const payload = Buffer.from(JSON.stringify({ k: 'competencia', t: Date.now() })).toString('base64url');
  const mac = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${mac}`;
}
function readToken(token) {
  const [payload, mac] = String(token || '').split('.');
  if (!payload || !mac) return null;
  const good = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return null;
  }
}

// --- contadores diarios (en memoria; el servicio corre con una sola instancia) ---
let day = '';
let fresh = 0;
const perIp = new Map();
const perEmail = new Map();
function resetIfNewDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    fresh = 0;
    perIp.clear();
    perEmail.clear();
  }
}
const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);

// --- caché de informes por dominio, país y competidores ---
const cache = new Map();
function cacheGet(key) {
  const v = cache.get(key);
  if (v && Date.now() - v.at < CACHE_DAYS * 86400_000) return v.report;
  cache.delete(key);
  return null;
}
function cacheSet(key, report) {
  cache.set(key, { at: Date.now(), report });
  if (cache.size > 300) cache.delete(cache.keys().next().value);
}

// --- un informe a la vez (Google Ads en directo admite 12 peticiones por minuto) ---
let chain = Promise.resolve();
let waiting = 0;
function oneAtATime(fn) {
  if (waiting >= 3) return Promise.reject(Object.assign(new Error('queue_full'), { code: 'busy' }));
  waiting++;
  const run = chain.then(fn, fn);
  chain = run.catch(() => {}).finally(() => waiting--);
  return run;
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return out;
}

/** Hace el análisis completo de un dominio. */
async function buildReport(domain, country, competitors) {
  const m = MARKETS[country];
  let cost = 0;
  const site = await dfs.keywordsForSite(domain, m.location, m.language);
  cost += site.cost;
  const keywords = pickKeywords(site.keywords, domain, KEYWORDS);
  const base = { domain, country, competitors, at: new Date().toISOString(), keywords, market: marketSummary(keywords) };
  if (keywords.length < 5) return { ...base, noData: true, ads: aggregate([], domain, competitors), cost };
  const jobs = keywords.flatMap((k) => DEVICES.map((device) => ({ keyword: k.keyword, device })));
  const samples = await pool(jobs, SERP_CONCURRENCY, async (j) => {
    try {
      const s = await dfs.serp(j.keyword, m.location, m.language, j.device);
      cost += s.cost;
      return { ...j, items: s.items };
    } catch (e) {
      console.error('serp error', j.keyword, j.device, e.message);
      return { ...j, items: null };
    }
  });
  return { ...base, noData: false, ads: aggregate(samples, domain, competitors), cost };
}

async function sendToSheet(payload) {
  if (!LEAD_WEBHOOK_URL) return;
  try {
    const r = await fetch(LEAD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: LEAD_WEBHOOK_SECRET, ...Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, k === 'reportHtml' ? v : sheetSafe(v)])) }),
      redirect: 'follow',
    });
    if (!r.ok) console.error('lead webhook status', r.status);
  } catch (e) {
    console.error('lead webhook error', e.message);
  }
}

app.get('/api/form-token', (_req, res) => res.json({ token: signToken() }));

app.post('/api/report', async (req, res) => {
  const b = req.body || {};
  const lang = b.lang === 'de' ? 'de' : 'es';
  const msg = MSG[lang];
  const drop = (reason) => {
    console.log(JSON.stringify({ type: 'report_dropped', reason }));
    return res.status(400).json({ error: msg.error });
  };
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(origin)) return drop('origin');
  if (b.website) return drop('honeypot');
  const tok = readToken(b.token);
  if (!tok || tok.k !== 'competencia') return drop('token');
  const age = Date.now() - tok.t;
  if (age < MIN_FORM_MS) return drop('too_fast');
  if (age > MAX_FORM_MS) return res.status(400).json({ error: msg.expired });
  const raw = [b.domain, b.email, b.name, b.phone, ...(Array.isArray(b.competitors) ? b.competitors : [])].map((v) => String(v || ''));
  if (raw.some((v) => PROBE_RE.test(v))) return drop('probe');

  let domain;
  try {
    domain = normalizeDomain(b.domain);
  } catch {
    return res.status(400).json({ error: msg.domain });
  }
  const country = MARKETS[b.country] ? b.country : lang === 'de' ? 'DE' : 'ES';
  const competitors = [...new Set((Array.isArray(b.competitors) ? b.competitors : []).slice(0, 3).map((c) => {
    try { return normalizeDomain(c); } catch { return null; }
  }).filter((c) => c && c !== domain))];
  const email = String(b.email || '').trim().slice(0, 200).toLowerCase();
  const name = String(b.name || '').trim().slice(0, 120);
  const phone = String(b.phone || '').trim().slice(0, 50);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: msg.email });
  if (TEST_DOMAIN_RE.test(email)) return drop('test_domain');
  if (/https?:\/\/|www\./i.test(name)) return drop('url_in_name');
  if (!b.privacy) return res.status(400).json({ error: msg.privacy });
  if (!dfs.configured()) return res.status(503).json({ error: msg.error });

  resetIfNewDay();
  if ((perIp.get(req.ip) || 0) >= REPORTS_PER_IP || (perEmail.get(email) || 0) >= REPORTS_PER_EMAIL) return res.status(429).json({ error: msg.limit });

  const key = [domain, country, ...[...competitors].sort()].join('|');
  let report = cacheGet(key);
  const fromCache = !!report;
  if (!report) {
    if (fresh >= REPORTS_PER_DAY) {
      console.log(JSON.stringify({ type: 'report_daily_cap', domain }));
      await sendToSheet({ receivedAt: new Date().toISOString(), source: 'competencia', name, email, phone, company: domain, url: domain, lang, message: 'Tope diario alcanzado: preparar el informe a mano.', level: 'pendiente', headline: '', problems: '' });
      return res.status(429).json({ error: msg.busy });
    }
    fresh++;
    try {
      report = await oneAtATime(() => buildReport(domain, country, competitors));
      cacheSet(key, report);
    } catch (e) {
      fresh--;
      console.error('report error', domain, e.message);
      return res.status(e.code === 'busy' ? 429 : 503).json({ error: e.code === 'busy' ? msg.busy : msg.error });
    }
  }
  bump(perIp, req.ip);
  bump(perEmail, email);
  console.log(JSON.stringify({ type: 'report', domain, country, fromCache, noData: !!report.noData, advertisers: report.ads.advertisers.length, cost: fromCache ? 0 : report.cost }));

  const lead = { phone };
  await sendToSheet({
    receivedAt: new Date().toISOString(),
    source: 'competencia',
    name,
    email,
    phone,
    company: domain,
    url: domain,
    lang,
    message: report.noData ? 'Sin datos suficientes de Google Ads para este dominio: preparar el informe a mano.' : notifyText(report, lead),
    level: report.noData ? 'sin datos' : `${report.ads.advertisers.length} anunciantes`,
    headline: competitors.join(', '),
    problems: '',
    reportSubject: report.noData ? '' : T[lang].subject(domain),
    reportHtml: report.noData ? '' : emailHtml(report, lang, name),
  });

  res.json({ ok: true, noData: !!report.noData, summary: report.noData ? null : summaryView(report) });
});

app.get('/healthz', (_req, res) => res.send('ok'));
app.get('/', (_req, res) => res.type('text').send('Competencia-Check API'));

if (require.main === module) {
  app.listen(PORT, () => console.log(`Competencia-Check en el puerto ${PORT}`));
}

module.exports = { app, buildReport };
