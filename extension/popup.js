const fields = {
  autoReload: document.getElementById('autoReload'),
  disconnect: document.getElementById('disconnect'),
  maxConcurrentJobs: document.getElementById('maxConcurrentJobs'),
  pairingCode: document.getElementById('pairingCode'),
  reloadIntervalSeconds: document.getElementById('reloadIntervalSeconds'),
  runtimeStatus: document.getElementById('runtimeStatus'),
  serverUrl: document.getElementById('serverUrl'),
  status: document.getElementById('status')
};

loadSettings().catch((error) => {
  fields.status.textContent = String(error?.message || error);
});

fields.maxConcurrentJobs.addEventListener('change', async () => {
  const value = clampCapacity(fields.maxConcurrentJobs.value);
  fields.maxConcurrentJobs.value = String(value);
});

fields.reloadIntervalSeconds.addEventListener('change', () => {
  fields.reloadIntervalSeconds.value = String(clampReloadInterval(fields.reloadIntervalSeconds.value));
});

document.getElementById('pair').addEventListener('click', async () => {
  await saveSettings();
  fields.status.textContent = 'Pairing...';
  const result = await chrome.runtime.sendMessage({
    type: 'runtime-pair',
    payload: {
      pairingCode: fields.pairingCode.value.trim(),
      serverUrl: fields.serverUrl.value.trim()
    }
  });
  fields.status.textContent = JSON.stringify(result, null, 2);
  if (result?.ok) {
    fields.pairingCode.value = '';
  }
  await refreshRuntimeStatus();
});

document.getElementById('connect').addEventListener('click', async () => {
  await saveSettings();
  fields.status.textContent = 'Connecting...';
  const result = await chrome.runtime.sendMessage({ type: 'runtime-connect' });
  fields.status.textContent = JSON.stringify(result, null, 2);
  await refreshRuntimeStatus();
});

fields.disconnect.addEventListener('click', async () => {
  fields.status.textContent = 'Disconnecting runtime...';
  const result = await chrome.runtime.sendMessage({ type: 'CLEAR_RUNTIME_DEVICE' });
  fields.status.textContent = JSON.stringify(result, null, 2);
  await refreshRuntimeStatus();
});

document.getElementById('saveReload').addEventListener('click', async () => {
  fields.status.textContent = 'Saving and reloading Labs...';
  await saveSettings();
  const result = await chrome.runtime.sendMessage({ type: 'RELOAD_NOW' });
  fields.status.textContent = JSON.stringify(result, null, 2);
});

document.getElementById('reloadNow').addEventListener('click', async () => {
  fields.status.textContent = 'Reloading Labs...';
  const result = await chrome.runtime.sendMessage({ type: 'RELOAD_NOW' });
  fields.status.textContent = JSON.stringify(result, null, 2);
});

async function loadSettings() {
  const settings = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  fields.serverUrl.value = settings.serverUrl || fields.serverUrl.value;
  fields.maxConcurrentJobs.value = String(clampCapacity(settings.maxConcurrentJobs || fields.maxConcurrentJobs.value));
  fields.autoReload.checked = settings.autoReload !== false;
  fields.reloadIntervalSeconds.value = String(clampReloadInterval(
    settings.reloadIntervalSeconds || fields.reloadIntervalSeconds.value
  ));
  await refreshRuntimeStatus();
}

async function saveSettings() {
  fields.maxConcurrentJobs.value = String(clampCapacity(fields.maxConcurrentJobs.value));
  fields.reloadIntervalSeconds.value = String(clampReloadInterval(fields.reloadIntervalSeconds.value));
  await chrome.runtime.sendMessage({
    type: 'SAVE_SETTINGS',
    settings: {
      autoReload: fields.autoReload.checked,
      maxConcurrentJobs: Number(fields.maxConcurrentJobs.value),
      reloadIntervalSeconds: Number(fields.reloadIntervalSeconds.value),
      serverUrl: fields.serverUrl.value.trim()
    }
  });
}

async function refreshRuntimeStatus() {
  const status = await chrome.runtime.sendMessage({ type: 'GET_RUNTIME_STATUS' });
  if (!status?.paired) {
    fields.runtimeStatus.textContent = 'Runtime: not paired';
    fields.disconnect.disabled = true;
    return status;
  }

  const name = status.deviceName || status.browserId || 'paired device';
  const owner = status.ownerUserId ? `Owner: ${status.ownerUserId}` : 'Owner: unknown';
  const socket = status.connected ? 'Socket: connected' : 'Socket: not connected';
  const pairedAt = status.pairedAt ? `Paired at: ${status.pairedAt}` : 'Paired at: unknown';
  fields.runtimeStatus.textContent = `Runtime: paired as ${name}\n${owner}\n${socket}\n${pairedAt}`;
  fields.disconnect.disabled = false;
  return status;
}

function clampCapacity(rawValue) {
  return Math.max(1, Math.min(4, Number(rawValue || 4)));
}

function clampReloadInterval(rawValue) {
  return Math.max(30, Math.min(600, Number(rawValue || 120)));
}
