const test = require('node:test');
const assert = require('node:assert');

process.env.ALLOWED_ORIGINS = 'https://tracking-check.de';
process.env.TOKEN_SECRET = 'test-secret';
process.env.LEADS_PER_HOUR = '2';
const { app } = require('../src/server');

let base, srv;
test.before(async () => {
  srv = app.listen(0);
  await new Promise((r) => srv.once('listening', r));
  base = `http://127.0.0.1:${srv.address().port}`;
});
test.after(() => srv.close());

const H = { 'Content-Type': 'application/json', Origin: 'https://tracking-check.de' };
const token = async () => (await (await fetch(base + '/api/form-token')).json()).token;
const post = (body, headers = H, ip = '1.1.1.1') => fetch(base + '/api/lead', { method: 'POST', headers: { ...headers, 'X-Forwarded-For': ip }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, j: await r.json() }));
const valid = (t) => ({ source: 'kontakt', token: t, name: 'Anna Muster', email: 'anna@firma.de', message: 'Hallo', privacy: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('valid lead after waiting passes', async () => {
  const t = await token(); await wait(2100);
  const r = await post(valid(t), H, '2.2.2.2');
  assert.equal(r.status, 200); assert.equal(r.j.ok, true);
});

test('bad requests are dropped silently or rejected', async () => {
  const t = await token();
  assert.deepEqual((await post(valid(t), H, '3.3.3.1')).j, { ok: true }); // too fast: dropped
  await wait(2100);
  assert.equal((await post({ ...valid(t), token: 'x.y' }, H, '3.3.3.2')).status, 200);
  assert.equal((await post(valid(t), { 'Content-Type': 'application/json' }, '3.3.3.3')).status, 200); // no origin: dropped
  assert.equal((await post({ ...valid(t), name: '{{7*7}}' }, H, '3.3.3.4')).status, 200);
  assert.equal((await post({ ...valid(t), email: 'qa@example.org' }, H, '3.3.3.5')).status, 200);
  assert.equal((await post({ ...valid(t), source: 'console' }, H, '3.3.3.6')).status, 200);
  assert.equal((await post({ ...valid(t), source: 'checker' }, H, '3.3.3.7')).status, 200); // form token is not a scan token
  assert.equal((await post({ ...valid(t), email: 'nope' }, H, '3.3.3.8')).status, 400);
});

test('rate limit per IP', async () => {
  const t = await token(); await wait(2100);
  assert.equal((await post(valid(t), H, '4.4.4.4')).status, 200);
  assert.equal((await post(valid(t), H, '4.4.4.4')).status, 200);
  assert.equal((await post(valid(t), H, '4.4.4.4')).status, 429);
});
