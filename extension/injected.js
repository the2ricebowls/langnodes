const MESSAGE_SOURCE = 'langflow-veo-runtime';
const SITE_KEY = '6LdsFiUsAAAAAIjVDZcuLhaHiDn5nnHVXVRQGeMV';
const SESSION_CACHE_MS = 120_000;

let cachedSession = null;
let cachedSessionFetchedAt = 0;

window.addEventListener('message', async (event) => {
  if (event.source !== window || event.data?.source !== MESSAGE_SOURCE) {
    return;
  }

  try {
    if (event.data?.type === 'request-captcha-token') {
      const captchaToken = await resolveCaptchaToken(event.data.action || 'video_generate');
      postRuntimeMessage('captcha-token', event.data.requestId, { captchaToken });
      return;
    }

    if (event.data?.type === 'request-page-session') {
      postRuntimeMessage('page-session', event.data.requestId, await fetchAuthSession());
    }
  } catch (error) {
    const errorType = event.data?.type === 'request-page-session' ? 'page-session-error' : 'captcha-token-error';
    postRuntimeMessage(errorType, event.data.requestId, {
      errorCode: String(error?.message || error)
    });
  }
});

function postRuntimeMessage(type, requestId, payload) {
  window.postMessage({
    source: MESSAGE_SOURCE,
    type,
    requestId,
    ...payload
  }, '*');
}

async function fetchAuthSession() {
  const now = Date.now();
  if (cachedSession?.accessToken && now - cachedSessionFetchedAt < SESSION_CACHE_MS) {
    return cachedSession;
  }

  const response = await fetch('/fx/api/auth/session', {
    method: 'GET',
    credentials: 'include',
    headers: {
      accept: 'application/json'
    },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`TOKEN_ACQUISITION_FAILED:${response.status}`);
  }

  const data = await response.json();
  const accessToken = data?.access_token
    || data?.accessToken
    || data?.token
    || data?.session?.access_token
    || null;
  cachedSession = {
    accessToken,
    loggedInEmail: normalizeEmail(
      data?.email
        || data?.user?.email
        || data?.userData?.email
        || data?.profile?.email
        || null
    ),
    pageUrl: window.location.href,
    userAgent: navigator.userAgent
  };
  cachedSessionFetchedAt = now;
  return cachedSession;
}

function normalizeEmail(email) {
  if (typeof email !== 'string') {
    return null;
  }

  const normalized = email.trim().toLowerCase();
  return normalized || null;
}

async function resolveCaptchaToken(action) {
  if (window.__LANGFLOW_VEO_CAPTCHA_TOKEN__) {
    return String(window.__LANGFLOW_VEO_CAPTCHA_TOKEN__);
  }
  if (window.__SAASSYS_CAPTCHA_TOKEN__) {
    return String(window.__SAASSYS_CAPTCHA_TOKEN__);
  }

  await waitForRecaptcha();

  const siteKey = findRecaptchaSiteKey() || SITE_KEY;
  const token = await window.grecaptcha.enterprise.execute(siteKey, { action });
  if (!token) {
    throw new Error('CAPTCHA_TOKEN_EMPTY');
  }

  return String(token);
}

async function waitForRecaptcha() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (window.grecaptcha?.enterprise?.execute) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error('GRECAPTCHA_ENTERPRISE_NOT_AVAILABLE');
}

function findRecaptchaSiteKey() {
  const scripts = document.querySelectorAll('script[src*="recaptcha"]');
  for (const script of scripts) {
    const match = String(script.src || '').match(/[?&]render=([^&]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1]);
    }
  }

  const badge = document.querySelector('[data-sitekey], .g-recaptcha[data-sitekey]');
  return badge ? badge.getAttribute('data-sitekey') : null;
}
