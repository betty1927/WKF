/* Wendem Kalid Migbare Senay Foundation — Interactive Controller */
(function () {
  'use strict';

  const STORAGE_KEY = 'wkf_lang';
  let currentLang = 'en';
  let activeCategory = 'all';
  let lightboxIndex = -1;
  let lastFocusedTrigger = null;

  function getPrefix() {
    return document.body.dataset.rootPrefix || '';
  }

  function getDict(lang) {
    return (window.WKF_I18N && window.WKF_I18N[lang]) || window.WKF_I18N.en;
  }

  function detectInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    if (urlLang === 'am' || urlLang === 'en') return urlLang;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'am' || saved === 'en') return saved;
    } catch (_) {}
    return 'en';
  }

  function applyLanguage(lang) {
    currentLang = lang === 'am' ? 'am' : 'en';
    document.documentElement.lang = currentLang;
    try {
      localStorage.setItem(STORAGE_KEY, currentLang);
    } catch (_) {}

    const dict = getDict(currentLang);

    // Update toggle buttons
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      const isMatch = btn.dataset.lang === currentLang;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    });

    // Update page title if mapped
    const pageKey = document.body.dataset.pageTitleKey;
    if (pageKey && dict[pageKey]) {
      document.title = dict[pageKey];
    }

    // Update text nodes
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key] !== undefined) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    // Update alt attributes if tagged
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.dataset.i18nAlt;
      if (dict[key] !== undefined) {
        el.setAttribute('alt', dict[key]);
      }
    });

    renderGalleryViews();
    if (lightboxIndex >= 0) {
      updateLightboxContent();
    }
    syncActiveImpactCallout();
  }

  function syncActiveImpactCallout() {
    const calloutText = document.getElementById('don-impact-text');
    const activeTier = document.querySelector('#don-amount-tiers .tier-btn.is-active');
    if (!calloutText || !activeTier) return;
    const key = activeTier.dataset.impactKey;
    const dict = getDict(currentLang);
    if (key && dict[key]) {
      calloutText.textContent = dict[key];
    }
  }

  function initI18n() {
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
    });
    applyLanguage(detectInitialLang());
  }

  /* ------------------------------------------------------------------------
     Mobile Hamburger Menu & Backdrop
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const burger = document.getElementById('nav-burger');
    const drawer = document.getElementById('nav-desktop');
    if (!burger || !drawer) return;

    const backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);

    function closeSubmenus() {
      drawer.querySelectorAll('.nav-item.is-open').forEach((item) => {
        item.classList.remove('is-open');
        item.querySelector('.nav-sub-toggle')?.setAttribute('aria-expanded', 'false');
      });
    }

    function setOpen(open) {
      drawer.classList.toggle('is-open', open);
      burger.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) closeSubmenus();
    }

    burger.addEventListener('click', () => {
      setOpen(!drawer.classList.contains('is-open'));
    });

    backdrop.addEventListener('click', () => {
      setOpen(false);
    });

    // Close drawer when tapping any navigation or CTA link inside it
    drawer.querySelectorAll('a[href]').forEach((link) => {
      link.addEventListener('click', () => {
        if (drawer.classList.contains('is-open')) {
          setOpen(false);
        }
      });
    });

    // Grouped submenu toggles
    drawer.querySelectorAll('.nav-sub-toggle').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const item = btn.closest('.nav-item');
        const wasOpen = item.classList.contains('is-open');
        closeSubmenus();
        if (!wasOpen) {
          item.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 1120 && drawer.classList.contains('is-open')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSubmenus();
        if (drawer.classList.contains('is-open')) {
          setOpen(false);
          burger.focus();
        }
      }
    });

    document.addEventListener('click', (e) => {
      if (!drawer.contains(e.target) && !burger.contains(e.target)) {
        closeSubmenus();
        if (drawer.classList.contains('is-open')) {
          setOpen(false);
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Gallery Grid, Category Filter & Lightbox Modal
     ------------------------------------------------------------------------ */
  function buildGalleryCard(item, prefix) {
    const isAm = currentLang === 'am';
    const title = isAm ? item.amTitle : item.enTitle;
    const desc = isAm ? item.amDesc : item.enDesc;
    const cat = isAm ? item.catAm : item.catEn;
    const alt = isAm ? item.amAlt : item.enAlt;
    const hint = getDict(currentLang).gal_click_hint;

    const card = document.createElement('article');
    card.className = 'card gallery-card';
    card.dataset.category = item.category;

    card.innerHTML = `
      <button type="button" class="gallery-card__trigger" data-gallery-id="${item.id}" aria-label="${escapeHtml(title)}">
        <div class="card__media">
          <img src="${prefix}assets/images/gallery/${item.id}.jpg" alt="${escapeHtml(alt)}" loading="lazy" width="600" height="375">
          <span class="card__badge">${escapeHtml(cat)}</span>
        </div>
        <div class="card__body">
          <span class="card__stat">#${String(item.id).padStart(2, '0')}</span>
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(desc)}</p>
          <div class="card__footer">
            <span style="font-size:0.85rem;font-weight:700;color:var(--green-primary);">${escapeHtml(hint)} &rarr;</span>
          </div>
        </div>
      </button>
    `;

    card.querySelector('.gallery-card__trigger').addEventListener('click', (e) => {
      lastFocusedTrigger = e.currentTarget;
      openLightboxById(item.id);
    });

    return card;
  }

  function renderGalleryViews() {
    const prefix = getPrefix();
    const data = window.WKF_GALLERY || [];

    // Full gallery page
    const fullGrid = document.getElementById('gallery-grid');
    if (fullGrid) {
      fullGrid.innerHTML = '';
      const filtered = activeCategory === 'all'
        ? data
        : data.filter((item) => item.category === activeCategory);
      filtered.forEach((item) => fullGrid.appendChild(buildGalleryCard(item, prefix)));
    }

    // Home preview grid (6 highlights)
    const homePreview = document.getElementById('home-gallery-preview');
    if (homePreview) {
      homePreview.innerHTML = '';
      const featuredIds = [1, 2, 4, 9, 12, 17];
      featuredIds
        .map((id) => data.find((x) => x.id === id))
        .filter(Boolean)
        .forEach((item) => homePreview.appendChild(buildGalleryCard(item, prefix)));
    }
  }

  function getFilteredList() {
    const data = window.WKF_GALLERY || [];
    const fullGrid = document.getElementById('gallery-grid');
    if (fullGrid && activeCategory !== 'all') {
      return data.filter((item) => item.category === activeCategory);
    }
    return data;
  }

  function openLightboxById(id) {
    const list = getFilteredList();
    const idx = list.findIndex((x) => x.id === id);
    if (idx === -1) return;
    lightboxIndex = idx;
    const modal = document.getElementById('gallery-lightbox');
    if (!modal) return;
    updateLightboxContent();
    modal.classList.add('is-open');
    document.body.classList.add('lightbox-open');
    document.body.style.overflow = 'hidden';
    const closeBtn = modal.querySelector('.lightbox__close');
    if (closeBtn) closeBtn.focus();
  }

  function updateLightboxContent() {
    const modal = document.getElementById('gallery-lightbox');
    if (!modal) return;
    const list = getFilteredList();
    const item = list[lightboxIndex];
    if (!item) return;

    const isAm = currentLang === 'am';
    const prefix = getPrefix();
    const img = modal.querySelector('#lb-img');
    const cat = modal.querySelector('#lb-cat');
    const title = modal.querySelector('#lb-title');
    const desc = modal.querySelector('#lb-desc');

    img.src = `${prefix}assets/images/gallery/${item.id}.jpg`;
    img.alt = isAm ? item.amAlt : item.enAlt;
    cat.textContent = `#${String(item.id).padStart(2, '0')} • ${isAm ? item.catAm : item.catEn}`;
    title.textContent = isAm ? item.amTitle : item.enTitle;
    desc.textContent = isAm ? item.amDesc : item.enDesc;
  }

  function closeLightbox() {
    const modal = document.getElementById('gallery-lightbox');
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('lightbox-open');
    document.body.style.overflow = '';
    lightboxIndex = -1;
    if (lastFocusedTrigger) {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  function initGallery() {
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.filter || 'all';
        document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderGalleryViews();
      });
    });

    const modal = document.getElementById('gallery-lightbox');
    if (modal) {
      modal.querySelector('.lightbox__close')?.addEventListener('click', closeLightbox);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeLightbox();
      });
      modal.querySelector('#lb-prev')?.addEventListener('click', () => {
        const list = getFilteredList();
        if (!list.length) return;
        lightboxIndex = (lightboxIndex - 1 + list.length) % list.length;
        updateLightboxContent();
      });
      modal.querySelector('#lb-next')?.addEventListener('click', () => {
        const list = getFilteredList();
        if (!list.length) return;
        lightboxIndex = (lightboxIndex + 1) % list.length;
        updateLightboxContent();
      });
      // Touch swipe navigation inside lightbox on mobile
      const imgWrap = modal.querySelector('.lightbox__img-wrap');
      if (imgWrap) {
        let touchStartX = 0;
        let touchStartY = 0;
        imgWrap.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        imgWrap.addEventListener('touchend', (e) => {
          if (!e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx < 0) modal.querySelector('#lb-next')?.click();
            else modal.querySelector('#lb-prev')?.click();
          }
        }, { passive: true });
      }
      document.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('is-open')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') modal.querySelector('#lb-prev')?.click();
        if (e.key === 'ArrowRight') modal.querySelector('#lb-next')?.click();
      });
    }

    renderGalleryViews();
  }

  /* ------------------------------------------------------------------------
     Before & After Comparison Slider (Range + Direct Pointer Drag)
     ------------------------------------------------------------------------ */
  function initBeforeAfter() {
    const range = document.getElementById('ba-range');
    const afterWrap = document.getElementById('ba-after-wrap');
    const divider = document.getElementById('ba-divider');
    const handle = document.getElementById('ba-handle');
    const box = afterWrap ? afterWrap.closest('.ba-slider-box') : null;
    if (!range || !afterWrap || !divider || !handle) return;

    function sync(val) {
      const pct = Math.max(5, Math.min(95, Number(val)));
      afterWrap.style.clipPath = `inset(0 0 0 ${pct}%)`;
      divider.style.left = `${pct}%`;
      handle.style.left = `${pct}%`;
      range.value = String(Math.round(pct));
    }

    range.addEventListener('input', (e) => sync(e.target.value));

    if (box) {
      let dragging = false;
      const updateFromClientX = (clientX) => {
        const rect = box.getBoundingClientRect();
        if (!rect.width) return;
        const pct = ((clientX - rect.left) / rect.width) * 100;
        sync(pct);
      };
      const startDrag = (e) => {
        dragging = true;
        if (e.pointerId !== undefined) {
          try { box.setPointerCapture(e.pointerId); } catch (_) {}
        }
        updateFromClientX(e.clientX);
      };
      box.addEventListener('pointerdown', startDrag);
      handle.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        startDrag(e);
      });
      box.addEventListener('pointermove', (e) => {
        if (dragging) updateFromClientX(e.clientX);
      });
      box.addEventListener('pointerup', () => { dragging = false; });
      box.addEventListener('pointercancel', () => { dragging = false; });
    }

    sync(range.value);
  }

  /* ------------------------------------------------------------------------
     Forms, Donation Tiers & Clipboard Copy
     ------------------------------------------------------------------------ */
  function initFormsAndDonate() {
    // Program prefill on Donate page (syncs impact selector & confirmation form)
    const progSelect = document.getElementById('don-program');
    const cfProgSelect = document.getElementById('cf-program');
    if (progSelect) {
      const prog = new URLSearchParams(window.location.search).get('program');
      if (prog) {
        const opt = Array.from(progSelect.options).find((o) => o.value === prog);
        if (opt) progSelect.value = prog;
      }
      if (cfProgSelect) {
        cfProgSelect.value = progSelect.value;
        progSelect.addEventListener('change', () => {
          cfProgSelect.value = progSelect.value;
        });
      }
    }

    // Topic prefill on Contact page (?topic=volunteer / partner)
    const topicSelect = document.getElementById('c-topic');
    if (topicSelect) {
      const topic = new URLSearchParams(window.location.search).get('topic');
      if (topic) {
        const opt = Array.from(topicSelect.options).find((o) => o.value === topic);
        if (opt) topicSelect.value = topic;
      }
    }

    // Tier selection buttons (updates impact callout & pre-fills confirmation amount/currency)
    const cfAmount = document.getElementById('cf-amount');
    const cfCurrency = document.getElementById('cf-currency');
    document.querySelectorAll('.tier-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const group = btn.closest('.tier-grid');
        group?.querySelectorAll('.tier-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (btn.dataset.amount) {
          const raw = btn.dataset.amount.trim();
          const numMatch = raw.match(/[\d,]+(?:\.\d+)?/);
          if (cfAmount && numMatch) {
            cfAmount.value = numMatch[0].replace(/,/g, '');
          }
          if (cfCurrency) {
            cfCurrency.value = /usd|\$/i.test(raw) ? 'USD' : 'ETB';
          }
        }
        syncActiveImpactCallout();
      });
    });

    // Copy buttons for Bank of Abyssinia details
    document.querySelectorAll('.copy-btn').forEach((btn) => {
      let resetTimer = null;
      btn.addEventListener('click', async () => {
        const val = btn.dataset.copyValue;
        if (!val) return;
        try {
          await navigator.clipboard.writeText(val);
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = val;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        const dict = getDict(currentLang);
        const origKey = btn.dataset.i18n;
        if (!btn.dataset.origText) {
          btn.dataset.origText = (origKey && dict[origKey]) || btn.textContent;
        }
        const restoreText = (origKey && dict[origKey]) || btn.dataset.origText;
        btn.textContent = dict.don_copied || 'Copied!';
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          btn.textContent = restoreText;
        }, 1800);
      });
    });

    // Honest Transfer Confirmation Form (Formspree-ready + pre-filled mailto fallback)
    const confirmForm = document.getElementById('donate-confirm-form');
    if (confirmForm) {
      const okBox = document.getElementById('confirm-alert-ok');
      const infoBox = document.getElementById('confirm-alert-info');
      const errBox = document.getElementById('confirm-alert-err');
      const mailtoFallbackBtn = document.getElementById('confirm-mailto-btn');
      const errMailtoBtn = document.getElementById('confirm-err-mailto-btn');
      const submitBtn = confirmForm.querySelector('button[type="submit"]');

      function hideAlerts() {
        [okBox, infoBox, errBox].forEach((b) => b?.classList.remove('is-visible'));
      }

      function buildMailtoUrl() {
        const name = document.getElementById('cf-name')?.value.trim() || '';
        const email = document.getElementById('cf-email')?.value.trim() || '';
        const amount = document.getElementById('cf-amount')?.value.trim() || '';
        const currency = document.getElementById('cf-currency')?.value || '';
        const methodEl = document.getElementById('cf-method');
        const method = methodEl ? methodEl.options[methodEl.selectedIndex]?.text || methodEl.value : '';
        const progEl = document.getElementById('cf-program');
        const program = progEl ? progEl.options[progEl.selectedIndex]?.text || progEl.value : '';
        const reference = document.getElementById('cf-ref')?.value.trim() || '';
        const notes = document.getElementById('cf-notes')?.value.trim() || '';

        const subject = encodeURIComponent(`Donation Confirmation — ${amount} ${currency} (${name})`);
        const lines = [
          'Hello Wendem Kalid Migbare Senay Foundation Team,',
          '',
          'I have completed a donation and would like to confirm receipt and request an official receipt:',
          '',
          `Full Name: ${name}`,
          `Email: ${email}`,
          `Amount: ${amount} ${currency}`,
          `Payment Method: ${method}`,
          `Designated Program: ${program}`,
          `Transaction Reference / Receipt #: ${reference}`,
        ];
        if (notes) lines.push(`Notes: ${notes}`);
        lines.push('', 'Thank you.');
        return `mailto:info@wendemkalidfoundation.org?subject=${subject}&body=${encodeURIComponent(lines.join('\n'))}`;
      }

      confirmForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlerts();
        if (!confirmForm.checkValidity()) {
          confirmForm.reportValidity();
          return;
        }

        const actionUrl = confirmForm.getAttribute('action') || '';
        const isPlaceholder = !actionUrl || actionUrl.includes('YOUR-FORM-ID');
        const mailtoUrl = buildMailtoUrl();

        if (isPlaceholder) {
          if (mailtoFallbackBtn) mailtoFallbackBtn.href = mailtoUrl;
          infoBox?.classList.add('is-visible');
          infoBox?.setAttribute('tabindex', '-1');
          infoBox?.focus();
          return;
        }

        const dict = getDict(currentLang);
        const origLabel = submitBtn?.textContent || '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = dict.don_cf_sending || 'Sending confirmation...';
        }

        try {
          const resp = await fetch(actionUrl, {
            method: 'POST',
            body: new FormData(confirmForm),
            headers: { Accept: 'application/json' }
          });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          okBox?.classList.add('is-visible');
          okBox?.setAttribute('tabindex', '-1');
          okBox?.focus();
          confirmForm.reset();
        } catch (_) {
          if (errMailtoBtn) errMailtoBtn.href = mailtoUrl;
          errBox?.classList.add('is-visible');
          errBox?.setAttribute('tabindex', '-1');
          errBox?.focus();
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = origLabel;
          }
        }
      });
    }

    // Standard form submit handlers with accessible feedback
    [
      { formId: 'newsletter-form', alertId: 'newsletter-alert' },
      { formId: 'contact-form', alertId: 'contact-alert' }
    ].forEach(({ formId, alertId }) => {
      const form = document.getElementById(formId);
      const alertBox = document.getElementById(alertId);
      if (!form || !alertBox) return;

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        alertBox.classList.add('is-visible');
        alertBox.setAttribute('tabindex', '-1');
        alertBox.focus();
        form.reset();
      });
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ------------------------------------------------------------------------
     Hero Showcase Carousel, Animated Counters, Endorsements & Scroll Polish
     ------------------------------------------------------------------------ */
  function initHeroCarousel() {
    const slides = Array.from(document.querySelectorAll('.hero__slide'));
    const dots = Array.from(document.querySelectorAll('.hero__dot'));
    if (slides.length < 2) return;

    let current = 0;
    let timer = null;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function go(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === current);
        d.setAttribute('aria-pressed', i === current ? 'true' : 'false');
      });
    }

    function startTimer() {
      if (reduced || timer) return;
      timer = setInterval(() => go(current + 1), 5500);
    }

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        stopTimer();
        go(i);
        startTimer();
      });
    });

    const carousel = document.querySelector('.hero__carousel');
    carousel?.addEventListener('mouseenter', stopTimer);
    carousel?.addEventListener('mouseleave', startTimer);
    startTimer();
  }

  function initCounters() {
    const els = Array.from(document.querySelectorAll('[data-count-target]'));
    if (!els.length) return;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function animateEl(el) {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const target = Number(el.dataset.countTarget || 0);
      const suffix = el.dataset.countSuffix || '';
      if (reduced || !target) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const duration = 1100;
      const start = performance.now();
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;
        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = `${target}${suffix}`;
        }
      }
      requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) {
      els.forEach(animateEl);
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateEl(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });

    els.forEach((el) => io.observe(el));
  }

  function initEndorsements() {
    const slides = Array.from(document.querySelectorAll('.endorse-slide'));
    const tabs = Array.from(document.querySelectorAll('.endorse-tab'));
    if (!slides.length) return;

    function select(idx) {
      slides.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      tabs.forEach((t, i) => {
        t.classList.toggle('is-active', i === idx);
        t.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => select(idx));
    });
  }

  function initScrollPolish() {
    const header = document.querySelector('.site-header');

    // Scroll reveal for cards & sections
    const reveals = Array.from(document.querySelectorAll('.reveal, .section .card, .value-card, .journey-step, .transp-item'));
    if ('IntersectionObserver' in window) {
      const rio = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal', 'is-visible');
            rio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });

      reveals.forEach((el) => {
        el.classList.add('reveal');
        rio.observe(el);
      });
    }

    // Back-to-top floating button
    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'back-to-top';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.innerHTML = '&uarr; <span data-i18n="back_to_top">Top</span>';
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(topBtn);

    const onScroll = () => {
      const y = window.scrollY || 0;
      header?.classList.toggle('is-scrolled', y > 24);
      topBtn.classList.toggle('is-visible', y > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initNewsroomFilter() {
    const btns = Array.from(document.querySelectorAll('.news-filter-btn'));
    const cards = Array.from(document.querySelectorAll('#newsroom-grid [data-news-cat]'));
    if (!btns.length || !cards.length) return;

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.newsFilter || 'all';
        btns.forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        cards.forEach((c) => {
          const show = filter === 'all' || c.dataset.newsCat === filter;
          c.style.display = show ? '' : 'none';
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileNav();
    initHeroCarousel();
    initCounters();
    initEndorsements();
    initScrollPolish();
    initGallery();
    initNewsroomFilter();
    initBeforeAfter();
    initFormsAndDonate();
    initI18n();
  });
})();
