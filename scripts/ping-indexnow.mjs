/**
 * Post-deploy IndexNow ping script for Asia Golf Specialists.
 * Submits canonical URLs from https://www.asiagolfspecialists.com/sitemap.xml
 * (or priority changed URLs via --changed-only using src/data/lastmod-manifest.json)
 * to Bing, Yandex, Seznam & Naver via api.indexnow.org, feeding ChatGPT Search,
 * Microsoft Copilot, DuckDuckGo, and Perplexity immediately after deployment.
 *
 * Usage:
 *   node --use-system-ca scripts/ping-indexnow.mjs
 *   node --use-system-ca scripts/ping-indexnow.mjs --changed-only
 *   node --use-system-ca scripts/ping-indexnow.mjs --dry-run
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const HOST = 'www.asiagolfspecialists.com';
const KEY = 'ags2026indexnow8f9a2b4c6d1e';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;

function fileToCanonicalUrl(relFile) {
  let m;
  if ((m = relFile.match(/^src\/data\/blog-posts\/([a-z0-9-]+)\.json$/))) {
    return `https://${HOST}/blog/${m[1]}/`;
  }
  if ((m = relFile.match(/^src\/data\/packages\/([a-z0-9-]+)\.json$/))) {
    return `https://${HOST}/packages/${m[1]}/`;
  }
  if ((m = relFile.match(/^src\/data\/courses\/(vietnam|thailand|cambodia)\/([a-z0-9-]+)\.json$/))) {
    return `https://${HOST}/courses/${m[1]}/${m[2]}/`;
  }
  if ((m = relFile.match(/^src\/data\/tours\/([a-z0-9-]+)\.data\.ts$/))) {
    return `https://${HOST}/tours/${m[1]}/`;
  }
  if ((m = relFile.match(/^src\/data\/seo-articles\/([a-z0-9-]+)\.json$/))) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(rootDir, relFile), 'utf8'));
      if (!j.noindex && j.category) {
        return `https://${HOST}/destinations/${j.category}/${m[1]}/`;
      }
    } catch { /* ignore */ }
  }
  if ((m = relFile.match(/^src\/app\/(.*)\/page\.tsx$/))) {
    if (!m[1].includes('[') && !m[1].startsWith('trade-portal') && !m[1].startsWith('gallery')) {
      return `https://${HOST}/${m[1]}/`;
    }
  }
  if (relFile === 'src/app/page.tsx') return `https://${HOST}/`;
  return null;
}

function collectRecentlyChangedUrls(validSet) {
  const manifestPath = path.join(rootDir, 'src/data/lastmod-manifest.json');
  if (!fs.existsSync(manifestPath)) return [];
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const cutoffMs = Date.now() - 48 * 60 * 60 * 1000; // last 48h
  const urls = new Set([
    `https://${HOST}/`,
    `https://${HOST}/llms.txt`,
    `https://${HOST}/llms-full.txt`,
  ]);

  for (const [relFile, entry] of Object.entries(manifest)) {
    const ts = entry && typeof entry === 'object' && entry.lastmod ? Date.parse(entry.lastmod) : 0;
    if (ts >= cutoffMs) {
      const u = fileToCanonicalUrl(relFile);
      if (u && (!validSet.size || validSet.has(u))) urls.add(u);
    }
  }
  return [...urls];
}

async function main() {
  console.log(`[IndexNow] Fetching live sitemap: ${SITEMAP_URL}`);
  const res = await fetch(SITEMAP_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch sitemap (${res.status})`);
  }
  const xml = await res.text();
  const sitemapUrls = [...xml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/g)].map((m) => m[1]);
  if (sitemapUrls.length === 0) {
    throw new Error('No <loc> URLs found in sitemap.xml');
  }

  const changedOnly = process.argv.includes('--changed-only');
  const validSet = new Set(sitemapUrls);
  let urls = changedOnly ? collectRecentlyChangedUrls(validSet) : [...sitemapUrls, `https://${HOST}/llms.txt`, `https://${HOST}/llms-full.txt`];
  if (urls.length === 0) urls = sitemapUrls;

  console.log(`[IndexNow] Prepared ${urls.length} canonical URLs (${changedOnly ? 'changed-only 48h' : 'full sitemap + llms.txt'}).`);

  const dryRun = process.argv.includes('--dry-run');
  if (dryRun) {
    console.log(`[IndexNow] DRY RUN — would submit ${urls.length} URLs using key ${KEY}. Sample:`, urls.slice(0, 8));
    return;
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  };

  const ping = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const body = await ping.text();
  if (ping.ok || ping.status === 202) {
    console.log(`[IndexNow] SUCCESS (HTTP ${ping.status}) — ${urls.length} URLs submitted.`);
  } else {
    console.error(`[IndexNow] FAILED (HTTP ${ping.status}): ${body}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[IndexNow] Error:', err);
  process.exit(1);
});
