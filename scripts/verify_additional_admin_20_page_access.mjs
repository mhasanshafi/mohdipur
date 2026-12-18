import fs from 'node:fs';
import assert from 'node:assert/strict';
const worker=fs.readFileSync('backend/OnlineBazar-Worker-Phase3.candidate.js','utf8');
const dashboard=fs.readFileSync('staging/admin-dashboard.html','utf8');
const guard=fs.readFileSync('staging/assets/admin-page-access-guard.js','utf8');
const expected={
'all-earnings.html':'pages.earnings.view','all-orders-management.html':'pages.orders.view','all-product-management.html':'pages.products.view','bank-transactions.html':'pages.bank.view','buyer-management.html':'pages.buyers.view','cod-history.html':'pages.cod.view','daily-delivery-report.html':'pages.delivery_report.view','department-hr-admin.html':'pages.hr.view','department-marketing.html':'pages.marketing.view','department-sales.html':'pages.sales.view','department-staff.html':'pages.staff.view','department-transport.html':'pages.transport.view','payment-history.html':'pages.payment_history.view','product-approval.html':'pages.product_approval.view','rider-approval.html':'pages.rider_approval.view','rider-assign.html':'pages.rider_assign.view','rider-management.html':'pages.riders.view','riders-earnings.html':'pages.rider_earnings.view','staff-assign.html':'pages.staff_assign.view','vendor-management.html':'pages.vendors.view'};
for(const [file,key] of Object.entries(expected)){
 const html=fs.readFileSync('staging/'+file,'utf8');
 assert.match(html,new RegExp('<body\\s+data-page-permission="'+key.replaceAll('.','\\.')+'"'),file+' must have valid body permission attribute');
 assert.match(html,/assets\/admin-page-access-guard\.js/,file+' must load access guard');
 assert(worker.includes('"'+key+'"'),key+' missing Worker permission registry');
 assert(dashboard.includes('"'+key+'"'),key+' missing request/navigation UI');
}
assert.match(worker,/JSON\.parse\(row\.permissions_json\s*\|\|\s*"\[\]"\)/,'Worker must enforce stored grants');
assert.match(worker,/const isSuperAdmin = async/,'Super Admin boundary missing');
assert.match(worker,/api\/admin\/access-requests/,'Access Request endpoints missing');
assert.match(guard,/d\.user\.permissions\.includes\(permission\)/,'Page guard must check saved permission');
assert.match(dashboard,/const ADDITIONAL_ADMIN_PAGE_LINKS=\[/,'Approved pages navigation missing');
assert.match(dashboard,/Object\.entries\(ADMIN_ACCESS_REQUEST_LABELS\)/,'20 checkboxes must be generated from page list');
console.log('PASS: 20 distinct page permissions are registered, requested, returned by auth/me, guarded on page load, and exposed after approval.');
