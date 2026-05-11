import { readFileSync } from 'fs';
import { join } from 'path';

describe('Extension runtime contract', () => {
  it('uses one stable runtime source per extension profile instead of one runtime per tab', () => {
    const background = readFileSync(join(process.cwd(), 'extension', 'background.js'), 'utf8');

    expect(background).toContain('langflowVeoBrowserId');
    expect(background).not.toContain('${browserId()}:${tab?.id');
  });

  it('allows user-configured HTTP and HTTPS server URLs', () => {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), 'extension', 'manifest.json'), 'utf8'));

    expect(manifest.host_permissions).toEqual(expect.arrayContaining([
      'http://*/*',
      'https://*/*',
    ]));
  });

  it('supports 120 second auto reload and manual save-and-reload controls', () => {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), 'extension', 'manifest.json'), 'utf8'));
    const background = readFileSync(join(process.cwd(), 'extension', 'background.js'), 'utf8');
    const popupHtml = readFileSync(join(process.cwd(), 'extension', 'popup.html'), 'utf8');
    const popupJs = readFileSync(join(process.cwd(), 'extension', 'popup.js'), 'utf8');

    expect(manifest.permissions).toContain('alarms');
    expect(background).toContain("reloadIntervalSeconds: 120");
    expect(background).toContain("chrome.alarms.create('autoReload'");
    expect(background).toContain("message?.type === 'SAVE_SETTINGS'");
    expect(background).toContain("message?.type === 'RELOAD_NOW'");
    expect(popupHtml).toContain('id="saveReload"');
    expect(popupHtml).toContain('Save & Reload');
    expect(popupHtml).toContain('id="autoReload"');
    expect(popupHtml).toContain('id="reloadIntervalSeconds"');
    expect(popupJs).toContain("type: 'SAVE_SETTINGS'");
    expect(popupJs).toContain("type: 'RELOAD_NOW'");
  });

  it('shows and manages persistent runtime pairing status in the popup', () => {
    const background = readFileSync(join(process.cwd(), 'extension', 'background.js'), 'utf8');
    const popupHtml = readFileSync(join(process.cwd(), 'extension', 'popup.html'), 'utf8');
    const popupJs = readFileSync(join(process.cwd(), 'extension', 'popup.js'), 'utf8');

    expect(background).toContain("message?.type === 'GET_RUNTIME_STATUS'");
    expect(background).toContain("message?.type === 'CLEAR_RUNTIME_DEVICE'");
    expect(background).toContain('devicePairedAt');
    expect(popupHtml).toContain('id="runtimeStatus"');
    expect(popupHtml).toContain('id="disconnect"');
    expect(popupJs).toContain("type: 'GET_RUNTIME_STATUS'");
    expect(popupJs).toContain("type: 'CLEAR_RUNTIME_DEVICE'");
  });

  it('collects Google Labs runtime material the same way Viralway does', () => {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), 'extension', 'manifest.json'), 'utf8'));
    const background = readFileSync(join(process.cwd(), 'extension', 'background.js'), 'utf8');
    const content = readFileSync(join(process.cwd(), 'extension', 'content.js'), 'utf8');
    const injected = readFileSync(join(process.cwd(), 'extension', 'injected.js'), 'utf8');

    expect(manifest.host_permissions).toContain('https://aisandbox-pa.googleapis.com/*');
    expect(background).toContain('CAPTURED_HEADER_NAMES');
    expect(background).toContain('https://aisandbox-pa.googleapis.com/*');
    expect(background).toContain('storeCapturedHeaders');
    expect(background).toContain('headersCapturedAt');
    expect(content).toContain('request-page-session');
    expect(content).toContain('accessToken');
    expect(injected).toContain('/fx/api/auth/session');
    expect(injected).toContain('page-session');
  });

  it('requests reCAPTCHA tokens with Viralway-compatible actions and site key', () => {
    const background = readFileSync(join(process.cwd(), 'extension', 'background.js'), 'utf8');
    const injected = readFileSync(join(process.cwd(), 'extension', 'injected.js'), 'utf8');

    expect(background).toContain("'IMAGE_GENERATION'");
    expect(background).toContain("'VIDEO_GENERATION'");
    expect(injected).toContain("SITE_KEY = '6LdsFiUsAAAAAIjVDZcuLhaHiDn5nnHVXVRQGeMV'");
    expect(injected).toContain('waitForRecaptcha');
    expect(injected).toContain('grecaptcha.enterprise.execute(SITE_KEY');
  });
});
