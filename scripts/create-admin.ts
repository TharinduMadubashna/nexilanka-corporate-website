import Database from 'better-sqlite3';
import path from 'path';
import { hashPassword } from '../src/lib/auth/password';

const DB_PATH = path.join(process.cwd(), 'data', 'nexilanka_cms.db');

async function setupAdmin() {
  const username = process.argv[2] || 'superadmin';
  const password = process.argv[3] || 'Nexilanka@Admin2026!';
  const role = (process.argv[4] as 'super_admin' | 'editor') || 'super_admin';
  const email = process.argv[5] || `${username}@nexilanka.lk`;
  const fullName = process.argv[6] || 'Nexilanka Administrator';

  console.log(`Setting up administrator account: '${username}' with role '${role}'...`);
  const passwordHash = await hashPassword(password);

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  const existing = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(username) as { id: number } | undefined;

  if (existing) {
    db.prepare(`
      UPDATE admin_users 
      SET password_hash = ?, role = ?, email = ?, full_name = ?, is_active = 1, failed_login_attempts = 0, lockout_until = NULL
      WHERE id = ?
    `).run(passwordHash, role, email, fullName, existing.id);
    console.log(`✅ Administrator '${username}' (ID: ${existing.id}) credentials updated successfully with scrypt hash.`);
  } else {
    const res = db.prepare(`
      INSERT INTO admin_users (username, email, password_hash, full_name, role, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `).run(username, email, passwordHash, fullName, role);
    console.log(`✅ Administrator '${username}' created successfully with ID: ${res.lastInsertRowid}.`);
  }

  // Also create a test editor account for role-based permission verification
  const editorHash = await hashPassword('Editor@Nexilanka2026!');
  const editorExisting = db.prepare('SELECT id FROM admin_users WHERE username = ?').get('testeditor') as { id: number } | undefined;
  if (!editorExisting) {
    db.prepare(`
      INSERT INTO admin_users (username, email, password_hash, full_name, role, is_active)
      VALUES ('testeditor', 'editor@nexilanka.lk', ?, 'Test Content Editor', 'editor', 1)
    `).run(editorHash);
    console.log(`✅ Test Editor account 'testeditor' created for role verification.`);
  } else {
    db.prepare(`UPDATE admin_users SET password_hash = ? WHERE username = 'testeditor'`).run(editorHash);
    console.log(`✅ Test Editor account 'testeditor' updated.`);
  }

  db.close();
}

setupAdmin().catch((err) => {
  console.error('Failed to setup admin:', err);
  process.exit(1);
});
