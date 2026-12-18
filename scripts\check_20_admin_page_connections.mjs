import fs from 'node:fs';

const root = 'staging/';
const dashboard = fs.readFileSync(root + 'admin-dashboard.html', 'utf8');
const worker = fs.readFileSync('backend/OnlineBazar-Worker-Phase3.candidate.js', 'utf8');
const anchors = [...dashboard.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
  .filter(([_, attrs]) => /ob-super-department-link|ob-super-rule-right-link/.test(attrs));
if (anchors.length !== 20) throw new Error(`Expected 20 admin page links, found ${anchors.length}`);

const pageLinks = anchors.map(([_, attrs, body]) => {
  const href = attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
  const label = body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!href || href.startsWith('http') || href.includes('..')) throw new Error(`Unsafe/missing page URL: ${label}`);
  if (!fs.existsSync(root + href)) throw new Error(`Missing page target ${href} (${label})`);
  return { href, label };
});

const additionalAdminPages = [
  'rider-management.html','vendor-management.html','all-product-management.html',
  'all-orders-management.html','all-earnings.html','bank-transactions.html','cod-history.html',
  'product-approval.html','rider-approval.html','riders-earnings.html','rider-assign.html',
  'daily-delivery-report.html','payment-history.html'
];
for (const page of additionalAdminPages) {
  const source = fs.readFileSync(root + page, 'utf8');
  if (/admin_type\s*!==\s*["']super_admin["']/.test(source)) {
    throw new Error(`Additional Admin is still blocked by frontend guard: ${page}`);
  }
  if (!source.includes('["super_admin","additional_admin"].includes(')) {
    throw new Error(`Two-tier admin allowlist missing: ${page}`);
  }
}

const expected = {
  'buyer-management.html': ['/api/admin/buyer-profiles'],
  'rider-management.html': ['/api/admin/riders'],
  'vendor-management.html': ['/api/admin/vendor-profiles'],
  'all-product-management.html': ['/api/admin/products'],
  'all-orders-management.html': ['/api/admin/orders'],
  'all-earnings.html': ['/api/admin/delivery-earnings'],
  'bank-transactions.html': ['/api/admin/payment-transactions'],
  'cod-history.html': ['/api/admin/delivery-collections'],
  'department-sales.html': ['/api/admin/orders'],
  'department-marketing.html': ['/api/admin/staff-work-items'],
  'department-hr-admin.html': ['/api/admin/staff-accounts','/api/admin/accounts','/api/admin/staff-access-requests'],
  'department-staff.html': ['/api/admin/staff-work-items'],
  'department-transport.html': ['/api/admin/staff-work-items'],
  'product-approval.html': ['/api/admin/products'],
  'rider-approval.html': ['/api/admin/delivery-profiles'],
  'riders-earnings.html': ['/api/admin/delivery-earnings'],
  'rider-assign.html': ['/api/admin/orders/assign-delivery','/api/admin/delivery-profiles'],
  'staff-assign.html': ['/api/admin/staff-assignments'],
  'daily-delivery-report.html': ['/api/admin/delivery-daily-overview'],
  'payment-history.html': ['/api/admin/payments']
};
const sharedDepartmentModule = fs.readFileSync(root + 'assets/admin-department-tools.js','utf8');
for (const [page, endpoints] of Object.entries(expected)) {
  const pageSource = fs.readFileSync(root + page, 'utf8');
  const source = pageSource + (pageSource.includes('admin-department-tools.js') ? sharedDepartmentModule : '');
  for (const endpoint of endpoints) {
    if (!source.includes(endpoint)) throw new Error(`${page} does not call ${endpoint}`);
    if (!worker.includes(endpoint)) throw new Error(`Worker does not contain handler for ${endpoint} (${page})`);
  }
}
if (!worker.includes('JSON.parse(row.permissions_json || \"[]\")')) {
  throw new Error('Additional Admin saved permission policy is missing in Worker');
}
if (!worker.includes('const isSuperAdmin = async')) {
  throw new Error('Super Admin-only control boundary is missing in Worker');
}
console.log('PASS: all 20 page URLs exist; 13 normal-admin page gates allow both admin types; page APIs map to Worker routes; Super Admin-only boundary retained.');
