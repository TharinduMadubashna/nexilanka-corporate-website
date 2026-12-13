import { spawn, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { createSessionToken } from '../src/lib/auth/session';

const PORT = 3001;
const CDP_PORT = 9225; // Distinct CDP port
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

async function runRegressionAndScreenshots() {
  console.log('================================================================');
  console.log('NEXILANKA CMS: MILESTONE 3 LIVE HTTP REGRESSION & CDP CAPTURE');
  console.log('================================================================\n');

  // STEP 1: Public Routes Regression Check (8 Routes)
  console.log('--- 1. Testing All Public Website Routes (PORT 3001) ---');
  const publicRoutes = [
    '/',
    '/about',
    '/services',
    '/portfolio',
    '/products',
    '/insights',
    '/contact',
    '/careers',
  ];

  let allRoutes200 = true;
  for (const r of publicRoutes) {
    try {
      const res = await fetch(`${BASE_URL}${r}`);
      const text = await res.text();
      const hasContent = text.includes('Nexilanka') || text.includes('DOCTYPE html');
      if (res.status === 200 && hasContent) {
        console.log(`✅ [PASS] Route ${r.padEnd(12)} -> HTTP ${res.status} OK (${text.length} bytes)`);
      } else {
        allRoutes200 = false;
        console.error(`❌ [FAIL] Route ${r} returned status ${res.status}`);
      }
    } catch (err: any) {
      allRoutes200 = false;
      console.error(`❌ [FAIL] Route ${r} connection error: ${err.message}`);
    }
  }

  if (!allRoutes200) {
    throw new Error('Public route regression checks failed');
  }

  // STEP 2: Generate Authenticated Session Token
  console.log('\n--- 2. Generating Super-Admin Session Token ---');
  const session = await createSessionToken({
    id: 1,
    username: 'superadmin',
    email: 'admin@nexilanka.lk',
    fullName: 'Nexilanka Administrator',
    role: 'super_admin',
    tokenVersion: 3,
  });
  console.log('Generated session token with tokenVersion: 3');

  // STEP 3: Launch Headless Chrome & Capture High-Res Screenshots
  console.log('\n--- 3. Launching Headless Chrome via CDP (Port ' + CDP_PORT + ') ---');
  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_p3');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--disable-gpu',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1366,850',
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

    // Set auth cookie
    console.log('Setting nexilanka_admin_session cookie via CDP...');
    await sendCommand('Network.setCookie', {
      name: 'nexilanka_admin_session',
      value: session.token,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
    });

    // SCREENSHOT 1: /admin/pages (Page Content Manager)
    console.log('Navigating to /admin/pages...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/pages` });
    await sleep(3500); // Allow data fetch and UI rendering

    console.log('Capturing admin_page_manager.png...');
    const pageShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const pageShotPath = path.join(SCREENSHOT_DIR, 'admin_page_manager.png');
    fs.writeFileSync(pageShotPath, Buffer.from(pageShot.data, 'base64'));
    console.log(`✅ Saved: ${pageShotPath} (${fs.statSync(pageShotPath).size} bytes)`);

    // SCREENSHOT 2: /admin/sections (Homepage Section Editor)
    console.log('Navigating to /admin/sections...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/sections` });
    await sleep(3500);

    console.log('Capturing admin_section_editor.png...');
    const secShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const secShotPath = path.join(SCREENSHOT_DIR, 'admin_section_editor.png');
    fs.writeFileSync(secShotPath, Buffer.from(secShot.data, 'base64'));
    console.log(`✅ Saved: ${secShotPath} (${fs.statSync(secShotPath).size} bytes)`);

    // SCREENSHOT 3: /api/admin/preview?slug=/ (Live Draft Preview with Banner)
    console.log('Navigating to /api/admin/preview?slug=/ (Testing preview mode)...');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/api/admin/preview?slug=/` });
    await sleep(4000); // Allow redirect and public page load with banner

    console.log('Capturing draft_preview_banner.png...');
    const previewShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const previewShotPath = path.join(SCREENSHOT_DIR, 'draft_preview_banner.png');
    fs.writeFileSync(previewShotPath, Buffer.from(previewShot.data, 'base64'));
    console.log(`✅ Saved: ${previewShotPath} (${fs.statSync(previewShotPath).size} bytes)`);

    ws.close();
  } finally {
    chrome.kill();
    try {
      execSync(`powershell -Command "Get-Process -Name 'chrome' | Where-Object { $_.CommandLine -like '*${CDP_PORT}*' } | Stop-Process -Force"`, { stdio: 'ignore' });
    } catch {}
    console.log('Cleaned up Chrome process and temp files.');
  }

  console.log('\n================================================================');
  console.log('🎉 ALL MILESTONE 3 REGRESSION TESTS AND SCREENSHOTS COMPLETED!');
  console.log('================================================================');
}

runRegressionAndScreenshots().catch((err) => {
  console.error('FATAL REGRESSION/SCREENSHOT ERROR:', err);
  process.exit(1);
});
