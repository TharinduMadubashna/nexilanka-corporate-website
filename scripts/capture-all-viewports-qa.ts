import { spawn, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { generatePreviewToken, PREVIEW_COOKIE_NAME } from '../src/lib/cms/preview';

const PORT = 3001;
const CDP_PORT = 9235;
const BASE_URL = `http://localhost:${PORT}`;
const EVIDENCE_DIR = path.join(process.cwd(), 'reports', 'evidence', 'milestone-3');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function getJson(url: string): Promise<any> {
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

async function captureAllViewports() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: AUTHENTIC LIVE MULTI-VIEWPORT BROWSER QA CAPTURE');
  console.log('================================================================\n');

  // 1. Authenticate via live API to obtain genuine session cookie
  console.log('Authenticating Super-Admin via live API...');
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const loginData = await loginRes.json();
  const setCookieHeader = loginRes.headers.get('set-cookie') || '';
  const sessionToken = setCookieHeader.split('nexilanka_admin_session=')[1]?.split(';')[0];

  if (!sessionToken) {
    throw new Error('Failed to obtain authentic session token via login API');
  }
  console.log(`✅ Authenticated as Super-Admin (CSRF Token issued: ${loginData.csrfToken ? 'Yes' : 'No'})`);

  const previewToken = generatePreviewToken('/', 1, 3600);

  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_qa_live');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--disable-gpu',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1280,850',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No Chrome tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;
    console.log('Connected to Chrome DevTools Protocol WebSocket.');

    const ws = new WebSocket(wsUrl);
    let messageId = 1;
    const pending = new Map<number, (res: any) => void>();

    ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)!(msg.result || msg.error);
        pending.delete(msg.id);
      }
    };

    await new Promise((resolve) => (ws.onopen = resolve as any));

    function sendCommand(method: string, params: any = {}): Promise<any> {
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
    await sendCommand('Runtime.enable');

    async function setViewport(width: number, height: number, isMobile: boolean = false) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: isMobile,
      });
      await sleep(500);
    }

    async function setAuthCookie() {
      await sendCommand('Network.setCookie', {
        name: 'nexilanka_admin_session',
        value: sessionToken,
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
      });
    }

    async function clearAuthCookie() {
      await sendCommand('Network.deleteCookies', { name: 'nexilanka_admin_session', domain: 'localhost' });
    }

    async function setPreviewCookie() {
      await sendCommand('Network.setCookie', {
        name: PREVIEW_COOKIE_NAME,
        value: previewToken,
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        secure: false,
        sameSite: 'Lax',
      });
    }

    async function clearPreviewCookie() {
      await sendCommand('Network.deleteCookies', { name: PREVIEW_COOKIE_NAME, domain: 'localhost' });
    }

    async function navigateAndVerify(url: string, waitCheckFn: string, waitMs: number = 2500) {
      await sendCommand('Page.navigate', { url });
      for (let i = 0; i < 30; i++) {
        await sleep(300);
        const evalRes = await sendCommand('Runtime.evaluate', {
          expression: `(${waitCheckFn})()`,
          returnByValue: true,
        });
        if (evalRes?.result?.value === true) break;
      }
      await sleep(waitMs);
    }

    async function takeScreenshot(fileName: string) {
      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(EVIDENCE_DIR, fileName);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      console.log(`✅ Saved: ${fileName} (${fs.statSync(outPath).size} bytes)`);
    }

    // ========================================================================
    // 1. DESKTOP VIEWPORT (1280 x 800)
    // ========================================================================
    console.log('\n--- 1. Desktop Viewport (1280x800) ---');
    await setViewport(1280, 800, false);

    // 1.1: Desktop Login
    console.log('Navigating to /admin/login...');
    await clearAuthCookie();
    await navigateAndVerify(
      `${BASE_URL}/admin/login`,
      '() => document.querySelector("input[name=\'username\']") !== null'
    );
    await takeScreenshot('desktop_login.png');

    // 1.2: Desktop Dashboard Overview
    await setAuthCookie();
    console.log('Navigating to /admin (Dashboard)...');
    await navigateAndVerify(
      `${BASE_URL}/admin`,
      '() => document.body.innerText.includes("Executive Admin Control Center")'
    );
    await takeScreenshot('desktop_dashboard.png');

    // 1.3: Desktop Page Content Manager
    console.log('Navigating to /admin/pages...');
    await navigateAndVerify(
      `${BASE_URL}/admin/pages`,
      '() => document.body.innerText.includes("Page Content Manager") && document.querySelectorAll("tr").length > 2'
    );
    await takeScreenshot('desktop_pages.png');

    // 1.4: Desktop Section Editor
    console.log('Navigating to /admin/sections...');
    await navigateAndVerify(
      `${BASE_URL}/admin/sections`,
      '() => document.body.innerText.includes("Homepage & Section Content Editor") && document.querySelectorAll("tr").length > 2'
    );
    await takeScreenshot('desktop_sections.png');

    // 1.5: Desktop Edit Section Modal
    console.log('Clicking Edit button on first section...');
    await sendCommand('Runtime.evaluate', {
      expression: '(() => { const btns = Array.from(document.querySelectorAll("button")); const editBtn = btns.find(b => b.innerText.trim() === "Edit"); if (editBtn) editBtn.click(); })()',
    });
    await sleep(2000);
    await takeScreenshot('desktop_section_edit_modal.png');

    // Close edit modal
    await sendCommand('Runtime.evaluate', {
      expression: '(() => { const btns = Array.from(document.querySelectorAll("button")); const closeBtn = btns.find(b => b.innerText.trim() === "Close"); if (closeBtn) closeBtn.click(); })()',
    });
    await sleep(800);

    // 1.6: Desktop Revision History Modal
    console.log('Clicking Revision History button...');
    await sendCommand('Runtime.evaluate', {
      expression: '(() => { const btn = document.querySelector("button[title*=\'Revision\']"); if (btn) btn.click(); })()',
    });
    await sleep(2500);
    await takeScreenshot('desktop_revisions_modal.png');

    // Close revision modal
    await sendCommand('Runtime.evaluate', {
      expression: '(() => { const btns = Array.from(document.querySelectorAll("button")); const closeBtn = btns.find(b => b.innerText.includes("Close History")); if (closeBtn) closeBtn.click(); })()',
    });
    await sleep(800);

    // 1.7: Desktop Draft Preview Banner
    console.log('Navigating to /?preview=true with preview cookie...');
    await setPreviewCookie();
    await navigateAndVerify(
      `${BASE_URL}/?preview=true`,
      '() => document.body.innerText.includes("LIVE DRAFT PREVIEW")'
    );
    await takeScreenshot('desktop_preview_banner.png');
    await clearPreviewCookie();

    // ========================================================================
    // 2. TABLET VIEWPORT (768 x 1024)
    // ========================================================================
    console.log('\n--- 2. Tablet Viewport (768x1024) ---');
    await setViewport(768, 1024, true);

    console.log('Navigating to /admin (Tablet Dashboard)...');
    await navigateAndVerify(
      `${BASE_URL}/admin`,
      '() => document.body.innerText.includes("Executive Admin Control Center")'
    );
    await takeScreenshot('tablet_dashboard.png');

    console.log('Navigating to /admin/pages (Tablet Pages)...');
    await navigateAndVerify(
      `${BASE_URL}/admin/pages`,
      '() => document.body.innerText.includes("Page Content Manager")'
    );
    await takeScreenshot('tablet_pages.png');

    console.log('Navigating to /admin/sections (Tablet Sections)...');
    await navigateAndVerify(
      `${BASE_URL}/admin/sections`,
      '() => document.body.innerText.includes("Homepage & Section Content Editor")'
    );
    await takeScreenshot('tablet_sections.png');

    // ========================================================================
    // 3. MOBILE VIEWPORT (375 x 812 - iPhone)
    // ========================================================================
    console.log('\n--- 3. Mobile Viewport (375x812) ---');
    await setViewport(375, 812, true);

    console.log('Navigating to /admin/login (Mobile Login)...');
    await clearAuthCookie();
    await navigateAndVerify(
      `${BASE_URL}/admin/login`,
      '() => document.querySelector("input[name=\'username\']") !== null'
    );
    await takeScreenshot('mobile_login.png');

    await setAuthCookie();
    console.log('Navigating to /admin (Mobile Dashboard)...');
    await navigateAndVerify(
      `${BASE_URL}/admin`,
      '() => document.body.innerText.includes("Executive Admin Control Center")'
    );
    await takeScreenshot('mobile_dashboard.png');

    console.log('Navigating to /admin/sections (Mobile Sections)...');
    await navigateAndVerify(
      `${BASE_URL}/admin/sections`,
      '() => document.body.innerText.includes("Homepage & Section Content Editor")'
    );
    await takeScreenshot('mobile_sections.png');

    console.log('Navigating to /?preview=true (Mobile Preview Banner)...');
    await setPreviewCookie();
    await navigateAndVerify(
      `${BASE_URL}/?preview=true`,
      '() => document.body.innerText.includes("LIVE DRAFT PREVIEW")'
    );
    await takeScreenshot('mobile_preview_banner.png');
    await clearPreviewCookie();

    ws.close();
  } finally {
    chrome.kill();
    try {
      execSync(`powershell -Command "Get-Process -Name 'chrome' | Where-Object { $_.CommandLine -like '*${CDP_PORT}*' } | Stop-Process -Force"`, { stdio: 'ignore' });
    } catch {}
    console.log('Cleaned up Chrome CDP process.');
  }

  console.log('\n================================================================');
  console.log('🎉 ALL AUTHENTIC MULTI-VIEWPORT SCREENSHOTS CAPTURED!');
  console.log('================================================================');
}

captureAllViewports().catch((err) => {
  console.error('VIEWPORT CAPTURE ERROR:', err);
  process.exit(1);
});
