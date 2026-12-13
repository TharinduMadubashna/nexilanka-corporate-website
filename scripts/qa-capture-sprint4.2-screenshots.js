const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9279;
const BASE_URL = 'http://localhost:3001';
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EVIDENCE_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'sprint-4.2');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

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
  { name: 'desktop_1280px', width: 1280, height: 800, mobile: false },
  { name: 'tablet_768px', width: 768, height: 1024, mobile: true },
  { name: 'mobile_375px', width: 375, height: 812, mobile: true },
];

async function captureScreenshots() {
  console.log('============================================================');
  console.log('--- SPRINT 4.2 RESPONSIVE SCREENSHOT AUDIT (QAENGINEER) ---');
  console.log('============================================================');

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_sprint4_2_qa');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const chromeArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-extensions',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${tempProfileDir}`,
    'about:blank'
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: 'ignore' });
  await sleep(3000);

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    const pageTab = tabs.find((t) => t.type === 'page') || tabs[0];
    if (!pageTab) throw new Error('No Chrome tab found');
    const wsUrl = pageTab.webSocketDebuggerUrl;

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
        pending.set(id, (res) => {
          if (res && res.message) reject(new Error(res.message));
          else resolve(res);
        });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await sendCommand('Page.enable');
    await sendCommand('Network.enable');

    // 1. Capture Public /portfolio across 3 viewports
    for (const vp of VIEWPORTS) {
      console.log(`Auditing /portfolio on ${vp.name} (${vp.width}x${vp.height})...`);
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile,
      });

      await sendCommand('Page.navigate', { url: `${BASE_URL}/portfolio` });
      await sleep(3000);

      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const filename = `sprint4_2_portfolio_${vp.name}.png`;
      const filePath = path.join(EVIDENCE_DIR, filename);
      fs.writeFileSync(filePath, Buffer.from(shot.data, 'base64'));
      console.log(`  ✅ Saved: ${filename} (${fs.statSync(filePath).size} bytes)`);
    }

    // 2. Capture Public /products across 3 viewports
    for (const vp of VIEWPORTS) {
      console.log(`Auditing /products on ${vp.name} (${vp.width}x${vp.height})...`);
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile,
      });

      await sendCommand('Page.navigate', { url: `${BASE_URL}/products` });
      await sleep(3000);

      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const filename = `sprint4_2_products_${vp.name}.png`;
      const filePath = path.join(EVIDENCE_DIR, filename);
      fs.writeFileSync(filePath, Buffer.from(shot.data, 'base64'));
      console.log(`  ✅ Saved: ${filename} (${fs.statSync(filePath).size} bytes)`);
    }

    // 3. Login to Admin to capture /admin/portfolio and /admin/products dashboards
    console.log('Logging into Admin dashboard via CDP...');
    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/login` });
    await sleep(3000);

    // Evaluate login form
    await sendCommand('Runtime.evaluate', {
      expression: `
        (() => {
          const userInputs = document.querySelectorAll('input');
          for (const input of userInputs) {
            if (input.type === 'text' || input.name === 'username' || input.placeholder.includes('username') || input.id === 'username') {
              input.value = 'admin';
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (input.type === 'password' || input.name === 'password' || input.id === 'password') {
              input.value = 'admin123';
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
          const form = document.querySelector('form');
          if (form) form.requestSubmit ? form.requestSubmit() : form.submit();
        })()
      `
    });
    await sleep(4000);

    // 4. Capture Admin /admin/portfolio
    console.log('Navigating to /admin/portfolio...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/portfolio` });
    await sleep(3000);

    const portShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const portFilename = 'sprint4_2_admin_portfolio_desktop.png';
    const portPath = path.join(EVIDENCE_DIR, portFilename);
    fs.writeFileSync(portPath, Buffer.from(portShot.data, 'base64'));
    console.log(`  ✅ Saved: ${portFilename} (${fs.statSync(portPath).size} bytes)`);

    // 5. Capture Admin /admin/products
    console.log('Navigating to /admin/products...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/products` });
    await sleep(3000);

    const prodShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const prodFilename = 'sprint4_2_admin_products_desktop.png';
    const prodPath = path.join(EVIDENCE_DIR, prodFilename);
    fs.writeFileSync(prodPath, Buffer.from(prodShot.data, 'base64'));
    console.log(`  ✅ Saved: ${prodFilename} (${fs.statSync(prodPath).size} bytes)`);

    ws.close();
    console.log('============================================================');
    console.log('ALL SPRINT 4.2 RESPONSIVE SCREENSHOTS CAPTURED SUCCESSFULLY');
    console.log('============================================================');
  } finally {
    chrome.kill();
  }
}

captureScreenshots().catch(console.error);
