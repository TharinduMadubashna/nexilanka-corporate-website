import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { spawn } from 'child_process';

const PORT = 3001;
const BASE_URL = `http://localhost:${PORT}`;
const CDP_PORT = 9260;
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
  console.log('========================================================');
  console.log('STEP 1: DATABASE QUERY INSPECTION');
  console.log('========================================================');

  const dbPath = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
  const db = new Database(dbPath);

  const mediaCount = (db.prepare('SELECT count(*) as count FROM media_files').get() as any).count;
  const inqCount = (db.prepare('SELECT count(*) as count FROM contact_inquiries').get() as any).count;
  console.log(`Database media_files rows: ${mediaCount}`);
  console.log(`Database contact_inquiries rows: ${inqCount}`);

  const mediaRows = db.prepare('SELECT id, file_name, mime_type, file_size FROM media_files LIMIT 3').all();
  console.log('Media sample rows:', JSON.stringify(mediaRows, null, 2));

  const inqRows = db.prepare('SELECT id, full_name, email, status FROM contact_inquiries LIMIT 3').all();
  console.log('Inquiry sample rows:', JSON.stringify(inqRows, null, 2));

  console.log('\n========================================================');
  console.log('STEP 2: DIRECT API FETCH INSPECTION');
  console.log('========================================================');

  const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
  });
  console.log(`Login status: ${loginRes.status}`);
  const setCookie = loginRes.headers.get('set-cookie') || '';
  const sessionToken = setCookie.split('nexilanka_admin_session=')[1]?.split(';')[0];
  console.log(`Session token obtained: ${sessionToken ? 'YES' : 'NO'}`);

  const mediaApiRes = await fetch(`${BASE_URL}/api/admin/media?page=1&limit=20`, {
    headers: { Cookie: `nexilanka_admin_session=${sessionToken}` },
  });
  console.log(`GET /api/admin/media status: ${mediaApiRes.status}`);
  const mediaApiData = await mediaApiRes.json();
  console.log('Media API keys:', Object.keys(mediaApiData));
  console.log(`Media items count returned: ${mediaApiData.items?.length || 0}`);
  console.log('Media pagination:', mediaApiData.pagination);

  const inqApiRes = await fetch(`${BASE_URL}/api/admin/inquiries?page=1&limit=20`, {
    headers: { Cookie: `nexilanka_admin_session=${sessionToken}` },
  });
  console.log(`GET /api/admin/inquiries status: ${inqApiRes.status}`);
  const inqApiData = await inqApiRes.json();
  console.log('Inquiry API keys:', Object.keys(inqApiData));
  console.log(`Inquiry items count returned: ${inqApiData.items?.length || 0}`);
  console.log('Inquiry metrics:', inqApiData.metrics);

  console.log('\n========================================================');
  console.log('STEP 3: HEADLESS CHROME RUNTIME & NETWORK TRACE');
  console.log('========================================================');

  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_diagnose');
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
    const wsUrl = tabs[0].webSocketDebuggerUrl;

    const ws = new (globalThis as any).WebSocket(wsUrl);
    let messageId = 1;
    const pending = new Map<number, (res: any) => void>();

    const networkRequests: Array<{ url: string; method: string; status?: number; mime?: string; error?: string }> = [];
    const consoleLogs: Array<{ level: string; text: string }> = [];

    ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)!(msg.result || msg.error);
        pending.delete(msg.id);
      }

      if (msg.method === 'Network.requestWillBeSent') {
        networkRequests.push({
          url: msg.params.request.url,
          method: msg.params.request.method,
        });
      }
      if (msg.method === 'Network.responseReceived') {
        const url = msg.params.response.url;
        if (url.includes('/api/admin/')) {
          console.log(`[NETWORK RESPONSE] ${msg.params.response.status} ${url}`);
        }
        const found = networkRequests.find((r) => r.url === url);
        if (found) {
          found.status = msg.params.response.status;
          found.mime = msg.params.response.mimeType;
        }
      }
      if (msg.method === 'Network.loadingFailed') {
        const found = networkRequests.find((r) => r.url === msg.params.requestId);
        if (found) {
          found.error = msg.params.errorText;
        }
      }
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args?.map((a: any) => a.value || a.description || '').join(' ');
        consoleLogs.push({ level: msg.params.type, text });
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

    // Navigate to /admin/login first and execute login directly in page context so browser has full native cookie
    console.log('\n--- LOGGING IN VIA /admin/login PAGE CONTEXT ---');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/login` });
    await sleep(1500);

    const loginPageRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
        });
        const data = await res.json();
        return { status: res.status, data };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('In-page login result:', loginPageRes?.result?.value);

    console.log('\n--- NAVIGATING TO /admin/media ---');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/media` });

    for (let t = 1; t <= 6; t++) {
      await sleep(500);
      const evalRes = await sendCommand('Runtime.evaluate', {
        expression: `({
          text: document.body.innerText.slice(0, 150).replace(/\\n/g, ' '),
          isLoadingVisible: !!document.body.innerText.includes('Loading media files...'),
          isZeroAssetsVisible: !!document.body.innerText.includes('No media assets found'),
          cardCount: document.querySelectorAll('.aspect-square').length,
          title: document.title
        })`,
        returnByValue: true,
      });
      console.log(`[t = ${t * 500}ms] /admin/media state:`, evalRes?.result?.value);
    }

    console.log('\n--- NAVIGATING TO /admin/inquiries ---');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/inquiries` });

    for (let t = 1; t <= 6; t++) {
      await sleep(500);
      const evalRes = await sendCommand('Runtime.evaluate', {
        expression: `({
          text: document.body.innerText.slice(0, 150).replace(/\\n/g, ' '),
          isLoadingVisible: !!document.body.innerText.includes('Loading customer inquiries...'),
          isZeroInquiriesVisible: !!document.body.innerText.includes('No inquiries found'),
          cardCount: document.querySelectorAll('[class*="border-slate-200 p-5"]').length,
          title: document.title
        })`,
        returnByValue: true,
      });
      console.log(`[t = ${t * 500}ms] /admin/inquiries state:`, evalRes?.result?.value);
    }

    console.log('\n--- FILTERED NETWORK REQUESTS TO /api/admin/ ---');
    const adminApiReqs = networkRequests.filter((r) => r.url.includes('/api/admin/'));
    console.log(JSON.stringify(adminApiReqs, null, 2));

    console.log('\n--- BROWSER CONSOLE LOGS ---');
    console.log(JSON.stringify(consoleLogs.slice(0, 10), null, 2));

    ws.close();
  } finally {
    chrome.kill();
  }
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
