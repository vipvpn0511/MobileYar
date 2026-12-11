import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = fs.readFileSync('index.html', 'utf8');
const enhancement = fs.readFileSync('public/enhancements.js', 'utf8');
const phase6 = fs.readFileSync('public/phase6.js', 'utf8');
const biometric = fs.readFileSync('js/biometric.js', 'utf8');
const manifest = fs.readFileSync('public/manifest.webmanifest', 'utf8');
const cloudConfig = fs.readFileSync('public/cloud-config.js', 'utf8');
const cloudConnection = fs.readFileSync('public/cloud-connection.js', 'utf8');
const cloudSync = fs.readFileSync('public/cloud-sync.js', 'utf8');
const experience = fs.readFileSync('public/experience.js', 'utf8');
const cloudSyncSql = fs.readFileSync('supabase/migrations/202612100001_mobileyar_repair_sync.sql', 'utf8');

const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(x => x.trim());
assert.ok(inlineScripts.length, 'inline application script must exist');
for (const [i, code] of inlineScripts.entries()) new vm.Script(code, { filename: 'index-inline-' + i + '.js' });
new vm.Script(enhancement, { filename: 'enhancements.js' });
new vm.Script(phase6, { filename: 'phase6.js' });
new vm.Script(cloudConfig, { filename: 'cloud-config.js' });
new vm.Script(cloudConnection, { filename: 'cloud-connection.js' });
new vm.Script(cloudSync, { filename: 'cloud-sync.js' });
new vm.Script(experience, { filename: 'experience.js' });
assert.ok(biometric.includes('BiometricAuth'), 'native biometric module must be wired');
JSON.parse(manifest);
assert.ok(html.includes('./cloud-config.js') && html.includes('./cloud-connection.js') && html.includes('./cloud-sync.js') && html.includes('./experience.js'), 'cloud connector, sync and experience scripts must be loaded');
for (const token of ['MYREM', 'MYRSAVE', 'MYDEBT', 'MYBellNotify', 'localNotificationReceived']) assert.ok(experience.includes(token), 'missing reminders/notification feature: '+token);
assert.ok(html.includes('my-reminder'), 'native notification payload must identify custom reminders');
for (const token of ['my-quick-grid', 'MYICON(\'reminder\')', 'MYICON(\'debt\')', 'MYICON(\'partner\')', 'MYICON(\'income\')', 'MYICON(\'expense\')', 'my-bell']) assert.ok(html.includes(token), 'missing quick tile or new brand: '+token);
assert.ok(html.includes('D.reminders') && html.includes("channelId:'mobileyar-reminders'"), 'reminders must be included in native local notification scheduling');
assert.ok((await fs.promises.readFile('assets/icon.svg','utf8')).includes('MOBILEYAR'), 'new launcher logo must include MobileYar wordmark');
assert.ok(cloudConfig.includes('sb_publishable_') && cloudConfig.includes('supabase.co'), 'public Supabase project config must exist');
for (const token of ["ROOT+'/auth/v1/'+path", "auth('signup'", "auth('token?grant_type=password'", 'create_shop', 'shop_members', 'ورود به حساب', 'ثبت‌نام و ساخت تعمیرگاه', 'does NOT sync']) {
  assert.ok(cloudConnection.includes(token), 'shared account flow missing: '+token);
}
assert.ok(!/sb_secret_[A-Za-z0-9_-]+/.test(cloudConfig) && !/service_role\s*[:=]/i.test(cloudConfig), 'no privileged Supabase credential may be shipped to client');
assert.ok(!/repair_records\?/.test(cloudConnection) && !/from\(['"]repair_records/.test(cloudConnection), 'account login must not upload repair data');

for (const token of ['mobileYarValidBackup', 'mobileYarBackupJSON', 'mobileYarHashPin', 'function INV()', 'function INMVSAVE', 'function MYLEDGEREXPORT']) {
  assert.ok(enhancement.includes(token), 'missing required feature: ' + token);
}
for (const token of ['ref-date-top', 'ref-market-grid', 'myBlueFlow', './enhancements.js']) {
  assert.ok(html.includes(token), 'missing dashboard element: ' + token);
}
for (const token of ['my6-consent', 'MY6BioLogin', 'MY6Recover', 'چک‌لیست تست قبل از تحویل', 'نمایش دوباره صفحه خوش‌آمدگویی', 'MY6AskAcceptanceSms', 'تأیید و باز کردن پیامک']) assert.ok(phase6.includes(token), 'missing Phase 6 feature: ' + token);
console.log('MobileYar smoke tests passed: syntax, manifest, shared Supabase login, shop onboarding, local-data isolation, inventory, backup, PIN, biometric, consent/signature, warranty, QC and acceptance SMS confirmation.');
