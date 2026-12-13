const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9255;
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

async function runTest(profileName, extraChromeArgs = []) {
  console.log(`\n============================================================`);
  console.log(`TEST RUN: ${profileName}`);
  console.log(`Args: ${extraChromeArgs.join(' ') || 'Standard Profile'}`);
  console.log(`============================================================`);

  const tempProfileDir = path.join(__dirname, '..', 'data', `temp_chrome_${profileName}`);
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const chromeArgs = [
    '--headless=new',
    '--disable-gpu',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${tempProfileDir}`,
    ...extraChromeArgs,
    'about:blank'
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: 'ignore' });
  await sleep(2500);

  const consoleLogs = [];
  const errors = [];
  const warnings = [];

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;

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

    console.log('Navigating to http://localhost:3001/admin/login ...');
    await sendCommand('Page.navigate', { url: 'http://localhost:3001/admin/login' });

    // Wait 5 seconds for page load and hydration to fully complete
    await sleep(5000);

    // Evaluate in page context: Check DOM for any unexpected attributes
    const domCheck = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const bisElements = document.querySelectorAll('[bis_skin_checked], [bis_register]');
        const form = document.querySelector('form');
        const loginCard = document.querySelector('.bg-white.py-8');
        return {
          title: document.title,
          bisCount: bisElements.length,
          loginCardFound: !!loginCard,
          formFound: !!form,
          htmlAttributes: Array.from(document.documentElement.attributes).map(a => a.name + '=' + a.value),
          bodyAttributes: Array.from(document.body.attributes).map(a => a.name + '=' + a.value),
          loginCardAttributes: loginCard ? Array.from(loginCard.attributes).map(a => a.name + '=' + a.value) : [],
        };
      })()`,
      returnByValue: true
    });

    console.log('\n--- DOM Evaluation Result ---');
    console.log(JSON.stringify(domCheck.result.value, null, 2));

    console.log('\n--- Console Messages (' + consoleLogs.length + ' total) ---');
    consoleLogs.forEach((l) => console.log(`[${l.level.toUpperCase()}] ${l.text}`));

    console.log('\n--- Summary ---');
    console.log(`Total Errors: ${errors.length}`);
    console.log(`Total Warnings: ${warnings.length}`);
    const hydrationErrors = errors.filter(e => e.toLowerCase().includes('hydrate') || e.toLowerCase().includes('mismatch') || e.toLowerCase().includes('react'));
    console.log(`Hydration Specific Errors: ${hydrationErrors.length}`);
    if (hydrationErrors.length > 0) {
      console.log('HYDRATION ERRORS FOUND:', hydrationErrors);
    }

    ws.close();
  } finally {
    chrome.kill();
  }
}

async function main() {
  // Test 1: Clean Profile with No Extensions
  await runTest('clean_no_ext', ['--disable-extensions']);

  // Test 2: Incognito Mode
  await runTest('incognito', ['--incognito', '--disable-extensions']);

  // Test 3: Normal session with default user extensions if profile exists
  const defaultChromeDir = path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'User Data');
  console.log(`Checking default user profile: ${defaultChromeDir} (Exists: ${fs.existsSync(defaultChromeDir)})`);
}

main().catch(console.error);
