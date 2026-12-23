const test = require('node:test');
const assert = require('node:assert');
const { normalizeDomain, pickKeywords, aggregate, marketSummary, brandToken } = require('../src/analyze');

test('normalizeDomain cleans input and rejects junk', () => {
  assert.equal(normalizeDomain('HTTPS://www.Firma.de/kontakt?x=1'), 'firma.de');
  assert.equal(normalizeDomain('shop.firma.co.uk'), 'shop.firma.co.uk');
  for (const bad of ['', 'localhost', '127.0.0.1', 'firma', 'fir ma.de', 'a'.repeat(70) + '.de']) {
    assert.throws(() => normalizeDomain(bad), bad);
  }
});

test('brandToken and pickKeywords skip brand and low volume', () => {
  assert.equal(brandToken('friedmann-forklifts.com'), 'friedmann');
  assert.equal(brandToken('abc.de'), '');
  const k = pickKeywords([
    { keyword: 'Friedmann Stapler', search_volume: 900 },
    { keyword: 'stapler', search_volume: 50, cpc: 2 },
    { keyword: 'stapler', search_volume: 50 },
    { keyword: 'x', search_volume: 10 },
    { keyword: 'gabelstapler', search_volume: 400, cpc: 3, low_top_of_page_bid: 1, high_top_of_page_bid: 5 },
  ], 'friedmann-forklifts.com');
  assert.deepEqual(k.map((x) => x.keyword), ['gabelstapler', 'stapler']);
  const m = marketSummary(k);
  assert.equal(m.volume, 450);
  assert.equal(m.cpcMedian, 2.5);
  assert.equal(m.bidHigh, 5);
});

test('aggregate counts each advertiser once per SERP and ignores failed samples', () => {
  const r = aggregate([
    { keyword: 'a', device: 'desktop', items: [{ type: 'paid', domain: 'www.x.de' }, { type: 'paid', domain: 'x.de' }, { type: 'paid', domain: 'own.de' }] },
    { keyword: 'b', device: 'desktop', items: [{ type: 'organic', domain: 'x.de' }] },
    { keyword: 'c', device: 'mobile', items: null },
  ], 'own.de', ['x.de', 'y.de']);
  assert.equal(r.samples, 2);
  assert.equal(r.serpsWithAds, 1);
  assert.deepEqual(r.own, { detected: true, appearances: 1, share: 0.5 });
  assert.equal(r.advertisers.length, 1);
  assert.equal(r.advertisers[0].appearances, 1);
  assert.deepEqual(r.watched.map((w) => w.detected), [true, false]);
});
