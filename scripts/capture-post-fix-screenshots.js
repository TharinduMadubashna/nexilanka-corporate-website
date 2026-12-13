const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9226;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-complete-audit', 'screenshots', 'post-fix');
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
  { name: '1280x800', width: 1280, height: 800, mobile: false },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '375x812', width: 375, height: 812, mobile: true }
];

const TARGETS = [
  { id: 'about', path: '/about' },
  { id: 'services', path: '/services' },
  { id: 'portfolio', path: '/portfolio' },
  { id: 'products', path: '/products' },
  { id: 'insights', path: '/insights' },
  { id: 'careers', path: '/careers' },
  { id: 'contact', path: '/contact' }
];

async function main() {
  console.log('=== NEXILANKA POST-FIX RESPONSIVE SCREENSHOT CAPTURE ENGINE ===');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Output Directory: ${SCREENSHOT_DIR}`);

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_postfix_viewports');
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

  let capturedCount = 0;
  const manifest = [];

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No Chrome tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;
    console.log('Connecting to Chrome CDP WebSocket:', wsUrl);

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

    for (const vp of VIEWPORTS) {
      console.log(`\n======================================================`);
      console.log(`SWITCHING VIEWPORT: ${vp.name} (${vp.width}x${vp.height})`);
      console.log(`======================================================`);

      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile
      });

      for (const target of TARGETS) {
        const url = `${BASE_URL}${target.path}`;
        const filename = `${target.id}_${vp.name}.png`;
        const filePath = path.join(SCREENSHOT_DIR, filename);

        process.stdout.write(`Capturing [${vp.name}] ${target.path} -> ${filename}... `);

        await sendCommand('Page.navigate', { url });
        await sleep(1800); // Allow server render, React hydration & CSS render

        const screenshotResult = await sendCommand('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(filePath, Buffer.from(screenshotResult.data, 'base64'));

        const size = fs.statSync(filePath).size;
        console.log(`OK (${(size / 1024).toFixed(1)} KB)`);

        manifest.push({
          target: target.id,
          path: target.path,
          viewport: vp.name,
          width: vp.width,
          height: vp.height,
          file: filename,
          sizeBytes: size
        });
        capturedCount++;
      }
    }

    ws.close();
    console.log(`\n✅ Successfully captured ${capturedCount} post-fix screenshots!`);

    const manifestPath = path.join(SCREENSHOT_DIR, 'postfix_screenshot_manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
    console.log(`Manifest written to: ${manifestPath}`);

  } finally {
    chrome.kill();
  }
}

main().catch((err) => {
  console.error('SCREENSHOT SCRIPT FAILED:', err);
  process.exit(1);
});
