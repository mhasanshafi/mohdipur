import fs from 'node:fs';
const worker=fs.readFileSync('backend/OnlineBazar-Worker-Phase3.candidate.js','utf8');
const module=fs.readFileSync('staging/assets/admin-department-tools.js','utf8');
const dashboard=fs.readFileSync('staging/admin-dashboard.html','utf8');
const must=['/api/admin/staff-accounts','/api/admin/staff-access-requests','/api/admin/staff-assignments','/api/admin/staff-work-items','/api/admin/accounts'];
for(const x of must) if(!worker.includes(x)) throw new Error('Missing Worker route '+x);
const a=worker.indexOf('if(url.pathname==="/api/admin/staff-access-requests"');
const b=worker.indexOf('if(url.pathname==="/api/admin/staff-assignments"',a);
if(a<0||b<a||worker.slice(a,b).includes('isSuperAdmin()')||!worker.slice(a,b).includes('staffAdminAuth.role!=="admin"')) throw new Error('Staff access requests admin-role policy failed');
const c=worker.indexOf('// STAFF ACCOUNTS: separate workforce identities');
const d=worker.indexOf('// ADMIN: BUYER / VENDOR / RIDER ACCOUNT LIFECYCLE',c);
if(c<0||d<c||worker.slice(c,d).includes('isSuperAdmin()')||!worker.slice(c,d).includes('staffAdminAuth.role!=="admin"')) throw new Error('Staff account admin-role policy failed');
if(!worker.includes('JSON.parse(adminAccess.permissions_json||\"[]\")')||!worker.includes('JSON.parse(adminProfile.permissions_json||\"[]\")')||!worker.includes('JSON.parse(row.permissions_json || \"[]\")')) throw new Error('Additional Admin saved permissions are not enforced consistently');
new Function(module);
for(const f of ['department-marketing.html','department-hr-admin.html','department-staff.html','department-transport.html','staff-assign.html','department-sales.html']){
 const h=fs.readFileSync('staging/'+f,'utf8'); if(!h.includes('admin-department-tools.js')) throw new Error('Missing department module in '+f);
}
const buyer=fs.readFileSync('staging/buyer-management.html','utf8');
if(!buyer.includes('/api/admin/buyer-profiles')||!buyer.includes('d.buyer_profiles')||buyer.includes('admin_type!=="super_admin"')) throw new Error('Buyer Management API/access contract failed');
if(!dashboard.includes('PAGE_ACCESS_ENTRIES.filter(item=>can(item.permission))')||!dashboard.includes('if(adminProfile.admin_type==="super_admin"||adminProfile.admin_type==="additional_admin")')) throw new Error('Additional Admin dashboard page-permission links/access review UI missing');
const wrangler=fs.readFileSync('wrangler.toml','utf8');
const main=wrangler.match(/^main\s*=\s*"([^"]+)"/m)?.[1];
if(!main||!fs.existsSync(main)) throw new Error('Wrangler main entrypoint missing: '+main);
console.log('PASS: Worker policy, two-tier admin access, Buyer API, department UI, dashboard links and Wrangler entrypoint');
