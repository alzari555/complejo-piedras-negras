# Landing Page — Cabañas Piedras Negras

Página estática liviana (HTML + CSS + JS mínimo) pensada para campañas de **Google Ads** en reemplazo de Linktree, con máxima observabilidad de eventos y total transparencia frente a las políticas de Google Ads.

## Estructura de archivos

- `index.html`: página principal (hero, promociones directas, tarifas Temporada 2027, galería de fotos, servicios, condiciones de reserva y footer transparente).
- `styles.css`: estilos mobile-first sin frameworks pesados.
- `tracking.js`: captura de parámetros `gclid`/`utm_*`, etiquetado opcional en el mensaje de WhatsApp, disparo de eventos a `dataLayer`/GA4/Google Ads y lightbox de la galería.
- `privacidad.html`: política de privacidad y uso de cookies (recomendada por Google Ads).
- `assets/img/`: fotos locales del complejo (`hero.jpg` y `galeria-1.jpg` a `galeria-6.jpg`), descargadas para evitar bloqueos de hotlinking de Imgur y mejorar la velocidad de carga.

## Cómo activar tus trackers

Tenés dos formas (podés usar una o ambas):

### Opción A: Google Tag Manager (GTM) — recomendada
1. En `index.html`, descomentá el bloque **Google Tag Manager** en `<head>` y el `<noscript>` al inicio de `<body>`.
2. Reemplazá `GTM-XXXXXXX` por tu ID real de GTM.
3. En GTM creá activadores de tipo **Evento personalizado** para:
   - `whatsapp_click` (incluye `placement` y `unit` si viene desde una tarjeta de cabaña)
   - `booking_click`
   - `gallery_external_click`

### Opción B: Google Tag directo (`gtag.js` para GA4 y Google Ads)
1. En `index.html`, descomentá el bloque **Google tag (`gtag.js`)** y reemplazá `G-XXXXXXXXXX` y/o `AW-XXXXXXXXXX`.
2. En `tracking.js`, completá `TRACKING_CONFIG`:
   - `ga4Id`: `"G-XXXXXXXXXX"`
   - `googleAdsId`: `"AW-XXXXXXXXXX"`
   - `whatsappConversionLabel`: `"AW-XXXXXXXXXX/TU_LABEL_WHATSAPP"`
   - `bookingConversionLabel`: `"AW-XXXXXXXXXX/TU_LABEL_BOOKING"`
3. Para probar, cambiá `debug: true` temporalmente en `tracking.js`, abrí la consola del navegador (F12) y hacé clic en los botones. También podés verificarlo con **Google Tag Assistant**.

### Atribución en mensajes de WhatsApp
Si el usuario llega desde una URL con `utm_campaign`, `gclid` o `utm_source`, `tracking.js` agrega automáticamente una referencia discreta al final del mensaje prellenado de WhatsApp (por ejemplo: `(Ref: Google Ads)` o `(Ref: verano-2027)`), para que puedas identificar en tu celular qué consultas llegaron desde campañas.

## Recomendaciones para Google Ads
- **Publicar en dominio propio con HTTPS** (por ejemplo Cloudflare Pages, Netlify o GitHub Pages + dominio propio).
- **No usar acortadores de URL** ni redirecciones automáticas (`meta refresh` o `window.location`).
- **Configurar el enlace final del anuncio** directo a tu dominio (ej. `https://tu-dominio.com/`).
- Si usás un sitio de terceros o cambiás las tarifas de Temporada 2027, actualizalas también en el JSON-LD (`priceRange`) dentro de `index.html`.
