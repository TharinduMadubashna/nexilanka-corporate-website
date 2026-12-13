import { spawn, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { createSessionToken } from '../src/lib/auth/session';

const PORT = 3001;
const CDP_PORT = 9222;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(process.cwd(), 'screenshots');
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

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

async function main() {
  console.log('=== CAPTURING ADMIN SCREENSHOTS VIA CHROME DEVTOOLS PROTOCOL ===');

  // 1. Generate valid session token for superadmin
  console.log('Generating valid session token for superadmin...');
  const session = await createSessionToken({
    id: 1,
    username: 'superadmin',
    email: 'admin@nexilanka.lk',
    fullName: 'Nexilanka Administrator',
    role: 'super_admin',
  });
  console.log('Session token generated successfully.');

  // 2. Start Next.js server on port 3001
  console.log(`Starting Next.js 16 server on ${BASE_URL}...`);
  const server = spawn('npm.cmd', ['run', 'start'], {
    shell: true,
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });

  // Wait for server ready
  let serverReady = false;
  for (let i = 0; i < 25; i++) {
    await sleep(1000);
    try {
      const res = await fetch(`${BASE_URL}/admin/login`);
      if (res.status === 200) {
        serverReady = true;
        break;
      }
    } catch {}
  }
  if (!serverReady) throw new Error('Next.js server failed to start');
  console.log('Next.js server ready on port 3001.');

  // 3. Start Headless Chrome with Remote Debugging
  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_profile');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  console.log('Starting headless Chrome with remote debugging on port ' + CDP_PORT + '...');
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
    console.log('Connecting to Chrome CDP WebSocket:', wsUrl);

    const ws = new (globalThis as any).WebSocket(wsUrl);

    let messageId = 1;
    const pending = new Map<number, (res: any) => void>();

    ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)!(msg.result || msg.error);
        pending.delete(msg.id);
      }
    };

    await new Promise((resolve) => (ws.onopen = resolve));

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

    // SCREENSHOT 1: /admin/login
    console.log('Navigating to /admin/login...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/login` });
    await sleep(3000); // Wait for React hydration and layout

    console.log('Capturing admin_login_page.png...');
    const loginShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const loginPath = path.join(SCREENSHOT_DIR, 'admin_login_page.png');
    fs.writeFileSync(loginPath, Buffer.from(loginShot.data, 'base64'));
    console.log(`✅ Saved Login Screenshot: ${loginPath} (${fs.statSync(loginPath).size} bytes)`);

    // SET SESSION COOKIE FOR AUTHENTICATED ACCESS
    console.log('Setting nexilanka_admin_session cookie via CDP Network.setCookie...');
    await sendCommand('Network.setCookie', {
      name: 'nexilanka_admin_session',
      value: session.token,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
    });

    // SCREENSHOT 2: /admin (Dashboard Overview)
    console.log('Navigating to /admin with authenticated session...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin` });
    await sleep(3500); // Allow RSC data load and client layout hydration

    console.log('Capturing admin_dashboard_overview.png...');
    const dashShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const dashPath = path.join(SCREENSHOT_DIR, 'admin_dashboard_overview.png');
    fs.writeFileSync(dashPath, Buffer.from(dashShot.data, 'base64'));
    console.log(`✅ Saved Dashboard Screenshot: ${dashPath} (${fs.statSync(dashPath).size} bytes)`);

    ws.close();
  } finally {
    chrome.kill();
    server.kill();
    try {
      execSync(`powershell -Command "Get-Process -Name 'node' | Where-Object { $_.CommandLine -like '*${PORT}*' } | Stop-Process -Force"`, { stdio: 'ignore' });
      execSync(`powershell -Command "Get-Process -Name 'chrome' | Where-Object { $_.CommandLine -like '*${CDP_PORT}*' } | Stop-Process -Force"`, { stdio: 'ignore' });
    } catch {}
    console.log('Cleaned up processes.');
  }
}

main().catch((err) => {
  console.error('SCREENSHOT ERROR:', err);
  process.exit(1);
});
