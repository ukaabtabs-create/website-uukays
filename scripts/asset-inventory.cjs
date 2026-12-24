// Read-only local asset inventory. Run: node scripts/asset-inventory.cjs
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pages = ['index.html', 'profil.html', 'kegiatan.html', 'karya.html', 'foto.html', 'hadist.html'];
const assets = new Map();
for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  for (const tag of html.match(/<(?:img|link|script)\b[^>]*>/gi) || []) {
    const match = tag.match(/\b(?:src|href)=["']([^"']+)["']/i);
    if (!match || /^(?:[a-z]+:|\/\/|#)/i.test(match[1])) continue;
    const url = match[1].split(/[?#]/)[0];
    if (!/\.(?:css|js|png|jpe?g|webp|avif|svg|gif)$/i.test(url)) continue;
    let file;
    try { file = path.resolve(root, decodeURIComponent(url).replace(/^\//, '')); }
    catch { continue; }
    if (!file.startsWith(root + path.sep)) continue;
    const key = path.relative(root, file).split(path.sep).join('/');
    if (!assets.has(key)) assets.set(key, { pages: new Set(), bytes: fs.existsSync(file) ? fs.statSync(file).size : null });
    assets.get(key).pages.add(page);
  }
}
const rows = [...assets].map(([file, info]) => ({ file, bytes: info.bytes, pages: [...info.pages] }))
  .sort((a, b) => (b.bytes || 0) - (a.bytes || 0));
console.log(JSON.stringify({ note: 'Unique direct HTML references only; excludes CSS URLs, external assets and dynamic requests.', assets: rows }, null, 2));
if (rows.some(row => row.bytes === null)) process.exitCode = 1;
