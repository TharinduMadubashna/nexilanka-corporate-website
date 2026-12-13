import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';

const PORT = 3001;
const CDP_PORT = 9256;
const BASE_URL = `http://localhost:${PORT}`;
const EVIDENCE_DIR = path.join(process.cwd(), 'reports', 'evidence', 'sprint-4.4');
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

async function captureSprint44Screenshots() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: SPRINT 4.4 RESPONSIVE QA & ADMIN CAPTURE SUITE');
  console.log('================================================================\n');

  // Authenticate Super-Admin for admin dashboard captures
  console.log('Authenticating Super-Admin via live API...');
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const setCookieHeader = loginRes.headers.get('set-cookie') || '';
  const sessionToken = setCookieHeader.split('nexilanka_admin_session=')[1]?.split(';')[0];

  if (!sessionToken) {
    throw new Error('Failed to obtain session token via login API');
  }
  console.log('✅ Authenticated as Super-Admin for admin screens.');

  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_sprint44');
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
      console.log(`✅ Saved evidence screenshot: ${fileName} (${fs.statSync(outPath).size} bytes)`);
    }

    // 1. Admin Media Library Manager (1280x800 Desktop)
    console.log('\n--- 1. Admin Media Library (1280x800 Desktop) ---');
    await setViewport(1280, 800, false);
    await setAuthCookie();
    await navigateAndVerify(
      `${BASE_URL}/admin/media`,
      '() => document.body.innerText.includes("Media Library")'
    );
    await takeScreenshot('sprint4_4_admin_media_desktop.png');

    // 2. Admin Inquiries Inbox (1280x800 Desktop)
    console.log('\n--- 2. Admin Inquiries Inbox (1280x800 Desktop) ---');
    await navigateAndVerify(
      `${BASE_URL}/admin/inquiries`,
      '() => document.body.innerText.includes("Contact Inquiries")'
    );
    await takeScreenshot('sprint4_4_admin_inquiries_desktop.png');

    // 3. Public Contact Page - 1280px Desktop
    console.log('\n--- 3. Public Contact Page (1280x800 Desktop) ---');
    await clearAuthCookie();
    await setViewport(1280, 800, false);
    await navigateAndVerify(
      `${BASE_URL}/contact`,
      '() => document.body.innerText.includes("Contact Us") || document.body.innerText.includes("Send Us a Message")'
    );
    await takeScreenshot('sprint4_4_contact_desktop_1280px.png');

    // 4. Public Contact Page - 768px Tablet
    console.log('\n--- 4. Public Contact Page (768x1024 Tablet) ---');
    await setViewport(768, 1024, false);
    await sleep(1000);
    await takeScreenshot('sprint4_4_contact_tablet_768px.png');

    // 5. Public Contact Page - 375px Mobile
    console.log('\n--- 5. Public Contact Page (375x812 Mobile) ---');
    await setViewport(375, 812, true);
    await sleep(1000);
    await takeScreenshot('sprint4_4_contact_mobile_375px.png');

    ws.close();
    console.log('\n🎉 ALL SPRINT 4.4 EVIDENCE SCREENSHOTS CAPTURED SUCCESSFULLY!');
  } finally {
    try {
      chrome.kill('SIGKILL');
    } catch {}
    // Clean up temporary user data directory
    try {
      if (fs.existsSync(userDataDir)) {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      }
    } catch {}
  }
}

captureSprint44Screenshots().catch((err) => {
  console.error('Fatal error during capture:', err);
  process.exit(1);
});
