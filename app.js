'use strict';
const main = document.querySelector('main');
const official = 'https://curt.dps.texas.gov/app/public/searchPhysician.xhtml';
const pdf = 'https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/Texas-Medical-Cannabis-2.0.pdf';
const paths = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15"/>',
  time:'<circle cx="12" cy="12" r="8.5"/><path d="M12 6v6l4 2"/>',
  help:'<circle cx="12" cy="12" r="8.5"/><path d="M9.4 9a2.8 2.8 0 0 1 5.4 1c0 2-3 2.1-3 4.2m0 2.2h.1"/>',
  desk:'<rect x="3" y="6.5" width="18" height="14" rx="2"/><path d="M8 6V4.7q0-1.7 2-1.7h4q2 0 2 1.7v1.8M3 11q9 5 18 0M10 12v2h4v-2"/>',
  fee:'<path d="M3 3v17h18M7 16v-4m5 4V8m5 8V5"/>',
  doc:'<path d="M6 3h8l4 4v14H6zM14 3v5h5M9 12h6m-6 4h6"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-2a6.5 6.5 0 0 1 13 0v2M15 4.8a3.3 3.3 0 0 1 0 6.2m2 2a5.8 5.8 0 0 1 4 5.5V20"/>',
  doctor:'<path d="M4 4v5a5 5 0 0 0 10 0V4M4 4h2m6 0h2M9 14v1a5.5 5.5 0 0 0 11 0v-2"/><circle cx="20" cy="10.5" r="2"/>',
  cap:'<path d="m2 9 10-5 10 5-10 5zm4 2v5q6 5 12 0v-5m3-1v7"/>',
  lab:'<path d="M8 3h8m-6 0v7l-6 9q-.6 2 1.5 2h13q2.1 0 1.5-2l-6-9V3M7 15h10m-6 3h.2"/>',
  leaf:'<path d="M20 3C9 2 3 7 5 15c6 6 15 0 15-12ZM3 21 16 8M7.5 16.5l-.3-5M11 13l5 .2"/>',
  shop:'<path d="M4 10v10h16V10M3 10l2-6h14l2 6q-1.5 3-4.5 0-2.5 3-4.5 0-2.5 3-4.5 0Q4.5 13 3 10zm4 10v-6h4v6"/>',
  truck:'<path d="M2 6h12v11H2zm12 4h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  home:'<path d="m2 11 10-8 10 8M5 10v11h14V10m-10 11v-7h6v7"/>',
  down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  shield:'<path d="m12 2 8 3v6q0 6-8 11-8-5-8-11V5zM8 11l3 3 5-6"/>',
  file:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8m-8 4h5"/>'
};
function icon(id,cls=''){return '<svg class="line '+cls+'" aria-hidden="true" viewBox="0 0 24 24">'+paths[id]+'</svg>';}
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const navGroups=[
  ['Program guide',[['overview','grid','Overview'],['law','book','Proposed legislation'],['rules','file','Policy & sources'],['timeline','time','Policy timeline'],['faq','help','Public FAQ'],['safety','shield','Report an event'],['family','people','Children & pets'],['apply','file','License applications']]],
  ['Patient services',[['compliance/patient','people','Patient license'],['compliance/caregiver','people','Caregiver access'],['license-fees','fee','License fees']]],
  ['Clinical access',[['physicians','people','Physician directory'],['compliance/clinician','doctor','Physician patient panel'],['cme','cap','CME directory']]],
  ['Regulatory oversight',[['compliance/regulator','desk','Regulatory casework'],['board','doctor','Medical advisory board'],['sustainability','leaf','Sustainability board'],['research','cap','Research portal'],['workbench','desk','Oversight guides'],['revenue','fee','Fee & revenue planner']]]
];
const nav=navGroups.flatMap(x=>x[1]);
const roles=[['Producers','leaf','Cultivation & processing','environment','R.02'],['Laboratories','lab','Testing & lot release','laboratory','R.03'],['Retailers','shop','Patient dispensing','dispensing','R.04'],['Couriers','truck','Custody & delivery','delivery','R.05'],['Personal production','home','Residential permits','personal','R.06']];
const tabs=[['licensing','Licensing'],['laboratory','Laboratory'],['dispensing','Dispensing'],['delivery','Courier'],['personal','Personal permits'],['environment','Environment'],['finance','Finance'],['audits','Audits'],['enforcement','Infractions & diversion'],['clinical','Clinical credentials'],['outdoor','Outdoor endorsement'],['outlook','12-month policy watch']];
const side=document.querySelector('#sidebar');
side.innerHTML='<a class="brand" href="#overview"><img src="mark.svg" alt=""><span><strong>Texas</strong><small>CANNABIS POLICY</small></span></a><nav class="nav-groups">'+navGroups.map(([g,arr])=>'<div class="nav-group"><p class="nav-label">'+g+'</p>'+arr.map(([id,ic,title])=>'<a class="navitem" data-page="'+id+'" href="#'+id+'">'+icon(ic)+title+'</a>').join('')+'</div>').join('')+'</nav><div class="sidebar-bottom"><strong>December 2026</strong>Independent proposal for review</div>';
const intro=(label,title,desc)=>'<div class="page-intro"><div class="eyebrow">'+label+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>';
const btn=(url,label,ic,cls='')=>'<a class="btn '+cls+'" href="'+url+'">'+(ic?icon(ic):'')+label+'</a>';
const panelRow=(url,kind,title,desc,year=false)=>'<a class="panelrow" href="'+url+'">'+(year?'<span class="tile-year">'+kind+'</span>':'<span class="ibox">'+icon(kind)+'</span>')+'<span><b>'+title+'</b><small>'+desc+'</small></span>'+icon('chevron','edge')+'</a>';
const refs=arr=>'<div class="refs">'+(arr||[]).map(x=>'<a href="'+escapeHtml(x.url)+'">'+escapeHtml(x.label)+'</a>').join('')+'</div>';
function overview(){
  main.innerHTML='<section class="hero"><div class="hero-content"><div class="eyebrow">Proposed regulatory framework</div><h1>Texas Medical<br>Cannabis 2.0</h1><p>This proposed Texas medical cannabis program would support continuity of care for patients. The state would track each plant through production and verify the sale of finished flower or cannabis-derived products to an authorized patient or caregiver.</p><div class="actions">'+btn('#law','Read the proposed law','book','primary')+btn(pdf,'Download PDF','down','ghost')+'</div></div></section>'+
    '<section class="home-safety"><div><span class="eyebrow">Public health &amp; patient safety</span><h2>Get help or report a concern</h2></div><div class="actions">'+btn('#family','Exposure in a child or pet','people')+btn('#safety','Report an adverse event','shield')+btn('#compliance/patient','Open my patient account','doctor')+'</div></section><div class="sectionhead"><div><h2>Regulated roles</h2><p>Explore the proposed rules and controls for each license class.</p></div><a class="mini-link" href="#apply">License applications</a></div><section class="cardgrid" aria-label="Proposed license classes">'+roles.map((r,i)=>'<a class="role-card" href="#station/'+['producer','lab','retailer','courier','personal'][i]+'"><span class="ibox">'+icon(r[1])+'</span><h3>'+r[0]+'</h3><small>'+r[2]+'</small></a>').join('')+'</section>'+
    '<div class="home-lower"><section class="panel"><div class="boxhead"><h2>Patient & clinician access</h2></div>'+panelRow('#research','cap','Apply for research access','Study program access, policy changes or patient outcomes')+panelRow('#physicians','people','Find a physician','Live statewide physician search through Texas DPS')+panelRow('https://www.dps.texas.gov/sites/default/files/documents/rsd/cup/docs/patients/cy2026-patients.pdf','file','184,838 patients listed in CURT','Lifetime count through November 2026 · DPS report, PDF')+panelRow('#rules/care','doctor','Continue a 1:10 compound','How 2.0 would protect existing treatment')+panelRow('#cme','cap','Browse physician CME','Online learning and destination conferences')+'</section><section class="panel"><div class="boxhead"><h2>Regulator workspace</h2></div>'+panelRow('#compliance/regulator','desk','Review license applications','Try the workflows with fictional case records')+panelRow('#revenue','fee','Model licensing revenue','Adjust fees, volumes and waivers by class')+panelRow('#rules/crosswalk','book','Compare current law and the proposal','Statutes, DPS rules and changes that need legislation')+panelRow('#workbench/audits','shield','Inspect an audit trail','Trace a proposed sale to its supporting evidence')+panelRow('https://www.dps.texas.gov/section/compassionate-use-program/reports-statistics','file','Official program statistics','DPS patient counts, physician counts and evaluation reports')+'</section></div>'+
    '<div class="sectionhead"><div><h2>How Texas got here</h2></div><a class="mini-link" href="#timeline">Full timeline</a></div><div class="panel">'+panelRow('#timeline/1972','1972','Texas studies marijuana policy','Read the original Texas Senate staff report',true)+panelRow('#timeline/2015','2015','Texas creates the medical program','Senate Bill 339 opens access for intractable epilepsy',true)+panelRow('#timeline/2025','2025','Texas changes the dose standard','House Bill 46 sets a 10 mg limit per dosage unit',true)+'</div>';
}
function rulePage(id){
  const items=window.ruleChapters;
  const ch=items.find(x=>x.id===id);
  main.innerHTML=intro('Policy & sources','Policy guide','Explore the sources, background and implementation choices behind the proposed legislation.')+
   '<div class="toolbar"><label>Jump to chapter<select id="rule-select"><option value="">All chapters</option>'+items.map(x=>'<option value="'+x.id+'" '+(x===ch?'selected':'')+'>'+escapeHtml(x.title)+'</option>').join('')+'</select></label><label class="fill">Search the rulebook<input id="rule-search" type="search" placeholder="Try pesticides or patient continuity"></label>'+btn(pdf,'PDF','down')+btn('https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/Texas-Medical-Cannabis-2.0.docx','Word','file')+'</div><div id="match"></div><div id="read-area"></div>';
  const card=x=>'<a class="index-card" href="#rules/'+x.id+'"><span class="eyebrow">'+escapeHtml(x.status)+'</span><strong>'+escapeHtml(x.title)+'</strong><p>'+escapeHtml(x.description)+'</p></a>';
  let extra='';if(ch?.id==='history')extra=btn('https://www.srca.nm.gov/wp-content/uploads/attachments/7.34.4.pdf','New Mexico archive (PDF)','down')+btn('https://lrl.texas.gov/scanned/interim/62/d842m.pdf','1972 Texas report (PDF)','down');if(ch?.id==='environment')extra=btn('https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/pesticide-schedule.csv','Pesticide limits (CSV)','down');
  document.querySelector('#read-area').innerHTML=ch?'<section class="reading"><article><div class="eyebrow">'+ch.status+'</div><h2>'+ch.title+'</h2><p>'+ch.description+'</p><div class="src-file">'+extra+'</div>'+ch.html+'</article></section>':'<div class="grid-idx">'+items.map(card).join('')+'</div>';
  document.querySelector('#rule-select').onchange=e=>location.hash='rules/'+e.target.value;
  document.querySelector('#rule-search').oninput=e=>{
    const q=e.target.value.trim().toLowerCase(),matched=items.filter(x=>x.search.includes(q));document.querySelector('#read-area').hidden=!!q;
    document.querySelector('#match').innerHTML=q?'<p class="hint">'+matched.length+' matching chapter'+(matched.length===1?'':'s')+'</p><div class="grid-idx">'+matched.map(card).join('')+'</div>':'';
  };
}
function timeline(year){
  const entries=window.publicGuide.timeline;
  main.innerHTML=intro('Public guide','Policy timeline','Follow the federal and Texas milestones. The original documents are linked at each stop.')+
   '<section class="reading">'+entries.map((x,i)=>'<div id="time-'+i+'" class="timeline-item"><div class="year">'+escapeHtml(x.year)+'</div><div><h2>'+escapeHtml(x.title)+'</h2><p>'+escapeHtml(x.body)+'</p>'+refs(x.links)+'</div></div>').join('')+'</section>';
  if(year){const index=entries.findIndex(x=>String(x.year).includes(year));document.getElementById('time-'+index)?.scrollIntoView();}
}
function faq(){
  const items=window.publicGuide.faq,cats=[...new Set(items.map(x=>x.category))];
  main.innerHTML=intro('Public guide','Questions Texans are asking','Find out how care works today and what would change if Texas adopted 2.0.')+
   '<div class="toolbar"><label class="fill">Search questions<input id="faq-q" type="search" placeholder="Search by condition, plant limit, dose or date"></label><label>Topic<select id="faq-cat"><option value="">All topics</option>'+cats.map(x=>'<option>'+escapeHtml(x)+'</option>').join('')+'</select></label></div><div id="questions"></div>';
  function update(){const s=document.querySelector('#faq-q').value.toLowerCase().trim(),c=document.querySelector('#faq-cat').value;const found=items.filter(x=>(!c||c===x.category)&&(x.q+' '+x.a).toLowerCase().includes(s));document.querySelector('#questions').innerHTML='<p class="hint" role="status">'+found.length+' questions</p>'+found.map(x=>'<details class="faq-item"><summary>'+escapeHtml(x.q)+'</summary><p>'+escapeHtml(x.a)+'</p>'+refs(x.links)+'</details>').join('');}
  document.querySelector('#faq-q').oninput=update;document.querySelector('#faq-cat').onchange=update;update();
}
async function page(){
 let [name,sub,task]=location.hash.slice(1).split('/');if(name==='station'&&['patient','caregiver'].includes(sub))name='compliance';if(name==='station'&&['board','sustainability','researcher'].includes(sub)){name=sub==='researcher'?'research':sub;sub='';}if(!name)name=location.pathname.replace(/\/$/,'')==='/clinician'?'clinicians':'overview';
 if(name==='main-content'){history.replaceState(null,'','#overview');name='overview';}
 const perspectives=['public','patient','caregiver','researcher','sustainability','board','clinician','producer','lab','retailer','courier','personal','regulator','cpa','applicant'];
 if(name==='role'){name='station';sub=['producer','lab','retailer','courier','personal'][Number(sub)]||'producer';}
 if(name==='station'&&!perspectives.includes(sub))sub='public';
 if(name==='station'&&sub==='public'){name='overview';sub='';}
 let current='public';try{const previous=sessionStorage.getItem('policy-review-role');if(perspectives.includes(previous))current=previous;}catch{}
 if(name==='compliance'&&perspectives.includes(sub))current=sub;else if(name==='research')current=sub==='review'?'regulator':'researcher';else if(name==='board')current='board';else if(name==='sustainability')current='sustainability';else if(name==='station')current=sub;else if(name==='overview')current='public';else if(name==='workbench'||name==='revenue'||(name==='safety'&&sub==='review'))current='regulator';else if(name==='clinicians')current='clinician';else if(name==='apply')current='applicant';
 try{sessionStorage.setItem('policy-review-role',current);}catch{}
 window.roleDesk.mountPicker(document.querySelector('#role-picker'),current);
 const item=nav.find(x=>x[0]===name+'/'+sub)||nav.find(x=>x[0]===name);const label=item?.[2]||(['station','compliance'].includes(name)?'Role workspace':'Overview');
 document.querySelector('#page-name').textContent=label;document.title=label+' · Texas Medical Cannabis 2.0';
 document.querySelectorAll('.navitem').forEach(n=>{if(n.dataset.page===(item?.[0]||name))n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
 closeMenu();window.scrollTo({top:0,behavior:'instant'});main.innerHTML='';
 if(name==='compliance')await window.complianceUI.render(main,sub);
 else if(name==='license-fees')window.complianceUI.feeTable(main);
 else if(name==='board')await window.medicalBoard.render(main,sub==='review'?'review':'public');
 else if(name==='research')await window.medicalResearch.render(main,sub==='review'?'review':'researcher');
 else if(name==='sustainability')await window.sustainabilityBoard.render(main,sub==='review'?'review':'public');
 else if(name==='station')await window.roleDesk.render(main,sub,task);else if(name==='law')window.lawReader.render(main,sub);else if(name==='rules')rulePage(sub);else if(name==='timeline')timeline(sub);else if(name==='faq')faq();
 else if(name==='workbench'){const tab=tabs.some(x=>x[0]===sub)?sub:'licensing';main.innerHTML=intro('Regulator workspace','Oversight desk','Review fictional applications, test a release decision and trace its evidence. No live patient records or state licensing actions are available here.')+'<nav class="tooltabs" aria-label="Oversight areas">'+tabs.map(([k,s])=>'<a class="'+(k===tab?'active':'')+'" href="#workbench/'+k+'">'+s+'</a>').join('')+'<a href="#revenue">Fee planner</a><a href="#safety/review">Safety reports</a></nav><div id="workspace"></div>';const area=document.querySelector('#workspace');if(tab==='outlook')await window.policyWatch.render(area);else if(tab==='outdoor')await window.outdoorDesk.render(area);else await window.bench.render(area,tab);}
 else if(name==='apply')await window.applicants.render(main);else if(name==='family')window.familyHelp.render(main);else if(name==='safety')await window.safetyDesk.render(main,sub==='review'?'review':'report');else if(name==='physicians')await window.clinicians.directory(main);else if(name==='clinicians')await window.clinicians.portal(main);else if(name==='revenue'){await window.fees.render(main);if(location.hash==='#revenue')main.insertAdjacentHTML('afterbegin','<p><a class="mini-link" href="#license-fees">View issue and renewal fees for every credential →</a></p>');}else if(name==='cme')await window.cme.render(main);else overview();
}
const menuButton=document.querySelector('#menu-btn');
function closeMenu(){document.body.classList.remove('menu');menuButton.setAttribute('aria-expanded','false');}
menuButton.onclick=()=>{const open=document.body.classList.toggle('menu');menuButton.setAttribute('aria-expanded',String(open));if(open)side.querySelector('.navitem').focus();};document.querySelector('#shade').onclick=()=>{closeMenu();menuButton.focus();};document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu')){closeMenu();menuButton.focus();}});
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();};
function run(){page().catch(()=>{const msg=document.createElement('p');msg.className='quiet';msg.textContent='This workspace could not load. Refresh this page to try again. Download the proposed legislation from the main navigation.';main.append(msg);});}
window.addEventListener('hashchange',run);run();
