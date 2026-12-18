import fs from "node:fs";
import vm from "node:vm";
const html=fs.readFileSync("staging/admin-dashboard.html","utf8");
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).filter(s=>s.trim());
if(!scripts.length) throw new Error("No inline dashboard scripts found");
const main=scripts.find(s=>s.includes('const API_URL')&&s.includes('function showAdminPage'));
if(!main) throw new Error("Primary Admin Dashboard script not found");
new vm.Script(main,{filename:"admin-dashboard.inline.js"});
console.log("PASS: Admin Dashboard primary inline JavaScript syntax.");
