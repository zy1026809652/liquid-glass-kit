import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'bench-out', 'ios26-real');
fs.mkdirSync(OUT_DIR, { recursive: true });

const PAGES = [
  'https://www.apple.com/newsroom/2025/06/apple-introduces-a-delightful-and-elegant-new-software-design/',
  'https://www.apple.com/newsroom/2025/06/apple-elevates-the-iphone-experience-with-ios-26/'
];

async function run() {
  const found = new Set();
  for (const pageUrl of PAGES) {
    try {
      const res = await fetch(pageUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!res.ok) {
        console.log('HTTP', res.status, pageUrl);
        continue;
      }
      const html = await res.text();
      const re = /https:\/\/www\.apple\.com\/newsroom\/images\/2025\/06\/[^"'\s)]+?large_2x\.jpg/g;
      let m;
      while ((m = re.exec(html)) !== null) {
        if (!/og|meta|social/i.test(m[0])) found.add(m[0]);
      }
    } catch (e) {
      console.log('Page fetch error:', pageUrl, e.message);
    }
  }

  const urls = [...found];
  console.log(`Discovered ${urls.length} Apple Newsroom 2x iOS 26 / Liquid Glass image URLs:`);
  urls.forEach((u, i) => console.log(`  [${i}] ${path.basename(u)}`));

  const manifest = [];
  const wanted = /iOS-26-hero|Home-Screen-clear|Home-Screen-dark|Home-Screen-customization|Phone-unified|Safari|Music|Camera|Photos|CarPlay-Light|CarPlay-Dark/i;
  let count = 0;
  for (const u of urls) {
    if (count >= 8) break;
    if (!wanted.test(u)) continue;
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 20000) continue;
      const fname = path.basename(u).replace(/[^a-zA-Z0-9._-]/g, '_');
      const fp = path.join(OUT_DIR, fname);
      fs.writeFileSync(fp, buf);
      const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      manifest.push({ file: fname, url: u, bytes: buf.length, sha256 });
      console.log(`SAVED: ${fname} (${buf.length} bytes, sha256=${sha256.slice(0, 16)}...)`);
      count++;
    } catch (e) {
      console.log('Download err:', u, e.message);
    }
  }
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify({ timestamp: new Date().toISOString(), images: manifest }, null, 2));
  console.log(`Done. Saved ${manifest.length} official Apple iOS 26 images to bench-out/ios26-real/`);
}

run().catch((e) => { console.error(e); process.exit(1); });
