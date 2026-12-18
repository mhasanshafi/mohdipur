import fs from 'node:fs';
const html=fs.readFileSync(new URL('../staging/admin-dashboard.html',import.meta.url),'utf8');
const selector='document.querySelectorAll(".employee-dashboard-button, .ob-super-department-link, .ob-super-rule-right-link, .ob-super-side-link[data-super-admin-control-tab]")';
const checks={
  'session transfer covers all department and management links':html.includes(selector),
  'new tab is opened through a same-origin blank context':html.includes('window.open("about:blank","_blank")'),
  'session token is copied before navigation':html.indexOf('child.sessionStorage.setItem("onlinebazar_staging_token",adminToken)')>html.indexOf('window.open("about:blank","_blank")') && html.indexOf('child.location.href=link.href')>html.indexOf('child.sessionStorage.setItem("onlinebazar_staging_token",adminToken)'),
  'opener is detached after session copy':html.includes('child.opener=null'),
  'token is not placed in URL':!(/(?:href|location\.href)\s*=\s*[^;]*onlinebazar_staging_token/.test(html)),
  'all 20 dashboard links remain new-tab links':(html.match(/class="(?:ob-super-department-link ob-super-rule-link|ob-super-rule-right-link)"[^>]*target="_blank"/g)||[]).length===20,
  'main dashboard logout remains':html.includes('id="superAdminLogoutButton"'),
  'Admin Management control opens a separate tab':html.includes('href="admin-dashboard.html?control=admins" target="_blank"'),
  'Employee Role control opens a separate tab':html.includes('href="admin-dashboard.html?control=employees" target="_blank"'),
  'new tab restores requested control after authentication':html.includes('requestedControl==="admins"') && html.includes('requestedControl==="employees"'),
  '20 page permissions are individually editable':html.includes('permissionEntries.filter(([key])=>key.startsWith("pages."))') && html.includes('data-admin-id='),
  'new Additional Admin receives only selected page permissions':html.includes('permissions=[...document.querySelectorAll(\'input[name="additionalAdminPermission"]:checked\')].map(x=>x.value)')
};
for(const [name,ok] of Object.entries(checks)) console.log(`${ok?'PASS':'FAIL'}: ${name}`);
if(Object.values(checks).some(x=>!x)) process.exit(1);
