const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

// Servidor falso que hace de DataForSEO y de webhook de la hoja.
const calls = { site: 0, serp: 0, webhook: [] };
const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url.includes('keywords_for_site')) {
      calls.site++;
      const target = JSON.parse(body)[0].target;
      const result = target === 'vacia.de' ? [] : [
        { keyword: 'gabelstapler kaufen', search_volume: 880, cpc: 4.43, low_top_of_page_bid: 1.2, high_top_of_page_bid: 6.5 },
        { keyword: 'gabelstapler mieten', search_volume: 1300, cpc: 7.01, low_top_of_page_bid: 2, high_top_of_page_bid: 9 },
        { keyword: 'stapler gebraucht', search_volume: 1000, cpc: 3.02 },
        { keyword: 'elektrostapler kaufen', search_volume: 140, cpc: 8.17 },
        { keyword: 'gabelstapler leasing', search_volume: 140, cpc: 9.91 },
        { keyword: 'muster stapler', search_volume: 500, cpc: 1 },
        { keyword: 'kleines volumen', search_volume: 5, cpc: 1 },
      ];
      return res.end(JSON.stringify({ tasks: [{ status_code: 20000, cost: 0.09, result }] }));
    }
    if (req.url.includes('/serp/')) {
      calls.serp++;
      const { keyword, device } = JSON.parse(body)[0];
      const items = [{ type: 'organic', domain: 'gruma.de' }];
      if (keyword.includes('mieten')) items.push({ type: 'paid', domain: 'www.jungheinrich.de', title: 'Stapler mieten' });
      if (keyword.includes('kaufen')) items.push({ type: 'paid', domain: 'gabelstapler-zentrum.de', title: 'Stapler kaufen' }, { type: 'paid', domain: 'muster.de', title: 'Muster' });
      if (device === 'mobile' && keyword.includes('kaufen')) items.push({ type: 'paid', domain: 'shop.jungheinrich.de' });
      return res.end(JSON.stringify({ tasks: [{ status_code: 20000, cost: 0.002, result: [{ items }] }] }));
    }
    if (req.url.startsWith('/hook')) {
      calls.webhook.push(JSON.parse(body));
      return res.end('ok');
    }
    res.statusCode = 404;
    res.end('{}');
  });
});

let base, srv;
test.before(async () => {
  await new Promise((r) => fake.listen(0, r));
  const fp = fake.address().port;
  process.env.DFS_BASE = `http://127.0.0.1:${fp}`;
  process.env.DFS_LOGIN = 'x';
  process.env.DFS_PASSWORD = 'y';
  process.env.LEAD_WEBHOOK_URL = `http://127.0.0.1:${fp}/hook`;
  process.env.LEAD_WEBHOOK_SECRET = 's';
  process.env.ALLOWED_ORIGINS = 'https://richadsdigitalmarketing.com';
  process.env.TOKEN_SECRET = 't';
  process.env.REPORTS_PER_DAY = '2';
  process.env.REPORTS_PER_IP = '5';
  const { app } = require('../src/server');
  srv = app.listen(0);
  await new Promise((r) => srv.once('listening', r));
  base = `http://127.0.0.1:${srv.address().port}`;
});
test.after(() => { srv.close(); fake.close(); });

const H = { 'Content-Type': 'application/json', Origin: 'https://richadsdigitalmarketing.com' };
const token = async () => (await (await fetch(base + '/api/form-token')).json()).token;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const post = (body, ip = '1.1.1.1', headers = H) => fetch(base + '/api/report', { method: 'POST', headers: { ...headers, 'X-Forwarded-For': ip }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, j: await r.json() }));

test('full report: summary on screen and email in the webhook', async () => {
  const t = await token(); await wait(3100);
  const r = await post({ token: t, lang: 'de', country: 'DE', domain: 'https://www.muster-stapler.de/kontakt', competitors: ['jungheinrich.de', 'linde.de', 'nonsense'], email: 'anna@firma.de', name: 'Anna', privacy: true });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const s = r.j.summary;
  assert.equal(s.domain, 'muster-stapler.de');
  assert.equal(s.market.keywordCount, 5); // sin la marca "muster" ni la keyword de volumen 5
  assert.equal(s.samples, 10); // 5 keywords x 2 dispositivos
  assert.deepEqual(s.topAdvertisers.map((a) => a.domain), ['gabelstapler-zentrum.de', 'muster.de', 'jungheinrich.de']);
  assert.equal(s.advertisersCount, 4); // shop.jungheinrich.de cuenta aparte en la lista
  assert.equal(s.topAdvertisers[0].share, 0.4);
  assert.deepEqual(s.watched, [{ domain: 'jungheinrich.de', detected: true }, { domain: 'linde.de', detected: false }]);
  const hook = calls.webhook.at(-1);
  assert.equal(hook.source, 'competencia');
  assert.equal(hook.email, 'anna@firma.de');
  assert.match(hook.reportSubject, /muster-stapler\.de/);
  assert.match(hook.reportHtml, /jungheinrich\.de/);
  assert.match(hook.reportHtml, /Hallo Anna/);
});

test('cached report costs no DataForSEO calls', async () => {
  const before = calls.serp;
  const t = await token(); await wait(3100);
  const r = await post({ token: t, lang: 'de', country: 'DE', domain: 'muster-stapler.de', competitors: ['linde.de', 'jungheinrich.de'], email: 'otto@firma.de', privacy: true }, '2.2.2.2');
  assert.equal(r.status, 200);
  assert.equal(calls.serp, before);
});

test('domain without data: no SERP calls, lead still recorded', async () => {
  const before = calls.serp;
  const t = await token(); await wait(3100);
  const r = await post({ token: t, lang: 'es', country: 'ES', domain: 'vacia.de', email: 'luis@empresa.es', privacy: true }, '3.3.3.3');
  assert.equal(r.status, 200);
  assert.equal(r.j.noData, true);
  assert.equal(calls.serp, before);
  assert.equal(calls.webhook.at(-1).level, 'sin datos');
});

test('daily cap stops new reports and records the lead', async () => {
  const t = await token(); await wait(3100);
  const r = await post({ token: t, lang: 'es', country: 'ES', domain: 'otra-empresa.es', email: 'eva@empresa.es', privacy: true }, '4.4.4.4');
  assert.equal(r.status, 429);
  assert.equal(calls.webhook.at(-1).level, 'pendiente');
});

test('validation and bot protection', async () => {
  const t = await token();
  assert.equal((await post({ token: t, domain: 'a.de', email: 'x@firma.de', privacy: true }, '5.5.5.1')).status, 400); // demasiado rápido
  await wait(3100);
  assert.equal((await post({ token: t, domain: 'localhost', email: 'x@firma.de', privacy: true }, '5.5.5.2')).status, 400);
  assert.equal((await post({ token: t, domain: 'firma.de', email: 'nope', privacy: true }, '5.5.5.3')).status, 400);
  assert.equal((await post({ token: t, domain: 'firma.de', email: 'x@firma.de' }, '5.5.5.4')).status, 400);
  assert.equal((await post({ token: t, domain: 'firma.de', email: 'x@firma.de', privacy: true }, '5.5.5.5', { 'Content-Type': 'application/json' })).status, 400); // sin origen
  assert.equal((await post({ token: 'a.b', domain: 'firma.de', email: 'x@firma.de', privacy: true }, '5.5.5.6')).status, 400);
});
