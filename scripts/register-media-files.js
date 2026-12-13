const fs = require('fs');
const Database = require('better-sqlite3');
const db = new Database('data/nexilanka_cms.db');

const uploads = [
  { file: 'nexi-hero-tech-bg.svg', name: 'Hero Tech Network Background', mime: 'image/svg+xml', w: 1920, h: 1080, alt: 'Nexilanka Enterprise Technology Network Background' },
  { file: 'nexi-corporate-workspace.svg', name: 'Corporate Technology Workspace', mime: 'image/svg+xml', w: 1200, h: 675, alt: 'Nexilanka Engineering & Operations Center' },
  { file: 'nexi-collaborative-workspace.svg', name: 'Collaborative Workspace', mime: 'image/svg+xml', w: 1200, h: 675, alt: 'Nexilanka Agile Engineering Pod' },
  { file: 'nexi-article-web-architecture.svg', name: 'Web Architecture Insight', mime: 'image/svg+xml', w: 800, h: 450, alt: 'Modern Web Architecture & Turbopack' },
  { file: 'nexi-article-licensing.svg', name: 'Software Licensing Insight', mime: 'image/svg+xml', w: 800, h: 450, alt: 'Genuine Software Licensing in Sri Lanka' },
  { file: 'nexi-article-uiux-design.svg', name: 'UI/UX Design Insight', mime: 'image/svg+xml', w: 800, h: 450, alt: 'Multi-Device Responsive Design' },
  { file: 'nexi-article-cloud-security.svg', name: 'Cloud Security Insight', mime: 'image/svg+xml', w: 800, h: 450, alt: 'Resilient Cloud Workflows' },
  { file: 'nexi-avatar-ceo.svg', name: 'Executive Leadership Avatar', mime: 'image/svg+xml', w: 200, h: 200, alt: 'Managing Director Profile Avatar' },
  { file: 'nexi-avatar-tech.svg', name: 'Technology Lead Avatar', mime: 'image/svg+xml', w: 200, h: 200, alt: 'Head of Technology Profile Avatar' },
  { file: 'nexi-avatar-ops.svg', name: 'Operations Lead Avatar', mime: 'image/svg+xml', w: 200, h: 200, alt: 'Head of Operations Profile Avatar' }
];

const insert = db.prepare(
  "INSERT INTO media_files (file_name, original_name, mime_type, file_size, file_path, width, height, alt_text, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))"
);

uploads.forEach(u => {
  const p = 'public/uploads/' + u.file;
  if (fs.existsSync(p)) {
    const stat = fs.statSync(p);
    const existing = db.prepare('SELECT id FROM media_files WHERE file_path = ?').get('/uploads/' + u.file);
    if (!existing) {
      insert.run(u.file, u.name, u.mime, stat.size, '/uploads/' + u.file, u.w, u.h, u.alt);
      console.log('Registered in media_files:', u.file);
    } else {
      console.log('Already registered:', u.file);
    }
  }
});
console.log('Done registering media files.');
