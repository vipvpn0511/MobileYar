import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = fs.readFileSync('index.html', 'utf8');
const enhancement = fs.readFileSync('public/enhancements.js', 'utf8');
const manifest = fs.readFileSync('public/manifest.webmanifest', 'utf8');

const inlineScripts = [...html.matchAll(/<script(?![^>]*\\bsrc=)[^>]*>([\\s\\S]*?)<\\/script>/gi)].map(m => m[1]).filter(x => x.trim());
assert.ok(inlineScripts.length, 'inline application script must exist');
for (const [i, code] of inlineScripts.entries()) new vm.Script(code, { filename: 'index-inline-' + i + '.js' });
new vm.Script(enhancement, { filename: 'enhancements.js' });
JSON.parse(manifest);

for (const token of ['mobileYarValidBackup', 'mobileYarBackupJSON', 'mobileYarHashPin', 'function INV()', 'function INMVSAVE', 'function MYLEDGEREXPORT']) {
  assert.ok(enhancement.includes(token), 'missing required feature: ' + token);
}
for (const token of ['ref-date-top', 'ref-market-grid', 'myBlueFlow', './enhancements.js']) {
  assert.ok(html.includes(token), 'missing dashboard element: ' + token);
}
console.log('MobileYar smoke tests passed: HTML/JS syntax, manifest, inventory, backup, PIN and dashboard.');
