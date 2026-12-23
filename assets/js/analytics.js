/* Google Analytics 4 (GA4) & Nonprofit Conversion Event Tracker
   To activate live GA4 tracking, set WKF_GA4_ID to your property's Measurement ID (e.g. 'G-XXXXXXXXXX'). */
(function () {
  'use strict';

  var WKF_GA4_ID = '';

  function track(eventName, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params || {});
    }
  }

  function loadGA4(measurementId) {
    if (!measurementId || !/^G-[A-Z0-9]+$/i.test(measurementId)) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { anonymize_ip: true });

    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(s);
  }

  function bindConversionEvents() {
    document.querySelectorAll('a[href*="donate"]').forEach(function (el) {
      el.addEventListener('click', function () {
        track('donate_cta_click', {
          link_text: (el.textContent || '').trim(),
          page_path: window.location.pathname
        });
      });
    });

    document.querySelectorAll('#don-amount-tiers .tier-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        track('donation_tier_select', { amount: btn.dataset.amount || '' });
      });
    });

    document.querySelectorAll('.copy-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        track('bank_or_link_copy', { copied_item: btn.dataset.copyValue || '' });
      });
    });

    document.querySelectorAll('a[href$=".pdf"]').forEach(function (el) {
      el.addEventListener('click', function () {
        track('newsletter_pdf_download', { file: el.getAttribute('href') });
      });
    });

    document.querySelectorAll('.lang-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        track('language_switch', { language: btn.dataset.lang });
      });
    });

    document.getElementById('donate-confirm-form')?.addEventListener('submit', function () {
      track('donation_confirmation_submit', {
        program: document.getElementById('cf-program')?.value || 'general',
        method: document.getElementById('cf-method')?.value || '',
        currency: document.getElementById('cf-currency')?.value || 'ETB',
        amount: document.getElementById('cf-amount')?.value || ''
      });
    });

    document.getElementById('newsletter-form')?.addEventListener('submit', function () {
      track('newsletter_subscribe', { page_path: window.location.pathname });
    });

    document.getElementById('contact-form')?.addEventListener('submit', function () {
      track('contact_form_submit', {
        topic: document.getElementById('c-topic')?.value || 'general'
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadGA4(WKF_GA4_ID);
    bindConversionEvents();
  });

  window.WKF_ANALYTICS = { track: track };
})();
