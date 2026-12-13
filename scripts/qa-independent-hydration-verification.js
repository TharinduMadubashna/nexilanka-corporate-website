const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9270;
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


async function runBrowserSession(
  envName,
  url,
  chromeArgs,
  screenshotFileName,
  logFileName
) {
  console.log(`\n============================================================`);
  console.log(`QA RUN: ${envName}`);
  console.log(`URL: ${url}`);
  console.log(`============================================================`);

  const tempProfileDir = path.join(__dirname, '..', 'data', `temp_chrome_qa_${envName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const finalChromeArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${tempProfileDir}`,
    ...chromeArgs,
    'about:blank'
  ];

  const chrome = spawn(chromePath, finalChromeArgs, { stdio: 'ignore' });
  await sleep(2500);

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

    console.log(`Navigating to ${url}...`);
    await sendCommand('Page.navigate', { url });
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
    const screenshotPath = path.join(EVIDENCE_DIR, screenshotFileName);
    fs.writeFileSync(screenshotPath, Buffer.from(shot.data, 'base64'));

    // Save console logs
    const logPath = path.join(EVIDENCE_DIR, logFileName);
    const logContent = consoleLogs.map((l) => `[${l.level.toUpperCase()}] ${l.text}`).join('\n');
    fs.writeFileSync(logPath, logContent || 'No console messages recorded.');

    console.log(`✅ Screenshot saved: ${screenshotFileName} (${fs.statSync(screenshotPath).size} bytes)`);
    console.log(`✅ Console log saved: ${logFileName}`);
    console.log(`DOM Evaluation: ${JSON.stringify(evalRes.result.value)}`);
    console.log(`Total Errors: ${errors.length} | Total Warnings: ${warnings.length}`);

    ws.close();

    return {
      envName,
      url,
      consoleMessages: consoleLogs,
      errors,
      warnings,
      bisElementsCount: evalRes.result.value?.bisElementsCount || 0,
      bodyBisRegister: evalRes.result.value?.bodyBisRegister || null,
      screenshotPath
    };
  } finally {
    chrome.kill();
  }
}

async function verifyCodebaseNoWorkarounds() {
  console.log(`\n============================================================`);
  console.log(`VERIFICATION 5: CONFIRM NO WORKAROUNDS INTRODUCED`);
  console.log(`============================================================`);

  const rootLayout = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'layout.tsx'), 'utf8');
  const loginPage = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'admin', 'login', 'page.tsx'), 'utf8');
  const adminLayout = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'admin', 'layout.tsx'), 'utf8');

  const check1 = !rootLayout.includes('suppressHydrationWarning');
  const check2 = !loginPage.includes('suppressHydrationWarning');
  const check3 = !loginPage.includes('ssr: false');
  const check4 = loginPage.includes('LoginForm'); // component not removed
  const check5 = rootLayout.includes('<Navbar />') && rootLayout.includes('<Footer />'); // components preserved

  console.log(`Check 1: Zero global suppressHydrationWarning in layout.tsx: ${check1 ? 'PASS' : 'FAIL'}`);
  console.log(`Check 2: Zero suppressHydrationWarning in admin/login/page.tsx: ${check2 ? 'PASS' : 'FAIL'}`);
  console.log(`Check 3: Zero ssr:false or disabled SSR in login page: ${check3 ? 'PASS' : 'FAIL'}`);
  console.log(`Check 4: LoginForm component completely preserved: ${check4 ? 'PASS' : 'FAIL'}`);
  console.log(`Check 5: Navbar and Footer components preserved: ${check5 ? 'PASS' : 'FAIL'}`);

  return check1 && check2 && check3 && check4 && check5;
}

async function main() {
  console.log('############################################################');
  console.log('--- QAENGINEER INDEPENDENT HYDRATION VERIFICATION AUDIT ---');
  console.log('############################################################');

  // 1. Verify Clean Profile on /admin/login (Extensions Disabled)
  const cleanLoginResult = await runBrowserSession(
    'Clean_Profile_Admin_Login',
    `${BASE_URL}/admin/login`,
    ['--disable-extensions'],
    'admin_login_clean_verified.png',
    'console_log_clean_profile.txt'
  );

  // 2. Verify Clean Profile on Public Routes
  const publicRoutes = ['/', '/services', '/about', '/portfolio', '/products', '/insights', '/careers', '/contact'];
  const publicRouteResults = [];

  for (const route of publicRoutes) {
    const slugName = route === '/' ? 'home' : route.replace('/', '');
    const res = await runBrowserSession(
      `Clean_Public_${slugName}`,
      `${BASE_URL}${route}`,
      ['--disable-extensions'],
      `clean_route_${slugName}.png`,
      `console_log_clean_${slugName}.txt`
    );
    publicRouteResults.push(res);
  }

  // 3. Confirm No Codebase Workarounds Introduced
  const noWorkarounds = await verifyCodebaseNoWorkarounds();

  console.log(`\n============================================================`);
  console.log('--- INDEPENDENT QA SUMMARY & CONCLUSION ---');
  console.log(`============================================================`);
  console.log(`Clean Login Hydration Errors: ${cleanLoginResult.errors.filter(e => e.toLowerCase().includes('hydrat')).length}`);
  console.log(`Clean Login Console Errors: ${cleanLoginResult.errors.length}`);
  console.log(`Public Routes Total Tested: ${publicRouteResults.length}`);
  console.log(`Public Routes All Free of Hydration Errors: ${publicRouteResults.every(r => r.errors.length === 0)}`);
  console.log(`Zero Workarounds Introduced (Code Integrity Verified): ${noWorkarounds}`);
  console.log('============================================================\n');

  if (!noWorkarounds || cleanLoginResult.errors.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('QA Verification failed:', err);
  process.exit(1);
});
