const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9226;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'sprint-4.5');
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

const VIEWPORTS = [
  { name: 'desktop_1280x800', width: 1280, height: 800 },
  { name: 'tablet_768x1024', width: 768, height: 1024 },
  { name: 'mobile_375x812', width: 375, height: 812 },
];

const TARGETS = [
  { id: 'admin_settings', path: '/admin/settings', auth: true },
  { id: 'admin_audit', path: '/admin/audit', auth: true },
  { id: 'public_home', path: '/', auth: false },
  { id: 'public_contact', path: '/contact', auth: false },
];

async function main() {
  console.log('=== SPRINT 4.5 PHASE 2 RESPONSIVE SCREENSHOT AUDIT ===');

  // Obtain session token
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const tokenMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  if (!tokenMatch) throw new Error('Could not obtain session cookie for superadmin');
  const sessionToken = tokenMatch[1];

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_phase2_audit');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${tempProfileDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  const overflowResults = [];

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    const wsUrl = tabs[0].webSocketDebuggerUrl;
    const ws = new WebSocket(wsUrl);
    let messageId = 1;
    const pending = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg.result || msg.error);
        pending.delete(msg.id);
      }
    };

    await new Promise((resolve) => (ws.onopen = resolve));

    function sendCommand(method, params = {}) {
      const id = messageId++;
      return new Promise((resolve, reject) => {
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await sendCommand('Page.enable');
    await sendCommand('DOM.enable');
    await sendCommand('Network.enable');

    // Set cookie
    await sendCommand('Network.setCookie', {
      name: 'nexilanka_admin_session',
      value: sessionToken,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    });

    for (const target of TARGETS) {
      for (const vp of VIEWPORTS) {
        // Set viewport
        await sendCommand('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.width < 1000,
        });

        // Navigate
        const targetUrl = `${BASE_URL}${target.path}`;
        await sendCommand('Page.navigate', { url: targetUrl });
        await sleep(1500);

        // Check horizontal overflow
        const overflowCheck = await sendCommand('Runtime.evaluate', {
          expression: `({
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
          })`,
          returnByValue: true,
        });

        const overflowVal = overflowCheck?.result?.value?.overflow || 0;
        overflowResults.push({
          target: target.id,
          path: target.path,
          viewport: vp.name,
          overflowPx: overflowVal,
          status: overflowVal <= 0 ? 'PASS' : 'FAIL',
        });

        // Capture screenshot
        const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
        const filename = `sprint4_5_${target.id}_${vp.name}.png`;
        const filepath = path.join(SCREENSHOT_DIR, filename);
        fs.writeFileSync(filepath, Buffer.from(shot.data, 'base64'));
        console.log(`Saved screenshot: ${filename} (Overflow: ${overflowVal}px)`);
      }
    }

    ws.close();
  } finally {
    try {
      chrome.kill('SIGTERM');
    } catch {}
  }

  console.log('\n=== RESPONSIVE OVERFLOW AUDIT RESULTS ===');
  console.table(overflowResults);
  const allZeroOverflow = overflowResults.every((r) => r.status === 'PASS');
  console.log(`\nOVERFLOW AUDIT VERDICT: ${allZeroOverflow ? 'ALL 0PX PASS' : 'OVERFLOW DETECTED'}`);

  fs.writeFileSync(
    path.join(SCREENSHOT_DIR, 'responsive_overflow_audit.json'),
    JSON.stringify({ timestamp: new Date().toISOString(), allZeroOverflow, overflowResults }, null, 2)
  );

  if (!allZeroOverflow) process.exit(1);
}

main().catch((err) => {
  console.error('Error during screenshot audit:', err);
  process.exit(1);
});
