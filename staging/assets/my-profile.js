/* OnlineBazar shared authenticated-user profile menu (Staging). */
(function(){
 "use strict";
 if(window.__obMyProfileMenuLoaded)return;
 window.__obMyProfileMenuLoaded=true;
 const API="https://royal-cloud-1518.mhasanshafi700.workers.dev";
 const token=sessionStorage.getItem("onlinebazar_staging_token")||localStorage.getItem("onlinebazar_staging_token")||"";
 if(!token)return;
 const cached=(()=>{for(const store of [sessionStorage,localStorage]){try{const value=store.getItem("onlinebazar_staging_user");if(value)return JSON.parse(value);}catch(_){}}return null;})();
 const roleNames={buyer:"Buyer",vendor:"Vendor",admin:"Admin",delivery_man:"Rider",manager:"Manager",assistant_manager:"Assistant Manager",marketing_manager:"Marketing Manager",assistant_marketing_manager:"Assistant Marketing Manager",hr_manager:"HR Manager",operations_manager:"Operations Manager",accounts_manager:"Accounts Manager",hr_assistant:"HR Assistant",marketing_assistant:"Marketing Assistant",general_assistant:"General Assistant",customer_support_assistant:"Customer Support Assistant",accounts_assistant:"Accounts Assistant",inventory_assistant:"Inventory Assistant",staff:"Staff",staff_supervisor:"Staff Supervisor",transport_manager:"Transport Manager",sales_manager:"Sales Manager",sales_supervisor:"Sales Supervisor"};
 const style=document.createElement("style");
 style.textContent=`
 .ob-my-profile-wrap{position:absolute!important;right:clamp(12px,2vw,28px)!important;top:50%!important;transform:translateY(-50%);display:inline-flex;align-items:center;flex:0 0 auto;margin:0!important;z-index:10020}
 .ob-dashboard-topbar .ob-my-profile-wrap{position:static!important;right:auto!important;top:auto!important;transform:none!important;margin:0!important;z-index:10020}
 .ob-my-profile-trigger{display:inline-flex!important;align-items:center;justify-content:center;gap:7px;width:auto!important;min-width:42px;min-height:40px;margin:0!important;padding:8px 11px!important;border:1px solid #ffffff70!important;border-radius:11px!important;background:#ffffff20!important;color:inherit!important;font-family:inherit!important;font-size:13px!important;font-weight:700!important;line-height:1.2!important;cursor:pointer}
 .ob-my-profile-trigger .ob-profile-glyph{font-size:19px;line-height:1}
 .ob-my-profile-menu{position:absolute;right:0;top:calc(100% + 9px);width:190px;padding:7px;border:1px solid #dce5ed;border-radius:12px;background:#fff;color:#1b2c40;box-shadow:0 12px 32px #132b4828;z-index:10030}
 .ob-my-profile-menu[hidden]{display:none!important}
 .ob-my-profile-menu button{display:block!important;width:100%!important;margin:0!important;padding:11px 12px!important;border:0!important;border-radius:8px!important;background:#fff!important;color:#20334b!important;text-align:left!important;font:700 13px/1.4 system-ui,sans-serif!important;cursor:pointer}
 .ob-my-profile-menu button:hover{background:#edf5f2!important}
 .ob-my-profile-backdrop{position:fixed;inset:0;z-index:10040;display:grid;place-items:center;padding:18px;background:#0b1c2c80}
 .ob-my-profile-backdrop[hidden]{display:none!important}
 .ob-my-profile-dialog{width:min(100%,520px);max-height:min(82vh,680px);overflow:auto;padding:22px;border:1px solid #dce5ed;border-radius:18px;background:#fff;color:#1b2c40;box-shadow:0 22px 70px #081b2d55}
 .ob-my-profile-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
 .ob-my-profile-dialog h2{margin:0;font-size:21px;color:#173d2a}
 .ob-my-profile-close{width:auto!important;margin:0!important;padding:7px 11px!important;border:0!important;border-radius:8px!important;background:#edf2f5!important;color:#26364b!important;font-size:18px!important;cursor:pointer}
 .ob-my-profile-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .ob-my-profile-field{min-width:0;padding:12px;border:1px solid #e4ebf0;border-radius:10px;background:#f8fafc}
 .ob-my-profile-field small{display:block;margin-bottom:4px;color:#64748b;font-size:11px}
 .ob-my-profile-field strong{display:block;overflow-wrap:anywhere;font-size:13px;color:#1e293b}
 .ob-my-profile-message{margin:12px 0 0;color:#64748b;font-size:13px}
 @media(max-width:560px){.ob-my-profile-fields{grid-template-columns:1fr}.ob-my-profile-trigger{min-width:38px;padding:8px!important}.ob-my-profile-trigger .ob-profile-label{display:none}}
 `;
 document.head.append(style);
 const hosts=[
  // Super Admin top actions intentionally have no shared Profile button.
  ...document.querySelectorAll("#additionalAdminDashboard .additional-header"),
  ...document.querySelectorAll(".ob-dashboard-topbar"),
  ...document.querySelectorAll("body > header.top"),
  ...document.querySelectorAll("body > header .nav")
 ];
 const unique=[...new Set(hosts)];
 if(!unique.length)return;
 const backdrop=document.createElement("div");backdrop.className="ob-my-profile-backdrop";backdrop.hidden=true;
 const dialog=document.createElement("section");dialog.className="ob-my-profile-dialog";dialog.setAttribute("role","dialog");dialog.setAttribute("aria-modal","true");dialog.setAttribute("aria-labelledby","obMyProfileTitle");
 const head=document.createElement("div");head.className="ob-my-profile-dialog-head";
 const title=document.createElement("h2");title.id="obMyProfileTitle";title.textContent="My Profile";
 const close=document.createElement("button");close.type="button";close.className="ob-my-profile-close";close.setAttribute("aria-label","Close profile");close.textContent="×";
 head.append(title,close);
 const fields=document.createElement("div");fields.className="ob-my-profile-fields";
 const message=document.createElement("p");message.className="ob-my-profile-message";message.textContent="আপনার নিজের অ্যাকাউন্টের তথ্য দেখানো হচ্ছে।";
 dialog.append(head,fields,message);backdrop.append(dialog);document.body.append(backdrop);
 function closeDialog(){backdrop.hidden=true;}
 close.addEventListener("click",closeDialog);
 backdrop.addEventListener("click",e=>{if(e.target===backdrop)closeDialog();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")closeDialog();});
 function addField(label,value){const wrap=document.createElement("div");wrap.className="ob-my-profile-field";const small=document.createElement("small");small.textContent=label;const strong=document.createElement("strong");strong.textContent=value==null||value===""?"—":String(value);wrap.append(small,strong);fields.append(wrap);}
 function displayProfile(user){
  fields.replaceChildren();
  const role=user.job_role||user.role||user.admin_type||"";
  const values=[
   ["Full Name",user.full_name||user.name],
   ["User ID",user.id||user.user_id||user.employee_id],
   ["Role / Designation",roleNames[role]||String(role).replaceAll("_"," ")||"—"],
   ["Email",user.email],
   ["Phone",user.phone||user.mobile],
   ["Department",user.department||user.department_name],
   ["Employee ID",user.employee_id],
   ["Account Status",user.status||user.account_status||user.approval_status]
  ];
  values.forEach(([label,value])=>{if(value!==undefined&&value!==null&&value!=="")addField(label,value);});
  if(!fields.childElementCount)addField("Account","প্রোফাইলের তথ্য পাওয়া যায়নি");
 }
 async function openProfile(){
  backdrop.hidden=false;fields.replaceChildren();message.textContent="প্রোফাইল লোড হচ্ছে…";
  try{
   const response=await fetch(API+"/api/auth/me",{headers:{Authorization:"Bearer "+token}});
   const data=await response.json();
   if(!response.ok||!data.success||!data.user)throw new Error(data.message||"প্রোফাইল লোড করা যায়নি। আবার লগইন করুন।");
   displayProfile(data.user);message.textContent="এটি আপনার লগইন করা অ্যাকাউন্টের প্রোফাইল।";
  }catch(error){
   if(cached){displayProfile(cached);message.textContent="সার্ভার থেকে তথ্য আনা যায়নি; সংরক্ষিত অ্যাকাউন্ট তথ্য দেখানো হচ্ছে।";}
   else message.textContent=error.message||"প্রোফাইল লোড করা যায়নি।";
  }
 }
 unique.forEach(host=>{
  if(host.querySelector(":scope > .ob-my-profile-wrap"))return;
  const wrap=document.createElement("div");wrap.className="ob-my-profile-wrap";
  const trigger=document.createElement("button");trigger.type="button";trigger.className="ob-my-profile-trigger";trigger.setAttribute("aria-haspopup","true");trigger.setAttribute("aria-expanded","false");trigger.innerHTML='<span class="ob-profile-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"></circle><path d="M4 21c.8-4 3.5-6 8-6s7.2 2 8 6"></path></svg></span><span class="ob-profile-label">Profile</span>';
  wrap.append(trigger);
  trigger.removeAttribute("aria-haspopup");
  trigger.removeAttribute("aria-expanded");
  trigger.addEventListener("click",openProfile);
  host.style.position=host.style.position||"relative";
  const logout=host.querySelector("#superAdminLogoutButton,#additionalAdminLogoutButton,#logoutButton,#logout");
  if(logout)logout.style.marginRight="0";
  host.append(wrap);
 });
})();