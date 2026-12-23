// Recibe los leads de Tracking-Check, los guarda en la hoja "Tracking-Check Leads"
// y avisa por email. Se publica como aplicación web (ejecutar como: yo, acceso: cualquier usuario).
// El secreto debe coincidir con la variable LEAD_WEBHOOK_SECRET del servidor de Cloud Run.

const SECRET = 'PON-AQUI-EL-SECRETO';
const SHEET_ID = '1ceDpJRalYRtZmpVkMZo7mefiYXX5-UpqVApDpjlL2As';
const NOTIFY_EMAIL = 'richadsdigitalmarketing@gmail.com';

function doPost(e) {
  const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  if (data.secret !== SECRET) return ContentService.createTextOutput('forbidden');
  if (data.source === 'competencia') return competencia(data);

  const f = data.facts || {};
  const ids = f.ids || {};
  const list = (a) => (a || []).join(', ');
  SpreadsheetApp.openById(SHEET_ID).getSheets()[0].appendRow([
    data.receivedAt, data.source, data.name, data.email, data.phone, data.company, data.message, data.url,
    data.level, data.headline, data.problems, list(ids.gtm), list(ids.ga4), list(ids.ads), list(f.cmps), (f.events || []).join(' | '),
  ]);

  const lines = [
    'Origen: ' + (data.source === 'kontakt' ? 'Formulario de contacto' : 'Checker'),
    'Nombre: ' + (data.name || ''),
    'Email: ' + (data.email || ''),
    'Teléfono: ' + (data.phone || ''),
    'Empresa: ' + (data.company || ''),
    'Web: ' + (data.url || ''),
  ];
  if (data.message) lines.push('', 'Mensaje:', data.message);
  if (data.level) {
    lines.push('', 'Resultado del checker: ' + data.level + ' (' + data.headline + ')', 'Problemas: ' + (data.problems || 'ninguno'),
      'GTM: ' + list(ids.gtm), 'GA4: ' + list(ids.ga4), 'Google Ads: ' + list(ids.ads), 'CMP: ' + list(f.cmps),
      'Eventos:', (f.events || []).join('\n'));
  }
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    replyTo: data.email || NOTIFY_EMAIL,
    subject: (data.source === 'kontakt' ? 'Nueva consulta: ' : 'Nuevo lead del checker: ') + (data.url || data.company || data.email),
    body: lines.join('\n'),
  });
  return ContentService.createTextOutput('ok');
}

// Herramienta de competencia en Google Ads (richadsdigitalmarketing.com).
// Guarda el lead en la pestaña "Competencia", envía el informe al prospecto y avisa a Ricard.
function competencia(data) {
  const book = SpreadsheetApp.openById(SHEET_ID);
  let sheet = book.getSheetByName('Competencia');
  if (!sheet) {
    sheet = book.insertSheet('Competencia');
    sheet.appendRow(['Fecha', 'Idioma', 'Nombre', 'Email', 'Teléfono', 'Dominio', 'Competidores indicados', 'Resultado', 'Resumen', 'Informe enviado']);
  }
  let sent = 'no';
  if (data.reportHtml && data.email) {
    MailApp.sendEmail({
      to: data.email,
      replyTo: NOTIFY_EMAIL,
      name: 'Ricard | RichAds Digital Marketing',
      subject: data.reportSubject || 'Informe de competencia en Google Ads',
      htmlBody: data.reportHtml,
    });
    sent = 'sí';
  }
  sheet.appendRow([data.receivedAt, data.lang, data.name, data.email, data.phone, data.url, data.headline, data.level, data.message, sent]);
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    replyTo: data.email || NOTIFY_EMAIL,
    subject: 'Nuevo lead de la herramienta de competencia: ' + (data.url || data.email),
    body: ['Nombre: ' + (data.name || ''), 'Email: ' + (data.email || ''), 'Idioma: ' + (data.lang || ''), 'Informe enviado al prospecto: ' + sent, '', data.message || ''].join('\n'),
  });
  return ContentService.createTextOutput('ok');
}
