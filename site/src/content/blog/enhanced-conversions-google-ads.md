---
title: "Enhanced Conversions in Google Ads: was sie bringen und wann sie sich lohnen"
seoTitle: "Enhanced Conversions: Nutzen und Einrichtung"
description: "Enhanced Conversions holen Conversions zurück, die durch fehlende Cookies verloren gehen: wie sie funktionieren, wann sie sich lohnen und wie die Einrichtung abläuft."
date: 2026-12-30
faq:
  - q: "Was sind Enhanced Conversions in Google Ads?"
    a: "Eine Ergänzung zum normalen Conversion Tracking. Zusätzlich zur Conversion werden Kundendaten wie die E-Mail-Adresse verschlüsselt an Google gesendet. Google kann die Conversion damit einem Anzeigenklick zuordnen, auch wenn kein Cookie vorhanden ist."
  - q: "Werden die Daten im Klartext an Google übertragen?"
    a: "Nein. Die Daten werden vor dem Senden mit SHA-256 verschlüsselt (gehasht). Google vergleicht nur diesen Hash mit den Daten angemeldeter Google-Konten. Es bleiben trotzdem personenbezogene Daten, deshalb gehören sie in die Datenschutzerklärung und dürfen nur mit Einwilligung gesendet werden."
  - q: "Brauche ich für Enhanced Conversions den Google Tag Manager?"
    a: "Nein, sie lassen sich auch über den Google-Tag oder die Google Ads API einrichten. Mit dem Tag Manager ist es aber am einfachsten zu steuern, welche Formularfelder übergeben werden und wann."
  - q: "Wie lange dauert es, bis Enhanced Conversions wirken?"
    a: "Google Ads zeigt die ersten Diagnosedaten meist nach einigen Tagen. Ob mehr Conversions zugeordnet werden, sieht man realistisch nach zwei bis vier Wochen im Vergleich zum Zeitraum davor."
---

Seit Safari, Firefox und Cookie-Banner Cookies einschränken, kommt ein Teil der Conversions nie in Google Ads an. Jemand klickt auf die Anzeige, fragt zwei Tage später an, und Google kann die Anfrage dem Klick nicht mehr zuordnen. Für Google Ads sieht es dann so aus, als hätte die Kampagne nichts gebracht.

Enhanced Conversions, auf Deutsch „erweiterte Conversions“, sollen genau diese Lücke verkleinern. Dieser Artikel erklärt, wie sie funktionieren, für wen sie sich lohnen und worauf Sie bei der Einrichtung achten sollten.

## Wie Enhanced Conversions funktionieren

Beim normalen Conversion Tracking ordnet Google eine Conversion über ein Cookie oder die Klick-ID aus der Anzeige zu. Fehlt beides, geht die Conversion verloren.

Bei Enhanced Conversions sendet der Conversion-Tag zusätzlich Daten, die der Besucher selbst eingegeben hat, zum Beispiel die E-Mail-Adresse aus dem Kontaktformular oder dem Checkout. Diese Daten werden vor dem Senden verschlüsselt. Google vergleicht den verschlüsselten Wert mit den Konten von Nutzern, die bei Google angemeldet waren, als sie auf die Anzeige geklickt haben. Gibt es eine Übereinstimmung, wird die Conversion dem Klick zugeordnet.

Das hilft vor allem in drei Fällen:

- Der Besucher hat zwischen Klick und Anfrage das Gerät gewechselt, etwa vom Handy auf den Laptop.
- Der Browser hat das Cookie inzwischen gelöscht.
- Zwischen Klick und Conversion liegen mehrere Tage.

## Wann sich Enhanced Conversions lohnen

Sinnvoll sind sie, wenn auf Ihrer Website bei der Conversion ohnehin Kundendaten eingegeben werden:

- **Kontaktformulare und Anfragen** mit E-Mail-Adresse oder Telefonnummer
- **Shops**, bei denen im Checkout E-Mail und Adresse erfasst werden
- **Konten mit wenig Conversions**, bei denen jede zusätzlich zugeordnete Conversion Smart Bidding spürbar hilft

Wenig bringen sie, wenn die Conversion keine Eingabe enthält, zum Beispiel ein Klick auf eine Telefonnummer oder ein Download ohne Formular. Dann gibt es schlicht keine Daten, die übergeben werden können.

Wichtig ist auch die Reihenfolge: Enhanced Conversions verbessern ein funktionierendes Conversion Tracking. Sie ersetzen es nicht. Wenn schon die normale Conversion nicht sauber auslöst, beheben Sie zuerst das. Wie das geht, steht im Artikel [Google Ads Conversion Tracking einrichten](/blog/google-ads-conversion-tracking-einrichten/).

## Datenschutz und Einwilligung

Auch verschlüsselt bleiben E-Mail-Adresse und Telefonnummer personenbezogene Daten. Für Websites mit Besuchern aus Deutschland, Österreich und der Schweiz heißt das in der Praxis:

- Die Daten werden nur gesendet, wenn der Besucher im Cookie-Banner zugestimmt hat. Mit Consent Mode v2 steuert das Signal ad_user_data, ob Google diese Daten annehmen darf.
- Die Datenschutzerklärung erwähnt Enhanced Conversions beziehungsweise die Übermittlung gehashter Kontaktdaten an Google.
- In Google Ads müssen Sie die Richtlinien für Kundendaten akzeptieren, bevor die Funktion aktiv wird.

Ob Ihr Cookie-Banner die Einwilligung korrekt an Google weitergibt, prüfen Sie mit dem [Consent Mode v2 Test](/blog/consent-mode-v2-pruefen/). Ich bin kein Anwalt. Wie Sie das rechtlich bewerten, klären Sie im Zweifel mit Ihrem Datenschutzberater.

## So läuft die Einrichtung ab

1. **In Google Ads aktivieren:** In den Einstellungen der Conversions die erweiterten Conversions einschalten, die Richtlinien für Kundendaten akzeptieren und als Methode den Google Tag Manager wählen.
2. **Daten auf der Website bereitstellen:** Die E-Mail-Adresse (und wenn vorhanden Telefonnummer, Name, Adresse) muss im Moment der Conversion für den Tag Manager lesbar sein. Am zuverlässigsten über den dataLayer. Die automatische Erkennung von Google ist bequem, greift aber oft das falsche Feld oder gar keins.
3. **Im Google Tag Manager ergänzen:** Im bestehenden Google-Ads-Conversion-Tag die Option für vom Nutzer bereitgestellte Daten aktivieren und die Variable mit den Formulardaten zuordnen.
4. **Testen:** In der Vorschau des Tag Managers eine Testanfrage senden und prüfen, ob die Daten im Tag ankommen. Nach einigen Tagen zeigt Google Ads in der Diagnose der Conversion-Aktion, ob die Daten erkannt werden.

Bei Formularen ohne eigene Danke-Seite hängt Schritt 2 stark vom Formular-Plugin ab. Welche Varianten es gibt, steht im Artikel [Kontaktformular als Conversion tracken](/blog/kontaktformular-conversion-tracken/).

## Enhanced Conversions für Leads

Es gibt eine zweite Variante: Enhanced Conversions für Leads. Sie ist für Unternehmen gedacht, bei denen der eigentliche Abschluss später passiert, etwa nach einem Telefonat oder einem Angebot. Die verschlüsselte E-Mail-Adresse aus der Anfrage wird dann später zusammen mit dem Abschluss erneut an Google gesendet, zum Beispiel aus dem CRM. So lernt Google Ads, welche Anfragen zu echten Aufträgen geführt haben, und nicht nur, welche ein Formular abgeschickt haben.

Für viele kleine Unternehmen ist das der zweite Schritt. Zuerst sollten die normalen Conversions und die Enhanced Conversions für die Website laufen.

## Wenn Sie es prüfen oder einrichten lassen möchten

Ob auf Ihrer Website schon eine Google-Ads-Conversion eingerichtet ist und Consent Mode v2 greift, zeigt der [kostenlose Tracking-Check](/) in rund 30 Sekunden. Wenn Sie Enhanced Conversions einrichten lassen möchten, [schreiben Sie mir](/kontakt/). Sie bekommen vorab eine Einschätzung und einen Festpreis. Die Pakete stehen unter [Preise](/preise/).
