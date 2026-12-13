const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3001';
const ROUTES = [
  '/',
  '/about',
  '/services',
  '/portfolio',
  '/products',
  '/insights',
  '/careers',
  '/contact'
];

async function main() {
  console.log('=== NEXILANKA BUTTON & LINK AUDIT ENGINE ===');
  const foundLinks = new Map();

  for (const r of ROUTES) {
    const res = await fetch(`${BASE_URL}${r}`);
    const html = await res.text();

    // Match all href="..."
    const hrefMatches = html.matchAll(/href="([^"]+)"/g);
    for (const m of hrefMatches) {
      const href = m[1];
      if (!foundLinks.has(href)) {
        foundLinks.set(href, new Set());
      }
      foundLinks.get(href).add(r);
    }

    // Match all button text
    const btnMatches = html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/gi);
    for (const b of btnMatches) {
      const text = b[1].replace(/<[^>]+>/g, '').trim();
      if (text) {
        // record button
      }
    }
  }

  console.log(`Discovered ${foundLinks.size} unique href targets across 8 public routes:`);
  const auditResults = [];

  for (const [href, pages] of foundLinks.entries()) {
    let status = 'UNKNOWN';
    let type = 'INTERNAL';

    if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) {
      type = href.startsWith('#') ? 'ANCHOR' : 'COMMUNICATION';
      status = 'VALID_PROTOCOL';
    } else if (href.startsWith('http://') || href.startsWith('https://')) {
      type = 'EXTERNAL';
      status = 'EXTERNAL_TARGET';
    } else if (href.startsWith('/')) {
      // Test internal route
      try {
        const testRes = await fetch(`${BASE_URL}${href}`);
        status = `HTTP_${testRes.status}`;
      } catch (e) {
        status = `ERROR: ${e.message}`;
      }
    }

    auditResults.push({
      href,
      type,
      status,
      referencedOn: Array.from(pages)
    });
    console.log(`[${type}] ${href} -> ${status} (found on: ${Array.from(pages).join(', ')})`);
  }

  const outDir = path.join(__dirname, '..', 'reports', 'evidence', 'milestone-3-complete-audit');
  fs.writeFileSync(path.join(outDir, 'link_audit_results.json'), JSON.stringify(auditResults, null, 2), 'utf8');
  console.log('Link audit results saved to link_audit_results.json');
}

main().catch(console.error);
