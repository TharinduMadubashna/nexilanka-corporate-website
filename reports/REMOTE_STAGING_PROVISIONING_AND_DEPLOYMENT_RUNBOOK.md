# REMOTE STAGING PROVISIONING & DEPLOYMENT RUNBOOK
**Project:** Nexilanka Corporate Platform (`nexilanka.lk`)  
**Target Environment:** Isolated Remote Staging (`staging.nexilanka.lk`) on CloudLinux / cPanel  
**Deployment Bundle:** `nexilanka-staging-release-20261120120927.tar.gz` (510.05 MB)  
**Location:** `C:\Users\Dell\OpenBot\Shared\Transfers\nexilanka-staging-release-20261120120927.tar.gz`  
**Executing Authority:** Lead Systems & QA Engineering Team  
**Governing Body:** Managing Director & Executive Office  
**Date:** 2026-11-20  
**Status:** **PACKAGE READY — AWAITING CPANEL PROVISIONING & ACCESS CREDENTIALS**

---

## 1. ISOLATION ARCHITECTURE OVERVIEW

To guarantee 100% safety and ensure the live production website (`nexilanka.lk`) and production database are never touched, the remote staging environment must be provisioned with full physical separation:

```
[cPanel Account: nexilanka]
├── /home/nexilanka/
│   ├── public_html/                  <-- LIVE PRODUCTION (UNTOUCHED / FROZEN)
│   │
│   ├── shared_staging/               <-- ISOLATED STAGING PERSISTENT STATE
│   │   ├── data/
│   │   │   └── nexilanka_cms_staging.db (Isolated staging test DB)
│   │   └── uploads/                  (Isolated staging media storage)
│   │
│   ├── releases_staging/             <-- ISOLATED STAGING RELEASE VERSIONS
│   │   ├── release_20261120_v1/      (Extracted from tar.gz)
│   │   └── current -> /home/nexilanka/releases_staging/release_20261120_v1
│   │
│   └── staging_html/                 <-- SUBDOMAIN DOCUMENT ROOT (staging.nexilanka.lk)
│       ├── .htaccess                 (Direct static serving + Passenger proxy)
│       └── current -> /home/nexilanka/releases_staging/current
```

---

## 2. STEP-BY-STEP CPANEL PROVISIONING INSTRUCTIONS (DEVOPS / ADMIN)

### Step 1: Create the Staging Subdomain in cPanel
1. Log into the cPanel dashboard for `nexilanka.lk`.
2. Navigate to **Domains** -> **Domains** (or **Subdomains**).
3. Click **Create A New Domain**:
   - **Domain:** `staging.nexilanka.lk`
   - **Document Root:** `/home/nexilanka/staging_html` (Ensure the checkbox *"Share document root with public_html"* is **UNCHECKED**).
4. Save and ensure cPanel AutoSSL issues an SSL certificate for `staging.nexilanka.lk`.

### Step 2: Prepare Isolated Shared Staging Directories via Terminal / SSH / File Manager
In cPanel Terminal (or SSH):
```bash
mkdir -p /home/nexilanka/shared_staging/data
mkdir -p /home/nexilanka/shared_staging/uploads
chmod 755 /home/nexilanka/shared_staging/data
chmod 755 /home/nexilanka/shared_staging/uploads

# Copy initial seed database from repository to staging database
# (Do NOT copy or link the production database)
```

### Step 3: Upload and Extract Deployment Package
1. Upload `nexilanka-staging-release-20261120120927.tar.gz` to `/home/nexilanka/releases_staging/`.
2. Extract the release archive into a versioned release folder:
```bash
mkdir -p /home/nexilanka/releases_staging/release_20261120_v1
tar -xzf /home/nexilanka/releases_staging/nexilanka-staging-release-20261120120927.tar.gz -C /home/nexilanka/releases_staging/release_20261120_v1/

# Establish symlinks to shared staging persistent storage
ln -sfn /home/nexilanka/shared_staging/data /home/nexilanka/releases_staging/release_20261120_v1/data
ln -sfn /home/nexilanka/shared_staging/uploads /home/nexilanka/releases_staging/release_20261120_v1/public/uploads

# Establish 'current' release symlink
ln -sfn /home/nexilanka/releases_staging/release_20261120_v1 /home/nexilanka/releases_staging/current
```

### Step 4: Configure Node.js Application Manager in cPanel
1. Navigate to **Software** -> **Setup Node.js App** in cPanel.
2. Click **Create Application**:
   - **Node.js version:** `20.x` (LTS)
   - **Application mode:** `Production`
   - **Application root:** `releases_staging/current`
   - **Application URL:** `staging.nexilanka.lk`
   - **Application startup file:** `app.js`
3. Under **Environment variables**, click **Add Variable**:
   - `NODE_ENV`: `production`
   - `ADMIN_JWT_SECRET`: `e9b21f37c449da20e8b1599388dfbe018862cf3d5f4705186b86cf92de76e938`
   - `CMS_PREVIEW_SECRET`: `3b1451f287413d789098df9039ff01859e984d4fa7c897f229bb1de0560f7721`
   - `DATABASE_PATH`: `/home/nexilanka/shared_staging/data/nexilanka_cms_staging.db`
4. Click **Create** / **Save**.
5. Click **Run NPM Install** if prompted, or verify `node_modules` are active.
6. Click **Restart** to spawn the Phusion Passenger worker process.

### Step 5: Configure Apache `.htaccess` in `staging_html`
Ensure `/home/nexilanka/staging_html/.htaccess` contains:
```apache
DirectoryIndex ""
RewriteEngine On

# Force HTTPS
RewriteCond %{HTTPS} off
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# Direct disk serving for uploads (bypasses Node.js)
RewriteCond %{REQUEST_URI} ^/uploads/
RewriteCond %{DOCUMENT_ROOT}/current/public%{REQUEST_URI} -f
RewriteRule ^ current/public%{REQUEST_URI} [L]

# Direct disk serving for static assets
RewriteCond %{REQUEST_URI} ^/_next/static/
RewriteCond %{DOCUMENT_ROOT}/current/.next/static/%{REQUEST_URI} -f
RewriteRule ^ current/.next/static/%{REQUEST_URI} [L]

# Phusion Passenger Application Root
PassengerAppRoot "/home/nexilanka/releases_staging/current"
PassengerAppType node
PassengerStartupFile app.js
```

---

## 3. AUTOMATED REMOTE VALIDATION SUITE EXECUTION

Once the staging URL (`https://staging.nexilanka.lk`) is online, our automated validation suite can execute the complete 15-point check directly against the remote server:

```bash
# Execute remote staging test against live staging endpoint
$env:BASE_URL="https://staging.nexilanka.lk"
node node_modules/tsx/dist/cli.mjs scripts/test-final-staging-e2e-validation.ts
```

### Tests Covered Automatically:
1. `STG-SEC-01`: Remote SSL/TLS Health & Production Security Headers (`X-Frame-Options`, `nosniff`).
2. `STG-AUT-01` to `03`: Remote Authentication, Invalid Password Rejection, and Session Issuance.
3. `STG-RBAC-01`: Remote RBAC Enforcement (401 Unauthorized for Unauthenticated API Calls).
4. `STG-CMS-01` to `05`: Remote Draft Staging Isolation, Live Preview Token, Atomic Publishing, and Rollback.
5. `STG-MED-01` & `02`: Remote Media Upload, Magic Byte Validation, and Static Delivery.
6. `STG-PUB-01`: Public Contact Form Submission & Staging Database Persistence.
7. `STG-LAT-01`: 8-Route Latency Benchmark across the Sri Lanka network.
8. `STG-REV-01`: Reversibility Invariant Verification.

---

## 4. IMMEDIATE NEXT STEPS

1. **Deployment Archive:** The release archive [nexilanka-staging-release-20261120120927.tar.gz](file:///C:/Users/Dell/OpenBot/Shared/Transfers/nexilanka-staging-release-20261120120927.tar.gz) is packaged and ready for upload.
2. **Access Required:** To allow the AI workforce to deploy and verify automatically, the hosting administrator may provide staging-scoped SFTP or SSH credentials. Alternatively, the administrator can perform Steps 1–5 manually and provide the staging URL for remote automated testing.

**Submitted By:**  
Executive AI Workforce & Lead Systems Engineering Team  
Nexilanka International (Pvt) Ltd  
Date: 2026-11-20
