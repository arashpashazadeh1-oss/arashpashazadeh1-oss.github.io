(()=>{
const host=document.getElementById('ap-inbox'),dash=document.getElementById('admin-dashboard');
if(!host||!dash)return;
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box}details{background:#fff;color:#16343a;border:1px solid #b3d0d4;border-radius:15px;margin:15px 0;font:15px/1.5 system-ui}summary{cursor:pointer;font-weight:bold;padding:14px}section{display:grid;grid-template-columns:minmax(190px,30%) 1fr;gap:16px;padding:14px}aside,article{min-width:0}button{border:1px solid #cedfe2;background:white;border-radius:9px;color:#095b60;cursor:pointer;padding:9px;font:inherit;margin:2px}button:hover,button.selected,form button{background:#095b60;color:white}button:disabled{opacity:.5}#threads,#log{max-height:360px;overflow:auto;overflow-wrap:anywhere}#threads button{width:96%;text-align:left;display:block}small{display:block;font-size:12px}p{white-space:pre-wrap;padding:10px;border-radius:12px;background:#edf3f6;margin:6px 0}p.owner{background:#daf2eb}textarea{display:block;width:100%;border:1px solid #abc4cb;font:inherit;padding:10px;border-radius:8px;margin-top:12px}#state{padding:0 14px;color:#8c291e}h3{margin:5px;overflow-wrap:anywhere}@media(max-width:700px){section{grid-template-columns:1fr}#threads{max-height:180px}}</style>
<details><summary>Private messages <span id="count"></span></summary>
<div id="state" role="status"></div>
<section><aside><button id="refresh">↻ Refresh inbox</button><div id="threads"></div><button id="more" hidden>Older conversations</button></aside>
<article><h3 id="who">Select a conversation</h3><button hidden id="earlier">Earlier messages</button><div id="log"></div>
<form hidden><textarea dir="auto" rows="3" required maxlength="1800" aria-label="Reply" placeholder="Write a private reply"></textarea><button>Send reply</button></form></article></section></details>`;
const q=s=>root.querySelector(s),form=q('form'),text=q('textarea'),log=q('#log'),list=q('#threads'),state=q('#state');
let selected='',before=0,first=0,epoch=0,seq=0,tick=0,sending=false;
const drafts=new Map();
const date=n=>new Date(n).toLocaleString();
const el=(tag,s)=>{const e=document.createElement(tag);e.textContent=s;return e};
async function call(action,data={}){
 if(!adminSecret||dash.hidden)throw Error('Sign in again.');
 return adminFetch('/admin/portfolio-inbox',{method:'POST',cache:'no-store',body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(20000)})
}
async function threads(more=false){
 const t=++tick;
 try{
 const {items}=await call('list',more?{before}:{});
 if(t!==tick||dash.hidden)return;
 if(!more)list.replaceChildren();
 for(const m of items){
 const b=el('button',(m.sender==='visitor'?'● Awaiting reply · ':'Replied · ')+(m.name||'Anonymous'));
 b.classList.toggle('selected',selected===m.thread);b.dataset.thread=m.thread;
 b.append(el('small',date(m.created)),el('small',m.message.slice(0,85)));
 b.onclick=()=>open(m.thread);list.append(b)
 }
 before=items.at(-1)?.id;q('#more').hidden=items.length<30;
 if(!list.children.length)list.textContent='No messages yet.';
 const n=[...list.children].filter(b=>b.textContent.startsWith('●')).length;
 q('#count').textContent=n?'· '+n+' awaiting reply'+(items.length===30?' or more':''):'';
 }catch(e){if(t===tick)state.textContent=e.message}
}
async function open(id,older=false){
 if(sending)return;
 const t=++seq;
 if(!older){
 if(selected)drafts.set(selected,text.value);
 selected=id;form.hidden=true;text.value=drafts.get(id)||'';log.replaceChildren();
 q('#who').textContent='Loading…';q('#earlier').hidden=true;
 for(const b of list.children)b.classList.toggle('selected',b.dataset.thread===id)
 }
 state.textContent='';
 try{
 const {items}=await call('read',{thread:id,...(older?{before:first}:{})});
 if(t!==seq||dash.hidden)return;
 const prev=log.scrollHeight-log.scrollTop;
 if(!older)q('#who').textContent=[...items].reverse().find(m=>m.sender==='visitor')?.name||'Anonymous visitor';
 first=items[0]?.id;q('#earlier').hidden=items.length<60;
 const frag=document.createDocumentFragment();
 for(const m of items){
 const p=el('p',''),body=el('span',m.message);body.dir='auto';
 const mine=m.sender==='arash';if(mine)p.className='owner';
 p.append(el('small',(mine?'Arash':(m.name||'Anonymous')+' · IP '+(m.ip||'unavailable'))+' · '+date(m.created)),body);frag.append(p)
 }
 log.prepend(frag);log.scrollTop=older?log.scrollHeight-prev:log.scrollHeight;form.hidden=false
 }catch(e){if(t===seq)state.textContent=e.message}
}
form.onsubmit=async e=>{
 e.preventDefault();const id=selected,body=text.value.trim(),k=epoch;
 if(!id||sending||!body)return;
 sending=true;text.disabled=true;q('form button').disabled=true;
 try{
 const result=await call('send',{thread:id,message:body});if(k!==epoch||!result.ok)return;
 text.value='';drafts.delete(id);sending=false;await open(id);await threads()
 }catch(e){if(k===epoch)state.textContent=e.message}
 finally{sending=false;text.disabled=false;q('form button').disabled=false}
};
q('#refresh').onclick=()=>{state.textContent='';threads();if(selected)open(selected)};
q('#more').onclick=()=>threads(true);q('#earlier').onclick=()=>open(selected,true);
q('details').ontoggle=()=>{if(q('details').open)threads()};
function sync(){
 epoch++;seq++;tick++;drafts.clear();selected='';list.replaceChildren();log.replaceChildren();form.hidden=true;text.value='';q('#who').textContent='Select a conversation';state.textContent='';q('#count').textContent='';q('#earlier').hidden=true;q('#more').hidden=true;
 if(!dash.hidden&&adminSecret)threads();else q('details').open=false
}
new MutationObserver(sync).observe(dash,{attributes:true,attributeFilter:['hidden']});sync();
})();
