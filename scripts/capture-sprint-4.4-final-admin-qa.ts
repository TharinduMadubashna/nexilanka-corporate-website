import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';

const PORT = 3001;
const CDP_PORT = 9257;
const BASE_URL = `http://localhost:${PORT}`;
const EVIDENCE_DIR = path.join(process.cwd(), 'reports', 'evidence', 'sprint-4.4-final-verification');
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

async function runAdminResponsiveQA() {
  console.log('========================================================================');
  console.log('NEXILANKA CMS: RESPONSIVE ADMIN QA & CONSOLE LOG AUDIT');
  console.log('Target: /admin/media and /admin/inquiries at 1280px, 768px, 375px');
  console.log('========================================================================\n');

  // Authenticate as Super Admin
  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  const setCookieHeader = loginRes.headers.get('set-cookie') || '';
  const sessionToken = setCookieHeader.split('nexilanka_admin_session=')[1]?.split(';')[0];
  if (!sessionToken) throw new Error('Failed to obtain admin session token');

  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_final_admin');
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

  const consoleLogs: Array<{ page: string; level: string; text: string; timestamp: string }> = [];

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No Chrome tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;

    const ws = new WebSocket(wsUrl);
    let messageId = 1;
    const pending = new Map<number, (res: any) => void>();

    let currentPageName = 'init';

    ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)!(msg.result || msg.error);
        pending.delete(msg.id);
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args?.map((a: any) => a.value || a.description || '').join(' ');
        consoleLogs.push({
          page: currentPageName,
          level: msg.params.type,
          text,
          timestamp: new Date().toISOString(),
        });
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

    // Set admin cookie
    await sendCommand('Network.setCookie', {
      name: 'nexilanka_admin_session',
      value: sessionToken,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
    });

    async function setViewport(width: number, height: number, isMobile: boolean = false) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: isMobile,
      });
      await sleep(500);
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

    async function checkHorizontalOverflow(): Promise<{ hasOverflow: boolean; scrollWidth: number; clientWidth: number; badElements?: string[] }> {
      const res = await sendCommand('Runtime.evaluate', {
        expression: `(() => {
          var cw = document.documentElement.clientWidth;
          var sw = document.documentElement.scrollWidth;
          var bad = [];
          document.querySelectorAll('*').forEach(function(el) {
            if (el.scrollWidth > cw + 5 || el.getBoundingClientRect().right > cw + 5) {
              var tag = el.tagName.toLowerCase();
              var cls = (el.className && typeof el.className === 'string') ? el.className.slice(0, 40) : '';
              var id = el.id ? '#' + el.id : '';
              bad.push(tag + id + '.' + cls + ' (sw=' + el.scrollWidth + ', right=' + Math.round(el.getBoundingClientRect().right) + ')');
            }
          });
          return {
            hasOverflow: sw > cw,
            scrollWidth: sw,
            clientWidth: cw,
            badElements: bad.slice(0, 5)
          };
        })()`,
        returnByValue: true,
      });
      return res?.result?.value || { hasOverflow: false, scrollWidth: 0, clientWidth: 0 };
    }

    async function takeScreenshot(fileName: string) {
      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(EVIDENCE_DIR, fileName);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      console.log(`✅ Saved screenshot: ${fileName} (${fs.statSync(outPath).size} bytes)`);
    }

    // ========================================================================
    // 1. /admin/media RESPONSIVE TESTING
    // ========================================================================
    console.log('\n--- AUDITING /admin/media ---');
    currentPageName = '/admin/media';

    // 1.1 Desktop 1280x800
    console.log('Testing /admin/media at 1280x800 (Desktop)...');
    await setViewport(1280, 800, false);
    await navigateAndVerify(
      `${BASE_URL}/admin/media`,
      '() => document.body.innerText.includes("Media Library")'
    );
    const mediaDesktopOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${mediaDesktopOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${mediaDesktopOverflow.scrollWidth}px vs ${mediaDesktopOverflow.clientWidth}px)`);
    if (mediaDesktopOverflow.badElements?.length) console.log('   Bad elements:', mediaDesktopOverflow.badElements);
    await takeScreenshot('admin_media_1280x800_desktop.png');

    // 1.2 Tablet 768x1024
    console.log('Testing /admin/media at 768x1024 (Tablet)...');
    await setViewport(768, 1024, false);
    await sleep(1000);
    const mediaTabletOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${mediaTabletOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${mediaTabletOverflow.scrollWidth}px vs ${mediaTabletOverflow.clientWidth}px)`);
    if (mediaTabletOverflow.badElements?.length) console.log('   Bad elements:', mediaTabletOverflow.badElements);
    await takeScreenshot('admin_media_768x1024_tablet.png');

    // 1.3 Mobile 375x812
    console.log('Testing /admin/media at 375x812 (Mobile)...');
    await setViewport(375, 812, true);
    await sleep(1000);
    const mediaMobileOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${mediaMobileOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${mediaMobileOverflow.scrollWidth}px vs ${mediaMobileOverflow.clientWidth}px)`);
    if (mediaMobileOverflow.badElements?.length) console.log('   Bad elements:', mediaMobileOverflow.badElements);
    await takeScreenshot('admin_media_375x812_mobile.png');

    // ========================================================================
    // 2. /admin/inquiries RESPONSIVE TESTING
    // ========================================================================
    console.log('\n--- AUDITING /admin/inquiries ---');
    currentPageName = '/admin/inquiries';

    // 2.1 Desktop 1280x800
    console.log('Testing /admin/inquiries at 1280x800 (Desktop)...');
    await setViewport(1280, 800, false);
    await navigateAndVerify(
      `${BASE_URL}/admin/inquiries`,
      '() => document.body.innerText.includes("Contact Inquiries")'
    );
    const inqDesktopOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${inqDesktopOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${inqDesktopOverflow.scrollWidth}px vs ${inqDesktopOverflow.clientWidth}px)`);
    await takeScreenshot('admin_inquiries_1280x800_desktop.png');

    // 2.2 Tablet 768x1024
    console.log('Testing /admin/inquiries at 768x1024 (Tablet)...');
    await setViewport(768, 1024, false);
    await sleep(1000);
    const inqTabletOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${inqTabletOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${inqTabletOverflow.scrollWidth}px vs ${inqTabletOverflow.clientWidth}px)`);
    await takeScreenshot('admin_inquiries_768x1024_tablet.png');

    // 2.3 Mobile 375x812
    console.log('Testing /admin/inquiries at 375x812 (Mobile)...');
    await setViewport(375, 812, true);
    await sleep(1000);
    const inqMobileOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${inqMobileOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${inqMobileOverflow.scrollWidth}px vs ${inqMobileOverflow.clientWidth}px)`);
    await takeScreenshot('admin_inquiries_375x812_mobile.png');

    ws.close();

    // Save console logs
    const logsPath = path.join(EVIDENCE_DIR, 'browser_console_logs.json');
    fs.writeFileSync(logsPath, JSON.stringify(consoleLogs, null, 2));
    console.log(`\n✅ Saved browser console logs (${consoleLogs.length} entries) to: ${logsPath}`);

    // Summary of horizontal overflow audits
    const overflowReport = {
      media: {
        desktop_1280: mediaDesktopOverflow,
        tablet_768: mediaTabletOverflow,
        mobile_375: mediaMobileOverflow,
      },
      inquiries: {
        desktop_1280: inqDesktopOverflow,
        tablet_768: inqTabletOverflow,
        mobile_375: inqMobileOverflow,
      },
    };
    const overflowPath = path.join(EVIDENCE_DIR, 'horizontal_overflow_audit.json');
    fs.writeFileSync(overflowPath, JSON.stringify(overflowReport, null, 2));
    console.log(`✅ Saved horizontal overflow audit to: ${overflowPath}`);

    console.log('\n🎉 RESPONSIVE ADMIN QA & AUDIT COMPLETED SUCCESSFULLY!');
  } finally {
    try {
      chrome.kill('SIGKILL');
    } catch {}
    try {
      if (fs.existsSync(userDataDir)) {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      }
    } catch {}
  }
}

runAdminResponsiveQA().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
