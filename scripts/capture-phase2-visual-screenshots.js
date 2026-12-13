const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9228;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'visual-phase2');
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

async function main() {
  console.log('=== PHASE 2 VISUAL CUSTOMIZATION SCREENSHOT CAPTURE ===');

  // Obtain admin session token
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const tokenMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
  if (!tokenMatch) throw new Error('Could not obtain session cookie for superadmin');
  const sessionToken = tokenMatch[1];

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_phase2_visual');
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

    // Set authenticated session cookie
    await sendCommand('Network.setCookie', {
      name: 'nexilanka_admin_session',
      value: sessionToken,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    });

    // 1. Capture Default Homepage across 3 Viewports
    console.log('>>> Capturing Default Homepage (Baseline)...');
    for (const vp of VIEWPORTS) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 1000,
      });
      await sendCommand('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(1500);

      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const filename = `phase2_default_home_${vp.name}.png`;
      fs.writeFileSync(path.join(SCREENSHOT_DIR, filename), Buffer.from(shot.data, 'base64'));
      console.log(`Saved: ${filename}`);
    }

    // 2. Capture Admin Section Editor (showing Phase 2 Background Customization controls)
    console.log('>>> Capturing Admin Sections Manager & Modal UI...');
    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/sections` });
    await sleep(2000);

    // Click Edit button on Section 1 (Hero) to open modal
    await sendCommand('Runtime.evaluate', {
      expression: `
        const editButtons = Array.from(document.querySelectorAll('button'));
        const editBtn = editButtons.find(b => b.textContent && b.textContent.includes('Edit'));
        if (editBtn) editBtn.click();
      `,
    });
    await sleep(1500);

    const adminShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREENSHOT_DIR, 'phase2_admin_sections_modal_desktop.png'), Buffer.from(adminShot.data, 'base64'));
    console.log('Saved: phase2_admin_sections_modal_desktop.png');

    // 3. Apply Temporary Custom Background on Section 1 and capture customized state
    console.log('>>> Applying Temporary Custom Gradient + Overlay to Hero section for demonstration...');
    const db = require('better-sqlite3')('data/nexilanka_cms.db');
    const heroSec = db.prepare('SELECT * FROM page_sections WHERE id = 1').get();
    const originalHeroStyles = heroSec.published_custom_styles;

    const demoConfig = JSON.stringify({
      version: 1,
      background: {
        type: 'gradient',
        gradientDirection: 'to-br',
        gradientFrom: '#004B7A',
        gradientTo: '#0B132B',
        gradientPreset: 'corporate-blue',
      },
      overlay: {
        enabled: true,
        type: 'solid',
        colorHex: '#000000',
        opacity: 45,
        blendMode: 'normal',
      },
    });

    db.prepare('UPDATE page_sections SET published_custom_styles = ? WHERE id = 1').run(demoConfig);

    for (const vp of VIEWPORTS) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 1000,
      });
      await sendCommand('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(1500);

      const customShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const filename = `phase2_customized_hero_${vp.name}.png`;
      fs.writeFileSync(path.join(SCREENSHOT_DIR, filename), Buffer.from(customShot.data, 'base64'));
      console.log(`Saved: ${filename}`);
    }

    // 4. RESTORE baseline immediately!
    db.prepare('UPDATE page_sections SET published_custom_styles = ? WHERE id = 1').run(originalHeroStyles);
    console.log('Restored Section 1 to original baseline:', originalHeroStyles);

    ws.close();
  } finally {
    try {
      chrome.kill('SIGTERM');
    } catch {}
  }

  console.log('\nAll screenshots captured successfully in:', SCREENSHOT_DIR);
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
