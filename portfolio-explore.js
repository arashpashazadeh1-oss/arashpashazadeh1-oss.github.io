(()=>{'use strict';const root=document.querySelector('#portfolio-explore');if(!root)return;const $=s=>root.querySelector(s), el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};const arr=x=>Array.isArray(x)?x:[];const get=async p=>{try{return arr(await apiGet(p))}catch{return null}};const year=p=>String(p.year||p.start_year||'');const country=p=>{const s=String(p.country||p.location||'');return /tajikistan/i.test(s)?'Tajikistan':/iran/i.test(s)?'Iran':/\busa\b|united states|alabama/i.test(s)?'United States':''};const places=[[/sebzor/i,37.47,71.65],[/northern gulf of mexico/i,29,-88],[/andimeshk/i,32.46,48.35],[/ahvaz/i,31.32,48.67],[/tehran/i,35.69,51.39],[/chabahar/i,25.2919,60.643],[/shush/i,32.19,48.24],[/karaj/i,35.84,50.94],[/mobile|university of south alabama/i,30.69,-88.18]];const coords=p=>{if(p.latitude!=null&&p.longitude!=null&&p.latitude!==''&&p.longitude!==''&&Number.isFinite(+p.latitude)&&Number.isFinite(+p.longitude)&&Math.abs(+p.latitude)<=90&&Math.abs(+p.longitude)<=180)return [+p.latitude,+p.longitude];const hit=places.find(x=>x[0].test([p.location,p.title].join(" ")));return hit?hit.slice(1):null};const link=(p,page='project')=>{const a=el('a',p.title||'View details');a.href=page+'.html?id='+encodeURIComponent(p.id);return a};const fill=(s,values)=>{[...new Set(values.filter(Boolean))].sort().forEach(v=>{const o=el('option',v);o.value=v;$(s).append(o)})};let projects=[],conferences=[],publications=[],map,markers;
const layers = {
  engineering:['Engineering projects','#1260cf'],
  research:['Research','#8035c2'],
  conference:['Conferences','#087943']
};
const campus=[30.69549,-88.18916];
const locations=[
  [/University of South Alabama/i,...campus],
  [/Dauphin Island Sea Lab/i,30.25,-88.077],
  [/Lamar University|Beaumont/i,30.03901,-94.07386],
  [/Auburn University/i,32.60208,-85.48495],
  [/University of Alabama/i,33.21512,-87.54667],
  [/Atlanta/i,33.749,-84.388],
  [/Washington.*D\.?C/i,38.9072,-77.0369],
  [/Memphis/i,35.1495,-90.049],
  [/Mobile,? Alabama/i,30.6954,-88.0399]
];
const layer=p=>p.isEvent?'conference':p.kind==='research'?'research':'engineering';
const enabled=new Set(Object.keys(layers));
let records=[],pins=[];
for(const [id,[label,color]] of Object.entries(layers)){
  const button=el('button',label);
  button.type='button';
  function paint(){
    button.setAttribute('aria-pressed',String(enabled.has(id)));
    button.style.cssText='border:2px solid '+color+';background:'+(enabled.has(id)?color:'white')+';color:'+(enabled.has(id)?'white':color);
  }
  button.onclick=()=>{if(enabled.has(id))enabled.delete(id);else enabled.add(id);paint();draw()};
  paint();$('#px-legend').append(button);
}
function renderPins(){
  if(!markers)return;
  markers.clearLayers();
  const groups=[];
  for(const entry of pins){
    const pixel=map.latLngToLayerPoint(entry.point);
    let group=groups.find(g=>g.pixel.distanceTo(pixel)<54);
    if(!group){group={pixel,items:[]};groups.push(group)}
    group.items.push(entry);
  }
  for(const {items} of groups){
    const popup=el('div');
    popup.style='max-height:245px;overflow:auto';
    const points=items.map(x=>x.point);
    const multi=new Set(points.map(String)).size>1;
    if(multi){
      const zoom=el('button','Zoom to locations');
      zoom.onclick=()=>{map.closePopup();map.fitBounds(points,{padding:[45,45],maxZoom:15})};
      popup.append(zoom);
    }
    const counts=new Map();
    for(const {p,li} of items){
      const kind=layer(p);counts.set(kind,(counts.get(kind)||0)+1);
      const row=li.cloneNode(true);
      row.style='list-style:none;padding:8px 0;border-bottom:1px solid #ddd';
      const img=row.querySelector('img');
      if(img)img.style='width:100%;max-height:110px;object-fit:cover;display:block';
      row.append(el('p',String(p.summary||p.methods||p.description||'').slice(0,200)));
      popup.append(row);
    }
    const keys=Object.keys(layers).filter(k=>counts.has(k));
    const title=keys.map(k=>layers[k][0]+' '+counts.get(k)).join(' · ');
    const html=keys.map(k=>'<span style="display:grid;place-items:center;min-width:29px;height:29px;border-radius:50%;border:2px solid white;color:white;font:bold 14px system-ui;box-shadow:0 1px 5px #0006;background:'+layers[k][1]+'">'+counts.get(k)+'</span>').join('');
    const width=keys.length*30;
    const icon=L.divIcon({className:'px-activity',iconSize:[width,32],html:'<div style="display:flex;justify-content:center">'+html+'</div>'});
    L.marker(L.latLngBounds(points).getCenter(),{title,icon}).bindPopup(popup,{maxWidth:245}).addTo(markers);
  }
}
function draw(){
  const rows=records.filter(p=>enabled.has(layer(p))&&(!$('#px-country').value||country(p)===$('#px-country').value)&&(!$('#px-year').value||year(p)===$('#px-year').value)&&(!$('#px-type').value||(p.category||p.kind)===$('#px-type').value));
  const list=$('#px-list');list.replaceChildren();pins=[];
  for(const p of rows){
    const point=p.isEvent&&!p.latitude?null:coords(p);
    const li=el('li'),tag=el('small',layers[layer(p)][0]+' · '+year(p));
    tag.style.color=layers[layer(p)][1];
    li.append(tag,link(p,p.isEvent?'conference':'project'),el('small',(p.location||'Location not specified')+(point?'':' · No verified map position')));
    const src=getCoverUrl(p);
    if(src){const img=el('img');img.loading='lazy';img.alt='';img.src=src;li.prepend(img)}
    list.append(li);
    if(point)pins.push({point,p,li});
  }
  if(markers&&pins.length)map.fitBounds(pins.map(x=>x.point),{padding:[48,40],maxZoom:14,animate:false});
  renderPins();
  $('#px-map-status').textContent=markers?pins.length+' of '+rows.length+' activities mapped · Approximate locations. Research uses the university campus. Select a marker for details.':'Map unavailable · '+rows.length+' activities listed';
}
function metric(label,n){const b=el('div');const v=el('strong',n==null?'—':n);b.append(v,el('span',label));$('#px-metrics').append(b);if(n!=null&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let start;const tick=t=>{start??=t;v.textContent=Math.round(n*Math.min(1,(t-start)/650));if(t-start<650)requestAnimationFrame(tick)};requestAnimationFrame(tick)}}
const history=[
['2025 – Present','Systems Engineering · University of South Alabama','Ph.D. student in Mobile, Alabama. Research includes floating oyster farm infrastructure in the northern Gulf of Mexico.'],
['2024','Sebzor Hydropower · TGEM','Performed structural analysis and design of the powerhouse and hydraulic structures for the Sebzor Hydropower Project in Tajikistan, including the intake and diversion weir.'],
['2018 – 2024','Abvarzan Consulting Engineers','Specialized in structural engineering and the design of hydraulic structures for water supply and irrigation systems in Iran, including pumping stations, reservoirs and diversion dams.'],
['2015 – 2018','Water Engineering · Razi University','M.Sc. in Water Engineering and Hydraulic Structures. Developed Muskingum models for flood routing in multi-branch river systems under the supervision of Dr. Mitra Javan in Kermanshah, Iran.'],
['2014 – 2020','Arman Pei Alborz Consulting Engineers','Part-time design engineer working on buildings and municipal water networks.'],
['2010 – 2014','Civil Engineering · Kurdistan University','B.Sc. in Civil Engineering, Iran.']];
for(const [date,title,body] of history){
const d=el('details'),t=el('summary');t.append(el('b',date),title);d.append(t,el('p',body));d.open=date.includes('Present');$('#px-history').append(d)
}

const nav=[...root.querySelectorAll('.px-tabs')[0].children];
nav.forEach((b,i)=>b.onclick=()=>{
nav.forEach((a,j)=>{a.setAttribute('aria-pressed',i===j);root.querySelectorAll('article')[j].hidden=i!==j});
if(!i&&map){map.invalidateSize();draw()}
});
nav[0].setAttribute('aria-pressed','true');
['#px-country','#px-year','#px-type'].forEach(s=>$(s).addEventListener('change',draw));if(window.L){map=L.map($('#px-map'),{scrollWheelZoom:false}).setView([30,20],2);const street=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',maxZoom:19}).addTo(map);const sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{attribution:'Tiles © Esri',maxZoom:18});L.control.layers({'Street':street,'Satellite':sat}).addTo(map);markers=L.featureGroup().addTo(map);map.on("zoomend",renderPins)}else $('#px-map').textContent='Map service unavailable; project list remains available.';Promise.all([get('/projects'),get('/conferences'),get('/publications')]).then(([p,c,u])=>{const regions = [
  ['Chabahar, Iran · city area',25.2919,60.643,['concrete-reservoir-etabs']],
  ['Khuzestan, Iran · province only',null,null,['gas-test-stand-300bar']],
  ['North Tehran, Iran · regional marker',35.8044,51.4256,['steel-villa-2021']],
  ['Balarood, Khuzestan, Iran · regional marker',32.588,48.2846,[
    'industrial-crane-16ton','pipeline-valve-chambers-2400','steel-store-structure',
    'pump-station-intake','balarood-diversion-structure','balarood-retaining-wall','balarood-diversion-dam'
  ]]
];
const staticP=arr(window.PORTFOLIO_PROJECTS).map(item=>{
  const region=regions.find(row=>row[3].some(key=>item.id==='instagram-'+key));
  if(!region||item.latitude!=null||item.longitude!=null)return item;
  const [location,latitude,longitude]=region;
  return {...item,location,latitude,longitude};
});
projects=[...staticP,...arr(p).filter(x=>!staticP.some(y=>String(y.id)===String(x.id)))];projects=projects.map(item=>item.kind==='research'&&['1','2','3','4','5'].includes(String(item.id))?
  {...item,location:'University of South Alabama · Mobile, Alabama · Research base',country:'United States',latitude:campus[0],longitude:campus[1]}:item);
conferences=arr(c).map(item=>{
  const hit=locations.find(([pattern])=>pattern.test(item.location||''));
  return {...item,title:item.event||item.title,category:'Conference / event',isEvent:true,...(hit?{latitude:hit[1],longitude:hit[2],country:'United States'}:{})};
});
records=[...projects,...conferences];publications=arr(u);metric('Total projects',p===null?null:projects.length);metric('Engineering',p===null?null:projects.filter(x=>x.kind==='engineering').length);metric('Research projects',p===null?null:projects.filter(x=>x.kind==='research').length);metric('Conferences & activities',c===null?null:c.length);metric('Publications',u===null?null:u.length);metric('Countries listed',p===null?null:new Set(projects.map(country).filter(Boolean)).size);fill('#px-country',records.map(country));fill('#px-year',records.map(year));fill('#px-type',records.map(p=>p.category||p.kind));draw()});})();
