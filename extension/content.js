const MESSAGE_SOURCE = 'langflow-veo-runtime';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== 'request-captcha-token') {
    return false;
  }

  callInjected('request-captcha-token', {
    action: message.action || 'video_generate'
  }, 'captcha-token', 'captcha-token-error', 30000)
    .then((response) => sendResponse({ captchaToken: response.captchaToken }))
    .catch((error) => sendResponse({ errorCode: String(error?.message || error) }));

  return true;
});

const script = document.createElement('script');
script.src = chrome.runtime.getURL('injected.js');
script.onload = () => script.remove();
(document.head || document.documentElement).appendChild(script);

async function publishSnapshot() {
  const pageSession = await collectPageSession();
  chrome.runtime.sendMessage({
    type: 'runtime-snapshot',
    payload: {
      accessToken: pageSession.accessToken || null,
      loggedInEmail: pageSession.loggedInEmail || document.querySelector('[data-email]')?.getAttribute('data-email') || null,
      pageUrl: pageSession.pageUrl || location.href,
      userAgent: pageSession.userAgent || navigator.userAgent
    }
  });
}

setInterval(publishSnapshot, 10000);
publishSnapshot();

async function collectPageSession() {
  try {
    return await callInjected('request-page-session', {}, 'page-session', 'page-session-error', 15000);
  } catch {
    return {
      accessToken: null,
      loggedInEmail: document.querySelector('[data-email]')?.getAttribute('data-email') || null,
      pageUrl: location.href,
      userAgent: navigator.userAgent
    };
  }
}

function callInjected(requestType, payload, responseType, errorType, timeoutMs) {
  const requestId = `${Date.now()}-${Math.random()}`;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      window.removeEventListener('message', onMessage);
      reject(new Error(`${requestType.toUpperCase()}_TIMEOUT`));
    }, timeoutMs);

    function onMessage(event) {
      if (event.source !== window || event.data?.source !== MESSAGE_SOURCE || event.data?.requestId !== requestId) {
        return;
      }

      if (event.data?.type === errorType) {
        clearTimeout(timeout);
        window.removeEventListener('message', onMessage);
        reject(new Error(event.data.errorCode || `${requestType.toUpperCase()}_ERROR`));
        return;
      }

      if (event.data?.type !== responseType) {
        return;
      }

      clearTimeout(timeout);
      window.removeEventListener('message', onMessage);
      resolve(event.data);
    }

    window.addEventListener('message', onMessage);
    window.postMessage({
      source: MESSAGE_SOURCE,
      type: requestType,
      requestId,
      ...payload
    }, '*');
  });
}
