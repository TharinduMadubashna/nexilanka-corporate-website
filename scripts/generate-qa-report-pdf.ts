import { spawn, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import http from 'http';

const CDP_PORT = 9240;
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

function parseMarkdownToHtml(md: string): string {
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

    // Tables
    if (line.trim().startsWith('|')) {
      const parts = line.split('|').map((s) => s.trim()).filter((s, idx, arr) => idx > 0 && idx < arr.length);
      if (line.includes('---')) {
        // separator row
        continue;
      }
      if (!inTable) {
        inTable = true;
        html += '<table>\n<thead>\n<tr>';
        for (const p of parts) html += `<th>${formatInline(p)}</th>`;
        html += '</tr>\n</thead>\n<tbody>\n';
      } else {
        html += '<tr>';
        for (const p of parts) html += `<td>${formatInline(p)}</td>`;
        html += '</tr>\n';
      }
      continue;
    } else {
      if (inTable) {
        html += '</tbody>\n</table>\n';
        inTable = false;
      }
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

    // Bullet points
    if (line.trim().startsWith('- ')) {
      html += `<ul><li>${formatInline(line.trim().slice(2))}</li></ul>\n`;
      continue;
    }
    if (line.trim().match(/^\d+\.\s/)) {
      const text = line.trim().replace(/^\d+\.\s/, '');
      html += `<ol><li>${formatInline(text)}</li></ol>\n`;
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

function formatInline(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

async function generatePdf() {
  console.log('Generating PDF for Milestone 3 QA Audit Report...');
  const mdPath = path.join(process.cwd(), 'reports', 'MILESTONE_3_COMPREHENSIVE_QA_REPORT.md');
  const mdContent = fs.readFileSync(mdPath, 'utf-8');
  const bodyHtml = parseMarkdownToHtml(mdContent);

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>NEXILANKA CMS: MILESTONE 3 COMPREHENSIVE QA REPORT</title>
<style>
  @page {
    size: A4;
    margin: 18mm 16mm 18mm 16mm;
    @bottom-right {
      content: counter(page);
    }
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1e293b;
    background: #ffffff;
    line-height: 1.55;
    font-size: 10pt;
    margin: 0;
    padding: 0;
  }
  h1 {
    font-size: 20pt;
    color: #0A2540;
    margin-top: 0;
    margin-bottom: 4pt;
    font-weight: 800;
    border-bottom: 2pt solid #00D4B2;
    padding-bottom: 6pt;
  }
  h2 {
    font-size: 13pt;
    color: #0A2540;
    margin-top: 14pt;
    margin-bottom: 6pt;
    font-weight: 700;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 3pt;
  }
  h3 {
    font-size: 11pt;
    color: #0F3B66;
    margin-top: 10pt;
    margin-bottom: 4pt;
    font-weight: 600;
  }
  p {
    margin: 4pt 0 8pt 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10pt 0;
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
    font-size: 8.5pt;
    border: 1px solid #e2e8f0;
  }
  ul, ol {
    margin: 4pt 0 8pt 16pt;
    padding: 0;
  }
  li {
    margin-bottom: 2pt;
  }
  hr {
    border: none;
    border-top: 1px solid #e2e8f0;
    margin: 12pt 0;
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
  <div class="header-tag">Official Executive Quality Assurance Report</div>
  ${bodyHtml}
</body>
</html>`;

  const tempHtmlPath = path.join(process.cwd(), 'data', 'temp_qa_report.html');
  fs.writeFileSync(tempHtmlPath, fullHtml, 'utf-8');

  const userDataDir = path.join(process.cwd(), 'data', 'temp_chrome_pdf');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  console.log('Launching headless Chrome for PDF generation...');
  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--disable-gpu',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  await sleep(2500);

  try {
    const tabs = await getJson(`http://localhost:${CDP_PORT}/json/list`);
    if (!tabs || tabs.length === 0) throw new Error('No Chrome tabs found');
    const wsUrl = tabs[0].webSocketDebuggerUrl;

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

    const fileUrl = 'file:///' + tempHtmlPath.replace(/\\/g, '/');
    console.log('Navigating to generated HTML report:', fileUrl);
    await sendCommand('Page.navigate', { url: fileUrl });
    await sleep(2500);

    console.log('Printing to PDF via Chrome DevTools Protocol...');
    const pdfData = await sendCommand('Page.printToPDF', {
      printBackground: true,
      paperWidth: 8.27, // A4 Width in inches
      paperHeight: 11.69, // A4 Height in inches
      marginTop: 0.5,
      marginBottom: 0.5,
      marginLeft: 0.5,
      marginRight: 0.5,
      preferCSSPageSize: true,
    });

    const pdfBuffer = Buffer.from(pdfData.data, 'base64');
    const outPdfPath = path.join(process.cwd(), 'reports', 'MILESTONE_3_COMPREHENSIVE_QA_REPORT.pdf');
    fs.writeFileSync(outPdfPath, pdfBuffer);
    console.log(`✅ Successfully generated PDF: ${outPdfPath} (${pdfBuffer.length} bytes)`);

    // Copy also to artifact directory for instant accessibility
    const artifactDir = 'C:\\Users\\Dell\\.gemini\\antigravity-acp\\brain\\2738de05-fa5a-4121-acf1-b6b9a22b779e';
    const artifactPdfPath = path.join(artifactDir, 'MILESTONE_3_COMPREHENSIVE_QA_REPORT.pdf');
    fs.writeFileSync(artifactPdfPath, pdfBuffer);
    console.log(`✅ Copied to artifact directory: ${artifactPdfPath}`);

    ws.close();
  } finally {
    chrome.kill();
    try {
      execSync(`powershell -Command "Get-Process -Name 'chrome' | Where-Object { $_.CommandLine -like '*${CDP_PORT}*' } | Stop-Process -Force"`, { stdio: 'ignore' });
    } catch {}
    console.log('Cleaned up Chrome process.');
  }
}

generatePdf().catch((err) => {
  console.error('PDF GENERATION ERROR:', err);
  process.exit(1);
});
