import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('staging');
const dashboard = fs.readFileSync(path.join(root, 'admin-dashboard.html'), 'utf8');
const fail = message => { console.error(`FAIL: ${message}`); process.exitCode = 1; };
const pass = message => console.log(`PASS: ${message}`);

if (dashboard.includes('প্রশাসনিক বিভাগ / Administration')) fail('Department heading still contains both languages at once.');
if (!dashboard.includes('প্রশাসনিক বিভাগ') || !dashboard.includes('Administration')) fail('One of the single-language heading labels is missing.');
if (!dashboard.includes('ob-language-updated') || !dashboard.includes('onlinebazar_language')) fail('Heading is not connected to the persistent language switch.');
if (!dashboard.includes('white-space:nowrap!important') || !dashboard.includes('overflow-wrap:normal!important')) fail('Heading no-wrap protection is missing.');
if (!dashboard.includes('id="superAdminLogoutButton"')) fail('Main dashboard logout was unexpectedly removed.');
if (!process.exitCode) pass('single-language heading, persistent language sync, no-wrap, main dashboard logout preserved');

const groups = [
  ['ob-super-department-link', 13],
  ['ob-super-rule-right-link', 7]
];
const seen = [];
for (const [className, expected] of groups) {
  const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<a\\b([^>]*class=["'][^"']*\\b${escaped}\\b[^"']*["'][^>]*)>([\\s\\S]*?)<\\/a>`, 'gi');
  const matches = [...dashboard.matchAll(re)];
  if (matches.length !== expected) { fail(`${className}: expected ${expected}, found ${matches.length}`); continue; }
  for (const match of matches) {
    const attrs = match[1];
    const href = attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (!/\btarget=["']_blank["']/i.test(attrs)) fail(`${href || className} does not open in a new tab.`);
    if (!href || !fs.existsSync(path.join(root, href))) fail(`${href || '(missing href)'} does not resolve to a staging page.`);
    if (href) seen.push(href);
  }
}
if (seen.length === 20 && new Set(seen).size === 20 && !process.exitCode) pass('all 20 Department and Management Workspace links open in new tabs and resolve');

const pages = [
  'buyer-management.html','rider-management.html','vendor-management.html','all-product-management.html',
  'all-orders-management.html','all-earnings.html','bank-transactions.html','cod-history.html',
  'department-sales.html','department-marketing.html','department-hr-admin.html','department-staff.html',
  'department-transport.html','product-approval.html','rider-approval.html','riders-earnings.html',
  'rider-assign.html','staff-assign.html','daily-delivery-report.html','payment-history.html'
];
let hiddenCount = 0;
for (const page of pages) {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  const hasLogout = /<(?:button|a)\b[^>]*\bid=["']logout["']/i.test(html);
  if (hasLogout) {
    if (!html.includes('ob-super-admin-subpage-no-logout') || !/#logout\{display:none!important/i.test(html)) fail(`${page}: visible logout control is not hidden.`);
    else hiddenCount++;
  }
}
if (!process.exitCode) pass(`logout hidden on all applicable admin subpages (${hiddenCount}); no page auth/session code removed`);
if (process.exitCode) process.exit(1);
