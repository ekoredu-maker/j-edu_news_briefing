"use strict";
(()=>{const install=document.getElementById("install-app"),hint=document.getElementById("install-hint"),status=document.getElementById("connection-state");let deferred=null;
const standalone=()=>window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
function sync(){status.textContent=navigator.onLine?"온라인 · 최신 자료 조회":"오프라인 · 마지막 저장 자료";status.dataset.offline=String(!navigator.onLine);if(standalone()){install.hidden=true;hint.hidden=true}else install.hidden=false}
sync();window.addEventListener("online",()=>{sync();location.reload()});window.addEventListener("offline",sync);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;install.hidden=false});
window.addEventListener("appinstalled",()=>{deferred=null;install.hidden=true;hint.hidden=true});
install.addEventListener("click",async()=>{if(deferred){try{await deferred.prompt();await deferred.userChoice}catch(e){hint.hidden=false}finally{deferred=null}}else{hint.hidden=!hint.hidden}});
document.getElementById("refresh-brief").addEventListener("click",()=>location.reload());
if("serviceWorker" in navigator){navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{status.textContent="오프라인 저장 준비 실패 · 온라인 열람 가능"})}
})();
