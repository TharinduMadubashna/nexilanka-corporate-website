const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

// Ensure destination directories exist
const dirs = [
  'public/assets/hero',
  'public/assets/about',
  'public/assets/careers',
  'public/assets/insights',
  'public/assets/team',
  'public/uploads'
];
dirs.forEach(d => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

// 1. Homepage Hero Dark Technology Background (1920x1080)
const heroTechBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="100%" height="100%">
  <defs>
    <radialGradient id="heroGlow" cx="50%" cy="30%" r="65%">
      <stop offset="0%" stop-color="#004B7A" stop-opacity="0.35"/>
      <stop offset="50%" stop-color="#0B132B" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#050B18" stop-opacity="0.98"/>
    </radialGradient>
    <linearGradient id="accentOrange" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FF7A00" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#FF9E40" stop-opacity="0.2"/>
    </linearGradient>
    <linearGradient id="gridLine" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#004B7A" stop-opacity="0"/>
      <stop offset="50%" stop-color="#0088CC" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#004B7A" stop-opacity="0"/>
    </linearGradient>
    <pattern id="techGrid" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#004B7A" stroke-width="0.8" stroke-opacity="0.15"/>
      <circle cx="0" cy="0" r="1.5" fill="#0088CC" fill-opacity="0.3"/>
    </pattern>
  </defs>

  <!-- Deep Corporate Dark Base -->
  <rect width="1920" height="1080" fill="#070E1E"/>
  <rect width="1920" height="1080" fill="url(#heroGlow)"/>
  <rect width="1920" height="1080" fill="url(#techGrid)"/>

  <!-- Network Topology & Abstract Neural Data Paths -->
  <g stroke="#0088CC" stroke-width="1.2" stroke-opacity="0.35" fill="none">
    <path d="M 150 200 Q 400 350, 700 250 T 1200 400 T 1750 220" />
    <path d="M 200 650 Q 550 500, 950 680 T 1500 520 T 1800 700" stroke-opacity="0.2"/>
    <path d="M 300 850 Q 700 750, 1100 880 T 1650 780" stroke="#FF7A00" stroke-opacity="0.25" stroke-dasharray="6,6"/>
  </g>

  <!-- Node Clusters -->
  <g fill="#0088CC" fill-opacity="0.7">
    <circle cx="150" cy="200" r="4"/>
    <circle cx="450" cy="320" r="3"/>
    <circle cx="700" cy="250" r="6" fill="#FF7A00" fill-opacity="0.9"/>
    <circle cx="950" cy="340" r="3.5"/>
    <circle cx="1200" cy="400" r="5"/>
    <circle cx="1450" cy="290" r="3"/>
    <circle cx="1750" cy="220" r="5" fill="#FF7A00" fill-opacity="0.8"/>
  </g>

  <!-- Futuristic Ambient Hexagons -->
  <g stroke="#004B7A" stroke-width="1" stroke-opacity="0.25" fill="#004B7A" fill-opacity="0.03">
    <polygon points="900,120 950,150 950,210 900,240 850,210 850,150"/>
    <polygon points="1020,180 1070,210 1070,270 1020,300 970,270 970,210"/>
    <polygon points="350,720 400,750 400,810 350,840 300,810 300,750"/>
  </g>
</svg>`;

// 2. About Intro Corporate Technology Workspace (1200x675 - 16:9)
const aboutWorkspaceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="100%" height="100%">
  <defs>
    <linearGradient id="officeBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0A192F"/>
      <stop offset="60%" stop-color="#0F284E"/>
      <stop offset="100%" stop-color="#004B7A"/>
    </linearGradient>
    <linearGradient id="glassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <linearGradient id="monitorScreen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#1E293B"/>
    </linearGradient>
    <linearGradient id="orangeAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF7A00"/>
      <stop offset="100%" stop-color="#FFA043"/>
    </linearGradient>
  </defs>

  <!-- Office Architectural Base -->
  <rect width="1200" height="675" fill="url(#officeBg)"/>

  <!-- Architectural Windows with Skyline & Perspective Grid -->
  <g opacity="0.3">
    <line x1="0" y1="420" x2="1200" y2="420" stroke="#0088CC" stroke-width="2"/>
    <line x1="200" y1="420" x2="0" y2="675" stroke="#0088CC" stroke-width="1.5"/>
    <line x1="450" y1="420" x2="300" y2="675" stroke="#0088CC" stroke-width="1.5"/>
    <line x1="750" y1="420" x2="900" y2="675" stroke="#0088CC" stroke-width="1.5"/>
    <line x1="1000" y1="420" x2="1200" y2="675" stroke="#0088CC" stroke-width="1.5"/>
  </g>

  <!-- Glass Architectural Partition Wall -->
  <rect x="80" y="60" width="380" height="320" rx="12" fill="url(#glassGrad)" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="1.5"/>
  <text x="110" y="110" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="1">NEXILANKA ENTERPRISE LABS</text>
  <text x="110" y="135" fill="#FF7A00" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" letter-spacing="2">HEADQUARTERS &amp; INNOVATION CENTER</text>
  
  <!-- Server Rack / Telemetry Panel on Left -->
  <g transform="translate(110, 160)">
    <rect width="320" height="190" rx="8" fill="#080F1E" stroke="#004B7A" stroke-width="1"/>
    <!-- Status LEDs -->
    <circle cx="20" cy="25" r="4" fill="#10B981"/>
    <circle cx="35" cy="25" r="4" fill="#10B981"/>
    <circle cx="50" cy="25" r="4" fill="#3B82F6"/>
    <text x="75" y="29" fill="#94A3B8" font-family="monospace" font-size="11">NODE_CLUSTER // 99.98% HEALTHY</text>
    <!-- Server Blade lines -->
    <line x1="20" y1="50" x2="300" y2="50" stroke="#1E293B" stroke-width="2"/>
    <line x1="20" y1="80" x2="300" y2="80" stroke="#1E293B" stroke-width="2"/>
    <line x1="20" y1="110" x2="300" y2="110" stroke="#1E293B" stroke-width="2"/>
    <line x1="20" y1="140" x2="300" y2="140" stroke="#1E293B" stroke-width="2"/>
    <rect x="20" y="155" width="120" height="18" rx="4" fill="#004B7A" fill-opacity="0.4"/>
    <text x="26" y="168" fill="#38BDF8" font-family="monospace" font-size="10">SYS_UPTIME: 365d+</text>
  </g>

  <!-- Modern Executive Workstation (Center / Right) -->
  <g transform="translate(540, 120)">
    <!-- Dual Curved Engineering Monitors -->
    <rect x="0" y="40" width="340" height="200" rx="10" fill="url(#monitorScreen)" stroke="#334155" stroke-width="3"/>
    <!-- Code Editor UI on Left Monitor -->
    <rect x="15" y="55" width="310" height="170" rx="6" fill="#030712"/>
    <circle cx="30" cy="70" r="4" fill="#EF4444"/>
    <circle cx="42" cy="70" r="4" fill="#F59E0B"/>
    <circle cx="54" cy="70" r="4" fill="#10B981"/>
    <text x="70" y="74" fill="#64748B" font-family="monospace" font-size="10">NexilankaCoreEngine.ts</text>
    <!-- Code syntax lines -->
    <rect x="25" y="90" width="80" height="6" rx="2" fill="#38BDF8"/>
    <rect x="115" y="90" width="120" height="6" rx="2" fill="#F472B6"/>
    <rect x="40" y="105" width="160" height="6" rx="2" fill="#A78BFA"/>
    <rect x="40" y="120" width="100" height="6" rx="2" fill="#34D399"/>
    <rect x="60" y="135" width="180" height="6" rx="2" fill="#FBBF24"/>
    <rect x="40" y="150" width="90" height="6" rx="2" fill="#38BDF8"/>
    <rect x="25" y="165" width="60" height="6" rx="2" fill="#F472B6"/>

    <!-- Right Analytics Screen (Secondary) -->
    <rect x="360" y="70" width="240" height="170" rx="10" fill="url(#monitorScreen)" stroke="#334155" stroke-width="3"/>
    <rect x="375" y="85" width="210" height="140" rx="6" fill="#030712"/>
    <path d="M 390 190 Q 430 140, 470 160 T 550 110" fill="none" stroke="#FF7A00" stroke-width="2.5"/>
    <circle cx="550" cy="110" r="4" fill="#FF7A00"/>
    <text x="390" y="110" fill="#94A3B8" font-family="system-ui" font-size="10">System Throughput</text>
    <text x="390" y="128" fill="#FFFFFF" font-family="system-ui" font-size="14" font-weight="700">12,480 req/s</text>

    <!-- Monitor Stands -->
    <path d="M 155 240 L 185 240 L 170 290 Z" fill="#475569"/>
    <rect x="120" y="290" width="100" height="8" rx="4" fill="#334155"/>
    <path d="M 465 240 L 495 240 L 480 290 Z" fill="#475569"/>
    <rect x="430" y="290" width="100" height="8" rx="4" fill="#334155"/>

    <!-- Ergonomic Workstation Desk Surface -->
    <rect x="-80" y="298" width="700" height="24" rx="4" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  </g>

  <!-- Corporate Workspace Caption Banner -->
  <rect x="80" y="580" width="1040" height="55" rx="10" fill="#030712" fill-opacity="0.75" stroke="#004B7A" stroke-width="1"/>
  <text x="110" y="613" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600">Nexilanka International Technology &amp; Operations Center</text>
  <text x="110" y="626" fill="#94A3B8" font-family="system-ui, -apple-system, sans-serif" font-size="11">Enterprise-grade engineering infrastructure, continuous integration, and secure cloud delivery operations</text>
</svg>`;

// 3. Careers Culture Collaborative Workspace (1200x675 - 16:9)
const careersWorkspaceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="100%" height="100%">
  <defs>
    <linearGradient id="careersBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B132B"/>
      <stop offset="60%" stop-color="#003554"/>
      <stop offset="100%" stop-color="#004B7A"/>
    </linearGradient>
    <linearGradient id="whiteboardGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#F1F5F9"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="675" fill="url(#careersBg)"/>

  <!-- Collaborative Agile Whiteboard on Left -->
  <g transform="translate(80, 80)">
    <rect width="460" height="380" rx="12" fill="url(#whiteboardGrad)" stroke="#CBD5E1" stroke-width="4"/>
    <!-- Aluminum tray -->
    <rect x="20" y="380" width="420" height="12" rx="4" fill="#94A3B8"/>

    <!-- Whiteboard Content: Agile Sprint & Architecture -->
    <text x="35" y="45" fill="#0F172A" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700">SPRINT ARCHITECTURE &amp; GROWTH</text>
    <line x1="35" y1="60" x2="425" y2="60" stroke="#E2E8F0" stroke-width="2"/>

    <!-- Kanban / Sprint Columns -->
    <rect x="35" y="80" width="115" height="260" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
    <text x="45" y="105" fill="#475569" font-family="system-ui" font-size="12" font-weight="700">DISCOVERY</text>
    <rect x="43" y="120" width="100" height="45" rx="4" fill="#FEF3C7" stroke="#FDE68A"/>
    <text x="50" y="142" fill="#92400E" font-family="system-ui" font-size="10" font-weight="600">Enterprise Auth</text>
    <rect x="43" y="175" width="100" height="45" rx="4" fill="#E0F2FE" stroke="#BAE6FD"/>
    <text x="50" y="197" fill="#075985" font-family="system-ui" font-size="10" font-weight="600">OCC Protocols</text>

    <rect x="170" y="80" width="115" height="260" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
    <text x="180" y="105" fill="#475569" font-family="system-ui" font-size="12" font-weight="700">IN FLIGHT</text>
    <rect x="178" y="120" width="100" height="55" rx="4" fill="#DCFCE7" stroke="#BBF7D0"/>
    <text x="185" y="142" fill="#166534" font-family="system-ui" font-size="10" font-weight="600">Next.js 16 Turbo</text>
    <text x="185" y="158" fill="#15803D" font-family="system-ui" font-size="9">375px/1440px QA</text>

    <rect x="305" y="80" width="115" height="260" rx="6" fill="#F8FAFC" stroke="#E2E8F0"/>
    <text x="315" y="105" fill="#475569" font-family="system-ui" font-size="12" font-weight="700">DELIVERED</text>
    <rect x="313" y="120" width="100" height="45" rx="4" fill="#FFEDD5" stroke="#FED7AA"/>
    <text x="320" y="142" fill="#C2410C" font-family="system-ui" font-size="10" font-weight="600">Universal Visual</text>
    <rect x="313" y="175" width="100" height="45" rx="4" fill="#DCFCE7" stroke="#BBF7D0"/>
    <text x="320" y="197" fill="#166534" font-family="system-ui" font-size="10" font-weight="600">Audit Suite 100%</text>
  </g>

  <!-- Modern Collaboration Desk (Right) -->
  <g transform="translate(600, 140)">
    <!-- Collaboration Desk Table -->
    <rect x="0" y="180" width="520" height="140" rx="10" fill="#1E293B" stroke="#334155" stroke-width="2"/>
    <rect x="20" y="200" width="480" height="100" rx="6" fill="#0F172A"/>

    <!-- Laptops open in pair programming -->
    <!-- Laptop 1 -->
    <g transform="translate(60, 110)">
      <rect x="0" y="0" width="150" height="95" rx="6" fill="#334155" stroke="#64748B"/>
      <rect x="8" y="8" width="134" height="79" rx="4" fill="#030712"/>
      <path d="M 20 60 L 50 35 L 80 50 L 120 25" fill="none" stroke="#38BDF8" stroke-width="2"/>
      <rect x="-15" y="95" width="180" height="8" rx="2" fill="#475569"/>
    </g>
    <!-- Laptop 2 -->
    <g transform="translate(300, 110)">
      <rect x="0" y="0" width="150" height="95" rx="6" fill="#334155" stroke="#64748B"/>
      <rect x="8" y="8" width="134" height="79" rx="4" fill="#030712"/>
      <circle cx="75" cy="48" r="22" fill="none" stroke="#FF7A00" stroke-width="2.5"/>
      <text x="58" y="52" fill="#FF7A00" font-family="monospace" font-size="10" font-weight="bold">REACT</text>
      <rect x="-15" y="95" width="180" height="8" rx="2" fill="#475569"/>
    </g>

    <text x="140" y="250" fill="#94A3B8" font-family="system-ui" font-size="12" font-weight="600">COLLABORATIVE ENGINEERING POD</text>
  </g>

  <!-- Culture Values Banner -->
  <rect x="80" y="560" width="1040" height="60" rx="10" fill="#030712" fill-opacity="0.8" stroke="#0088CC" stroke-width="1"/>
  <text x="110" y="595" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="700">Engineering Culture at Nexilanka International</text>
  <text x="110" y="610" fill="#94A3B8" font-family="system-ui, -apple-system, sans-serif" font-size="12">Autonomous teams • Modern TypeScript / Next.js ecosystem • Continuous mentorship &amp; career acceleration</text>
</svg>`;

// 4. Insights Editorial Covers (16:9 - 800x450)
const createInsightCover = (title, category, subtitle, primaryColor, accentColor, iconSvg) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad_${category}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0B132B"/>
      <stop offset="70%" stop-color="${primaryColor}"/>
      <stop offset="100%" stop-color="#040814"/>
    </linearGradient>
    <radialGradient id="accentGlow_${category}" cx="80%" cy="20%" r="50%">
      <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="800" height="450" fill="url(#bgGrad_${category})"/>
  <rect width="800" height="450" fill="url(#accentGlow_${category})"/>

  <!-- Subtle Grid -->
  <g stroke="#FFFFFF" stroke-opacity="0.05" stroke-width="1">
    <line x1="0" y1="75" x2="800" y2="75"/>
    <line x1="0" y1="150" x2="800" y2="150"/>
    <line x1="0" y1="225" x2="800" y2="225"/>
    <line x1="0" y1="300" x2="800" y2="300"/>
    <line x1="0" y1="375" x2="800" y2="375"/>
    <line x1="160" y1="0" x2="160" y2="450"/>
    <line x1="320" y1="0" x2="320" y2="450"/>
    <line x1="480" y1="0" x2="480" y2="450"/>
    <line x1="640" y1="0" x2="640" y2="450"/>
  </g>

  <!-- Central Graphic Motif -->
  <g transform="translate(560, 140)">
    ${iconSvg}
  </g>

  <!-- Typography & Badges -->
  <g transform="translate(60, 80)">
    <!-- Category Pill -->
    <rect x="0" y="0" width="130" height="30" rx="15" fill="${accentColor}" fill-opacity="0.2" stroke="${accentColor}" stroke-width="1.5"/>
    <text x="65" y="20" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700" text-anchor="middle" letter-spacing="1">${category.toUpperCase()}</text>

    <!-- Main Title -->
    <text x="0" y="85" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="800" width="460">
      ${title.split(' ').slice(0, 4).join(' ')}
    </text>
    <text x="0" y="120" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="800">
      ${title.split(' ').slice(4, 9).join(' ')}
    </text>
    <text x="0" y="155" fill="${accentColor}" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="800">
      ${title.split(' ').slice(9).join(' ')}
    </text>

    <!-- Subtitle / Meta -->
    <text x="0" y="210" fill="#94A3B8" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="500">
      ${subtitle}
    </text>

    <!-- Nexilanka Brand Signature -->
    <text x="0" y="300" fill="#64748B" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="600" letter-spacing="1.5">
      NEXILANKA PERSPECTIVES • EDITORIAL ANALYSIS
    </text>
  </g>
</svg>`;

// Article 1: Web Architecture
const article1Svg = createInsightCover(
  'Why Modern Web Architecture Matters for Enterprise',
  'Engineering',
  'Static site generation, Turbopack, and edge delivery benchmarks.',
  '#004B7A',
  '#38BDF8',
  `<rect x="0" y="0" width="160" height="160" rx="20" fill="#081A36" stroke="#38BDF8" stroke-width="2"/>
   <path d="M 30 110 L 80 40 L 130 110 Z" fill="none" stroke="#38BDF8" stroke-width="3"/>
   <circle cx="80" cy="40" r="8" fill="#FF7A00"/>
   <circle cx="30" cy="110" r="6" fill="#38BDF8"/>
   <circle cx="130" cy="110" r="6" fill="#38BDF8"/>
   <path d="M 45 130 L 115 130" stroke="#38BDF8" stroke-width="3"/>`
);

// Article 2: Genuine Software Licensing
const article2Svg = createInsightCover(
  'Navigating Genuine Software Licensing in Sri Lanka',
  'Licensing',
  'Enterprise compliance, digital rights management, and risk mitigation.',
  '#004B7A',
  '#FF7A00',
  `<rect x="0" y="0" width="160" height="160" rx="20" fill="#081A36" stroke="#FF7A00" stroke-width="2"/>
   <!-- Shield -->
   <path d="M 80 30 Q 125 35, 130 75 Q 125 125, 80 145 Q 35 125, 30 75 Q 35 35, 80 30 Z" fill="#004B7A" fill-opacity="0.4" stroke="#FF7A00" stroke-width="3"/>
   <!-- Keyhole / Check -->
   <circle cx="80" cy="80" r="12" fill="#FF7A00"/>
   <path d="M 75 88 L 85 88 L 88 110 L 72 110 Z" fill="#FF7A00"/>`
);

// Article 3: Multi-Device Responsive UI/UX
const article3Svg = createInsightCover(
  'Designing for Multi Device Consistency at Scale',
  'UI/UX Design',
  'From 375px mobile viewports to 4K displays without layout shift.',
  '#003554',
  '#10B981',
  `<rect x="0" y="0" width="160" height="160" rx="20" fill="#081A36" stroke="#10B981" stroke-width="2"/>
   <!-- Desktop -->
   <rect x="25" y="30" width="70" height="50" rx="4" fill="none" stroke="#10B981" stroke-width="2"/>
   <!-- Tablet -->
   <rect x="105" y="45" width="35" height="50" rx="3" fill="none" stroke="#38BDF8" stroke-width="2"/>
   <!-- Mobile -->
   <rect x="65" y="90" width="25" height="45" rx="3" fill="none" stroke="#FF7A00" stroke-width="2"/>`
);

// Article 4: Cloud Workflows
const article4Svg = createInsightCover(
  'Building Resilient Cloud Workflows and Security Headers',
  'Cloud Security',
  'TLS defense, automated rollback, and edge protection patterns.',
  '#0B132B',
  '#F43F5E',
  `<rect x="0" y="0" width="160" height="160" rx="20" fill="#081A36" stroke="#F43F5E" stroke-width="2"/>
   <!-- Cloud -->
   <path d="M 45 95 A 25 25 0 0 1 75 55 A 35 35 0 0 1 125 70 A 25 25 0 0 1 125 110 L 50 110 A 15 15 0 0 1 45 95 Z" fill="none" stroke="#F43F5E" stroke-width="3"/>
   <circle cx="85" cy="85" r="5" fill="#38BDF8"/>`
);

// 5. Stylized Corporate Executive Avatars (Phase 3)
const createExecutiveAvatar = (title, initials, colorHex, badge) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%">
  <defs>
    <radialGradient id="avatarGlow_${initials}" cx="50%" cy="30%" r="70%">
      <stop offset="0%" stop-color="${colorHex}" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="badgeGrad_${initials}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#004B7A"/>
      <stop offset="100%" stop-color="${colorHex}"/>
    </linearGradient>
  </defs>

  <!-- Background Circle -->
  <circle cx="100" cy="100" r="95" fill="url(#avatarGlow_${initials})" stroke="${colorHex}" stroke-width="3"/>

  <!-- Stylized Executive Torso Silhouette -->
  <path d="M 45 185 C 45 140, 70 130, 100 130 C 130 130, 155 140, 155 185 Z" fill="#1E293B" stroke="#334155" stroke-width="2"/>
  
  <!-- Suit Lapels & Tie -->
  <path d="M 85 130 L 100 165 L 115 130 Z" fill="#0F172A"/>
  <path d="M 97 135 L 103 135 L 101 160 L 99 160 Z" fill="${colorHex}"/>

  <!-- Stylized Executive Head / Facial Silhouette -->
  <circle cx="100" cy="85" r="35" fill="#334155" stroke="#475569" stroke-width="1.5"/>

  <!-- Corporate Monogram Initials -->
  <text x="100" y="93" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" text-anchor="middle" letter-spacing="1">
    ${initials}
  </text>

  <!-- Executive Role Badge Pill -->
  <rect x="35" y="155" width="130" height="26" rx="13" fill="url(#badgeGrad_${initials})" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1"/>
  <text x="100" y="172" fill="#FFFFFF" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="700" text-anchor="middle" letter-spacing="0.8">
    ${badge}
  </text>
</svg>`;

const avatarCeoSvg = createExecutiveAvatar('Managing Director / CEO', 'MD', '#FF7A00', 'EXECUTIVE LEAD');
const avatarTechSvg = createExecutiveAvatar('Head of Technology & Solutions', 'TL', '#0088CC', 'TECH ARCHITECT');
const avatarOpsSvg = createExecutiveAvatar('Head of Operations & Partnerships', 'OP', '#10B981', 'OPERATIONS LEAD');

// Write assets to filesystem
const assetFiles = [
  { path: 'public/assets/hero/hero-tech-bg.svg', content: heroTechBgSvg },
  { path: 'public/assets/about/corporate-workspace.svg', content: aboutWorkspaceSvg },
  { path: 'public/assets/careers/collaborative-workspace.svg', content: careersWorkspaceSvg },
  { path: 'public/assets/insights/article-web-architecture.svg', content: article1Svg },
  { path: 'public/assets/insights/article-licensing.svg', content: article2Svg },
  { path: 'public/assets/insights/article-uiux-design.svg', content: article3Svg },
  { path: 'public/assets/insights/article-cloud-security.svg', content: article4Svg },
  { path: 'public/assets/team/avatar-ceo.svg', content: avatarCeoSvg },
  { path: 'public/assets/team/avatar-tech.svg', content: avatarTechSvg },
  { path: 'public/assets/team/avatar-ops.svg', content: avatarOpsSvg }
];

assetFiles.forEach(a => {
  fs.writeFileSync(a.path, a.content, 'utf8');
  console.log('Generated:', a.path, `(${Buffer.byteLength(a.content, 'utf8')} bytes)`);
});

// Also copy to public/uploads with clean names so CMS and media library can serve them via /uploads/ if preferred
assetFiles.forEach(a => {
  const baseName = path.basename(a.path);
  const uploadDest = path.join('public/uploads', 'nexi-' + baseName);
  fs.writeFileSync(uploadDest, a.content, 'utf8');
});
console.log('Mirrored assets to public/uploads/ as nexi-*.svg');

// Update articles table with corresponding cover images
const db = new Database('data/nexilanka_cms.db');

const articleUpdates = [
  { slug: 'why-modern-web-architecture-matters', img: '/assets/insights/article-web-architecture.svg' },
  { slug: 'genuine-software-licensing-sri-lanka', img: '/assets/insights/article-licensing.svg' },
  { slug: 'designing-for-multi-device-consistency', img: '/assets/insights/article-uiux-design.svg' },
  { slug: 'building-resilient-cloud-workflows', img: '/assets/insights/article-cloud-security.svg' }
];

const updateStmt = db.prepare(
  'UPDATE articles SET published_featured_image = ?, draft_featured_image = ? WHERE slug = ?'
);

articleUpdates.forEach(u => {
  const res = updateStmt.run(u.img, u.img, u.slug);
  console.log('Updated article ' + u.slug + ' with ' + u.img + ' (changed: ' + res.changes + ')');
});

console.log('Asset generation and article DB updates complete!');
