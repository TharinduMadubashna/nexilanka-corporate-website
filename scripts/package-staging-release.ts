import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ROOT_DIR = path.resolve(__dirname, '..');
const TRANSFERS_DIR = path.resolve(ROOT_DIR, '../Transfers');
const TIMESTAMP = new Date().toISOString().replace(/[-:T.]/g, '').substring(0, 14);
const ARCHIVE_NAME = `nexilanka-staging-release-${TIMESTAMP}.tar.gz`;
const ARCHIVE_PATH = path.join(TRANSFERS_DIR, ARCHIVE_NAME);

console.log('================================================================');
console.log('NEXILANKA REMOTE STAGING DEPLOYMENT PACKAGING');
console.log(`Timestamp: ${new Date().toISOString()}`);
console.log(`Destination: ${ARCHIVE_PATH}`);
console.log('================================================================');

if (!fs.existsSync(TRANSFERS_DIR)) {
  fs.mkdirSync(TRANSFERS_DIR, { recursive: true });
}

// 1. Verify standalone files exist
const standaloneDir = path.join(ROOT_DIR, '.next/standalone');
if (!fs.existsSync(standaloneDir)) {
  console.error('ERROR: .next/standalone does not exist. Run "npm run build" first.');
  process.exit(1);
}

// 2. Ensure .next/standalone/.next/static and .next/standalone/public are present
const staticTarget = path.join(standaloneDir, '.next/static');
const publicTarget = path.join(standaloneDir, 'public');

if (!fs.existsSync(staticTarget)) {
  console.log('Copying .next/static to standalone...');
  execSync(`powershell -Command "Copy-Item -Path '${path.join(ROOT_DIR, '.next/static')}' -Destination '${staticTarget}' -Recurse -Force"`);
}

if (!fs.existsSync(publicTarget)) {
  console.log('Copying public assets to standalone...');
  execSync(`powershell -Command "Copy-Item -Path '${path.join(ROOT_DIR, 'public')}' -Destination '${publicTarget}' -Recurse -Force"`);
}

// 3. Create a lightweight production passenger entrypoint (app.js) in standalone
const appJsPath = path.join(standaloneDir, 'app.js');
const appJsContent = `// Phusion Passenger / cPanel Node.js Application Manager Entrypoint
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.PORT = process.env.PORT || '3000';
require('./server.js');
`;
fs.writeFileSync(appJsPath, appJsContent, 'utf8');
console.log('Created app.js wrapper for cPanel Phusion Passenger.');

// 4. Create .htaccess for cPanel Apache reverse proxy & static file bypass
const htaccessPath = path.join(standaloneDir, '.htaccess');
const htaccessContent = `# cPanel / Apache Reverse Proxy Configuration for Nexilanka Next.js Standalone
DirectoryIndex ""

RewriteEngine On

# 1. Force HTTPS
RewriteCond %{HTTPS} off
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# 2. Serve static uploads directly from disk bypassing Node.js
RewriteCond %{REQUEST_URI} ^/uploads/
RewriteCond %{REQUEST_FILENAME} -f
RewriteRule ^ - [L]

# 3. Serve Next.js static assets directly from disk
RewriteCond %{REQUEST_URI} ^/_next/static/
RewriteCond %{REQUEST_FILENAME} -f
RewriteRule ^ - [L]

# 4. Proxy all other application requests to Node.js Passenger backend
PassengerAppRoot "/home/username/releases_staging/current"
PassengerAppType node
PassengerStartupFile app.js
`;
fs.writeFileSync(htaccessPath, htaccessContent, 'utf8');
console.log('Created .htaccess template for cPanel reverse proxy.');

// 5. Package into TAR.GZ (Native Linux cPanel format)
console.log(`Creating TAR.GZ archive: ${ARCHIVE_NAME}...`);
const tarCommand = `tar.exe -czf "${ARCHIVE_PATH}" -C "${standaloneDir}" .`;
execSync(tarCommand, { stdio: 'inherit' });

const stats = fs.statSync(ARCHIVE_PATH);
const sizeMb = (stats.size / (1024 * 1024)).toFixed(2);
console.log(`\n✅ PACKAGING COMPLETE: ${ARCHIVE_NAME} (${sizeMb} MB)`);
console.log(`Archive available at: ${ARCHIVE_PATH}`);
