import { getPageSections } from '../src/lib/cms/public';
import Database from 'better-sqlite3';
import path from 'path';

const db = new Database(path.join(__dirname, '..', 'data', 'nexilanka_cms.db'));
db.prepare('UPDATE page_sections SET published_is_visible = 0 WHERE section_key = ?').run('stats_counter');

const sec = getPageSections('/', false).find((s: any) => s.sectionKey === 'stats_counter');
console.log('sec when published_is_visible=0:', sec);

db.prepare('UPDATE page_sections SET published_is_visible = 1 WHERE section_key = ?').run('stats_counter');
console.log('Restored published_is_visible=1');
