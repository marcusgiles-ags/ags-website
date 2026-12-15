'use client';
import { useEffect } from 'react';

/**
 * ConsentAnalytics — single source of truth for Google Consent Mode v2 + GTM.
 *
 * GTM container GTM-5J9WTV2X holds the GA4 Google tag (G-4QFYYD1XDF, fires on
 * Initialization) and the GA4 event tags. Page views (including client-side
 * route changes) are handled by GA4 Enhanced Measurement — do NOT add manual
 * GA4 config / page_view calls here or page views will be double counted.
 *
 * Consent defaults are REGION-BASED:
 *  - Opt-in regions (EEA, UK, Switzerland, Vietnam / Decree 13): analytics
 *    and advertising storage denied until the visitor clicks "Accept All".
 *  - All other regions (incl. Australia, New Zealand, Singapore, US): analytics
 *    and advertising storage granted by default (opt-out via the banner), so
 *    GA4 and consent-gated Meta Pixel tags measure Aussie audiences while
 *    honouring an explicit "Decline" click immediately.
 *  - An explicit stored choice ('accepted' / 'declined') always overrides.
 *
 * REGRESSION NOTE (Oct 2026): a worldwide 'analytics_storage: denied' default
 * made GA4 report ~0 users from 13 Oct while GSC still recorded clicks.
 * scripts/pre-flight-check.mjs guards against reintroducing it.
 */

const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-5J9WTV2X';
export const CONSENT_KEY = 'ags_consent';

// ISO 3166-1 alpha-2 codes where analytics require prior opt-in.
const OPT_IN_REGIONS = [
  // EU-27
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE',
  'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  // EEA non-EU + UK + Switzerland
  'IS', 'LI', 'NO', 'GB', 'CH',
  // Vietnam — Decree 13/2023 on Personal Data Protection
  'VN',
];

type ConsentValue = 'granted' | 'denied';

function ensureGtag(): (...args: unknown[]) => void {
  const w = window as any;
  w.dataLayer = w.dataLayer || [];
  if (typeof w.gtag !== 'function') {
    // GTM requires the native `arguments` object, so use a classic function.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer.push(arguments);
    };
  }
  return w.gtag;
}

export function updateConsent(choice: 'accepted' | 'declined') {
  const gtag = ensureGtag();
  const v: ConsentValue = choice === 'accepted' ? 'granted' : 'denied';
  gtag('consent', 'update', {
    analytics_storage: v,
    ad_storage: v,
    ad_user_data: v,
    ad_personalization: v,
  });
}

export default function ConsentAnalytics() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Never send localhost or Vercel preview/staging sessions into production GA4.
    const host = window.location.hostname;
    if (host !== 'www.asiagolfspecialists.com' && host !== 'asiagolfspecialists.com') return;
    const w = window as any;
    if (w.__agsAnalyticsInit) return;
    w.__agsAnalyticsInit = true;

    const gtag = ensureGtag();

    // 1. Consent Mode v2 defaults — must be queued BEFORE gtm.js loads.
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      region: OPT_IN_REGIONS,
      wait_for_update: 500,
    });
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
    });

    // 2. Honour any explicit choice already made on the banner.
    let stored: string | null = null;
    try { stored = localStorage.getItem(CONSENT_KEY); } catch { /* storage blocked */ }
    if (stored === 'accepted' || stored === 'declined') updateConsent(stored);

    // 3. Load GTM (deferred for Core Web Vitals & bot hygiene) with the standard
    //    gtm.js event so "All Pages"/gtm.js triggers in the container can fire.
    //    Skip automated headless browsers & cloud scrapers (e.g. AWS Singapore /
    //    China data-center containers using SwiftShader/llvmpipe) to prevent
    //    0-engagement bot spikes from polluting GA4.
    const detectSoftwareWebGL = (): boolean => {
      try {
        const canvas = document.createElement('canvas');
        const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
        if (!gl) return false;
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (!dbg) return false;
        const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        return /SwiftShader|llvmpipe|Mesa OffScreen|Software Rasterizer/i.test(renderer);
      } catch {
        return false;
      }
    };

    if (typeof navigator !== 'undefined') {
      const ua = navigator.userAgent || '';
      const emptyLangs = Array.isArray(navigator.languages) && navigator.languages.length === 0;
      const isAutomated =
        Boolean((navigator as any).webdriver) ||
        emptyLangs ||
        /HeadlessChrome|PhantomJS|SlimerJS|Puppeteer|Playwright|Lighthouse|GTmetrix|AhrefsBot|SemrushBot|Bytespider|PetalBot|MJ12bot|DotBot|DataForSeoBot|BLEXBot|Googlebot|bingbot|GPTBot|OAI-SearchBot|ClaudeBot|PerplexityBot|Baiduspider|YisouSpider|Sogou|360Spider|curl|wget|python-requests|Go-http-client|Scrapy|axios/i.test(ua) ||
        (window.outerWidth === 0 && window.outerHeight === 0) ||
        detectSoftwareWebGL();
      if (isAutomated) return;
    }

    const pathname = window.location.pathname || '/';
    // Scraper-targeted transactional templates (/packages/* and /quote/*) require
    // genuine trusted human interaction (pointer/touch/scroll/keydown) rather than
    // the 6s passive timer, preventing 0m 00s-0m 07s headless cloud hits in GA4.
    const requireHumanInteraction =
      pathname.startsWith('/packages') || pathname.startsWith('/quote');

    let loaded = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    const events = ['pointerdown', 'scroll', 'touchstart', 'mousemove', 'click', 'keydown'] as const;

    const cleanup = () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      events.forEach((e) => window.removeEventListener(e, onHumanInteraction));
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };

    const loadGTM = () => {
      if (loaded) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loaded = true;
      cleanup();
      w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
      document.head.appendChild(script);
    };

    const onHumanInteraction = (evt?: Event) => {
      if (evt && evt.isTrusted === false) return;
      loadGTM();
    };

    const armPassiveFallback = () => {
      if (requireHumanInteraction) return;
      if (loaded || fallbackTimer) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      // Passive-reader fallback: fires only after 6s on a focused, visible foreground tab
      // (filters out 2-5s non-interactive headless scrapers while still capturing passive readers).
      fallbackTimer = setTimeout(() => {
        fallbackTimer = null;
        if (typeof document !== 'undefined' && document.visibilityState === 'visible' && document.hasFocus()) {
          loadGTM();
        }
      }, 6000);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        armPassiveFallback();
      } else if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    events.forEach((e) => window.addEventListener(e, onHumanInteraction, { passive: true, once: true }));
    document.addEventListener('visibilitychange', onVisibilityChange);
    armPassiveFallback();

    return () => {
      cleanup();
    };
  }, []);

  return null;
}
