#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function loadEnv() {
  try {
    const txt = readFileSync(join(ROOT, '.env'), 'utf8');
    for (const line of txt.split('\n')) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && m[2] && !(m[1] in process.env)) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    }
  } catch {}
}
loadEnv();

const { getSql, closeSql } = await import('./lib/db.js');
const { syncDemos } = await import('./sync.js');

const sql = getSql();
try {
  const { rows, demosDir } = await syncDemos(sql);
  console.log(`Sync OK · ${rows.length} projectes · ${demosDir}`);
  for (const row of rows) {
    console.log(`  ${String(row.status).padEnd(18)} ${row.slug}`);
  }
} finally {
  await closeSql();
}
