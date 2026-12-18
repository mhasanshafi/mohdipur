(()=>{"use strict";
const API="https://royal-cloud-1518.mhasanshafi700.workers.dev";
const token=localStorage.getItem("onlinebazar_staging_token")||"";
const role=document.body.dataset.staffRole||"";
if(!token||!role)return;
const titles={manager:"ম্যানেজমেন্ট ও টিম",assistant_manager:"ম্যানেজমেন্ট সাপোর্ট",hr_manager:"HR ব্যবস্থাপনা",hr_assistant:"HR সাপোর্ট",operations_manager:"অপারেশনস",accounts_manager:"অ্যাকাউন্টস ব্যবস্থাপনা",accounts_assistant:"অ্যাকাউন্টস সাপোর্ট",staff_supervisor:"স্টাফ সুপারভিশন",transport_manager:"ট্রান্সপোর্ট ও ডিসপ্যাচ",sales_manager:"সেলস ব্যবস্থাপনা",sales_supervisor:"সেলস সুপারভিশন",customer_support_assistant:"কাস্টমার সাপোর্ট",inventory_assistant:"ইনভেন্টরি",marketing_manager:"মার্কেটিং ব্যবস্থাপনা",assistant_marketing_manager:"মার্কেটিং সমন্বয়",marketing_assistant:"মার্কেটিং সাপোর্ট",general_assistant:"সাধারণ অফিস সাপোর্ট",staff:"নিজস্ব কাজ ও আপডেট"};
const needs={
 manager:["team.members.view","team.history.view","vendors.view"],assistant_manager:["team.members.view"],hr_manager:["team.members.view"],hr_assistant:["team.members.view"],staff_supervisor:["team.members.view"],
 operations_manager:["orders.pending.view"],transport_manager:["delivery.assign","cod.view"],
 sales_manager:["orders.all.view"],sales_supervisor:["orders.all.view"],
 customer_support_assistant:["orders.all.view","buyers.view"],
 inventory_assistant:["products.view"],accounts_manager:["payments.view","cod.view"],accounts_assistant:["payments.view"]
};
const roleGuides={
 assistant_marketing_manager:["Campaign Coordination","Marketing Manager-এর পরিকল্পনা অনুযায়ী ক্যাম্পেইন, কনটেন্ট ও প্রচারণার অগ্রগতি সমন্বয় করুন।"],
 general_assistant:["Office Support","ডকুমেন্ট, সময়সূচি, অফিস সমন্বয় এবং Admin/Manager থেকে বরাদ্দ করা সাধারণ কাজ সম্পন্ন করুন।"],
 staff:["My Work","শুধু নিজের বরাদ্দকৃত কাজ, দৈনিক আপডেট এবং কাজ জমা দেওয়ার দায়িত্ব পালন করুন।"]
};
const section=document.createElement("section");section.className="role-module-center";
const h=document.createElement("h2");h.textContent=titles[role]||"বিভাগীয় কাজের কেন্দ্র";section.append(h);
const intro=document.createElement("p");intro.textContent="অনুমোদিত Access অনুযায়ী বাস্তব সিস্টেমের তথ্য এখানে দেখানো হবে।";section.append(intro);
const body=document.createElement("div");body.className="role-module-body";section.append(body);
const workspace=document.getElementById("workspace");if(workspace)workspace.insertAdjacentElement("afterend",section);else return;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
const money=v=>"৳"+Number(v||0).toLocaleString("en-BD",{minimumFractionDigits:2,maximumFractionDigits:2});
async function get(path){const r=await fetch(API+path,{headers:{Authorization:"Bearer "+token}});let d={};try{d=await r.json()}catch{}if(!r.ok||!d.success)throw Error(d.message||"তথ্য লোড করা যায়নি");return d;}
function table(parent,heads,rows){if(!rows.length){parent.append(el("p","module-empty","এখনো কোনো রেকর্ড নেই।"));return;}const wrap=el("div","module-table-wrap"),t=document.createElement("table"),thead=document.createElement("thead"),tr=document.createElement("tr");heads.forEach(x=>tr.append(el("th","",x)));thead.append(tr);t.append(thead);const tb=document.createElement("tbody");rows.forEach(row=>{const line=document.createElement("tr");row.forEach(value=>{const cell=el("td","");if(value instanceof Node)cell.append(value);else cell.textContent=String(value??"—");line.append(cell)});tb.append(line)});t.append(tb);wrap.append(t);parent.append(wrap);}
function panel(title,desc){const p=el("article","module-card");p.append(el("h3","",title));if(desc)p.append(el("p","module-desc",desc));body.append(p);return p;}function metrics(parent,items){const grid=el("div","module-metrics");items.forEach(([label,value])=>{const m=el("div","module-metric");m.append(el("span","",label),el("strong","",value));grid.append(m)});parent.append(grid)}
function has(grants,key){return grants.includes(key);}
function denied(parent,permission){parent.append(el("p","module-denied","এই মডিউল দেখতে Admin-এর অনুমতি প্রয়োজন: "+permission+"। Header-এর “Access Request to Admin” থেকে আবেদন করুন।"));}
async function loadWorkCenter(grants){
 const p=panel("আমার কাজ ও টাস্ক","আপনার নামে বরাদ্দকৃত কাজ, অগ্রগতি এবং জমা দেওয়ার অবস্থা।");
 try{
  const d=await get("/api/staff/work-items?type=task"),items=(d.items||[]).filter(x=>x.assigned_staff_id||x.item_type==="task");
  if(!items.length)p.append(el("p","module-empty","এখনো কোনো টাস্ক বরাদ্দ হয়নি।"));
  items.forEach(item=>{
   const row=el("div","module-submission");row.append(el("strong","",item.title),el("span","",item.status+" · "+(item.priority||"normal")));
   if(item.description)row.append(el("p","module-desc",item.description));
   if(item.due_at)row.append(el("small","", "শেষ তারিখ: "+item.due_at));
   if(item.review_note)row.append(el("p","module-desc","Review: "+item.review_note));
   if(item.is_mine){
    const select=el("select","");[["in_progress","কাজ চলছে"],["submitted","কাজ জমা"],["blocked","সমস্যা আছে"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;o.selected=item.status===v;select.append(o)});
    const btn=el("button","module-action","আপডেট");btn.type="button";btn.addEventListener("click",async()=>{btn.disabled=true;try{const r=await fetch(API+"/api/staff/work-items/"+item.id,{method:"PATCH",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({status:select.value})});const x=await r.json();if(!r.ok||!x.success)throw Error(x.message||"আপডেট হয়নি");await load()}catch(e){row.append(el("p","module-error",e.message));btn.disabled=false}});row.append(select,btn);
   }
   if(has(grants,"team.members.view")&&item.is_created_by_me&&item.status==="submitted"){
    const approve=el("button","module-action","অনুমোদন");approve.type="button";
    const reject=el("button","module-action","প্রত্যাখ্যান");reject.type="button";
    const note=el("input","");note.placeholder="Review note (ঐচ্ছিক)";note.maxLength=2000;
    const review=async status=>{approve.disabled=true;reject.disabled=true;try{const r=await fetch(API+"/api/staff/team-work-items/"+item.id,{method:"PATCH",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({status,review_note:note.value.trim()})});const x=await r.json();if(!r.ok||!x.success)throw Error(x.message||"Review হয়নি");await load()}catch(e){row.append(el("p","module-error",e.message));approve.disabled=false;reject.disabled=false}};
    approve.addEventListener("click",()=>review("approved"));reject.addEventListener("click",()=>review("rejected"));row.append(note,approve,reject);
   }
   p.append(row);
  });
 }catch(e){p.append(el("p","module-error",e.message))}
 if(has(grants,"team.members.view")){
  const teamPanel=panel("টিমে কাজ বরাদ্দ","শুধু Admin কর্তৃক আপনার সঙ্গে যুক্ত সক্রিয় কর্মীদের কাজ দিতে পারবেন।");
  try{
   const team=await get("/api/staff/team"),members=(team.staff||[]).filter(x=>x.account_status==="active");
   if(!members.length)teamPanel.append(el("p","module-empty","আপনার টিমে কোনো সক্রিয় কর্মী যুক্ত নেই।"));
   else{
    const form=el("form","module-form"),member=el("select","");member.required=true;member.append(el("option","","কর্মী নির্বাচন করুন"));
    members.forEach(x=>{const o=el("option","",x.full_name+" · "+x.job_role);o.value=x.id;member.append(o)});
    const title=el("input","");title.required=true;title.minLength=3;title.maxLength=160;title.placeholder="টাস্কের শিরোনাম";
    const desc=el("textarea","");desc.maxLength=5000;desc.placeholder="কাজের নির্দেশনা";
    const priority=el("select","");[["normal","সাধারণ"],["high","উচ্চ"],["urgent","জরুরি"],["low","নিম্ন"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;priority.append(o)});
    const due=el("input","");due.type="date";const btn=el("button","","টাস্ক Assign করুন");btn.type="submit";const msg=el("p","module-message","");
    form.append(member,title,desc,priority,due,btn,msg);form.addEventListener("submit",async e=>{e.preventDefault();btn.disabled=true;msg.textContent="সংরক্ষণ হচ্ছে…";try{const r=await fetch(API+"/api/staff/team-work-items",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({assigned_staff_id:Number(member.value),title:title.value.trim(),description:desc.value.trim(),priority:priority.value,due_at:due.value||null})});const x=await r.json();if(!r.ok||!x.success)throw Error(x.message||"টাস্ক বরাদ্দ হয়নি");msg.textContent=x.message;form.reset();await load()}catch(e){msg.textContent=e.message}finally{btn.disabled=false}});teamPanel.append(form);
   }
  }catch(e){teamPanel.append(el("p","module-error",e.message))}
 }
}
async function load(){
 body.replaceChildren();
 let access;try{access=await get("/api/staff/access-requests")}catch(e){body.append(el("p","module-error",e.message));return;}
 const grants=(access.grants||[]).map(x=>x.permission_key);
 await loadWorkCenter(grants);
 if(["marketing_manager","assistant_marketing_manager","marketing_assistant"].includes(role)){
  const p=panel("Campaign & Content Submission",role==="marketing_assistant"?"নিজের প্রস্তুত করা Content/Promotion প্রস্তাব Admin-এর review-তে পাঠান।":"ক্যাম্পেইন অথবা Content/Promotion পরিকল্পনা Admin-এর review-তে পাঠান।");
  const form=document.createElement("form");form.className="module-form";
  const type=document.createElement("select");type.name="item_type";(role==="marketing_assistant"?[["content","Content / Promotion"]]:[["campaign","Campaign"],["content","Content / Promotion"]]).forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;type.append(o)});
  const title=document.createElement("input");title.name="title";title.required=true;title.minLength=3;title.maxLength=160;title.placeholder="প্রস্তাবের শিরোনাম";
  const desc=document.createElement("textarea");desc.name="description";desc.maxLength=5000;desc.placeholder="বিস্তারিত পরিকল্পনা / কনটেন্ট";
  const submit=el("button","","প্রস্তাব জমা দিন");submit.type="submit";const msg=el("p","module-message","");
  form.append(type,title,desc,submit);p.append(form,msg);
  form.addEventListener("submit",async e=>{e.preventDefault();submit.disabled=true;msg.textContent="জমা হচ্ছে…";try{const r=await fetch(API+"/api/staff/work-items",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({item_type:type.value,title:title.value.trim(),description:desc.value.trim()})});const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||"জমা হয়নি");msg.textContent=d.message;form.reset();await loadSubmissions(p)}catch(err){msg.textContent=err.message}finally{submit.disabled=false}});
  await loadSubmissions(p);return;
 }
 const roleNeeds=needs[role]||[];
 if(!roleNeeds.length){const guide=roleGuides[role];if(guide)panel(guide[0],guide[1]);else body.append(el("p","module-empty","এই পদের জন্য নিজস্ব দায়িত্ব ও বরাদ্দকৃত কাজ অনুসরণ করুন।"));return;}
 if(roleNeeds.includes("team.members.view")){
  const p=panel("My Team — অধীনস্থ কর্মী","Admin কর্তৃক আপনার সঙ্গে যুক্ত করা কর্মীদের তালিকা।");
  if(!has(grants,"team.members.view")&&!has(grants,"team.history.view")){denied(p,"team.members.view");}
  else try{const d=await get("/api/staff/team");const team=d.staff||[];metrics(p,[["মোট সদস্য",team.length],["সক্রিয় সদস্য",team.filter(x=>x.account_status==="active").length]]);table(p,["কর্মীর নাম","পদ","অ্যাকাউন্ট","হিস্টরি"],team.map(x=>{let action="—";if(has(grants,"team.history.view")){action=el("button","module-history-button","দেখুন");action.type="button";action.addEventListener("click",async()=>{let target=p.querySelector("#team-history-"+x.id);if(!target){target=el("div","module-history");target.id="team-history-"+x.id;p.append(target)}target.textContent="লোড হচ্ছে…";try{const hist=await get("/api/staff/team-history?staff_id="+encodeURIComponent(x.id));target.replaceChildren();table(target,["তারিখ","কাজ","পরিবর্তনের আগে","পরিবর্তনের পরে"],(hist.history||[]).map(h=>[h.occurred_at,h.action,h.before_json,h.after_json]));}catch(e){target.textContent=e.message}})}return [x.full_name,x.job_role,x.account_status,action]}));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("vendors.view")){
  const p=panel("Vendor Directory","অনুমোদিত ও পর্যালোচনাধীন ভেন্ডর প্রোফাইল।");
  if(!has(grants,"vendors.view"))denied(p,"vendors.view");else try{const d=await get("/api/admin/vendor-profiles");const vendors=d.vendor_profiles||[];metrics(p,[["মোট ভেন্ডর",vendors.length],["অনুমোদিত",vendors.filter(x=>x.approval_status==="approved").length],["অপেক্ষমাণ",vendors.filter(x=>x.approval_status==="pending").length]]);table(p,["Shop","Owner","Phone","Approval","Commission"],vendors.map(x=>[x.shop_name,x.name,x.phone,x.approval_status,String(x.commission_rate??"—")+"%"]));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("orders.all.view")||roleNeeds.includes("orders.pending.view")){
  const key=roleNeeds.includes("orders.pending.view")?"orders.pending.view":"orders.all.view",p=panel("Order Desk","অর্ডারের অবস্থা, ক্রেতা ও মোট মূল্য — read-only view।");
  if(!has(grants,key)){denied(p,key);}else try{const d=await get("/api/admin/orders"+(key==="orders.pending.view"?"?scope=pending":""));const orders=d.orders||[];metrics(p,[["মোট অর্ডার",orders.length],["মোট অর্ডার মূল্য",money(orders.reduce((s,x)=>s+Number(x.total_amount||0),0))],["Pending",orders.filter(x=>x.order_status==="pending").length],["Paid",orders.filter(x=>String(x.payment_status||"").toLowerCase()==="paid").length]]);table(p,["Order","ক্রেতা","পরিমাণ","অবস্থা","পেমেন্ট"],orders.map(x=>["#"+x.id,x.buyer_name,money(x.total_amount),x.order_status,x.payment_method||x.payment_status]));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("buyers.view")){
  const p=panel("Customer Directory","অনুমোদিত ক্রেতা প্রোফাইল।");
  if(!has(grants,"buyers.view"))denied(p,"buyers.view");else try{const d=await get("/api/admin/buyer-profiles");const buyers=d.buyer_profiles||[];metrics(p,[["মোট ক্রেতা প্রোফাইল",buyers.length]]);table(p,["ক্রেতা","ইমেইল","ফোন","ঠিকানা"],buyers.map(x=>[x.name,x.email,x.phone,x.address]));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("products.view")){
  const p=panel("Inventory & Stock","অনুমোদিত পণ্যের বর্তমান মূল্য ও মজুত।");
  if(!has(grants,"products.view"))denied(p,"products.view");else try{const d=await get("/api/admin/products?status=approved");const products=d.products||[];metrics(p,[["মোট SKU",products.length],["মোট ইউনিট",products.reduce((s,x)=>s+Number(x.stock||0),0)],["কম স্টক (≤৫)",products.filter(x=>Number(x.stock||0)<=5).length],["স্টক মূল্য",money(products.reduce((s,x)=>s+Number(x.price||0)*Number(x.stock||0),0))]]);table(p,["পণ্য","বিক্রেতা","মূল্য","স্টক","অবস্থা"],products.map(x=>[x.name,x.vendor_name,money(x.price),x.stock,x.status]));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("payments.view")){
  const p=panel("Payment Ledger","অর্ডারভিত্তিক পেমেন্ট রেকর্ড — read-only view।");
  if(!has(grants,"payments.view"))denied(p,"payments.view");else try{const d=await get("/api/admin/payments");const payments=d.orders||[];metrics(p,[["মোট রেকর্ড",payments.length],["Paid",payments.filter(x=>String(x.payment_status||"").toLowerCase()==="paid").length],["Unpaid",payments.filter(x=>String(x.payment_status||"").toLowerCase()!=="paid").length],["মোট মূল্য",money(payments.reduce((s,x)=>s+Number(x.total_amount||0),0))]]);table(p,["Order","মোট","পদ্ধতি","Payment Status","Order Status"],payments.map(x=>["#"+x.id,money(x.total_amount),x.payment_method,x.payment_status,x.order_status]));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("cod.view")){
  const p=panel("COD Collection Ledger","Rider কর্তৃক জমা দেওয়া Cash on Delivery সংগ্রহের অবস্থা।");
  if(!has(grants,"cod.view"))denied(p,"cod.view");else try{const d=await get("/api/admin/delivery-collections");const rows=d.collections||[];metrics(p,[["মোট Collection",rows.length],["জমা অপেক্ষমাণ",rows.filter(x=>x.collection_status==="collected").length],["Admin Review",rows.filter(x=>x.collection_status==="submitted").length],["Verified",rows.filter(x=>x.collection_status==="verified").length],["মোট COD",money(rows.reduce((s,x)=>s+Number(x.amount||0),0))]]);table(p,["Order","Rider","Amount","Method","Status","Collected At"],rows.map(x=>["#"+x.order_id,x.delivery_name,money(x.amount),x.payment_method,x.collection_status,x.created_at]));}catch(e){p.append(el("p","module-error",e.message));}
 }
 if(roleNeeds.includes("delivery.assign")){
  const p=panel("Transport & Dispatch","Shipped অর্ডার ও অনুমোদিত Rider-এর তালিকা। এখানে dispatch assignment API-র read-only তথ্য দেখানো হচ্ছে।");
  if(!has(grants,"delivery.assign"))denied(p,"delivery.assign");else try{const d=await get("/api/admin/delivery-assignment-options");metrics(p,[["Shipped Order", (d.orders||[]).length],["Approved Rider",(d.delivery_profiles||[]).length],["Unassigned Order",(d.orders||[]).filter(x=>!x.delivery_man_id).length]]);table(p,["Shipped Order","ক্রেতা","বর্তমান Rider ID"],(d.orders||[]).map(x=>["#"+x.id,x.buyer_name,x.delivery_man_id||"Unassigned"]));table(p,["Rider ID","Rider","Approval"],(d.delivery_profiles||[]).map(x=>[x.id,x.name,x.approval_status]));}catch(e){p.append(el("p","module-error",e.message));}
 }
}
async function loadSubmissions(parent){let old=parent.querySelector(".module-submissions");if(old)old.remove();let oldHeading=parent.querySelector(".module-submissions-heading");if(oldHeading)oldHeading.remove();const wrap=el("div","module-submissions");parent.append(el("h4","module-submissions-heading","আপনার জমা দেওয়া প্রস্তাব"));try{const d=await get("/api/staff/work-items");const items=(d.items||[]).filter(x=>["campaign","content"].includes(x.item_type));if(!items.length)wrap.append(el("p","module-empty","এখনো কোনো প্রস্তাব জমা হয়নি।"));items.forEach(x=>{const row=el("div","module-submission");row.append(el("strong","",x.title),el("span","",x.item_type+" · "+x.status));if(x.review_note)row.append(el("p","",x.review_note));wrap.append(row)});}catch(e){wrap.append(el("p","module-error",e.message))}parent.append(wrap);}
const style=document.createElement("style");style.textContent=".role-module-center{margin:22px 0;padding:22px;background:#fff;border:1px solid #dce6ef;border-radius:15px;box-shadow:0 4px 16px #17255408}.role-module-center>h2{margin:0 0 6px;font-size:22px}.role-module-center>p{color:#5b6b7d}.role-module-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:16px}.module-card{min-width:0;padding:16px;border:1px solid #e0e8f0;border-radius:12px;background:#fbfdff}.module-card h3{margin:0 0 8px;font-size:18px}.module-desc{color:#5b6b7d;font-size:14px}.module-table-wrap{overflow:auto;max-width:100%}.module-table-wrap table{border-collapse:collapse;width:100%;font-size:13px}.module-table-wrap th,.module-table-wrap td{padding:9px 10px;text-align:left;border-bottom:1px solid #e4ebf1;white-space:nowrap}.module-table-wrap th{background:#f0f5f8;color:#29445c}.module-empty,.module-denied,.module-error{padding:11px;border-radius:8px;background:#f3f6f9;color:#526276}.module-denied{background:#fff8e8;color:#76520b}.module-error{background:#fff0f0;color:#8a2020}.module-form{display:grid;gap:9px}.module-form input,.module-form select,.module-form textarea{width:100%;padding:10px;border:1px solid #ccd8e3;border-radius:8px;font:inherit}.module-form textarea{min-height:90px}.module-form button{justify-self:start;padding:10px 15px;border:0;border-radius:8px;background:#176b75;color:white;font-weight:700;cursor:pointer}.module-message{color:#176b75}.module-submission{padding:10px 0;border-top:1px solid #e4ebf1;display:flex;justify-content:space-between;gap:10px}.module-submission span{font-size:12px;color:#627086}.module-history{margin:8px 0;padding:10px;background:#f4f8fb;border-radius:8px;font-size:12px}.module-history-button{padding:6px 9px;border:0;border-radius:6px;background:#176b75;color:#fff;cursor:pointer}.module-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0 14px}.module-metric{padding:10px;border:1px solid #e2eaf0;border-radius:9px;background:#f7fafc;display:flex;flex-direction:column;gap:3px}.module-metric span{font-size:12px;color:#627086}.module-metric strong{font-size:17px;color:#16445a}@media(max-width:800px){.role-module-body{grid-template-columns:1fr}}";
document.head.append(style);load();
})();