#!/usr/bin/env node
// Scrape Infopark (Kerala) job listings from the command line and save them as CSV/JSON.
// The same scan runs inside the extension: Email companies -> "Find jobs at Infopark".
//
// Usage:
//   npm run scrape:infopark                      # all pages, entry-level software jobs
//   node scripts/infopark.js --pages 3           # only first 3 listing pages
//   node scripts/infopark.js --max-exp 2         # treat up to 2 years as entry level
//   node scripts/infopark.js --all               # keep every software job, any experience
//   npm run scrape:infopark -- --companies       # phone book of every company in the park
//
// Output: data/infopark-jobs.csv, data/infopark-jobs.json, data/infopark-companies.csv

const fs = require('fs');
const path = require('path');
const Infopark = require('../extension/infopark.js');

const OUT_DIR = path.join(__dirname, '..', 'data');
const args = process.argv.slice(2);
const argVal = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const csvCell = (v) => {
  const s = Array.isArray(v) ? v.join('; ') : v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows, cols) => [cols.join(','), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\n');

// Every company in the park (phone book): data/infopark-directory.csv/.json
async function phoneBook() {
  const res = await Infopark.directory({
    fetch: (url, opts = {}) => fetch(url, { ...opts, headers: { 'User-Agent': 'Mozilla/5.0 (job-search script)', ...(opts.headers || {}) } }),
    onProgress: ({ step, label, done, total }) =>
      process.stdout.write(step === 'list' ? `  list ${label} page ${done} (${total} companies)   \r` : `  profiles ${done}/${total}            \r`),
  });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'infopark-directory.json'), JSON.stringify(res, null, 2));
  fs.writeFileSync(path.join(OUT_DIR, 'infopark-directory.csv'), '﻿' + toCsv(res.companies.map((c) => ({ ...c, locations: c.locations.join(', ') })),
    ['name', 'email', 'emails', 'phones', 'website', 'locations', 'address', 'about', 'profileUrl']));
  const c = res.companies;
  console.log(`\n${c.length} companies: ${c.filter((x) => x.emails.length).length} with email, ${c.filter((x) => x.phones.length).length} with phone, ${c.filter((x) => x.website).length} with website.`);
  console.log(`Saved to ${path.join(OUT_DIR, 'infopark-directory.csv')}`);
}

async function main() {
  if (args.includes('--companies')) return phoneBook();
  const res = await Infopark.scan({
    fetch: (url) => fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (job-search script)' } }),
    maxPages: Number(argVal('--pages', 999)),
    maxExp: Number(argVal('--max-exp', 1)),
    keepAll: args.includes('--all'),
    onProgress: ({ step, done, total }) => process.stdout.write(`  ${step} ${done}/${total}   \r`),
  });

  const jobs = res.jobs.map((j) => ({ ...j, level: j.level.toUpperCase() }));
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'infopark-jobs.csv'), '﻿' + toCsv(jobs,
    ['level', 'why', 'title', 'company', 'experience', 'email', 'emails', 'phones', 'website', 'address', 'posted', 'lastDate', 'url']));
  fs.writeFileSync(path.join(OUT_DIR, 'infopark-jobs.json'), JSON.stringify(res, null, 2));
  const companies = Object.values(res.companies).map((c) => ({ ...c, jobs: res.jobs.filter((j) => j.company === c.company).map((j) => j.title) }));
  fs.writeFileSync(path.join(OUT_DIR, 'infopark-companies.csv'), '﻿' + toCsv(companies,
    ['company', 'emails', 'phones', 'website', 'address', 'jobs', 'about']));

  const n = (l) => res.jobs.filter((j) => j.level === l).length;
  console.log(`\n${res.listed} jobs listed, ${res.software} software. ${n('yes')} entry-level, ${n('maybe')} maybe, ${companies.length} companies.`);
  console.log(`Saved to ${OUT_DIR}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
