---
title: "Google Ads Conversion Tracking einrichten: so geht es sauber"
description: "Google Ads Conversion Tracking einrichten: Conversion-Aktion anlegen, Tag im Google Tag Manager einbauen, Consent Mode v2 beachten und richtig testen."
date: 2026-12-20
updated: 2026-12-29
seoTitle: "Google Ads Conversion Tracking einrichten: Anleitung"
faq:
  - q: "Wie lange dauert es, bis Conversions in Google Ads erscheinen?"
    a: "Der Status der Conversion-Aktion wechselt meist innerhalb einiger Stunden auf Aktiv. Einzelne Conversions erscheinen in der Regel innerhalb eines Tages in den Berichten. Wechselt der Status nach ein bis zwei Tagen mit echtem Traffic nicht, stimmt etwas an der Einrichtung nicht."
  - q: "Brauche ich für Conversion Tracking den Google Tag Manager?"
    a: "Nein, der Google-Tag kann auch direkt im Quellcode stehen. Der Tag Manager macht es aber deutlich einfacher, Auslöser, Einwilligung und spätere Änderungen an einer Stelle zu verwalten und vor dem Veröffentlichen zu testen."
  - q: "Google-Ads-Tag oder Import aus GA4: was ist besser?"
    a: "Der eigene Google-Ads-Tag liefert die Daten schneller und genauer an Google Ads. Der Import aus GA4 ist bequem, wenn GA4 bereits sauber misst. Wichtig ist, nicht beide Wege gleichzeitig als primäre Conversion zu nutzen, sonst wird doppelt gezählt."
  - q: "Was sind Enhanced Conversions?"
    a: "Enhanced Conversions ergänzen die Conversion um verschlüsselte Kundendaten wie die E-Mail-Adresse aus dem Formular. Google kann Conversions dadurch auch dann zuordnen, wenn Cookies fehlen. Sie werden zusätzlich zum normalen Conversion Tracking eingerichtet."
---

Ohne Conversion Tracking weiß Google Ads nur, wer geklickt hat, nicht, wer danach angefragt oder gekauft hat. Damit fehlt Ihnen die wichtigste Zahl für die Bewertung Ihrer Kampagnen, und Smart Bidding hat nichts, woraus es lernen kann.

Die Einrichtung selbst dauert nicht lange. Die meisten Probleme entstehen bei den Entscheidungen davor und beim Testen danach. Dieser Artikel geht beides Schritt für Schritt durch.

## Vorher klären: Was zählt als Conversion?

Bevor Sie etwas in Google Ads anlegen, legen Sie fest, welche Handlungen für Ihr Geschäft wirklich zählen. Bei den meisten kleinen Unternehmen sind das eine bis drei:

- eine Anfrage über das Kontaktformular
- ein Anruf über die Website oder direkt aus der Anzeige
- ein Kauf im Shop

Alles andere, etwa Scrolltiefe, Klicks auf Social-Media-Symbole oder Seitenaufrufe, gehört nicht in die Spalte „Conversions“. Wenn Smart Bidding auf solche Signale optimiert, bekommen Sie mehr davon und nicht unbedingt mehr Kunden.

## Schritt 1: Die Conversion-Aktion in Google Ads anlegen

In Google Ads finden Sie den Bereich unter Ziele, Conversions, Zusammenfassung. Dort legen Sie eine neue Conversion-Aktion für Ihre Website an. Die wichtigsten Einstellungen:

- **Kategorie:** passend wählen, zum Beispiel „Lead-Formular senden“ oder „Kauf“. Die Kategorie bestimmt, zu welchem Kontoziel die Aktion gehört.
- **Wert:** bei Käufen den tatsächlichen Bestellwert übergeben. Bei Anfragen hilft ein fester Schätzwert, wenn Sie ungefähr wissen, was eine Anfrage im Durchschnitt wert ist.
- **Zählweise:** bei Anfragen „Eine“, damit dieselbe Person nach einem Klick nicht mehrfach zählt. Bei Käufen „Jede“.
- **Primär oder sekundär:** nur Aktionen, die Sie wirklich optimieren wollen, als primär einstellen.

Am Ende zeigt Google Ads eine **Conversion-ID** und ein **Conversion-Label**. Diese beiden Werte brauchen Sie im nächsten Schritt.

## Schritt 2: Den Weg für den Tag wählen

Es gibt drei übliche Wege, die Conversion an Google Ads zu senden:

1. **Google-Tag direkt im Quellcode:** möglich, aber jede Änderung braucht einen Eingriff in die Website.
2. **Google Tag Manager:** der übliche Weg. Tags, Auslöser und Einwilligung lassen sich an einer Stelle verwalten und vor der Veröffentlichung testen.
3. **Import aus Google Analytics 4:** bequem, wenn GA4 bereits sauber misst. Die Daten kommen aber mit Verzögerung an, und wer zusätzlich einen eigenen Google-Ads-Tag hat, zählt schnell doppelt.

Für die meisten Websites ist der Google Tag Manager die beste Wahl. Die folgenden Schritte gehen davon aus.

## Schritt 3: Einrichtung im Google Tag Manager

Sie brauchen zwei Tags:

- **Conversion-Verknüpfung (Conversion Linker):** mit dem Auslöser „Alle Seiten“. Er speichert die Klick-ID aus der Anzeige, damit die spätere Conversion dem Klick zugeordnet werden kann. Fehlt er, gehen Conversions verloren, besonders in Safari.
- **Google Ads Conversion-Tracking:** mit Conversion-ID und Label aus Schritt 1.

Entscheidend ist der Auslöser für den zweiten Tag. Er muss genau dann reagieren, wenn die Conversion wirklich passiert ist: beim Aufruf der Danke-Seite oder beim Ereignis „Formular erfolgreich gesendet“. Welche Variante zu Ihrem Formular passt, erklärt der Artikel [Kontaktformular als Conversion tracken](/blog/kontaktformular-conversion-tracken/).

Bei einem Shop übergeben Sie zusätzlich den Bestellwert, die Währung und die Bestellnummer. Die Bestellnummer verhindert, dass ein Neuladen der Bestätigungsseite den Kauf doppelt zählt. Wenn Ihr Formular oder Checkout eine E-Mail-Adresse abfragt, lohnen sich zusätzlich [Enhanced Conversions](/blog/enhanced-conversions-google-ads/).

## Schritt 4: Consent Mode v2 nicht vergessen

Für Besucher aus dem Europäischen Wirtschaftsraum erwartet Google Einwilligungssignale über Consent Mode v2. Ihr Cookie-Banner muss diese Signale senden, bevor der Conversion-Tag ausgelöst wird. Die Google-Tags im Tag Manager prüfen die Einwilligung dann selbst: Bei Zustimmung geht die Conversion vollständig an Google, bei Ablehnung im Advanced Mode als anonymes Signal, das Google für die Modellierung nutzt.

Ist der Banner nicht richtig verbunden, sieht im Tag Manager alles korrekt aus, und trotzdem fehlen in Google Ads Conversions. Wie Sie das im Browser prüfen, steht im Artikel [Consent Mode v2 prüfen](/blog/consent-mode-v2-pruefen/).

## Schritt 5: Testen, bevor Sie veröffentlichen

1. Starten Sie im Tag Manager die Vorschau und öffnen Sie Ihre Website darüber.
2. Stimmen Sie im Cookie-Banner zu.
3. Lösen Sie die Conversion selbst aus, also eine Testanfrage mit dem Vermerk „Test, bitte ignorieren“ oder eine Testbestellung.
4. Prüfen Sie in der Vorschau, ob der Conversion-Tag genau einmal ausgelöst wurde und ob ID, Label und gegebenenfalls Wert stimmen.
5. Wiederholen Sie den Test mit abgelehntem Banner. Der Tag sollte dann ohne Cookies senden.

Erst danach veröffentlichen Sie die Version im Tag Manager. In Google Ads kann es einige Stunden dauern, bis der Status der Aktion von „Inaktiv“ auf „Aktiv“ wechselt. Wenn er nach ein bis zwei Tagen mit echtem Traffic noch nicht wechselt, stimmt etwas nicht.

## Die häufigsten Fehler

- Der Auslöser reagiert auch bei fehlerhaften Formulareingaben und zählt Anfragen, die nie angekommen sind.
- Google-Ads-Tag und GA4-Import sind beide primär, und jede Anfrage zählt doppelt.
- Die Conversion-Verknüpfung fehlt oder feuert erst nach der Einwilligung.
- ID oder Label stammen aus einer alten Aktion oder einem anderen Konto.

Weitere Ursachen, wenn Conversions trotz Einrichtung fehlen, finden Sie im Artikel [Google Ads Conversions fehlen](/blog/google-ads-conversions-fehlen/).

## Wenn Sie es prüfen oder einrichten lassen möchten

Ob auf Ihrer Website schon eine Conversion eingerichtet ist und ob Consent Mode v2 greift, zeigt der [kostenlose Tracking-Check](/) in rund 30 Sekunden. Wenn Sie die Einrichtung lieber abgeben möchten, [schreiben Sie mir](/kontakt/). Sie bekommen vorab eine Einschätzung und einen Festpreis. Die Pakete stehen unter [Preise](/preise/).
