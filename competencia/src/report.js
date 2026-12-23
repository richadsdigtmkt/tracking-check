// Textos del informe (castellano y alemán) y el HTML del email que recibe el prospecto.

const USD_EUR = Number(process.env.USD_EUR || 0.88);
const CONTACT_URL = { es: 'https://richadsdigitalmarketing.com/es/contacto/', de: 'https://richadsdigitalmarketing.com/de/kontakt/' };
const WHATSAPP = 'https://wa.me/34693690011';

const COUNTRY = {
  es: { ES: 'España', DE: 'Alemania', AT: 'Austria', CH: 'Suiza' },
  de: { ES: 'Spanien', DE: 'Deutschland', AT: 'Österreich', CH: 'der Schweiz' },
};

const T = {
  es: {
    subject: (d) => `Tu informe de competencia en Google Ads: ${d}`,
    hello: (n) => (n ? `Hola ${n}:` : 'Hola:'),
    intro: (d, c) => `Aquí tienes el informe de ${d} en Google Ads para ${c}.`,
    market: 'El mercado',
    marketLine: (v, k) => `Las ${k} búsquedas principales relacionadas con tu web suman unas ${v} búsquedas al mes.`,
    cpcLine: (c) => `El clic cuesta de media unos ${c}.`,
    bidLine: (l, h) => `Para salir arriba del todo, las pujas van de unos ${l} a ${h} por clic.`,
    you: 'Tu presencia en los anuncios',
    youYes: (p) => `Te hemos visto anunciado en el ${p} de las búsquedas analizadas.`,
    youNo: 'No te hemos visto anunciado en ninguna de las búsquedas analizadas.',
    adv: 'Quién se anuncia en tus búsquedas',
    advNone: 'No hemos detectado anuncios en las búsquedas analizadas.',
    colDomain: 'Anunciante',
    colShare: 'Presencia',
    colKw: 'Búsquedas donde se le vio',
    watched: 'Los competidores que indicaste',
    watchedYes: (p) => `Detectado anunciándose (${p} de las búsquedas)`,
    watchedNo: 'No detectado en la muestra',
    kws: 'Búsquedas principales',
    colKeyword: 'Búsqueda',
    colVolume: 'Búsquedas/mes',
    colCpc: 'CPC aprox.',
    how: 'Cómo se ha hecho',
    howText: (n, date) => `Hemos analizado ${n} resultados de Google (escritorio y móvil) el ${date}. Los volúmenes y costes vienen de los datos de Google Ads y son aproximados. Un competidor "no detectado" puede estar invirtiendo con poco presupuesto o en otras búsquedas: es una muestra, no su lista completa.`,
    cta: 'Si quieres que miremos qué significa esto para tu negocio, responde a este email o escríbeme por WhatsApp.',
    ctaButton: 'Hablar con Ricard',
    sign: 'Ricard Rodríguez Parra, RichAds Digital Marketing',
  },
  de: {
    subject: (d) => `Ihr Google-Ads-Wettbewerbsbericht: ${d}`,
    hello: (n) => (n ? `Hallo ${n},` : 'Hallo,'),
    intro: (d, c) => `hier ist der Google-Ads-Bericht für ${d} in ${c}.`,
    market: 'Der Markt',
    marketLine: (v, k) => `Die ${k} wichtigsten Suchanfragen rund um Ihre Website kommen zusammen auf etwa ${v} Suchen pro Monat.`,
    cpcLine: (c) => `Ein Klick kostet im Schnitt etwa ${c}.`,
    bidLine: (l, h) => `Für die obersten Plätze liegen die Gebote bei etwa ${l} bis ${h} pro Klick.`,
    you: 'Ihre Präsenz in den Anzeigen',
    youYes: (p) => `Wir haben Ihre Anzeigen bei ${p} der untersuchten Suchen gesehen.`,
    youNo: 'Bei keiner der untersuchten Suchen haben wir Anzeigen von Ihnen gesehen.',
    adv: 'Wer bei Ihren Suchbegriffen wirbt',
    advNone: 'Bei den untersuchten Suchen haben wir keine Anzeigen gefunden.',
    colDomain: 'Werbetreibender',
    colShare: 'Präsenz',
    colKw: 'Gesehen bei',
    watched: 'Die von Ihnen genannten Wettbewerber',
    watchedYes: (p) => `Mit Anzeigen gesehen (${p} der Suchen)`,
    watchedNo: 'In der Stichprobe nicht gesehen',
    kws: 'Wichtigste Suchanfragen',
    colKeyword: 'Suchanfrage',
    colVolume: 'Suchen/Monat',
    colCpc: 'CPC ca.',
    how: 'So wurde gemessen',
    howText: (n, date) => `Wir haben am ${date} ${n} Google-Ergebnisseiten (Desktop und Mobil) ausgewertet. Suchvolumen und Kosten stammen aus Google-Ads-Daten und sind Näherungswerte. Ein Wettbewerber, der "nicht gesehen" wurde, kann trotzdem mit kleinem Budget oder bei anderen Suchbegriffen werben: Es ist eine Stichprobe, nicht seine vollständige Liste.`,
    cta: 'Wenn Sie wissen möchten, was das für Ihr Unternehmen bedeutet, antworten Sie einfach auf diese E-Mail oder schreiben Sie mir per WhatsApp.',
    ctaButton: 'Mit Ricard sprechen',
    sign: 'Ricard Rodríguez Parra, RichAds Digital Marketing',
  },
};

const locale = (lang) => (lang === 'de' ? 'de-DE' : 'es-ES');
const num = (n, lang) => new Intl.NumberFormat(locale(lang)).format(Math.round(n));
const eur = (usd, lang) => (usd == null ? '' : new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(usd * USD_EUR));
const pct = (x, lang) => new Intl.NumberFormat(locale(lang), { style: 'percent', maximumFractionDigits: 0 }).format(x);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Lo que ve el prospecto en la página: un adelanto, no el informe entero. */
function summaryView(r) {
  return {
    domain: r.domain,
    country: r.country,
    market: { volume: r.market.volume, keywordCount: r.market.keywordCount, cpcEur: r.market.cpcMedian == null ? null : +(r.market.cpcMedian * USD_EUR).toFixed(2) },
    own: { detected: r.ads.own.detected, share: +r.ads.own.share.toFixed(3) },
    advertisersCount: r.ads.advertisers.length,
    topAdvertisers: r.ads.advertisers.slice(0, 3).map((a) => ({ domain: a.domain, share: +a.share.toFixed(3) })),
    watched: r.ads.watched.map((w) => ({ domain: w.domain, detected: w.detected })),
    samples: r.ads.samples,
  };
}

function emailHtml(r, lang, name) {
  const t = T[lang];
  const c = COUNTRY[lang][r.country];
  const date = new Intl.DateTimeFormat(locale(lang), { dateStyle: 'long' }).format(new Date(r.at));
  const td = 'padding:6px 8px;border-bottom:1px solid #e5e5ea;vertical-align:top;font-size:14px';
  const th = 'padding:6px 8px;border-bottom:2px solid #1b1f3b;text-align:left;font-size:13px;color:#555';
  const h2 = 'font-family:Arial,sans-serif;font-size:18px;color:#1b1f3b;margin:26px 0 8px';
  const p = 'margin:0 0 8px;font-size:15px;line-height:1.5';
  const parts = [];
  parts.push(`<p style="${p}">${esc(t.hello(name))}</p><p style="${p}">${esc(t.intro(r.domain, c))}</p>`);

  parts.push(`<h2 style="${h2}">${esc(t.market)}</h2>`);
  parts.push(`<p style="${p}">${esc(t.marketLine(num(r.market.volume, lang), r.market.keywordCount))}</p>`);
  if (r.market.cpcMedian != null) parts.push(`<p style="${p}">${esc(t.cpcLine(eur(r.market.cpcMedian, lang)))}</p>`);
  if (r.market.bidLow != null && r.market.bidHigh != null) parts.push(`<p style="${p}">${esc(t.bidLine(eur(r.market.bidLow, lang), eur(r.market.bidHigh, lang)))}</p>`);

  parts.push(`<h2 style="${h2}">${esc(t.you)}</h2>`);
  parts.push(`<p style="${p}">${esc(r.ads.own.detected ? t.youYes(pct(r.ads.own.share, lang)) : t.youNo)}</p>`);

  parts.push(`<h2 style="${h2}">${esc(t.adv)}</h2>`);
  if (!r.ads.advertisers.length) parts.push(`<p style="${p}">${esc(t.advNone)}</p>`);
  else {
    const rows = r.ads.advertisers.slice(0, 15).map((a) => `<tr><td style="${td}">${esc(a.domain)}</td><td style="${td}">${pct(a.share, lang)}</td><td style="${td}">${esc(a.keywords.slice(0, 8).join(', '))}</td></tr>`).join('');
    parts.push(`<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%"><tr><th style="${th}">${esc(t.colDomain)}</th><th style="${th}">${esc(t.colShare)}</th><th style="${th}">${esc(t.colKw)}</th></tr>${rows}</table>`);
  }

  if (r.ads.watched.length) {
    parts.push(`<h2 style="${h2}">${esc(t.watched)}</h2>`);
    const rows = r.ads.watched.map((w) => `<tr><td style="${td}">${esc(w.domain)}</td><td style="${td}">${esc(w.detected ? t.watchedYes(pct(w.share, lang)) : t.watchedNo)}${w.keywords.length ? '<br><span style="color:#666">' + esc(w.keywords.slice(0, 8).join(', ')) + '</span>' : ''}</td></tr>`).join('');
    parts.push(`<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%">${rows}</table>`);
  }

  parts.push(`<h2 style="${h2}">${esc(t.kws)}</h2>`);
  const krows = r.keywords.map((k) => `<tr><td style="${td}">${esc(k.keyword)}</td><td style="${td}">${num(k.volume, lang)}</td><td style="${td}">${eur(k.cpc, lang)}</td></tr>`).join('');
  parts.push(`<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%"><tr><th style="${th}">${esc(t.colKeyword)}</th><th style="${th}">${esc(t.colVolume)}</th><th style="${th}">${esc(t.colCpc)}</th></tr>${krows}</table>`);

  parts.push(`<h2 style="${h2}">${esc(t.how)}</h2><p style="${p};color:#555;font-size:13px">${esc(t.howText(r.ads.samples, date))}</p>`);
  parts.push(`<p style="${p};margin-top:22px">${esc(t.cta)}</p>`);
  parts.push(`<p style="margin:14px 0"><a href="${CONTACT_URL[lang]}" style="background:#6b2bd9;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:bold;display:inline-block">${esc(t.ctaButton)}</a> &nbsp; <a href="${WHATSAPP}" style="color:#6b2bd9">WhatsApp</a></p>`);
  parts.push(`<p style="${p};margin-top:22px">${esc(t.sign)}</p>`);
  return `<div style="font-family:Arial,sans-serif;color:#1b1f3b;max-width:680px">${parts.join('\n')}</div>`;
}

/** Texto plano para el aviso que le llega a Ricard. */
function notifyText(r, lead) {
  const lines = [
    `Dominio: ${r.domain} (${r.country})`,
    `Competidores indicados: ${r.competitors.join(', ') || 'ninguno'}`,
    `Mercado: ${Math.round(r.market.volume)} búsquedas/mes en ${r.market.keywordCount} keywords, CPC mediano ${r.market.cpcMedian == null ? 'n/d' : (r.market.cpcMedian * USD_EUR).toFixed(2) + ' €'}`,
    `Él mismo anunciado: ${r.ads.own.detected ? Math.round(r.ads.own.share * 100) + '%' : 'no detectado'}`,
    `Anunciantes detectados (${r.ads.advertisers.length}): ${r.ads.advertisers.slice(0, 10).map((a) => `${a.domain} ${Math.round(a.share * 100)}%`).join(', ') || 'ninguno'}`,
    `Muestras: ${r.ads.samples} SERP, coste DataForSEO ${r.cost.toFixed(3)} USD`,
  ];
  if (lead.phone) lines.unshift(`Teléfono: ${lead.phone}`);
  return lines.join('\n');
}

module.exports = { T, emailHtml, summaryView, notifyText, USD_EUR };
