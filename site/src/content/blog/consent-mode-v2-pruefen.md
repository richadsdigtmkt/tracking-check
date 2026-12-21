---
title: "Consent Mode v2 testen: kostenloser Check und 5 Warnzeichen"
description: "Consent Mode v2 kostenlos testen: Der Check zeigt in 30 Sekunden, ob Ihre Website Einwilligungssignale an Google sendet. Plus 5 Warnzeichen."
date: 2026-11-17
updated: 2026-12-21
checker: true
faq:
  - q: "Wie kann ich Consent Mode v2 kostenlos testen?"
    a: "Am schnellsten mit dem Test oben auf dieser Seite: Er öffnet Ihre Website wie ein Besucher und prüft die Signale vor und nach der Einwilligung. Alternativ prüfen Sie im Browser über die Entwicklertools, ob Google-Anfragen die Parameter gcs und gcd enthalten."
  - q: "Woran erkenne ich, dass Consent Mode v2 aktiv ist?"
    a: "Jede Anfrage eines Google-Tags enthält dann den Parameter gcd und meist auch gcs. Vor der Zustimmung sollte gcs den Wert G100 haben, nach der Zustimmung G111."
  - q: "Gilt Consent Mode v2 auch in der Schweiz?"
    a: "Für Nutzer im Europäischen Wirtschaftsraum verlangt Google die Einwilligungssignale seit März 2024. Seit Juli 2024 gilt Googles EU-Richtlinie zur Nutzereinwilligung auch für Nutzer in der Schweiz. Wer Besucher aus Deutschland oder Österreich hat oder Remarketing und Conversion-Modellierung nutzen will, sollte Consent Mode v2 auch auf Schweizer Websites einrichten."
  - q: "Was ist der Unterschied zwischen Basic und Advanced Mode?"
    a: "Im Basic Mode laden die Google-Tags erst nach der Zustimmung. Im Advanced Mode laden sie sofort, senden vor der Zustimmung aber nur Signale ohne Cookies, mit denen Google fehlende Conversions schätzen kann."
seoTitle: "Consent Mode v2 testen: kostenloser Check"
---

Viele Websites haben einen Cookie-Banner, und trotzdem stimmt das Tracking nicht. Entweder werden Daten erfasst, bevor der Besucher zugestimmt hat, oder Google Ads bekommt nach der Zustimmung nicht die Signale, die es braucht. Beides fällt im Alltag kaum auf, kostet aber Geld: im ersten Fall durch ein rechtliches Risiko, im zweiten durch Kampagnen, die mit lückenhaften Daten optimiert werden.

In diesem Artikel erfahren Sie, was Consent Mode v2 eigentlich macht, an welchen Anzeichen Sie Probleme erkennen und wie Sie Ihre Website selbst prüfen können.

## Was ist Consent Mode v2?

Consent Mode ist die Schnittstelle zwischen Ihrem Cookie-Banner und den Google-Tags auf Ihrer Website, also Google Analytics 4 und Google Ads. Der Banner teilt den Tags mit, ob der Besucher zugestimmt hat, und die Tags richten ihr Verhalten danach.

Version 2 arbeitet mit vier Signalen:

| Signal | Wofür es steht |
|---|---|
| `ad_storage` | Cookies für Werbung speichern |
| `analytics_storage` | Cookies für Statistik speichern |
| `ad_user_data` | Nutzerdaten zu Werbezwecken an Google senden |
| `ad_personalization` | Daten für personalisierte Werbung und Remarketing nutzen |

Für Besucher aus dem Europäischen Wirtschaftsraum verlangt Google diese Signale. Fehlen sie, können Funktionen wie Remarketing-Listen und Teile der Conversion-Messung in Google Ads nicht mehr wie gewohnt genutzt werden.

Es gibt zwei Varianten. Im **Basic Mode** werden die Google-Tags erst geladen, wenn der Besucher zustimmt. Im **Advanced Mode** laden die Tags sofort, senden vor der Zustimmung aber nur Signale ohne Cookies. Google kann damit fehlende Conversions besser schätzen. Welche Variante für Ihre Website passt, hängt von Ihrem Cookie-Banner und Ihrer rechtlichen Einschätzung ab.

## 5 Anzeichen, dass etwas nicht stimmt

### 1. Tracking-Cookies sind da, bevor Sie etwas angeklickt haben

Öffnen Sie Ihre Website in einem privaten Fenster und klicken Sie den Banner nicht an. Wenn trotzdem Cookies wie `_ga` (Google Analytics), `_gcl_au` (Google Ads) oder `_fbp` (Meta) gesetzt werden, startet das Tracking vor der Einwilligung.

### 2. Daten an Google enthalten keine Einwilligungssignale

Jede Anfrage, die ein Google-Tag sendet, sollte den Parameter `gcs` oder `gcd` enthalten. Fehlen beide, weiß Google nicht, ob der Besucher zugestimmt hat. Das ist das deutlichste Zeichen dafür, dass Consent Mode nicht eingerichtet ist.

### 3. Vor der Zustimmung wird schon eine Zustimmung gemeldet

Der Parameter `gcs` hat die Form `G1xy`. Die erste Stelle nach `G1` steht für Werbe-Cookies, die zweite für Statistik-Cookies. `1` bedeutet erlaubt, `0` bedeutet abgelehnt. Steht vor dem ersten Klick bereits `G111`, meldet Ihre Website eine Zustimmung, die es nicht gibt. Richtig wäre an dieser Stelle `G100`.

### 4. Zwei Container oder doppelte Seitenaufrufe

Werden auf einer Seite zwei Google-Tag-Manager-Container oder zwei GA4-Properties geladen, ist das oft ein Überbleibsel aus einem alten Setup, einem Plugin oder einer früheren Agentur. Die Folge sind doppelt gezählte Seitenaufrufe oder Conversions, und Ihre Kampagnen optimieren auf falsche Zahlen.

### 5. Remarketing-Listen wachsen nicht mehr

Wenn Ihre Remarketing-Listen in Google Ads kaum noch Nutzer aus Deutschland, Österreich oder der Schweiz aufnehmen, obwohl die Website Besucher hat, kann das an fehlenden Signalen für `ad_user_data` und `ad_personalization` liegen.

## So prüfen Sie es selbst im Browser

Sie brauchen nur Google Chrome und etwa fünf Minuten:

1. Öffnen Sie ein privates Fenster und darin die Entwicklertools (Taste F12).
2. Wechseln Sie auf den Reiter **Netzwerk** und geben Sie im Filterfeld `collect` ein.
3. Laden Sie Ihre Website, **ohne** den Cookie-Banner anzuklicken.
4. Klicken Sie auf eine der Anfragen und suchen Sie unter **Payload** nach `gcs` und `gcd`.
5. Schauen Sie im Reiter **Anwendung** unter **Cookies** nach, ob schon `_ga`, `_gcl_au` oder `_fbp` gesetzt sind.
6. Stimmen Sie im Banner zu und wiederholen Sie die Prüfung. Jetzt sollten Daten mit `G111` ankommen.

Wenn Sie das nicht selbst machen möchten: Der [Test oben auf dieser Seite](#consent-mode-v2-direkt-hier-testen) prüft genau diese Punkte automatisch und zeigt Ihnen das Ergebnis in rund 30 Sekunden.

## Welche Tools gibt es, um Consent Mode v2 zu testen?

- **Google Tag Assistant:** das offizielle Werkzeug von Google. Es zeigt für jeden Tag den Einwilligungsstatus, setzt aber voraus, dass Sie wissen, wonach Sie suchen.
- **Checker von Cookie-Banner-Anbietern:** einige Anbieter wie CookieYes haben eigene kostenlose Tests. Sie prüfen vor allem, ob Consent Mode grundsätzlich vorhanden ist.
- **Der Test auf dieser Seite:** prüft zusätzlich, ob vor der Einwilligung schon Cookies gesetzt werden, ob nach der Zustimmung die richtigen Signale ankommen und welche Conversions erkannt werden.

Kein automatischer Test ersetzt einen Blick in den Google Tag Manager. Für eine erste Einschätzung reicht er aber fast immer.

Nutzen Sie Borlabs Cookie auf WordPress, finden Sie die typischen Fehler im Artikel [Borlabs Cookie und Consent Mode v2](/blog/borlabs-cookie-consent-mode-v2/). Wie die Conversion selbst eingerichtet wird, steht unter [Google Ads Conversion Tracking einrichten](/blog/google-ads-conversion-tracking-einrichten/).

## Was tun, wenn der Test Probleme findet?

Meist liegt die Ursache in einer von drei Stellen: im Cookie-Banner, in der Konfiguration des Google Tag Managers oder in Tags, die an GTM vorbei direkt im Code der Website stehen. Welche es ist, lässt sich nur am konkreten Setup sagen.

Wenn Sie Hilfe brauchen, schicken Sie mir Ihre Website über das [Kontaktformular](/kontakt/). Sie erhalten eine Einschätzung und einen Festpreis für die Umsetzung. Die Pakete finden Sie unter [Preise](/preise/), den Ablauf der Zusammenarbeit unter [Ablauf](/ablauf/).

*Dieser Artikel ersetzt keine Rechtsberatung. Ob Basic oder Advanced Mode für Ihr Unternehmen passt, sollten Sie im Zweifel mit Ihrem Datenschutzbeauftragten klären.*
