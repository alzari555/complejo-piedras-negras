/*
 * Cabañas Piedras Negras — Tracking y Lightbox
 *
 * Cómo activar tus trackers:
 * 1) Completá tus IDs abajo en TRACKING_CONFIG (o pegá tu snippet de GTM en index.html).
 * 2) Si usás Google Tag Manager (GTM), los eventos ya se envían automáticamente a window.dataLayer.
 * 3) Poné debug: true para ver cada evento en la consola del navegador mientras probás.
 */

(function () {
  "use strict";

  var TRACKING_CONFIG = {
    // Ejemplo GA4: "G-XXXXXXXXXX"
    ga4Id: "",
    // Ejemplo Google Ads: "AW-XXXXXXXXXX"
    googleAdsId: "AW-18643544209",
    // Ejemplo conversión de WhatsApp: "AW-XXXXXXXXXX/abcDEF123456"
    whatsappConversionLabel: "AW-18643544209/mXIeCMPcj9AdEJHR97lF",
    // Ejemplo conversión de Booking: "AW-XXXXXXXXXX/xyzUVW789012"
    bookingConversionLabel: "",
    // Cambiá a true solo durante pruebas para ver logs en consola
    debug: false
  };

  var ATTR_STORAGE_KEY = "cpn_attribution_v1";
  var ATTR_PARAMS = [
    "gclid",
    "gbraid",
    "wbraid",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content"
  ];

  function logDebug() {
    if (TRACKING_CONFIG.debug && window.console && console.log) {
      var args = Array.prototype.slice.call(arguments);
      args.unshift("[CPN Tracking]");
      console.log.apply(console, args);
    }
  }

  function loadAttribution() {
    var stored = {};
    try {
      var raw = window.sessionStorage.getItem(ATTR_STORAGE_KEY);
      if (raw) {
        stored = JSON.parse(raw) || {};
      }
    } catch (e) {
      // sessionStorage puede no estar disponible en modo privado estricto
    }

    var params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch (e) {
      return stored;
    }

    var updated = false;
    ATTR_PARAMS.forEach(function (key) {
      var val = params.get(key);
      if (val) {
        stored[key] = val.slice(0, 120);
        updated = true;
      }
    });

    if (updated) {
      try {
        window.sessionStorage.setItem(ATTR_STORAGE_KEY, JSON.stringify(stored));
      } catch (e) {
        // Ignorar error de almacenamiento
      }
    }

    return stored;
  }

  function buildRefTag(attribution) {
    if (attribution.utm_campaign) {
      return "Ref: " + attribution.utm_campaign;
    }
    if (attribution.gclid || attribution.gbraid || attribution.wbraid) {
      return "Ref: Google Ads";
    }
    if (attribution.utm_source) {
      return "Ref: " + attribution.utm_source;
    }
    return "";
  }

  function decorateWhatsAppLinks(attribution) {
    var refTag = buildRefTag(attribution);
    if (!refTag) return;

    var links = document.querySelectorAll('a[data-channel="whatsapp"]');
    links.forEach(function (link) {
      var href = link.getAttribute("href");
      if (!href) return;

      try {
        var url = new URL(href);
        var currentText = url.searchParams.get("text") || "Hola, quiero consultar por Cabañas Piedras Negras.";
        if (currentText.indexOf("(Ref:") === -1) {
          url.searchParams.set("text", currentText + " (" + refTag + ")");
          link.setAttribute("href", url.toString());
        }
      } catch (e) {
        // Si falla el parseo de URL, dejamos el link original intacto
      }
    });

    logDebug("Links de WhatsApp etiquetados con:", refTag);
  }

  function initDataLayer() {
    window.dataLayer = window.dataLayer || [];
  }

  function trackEvent(eventName, payload) {
    initDataLayer();

    var dataLayerEvent = Object.assign({ event: eventName }, payload);
    window.dataLayer.push(dataLayerEvent);
    logDebug("dataLayer.push", dataLayerEvent);

    if (typeof window.gtag === "function") {
      if (TRACKING_CONFIG.ga4Id) {
        window.gtag("event", eventName, payload);
        logDebug("gtag GA4 event", eventName, payload);
      }

      if (eventName === "whatsapp_click" && TRACKING_CONFIG.whatsappConversionLabel) {
        window.gtag("event", "conversion", {
          send_to: TRACKING_CONFIG.whatsappConversionLabel
        });
        logDebug("gtag Google Ads conversion (WhatsApp)", TRACKING_CONFIG.whatsappConversionLabel);
      }

      if (eventName === "booking_click" && TRACKING_CONFIG.bookingConversionLabel) {
        window.gtag("event", "conversion", {
          send_to: TRACKING_CONFIG.bookingConversionLabel
        });
        logDebug("gtag Google Ads conversion (Booking)", TRACKING_CONFIG.bookingConversionLabel);
      }
    }

    if (typeof window.clarity === "function") {
      try {
        window.clarity("event", eventName);
        if (eventName === "xmas_gift_open") {
          window.clarity("set", "xmas_gift_opened", "true");
        }
        if (eventName === "whatsapp_click" && payload && payload.placement === "xmas_promo") {
          window.clarity("event", "xmas_whatsapp_click");
          window.clarity("set", "xmas_whatsapp_clicked", "true");
        }
        if (eventName === "whatsapp_click" && payload && payload.placement) {
          window.clarity("set", "wa_placement", payload.placement);
        }
      } catch (e) {
        // Ignorar errores si Clarity está bloqueado
      }
    }
  }

  function bindTrackingClicks(attribution) {
    var trackedElements = document.querySelectorAll("[data-track]");
    trackedElements.forEach(function (el) {
      el.addEventListener("click", function () {
        if (
          el.classList.contains("xmas-gift-trigger") &&
          el.parentElement &&
          (el.parentElement.classList.contains("is-opening") || el.parentElement.classList.contains("is-open"))
        ) {
          return;
        }
        var eventName = el.getAttribute("data-track") || "cta_click";
        var payload = {
          channel: el.getAttribute("data-channel") || "unknown",
          placement: el.getAttribute("data-placement") || "general",
          unit: el.getAttribute("data-unit") || "",
          link_url: el.getAttribute("href") || "",
          page_path: window.location.pathname
        };

        ATTR_PARAMS.forEach(function (key) {
          if (attribution[key]) {
            payload[key] = attribution[key];
          }
        });

        trackEvent(eventName, payload);
      });
    });
  }

  function initLightbox() {
    var lightbox = document.getElementById("lightbox");
    if (!lightbox) return;

    var imgEl = lightbox.querySelector(".lightbox-img");
    var captionEl = lightbox.querySelector(".lightbox-caption");
    var closeBtn = lightbox.querySelector(".lightbox-close");
    var items = document.querySelectorAll(".gallery-item");
    var lastFocused = null;

    function openLightbox(trigger) {
      var thumb = trigger.querySelector("img");
      if (!thumb) return;
      lastFocused = trigger;
      imgEl.src = thumb.currentSrc || thumb.src;
      imgEl.alt = thumb.alt || "Foto de Cabañas Piedras Negras";
      captionEl.textContent = thumb.alt || "";
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      imgEl.src = "";
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    items.forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLightbox(btn);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", closeLightbox);
    }

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeLightbox();
      }
    });
  }

  function initXmasGift() {
    var box = document.getElementById("xmas-gift");
    if (!box) return;

    var trigger = box.querySelector(".xmas-gift-trigger");
    var reveal = document.getElementById("xmas-gift-reveal");
    var soldOut = document.getElementById("xmas-gift-soldout");
    if (!trigger || !reveal) return;

    var previewSoldOut = false;
    try {
      previewSoldOut = new URLSearchParams(window.location.search).get("navidad") === "0";
    } catch (e) {
      previewSoldOut = false;
    }

    var promoActive = window.PROMO_NAVIDAD_ACTIVA !== false && !previewSoldOut;
    if (typeof window.clarity === "function") {
      try {
        window.clarity("set", "xmas_promo_seen", promoActive ? "active" : "sold_out");
      } catch (e) {
        // Ignorar errores si Clarity está bloqueado
      }
    }
    if (!promoActive) {
      box.classList.add("is-sold-out");
      if (soldOut) soldOut.hidden = false;

      var xmasTags = document.querySelectorAll(".rate-tag-xmas");
      xmasTags.forEach(function (tag) {
        tag.className = "rate-tag rate-tag-muted";
        tag.textContent = "Navidad completa";
      });

      var footnote = document.querySelector(".rates-footnote-xmas");
      if (footnote) {
        footnote.classList.add("is-sold-out");
        var closedLabel = footnote.querySelector(".xmas-footnote-closed");
        if (closedLabel) closedLabel.hidden = false;
      }
      return;
    }

    var opening = false;
    var autoTimer = null;
    var reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function finishOpen() {
      box.classList.remove("is-opening");
      box.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      trigger.setAttribute("aria-hidden", "true");
      trigger.tabIndex = -1;
      reveal.setAttribute("aria-hidden", "false");
      var cta = reveal.querySelector(".xmas-cta");
      if (cta) cta.removeAttribute("tabindex");
    }

    function openGift(isAuto) {
      if (opening || box.classList.contains("is-open")) return;
      opening = true;
      if (autoTimer) {
        window.clearTimeout(autoTimer);
        autoTimer = null;
      }

      if (reducedMotion) {
        finishOpen();
        return;
      }

      box.classList.add("is-opening");
      window.setTimeout(finishOpen, 540);
    }

    trigger.addEventListener("click", function () {
      openGift(false);
    });

    autoTimer = window.setTimeout(function () {
      openGift(true);
    }, 1400);
  }

  function init() {
    initDataLayer();
    var attribution = loadAttribution();
    decorateWhatsAppLinks(attribution);
    bindTrackingClicks(attribution);
    initLightbox();
    initXmasGift();
    logDebug("Inicializado correctamente", { attribution: attribution });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
