const express = require('express');
const crypto = require('crypto');
const { scan } = require('./scanner');
const { analyze } = require('./analyze');
const { assertPublicUrl } = require('./urlguard');

const PORT = process.env.PORT || 8080;
const MAX_CONCURRENT = Number(process.env.MAX_CONCURRENT || 2);
const SCANS_PER_HOUR = Number(process.env.SCANS_PER_HOUR || 10);
const LEAD_WEBHOOK_URL = process.env.LEAD_WEBHOOK_URL || '';
const LEAD_WEBHOOK_SECRET = process.env.LEAD_WEBHOOK_SECRET || '';
// Clave para firmar los tokens de formulario. Si no hay variable, se deriva del secreto del webhook.
const TOKEN_SECRET = process.env.TOKEN_SECRET || (LEAD_WEBHOOK_SECRET ? 'tc:' + LEAD_WEBHOOK_SECRET : crypto.randomBytes(32).toString('hex'));
const LEADS_PER_HOUR = Number(process.env.LEADS_PER_HOUR || 3);
const LEADS_PER_DAY = Number(process.env.LEADS_PER_DAY || 6);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '20kb' }));

// CORS solo si la página se sirve desde otro dominio (por ejemplo GitHub Pages)
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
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

// --- límite de escaneos por IP (en memoria, suficiente para empezar) ---
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (list.length >= SCANS_PER_HOUR) return true;
  list.push(now);
  hits.set(ip, list);
  return false;
}

// --- cola simple para no abrir demasiados Chromium a la vez ---
let running = 0;
const queue = [];
function withSlot(fn) {
  return new Promise((resolve, reject) => {
    const run = async () => {
      running++;
      try {
        resolve(await fn());
      } catch (e) {
        reject(e);
      } finally {
        running--;
        const next = queue.shift();
        if (next) next();
      }
    };
    if (running < MAX_CONCURRENT) run();
    else if (queue.length < 20) queue.push(run);
    else reject(Object.assign(new Error('Gerade sind sehr viele Prüfungen aktiv. Bitte versuchen Sie es in einer Minute erneut.'), { status: 503 }));
  });
}

// --- resultados recientes (caché por URL y para adjuntar al lead) ---
const results = new Map();
function remember(id, data) {
  results.set(id, { data, at: Date.now() });
  if (results.size > 500) results.delete(results.keys().next().value);
}

app.post('/api/scan', async (req, res) => {
  let url;
  try {
    url = await assertPublicUrl(req.body && req.body.url);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  const key = url.origin + url.pathname;
  const cached = [...results.entries()].find(([, v]) => v.data.key === key && Date.now() - v.at < 10 * 60_000);
  if (cached) return res.json(publicView(cached[0], cached[1].data.report));

  if (rateLimited(req.ip)) return res.status(429).json({ error: 'Zu viele Prüfungen in kurzer Zeit. Bitte versuchen Sie es später erneut.' });

  try {
    const raw = await withSlot(() => scan(url.href));
    const report = analyze(raw);
    const id = crypto.randomUUID();
    remember(id, { key, report, acceptMethod: raw.acceptMethod, at: new Date().toISOString() });
    console.log(JSON.stringify({ type: 'scan', url: url.href, level: report.level, facts: report.facts }));
    res.json(publicView(id, report));
  } catch (e) {
    console.error('scan error', url.href, e.message);
    res.status(e.status || 502).json({ error: e.status ? e.message : 'Die Seite konnte nicht geladen werden. Bitte prüfen Sie die Adresse.' });
  }
});

function publicView(id, report) {
  const url = report.finalUrl || report.url;
  return { scanId: id, token: signToken('scan', url), url, level: report.level, headline: report.headline, checks: report.checks };
}

// --- protección del formulario de leads ---
// Token firmado: demuestra que la petición viene de una página nuestra (o de un análisis real)
// y cuándo se cargó. Sin estado, así funciona aunque Cloud Run tenga varias instancias.
function signToken(kind, url = '') {
  const payload = Buffer.from(JSON.stringify({ k: kind, t: Date.now(), u: url })).toString('base64url');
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
const MIN_FORM_MS = 2000;
const MAX_FORM_MS = 24 * 3600_000;
// Patrones de inyección de plantillas o código: ninguna persona los escribe en un formulario de contacto.
const PROBE_RE = /\{\{|\}\}|\$\{|<%|%>|#\{|<script|javascript:|process\.env|\bENV\[/i;
const TEST_DOMAIN_RE = /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|org|net)|test|invalid|localhost)$/i;
// Evita que un texto que empieza por = + - @ se convierta en fórmula al llegar a la hoja de cálculo.
const sheetSafe = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

const leadHits = new Map();
function leadLimited(ip) {
  const now = Date.now();
  const list = (leadHits.get(ip) || []).filter((t) => now - t < 24 * 3600_000);
  const lastHour = list.filter((t) => now - t < 3600_000).length;
  if (lastHour >= LEADS_PER_HOUR || list.length >= LEADS_PER_DAY) return true;
  list.push(now);
  leadHits.set(ip, list);
  return false;
}

app.get('/api/form-token', (_req, res) => res.json({ token: signToken('form') }));

app.post('/api/lead', async (req, res) => {
  const b = req.body || {};
  const drop = (reason) => {
    // Se responde "ok" para no enseñar al bot qué le ha delatado.
    console.log(JSON.stringify({ type: 'lead_dropped', reason }));
    return res.json({ ok: true });
  };
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(origin)) return drop('origin');
  if (b.website) return drop('honeypot');
  const source = String(b.source || '');
  if (!['checker', 'kontakt'].includes(source)) return drop('source');
  const tok = readToken(b.token);
  if (!tok) return drop('token');
  const age = Date.now() - tok.t;
  if (age < MIN_FORM_MS) return drop('too_fast');
  if (age > MAX_FORM_MS) return res.status(400).json({ error: 'Die Seite ist abgelaufen. Bitte laden Sie sie neu und senden Sie das Formular erneut.' });
  if (source === 'checker' && tok.k !== 'scan') return drop('token_kind');
  const fields = ['name', 'email', 'phone', 'company', 'message', 'url'].map((k) => String(b[k] || ''));
  if (fields.some((v) => PROBE_RE.test(v))) return drop('probe');

  const email = String(b.email || '').trim().slice(0, 200);
  const name = String(b.name || '').trim().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.' });
  if (TEST_DOMAIN_RE.test(email)) return drop('test_domain');
  if (/https?:\/\/|www\./i.test(name)) return drop('url_in_name');
  if (!b.privacy) return res.status(400).json({ error: 'Bitte bestätigen Sie die Datenschutzerklärung.' });
  if (leadLimited(req.ip)) return res.status(429).json({ error: 'Zu viele Anfragen in kurzer Zeit. Bitte schreiben Sie direkt per E-Mail.' });
  const stored = results.get(b.scanId);

  const lead = {
    receivedAt: new Date().toISOString(),
    name,
    email,
    phone: String(b.phone || '').trim().slice(0, 50),
    company: String(b.company || '').trim().slice(0, 150),
    message: String(b.message || '').trim().slice(0, 3000),
    source,
    url: stored ? stored.data.report.finalUrl || stored.data.report.url : (tok.k === 'scan' && tok.u) || String(b.url || '').slice(0, 300),
    level: stored ? stored.data.report.level : '',
    headline: stored ? stored.data.report.headline : '',
    problems: stored ? stored.data.report.checks.filter((c) => c.status === 'fail' || c.status === 'warn').map((c) => c.title).join(' | ') : '',
    facts: stored ? stored.data.report.facts : null,
  };
  // Sin datos personales en los logs: solo que ha llegado un lead
  console.log(JSON.stringify({ type: 'lead', source: lead.source, url: lead.url, level: lead.level, webhook: !!LEAD_WEBHOOK_URL }));

  if (LEAD_WEBHOOK_URL) {
    try {
      const r = await fetch(LEAD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: LEAD_WEBHOOK_SECRET, ...Object.fromEntries(Object.entries(lead).map(([k, v]) => [k, sheetSafe(v)])) }),
        redirect: 'follow',
      });
      if (!r.ok) console.error('lead webhook status', r.status);
    } catch (e) {
      console.error('lead webhook error', e.message);
    }
  }
  res.json({ ok: true });
});

app.get('/healthz', (_req, res) => res.send('ok'));
app.get('/', (_req, res) => res.type('text').send('Tracking-Check API'));

if (require.main === module) {
  app.listen(PORT, () => console.log(`Tracking-Check läuft auf Port ${PORT}`));
}

module.exports = { app };
