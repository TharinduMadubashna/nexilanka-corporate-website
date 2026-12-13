const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9227;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-final-verification', 'screenshots');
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
  { name: 'desktop-1280x800', width: 1280, height: 800, mobile: false },
  { name: 'tablet-768x1024', width: 768, height: 1024, mobile: true },
  { name: 'mobile-375x812', width: 375, height: 812, mobile: true }
];

async function main() {
  console.log('=== HOMEPAGE STATS RESPONSIVE SCREENSHOT CAPTURE ===');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Output Directory: ${SCREENSHOT_DIR}`);

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_homepage_stats');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  console.log(`Spawning Headless Chrome on CDP port ${CDP_PORT}...`);
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${tempProfileDir}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  const manifest = [];

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No Chrome tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;

    const ws = new WebSocket(wsUrl);

    let id = 1;
    const callbacks = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        const { resolve, reject } = callbacks.get(msg.id);
        callbacks.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    };

    await new Promise((res) => (ws.onopen = res));

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const msgId = id++;
        callbacks.set(msgId, { resolve, reject });
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await send('Page.enable');
    await send('DOM.enable');

    for (const vp of VIEWPORTS) {
      console.log(`Capturing Homepage / at ${vp.name} (${vp.width}x${vp.height})...`);

      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile
      });

      await send('Page.navigate', { url: `${BASE_URL}/` });
      await sleep(1500);

      const screenshot = await send('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true
      });

      const filename = `homepage-${vp.name}.png`;
      const outPath = path.join(SCREENSHOT_DIR, filename);
      fs.writeFileSync(outPath, Buffer.from(screenshot.data, 'base64'));

      const stat = fs.statSync(outPath);
      console.log(`  ✓ Saved ${filename} (${(stat.size / 1024).toFixed(1)} KB)`);

      manifest.push({
        viewport: vp.name,
        width: vp.width,
        height: vp.height,
        route: '/',
        file: filename,
        path: outPath,
        sizeBytes: stat.size
      });
    }

    ws.close();
  } finally {
    chrome.kill('SIGKILL');
  }

  const manifestPath = path.join(SCREENSHOT_DIR, 'homepage_stats_screenshot_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`Saved screenshot manifest to: ${manifestPath}`);
  console.log(`Captured ${manifest.length} screenshots successfully.`);
}

main().catch(console.error);
