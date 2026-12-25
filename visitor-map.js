/* All visitor strings are inserted as text, never markup. */
(()=>{
let map, layer, sequence=0, assets;
function loadMap(){
 if(!assets)assets=Promise.all(['css','js'].map(ext=>new Promise((ok,fail)=>{
 const css=ext==='css',el=document.createElement(css?'link':'script');
 if(css)el.rel='stylesheet';
 el.crossOrigin='anonymous';
 el.integrity='sha256-'+(css?'p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=':'20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=');
 el.onload=ok;el.onerror=fail;
 el[css?'href':'src']='https://unpkg.com/leaflet@1.9.4/dist/leaflet.'+ext;
 document.head.append(el);
 }))).catch(e=>{assets=null;throw e});
 return assets;
}
const val=x=>x==null||x===''?'—':String(x);
const point=r=>[r.latitude,r.longitude].every(v=>v!=null&&String(v).trim()!==''&&Number.isFinite(+v))&&Math.abs(r.latitude)<=90&&Math.abs(r.longitude)<=180&&(Number(r.latitude)||Number(r.longitude))?[+r.latitude,+r.longitude]:null;
const coords=r=>point(r)?.map(n=>n.toFixed(5)).join(', ')||'';
const place=r=>[r.city,r.region_code||r.region,r.country,r.postal_code].filter(Boolean).join(', ');
const who=r=>r.visitor_id||r.visitor_hash||r.visitor_key||'';
const label=r=>who(r)?(r.visitor_id?'Browser ':'Legacy ')+who(r).slice(-8):'Unknown';
const when=t=>t?analyticsDate(t).toLocaleString():'—';
const node=(tag,p,t)=>{const el=document.createElement(tag);if(t!==undefined)el.textContent=val(t);p.append(el);return el};
const button=(p,t,fn)=>{const el=node('button',p,t);el.type='button';el.onclick=fn;return el};
function exportRows(rows,keys,name){
 const quote=x=>'"'+String(x??'').replace(/^[\s]*[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const csv=[keys,...rows.map(r=>keys.map(k=>r[k]))].map(line=>line.map(quote).join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function reset(){sequence++;if(map)map.remove();map=layer=null;document.getElementById('visitorLab')?.replaceChildren()}
document.getElementById('admin-logout')?.addEventListener('click',reset);
window.showVisitorLab=data=>{
 const box=document.getElementById('visitorLab');if(!box)return;
 const prev=box.querySelector('input')?.value||'',area=box.querySelector('select')?.value||'';
 reset();const seq=sequence;
 const visits=data.visits||[], people=data.visitors||[],sum=data.summary||{};
 const heading=node('div',box);heading.className='labHead';node('h3',heading,'Visitor explorer');
 const owner=button(heading,'Exclude this browser',()=>{try{const off=localStorage.getItem('arash_analytics_owner')==='1';localStorage.setItem('arash_analytics_owner',off?'0':'1');owner.textContent=off?'Exclude this browser':'Include this browser'}catch{owner.textContent='Storage unavailable'}});
 try{if(localStorage.getItem('arash_analytics_owner')==='1')owner.textContent='Include this browser'}catch{}
 node('p',box,'Latest visit · '+when(visits[0]?.visited_at)+'   /   '+(sum.sessions||0)+' sessions   /   '+(sum.city_count||0)+' cities');
 node('p',box,'IP-based estimates can represent a network hub. Older visits without coordinates stay in the table. Times use your browser’s time zone.');
 const tools=node('div',box);tools.className='labHead';
 const search=node('input',tools);search.type='search';search.placeholder='Search city, ZIP, page, browser ID…';search.setAttribute('aria-label','Search visits');search.value=prev;
 const region=node('select',tools);region.setAttribute('aria-label','Location');
 region.add(new Option('All locations',''));region.add(new Option('Mobile, Alabama','mobile'));
 for(const c of [...new Set(visits.map(r=>r.country).filter(Boolean))].sort())region.add(new Option(c,c));
 region.value=area;if(region.selectedIndex<0)region.selectedIndex=0;
 const clear=button(tools,'Reset',()=>{search.value=region.value='';render()});
 const count=node('p',box);count.setAttribute('role','status');
 const host=node('div',box);host.className='labMap';host.setAttribute('aria-label','Approximate visitor map');
 const note=node('p',box);const chips=node('div',box);chips.className='labHead';
 let subset=[],selected=[],groups=[],page=0;
 button(chips,'Export visits',()=>exportRows(subset,['visited_at','path','city','region','region_code','country','postal_code','latitude','longitude','timezone','browser_timezone','platform','screen_width','screen_height','language','metro_code','continent','cf_colo','visitor_id','session_id','visitor_hash','referrer'],'visits'));
 button(chips,'Export visitors',()=>exportRows(selected,['visitor_key','first_visit','last_visit','pageviews','sessions','city','region','country','postal_code','latitude','longitude','last_path'],'visitors'));
 const table=node('div',box);table.className='labTable';
 const pager=node('div',box);pager.className='labHead';
 const detail=node('div',box);detail.className='labDetail';
 function focus(r){
   if(map&&point(r)){map.setView(point(r),10);L.popup().setLatLng(point(r)).setContent(node('span',document.createDocumentFragment(),place(r)+' · '+coords(r))).openOn(map)}
   detail.replaceChildren();node('h4',detail,label(r)+' · '+val(place(r)));
   const same=subset.filter(v=>who(v)&&who(v)===who(r));const last=same[0]||r;
   const ua=parseUA(last.user_agent);
   node('p',detail,[ua.device,ua.browser,ua.os,last.platform,last.screen_width?last.screen_width+' × '+last.screen_height:'',last.language,last.browser_timezone,last.timezone,last.continent,last.metro_code?'Metro '+last.metro_code:'',last.cf_colo?'Edge '+last.cf_colo:'',!data.raw_ip_storage&&last.ip_address?'Masked IP '+last.ip_address:''].filter(Boolean).join(' · '));
   node('p',detail,'Recorded journey · oldest first · matching recent visits');
   const ol=node('ol',detail);let previous;
   for(const v of same.slice().reverse()){
    if(v.session_id&&v.session_id!==previous)node('li',ol,'Session '+v.session_id.slice(-6)).style.fontWeight='bold';
    previous=v.session_id;node('li',ol,when(v.visited_at)+' · '+v.path+' · '+classifySource(v.referrer));
   }
   detail.scrollIntoView({block:'nearest'});
 }
 function draw(){
  if(!map)return;
  layer.clearLayers();map.closePopup();map.invalidateSize();
  for(const rows of groups){
   const p=point(rows[0]),marker=L.circleMarker(p,{radius:Math.min(23,6+Math.log2(rows.length)*3),color:'#fff',weight:2,fillColor:'#076c77',fillOpacity:.85});
   const popup=document.createElement('div');node('strong',popup,place(rows[0])||'Approximate location');node('p',popup,coords(rows[0])+' · '+rows.length+' views');
   button(popup,'Show visits here',()=>{search.value=coords(rows[0]);render()});
   marker.addTo(layer).bindPopup(popup);
  }
  if(groups.length)map.fitBounds(groups.map(g=>point(g[0])),{padding:[32,32],maxZoom:10});else map.setView([20,0],2);
 }
 function list(){
  table.replaceChildren();pager.replaceChildren();const t=node('table',table),h=node('tr',node('thead',t));
  for(const k of ['Browser / journey','Last location','Approx. coordinates','Views','Sessions','First visit','Latest visit','Last page'])node('th',h,k);
  const body=node('tbody',t);
  for(const r of selected.slice(page*20,page*20+20)){
   const row=node('tr',body);button(node('td',row),label(r),()=>focus(r));node('td',row,place(r));
   const cell=node('td',row);
   if(point(r)){const a=node('a',cell,coords(r));a.href='https://www.google.com/maps?q='+point(r).join(',');a.target='_blank';a.rel='noopener noreferrer'}else cell.textContent='Unavailable';
   for(const v of [r.pageviews,r.sessions||'—',when(r.first_visit),when(r.last_visit),r.last_path])node('td',row,v);
  }
  if(!selected.length)node('p',table,'No matching visitors.');
  if(selected.length>20){button(pager,'Previous',()=>{page--;list()}).disabled=!page;node('span',pager,(page+1)+' / '+Math.ceil(selected.length/20));button(pager,'Next',()=>{page++;list()}).disabled=(page+1)*20>=selected.length}
 }
 function render(){
  const q=search.value.trim().toLowerCase(),regionKey=region.value;
  const matches=r=>(!regionKey||(regionKey==='mobile'?/^mobile$/i.test(r.city)&&/^(al|alabama)$/i.test(r.region_code||r.region)&&/^(us|usa|united states)$/i.test(r.country):r.country===regionKey))&&[place(r),coords(r),r.path,r.last_path,label(r),r.platform,r.language,r.browser_timezone,r.cf_colo,r.session_id,who(r),r.user_agent].join(' ').toLowerCase().includes(q);
  subset=visits.filter(matches);const keys=new Set(subset.map(who).filter(Boolean));
  selected=people.filter(r=>keys.has(who(r))||matches(r));page=0;detail.replaceChildren();
  const loc=new Map();for(const r of subset){const c=coords(r);if(!c)continue;if(!loc.has(c))loc.set(c,[]);loc.get(c).push(r)}
  groups=[...loc.values()];
  count.textContent=subset.length+' of '+visits.length+' recent visits · '+groups.length+' mapped locations · '+selected.length+' visitors (latest location and totals for the selected period)';
  note.textContent=groups.length?'Select a marker to filter by location or a browser ID to see its journey.':'No coordinates in this selection.';
  draw();list();
 }
 search.oninput=render;region.onchange=render;render();
 loadMap().then(()=>{
  if(seq!==sequence)return;
  map=L.map(host,{scrollWheelZoom:false});layer=L.layerGroup().addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map).on('tileerror',()=>{note.textContent='Map tiles unavailable. Use the coordinate links below.'});
  draw()
 }).catch(()=>{if(seq===sequence){host.textContent='Map unavailable. Use the coordinate links below.';host.style.height='auto'}});
};
})();
