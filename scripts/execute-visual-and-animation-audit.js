const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const PORT = 3001;
const CDP_PORT = 9245;
const BASE_URL = `http://localhost:${PORT}`;
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'evidence', 'visual-audit-20261120');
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
  { slug: '', name: 'home', title: 'Homepage' },
  { slug: 'about', name: 'about', title: 'About Us' },
  { slug: 'services', name: 'services', title: 'Services' },
  { slug: 'portfolio', name: 'portfolio', title: 'Portfolio' },
  { slug: 'products', name: 'products', title: 'Products' },
  { slug: 'insights', name: 'insights', title: 'Insights' },
  { slug: 'careers', name: 'careers', title: 'Careers' },
  { slug: 'contact', name: 'contact', title: 'Contact' },
];

async function runAudit() {
  console.log('================================================================');
  console.log('COMPLETE WEBSITE VISUAL & ANIMATION AUDIT SUITE');
  console.log(`Target: ${BASE_URL} (Dev Server)`);
  console.log(`Timestamp: ${new Date().toISOString()}`);
  console.log('================================================================');

  const tempProfileDir = path.join(__dirname, '..', 'data', 'temp_chrome_audit');
  if (!fs.existsSync(tempProfileDir)) fs.mkdirSync(tempProfileDir, { recursive: true });

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${tempProfileDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    const wsUrl = tabs[0].webSocketDebuggerUrl;
    const ws = new WebSocket(wsUrl);
    let messageId = 1;
    const pending = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg.result || msg.error);
        pending.delete(msg.id);
      }
    };

    await new Promise((resolve) => (ws.onopen = resolve));

    function sendCommand(method, params = {}) {
      const id = messageId++;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            reject(new Error(`CDP command timed out: ${method}`));
          }
        }, 30000);
        pending.set(id, (res) => {
          clearTimeout(timer);
          resolve(res);
        });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await sendCommand('Page.enable');
    await sendCommand('DOM.enable');
    await sendCommand('Network.enable');

    const auditResults = {
      timestamp: new Date().toISOString(),
      pages: {},
      mediaInventory: [],
      motionInventory: [],
      defects: [],
    };

    // Warm up routes first
    console.log('\nWarming up all 8 routes on dev server...');
    for (const page of PAGES) {
      await fetch(`${BASE_URL}/${page.slug}`);
    }

    // Inspect each page across all 4 viewports
    for (const page of PAGES) {
      const url = `${BASE_URL}/${page.slug}`;
      console.log(`\n------------------------------------------------------------`);
      console.log(`AUDITING PAGE: ${page.title} (${url})`);
      console.log(`------------------------------------------------------------`);

      auditResults.pages[page.name] = {
        title: page.title,
        slug: page.slug,
        viewports: {},
        sections: [],
      };

      for (const vp of VIEWPORTS) {
        console.log(`  Capturing Viewport: ${vp.name} (${vp.width}x${vp.height})...`);
        await sendCommand('Emulation.setDeviceMetricsOverride', {
          width: vp.width,
          height: vp.height,
          deviceScaleFactor: 1,
          mobile: vp.mobile,
        });

        await sendCommand('Page.navigate', { url });
        await sleep(2000);

        // Capture full-page screenshot
        const shot = await sendCommand('Page.captureScreenshot', {
          format: 'png',
          captureBeyondViewport: true,
        });

        const filename = `audit_${page.name}_${vp.name}.png`;
        const outPath = path.join(SCREENSHOT_DIR, filename);
        fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
        if (fs.existsSync(ARTIFACT_DIR)) {
          fs.writeFileSync(path.join(ARTIFACT_DIR, filename), Buffer.from(shot.data, 'base64'));
        }

        auditResults.pages[page.name].viewports[vp.name] = {
          screenshot: filename,
          width: vp.width,
          height: vp.height,
        };

        // On desktop viewport, run deep DOM extraction
        if (vp.name === 'desktop_1280x800') {
          const evalRes = await sendCommand('Runtime.evaluate', {
            expression: `(() => {
              const sections = [];
              const sectionEls = document.querySelectorAll('section');
              sectionEls.forEach((sec, idx) => {
                const id = sec.id || ('sec_' + idx);
                const rect = sec.getBoundingClientRect();
                const style = window.getComputedStyle(sec);
                const bgImage = style.backgroundImage;
                const bgColor = style.backgroundColor;
                const headingEl = sec.querySelector('h1, h2, h3');
                const heading = headingEl ? headingEl.innerText.trim() : '';

                // Images in section
                const imgs = [];
                sec.querySelectorAll('img').forEach((img, imgIdx) => {
                  imgs.push({
                    index: imgIdx,
                    src: img.src,
                    alt: img.alt || '',
                    naturalWidth: img.naturalWidth,
                    naturalHeight: img.naturalHeight,
                    displayWidth: img.clientWidth,
                    displayHeight: img.clientHeight,
                    loaded: img.complete && img.naturalWidth > 0,
                  });
                });

                // Videos in section
                const videos = [];
                sec.querySelectorAll('video, iframe').forEach((v, vIdx) => {
                  videos.push({
                    index: vIdx,
                    tag: v.tagName.toLowerCase(),
                    src: v.src || v.querySelector('source')?.src || '',
                  });
                });

                // Animations / motion attributes
                const hasAnimationClass = Array.from(sec.classList).some(c => c.includes('animate') || c.includes('transition') || c.includes('fade'));
                const dataset = Object.assign({}, sec.dataset);
                const hasDataMotion = Boolean(dataset.motion || dataset.animation);

                sections.push({
                  id,
                  index: idx,
                  heading,
                  rect: { width: Math.round(rect.width), height: Math.round(rect.height), top: Math.round(rect.top) },
                  hasBgImage: bgImage && bgImage !== 'none',
                  bgImage: bgImage && bgImage !== 'none' ? bgImage.substring(0, 100) : null,
                  bgColor,
                  imagesCount: imgs.length,
                  images: imgs,
                  videosCount: videos.length,
                  videos: videos,
                  hasAnimationClass,
                  dataset,
                  classes: Array.from(sec.classList).slice(0, 10),
                });
              });

              // Page-wide image check
              const allImages = Array.from(document.querySelectorAll('img')).map(img => ({
                src: img.src,
                alt: img.alt,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
                loaded: img.complete && img.naturalWidth > 0,
              }));

              // Check overflow
              const docWidth = document.documentElement.offsetWidth;
              const bodyWidth = document.body.scrollWidth;
              const hasHorizontalOverflow = bodyWidth > docWidth;

              return {
                sections,
                allImagesCount: allImages.length,
                brokenImagesCount: allImages.filter(i => !i.loaded).length,
                hasHorizontalOverflow,
                bodyWidth,
                docWidth,
              };
            })()`,
            returnByValue: true,
          });

          const pageData = evalRes.result?.value;
          if (pageData) {
            auditResults.pages[page.name].sections = pageData.sections;
            auditResults.pages[page.name].brokenImagesCount = pageData.brokenImagesCount;
            auditResults.pages[page.name].hasHorizontalOverflow = pageData.hasHorizontalOverflow;

            console.log(`    Sections Detected: ${pageData.sections.length}`);
            console.log(`    Total Images: ${pageData.allImagesCount} (Broken: ${pageData.brokenImagesCount})`);
            console.log(`    Horizontal Overflow: ${pageData.hasHorizontalOverflow}`);

            pageData.sections.forEach(s => {
              console.log(`      [Section ${s.index}] ID=${s.id.padEnd(16)} | Heading: "${s.heading.substring(0, 20)}" | Imgs=${s.imagesCount} | BgImg=${s.hasBgImage} | Motion=${s.hasAnimationClass}`);
            });
          }
        }
      }
    }

    // Capture Admin Visual Customization Modal
    console.log('\n------------------------------------------------------------');
    console.log('AUDITING ADMIN VISUAL CUSTOMIZATION MODAL CONTROLS');
    console.log('------------------------------------------------------------');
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

      // Capture Admin Sections List
      const adminShot = await sendCommand('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'audit_admin_sections_list.png'), Buffer.from(adminShot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'audit_admin_sections_list.png'), Buffer.from(adminShot.data, 'base64'));
      }
      console.log('  Saved: audit_admin_sections_list.png');

      // Click Edit on first section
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
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'audit_admin_customization_modal.png'), Buffer.from(modalShot.data, 'base64'));
      if (fs.existsSync(ARTIFACT_DIR)) {
        fs.writeFileSync(path.join(ARTIFACT_DIR, 'audit_admin_customization_modal.png'), Buffer.from(modalShot.data, 'base64'));
      }
      console.log('  Saved: audit_admin_customization_modal.png');
    }

    // Write audit results JSON
    fs.writeFileSync(
      path.join(SCREENSHOT_DIR, 'audit_summary.json'),
      JSON.stringify(auditResults, null, 2)
    );
    console.log(`\n✅ AUDIT RUN COMPLETE. JSON summary saved to: ${path.join(SCREENSHOT_DIR, 'audit_summary.json')}`);

    ws.close();
  } finally {
    chrome.kill();
  }
}

runAudit().catch(err => {
  console.error('Audit failed with error:', err);
  process.exit(1);
});
