/* Automated Quarterly Site Audit (Links, Assets, SEO Meta, Headings, Schemas & i18n) */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HTML_FILES = [
  'index.html',
  'about/index.html',
  'programs/index.html',
  'gallery/index.html',
  'resources/index.html',
  'donate/index.html',
  'contact/index.html',
];

const failures = [];
const titles = new Set();
const descs = new Set();
const keywords = new Set();
const i18nKeys = new Set();
const placeholderKeys = new Set();
const pageTitleKeys = new Set();

for (const rel of HTML_FILES) {
  const full = path.join(ROOT, rel);
  const html = fs.readFileSync(full, 'utf8');
  const baseDir = path.dirname(full);

  // Check local href / src targets exist
  const refRe = /(src|href)="([^"]+)"/g;
  let m;
  while ((m = refRe.exec(html)) !== null) {
    const val = m[2];
    if (!val || /^(https?:|mailto:|tel:|#)/.test(val)) continue;
    const clean = val.split('#')[0].split('?')[0];
    if (!clean || clean === './') continue;
    const target = path.resolve(baseDir, clean);
    if (!fs.existsSync(target)) {
      failures.push(`${rel}: broken reference ${m[1]}="${val}"`);
    }
  }

  // Unique SEO tags
  const titleM = html.match(/<title>([\s\S]*?)<\/title>/);
  const descM = html.match(/<meta\s+name="description"\s+content="([^"]*)"/);
  const kwM = html.match(/<meta\s+name="keywords"\s+content="([^"]*)"/);
  if (!titleM || !titleM[1].trim()) failures.push(`${rel}: missing <title>`);
  else if (titles.has(titleM[1].trim())) failures.push(`${rel}: duplicate <title>`);
  else titles.add(titleM[1].trim());

  if (!descM || !descM[1].trim()) failures.push(`${rel}: missing meta description`);
  else if (descs.has(descM[1].trim())) failures.push(`${rel}: duplicate meta description`);
  else descs.add(descM[1].trim());

  if (!kwM || !kwM[1].trim()) failures.push(`${rel}: missing meta keywords`);
  else if (keywords.has(kwM[1].trim())) failures.push(`${rel}: duplicate meta keywords`);
  else keywords.add(kwM[1].trim());

  // Strict Heading hierarchy
  const levels = Array.from(html.matchAll(/<h([1-6])\b/g), (x) => Number(x[1]));
  if (levels.filter((l) => l === 1).length !== 1 || levels[0] !== 1) {
    failures.push(`${rel}: invalid H1 structure (${levels.join(',')})`);
  }
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] - levels[i - 1] > 1) {
      failures.push(`${rel}: skipped heading level ${levels[i - 1]} -> ${levels[i]}`);
    }
  }

  // JSON-LD schema check
  const ldM = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!ldM) failures.push(`${rel}: missing JSON-LD`);
  else {
    try {
      const ld = JSON.parse(ldM[1]);
      if (ld['@type'] !== 'NonprofitOrganization') failures.push(`${rel}: JSON-LD @type mismatch`);
    } catch (e) {
      failures.push(`${rel}: invalid JSON-LD (${e.message})`);
    }
  }

  // Image alt attribute check
  for (const imgTag of html.match(/<img\b[^>]*>/g) || []) {
    const altM = imgTag.match(/alt="([^"]*)"/);
    if (!altM || !altM[1].trim()) {
      failures.push(`${rel}: empty/missing alt on ${imgTag}`);
    }
  }

  for (const k of html.matchAll(/data-i18n="([^"]+)"/g)) i18nKeys.add(k[1]);
  for (const k of html.matchAll(/data-i18n-placeholder="([^"]+)"/g)) placeholderKeys.add(k[1]);
  for (const k of html.matchAll(/data-page-title-key="([^"]+)"/g)) pageTitleKeys.add(k[1]);
}

// Verify i18n keys in translations.js
const trSrc = fs.readFileSync(path.join(ROOT, 'assets/js/translations.js'), 'utf8');
const [enBlock, amBlock] = trSrc.split('am: {');
const allKeys = new Set([...i18nKeys, ...placeholderKeys, ...pageTitleKeys]);
const missingEn = [...allKeys].filter((k) => !enBlock.includes(`${k}:`));
const missingAm = [...allKeys].filter((k) => !amBlock.includes(`${k}:`));
if (missingEn.length) failures.push(`Missing EN keys: ${missingEn.join(', ')}`);
if (missingAm.length) failures.push(`Missing AM keys: ${missingAm.join(', ')}`);

console.log(`Audited ${HTML_FILES.length} pages, ${allKeys.size} bilingual keys.`);
if (failures.length) {
  console.error('AUDIT FAILURES:', failures);
  process.exit(1);
}
console.log('QUARTERLY SITE AUDIT PASSED (0 ERRORS).');
