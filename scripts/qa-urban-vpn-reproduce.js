const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9275;
const BASE_URL = 'http://localhost:3001';
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const urbanVpnPath = 'C:\\Users\\Dell\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Extensions\\eppiocemhmnlbhjplcgkofciiegomcon\\5.15.1_0';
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

async function runUrbanVpnReproduction() {
  console.log(`============================================================`);
  console.log(`QA REPRODUCTION: URBAN VPN EXTENSION ON /admin/login`);
  console.log(`Loading Extension: ${urbanVpnPath}`);
  console.log(`============================================================`);

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_urban_vpn_repro');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const finalChromeArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${tempProfileDir}`,
    `--load-extension=${urbanVpnPath}`,
    `--disable-extensions-except=${urbanVpnPath}`,
    'about:blank'
  ];

  const chrome = spawn(chromePath, finalChromeArgs, { stdio: 'ignore' });
  await sleep(3000);

  const consoleLogs = [];
  const errors = [];
  const warnings = [];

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
      if (msg.method === 'Console.messageAdded') {
        const text = msg.params.message.text;
        const level = msg.params.message.level;
        consoleLogs.push({ level, text });
        if (level === 'error') errors.push(text);
        if (level === 'warning') warnings.push(text);
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const type = msg.params.type;
        const text = msg.params.args.map((a) => a.value || a.description || JSON.stringify(a)).join(' ');
        consoleLogs.push({ level: type, text });
        if (type === 'error') errors.push(text);
        if (type === 'warning') warnings.push(text);
      }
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

    await sendCommand('Console.enable');
    await sendCommand('Runtime.enable');
    await sendCommand('Page.enable');

    await sendCommand('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    console.log(`Navigating to ${BASE_URL}/admin/login ...`);
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/login` });
    await sleep(4000);

    // Evaluate DOM
    const evalRes = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const bisElements = document.querySelectorAll('[bis_skin_checked]');
        const bodyBisRegister = document.body ? document.body.getAttribute('bis_register') : null;
        const form = document.querySelector('form');
        const loginCard = document.querySelector('.bg-white.py-8');
        return {
          title: document.title,
          bisElementsCount: bisElements.length,
          bodyBisRegister: bodyBisRegister,
          hasLoginCard: !!loginCard,
          hasForm: !!form,
          bisSkinElements: Array.from(bisElements).map(el => ({
            tag: el.tagName,
            id: el.id,
            className: el.className
          }))
        };
      })()`,
      returnByValue: true
    });

    // Capture screenshot
    const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const screenshotPath = path.join(EVIDENCE_DIR, 'admin_login_urban_vpn_reproduction.png');
    fs.writeFileSync(screenshotPath, Buffer.from(shot.data, 'base64'));

    // Save console logs
    const logPath = path.join(EVIDENCE_DIR, 'console_log_urban_vpn_active.txt');
    const logContent = consoleLogs.map((l) => `[${l.level.toUpperCase()}] ${l.text}`).join('\n');
    fs.writeFileSync(logPath, logContent || 'No console messages recorded.');

    console.log(`✅ Screenshot saved: admin_login_urban_vpn_reproduction.png (${fs.statSync(screenshotPath).size} bytes)`);
    console.log(`✅ Console log saved: console_log_urban_vpn_active.txt`);
    console.log(`DOM Evaluation: ${JSON.stringify(evalRes.result.value, null, 2)}`);
    console.log(`Total Errors: ${errors.length} | Total Warnings: ${warnings.length}`);

    ws.close();
  } finally {
    chrome.kill();
  }
}

runUrbanVpnReproduction().catch(console.error);
