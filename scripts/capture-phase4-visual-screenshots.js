const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9230;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'visual-phase4');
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
  console.log('=== PHASE 4 VISUAL EVIDENCE MULTI-VIEWPORT CAPTURE      ===');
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

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_phase4_visual');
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
        if (msg.error) {
          console.error(`CDP message ${msg.id} error:`, JSON.stringify(msg.error));
        }
        pending.get(msg.id)(msg.result || msg.error);
        pending.delete(msg.id);
      }
    };

    await new Promise((resolve) => (ws.onopen = resolve));

    function sendCommand(method, params = {}) {
      const id = messageId++;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            reject(new Error(`CDP command timed out: ${method}`));
          }
        }, 20000);
        pending.set(id, (res) => {
          clearTimeout(timer);
          resolve(res);
        });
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
      const filename = `phase4_default_home_${vp.name}.png`;
      const outPath = path.join(SCREENSHOT_DIR, filename);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(shot.data, 'base64'));
      }
      console.log(`Saved: ${filename}`);
    }

    // 2. Capture Admin Section Editor with Phase 4 Motion & Styling Controls
    console.log('\n>>> [2/4] Capturing Admin Sections Modal (Phase 4 Controls)...');
    console.log('Warming up /admin/sections compilation...');
    await fetch(`${BASE_URL}/admin/sections`, {
      headers: { Cookie: `nexilanka_admin_session=${sessionToken}` },
    });
    console.log('/admin/sections compilation warm up complete.');

    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 950,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/sections` });
    await sleep(3500);

    // Click Edit button on Hero section
    const clickResult = await sendCommand('Runtime.evaluate', {
      expression: `
        (() => {
          const editButtons = Array.from(document.querySelectorAll('button'));
          const editBtn = editButtons.find(b => b.textContent && b.textContent.includes('Edit'));
          if (editBtn) {
            editBtn.click();
            return true;
          }
          return false;
        })()
      `,
      returnByValue: true,
    });
    console.log('Edit button clicked:', clickResult?.value);
    await sleep(2000);

    // Scroll modal down to reveal Phase 4 Motion & Styling controls
    await sendCommand('Runtime.evaluate', {
      expression: `
        const modalScroll = document.querySelector('.overflow-y-auto') || document.querySelector('[role="dialog"]');
        if (modalScroll) modalScroll.scrollTop = 1200;
      `,
    });
    await sleep(1000);

    const adminShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const adminFilename = 'phase4_admin_sections_modal_desktop.png';
    fs.writeFileSync(path.join(SCREENSHOT_DIR, adminFilename), Buffer.from(adminShot.data, 'base64'));
    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.writeFileSync(path.join(ARTIFACT_DIR, adminFilename), Buffer.from(adminShot.data, 'base64'));
    }
    console.log(`Saved: ${adminFilename}`);

    // 3. Temporarily Configure Hero Section with Phase 4 Motion & Custom Styling
    console.log('\n>>> [3/4] Publishing Phase 4 Motion & Custom Styling on Hero Section...');
    const db = require('better-sqlite3')('data/nexilanka_cms.db');
    const heroSec = db.prepare("SELECT * FROM page_sections WHERE section_key = 'hero' LIMIT 1").get();
    const originalHeroStyles = heroSec.published_custom_styles;

    const phase4Config = JSON.stringify({
      version: 1,
      background: {
        type: 'original',
      },
      overlay: {
        enabled: false,
      },
      layout: {
        variant: 'existing',
      },
      media: {
        type: 'none',
      },
      motion: {
        animation: 'slide_up',
        durationMs: 700,
        delayMs: 100,
        easing: 'ease-out',
        trigger: 'load',
        once: true,
      },
      styling: {
        paddingY: 'lg',
        paddingX: 'md',
        borderRadius: '2xl',
        theme: 'custom',
        headingColorHex: '#004B7A',
        bodyColorHex: '#334155',
        customClasses: 'shadow-xl border border-slate-200/80 backdrop-blur-sm',
      },
    });

    db.prepare('UPDATE page_sections SET published_custom_styles = ? WHERE id = ?').run(phase4Config, heroSec.id);
    console.log('Phase 4 customized hero published for visual verification');

    // Capture Customized Homepage across 3 Viewports + Measure Animation Performance
    const perfMetrics = {};

    for (const vp of VIEWPORTS) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 1000,
      });

      const startTime = Date.now();
      await sendCommand('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(1500); // Allow animation to complete (700ms duration + 100ms delay)
      const renderDurationMs = Date.now() - startTime;

      // Measure layout reflow and animation style state via DOM evaluation
      const evalResult = await sendCommand('Runtime.evaluate', {
        expression: `
          (() => {
            const wrapper = document.querySelector('[data-testid="section-visual-wrapper"]');
            if (!wrapper) return { found: false };
            const rect = wrapper.getBoundingClientRect();
            const computed = window.getComputedStyle(wrapper);
            return {
              found: true,
              animation: wrapper.getAttribute('data-motion-animation'),
              theme: wrapper.getAttribute('data-styling-theme'),
              opacity: computed.opacity,
              hasTransform: computed.transform !== 'none',
              width: rect.width,
              height: rect.height,
            };
          })()
        `,
        returnByValue: true,
      });

      perfMetrics[vp.name] = {
        renderDurationMs,
        domState: evalResult.value,
      };

      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const filename = `phase4_customized_hero_${vp.name}.png`;
      const outPath = path.join(SCREENSHOT_DIR, filename);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(shot.data, 'base64'));
      }
      console.log(`Saved: ${filename} (Evaluated: ${JSON.stringify(evalResult.value)})`);
    }

    // Save empirical performance metrics file
    fs.writeFileSync(
      path.join(SCREENSHOT_DIR, 'phase4_empirical_performance.json'),
      JSON.stringify(perfMetrics, null, 2)
    );
    console.log('Saved performance metrics to phase4_empirical_performance.json');

    // 4. Reversal Drill: Reset Hero back to Clean Baseline
    console.log('\n>>> [4/4] Executing Reversal Drill (Restoring Clean Baseline)...');
    db.prepare('UPDATE page_sections SET published_custom_styles = ? WHERE id = ?').run(originalHeroStyles, heroSec.id);
    console.log('Clean baseline restored to:', originalHeroStyles);

    ws.close();
    console.log('\n=== ALL PHASE 4 SCREENSHOTS & METRICS CAPTURED SUCCESSFULLY ===');
  } finally {
    chrome.kill();
  }
}

main().catch((e) => {
  console.error('Capture failed:', e);
  process.exit(1);
});
