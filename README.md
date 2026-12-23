# Tracking-Check

Web del servicio de tracking (en alemán) con checker gratuito de Consent Mode v2 y blog. En vivo: [tracking-check.de](https://tracking-check.de) · [Consent Mode v2 testen](https://tracking-check.de/blog/consent-mode-v2-pruefen/)

| Carpeta | Qué es | Dónde corre |
|---|---|---|
| `site/` | Web estática con Astro: inicio con checker, Leistungen, Preise, Ablauf, Über mich, Kontakt, blog | GitHub Pages (gratis) |
| `server/` | Analizador: abre la web con Chromium y devuelve síntomas; recibe los leads | Google Cloud Run |

Mientras `API_URL` esté vacío en `site/src/config.ts`, el checker funciona en modo demo (resultado de ejemplo) y el formulario de contacto abre el email.

## Cosas que se cambian a menudo

- **Marca, email, precios y paquetes:** `site/src/config.ts`. Para mostrar precio en un paquete, pon por ejemplo `price: 'ab 290 €'`; con `null` sale "Festpreis nach kurzer Prüfung".
- **Artículos del blog:** un archivo `.md` por artículo en `site/src/content/blog/`. Cabecera obligatoria:

```
---
title: "Título del artículo"
description: "Meta description, unos 150 caracteres"
date: 2026-11-20
---
```

  La URL sale del nombre del archivo (`mi-articulo.md` → `/blog/mi-articulo/`). Con `draft: true` no se publica. Cada push a `main` publica la web sola en un par de minutos.
- **Impressum y Datenschutz:** `site/src/pages/impressum.astro` y `datenschutz.astro`. Obligatorios antes de dar a conocer la web.

## Tracking y banner de cookies

La web lleva un banner propio con Consent Mode v2 (todo denegado por defecto) y carga Google Tag Manager. Mientras `GTM_ID` en `site/src/config.ts` esté vacío no se carga nada y no aparece el banner. Al rellenarlo:

- El banner guarda la elección en `localStorage` (`tc_consent`) y envía `gtag('consent','update', ...)` y el evento `consent_update` al dataLayer (en cada carga posterior, `consent_ready`).
- Estadística = `analytics_storage` (GA4, Clarity). Marketing = `ad_storage`, `ad_user_data`, `ad_personalization` (Google Ads, Meta).
- En GTM: GA4 y Ads usan el consentimiento nativo; Meta y Clarity deben llevar "consentimiento adicional requerido" (`ad_storage` y `analytics_storage` respectivamente).
- En GA4, poner la retención de datos en 14 meses (lo dice la Datenschutz). En Clarity, mantener el enmascarado de campos.
- La Datenschutz muestra automáticamente las secciones de GA4, Ads, Meta y Clarity cuando hay `GTM_ID`.

## Ver la web en local

```
cd site
npm install
npm run dev
```

## Pasar a dominio propio

1. Compra el dominio (por ejemplo un .de en INWX).
2. En `.github/workflows/pages.yml` cambia `SITE_URL` a `https://tudominio.de` y `BASE_PATH` a `/`.
3. En GitHub, Settings > Pages > Custom domain, pon el dominio y crea en el DNS los registros que indique GitHub. Marca "Enforce HTTPS".

## Analizador en Cloud Run

Probar en local (Node 20 o superior):

```
cd server
npm install
npx playwright install chromium
npm start
npm test
```

Desplegar desde GitHub: crea en el repo los secretos `GCP_PROJECT` y `GCP_SA_KEY` (JSON de una cuenta de servicio con roles Cloud Run Admin, Cloud Build Editor, Artifact Registry Admin, Service Account User y Storage Admin) y lanza el workflow **Deploy Cloud Run** en la pestaña Actions. Después copia la URL del servicio en `API_URL` de `site/src/config.ts`.

Desplegar a mano:

```
gcloud run deploy tracking-check --source server --region europe-west1 --allow-unauthenticated --memory 2Gi --cpu 2 --concurrency 2 --timeout 120 --max-instances 3 --update-env-vars "^@^MAX_CONCURRENT=2@SCANS_PER_HOUR=10@ALLOWED_ORIGINS=https://tracking-check.de,https://www.tracking-check.de,https://richadsdigtmkt.github.io"
```

`ALLOWED_ORIGINS` tiene que incluir el dominio desde el que se sirve la web (separados por comas). Pon también una alerta de presupuesto en Google Cloud.

### Leads a Google Sheets

1. Crea una Google Sheet, abre Extensiones > Apps Script y pega `server/apps-script/Code.gs`.
2. Cambia `SECRET` y `NOTIFY_EMAIL`.
3. Implementar como aplicación web (ejecutar como tú, acceso para cualquier usuario) y copia la URL.
4. Añade al servicio `LEAD_WEBHOOK_URL` y `LEAD_WEBHOOK_SECRET` como variables de entorno.

Cada lead y cada escaneo queda además en los logs de Cloud Run.

## Qué comprueba el checker

Banner/CMP (unos 20 proveedores), GTM y GA4 duplicados, tag de Google Ads, eventos y conversiones montados en GTM y qué los activa (envío de formulario, página de gracias, clic, eventos de plugins como Contact Form 7), si la página tiene formulario y si hay algo que lo registre, Consent Mode v2 (`gcs`/`gcd`), datos a Google antes del consentimiento, cookies y píxeles antes del consentimiento, y el comportamiento después de pulsar "aceptar todo".

Los eventos se leen del contenedor público de GTM (gtm.js): nunca se envía un formulario de la web analizada, para no generar leads ni conversiones falsas. Por eso no puede confirmar que el evento llegue de verdad al enviar, solo que está montado.

Limitaciones: analiza solo la URL introducida, webs con anti-bots estricto pueden bloquearlo, y el server-side tagging con dominio propio se detecta solo en parte.

## Herramienta de competencia en Google Ads (`competencia/`)

Lead magnet de richadsdigitalmarketing.com (páginas `/es/herramientas/competencia-google-ads/` y `/de/tools/google-ads-wettbewerb/`). El prospecto pone su web, el mercado y hasta tres competidores; el servicio saca de DataForSEO las keywords de su web (Keyword Planner) y busca las 30 principales en Google en escritorio y móvil para ver quién sale en los anuncios. En la página ve un adelanto y el informe completo le llega por email desde el Apps Script de la hoja de leads (pestaña "Competencia").

| Pieza | Dato |
|---|---|
| Servicio | `competencia-check` en Cloud Run, europe-west1, una sola instancia |
| Coste | unos 0,21 USD por informe nuevo (1 consulta de Keyword Planner a 0,09 y 60 SERP en directo a 0,002); los repetidos en 7 días salen de la caché |
| Topes | `REPORTS_PER_DAY` (10 informes nuevos al día), `REPORTS_PER_IP` y `REPORTS_PER_EMAIL` (2 al día). Al llegar al tope diario el lead se guarda igual, marcado como "pendiente", para hacerlo a mano |
| Secretos del repo | `DATAFORSEO_LOGIN` y `DATAFORSEO_PASSWORD` (API Access de DataForSEO), además de `GCP_PROJECT` y `GCP_SA_KEY` |
| Webhook | Se copia del servicio tracking-check al desplegar |

Desplegar: pestaña Actions, workflow **Deploy Competencia-Check**. Al terminar, el último paso imprime la URL del servicio: va en `COMPETENCIA_API` de `src/config.ts` en el repo de la web.

Apps Script: el `Code.gs` de `server/apps-script` incluye la función `competencia`. Hay que pegar el archivo nuevo en el proyecto de Apps Script de la hoja, conservando el `SECRET` que ya tiene, y publicar una versión nueva de la misma implementación (Implementar > Gestionar implementaciones > editar > Nueva versión), para que la URL no cambie.

El tope real de gasto es el saldo de DataForSEO: sin recarga automática, cuando se acaba el saldo el servicio responde con error y no se gasta nada más.

Probar en local: `cd competencia && npm install && npm test`.
