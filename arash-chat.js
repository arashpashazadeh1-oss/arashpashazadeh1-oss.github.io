(() => {
'use strict';
if(document.getElementById('ap-chat-host')||/\/(admin|cv-builder)\.html$/i.test(location.pathname))return;
const host=document.createElement('div'); host.id='ap-chat-host';
document.body.append(host);
const root=host.attachShadow({mode:'open'});
const lang=document.documentElement.lang.split('-')[0];
const [open,sub,nm,question,send,refresh,older,notice,empty,fail,storage,me,close,privacy,wait,writing]=({
fa:['پیام به آرش','آرش بعداً پاسخ می‌دهد','نام (دلخواه)','سؤال یا پیام شما','ارسال','بررسی پاسخ‌ها','پیام‌های قبلی','برای دیدن پاسخ با همین مرورگر برگرد. پاک کردن داده‌های سایت دسترسی را قطع می‌کند.','هنوز پیامی ندارید.','اتصال برقرار نشد. دوباره تلاش کنید.','برای دریافت پاسخ، ذخیره داده‌های سایت را فعال کنید.','شما','بستن','حریم خصوصی','چند دقیقه صبر کنید.','در حال ارسال…'],
es:['Mensaje a Arash','Arash responderá más tarde','Nombre (opcional)','Tu pregunta o mensaje','Enviar','Actualizar','Anteriores','Vuelve con este navegador. Borrar los datos del sitio elimina el acceso.','No hay mensajes.','Error de conexión. Inténtalo de nuevo.','Activa el almacenamiento del sitio.','Tú','Cerrar','Privacidad','Espera unos minutos.','Enviando…'],
de:['Arash schreiben','Arash antwortet später','Name (optional)','Frage oder Nachricht','Senden','Aktualisieren','Ältere Nachrichten','Antworten im selben Browser lesen. Das Löschen der Websitedaten beendet den Zugriff.','Keine Nachrichten.','Verbindungsfehler. Erneut versuchen.','Websitespeicher aktivieren.','Du','Schließen','Datenschutz','Bitte einige Minuten warten.','Wird gesendet…']
})[lang]||['Message Arash','Arash will reply later','Name (optional)','Your question or message','Send','Check replies','Earlier messages','Return in this browser to read replies. Clearing site data removes access.','No messages yet.','Could not connect. Please try again.','Enable site storage to receive replies.','You','Close','Privacy','Please wait a few minutes.','Sending…'];
const avatar='<img width="43" height="43" src="/arash-avatar.webp" alt="">';
root.innerHTML=`<style>
:host{all:initial;position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:2147482600;color:#102931;font:14px/1.45 system-ui,sans-serif;direction:${lang==='fa'?'rtl':'ltr'}}
*{box-sizing:border-box} [hidden]{display:none!important}
button,input,textarea{font:inherit;color:inherit}button{cursor:pointer;border:0;background:transparent;padding:7px;font-weight:600}button:disabled{opacity:.6;cursor:wait}
button:focus-visible,a:focus-visible,input:focus,textarea:focus{outline:3px solid #2bbbc3;outline-offset:1px}
img{display:block;object-fit:contain;border-radius:50%;background:#091317}
#launch,header{display:flex;align-items:center;gap:11px;background:#102831;color:white}
#launch{border-radius:40px;padding:6px 17px 6px 6px;box-shadow:0 6px 24px #00182338;border:1px solid #ffffff4a}
#badge{background:#d73342;border:2px solid white;position:absolute;right:0;top:0;border-radius:50%;width:15px;height:15px}
section{width:min(365px,calc(100vw - 32px));max-height:calc(100vh - 40px);max-height:calc(100dvh - 40px);background:white;border-radius:21px;overflow:auto;box-shadow:0 10px 55px #00182340;border:1px solid #d5e1e3;display:flex;flex-direction:column}
header{padding:15px;flex:none}header strong{font-size:17px}header small{display:block;color:#b8dcdd}#close{margin-inline-start:auto;font-size:24px;line-height:1}
#log{padding:12px;background:#f2f7f8;overflow:auto;min-height:85px;max-height:27dvh}
article{background:white;box-shadow:0 1px 4px #20373c10;padding:10px 13px;border-radius:14px;margin:5px 0;width:fit-content;max-width:93%;overflow-wrap:anywhere;white-space:pre-wrap}
article.mine{margin-inline-start:auto;background:#d7f1ed}article small{display:block;font-size:11px;color:#46626a;margin-bottom:3px}
nav{display:flex;justify-content:space-between;background:#f2f7f8;padding:0 8px;color:#075d63;font-size:12px}
form{padding:14px;display:grid;gap:9px;flex:none}
input,textarea{background:white;border:1px solid #bdd0d5;border-radius:10px;padding:9px 11px;width:100%;font-size:16px;resize:vertical}
footer{display:flex;gap:12px;align-items:center}footer small{font-size:11px;color:#46626a}a{color:#086069}
#send{background:#06696b;color:white;border-radius:11px;padding:11px 16px;margin-inline-start:auto}#status{color:#a12430;font-size:13px}
@media(max-width:540px){#launch span:first-of-type{display:none}#launch{padding:5px}}
@media print{:host{display:none}}
</style>
<button id="launch" aria-label="${open}" title="${open}" aria-expanded="false" aria-controls="panel">${avatar}<span>${open}</span><i id="badge" hidden></i></button>
<section hidden id="panel" role="dialog" aria-label="${open}">
<header>${avatar}<div><strong>Arash Pashazadeh</strong><small>${sub}</small></div><button id="close" aria-label="${close}">×</button></header>
<div id="log" role="log"></div><nav><button id="older" hidden>${older}</button><button id="refresh">↻ ${refresh}</button></nav>
<form><input autocomplete="off" id="name" maxlength="70" placeholder="${nm}" aria-label="${nm}" dir="auto">
<textarea id="body" placeholder="${question}" aria-label="${question}" required maxlength="1800" rows="3" dir="auto"></textarea>
<div role="status" id="status" hidden></div>
<footer><small>${notice} <a href="/privacy.html#messages" target="_blank" rel="noopener">${privacy}</a></small><button id="send">${send}</button></footer></form></section>`;
const $=id=>root.getElementById(id),log=$('log'),panel=$('panel');
let token='',rows=[],ticket=0,busy=false;
const key='ap_inbox_v1';
try{token=localStorage.getItem(key)||''}catch{}
function status(t=''){$('status').textContent=t;$('status').hidden=!t}
async function request(action,extra={}){
 const x=await fetch('https://arash-api.arash-pashazadeh1.workers.dev/portfolio-inbox',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,action,...extra}),signal:AbortSignal.timeout(18000)});
 if(!x.ok)throw new Error(x.status===429?wait:fail);
 return x.json();
}
function draw(before){
 const top=log.scrollHeight-log.scrollTop;
 log.replaceChildren();
 if(!rows.length)log.textContent=empty;
 for(const row of rows){
 const item=document.createElement('article'),meta=document.createElement('small'),txt=document.createElement('div');
 if(row.sender==='visitor')item.className='mine';
 meta.textContent=(row.sender==='visitor'?me:'Arash')+' · '+new Date(row.created).toLocaleString(lang,{dateStyle:'short',timeStyle:'short'});
 txt.dir='auto';txt.textContent=row.message;item.append(meta,txt);log.append(item)
 }
 log.scrollTop=before?log.scrollHeight-top:log.scrollHeight;
}
async function load(before=false,silent=false){
 const t=++ticket;
 if(!token){draw();return}
 try{
 const {items}=await request('read',before&&rows.length?{before:rows[0].id}:{});
 if(t!==ticket)return;
 const last=items.at(-1);
 if(panel.hidden){
 if(last?.sender==='arash'&&String(last.id)!==localStorage.getItem('ap_inbox_seen'))$('badge').hidden=false;
 return
 }
 if(silent&&last?.id===rows.at(-1)?.id)return;
 rows=before?[...items,...rows]:items;
 $('older').hidden=items.length<60;
 draw(before);
 if(!before&&last)localStorage.setItem('ap_inbox_seen',String(last.id));
 if(!silent)status();
 }catch{if(!silent)status(fail)}
}
function toggle(show){
 panel.hidden=!show;$('launch').hidden=show;$('launch').setAttribute('aria-expanded',String(show));
 if(show){$('badge').hidden=true;$('close').focus();load()}else $('launch').focus()
}
$('launch').onclick=()=>toggle(true);$('close').onclick=()=>toggle(false);
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)toggle(false)});
$('refresh').onclick=()=>load();$('older').onclick=()=>load(true);
root.querySelector('form').onsubmit=async e=>{
 e.preventDefault();let message=$('body').value.trim();if(!message||busy)return;
 try{
 if(!token){const id=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(key,id);token=id}
 if(localStorage.getItem(key)!==token)throw Error()
 }catch{status(storage);return}
 busy=true;$('send').disabled=true;$('body').readOnly=true;$('send').textContent=writing;status();
 try{const res=await request('send',{message,name:$('name').value.trim()});if(!res.ok)throw Error();$('body').value='';await load()}
 catch(e){status(e.message===wait?wait:fail)}
 finally{busy=false;$('send').disabled=false;$('body').readOnly=false;$('send').textContent=send}
};
if(token)load(false,true);
setInterval(()=>{if(!document.hidden&&!panel.hidden&&!busy&&token)load(false,true)},45000);
window.addEventListener('storage',e=>{if(!e.key||e.key===key){token=localStorage.getItem(key)||'';rows=[];draw();load()}});
})();
