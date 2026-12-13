const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9265;
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EVIDENCE_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'hydration-audit');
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

async function captureLoginCleanScreenshot() {
  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_login_clean');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-extensions',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${tempProfileDir}`,
      'about:blank'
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
        pending.set(id, (res) => {
          if (res && res.message) reject(new Error(res.message));
          else resolve(res);
        });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await sendCommand('Page.enable');
    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    console.log('Navigating to http://localhost:3001/admin/login...');
    await sendCommand('Page.navigate', { url: 'http://localhost:3001/admin/login' });
    await sleep(2500);

    const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const outPath = path.join(EVIDENCE_DIR, 'admin_login_clean_profile.png');
    fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
    console.log(`Saved screenshot: ${outPath} (${fs.statSync(outPath).size} bytes)`);

    ws.close();
  } finally {
    chrome.kill();
  }
}

captureLoginCleanScreenshot().catch(console.error);
