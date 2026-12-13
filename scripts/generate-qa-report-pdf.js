const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');

const CDP_PORT = 9245;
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

function parseMarkdownToHtml(md) {
  const lines = md.split('\n');
  let html = '';
  let inTable = false;
  let inCode = false;

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    // Code blocks
    if (line.startsWith('```')) {
      if (inCode) {
        html += '</pre>\n';
        inCode = false;
      } else {
        html += '<pre class="code-block">';
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      html += line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '\n';
      continue;
    }

    // Headers
    if (line.startsWith('# ')) {
      html += `<h1>${formatInline(line.slice(2))}</h1>\n`;
      continue;
    }
    if (line.startsWith('## ')) {
      html += `<h2>${formatInline(line.slice(3))}</h2>\n`;
      continue;
    }
    if (line.startsWith('### ')) {
      html += `<h3>${formatInline(line.slice(4))}</h3>\n`;
      continue;
    }
    if (line.startsWith('#### ')) {
      html += `<h4>${formatInline(line.slice(5))}</h4>\n`;
      continue;
    }

    // Horizontal Rule
    if (line.trim() === '---') {
      html += '<hr />\n';
      continue;
    }

    // Tables
    if (line.includes('|')) {
      const parts = line.split('|').map((s) => s.trim()).filter((s, idx, arr) => idx > 0 && idx < arr.length);
      if (parts.length > 0) {
        if (!inTable) {
          inTable = true;
          html += '<table>\n<thead>\n<tr>';
          for (const th of parts) {
            html += `<th>${formatInline(th)}</th>`;
          }
          html += '</tr>\n</thead>\n<tbody>\n';
          continue;
        } else {
          if (parts[0].startsWith('---') || parts[0].startsWith(':---')) {
            continue; // Divider row
          }
          html += '<tr>';
          for (const td of parts) {
            html += `<td>${formatInline(td)}</td>`;
          }
          html += '</tr>\n';
          continue;
        }
      }
    } else {
      if (inTable) {
        html += '</tbody>\n</table>\n';
        inTable = false;
      }
    }

    // Lists
    if (line.startsWith('- ') || line.startsWith('* ')) {
      html += `<ul><li>${formatInline(line.slice(2))}</li></ul>\n`;
      continue;
    }
    const numMatch = line.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      html += `<ol start="${numMatch[1]}"><li>${formatInline(numMatch[2])}</li></ol>\n`;
      continue;
    }

    // Paragraph
    if (line.trim() !== '') {
      html += `<p>${formatInline(line)}</p>\n`;
    }
  }

  if (inTable) html += '</tbody>\n</table>\n';
  return html;
}

function formatInline(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

async function main() {
  console.log('=== NEXILANKA CMS: EXECUTIVE PDF REPORT GENERATOR ===');
  const mdPath = path.join(__dirname, '..', 'reports', 'MILESTONE_3_FINAL_COMPLETE_AUDIT_REPORT.md');
  const outPdfPath = path.join(__dirname, '..', 'reports', 'MILESTONE_3_FINAL_COMPLETE_AUDIT_REPORT.pdf');
  
  if (!fs.existsSync(mdPath)) {
    throw new Error(`Markdown report file not found at: ${mdPath}`);
  }

  const mdContent = fs.readFileSync(mdPath, 'utf8');
  const bodyHtml = parseMarkdownToHtml(mdContent);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>NEXILANKA CMS: MILESTONE 3 FINAL COMPLETE AUDIT & SIGNOFF REPORT</title>
<style>
  @page {
    size: A4;
    margin: 16mm 14mm 16mm 14mm;
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    background: #ffffff;
    line-height: 1.5;
    font-size: 9.5pt;
    margin: 0;
    padding: 0;
  }
  h1 {
    font-size: 18pt;
    color: #0A2540;
    margin-top: 0;
    margin-bottom: 4pt;
    font-weight: 800;
    border-bottom: 2.5pt solid #00D4B2;
    padding-bottom: 6pt;
  }
  h2 {
    font-size: 12.5pt;
    color: #0A2540;
    margin-top: 14pt;
    margin-bottom: 6pt;
    font-weight: 700;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 3pt;
  }
  h3 {
    font-size: 10.5pt;
    color: #0F3B66;
    margin-top: 10pt;
    margin-bottom: 4pt;
    font-weight: 600;
  }
  p {
    margin: 4pt 0 6pt 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8pt 0;
    font-size: 8.5pt;
    page-break-inside: avoid;
  }
  th {
    background-color: #0A2540;
    color: #ffffff;
    font-weight: 700;
    text-align: left;
    padding: 5pt 7pt;
    border: 1px solid #0A2540;
  }
  td {
    padding: 4.5pt 7pt;
    border: 1px solid #cbd5e1;
    vertical-align: top;
  }
  tr:nth-child(even) td {
    background-color: #f8fafc;
  }
  .code-block {
    background-color: #0f172a;
    color: #f8fafc;
    padding: 8pt 10pt;
    border-radius: 4pt;
    font-family: "Cascadia Code", Consolas, Monaco, monospace;
    font-size: 8pt;
    line-height: 1.4;
    overflow-x: hidden;
    white-space: pre-wrap;
    margin: 6pt 0;
  }
  .inline-code {
    background-color: #f1f5f9;
    color: #0f172a;
    padding: 1pt 3pt;
    border-radius: 3pt;
    font-family: "Cascadia Code", Consolas, monospace;
    font-size: 8pt;
    border: 1px solid #e2e8f0;
  }
  ul, ol {
    margin: 3pt 0 6pt 16pt;
    padding: 0;
  }
  li {
    margin-bottom: 2pt;
  }
  hr {
    border: none;
    border-top: 1px solid #e2e8f0;
    margin: 10pt 0;
  }
  .header-tag {
    display: inline-block;
    background-color: #00D4B2;
    color: #0A2540;
    font-weight: 800;
    font-size: 8pt;
    padding: 2pt 6pt;
    border-radius: 3pt;
    margin-bottom: 6pt;
    text-transform: uppercase;
    letter-spacing: 0.5pt;
  }
</style>
</head>
<body>
  <div class="header-tag">Official Executive Quality Assurance & Audit Report</div>
  ${bodyHtml}
</body>
</html>`;

  const tempHtmlPath = path.join(__dirname, '..', 'data', 'temp_master_audit_report.html');
  fs.writeFileSync(tempHtmlPath, fullHtml, 'utf8');

  const userDataDir = path.join(__dirname, '..', 'data', 'temp_chrome_pdf_master');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  console.log(`Launching headless Chrome on CDP port ${CDP_PORT}...`);
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No Chrome tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;

    const ws = new WebSocket(wsUrl);
    let id = 1;
    const callbacks = new Map();

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        const { resolve, reject } = callbacks.get(msg.id);
        callbacks.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      }
    };

    await new Promise((res) => (ws.onopen = res));

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const msgId = id++;
        callbacks.set(msgId, { resolve, reject });
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await send('Page.enable');

    const fileUrl = 'file:///' + tempHtmlPath.replace(/\\/g, '/');
    console.log('Navigating to generated HTML report:', fileUrl);
    await send('Page.navigate', { url: fileUrl });
    await sleep(2000);

    console.log('Printing to PDF via Chrome DevTools Protocol...');
    const pdfResult = await send('Page.printToPDF', {
      printBackground: true,
      paperWidth: 8.27, // A4
      paperHeight: 11.69,
      marginTop: 0.5,
      marginBottom: 0.5,
      marginLeft: 0.5,
      marginRight: 0.5,
      preferCSSPageSize: true
    });

    const pdfBuffer = Buffer.from(pdfResult.data, 'base64');
    fs.writeFileSync(outPdfPath, pdfBuffer);
    console.log(`✓ PDF Generated successfully: ${outPdfPath} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);

    ws.close();
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch(console.error);
