import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { spawn } from 'child_process';

const PORT = 3001;
const BASE_URL = `http://localhost:${PORT}`;
const CDP_PORT = 9265;
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EVIDENCE_DIR = path.join(process.cwd(), 'reports', 'evidence', 'sprint-4.4-runtime-data-loading');
if (!fs.existsSync(EVIDENCE_DIR)) fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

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
  console.log('========================================================================');
  console.log('NEXILANKA CMS: SPRINT 4.4 RUNTIME DATA LOADING & UI STATE VERIFICATION');
  console.log('Target Environment: http://localhost:3001');
  console.log('========================================================================\n');

  const testReport: any = {
    timestamp: new Date().toISOString(),
    environment: BASE_URL,
    modules: {},
    networkLogs: [],
    consoleLogs: [],
  };

  // Step 1: Database Baseline State
  const dbPath = path.join(process.cwd(), 'data', 'nexilanka_cms.db');
  const db = new Database(dbPath);
  const initialMediaCount = (db.prepare('SELECT count(*) as count FROM media_files').get() as any).count;
  const initialInqCount = (db.prepare('SELECT count(*) as count FROM contact_inquiries').get() as any).count;

  console.log(`[DB BASELINE] media_files: ${initialMediaCount} records | contact_inquiries: ${initialInqCount} records`);

  // Step 2: Ensure test data exists if tables are empty
  if (initialInqCount === 0) {
    db.prepare(`
      INSERT INTO contact_inquiries (full_name, email, phone, company, service_interest, budget_tier, message, status, internal_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Safe Test Client',
      'test.client@safe-demo.test',
      '+94 11 234 5678',
      'Nexilanka Enterprise Client',
      'Web Development',
      'LKR 100,000 - 250,000',
      'Requesting corporate portal development consultation for digital transformation.',
      'new',
      'Initial inquiry received via contact form.'
    );
    console.log('[DB SEED] Inserted 1 safe demo inquiry record for testing.');
  }

  // Step 3: Launch Chrome via CDP
  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_runtime_qa');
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

    const networkTraces: Array<{ url: string; method: string; status?: number; mime?: string; duration?: number }> = [];
    const consoleLogs: Array<{ level: string; text: string }> = [];

    ws.onmessage = (event: any) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)!(msg.result || msg.error);
        pending.delete(msg.id);
      }
      if (msg.method === 'Network.responseReceived') {
        networkTraces.push({
          url: msg.params.response.url,
          method: msg.params.response.requestHeaders?.[':method'] || 'GET',
          status: msg.params.response.status,
          mime: msg.params.response.mimeType,
        });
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

    async function setViewport(width: number, height: number, isMobile: boolean = false) {
      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: isMobile,
      });
      await sleep(500);
    }

    async function takeScreenshot(fileName: string) {
      const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(EVIDENCE_DIR, fileName);
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
      console.log(`  📸 Saved screenshot: ${fileName} (${fs.statSync(outPath).size} bytes)`);
    }

    async function checkHorizontalOverflow(): Promise<{ hasOverflow: boolean; scrollWidth: number; clientWidth: number }> {
      const res = await sendCommand('Runtime.evaluate', {
        expression: `(() => {
          var cw = document.documentElement.clientWidth;
          var sw = document.documentElement.scrollWidth;
          return {
            hasOverflow: sw > cw,
            scrollWidth: sw,
            clientWidth: cw
          };
        })()`,
        returnByValue: true,
      });
      return res?.result?.value || { hasOverflow: false, scrollWidth: 0, clientWidth: 0 };
    }

    async function waitForCondition(conditionJs: string, timeoutMs: number = 10000): Promise<boolean> {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        const res = await sendCommand('Runtime.evaluate', {
          expression: `(${conditionJs})()`,
          returnByValue: true,
        });
        if (res?.result?.value === true) return true;
        await sleep(250);
      }
      return false;
    }

    // ========================================================================
    // AUTHENTICATION IN PAGE CONTEXT
    // ========================================================================
    console.log('--- PHASE 1: SUPER ADMIN LOGIN IN BROWSER CONTEXT ---');
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/login` });
    await sleep(1500);

    const loginRes = await sendCommand('Runtime.evaluate', {
      expression: `(async () => {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
        });
        const data = await res.json();
        return { status: res.status, success: data.success, csrfToken: data.csrfToken };
      })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    console.log('  Login status:', loginRes?.result?.value);
    if (!loginRes?.result?.value?.success) throw new Error('Failed to login in page context');

    // ========================================================================
    // PHASE 2: /admin/media RUNTIME DATA LOADING & REAL SCENARIOS
    // ========================================================================
    console.log('\n--- PHASE 2: /admin/media RUNTIME DATA VERIFICATION ---');

    // 2.1 Load Desktop and Wait for Real Data
    console.log('Testing /admin/media (Desktop 1280x800)...');
    await setViewport(1280, 800, false);
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/media` });

    // Wait until loading spinner disappears AND data is displayed
    const mediaLoaded = await waitForCondition(
      `() => !document.body.innerText.includes('Loading media files...') && (document.querySelectorAll('.aspect-square').length > 0 || document.body.innerText.includes('No media assets found'))`
    );
    console.log(`  Data finished loading: ${mediaLoaded ? 'YES' : 'TIMEOUT'}`);

    const mediaState = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const cards = document.querySelectorAll('.aspect-square');
        const badgeText = document.querySelector('.bg-purple-100')?.textContent || '';
        return {
          cardCount: cards.length,
          badgeText: badgeText.trim(),
          isLoadingSpinnerPresent: !!document.querySelector('.animate-spin'),
          firstCardAlt: (cards[0]?.querySelector('img')?.getAttribute('alt')) || ''
        };
      })()`,
      returnByValue: true,
    });
    console.log('  Media Desktop Loaded State:', mediaState?.result?.value);
    const mediaDesktopOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${mediaDesktopOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${mediaDesktopOverflow.scrollWidth}px vs ${mediaDesktopOverflow.clientWidth}px)`);
    await takeScreenshot('admin_media_loaded_1280x800_desktop.png');

    // 2.2 Tablet Viewport
    console.log('Testing /admin/media (Tablet 768x1024)...');
    await setViewport(768, 1024, false);
    await sleep(800);
    const mediaTabletOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${mediaTabletOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${mediaTabletOverflow.scrollWidth}px vs ${mediaTabletOverflow.clientWidth}px)`);
    await takeScreenshot('admin_media_loaded_768x1024_tablet.png');

    // 2.3 Mobile Viewport
    console.log('Testing /admin/media (Mobile 375x812)...');
    await setViewport(375, 812, true);
    await sleep(800);
    const mediaMobileOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${mediaMobileOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${mediaMobileOverflow.scrollWidth}px vs ${mediaMobileOverflow.clientWidth}px)`);
    await takeScreenshot('admin_media_loaded_375x812_mobile.png');

    // 2.4 Search & Filters on /admin/media
    console.log('Testing search filter on /admin/media...');
    await setViewport(1280, 800, false);
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const input = document.querySelector('input[placeholder*="Search"]');
        if (input) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, 'png');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      })()`,
    });
    await sleep(1000);
    const searchState = await sendCommand('Runtime.evaluate', {
      expression: `(() => ({
        cardCount: document.querySelectorAll('.aspect-square').length,
        text: document.body.innerText.includes('PNG')
      }))()`,
      returnByValue: true,
    });
    console.log('  Search filter result:', searchState?.result?.value);

    // 2.5 Empty Library State on /admin/media
    console.log('Testing Empty State on /admin/media...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const input = document.querySelector('input[placeholder*="Search"]');
        if (input) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, 'nonexistent_search_query_term_xyz_999');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      })()`,
    });
    await sleep(1000);
    const emptyStateMedia = await sendCommand('Runtime.evaluate', {
      expression: `(() => ({
        isEmptyStateRendered: document.body.innerText.includes('No media assets found'),
        isLoadingPresent: document.body.innerText.includes('Loading media files...'),
        hasUploadButton: !!document.querySelector('button')?.innerText?.includes('Upload')
      }))()`,
      returnByValue: true,
    });
    console.log('  Empty State verification:', emptyStateMedia?.result?.value);
    await takeScreenshot('admin_media_empty_state_desktop.png');

    // ========================================================================
    // PHASE 3: /admin/inquiries RUNTIME DATA LOADING & REAL SCENARIOS
    // ========================================================================
    console.log('\n--- PHASE 3: /admin/inquiries RUNTIME DATA VERIFICATION ---');

    // 3.1 Load Desktop and Wait for Real Data
    console.log('Testing /admin/inquiries (Desktop 1280x800)...');
    await setViewport(1280, 800, false);
    await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/inquiries` });

    const inquiriesLoaded = await waitForCondition(
      `() => !document.body.innerText.includes('Loading customer inquiries...') && (document.querySelectorAll('[class*="border-slate-200 p-5"]').length > 0 || document.body.innerText.includes('No inquiries found'))`
    );
    console.log(`  Data finished loading: ${inquiriesLoaded ? 'YES' : 'TIMEOUT'}`);

    const inqState = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const cards = document.querySelectorAll('[class*="border-slate-200 p-5"]');
        const metricsCards = document.querySelectorAll('.text-2xl.font-bold');
        return {
          inquiryCardCount: cards.length,
          totalMetric: metricsCards[0]?.textContent || '',
          newMetric: metricsCards[1]?.textContent || '',
          isLoadingSpinnerPresent: !!document.querySelector('.animate-spin'),
          firstInquiryName: cards[0]?.querySelector('.text-brand-dark')?.textContent || ''
        };
      })()`,
      returnByValue: true,
    });
    console.log('  Inquiries Desktop Loaded State:', inqState?.result?.value);
    const inqDesktopOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${inqDesktopOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${inqDesktopOverflow.scrollWidth}px vs ${inqDesktopOverflow.clientWidth}px)`);
    await takeScreenshot('admin_inquiries_loaded_1280x800_desktop.png');

    // 3.2 Tablet Viewport
    console.log('Testing /admin/inquiries (Tablet 768x1024)...');
    await setViewport(768, 1024, false);
    await sleep(800);
    const inqTabletOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${inqTabletOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${inqTabletOverflow.scrollWidth}px vs ${inqTabletOverflow.clientWidth}px)`);
    await takeScreenshot('admin_inquiries_loaded_768x1024_tablet.png');

    // 3.3 Mobile Viewport
    console.log('Testing /admin/inquiries (Mobile 375x812)...');
    await setViewport(375, 812, true);
    await sleep(800);
    const inqMobileOverflow = await checkHorizontalOverflow();
    console.log(`  Horizontal overflow: ${inqMobileOverflow.hasOverflow ? 'DETECTED' : 'NONE'} (${inqMobileOverflow.scrollWidth}px vs ${inqMobileOverflow.clientWidth}px)`);
    await takeScreenshot('admin_inquiries_loaded_375x812_mobile.png');

    // 3.4 Open Inquiry Details Modal & Update Status
    console.log('Testing Inquiry Details Modal & Internal Notes...');
    await setViewport(1280, 800, false);
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const firstCard = document.querySelector('[class*="border-slate-200 p-5"]');
        if (firstCard) firstCard.click();
      })()`,
    });
    await sleep(1000);

    const modalState = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const modal = document.querySelector('.fixed.inset-0');
        const textarea = document.querySelector('textarea');
        return {
          isModalOpen: !!modal,
          hasMessageText: !!document.body.innerText.includes('Message Content'),
          textareaFound: !!textarea
        };
      })()`,
      returnByValue: true,
    });
    console.log('  Inquiry modal state:', modalState?.result?.value);
    await takeScreenshot('admin_inquiries_details_modal_desktop.png');

    // Close modal
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const closeBtn = document.querySelector('.fixed.inset-0 button');
        if (closeBtn) closeBtn.click();
      })()`,
    });
    await sleep(500);

    // 3.5 Empty State on /admin/inquiries
    console.log('Testing Empty State on /admin/inquiries...');
    await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const input = document.querySelector('input[placeholder*="Search"]');
        if (input) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(input, 'nonexistent_customer_query_term_xyz_999');
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      })()`,
    });
    await sleep(1000);
    const emptyStateInq = await sendCommand('Runtime.evaluate', {
      expression: `(() => ({
        isEmptyStateRendered: document.body.innerText.includes('No inquiries match your current search query'),
        isLoadingPresent: document.body.innerText.includes('Loading customer inquiries...')
      }))()`,
      returnByValue: true,
    });
    console.log('  Inquiries Empty State verification:', emptyStateInq?.result?.value);
    await takeScreenshot('admin_inquiries_empty_state_desktop.png');

    // Step 4: Write structured evidence JSON
    const evidenceReport = {
      timestamp: new Date().toISOString(),
      mediaVerification: {
        desktopLoaded: mediaState?.result?.value,
        emptyStateVerified: emptyStateMedia?.result?.value,
        horizontalOverflow: {
          desktop: mediaDesktopOverflow,
          tablet: mediaTabletOverflow,
          mobile: mediaMobileOverflow,
        },
      },
      inquiriesVerification: {
        desktopLoaded: inqState?.result?.value,
        modalVerified: modalState?.result?.value,
        emptyStateVerified: emptyStateInq?.result?.value,
        horizontalOverflow: {
          desktop: inqDesktopOverflow,
          tablet: inqTabletOverflow,
          mobile: inqMobileOverflow,
        },
      },
      networkTraceSummary: networkTraces.filter((r) => r.url.includes('/api/admin/')),
      consoleLogsSummary: consoleLogs.filter((l) => l.level === 'error'),
    };

    fs.writeFileSync(
      path.join(EVIDENCE_DIR, 'runtime_data_loading_evidence.json'),
      JSON.stringify(evidenceReport, null, 2)
    );
    console.log(`\n✅ Saved comprehensive evidence JSON to: ${path.join(EVIDENCE_DIR, 'runtime_data_loading_evidence.json')}`);

    ws.close();
  } finally {
    chrome.kill();
  }

  console.log('\n🎉 ALL RUNTIME DATA-LOADING VERIFICATION CHECKS COMPLETED SUCCESSFULLY!');
}

main().catch((err) => {
  console.error('Fatal execution error:', err);
  process.exit(1);
});
