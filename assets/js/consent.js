/**
 * Noahide Community, Inc. — Cookie & Embedded Media Consent Manager
 * Compliant with Republic Act No. 10173 (Philippine Data Privacy Act of 2012)
 * Storage key: noahide_cookie_consent_v1 (localStorage only; zero tracking cookies)
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'noahide_cookie_consent_v1';
  let currentPrefs = null;
  let lastFocusedTrigger = null;

  function readStoredPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.version === 1) {
        return {
          version: 1,
          essential: true,
          media: Boolean(parsed.media),
          analytics: Boolean(parsed.analytics),
          updatedAt: parsed.updatedAt || new Date().toISOString()
        };
      }
    } catch (_) {
      // Fallback safely if localStorage is blocked
    }
    return null;
  }

  function savePrefs(mediaAllowed, analyticsAllowed) {
    currentPrefs = {
      version: 1,
      essential: true,
      media: Boolean(mediaAllowed),
      analytics: Boolean(analyticsAllowed),
      updatedAt: new Date().toISOString()
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(currentPrefs));
    } catch (_) {
      // Ignore storage quota / private mode errors gracefully
    }
    applyMediaGateState();
    hideBanner();
    syncModalControls();
  }

  function isMediaAllowed() {
    return Boolean(currentPrefs && currentPrefs.media === true);
  }

  /* --------------------------------------------------------------------------
     YouTube Lite-Embed Gating
     -------------------------------------------------------------------------- */
  function buildGateOverlay(ytEl) {
    if (ytEl.querySelector('.yt-consent-gate')) return;

    const gate = document.createElement('div');
    gate.className = 'yt-consent-gate';
    gate.setAttribute('role', 'region');
    gate.setAttribute('aria-label', 'YouTube embed consent required');

    const titleText = ytEl.getAttribute('title') || 'YouTube Video';

    gate.innerHTML =
      '<div class="yt-consent-gate-inner">' +
        '<div class="yt-consent-badge">' +
          '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
          '<span>YouTube Embeds Paused</span>' +
        '</div>' +
        '<p class="yt-consent-title"></p>' +
        '<button type="button" class="yt-consent-enable-btn">Enable YouTube Embeds to watch</button>' +
        '<button type="button" class="yt-consent-prefs-link">Manage Preferences</button>' +
      '</div>';

    const titleEl = gate.querySelector('.yt-consent-title');
    if (titleEl) titleEl.textContent = titleText;

    // Prevent clicks on the gate from bubbling to lite-youtube
    gate.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    const enableBtn = gate.querySelector('.yt-consent-enable-btn');
    if (enableBtn) {
      enableBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const analyticsVal = currentPrefs ? currentPrefs.analytics : false;
        savePrefs(true, analyticsVal);
        // Immediately start playback of the video the user chose to watch
        if (typeof ytEl.activate === 'function') {
          ytEl.activate();
        }
      });
    }

    const prefsLink = gate.querySelector('.yt-consent-prefs-link');
    if (prefsLink) {
      prefsLink.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openModal(prefsLink);
      });
    }

    ytEl.appendChild(gate);
  }

  function applyMediaGateState() {
    const allowed = isMediaAllowed();
    const players = Array.from(document.querySelectorAll('lite-youtube'));

    players.forEach(function (ytEl) {
      if (allowed) {
        ytEl.classList.remove('yt-consent-gated');
        const existingGate = ytEl.querySelector('.yt-consent-gate');
        if (existingGate) existingGate.remove();
      } else {
        // Tear down any previously activated YouTube iframe if user revokes consent
        if (ytEl.classList.contains('lyt-activated')) {
          ytEl.classList.remove('lyt-activated');
          ytEl.querySelectorAll('iframe, div:not(.yt-consent-gate)').forEach(function (node) {
            node.remove();
          });
        }
        ytEl.classList.add('yt-consent-gated');
        buildGateOverlay(ytEl);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Non-Blocking Bottom Banner & Accessible Preferences Modal
     -------------------------------------------------------------------------- */
  function injectConsentUI() {
    if (document.getElementById('nc-consent-banner')) return;

    // 1. Sleek Non-Blocking Bottom Banner
    const banner = document.createElement('div');
    banner.id = 'nc-consent-banner';
    banner.className = 'nc-consent-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie and Privacy Preferences');
    banner.hidden = true;

    banner.innerHTML =
      '<div class="nc-consent-banner-inner">' +
        '<div class="nc-consent-copy">' +
          '<p class="nc-consent-heading">Your Privacy &amp; Embedded Media</p>' +
          '<p class="nc-consent-text">' +
            'This site uses no analytics or tracking cookies. We use local browser storage to save your preference and only load YouTube embeds with your permission. ' +
            '<a href="privacy.html" class="nc-consent-link">Privacy &amp; Terms</a>' +
          '</p>' +
        '</div>' +
        '<div class="nc-consent-actions">' +
          '<button type="button" id="nc-banner-manage" class="nc-btn-link">Manage Preferences</button>' +
          '<button type="button" id="nc-banner-essential" class="nc-btn-outline">Essential Only</button>' +
          '<button type="button" id="nc-banner-accept" class="nc-btn-primary">Accept All</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(banner);

    // 2. Interactive Preferences Modal
    const modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'nc-consent-modal-backdrop';
    modalBackdrop.className = 'nc-modal-backdrop';
    modalBackdrop.hidden = true;

    modalBackdrop.innerHTML =
      '<div id="nc-consent-modal" class="nc-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="nc-modal-title">' +
        '<div class="nc-modal-header">' +
          '<div>' +
            '<span class="nc-modal-kicker">RA 10173 · Privacy Controls</span>' +
            '<h2 id="nc-modal-title" class="nc-modal-title">Cookie &amp; Media Preferences</h2>' +
          '</div>' +
          '<button type="button" id="nc-modal-close" class="nc-modal-close" aria-label="Close cookie preferences">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
          '</button>' +
        '</div>' +
        '<p class="nc-modal-intro">' +
          'Choose how third-party services load while you browse Noahide Community, Inc. Your settings are saved locally in your browser. Read our ' +
          '<a href="privacy.html" class="nc-consent-link">Privacy Policy &amp; Terms</a>.' +
        '</p>' +
        '<div class="nc-modal-list">' +
          /* Essential Storage (Locked ON) */
          '<div class="nc-pref-row">' +
            '<div class="nc-pref-info">' +
              '<div class="nc-pref-title-row">' +
                '<span class="nc-pref-title">Essential Storage</span>' +
                '<span class="nc-pref-badge">Always Active</span>' +
              '</div>' +
              '<p class="nc-pref-desc">Stores your consent choices in browser <code>localStorage</code> so we respect your privacy across pages. No tracking cookies are set.</p>' +
            '</div>' +
            '<label class="nc-switch nc-switch-locked" aria-label="Essential Storage always active">' +
              '<input type="checkbox" checked disabled>' +
              '<span class="nc-switch-slider"></span>' +
            '</label>' +
          '</div>' +

          /* Embedded Media (YouTube) */
          '<div class="nc-pref-row">' +
            '<div class="nc-pref-info">' +
              '<div class="nc-pref-title-row">' +
                '<label for="nc-toggle-media" class="nc-pref-title">Embedded Media (YouTube)</label>' +
              '</div>' +
              '<p class="nc-pref-desc">Allows privacy-enhanced YouTube players (<code>youtube-nocookie.com</code>) on Teachings, Home, and Kids pages. When off, videos remain paused behind a click-to-enable gate.</p>' +
            '</div>' +
            '<label class="nc-switch">' +
              '<input type="checkbox" id="nc-toggle-media" role="switch" aria-checked="false">' +
              '<span class="nc-switch-slider"></span>' +
            '</label>' +
          '</div>' +

          /* Analytics (OFF by default, currently unused) */
          '<div class="nc-pref-row">' +
            '<div class="nc-pref-info">' +
              '<div class="nc-pref-title-row">' +
                '<label for="nc-toggle-analytics" class="nc-pref-title">Analytics</label>' +
                '<span class="nc-pref-badge nc-pref-badge-muted">Currently Unused</span>' +
              '</div>' +
              '<p class="nc-pref-desc">This website currently runs zero analytics scripts or tracking pixels. Kept off by default for transparency.</p>' +
            '</div>' +
            '<label class="nc-switch">' +
              '<input type="checkbox" id="nc-toggle-analytics" role="switch" aria-checked="false">' +
              '<span class="nc-switch-slider"></span>' +
            '</label>' +
          '</div>' +
        '</div>' +
        '<div class="nc-modal-footer">' +
          '<button type="button" id="nc-modal-essential" class="nc-btn-outline">Essential Only</button>' +
          '<div class="nc-modal-footer-right">' +
            '<button type="button" id="nc-modal-save" class="nc-btn-outline">Save Preferences</button>' +
            '<button type="button" id="nc-modal-accept" class="nc-btn-primary">Accept All</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modalBackdrop);

    // Wire Banner Actions
    document.getElementById('nc-banner-accept').addEventListener('click', function () {
      savePrefs(true, true);
    });
    document.getElementById('nc-banner-essential').addEventListener('click', function () {
      savePrefs(false, false);
    });
    document.getElementById('nc-banner-manage').addEventListener('click', function (e) {
      openModal(e.currentTarget);
    });

    // Wire Modal Actions
    const mediaInput = document.getElementById('nc-toggle-media');
    const analyticsInput = document.getElementById('nc-toggle-analytics');

    mediaInput.addEventListener('change', function () {
      mediaInput.setAttribute('aria-checked', String(mediaInput.checked));
    });
    analyticsInput.addEventListener('change', function () {
      analyticsInput.setAttribute('aria-checked', String(analyticsInput.checked));
    });

    document.getElementById('nc-modal-close').addEventListener('click', closeModal);
    document.getElementById('nc-modal-essential').addEventListener('click', function () {
      savePrefs(false, false);
      closeModal();
    });
    document.getElementById('nc-modal-accept').addEventListener('click', function () {
      savePrefs(true, true);
      closeModal();
    });
    document.getElementById('nc-modal-save').addEventListener('click', function () {
      savePrefs(mediaInput.checked, analyticsInput.checked);
      closeModal();
    });

    modalBackdrop.addEventListener('click', function (e) {
      if (e.target === modalBackdrop) {
        closeModal();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modalBackdrop.hidden) {
        closeModal();
      }
    });
  }

  function syncModalControls() {
    const mediaInput = document.getElementById('nc-toggle-media');
    const analyticsInput = document.getElementById('nc-toggle-analytics');
    if (mediaInput) {
      const m = Boolean(currentPrefs && currentPrefs.media);
      mediaInput.checked = m;
      mediaInput.setAttribute('aria-checked', String(m));
    }
    if (analyticsInput) {
      const a = Boolean(currentPrefs && currentPrefs.analytics);
      analyticsInput.checked = a;
      analyticsInput.setAttribute('aria-checked', String(a));
    }
  }

  function showBanner() {
    const banner = document.getElementById('nc-consent-banner');
    if (!banner) return;
    banner.hidden = false;
    requestAnimationFrame(function () {
      banner.classList.add('is-visible');
    });
  }

  function hideBanner() {
    const banner = document.getElementById('nc-consent-banner');
    if (!banner) return;
    banner.classList.remove('is-visible');
    banner.hidden = true;
  }

  function openModal(triggerEl) {
    const backdrop = document.getElementById('nc-consent-modal-backdrop');
    if (!backdrop) return;
    lastFocusedTrigger = triggerEl || document.activeElement;
    syncModalControls();
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () {
      backdrop.classList.add('is-open');
      const closeBtn = document.getElementById('nc-modal-close');
      if (closeBtn) closeBtn.focus();
    });
  }

  function closeModal() {
    const backdrop = document.getElementById('nc-consent-modal-backdrop');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
    }
  }

  function bindGlobalTriggers() {
    document.querySelectorAll('[data-open-cookie-settings]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        openModal(el);
      });
    });
  }

  // Expose minimal API for lite-yt-embed.js & page triggers
  window.NoahideConsent = {
    isMediaAllowed: isMediaAllowed,
    openModal: openModal,
    getPreferences: function () {
      return currentPrefs;
    }
  };

  function initConsent() {
    currentPrefs = readStoredPrefs();
    injectConsentUI();
    bindGlobalTriggers();
    syncModalControls();
    applyMediaGateState();

    if (!currentPrefs) {
      showBanner();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initConsent);
  } else {
    initConsent();
  }
})();
