const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9260;
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const urbanVpnPath = 'C:\\Users\\Dell\\AppData\\Local\\Google\\Chrome\\User Data\\Default\\Extensions\\eppiocemhmnlbhjplcgkofciiegomcon\\5.15.1_0';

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

async function runExtensionReproduction() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: URBAN VPN EXTENSION HYDRATION REPRODUCTION TEST');
  console.log(`Loading Extension: ${urbanVpnPath}`);
  console.log('================================================================\n');

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_with_urban_vpn');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const chromeArgs = [
    '--headless=new',
    '--disable-gpu',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${tempProfileDir}`,
    `--load-extension=${urbanVpnPath}`,
    `--disable-extensions-except=${urbanVpnPath}`,
    'about:blank'
  ];

  const chrome = spawn(chromePath, chromeArgs, { stdio: 'ignore' });
  await sleep(3000);

  const consoleLogs = [];
  const errors = [];
  const warnings = [];

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    // Find the page tab, not extension background page
    const pageTab = tabs.find(t => t.type === 'page');
    if (!pageTab) throw new Error('No page tab found');
    const wsUrl = pageTab.webSocketDebuggerUrl;

    const ws = new WebSocket(wsUrl);
    let messageId = 1;
    const pending = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Console.messageAdded') {
        const text = msg.params.message.text;
        const level = msg.params.message.level;
        consoleLogs.push({ level, text, source: 'console' });
        if (level === 'error') errors.push(text);
        if (level === 'warning') warnings.push(text);
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const type = msg.params.type;
        const text = msg.params.args.map((a) => a.value || a.description || JSON.stringify(a)).join(' ');
        consoleLogs.push({ level: type, text, source: 'runtime' });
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

    console.log('Navigating to http://localhost:3001/admin/login with Urban VPN active...');
    await sendCommand('Page.navigate', { url: 'http://localhost:3001/admin/login' });

    // Wait 5 seconds for extension to execute content scripts and React to hydrate
    await sleep(5000);

    // Evaluate in page context: Check DOM for bis attributes
    const domCheck = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const bisElements = document.querySelectorAll('[bis_skin_checked]');
        const bodyBisRegister = document.body.getAttribute('bis_register');
        const loginCard = document.querySelector('.bg-white.py-8');
        return {
          title: document.title,
          bisElementsCount: bisElements.length,
          bodyBisRegister: bodyBisRegister,
          loginCardHasBisSkin: loginCard ? loginCard.hasAttribute('bis_skin_checked') : false,
          loginCardAttributes: loginCard ? Array.from(loginCard.attributes).map(a => a.name + '=' + a.value) : [],
        };
      })()`,
      returnByValue: true
    });

    console.log('\n--- DOM Evaluation with Urban VPN ---');
    console.log(JSON.stringify(domCheck.result.value, null, 2));

    console.log('\n--- Console Messages (' + consoleLogs.length + ' total) ---');
    consoleLogs.forEach((l) => console.log(`[${l.level.toUpperCase()}] ${l.text}`));

    console.log('\n--- Summary ---');
    console.log(`Total Errors: ${errors.length}`);
    console.log(`Total Warnings: ${warnings.length}`);
    const hydrationErrors = errors.concat(warnings).filter(e => 
      e.toLowerCase().includes('hydrate') || 
      e.toLowerCase().includes('mismatch') || 
      e.toLowerCase().includes('bis_')
    );
    console.log(`Hydration / BIS Related Messages: ${hydrationErrors.length}`);
    hydrationErrors.forEach(e => console.log(' ->', e));

    ws.close();
  } finally {
    chrome.kill();
  }
}

runExtensionReproduction().catch(console.error);
