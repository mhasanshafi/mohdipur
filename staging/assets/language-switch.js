(function(){
"use strict";
const KEY="onlinebazar_language";
const DEFAULT_VERSION="bn-default-2026-12";
// One-time migration: clear any stale English default from earlier dashboard builds.
// After this first Bengali default, a deliberate user language choice remains persistent.
if(localStorage.getItem("onlinebazar_language_default_version")!==DEFAULT_VERSION){
  localStorage.setItem(KEY,"bn");
  localStorage.setItem("onlinebazar_language_default_version",DEFAULT_VERSION);
}
const declaredLanguage=String(document.documentElement.lang||"bn").toLowerCase().split("-")[0];
// The Admin Control Center intentionally contains both Bengali and English source strings.
// Google Translate must treat English as the base language on this mixed-language page;
// multilanguagePage keeps already-Bengali labels intact when Bengali is selected.
const isMixedAdminPage=/\/admin-dashboard(?:\.html)?$/i.test(location.pathname);
const sourceLanguage=isMixedAdminPage?"en":(declaredLanguage==="en"?"en":"bn");
let current=localStorage.getItem(KEY)==="en"?"en":"bn";
let comboObservers=[];
let applying=false;
let translatorLoadTimer=null;

function cookie(lang){
  const value="/"+sourceLanguage+"/"+lang;
  document.cookie="googtrans="+value+";path=/;SameSite=Lax";
  document.cookie="googtrans="+value+";path=/;domain="+location.hostname+";SameSite=Lax";
}
function uiDocument(){
  try{if(window.parent&&window.parent!==window)return window.parent.document;}catch(error){}
  return document;
}
function styles(){
  const ui=uiDocument();
  const css=".ob-language-float{display:flex!important;position:fixed!important;right:14px!important;bottom:max(14px,env(safe-area-inset-bottom))!important;left:auto!important;top:auto!important;z-index:2147483000!important;gap:4px;padding:4px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;box-shadow:0 4px 18px #17255420}.ob-language-float button{border:0;border-radius:7px;padding:8px 11px;background:#f1f5f9;color:#263244;font:700 12px system-ui;cursor:pointer}.ob-language-float button[aria-pressed=true]{background:#f85606;color:#fff}#ob-google-translate{position:fixed!important;left:-10000px!important;top:0!important;width:1px!important;height:1px!important;overflow:hidden!important;pointer-events:none!important}.goog-te-banner-frame,.goog-te-banner-frame.skiptranslate,iframe.goog-te-banner-frame,.goog-te-balloon-frame,.goog-tooltip,.goog-te-spinner-pos,.goog-te-spinner,.goog-te-spinner-animation,.goog-te-spinner-img,.goog-te-spinner-box,.goog-te-spinner-container,.goog-te-progress-bar,.goog-te-progress-bar div,.goog-te-ftab,.goog-te-ftab-link,.goog-te-menu-frame{display:none!important;visibility:hidden!important;height:0!important;max-height:0!important}html,body{top:0!important;margin-top:0!important}body>.skiptranslate,body>.goog-te-spinner-pos,.goog-te-spinner-pos,.goog-te-spinner,.goog-te-spinner-animation,.goog-te-spinner-img{display:none!important;visibility:hidden!important;opacity:0!important;width:0!important;height:0!important;pointer-events:none!important}#goog-gt-tt,.goog-te-balloon-frame{display:none!important}.goog-te-gadget,.goog-te-gadget-simple,.goog-te-gadget-icon,img.goog-te-gadget-icon,.goog-te-menu-value,.goog-te-menu-frame,iframe.goog-te-menu-frame,iframe.skiptranslate,body>iframe.skiptranslate,body>.skiptranslate,.goog-te-ftab,.goog-te-ftab-link,.goog-te-balloon-frame,#goog-gt-tt,#goog-gt-vt,.goog-tooltip,.goog-te-spinner-pos,.goog-te-spinner,.goog-te-spinner-animation,.goog-te-spinner-img{display:none!important;visibility:hidden!important;opacity:0!important;width:0!important;height:0!important;max-height:0!important;pointer-events:none!important}.goog-text-highlight{background:transparent!important;box-shadow:none!important}";
  [ui,document].filter((target,index,array)=>array.indexOf(target)===index).forEach((target,index)=>{
    const id=index===0?"ob-language-style":"ob-language-style-local";
    if(target.getElementById(id))return;
    const style=target.createElement("style");
    style.id=id;
    style.textContent=css;
    target.head.appendChild(style);
  });
}
function controls(){
  const ui=uiDocument();
  // The homepage already has its header language buttons; only other pages get one floating switch.
  const isHomepage=location.pathname==="/"||location.pathname.endsWith("/index.html");
  if(isHomepage&&ui.querySelector("#home"))return;
  if(ui.querySelector("[data-ob-language-float]"))return;
  const bar=ui.createElement("div");
  bar.className="ob-language-float";
  bar.dataset.obLanguageFloat="true";
  bar.setAttribute("aria-label","Choose language");
  bar.innerHTML='<button type="button" data-language="bn">বাংলা</button><button type="button" data-language="en">English</button>';
  bar.addEventListener("click",event=>{
    const button=event.target.closest("[data-language]");
    if(!button)return;
    ui.defaultView.dispatchEvent(new ui.defaultView.CustomEvent("ob-language-change",{detail:{language:button.dataset.language}}));
  });
  ui.body.appendChild(bar);
}
function mark(){
  document.querySelectorAll("[data-language]").forEach(button=>{
    button.setAttribute("aria-pressed",String(button.dataset.language===current));
  });
}
const GOOGLE_OVERLAY_SELECTORS=".goog-te-spinner-pos,.goog-te-spinner,.goog-te-spinner-animation,.goog-te-spinner-img,.goog-te-spinner-box,.goog-te-balloon-frame,.goog-te-ftab,.goog-te-ftab-link,.goog-te-menu-frame,#goog-gt-tt,#goog-gt-vt,body>.skiptranslate,body>iframe.skiptranslate";
function hideGoogleOverlays(){
  [uiDocument(),document].filter((target,index,array)=>target&&array.indexOf(target)===index).forEach(target=>{
    try{
      target.querySelectorAll(GOOGLE_OVERLAY_SELECTORS).forEach(element=>{
        element.style.setProperty("display","none","important");
        element.style.setProperty("visibility","hidden","important");
        element.style.setProperty("opacity","0","important");
        element.style.setProperty("pointer-events","none","important");
        element.style.setProperty("width","0","important");
        element.style.setProperty("height","0","important");
      });
    }catch(error){}
  });
}
// Install Google Translate overlay suppression immediately when this deferred
// bundle executes, rather than waiting for DOMContentLoaded. This prevents the
// brief first-load spinner/launcher flash while keeping the hidden translator
// selector available to the site's Bengali/English language switch.
styles();
hideGoogleOverlays();

function applyLanguage(){
  cookie(current);
  hideGoogleOverlays();
  const combo=document.querySelector("#ob-google-translate select.goog-te-combo")||document.querySelector("select.goog-te-combo");
  if(!combo||applying)return false;
  const wanted=current==="en"?"en":"bn";
  if(combo.value!==wanted){
    applying=true;
    combo.value=wanted;
    combo.dispatchEvent(new Event("change",{bubbles:true}));
    queueMicrotask(()=>{applying=false;});
  }
  return true;
}
function watchTranslator(){
  [uiDocument(),document].filter((target,index,array)=>target&&array.indexOf(target)===index).forEach(target=>{
    if(!target.body||comboObservers.some(entry=>entry.target===target))return;
    const observer=new MutationObserver(()=>{
      hideGoogleOverlays();
      applyLanguage();
    });
    observer.observe(target.body,{childList:true,subtree:true});
    comboObservers.push({target,observer});
  });
  hideGoogleOverlays();
}
function selectLanguage(lang){
  current=lang==="en"?"en":"bn";
  localStorage.setItem(KEY,current);
  cookie(current);
  mark();
  // Notify storefront renderers only after the selected locale is persisted.
  const eventTarget=window.parent&&window.parent!==window?window.parent:window;
  eventTarget.dispatchEvent(new eventTarget.CustomEvent("ob-language-updated",{detail:{language:current}}));
  if(current!==sourceLanguage){
    load();
    // The Google selector may appear asynchronously after the script initializes.
    applyLanguage();
  }else{
    applyLanguage();
  }
}
window.googleTranslateElementInit=function(){
  if(translatorLoadTimer){clearTimeout(translatorLoadTimer);translatorLoadTimer=null;}
  if(!window.google?.translate?.TranslateElement)return;
  new google.translate.TranslateElement({
    pageLanguage:sourceLanguage,
    includedLanguages:"en,bn",
    autoDisplay:false,
    multilanguagePage:true
  },"ob-google-translate");
  watchTranslator();
  applyLanguage();
};
function load(){
  let host=document.getElementById("ob-google-translate");
  if(!host){
    host=document.createElement("div");
    host.id="ob-google-translate";
    document.body.appendChild(host);
  }
  watchTranslator();
  if(window.google?.translate?.TranslateElement){
    window.googleTranslateElementInit();
    return;
  }
  if(document.getElementById("ob-google-translate-script"))return;
  const script=document.createElement("script");
  script.id="ob-google-translate-script";
  script.async=true;
  script.src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  script.onerror=()=>{
    document.documentElement.setAttribute("data-translation-service","unavailable");
    hideGoogleOverlays();
    script.remove();
  };
  script.onload=()=>{
    // Google may load its script without creating the translation selector.
    // Do not leave its loading overlay spinning forever when that happens.
    translatorLoadTimer=setTimeout(()=>{
      const combo=document.querySelector("#ob-google-translate select.goog-te-combo")||document.querySelector("select.goog-te-combo");
      if(!combo){
        document.documentElement.setAttribute("data-translation-service","unavailable");
        hideGoogleOverlays();
        script.remove();
      }
      translatorLoadTimer=null;
    },10000);
  };
  document.head.appendChild(script);
}
document.addEventListener("click",event=>{
  const button=event.target.closest("[data-language]");
  if(!button)return;
  event.preventDefault();
  selectLanguage(button.dataset.language);
});
const languageEventTarget=window.parent&&window.parent!==window?window.parent:window;
languageEventTarget.addEventListener("ob-language-change",event=>{
  if(event.detail?.language)selectLanguage(event.detail.language);
});
function start(){
  styles();
  controls();
  mark();
  cookie(current);
  // Pages contain mixed Bengali and English source text. Initialize the
  // translator on first load so the default/persisted Bengali locale is applied
  // immediately instead of waiting for the user to toggle the language switch.
  load();
}
if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",start,{once:true});
}else{
  start();
}
})();