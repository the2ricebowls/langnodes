importScripts('runtime-api-response.js', 'socket.io.min.js');

const DEFAULT_SERVER_URL = 'http://localhost:4010';
const LABS_URL_FALLBACK = 'https://labs.google/fx/tools/flow';
const CREDITS_API_KEY = 'AIzaSyBtrm0o5ab1c-Ec8ZuLcGt3oJAA5VWt3pY';
const DEFAULT_SETTINGS = {
  autoReload: true,
  reloadIntervalSeconds: 120
};
const DEFAULT_PAYGATE_TIER = 'PAYGATE_TIER_TWO';
const CAPTURED_HEADER_NAMES = new Set([
  'authorization',
  'sec-ch-ua',
  'sec-ch-ua-mobile',
  'sec-ch-ua-platform',
  'x-browser-channel',
  'x-browser-copyright',
  'x-browser-validation',
  'x-browser-year',
  'x-client-data',
  'x-goog-authuser',
  'x-same-domain'
]);
const STORAGE_KEYS = {
  autoReload: 'langflowVeoAutoReload',
  deviceBrowserId: 'langflowVeoDeviceBrowserId',
  deviceName: 'langflowVeoDeviceName',
  deviceOwnerUserId: 'langflowVeoDeviceOwnerUserId',
  devicePairedAt: 'langflowVeoDevicePairedAt',
  browserId: 'langflowVeoBrowserId',
  deviceToken: 'langflowVeoDeviceToken',
  maxConcurrentJobs: 'langflowVeoMaxConcurrentJobs',
  reloadIntervalSeconds: 'langflowVeoReloadIntervalSeconds',
  serverUrl: 'langflowVeoServerUrl'
};

let socket = null;
let socketServerUrl = null;
let socketDeviceToken = null;
let latestHeaders = {};
const capturedStateByTabId = new Map();
const paygateTierByAccountKey = new Map();

chrome.webRequest.onBeforeSendHeaders.addListener(
  storeCapturedHeaders,
  { urls: ['https://aisandbox-pa.googleapis.com/*'] },
  ['requestHeaders', 'extraHeaders']
);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'GET_SETTINGS') {
    getSettings().then(sendResponse);
    return true;
  }

  if (message?.type === 'SAVE_SETTINGS') {
    saveSettings(message.settings || {}).then(async () => {
      await createReloadAlarm();
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message?.type === 'RELOAD_NOW') {
    reloadRuntimeTabs({ ignoreAutoReload: true }).then(sendResponse);
    return true;
  }

  if (message?.type === 'GET_RUNTIME_STATUS') {
    getRuntimeStatus().then(sendResponse);
    return true;
  }

  if (message?.type === 'CLEAR_RUNTIME_DEVICE') {
    clearRuntimeDevice().then(sendResponse);
    return true;
  }

  if (message?.type === 'runtime-connect') {
    connectRuntime().then(sendResponse);
    return true;
  }

  if (message?.type === 'runtime-pair') {
    exchangePairingCode(message.payload).then(sendResponse);
    return true;
  }

  if (message?.type === 'runtime-snapshot') {
    publishSnapshot(message.payload, sender.tab).then(sendResponse);
    return true;
  }

  return false;
});

async function connectRuntime() {
  const settings = await chrome.storage.local.get([STORAGE_KEYS.deviceToken, STORAGE_KEYS.serverUrl]);
  const deviceToken = settings[STORAGE_KEYS.deviceToken];
  const serverUrl = settings[STORAGE_KEYS.serverUrl] || DEFAULT_SERVER_URL;

  if (!deviceToken) {
    return { ok: false, errorCode: 'DEVICE_TOKEN_REQUIRED' };
  }

  if (socket && socketServerUrl === serverUrl && socketDeviceToken === deviceToken) {
    return { ok: true, connected: Boolean(socket.connected) };
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(serverUrl, {
    auth: { deviceToken },
    transports: ['websocket']
  });
  socketServerUrl = serverUrl;
  socketDeviceToken = deviceToken;

  socket.on('connect', async () => {
    const currentBrowserId = await browserId();
    socket.emit('client:ready', {
      browserId: currentBrowserId,
      extensionVersion: chrome.runtime.getManifest().version
    });
  });

  socket.on('server:request-captcha', async (payload, ack) => {
    try {
      const captchaToken = await requestCaptchaToken(payload);
      ack({ captchaToken });
    } catch (error) {
      ack({ errorCode: 'TOKEN_ACQUISITION_FAILED', message: String(error?.message || error) });
    }
  });

  socket.on('server:reload-page', async () => {
    const tabs = await chrome.tabs.query({ url: 'https://labs.google/*' });
    await Promise.all(tabs.map((tab) => tab.id ? chrome.tabs.reload(tab.id) : Promise.resolve()));
  });

  return { ok: true, connected: true };
}

async function ensureRuntimeConnection() {
  const values = await chrome.storage.local.get([STORAGE_KEYS.deviceToken]);
  if (!values[STORAGE_KEYS.deviceToken]) {
    return { ok: false, errorCode: 'DEVICE_TOKEN_REQUIRED' };
  }

  return connectRuntime();
}

async function bootRuntime() {
  await createReloadAlarm();
  await ensureRuntimeConnection();
}

async function getSettings() {
  const values = await chrome.storage.local.get([
    STORAGE_KEYS.autoReload,
    STORAGE_KEYS.maxConcurrentJobs,
    STORAGE_KEYS.reloadIntervalSeconds,
    STORAGE_KEYS.serverUrl
  ]);
  return {
    autoReload: values[STORAGE_KEYS.autoReload] ?? DEFAULT_SETTINGS.autoReload,
    maxConcurrentJobs: clampCapacity(values[STORAGE_KEYS.maxConcurrentJobs] || 4),
    reloadIntervalSeconds: clampReloadInterval(values[STORAGE_KEYS.reloadIntervalSeconds] || DEFAULT_SETTINGS.reloadIntervalSeconds),
    serverUrl: values[STORAGE_KEYS.serverUrl] || DEFAULT_SERVER_URL
  };
}

async function saveSettings(settings = {}) {
  const normalized = {
    [STORAGE_KEYS.autoReload]: settings.autoReload !== false,
    [STORAGE_KEYS.maxConcurrentJobs]: clampCapacity(settings.maxConcurrentJobs || 4),
    [STORAGE_KEYS.reloadIntervalSeconds]: clampReloadInterval(settings.reloadIntervalSeconds || DEFAULT_SETTINGS.reloadIntervalSeconds),
    [STORAGE_KEYS.serverUrl]: String(settings.serverUrl || DEFAULT_SERVER_URL).trim() || DEFAULT_SERVER_URL
  };
  await chrome.storage.local.set(normalized);
  return getSettings();
}

async function createReloadAlarm() {
  const settings = await getSettings();
  await chrome.alarms.clear('autoReload');
  if (!settings.autoReload || settings.reloadIntervalSeconds <= 0) {
    return;
  }

  await chrome.alarms.create('autoReload', {
    periodInMinutes: Math.max(settings.reloadIntervalSeconds / 60, 0.5)
  });
}

async function reloadRuntimeTabs(input = {}) {
  const settings = await getSettings();
  if (!input.ignoreAutoReload && !settings.autoReload) {
    return { ok: true, reloaded: 0, skipped: true };
  }

  const tabs = await chrome.tabs.query({ url: 'https://labs.google/*' });
  let reloaded = 0;
  for (const tab of tabs) {
    if (!tab.id) {
      continue;
    }
    await chrome.tabs.reload(tab.id);
    reloaded += 1;
  }

  return { ok: true, reloaded };
}

async function getRuntimeStatus() {
  const values = await chrome.storage.local.get([
    STORAGE_KEYS.deviceBrowserId,
    STORAGE_KEYS.deviceName,
    STORAGE_KEYS.deviceOwnerUserId,
    STORAGE_KEYS.devicePairedAt,
    STORAGE_KEYS.deviceToken,
    STORAGE_KEYS.serverUrl
  ]);

  return {
    paired: Boolean(values[STORAGE_KEYS.deviceToken]),
    connected: Boolean(socket?.connected),
    browserId: values[STORAGE_KEYS.deviceBrowserId] || null,
    deviceName: values[STORAGE_KEYS.deviceName] || null,
    ownerUserId: values[STORAGE_KEYS.deviceOwnerUserId] || null,
    pairedAt: values[STORAGE_KEYS.devicePairedAt] || null,
    serverUrl: values[STORAGE_KEYS.serverUrl] || DEFAULT_SERVER_URL
  };
}

async function clearRuntimeDevice() {
  if (socket) {
    socket.disconnect();
    socket = null;
    socketServerUrl = null;
    socketDeviceToken = null;
  }
  await chrome.storage.local.remove([
    STORAGE_KEYS.deviceBrowserId,
    STORAGE_KEYS.deviceName,
    STORAGE_KEYS.deviceOwnerUserId,
    STORAGE_KEYS.devicePairedAt,
    STORAGE_KEYS.deviceToken
  ]);
  return { ok: true, status: await getRuntimeStatus() };
}

async function exchangePairingCode(input) {
  const serverUrl = input.serverUrl || DEFAULT_SERVER_URL;
  await chrome.storage.local.set({ [STORAGE_KEYS.serverUrl]: serverUrl });
  const currentBrowserId = await browserId();

  const response = await fetch(`${serverUrl.replace(/\/+$/, '')}/v1/runtime/pairing-codes/exchange`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      pairingCode: input.pairingCode,
      browserId: currentBrowserId,
      extensionVersion: chrome.runtime.getManifest().version
    })
  });
  const body = await response.json();
  if (!response.ok) {
    return {
      ok: false,
      errorCode: LangflowVeoRuntimeApiResponse.error(body, 'PAIRING_FAILED')
    };
  }

  const exchange = LangflowVeoRuntimeApiResponse.unwrap(body);
  const device = exchange.device || {};
  if (socket) {
    socket.disconnect();
    socket = null;
    socketServerUrl = null;
    socketDeviceToken = null;
  }
  await chrome.storage.local.set({
    [STORAGE_KEYS.deviceBrowserId]: device.browserId || currentBrowserId,
    [STORAGE_KEYS.deviceName]: device.deviceName || null,
    [STORAGE_KEYS.deviceOwnerUserId]: device.ownerUserId || null,
    [STORAGE_KEYS.devicePairedAt]: new Date().toISOString(),
    [STORAGE_KEYS.deviceToken]: exchange.deviceToken
  });
  const connected = await connectRuntime();
  return { ok: true, connected: connected.connected === true, device, status: await getRuntimeStatus() };
}

async function publishSnapshot(payload, tab) {
  const connected = await connectRuntime();
  if (!connected.ok || !socket?.connected) {
    return { ok: false, errorCode: connected.errorCode || 'SOCKET_NOT_CONNECTED' };
  }
  const settings = await getSettings();
  const maxConcurrentJobs = Number(settings.maxConcurrentJobs || 4);
  const currentBrowserId = await browserId();
  const headers = capturedHeadersForTab(tab?.id);
  const accessToken = String(payload?.accessToken || '').trim()
    || String(headers.authorization || '').replace(/^Bearer\s+/i, '');
  const pageUrl = tab?.url || payload?.pageUrl || LABS_URL_FALLBACK;
  const accountKey = paygateAccountKey(payload, currentBrowserId);
  const userPaygateTier = await resolvePaygateTier(accessToken, accountKey);

  const snapshot = {
    runtimeSourceKey: currentBrowserId,
    browserId: currentBrowserId,
    tabId: String(tab?.id || ''),
    loggedInEmail: payload?.loggedInEmail || null,
    pageUrl,
    cookieValue: await readGoogleCookie(pageUrl),
    accessToken,
    headers,
    userPaygateTier,
    maxConcurrentJobs: Number.isInteger(maxConcurrentJobs) && maxConcurrentJobs > 0
      ? Math.min(maxConcurrentJobs, 4)
      : 4,
    userAgent: payload?.userAgent || navigator.userAgent,
    snapshotAt: new Date().toISOString()
  };

  socket.emit('client:runtime-snapshot', snapshot);
  return { ok: true };
}

function storeCapturedHeaders(details) {
  const captured = {};
  for (const header of details.requestHeaders || []) {
    const name = header.name?.toLowerCase();
    if (name && CAPTURED_HEADER_NAMES.has(name) && header.value) {
      captured[name] = header.value;
    }
  }

  if (Object.keys(captured).length === 0) {
    return;
  }

  latestHeaders = { ...latestHeaders, ...captured };
  if (typeof details.tabId !== 'number' || details.tabId < 0) {
    return;
  }

  const tabState = capturedStateForTab(details.tabId);
  tabState.headers = { ...tabState.headers, ...captured };
  tabState.headersCapturedAt = new Date().toISOString();
  const sourceUrl = details.initiator || details.documentUrl;
  if (sourceUrl?.startsWith('https://labs.google/')) {
    tabState.pageUrl = sourceUrl;
  }
}

function capturedStateForTab(tabId) {
  if (!capturedStateByTabId.has(tabId)) {
    capturedStateByTabId.set(tabId, {
      headers: {},
      headersCapturedAt: null,
      pageUrl: null
    });
  }
  return capturedStateByTabId.get(tabId);
}

function capturedHeadersForTab(tabId) {
  if (typeof tabId !== 'number') {
    return latestHeaders;
  }
  const tabState = capturedStateByTabId.get(tabId);
  return Object.keys(tabState?.headers || {}).length > 0 ? tabState.headers : latestHeaders;
}

async function readGoogleCookie(pageUrl) {
  const targetUrl = pageUrl?.startsWith('https://labs.google/') ? pageUrl : LABS_URL_FALLBACK;
  const cookies = await chrome.cookies.getAll({ url: targetUrl });
  return cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join('; ');
}

chrome.tabs.onRemoved.addListener((tabId) => {
  capturedStateByTabId.delete(tabId);
});

async function requestCaptchaToken(payload = {}) {
  const tabs = await chrome.tabs.query({ url: 'https://labs.google/*' });
  const activeTab = tabs[0];
  if (!activeTab?.id) {
    throw new Error('Flow tab is not open');
  }

  const response = await chrome.tabs.sendMessage(activeTab.id, {
    type: 'request-captcha-token',
    action: captchaActionForOperation(payload.operationCode)
  });
  if (!response?.captchaToken) {
    throw new Error(response?.errorCode || 'CAPTCHA_TOKEN_NOT_RETURNED');
  }

  return response.captchaToken;
}

function captchaActionForOperation(operationCode) {
  switch (operationCode) {
    case 'IMAGE_TEXT_TO_IMAGE':
      return 'IMAGE_GENERATION';
    case 'VIDEO_IMAGE_TO_VIDEO':
    case 'VIDEO_TEXT_TO_VIDEO':
      return 'VIDEO_GENERATION';
    default:
      return 'VIDEO_GENERATION';
  }
}

async function browserId() {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.browserId]);
  if (stored[STORAGE_KEYS.browserId]) {
    return stored[STORAGE_KEYS.browserId];
  }

  const generated = `chrome-${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`}`;
  await chrome.storage.local.set({ [STORAGE_KEYS.browserId]: generated });
  return generated;
}

function clampCapacity(rawValue) {
  return Math.max(1, Math.min(4, Number(rawValue || 4)));
}

function clampReloadInterval(rawValue) {
  return Math.max(30, Math.min(600, Number(rawValue || DEFAULT_SETTINGS.reloadIntervalSeconds)));
}

async function resolvePaygateTier(accessToken, accountKey) {
  if (paygateTierByAccountKey.has(accountKey)) {
    return paygateTierByAccountKey.get(accountKey);
  }
  if (!accessToken) {
    return DEFAULT_PAYGATE_TIER;
  }

  const credits = await fetchCredits(accessToken).catch(() => null);
  const tier = normalizePaygateTier(credits?.userPaygateTier);
  paygateTierByAccountKey.set(accountKey, tier);
  return tier;
}

async function fetchCredits(accessToken) {
  const response = await fetch(`https://aisandbox-pa.googleapis.com/v1/credits?key=${CREDITS_API_KEY}`, {
    method: 'GET',
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    return null;
  }

  return response.json();
}

function paygateAccountKey(payload, fallbackKey) {
  const email = typeof payload?.loggedInEmail === 'string' ? payload.loggedInEmail.trim().toLowerCase() : '';
  return email || fallbackKey;
}

function normalizePaygateTier(rawValue) {
  if (typeof rawValue !== 'string') {
    return DEFAULT_PAYGATE_TIER;
  }

  const normalized = rawValue.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (!normalized) {
    return DEFAULT_PAYGATE_TIER;
  }

  return normalized.startsWith('PAYGATE_TIER_') ? normalized : `PAYGATE_${normalized}`;
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'autoReload') {
    reloadRuntimeTabs().catch(() => null);
  }
});

chrome.runtime.onInstalled.addListener(() => {
  bootRuntime().catch(() => null);
});

chrome.runtime.onStartup.addListener(() => {
  ensureRuntimeConnection().catch(() => null);
});

bootRuntime().catch(() => null);
