const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9246; // Use port 9246 to avoid any conflict
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'post-enhancement-20261120');
if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const ARTIFACT_DIR = 'C:\\Users\\Dell\\.gemini\\antigravity-acp\\brain\\1c33902e-f062-46d4-91a9-eef921e4ee66';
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

const VIEWPORTS = [
  { name: 'mobile_375x812', width: 375, height: 812, mobile: true },
  { name: 'tablet_768x1024', width: 768, height: 1024, mobile: true },
  { name: 'desktop_1280x800', width: 1280, height: 800, mobile: false },
  { name: 'large_desktop_1440x900', width: 1440, height: 900, mobile: false },
];

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'about', path: '/about' },
  { name: 'services', path: '/services' },
  { name: 'portfolio', path: '/portfolio' },
  { name: 'products', path: '/products' },
  { name: 'insights', path: '/insights' },
  { name: 'careers', path: '/careers' },
  { name: 'contact', path: '/contact' },
];

async function main() {
  console.log('============================================================');
  console.log('NEXILANKA POST-ENHANCEMENT VISUAL & ANIMATION QA SUITE');
  console.log('============================================================');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Screenshot Dir: ${SCREENSHOT_DIR}`);

  // 1. Launch Headless Chrome with CDP
  console.log('\n[1/5] Launching Chrome CDP on port ' + CDP_PORT + '...');
  const chromeProc = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    '--no-sandbox',
    '--disable-gpu',
    '--disable-extensions',
    '--window-size=1440,900',
    '--hide-scrollbars',
  ]);

  chromeProc.on('error', (err) => {
    console.error('Failed to spawn Chrome:', err);
    process.exit(1);
  });

  await sleep(2500);

  let wsUrl = '';
  try {
    const list = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    console.log(`  CDP targets found: ${list.length}`);
    const pageTarget = list.find((t) => t.type === 'page') || list[0];
    wsUrl = pageTarget.webSocketDebuggerUrl;
    console.log(`  Target WebSocket URL: ${wsUrl}`);
  } catch (err) {
    console.error('Could not connect to Chrome CDP:', err.message);
    chromeProc.kill();
    process.exit(1);
  }

  // Connect native WebSocket (Node 20+ built-in)
  const ws = new WebSocket(wsUrl);
  let msgId = 1;
  const callbacks = new Map();

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        const { resolve, reject } = callbacks.get(msg.id);
        callbacks.delete(msg.id);
        if (msg.error) {
          reject(new Error(msg.error.message));
        } else {
          resolve(msg.result);
        }
      }
    } catch (e) {
      console.error('WS Parse Error:', e);
    }
  };

  await new Promise((resolve) => (ws.onopen = resolve));
  console.log('  WebSocket connection established.');

  function sendCommand(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = msgId++;
      callbacks.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  // Enable necessary domains
  await sendCommand('Page.enable');
  await sendCommand('DOM.enable');
  await sendCommand('Runtime.enable');
  await sendCommand('Emulation.setFocusEmulationEnabled', { enabled: true });

  const qaResults = {
    timestamp: new Date().toISOString(),
    environment: BASE_URL,
    pagesAudited: PAGES.length,
    viewportsAudited: VIEWPORTS.length,
    pages: {},
  };

  try {
    console.log('\n[2/5] Executing Visual QA Across All 8 Routes & 4 Viewports...');

    for (const page of PAGES) {
      console.log(`\n>>> Auditing Route: ${page.path} (${page.name})`);
      qaResults.pages[page.name] = {
        path: page.path,
        viewports: {},
      };

      for (const vp of VIEWPORTS) {
        console.log(`  Viewport: ${vp.name} (${vp.width}x${vp.height})`);

        // Set viewport metrics
        await sendCommand('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.mobile,
        });

        // Navigate to page
        await sendCommand('Page.navigate', { url: `${BASE_URL}${page.path}` });
        await sleep(1500);

        // Smooth scroll to bottom to trigger IntersectionObservers
        await sendCommand('Runtime.evaluate', {
          expression: `window.scrollTo({ top: document.body.scrollHeight / 2, behavior: 'smooth' });`,
        });
        await sleep(400);
        await sendCommand('Runtime.evaluate', {
          expression: `window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });`,
        });
        await sleep(500);
        await sendCommand('Runtime.evaluate', {
          expression: `window.scrollTo({ top: 0, behavior: 'instant' });`,
        });
        await sleep(300);

        // Capture full-page screenshot
        const layoutMetrics = await sendCommand('Page.getLayoutMetrics');
        const contentWidth = Math.ceil(layoutMetrics.contentSize ? layoutMetrics.contentSize.width : vp.width);
        const contentHeight = Math.ceil(layoutMetrics.contentSize ? layoutMetrics.contentSize.height : 2000);

        await sendCommand('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: contentHeight,
          deviceScaleFactor: 1,
          mobile: vp.mobile,
        });
        await sleep(300);

        const screenshot = await sendCommand('Page.captureScreenshot', {
          format: 'png',
          fromSurface: true,
          captureBeyondViewport: true,
        });

        const filename = `post_${page.name}_${vp.name}.png`;
        const localPath = path.join(SCREENSHOT_DIR, filename);
        fs.writeFileSync(localPath, Buffer.from(screenshot.data, 'base64'));

        // Mirror to artifact directory
        if (fs.existsSync(ARTIFACT_DIR)) {
          fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(screenshot.data, 'base64'));
        }

        console.log(`    Screenshot Saved: ${filename}`);

        // Restore viewport height
        await sendCommand('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.mobile,
        });

        // DOM inspection on desktop viewport
        if (vp.name === 'desktop_1280x800') {
          const evalRes = await sendCommand('Runtime.evaluate', {
            expression: `(() => {
              const allImages = Array.from(document.querySelectorAll('img')).map(img => ({
                src: img.src,
                alt: img.alt,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
                loaded: img.complete && img.naturalWidth > 0,
              }));

              const bgImages = Array.from(document.querySelectorAll('[data-testid="visual-bg-image"]')).map(el => ({
                style: el.getAttribute('style') || '',
              }));

              const splitRightLayouts = document.querySelectorAll('[data-testid="layout-content-left-media-right"]').length;
              const contentAboveMediaBelow = document.querySelectorAll('[data-testid="layout-content-above-media-below"]').length;
              const motionElements = document.querySelectorAll('.nexi-motion-animated, .nexi-stagger').length;

              const docWidth = document.documentElement.offsetWidth;
              const bodyWidth = document.body.scrollWidth;
              const hasHorizontalOverflow = bodyWidth > docWidth;

              return {
                allImagesCount: allImages.length,
                brokenImagesCount: allImages.filter(i => !i.loaded).length,
                images: allImages.map(i => ({ src: i.src.substring(0, 80), alt: i.alt, loaded: i.loaded })),
                bgImagesCount: bgImages.length,
                bgImages,
                splitRightLayouts,
                contentAboveMediaBelow,
                motionElements,
                hasHorizontalOverflow,
                bodyWidth,
                docWidth,
              };
            })()`,
            returnByValue: true,
          });

          const pageData = evalRes.result?.value;
          if (pageData) {
            qaResults.pages[page.name].metrics = pageData;
            console.log(`    Images: ${pageData.allImagesCount} (Broken: ${pageData.brokenImagesCount})`);
            console.log(`    Bg Images: ${pageData.bgImagesCount} | Split Layouts: ${pageData.splitRightLayouts} | Motion Nodes: ${pageData.motionElements}`);
            console.log(`    Horizontal Overflow: ${pageData.hasHorizontalOverflow} (body: ${pageData.bodyWidth}px, doc: ${pageData.docWidth}px)`);
          }
        }
      }
    }

    // 3. Accessibility & Prefers-Reduced-Motion Verification
    console.log('\n[3/5] Verifying prefers-reduced-motion accessibility...');
    await sendCommand('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await sendCommand('Page.navigate', { url: `${BASE_URL}/` });
    await sleep(1500);

    const reducedMotionCheck = await sendCommand('Runtime.evaluate', {
      expression: `(() => {
        const motionNodes = document.querySelectorAll('.nexi-motion-animated, .nexi-stagger');
        let allZeroAnimation = true;
        motionNodes.forEach(node => {
          const computed = window.getComputedStyle(node);
          if (computed.animationName !== 'none' && computed.animationPlayState === 'running') {
            allZeroAnimation = false;
          }
        });
        return {
          nodesCount: motionNodes.length,
          allAnimationsDisabled: allZeroAnimation,
        };
      })()`,
      returnByValue: true,
    });
    qaResults.reducedMotion = reducedMotionCheck.result?.value;
    console.log(`  Reduced-Motion Nodes Checked: ${qaResults.reducedMotion?.nodesCount}, All Disabled: ${qaResults.reducedMotion?.allAnimationsDisabled}`);

    // Clear emulated media
    await sendCommand('Emulation.setEmulatedMedia', { features: [] });

    // 4. Admin CMS Verification (Draft, Preview, Publish, Reset)
    console.log('\n[4/5] Auditing Admin CMS Workflow Controls...');
    const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'superadmin', password: 'Nexilanka@Admin2026!' }),
    });
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const tokenMatch = setCookie.match(/nexilanka_admin_session=([^;]+)/);
    const sessionToken = tokenMatch ? tokenMatch[1] : '';

    if (sessionToken) {
      await sendCommand('Network.setCookie', {
        name: 'nexilanka_admin_session',
        value: sessionToken,
        domain: 'localhost',
        path: '/',
        httpOnly: true,
        sameSite: 'Lax',
      });

      await sendCommand('Emulation.setDeviceMetricsOverride', {
        width: 1280,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      });

      await sendCommand('Page.navigate', { url: `${BASE_URL}/admin/sections` });
      await sleep(2500);

      const adminShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'post_admin_sections_list.png'), Buffer.from(adminShot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'post_admin_sections_list.png'), Buffer.from(adminShot.data, 'base64'));
      }
      console.log('  Saved: post_admin_sections_list.png');

      // Click Customize/Edit on first section
      await sendCommand('Runtime.evaluate', {
        expression: `(() => {
          const editBtns = document.querySelectorAll('button');
          for (const btn of editBtns) {
            if (btn.innerText.includes('Customize') || btn.innerText.includes('Edit')) {
              btn.click();
              return true;
            }
          }
          return false;
        })()`,
      });
      await sleep(1500);

      const modalShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'post_admin_customization_modal.png'), Buffer.from(modalShot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'post_admin_customization_modal.png'), Buffer.from(modalShot.data, 'base64'));
      }
      console.log('  Saved: post_admin_customization_modal.png');
    }

    // 5. Save Summary Results JSON
    console.log('\n[5/5] Generating Summary Evidence Report...');
    fs.writeFileSync(
      path.join(SCREENSHOT_DIR, 'post_enhancement_qa_summary.json'),
      JSON.stringify(qaResults, null, 2)
    );
    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.writeFileSync(
        path.join(ARTIFACT_DIR, 'post_enhancement_qa_summary.json'),
        JSON.stringify(qaResults, null, 2)
      );
    }
    console.log('  Saved: post_enhancement_qa_summary.json');
    console.log('\n============================================================');
    console.log('ALL POST-ENHANCEMENT QA RUNS AND EVIDENCE CAPTURES COMPLETE!');
    console.log('============================================================\n');
  } catch (err) {
    console.error('QA Execution error:', err);
  } finally {
    ws.close();
    chromeProc.kill();
  }
}

main();
