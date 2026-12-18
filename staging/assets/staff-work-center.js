(()=>{"use strict";
const API="https://royal-cloud-1518.mhasanshafi700.workers.dev";
const token=localStorage.getItem("onlinebazar_staging_token")||"";
const root=document.getElementById("staffWorkItems");
if(!root||!token)return;
const labels={assigned:"নতুন",in_progress:"চলমান",submitted:"জমা দেওয়া",blocked:"বাধাগ্রস্ত",approved:"অনুমোদিত",rejected:"সংশোধন প্রয়োজন"};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
async function load(){
 root.replaceChildren(el("p","work-loading","আপনার বরাদ্দকৃত কাজ লোড হচ্ছে…"));
 try{
  const r=await fetch(API+"/api/staff/work-items",{headers:{Authorization:"Bearer "+token}});
  const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||"কাজের তালিকা লোড হয়নি");
  root.replaceChildren();
  const counts=d.counts||[];
  const summary=el("div","work-counts");
  [["assigned","নতুন"],["in_progress","চলমান"],["submitted","জমা"],["blocked","বাধাগ্রস্ত"]].forEach(([key,label])=>{const item=counts.find(x=>x.status===key);const box=el("div","work-count");box.append(el("strong","",String(item?.total||0)),el("span","",label));summary.append(box);});
  root.append(summary);
  if(!(d.items||[]).length){root.append(el("p","work-empty","এখনো কোনো কাজ বরাদ্দ করা হয়নি। নতুন কাজ বরাদ্দ হলে এখানে দেখা যাবে।"));return;}
  const list=el("div","work-list");
  d.items.forEach(item=>{
   const card=el("article","work-item"),head=el("div","work-item-head"),title=el("h3","",item.title||"কাজ");
   const status=el("span","work-status",labels[item.status]||item.status);head.append(title,status);card.append(head);
   if(item.description)card.append(el("p","work-description",item.description));
   const meta=[item.priority?"অগ্রাধিকার: "+({low:"কম",normal:"স্বাভাবিক",high:"উচ্চ",urgent:"জরুরি"}[item.priority]||item.priority):"",item.due_at?"শেষ সময়: "+item.due_at:"",item.assigned_name?"বরাদ্দ: "+item.assigned_name:""].filter(Boolean).join(" · ");
   if(meta)card.append(el("p","work-meta",meta));
   if(item.review_note)card.append(el("p","work-review","Admin Review: "+item.review_note));
   if(["assigned","in_progress","blocked"].includes(item.status)){
    const actions=el("div","work-actions");
    [["in_progress","কাজ শুরু/চালু"],["submitted","কাজ জমা"],["blocked","সমস্যা জানাই"]].forEach(([value,label])=>{if(item.status===value)return;const b=el("button","",label);b.type="button";b.addEventListener("click",()=>update(item.id,value,b));actions.append(b);});
    card.append(actions);
   }
   list.append(card);
  });
  root.append(list);
 }catch(e){root.replaceChildren(el("p","work-error",e.message));const b=el("button","","আবার চেষ্টা করুন");b.type="button";b.addEventListener("click",load);root.append(b);}
}
async function update(id,status,button){
 button.disabled=true;
 try{const r=await fetch(API+"/api/staff/work-items/"+id,{method:"PATCH",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({status})});const d=await r.json();if(!r.ok||!d.success)throw Error(d.message||"আপডেট হয়নি");await load();}
 catch(e){button.disabled=false;alert(e.message);}
}
const style=document.createElement("style");
style.textContent=".staff-work-center{margin:22px 0;padding:22px;background:#fff;border:1px solid #dce6ef;border-radius:15px;box-shadow:0 4px 16px #17255408}.staff-work-center>h2{margin:0 0 6px;font-size:22px}.staff-work-center>p{color:#5b6b7d}.work-counts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}.work-count{padding:13px;border:1px solid #e0e8f0;border-radius:11px;background:#f7fafc;display:flex;flex-direction:column;gap:3px}.work-count strong{font-size:23px;color:#16445a}.work-count span,.work-meta{font-size:13px;color:#637286}.work-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.work-item{padding:16px;border:1px solid #e0e8f0;border-radius:12px}.work-item-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.work-item h3{margin:0;font-size:17px}.work-status{white-space:nowrap;padding:4px 9px;border-radius:20px;background:#eaf2f6;color:#16445a;font-size:12px;font-weight:700}.work-description{white-space:pre-wrap;line-height:1.55;color:#526276}.work-review{padding:10px;background:#fff8e8;border-radius:8px;color:#76520b}.work-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.work-actions button,.staff-work-center>button{border:0;border-radius:8px;padding:9px 12px;background:#176b75;color:#fff;font-weight:700;cursor:pointer}.work-actions button:disabled{opacity:.5}.work-empty,.work-loading,.work-error{padding:12px;background:#f7fafc;border-radius:9px;color:#536579}@media(max-width:700px){.work-counts{grid-template-columns:repeat(2,minmax(0,1fr))}.work-list{grid-template-columns:1fr}}";
document.head.append(style);load();
})();