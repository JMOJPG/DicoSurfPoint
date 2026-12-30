/* Optional website measurement. No Google scripts before affirmative consent. */
(() => {
  'use strict';
  const GA = 'G-07BPSMTWS0';
  const ADS = 'AW-17982454455';
  const KEY = 'dico_measurement_v1';
  const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
  const ja = document.documentElement.lang.toLowerCase().startsWith('ja');
  const copy = ja ? {
    title: 'サイトの利用状況の計測',
    body: 'サイトの改善と広告の効果測定のため、同意いただいた場合にのみ Google Analytics と Google 広告の計測用 Cookie を使用します。拒否しても閲覧やご予約に影響はありません。広告のパーソナライズは使用しません。',
    analytics: 'アクセス解析', ads: '広告の効果測定',
    allow: 'すべて許可', reject: 'すべて拒否', save: '選択を保存',
    settings: '計測・Cookie の設定', policy: 'Google のデータ利用について'
  } : {
    title: 'Optional website measurement',
    body: 'With your permission, we use Google Analytics and Google Ads measurement cookies to understand site usage and measure our ads. Declining will not affect browsing or booking. We do not enable ad personalisation.',
    analytics: 'Website analytics', ads: 'Ad performance measurement',
    allow: 'Allow all', reject: 'Reject all', save: 'Save choices',
    settings: 'Measurement & cookie settings', policy: 'How Google uses data'
  };
  const denied = { analytics: false, ads: false };
  let choice = readChoice(), active = false;
  let panel, analyticsBox, adsBox, settings;
  function readChoice() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      if (value && typeof value.analytics === 'boolean' &&
          typeof value.ads === 'boolean' && Number.isFinite(value.at) &&
          Date.now() >= value.at && Date.now() - value.at < MAX_AGE) return value;
    } catch (_) {}
    return null;
  }
  function storeChoice(value) {
    try {
      localStorage.setItem(KEY, JSON.stringify({...value, at: Date.now()}));
      return true;
    } catch (_) { return false; }
  }
  function consent(value) {
    return {
      analytics_storage: value.analytics ? 'granted' : 'denied',
      ad_storage: value.ads ? 'granted' : 'denied',
      ad_user_data: value.ads ? 'granted' : 'denied',
      ad_personalization: 'denied'
    };
  }
  function start() {
    if (active || !choice || (!choice.analytics && !choice.ads)) return;
    active = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', consent(denied));
    window.gtag('consent', 'update', consent(choice));
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('set', 'allow_ad_personalization_signals', false);
    window.gtag('set', 'allow_google_signals', false);
    window.gtag('js', new Date());
    if (choice.analytics) window.gtag('config', GA);
    if (choice.ads) window.gtag('config', ADS);
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + (choice.analytics ? GA : ADS);
    document.head.appendChild(tag);
  }
  function setChoice(value) {
    const changed = !choice || choice.analytics !== value.analytics || choice.ads !== value.ads;
    choice = value;
    storeChoice(value);
    panel.hidden = true;
    settings.setAttribute('aria-expanded', 'false');
    if (active && changed) {
      // Stop on this page immediately; reload to remove previously loaded tags.
      window.gtag('consent', 'update', consent(value));
      window.location.reload();
    } else {
      start();
    }
  }
  function track(source) {
    if (active && choice && choice.analytics && typeof window.gtag === 'function') {
      // Do not pass booking dates, guest counts, message text or contact details.
      window.gtag('event', 'whatsapp_enquiry_click', {
        send_to: GA,
        enquiry_source: source === 'booking_form' ? 'booking_form' : 'whatsapp_link',
        site_language: ja ? 'ja' : 'en'
      });
    }
  }
  // Called only after the existing booking form's validation succeeds.
  // Measurement must never interrupt the enquiry flow.
  window.dicoTrackWhatsAppEnquiry = function () {
    try { track('booking_form'); } catch (_) {}
  };
  document.addEventListener('click', event => {
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link) return;
    try {
      const url = new URL(link.href);
      if (url.protocol === 'https:' && url.hostname === 'wa.me') track('whatsapp_link');
    } catch (_) {}
  }, true);
  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.addEventListener('click', action);
    return el;
  }
  function checkbox(label, id) {
    const row = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    row.append(input, document.createTextNode(label));
    return {row, input};
  }
  function build() {
    panel = document.createElement('aside');
    panel.id = 'dico-measurement-panel';
    panel.setAttribute('aria-labelledby', 'dico-measurement-title');
    panel.hidden = !!choice;
    const title = document.createElement('h2');
    title.id = 'dico-measurement-title';
    title.textContent = copy.title;
    const body = document.createElement('p');
    body.textContent = copy.body;
    const policy = document.createElement('a');
    policy.href = 'https://policies.google.com/technologies/partner-sites' + (ja ? '?hl=ja' : '?hl=en');
    policy.target = '_blank';
    policy.rel = 'noopener noreferrer';
    policy.textContent = copy.policy;
    const options = document.createElement('div');
    options.className = 'dico-measurement-options';
    const a = checkbox(copy.analytics, 'dico-analytics-choice');
    const b = checkbox(copy.ads, 'dico-ads-choice');
    analyticsBox = a.input;
    adsBox = b.input;
    options.append(a.row, b.row);
    const actions = document.createElement('div');
    actions.className = 'dico-measurement-actions';
    actions.append(
      button(copy.reject, () => setChoice({...denied})),
      button(copy.save, () => setChoice({analytics: analyticsBox.checked, ads: adsBox.checked})),
      button(copy.allow, () => setChoice({analytics: true, ads: true}))
    );
    panel.append(title, body, policy, options, actions);
    settings = button(copy.settings, () => {
      analyticsBox.checked = !!choice?.analytics;
      adsBox.checked = !!choice?.ads;
      panel.hidden = false;
      settings.setAttribute('aria-expanded', 'true');
      analyticsBox.focus();
    });
    settings.className = 'dico-measurement-settings';
    settings.setAttribute('aria-controls', panel.id);
    settings.setAttribute('aria-expanded', String(!choice));
    const footer = document.querySelector('footer') || document.body;
    const row = document.createElement('div');
    row.className = 'dico-measurement-settings-row';
    row.appendChild(settings);
    footer.appendChild(row);
    document.body.appendChild(panel);
  }
  build();
  start();
})();
