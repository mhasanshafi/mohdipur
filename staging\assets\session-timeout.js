(function(){
  "use strict";
  const IDLE_LIMIT_MS = 10 * 60 * 1000;
  const ACTIVITY_KEY = "onlinebazar_last_activity";
  const TOKEN_KEYS = ["onlinebazar_staging_token","onlinebazar_token"];
  const USER_KEYS = ["onlinebazar_staging_user","onlinebazar_user"];
  let timer = null;
  let lastWrite = 0;

  function hasSession(){
    return TOKEN_KEYS.some(key => Boolean(localStorage.getItem(key)) || Boolean(sessionStorage.getItem(key)));
  }
  function lastActivity(){
    const value = Number(localStorage.getItem(ACTIVITY_KEY) || 0);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }
  function clearSession(){
    TOKEN_KEYS.forEach(key => { localStorage.removeItem(key); sessionStorage.removeItem(key); });
    USER_KEYS.forEach(key => { localStorage.removeItem(key); sessionStorage.removeItem(key); });
    localStorage.removeItem(ACTIVITY_KEY);
  }
  function expire(){
    clearTimeout(timer);
    const token=TOKEN_KEYS.map(key=>sessionStorage.getItem(key)||localStorage.getItem(key)).find(Boolean);
    if(token){
      fetch("https://royal-cloud-1518.mhasanshafi700.workers.dev/api/auth/logout",{
        method:"POST",headers:{Authorization:"Bearer "+token},keepalive:true
      }).catch(()=>{});
    }
    clearSession();
    const path = location.pathname.toLowerCase();
    if (!path.endsWith("/login.html") && !path.endsWith("login.html")) {
      location.replace("login.html?session=expired");
    }
  }
  function check(){
    clearTimeout(timer);
    if (!hasSession()) return;
    let last = lastActivity();
    if (!last) {
      last = Date.now();
      localStorage.setItem(ACTIVITY_KEY, String(last));
    }
    const remaining = IDLE_LIMIT_MS - (Date.now() - last);
    if (remaining <= 0) {
      expire();
      return;
    }
    timer = setTimeout(check, Math.min(remaining + 25, 2147483000));
  }
  function recordActivity(){
    if (!hasSession()) return;
    const now = Date.now();
    const last = lastActivity();
    if (last && now - last >= IDLE_LIMIT_MS) {
      expire();
      return;
    }
    if (now - lastWrite >= 5000) {
      localStorage.setItem(ACTIVITY_KEY, String(now));
      lastWrite = now;
    }
    check();
  }

  ["pointerdown","keydown","touchstart","scroll","click","input"].forEach(type => {
    document.addEventListener(type, recordActivity, {passive:true,capture:true});
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });
  window.addEventListener("pageshow", check);
  window.addEventListener("storage", event => {
    if (event.key === ACTIVITY_KEY) check();
    if (TOKEN_KEYS.includes(event.key) && !event.newValue) check();
  });
  check();
})();