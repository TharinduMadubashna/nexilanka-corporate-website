# Nexilanka Corporate Website - cPanel Manual Deploy Guide

Project: `nexilanka-corporate-website-dev` (Next.js 16 + SQLite CMS + admin dashboard)
Package: `nexilanka-corporate-website-cpanel-deploy.zip`

## What you need first
- cPanel login for the account that owns the domain (e.g. `nexilanka.lk`).
- A domain or subdomain to point at the app, e.g. `staging.nexilanka.lk` or `nexilanka.lk`.
- A cPanel plan that includes **Setup Node.js App** (CloudLinux Node Selector). If it is missing, ask the host to enable Node.js support.

## 1. Create the Node.js application
1. cPanel > **Software > Setup Node.js App > Create Application**.
2. Node.js version: **20.x** (do not use 22/24 - the bundled native SQLite module is built for Node 20).
3. Application mode: **Production**.
4. Application root: `nexilanka-corporate-website`.
5. Application URL: your domain/subdomain, e.g. `staging.nexilanka.lk`.
6. Application startup file: `server.js` (create it in step 4).
7. Create, then note the **virtual environment** path shown at the top of the app page (used by the commands below).

## 2. Upload the package
1. cPanel > **File Manager** > `home/<user>/nexilanka-corporate-website`.
2. Upload `nexilanka-corporate-website-cpanel-deploy.zip`, then **Extract** it in place.
3. Confirm `package.json`, `src/`, `public/`, `data/nexilanka_cms.db` are directly inside that folder.

## 3. Install and build (cPanel Terminal or SSH)
Replace `<venv>` with the virtual environment path from step 1.

```bash
cd ~/nexilanka-corporate-website
source /home/<user>/nodevenv/nexilanka-corporate-website/20/bin/activate
export NODE_ENV=production
npm ci --omit=dev
npm rebuild better-sqlite3
npm run build
```

If `npm ci` is not available or fails, use `npm install --omit=dev`.

`npm rebuild better-sqlite3` is required: the compiled SQLite binding must match the server's Linux/Node 20 build.

## 4. Create the startup file
Create `~/nexilanka-corporate-website/server.js`:

```js
const { createServer } = require('http');
const next = require('next');
const port = process.env.PORT || 3000;
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();
app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log('Nexilanka CMS listening on', port);
  });
});
```

Then in cPanel **Setup Node.js App**, press **Restart**.

## 5. Writable folders (required for the CMS)
- `data/` must be writable by the app user: `chmod 755 data` and `chmod 644 data/*.db*`.
- `public/uploads/` must be writable: `chmod 755 public/uploads`.
- SQLite needs to create `data/nexilanka_cms.db-wal` and `-shm`; if the app shows "readonly database", fix folder permissions.

## 6. Domain and SSL
1. Point the domain/subdomain document root at the application URL set in step 1.
2. cPanel > **SSL/TLS Status > Run AutoSSL** so HTTPS works.
3. Force HTTPS after the certificate is issued.

## 7. Verify
- `https://your-domain/` - homepage loads.
- `https://your-domain/admin/login` - admin login page loads.
- Log in with the existing super admin account (`superadmin@nexilanka.lk`). The password is stored in the project QA scripts, not in this guide.
- Admin > Sections: edit a section, publish, and confirm the change appears on the public site.
- Contact form: submit a test inquiry and confirm it appears in Admin > Inquiries.

## 8. After deploy (important)
- Change the super admin password from Admin > Change Password.
- Delete any QA test accounts (`testeditor`, `logout_test_user`, `ratelimit_audit_user`) from Admin > Users.
- Keep the `data/nexilanka_cms.db` backup: it holds all CMS content.
- This package excludes `node_modules`, `.next`, `reports/`, `screenshots/` and `backups/` on purpose.

## If something fails
- **500 error**: check the Node.js app log in cPanel; usually a missing environment value or a failed `npm rebuild better-sqlite3`.
- **`ERR_DLOPEN_FAILED` / NODE_MODULE_VERSION**: the server Node version does not match 20.x, or `npm rebuild` was skipped.
- **"readonly database"**: folder permissions in `data/`.
- **Static assets 404**: confirm `public/` was extracted and the app was restarted after the build.
