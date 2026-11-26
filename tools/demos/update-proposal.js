#!/usr/bin/env node
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEMOS_DIR = process.env.DEMOS_DIR || '/home/miguel/dev/demos';
const LOG = '/tmp/demos-proposal-sync.log';

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try { appendFileSync(LOG, line); } catch {}
  console.log(message);
}

for (const line of readFileSync(join(ROOT, '.env'), 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

const slug = process.argv[2];
if (!slug) {
  console.error('Falta el slug del projecte.');
  process.exit(1);
}

const { getSql, closeSql } = await import('./lib/db.js');
const sql = getSql();
let server;
let session;
try {
  const rows = await sql`SELECT slug, folder, price, maintenance FROM demo_projects WHERE slug = ${slug} LIMIT 1`;
  const project = rows[0];
  if (!project) throw new Error(`Projecte no trobat: ${slug}`);
  const folder = project.folder;
  const demoDir = join(DEMOS_DIR, folder);
  const proposalHtml = join(demoDir, 'propuesta.html');
  const proposalPdf = join(demoDir, 'propuesta.pdf');
  const price = Number(project.price);
  const maintenance = Number(project.maintenance);
  const firstYear = price + maintenance;

  let html = readFileSync(proposalHtml, 'utf8');
  html = html.replace(
    /(<p class="price__big">)\s*\d+\s*€\s*(<span>)\s*\+\s*\d+\s*€\/año\s*(<\/span>)/,
    (_, a, b, c) => `${a}${price} €${b} + ${maintenance} €/año${c}`,
  );
  html = html.replace(/El primer año: \d+ €\./g, `El primer año: ${firstYear} €.`);
  html = html.replace(
    /(A partir del segundo año: <strong>)\d+ €\/año(<\/strong>)/g,
    `$1${maintenance} €/año$2`,
  );
  writeFileSync(proposalHtml, html);
  log(`HTML actualitzat · ${slug} · ${price} € + ${maintenance} €/any`);

  const port = 8130 + (process.pid % 50);
  server = spawn('python3', ['-m', 'http.server', String(port), '--directory', DEMOS_DIR], {
    stdio: 'ignore',
  });
  await new Promise((resolve) => setTimeout(resolve, 800));
  const url = `http://127.0.0.1:${port}/${encodeURIComponent(folder)}/propuesta.html`;
  session = `pdf-${slug}-${process.pid}`;
  const cli = (...args) => execFileSync('npx', ['--no-install', 'playwright', 'cli', `-s=${session}`, ...args], {
    cwd: ROOT,
    stdio: 'ignore',
    timeout: 90000,
  });
  cli('open', url);
  cli(
    'run-code',
    `async page => { await page.waitForLoadState('networkidle'); await page.evaluate(() => document.fonts.ready); await new Promise(r => setTimeout(r, 400)); await page.pdf({path:${JSON.stringify(proposalPdf)}, format:'A4', printBackground:true, preferCSSPageSize:true}); return 'ok'; }`,
  );
  cli('close');
  session = null;
  log(`PDF generat · ${slug}`);

  execFileSync('vercel', ['--prod', '--yes', '--non-interactive'], {
    cwd: demoDir,
    stdio: 'ignore',
    timeout: 180000,
  });
  log(`Desplegat · ${slug}`);
} catch (error) {
  log(`ERROR · ${slug} · ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  if (session) {
    try {
      execFileSync('npx', ['--no-install', 'playwright', 'cli', `-s=${session}`, 'close'], {
        cwd: ROOT,
        stdio: 'ignore',
        timeout: 15000,
      });
    } catch {}
  }
  if (server) server.kill();
  await closeSql();
}
