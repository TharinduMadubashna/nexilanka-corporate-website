const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9229;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'visual-phase3');
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const ARTIFACT_DIR = 'C:\\Users\\Dell\\.gemini\\antigravity-acp\\brain\\1c33902e-f062-46d4-91a9-eef921e4ee66';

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
  console.log('===========================================================');
  console.log('=== PHASE 3 VISUAL EVIDENCE MULTI-VIEWPORT CAPTURE      ===');
  console.log('===========================================================');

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

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_phase3_visual');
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

    // 1. Capture Default Homepage across 3 Viewports (Baseline Invariant)
    console.log('\n>>> [1/4] Capturing Untouched Baseline Homepage (3 Viewports)...');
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
      const filename = `phase3_default_home_${vp.name}.png`;
      const outPath = path.join(SCREENSHOT_DIR, filename);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(shot.data, 'base64'));
      }
      console.log(`Saved: ${filename}`);
    }

    // 2. Capture Admin Section Editor with Phase 3 Layout & Media Controls
    console.log('\n>>> [2/4] Capturing Admin Sections Modal (Phase 3 Controls)...');
    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/sections` });
    await sleep(2000);

    // Click Edit button on Hero section
    await sendCommand('Runtime.evaluate', {
      expression: `
        const editButtons = Array.from(document.querySelectorAll('button'));
        const editBtn = editButtons.find(b => b.textContent && b.textContent.includes('Edit'));
        if (editBtn) editBtn.click();
      `,
    });
    await sleep(1500);

    // Scroll modal down to show Phase 3 controls
    await sendCommand('Runtime.evaluate', {
      expression: `
        const modalScroll = document.querySelector('.overflow-y-auto') || document.querySelector('[role="dialog"]');
        if (modalScroll) modalScroll.scrollTop = 700;
      `,
    });
    await sleep(500);

    const adminShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const adminFilename = 'phase3_admin_sections_modal_desktop.png';
    fs.writeFileSync(path.join(SCREENSHOT_DIR, adminFilename), Buffer.from(adminShot.data, 'base64'));
    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.writeFileSync(path.join(ARTIFACT_DIR, adminFilename), Buffer.from(adminShot.data, 'base64'));
    }
    console.log(`Saved: ${adminFilename}`);

    // 3. Temporarily Configure Hero Section with Phase 3 Layout & Media (2-Column Split + Media)
    console.log('\n>>> [3/4] Publishing Phase 3 Layout (Content Left, Media Right + Showcase Image)...');
    const db = require('better-sqlite3')('data/nexilanka_cms.db');
    const heroSec = db.prepare("SELECT * FROM page_sections WHERE section_key = 'hero' LIMIT 1").get();
    const originalHeroStyles = heroSec.published_custom_styles;

    const phase3Config = JSON.stringify({
      version: 1,
      background: {
        type: 'color',
        colorHex: '#0B132B',
      },
      overlay: {
        enabled: true,
        type: 'solid',
        colorHex: '#004B7A',
        opacity: 20,
        blendMode: 'overlay',
      },
      layout: {
        variant: 'content_left_media_right',
        verticalAlignment: 'center',
        containerMaxWidth: 'wide',
        reverseOnMobile: true,
      },
      media: {
        type: 'image',
        imageUrl: '/uploads/1773787723447-nexilanka-logo.png',
        imageAlt: 'Nexilanka Corporate Digital Hub Mark',
        imageCaption: 'Authorized Enterprise Solutions',
        aspectRatio: '16/9',
        roundedCorners: 'xl',
        shadow: 'xl',
      },
    });

    db.prepare('UPDATE page_sections SET published_custom_styles = ? WHERE id = ?').run(phase3Config, heroSec.id);
    console.log('Phase 3 customized hero published for visual verification');

    // Capture Customized Homepage across 3 Viewports
    for (const vp of VIEWPORTS) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 1000,
      });
      await sendCommand('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(1800);

      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const filename = `phase3_customized_hero_${vp.name}.png`;
      const outPath = path.join(SCREENSHOT_DIR, filename);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(shot.data, 'base64'));
      }
      console.log(`Saved: ${filename}`);
    }

    // 4. Reversal Drill: Reset Hero back to Untouched Baseline (null customStyles)
    console.log('\n>>> [4/4] Executing Reversal Drill (Restoring Clean Baseline)...');
    db.prepare('UPDATE page_sections SET published_custom_styles = ? WHERE id = ?').run(originalHeroStyles, heroSec.id);
    console.log('Clean baseline restored to:', originalHeroStyles);

    ws.close();
    console.log('\n=== ALL PHASE 3 SCREENSHOTS CAPTURED SUCCESSFULLY ===');
  } finally {
    chrome.kill();
  }
}

main().catch((e) => {
  console.error('Capture failed:', e);
  process.exit(1);
});
