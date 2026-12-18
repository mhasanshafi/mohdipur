(()=>{
"use strict";
const body=document.body;const permission=body?.dataset?.pagePermission;if(!permission)return;
const main=document.querySelector("main")||document.body;main.style.visibility="hidden";
const token=sessionStorage.getItem("onlinebazar_staging_token")||localStorage.getItem("onlinebazar_staging_token")||"";
const API="https://royal-cloud-1518.mhasanshafi700.workers.dev";
(async()=>{try{if(!token)throw Error("Admin login required");const r=await fetch(API+"/api/auth/me",{headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!r.ok||!d.success||d.user?.role!=="admin")throw Error("Admin login required");if(d.user.admin_type!=="super_admin"&&!(Array.isArray(d.user.permissions)&&d.user.permissions.includes(permission)))throw Error("এই পেজ ব্যবহারের অনুমতি আপনার অ্যাকাউন্টে দেওয়া নেই। Super Admin-এর কাছে অ্যাক্সেস চান।");main.style.visibility="visible";}catch(e){main.replaceChildren();main.style.visibility="visible";const box=document.createElement("section");box.style.cssText="max-width:760px;margin:12vh auto;padding:28px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;color:#172337;font:600 16px system-ui;text-align:center";box.textContent=e.message||"Admin access required";const a=document.createElement("a");a.href="admin.html";a.textContent=" · Login";a.style.cssText="color:#075db5";box.append(a);main.append(box);}})();
})();
