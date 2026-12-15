(function (scope) {
  'use strict';
  const icons={
    public:'<circle cx="9" cy="8" r="3"/><path d="M2.5 20v-2a6.5 6.5 0 0 1 13 0v2m0-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1"/>',
    clinician:'<path d="M5 3v5a5 5 0 0 0 10 0V3m-10 1h2m6 0h2m-5 9v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="10" r="2"/>',
    producer:'<path d="M20 3C11 2 4 6 4 12a7 7 0 0 0 7 7c7 0 10-8 9-16ZM3 21 16 8m-8 8-.5-4m3 1 4 .2"/>',
    lab:'<path d="M8 3h8m-6 0v7l-6 9a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3M7 15h10"/>',
    retailer:'<path d="M3 9.5 5 4h14l2 5.5a3 3 0 0 1-4.5 2 3 3 0 0 1-4.5 0 3 3 0 0 1-4.5 0 3 3 0 0 1-4.5-2Zm2 3V20h14v-7m-9 7v-6h4v6"/>',
    courier:'<path d="M2 6h12v10H2zm12 3h4l4 4v3h-8"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/>',
    personal:'<path d="m2 11 10-8 10 8m-3-1v11H5V10m4 11v-7h6v7"/>',
    regulator:'<path d="M4 8h16M5 20h14M7 9v7m5-7v7m5-7v7M3 7l9-5 9 5m-17 11h16"/>',
    cpa:'<rect x="4" y="2.5" width="16" height="19" rx="2"/><path d="M7.5 7h9m-9 5h2m3 0h2m-7 5h2m3 0h2"/>',
    applicant:'<path d="M5 3h10l4 4v14H5zM14 3v5h5m-9 7 2 2 4-5"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'
  };
  const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  const icon=(id)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(icons[id]||icons[({patient:'public',caregiver:'public',manufacturer:'producer',researcher:'lab',board:'clinician',sustainability:'producer'})[id]]||'')+'</svg>';
  const labels={public:'Public',patient:'Patient',caregiver:'Caregiver',researcher:'Researcher',board:'Medical board',sustainability:'Sustainability board',clinician:'Physician',producer:'Producer',manufacturer:'Manufacturer / commercial kitchen',lab:'Laboratory',retailer:'Retailer',courier:'Courier',personal:'Personal grower',regulator:'Regulator',cpa:'CPA',applicant:'Applicant'};
  const url=(role,task='')=>role==='public'?'#overview':'#station/'+role+(task?'/'+task:'');
  const job=(key,title,hint,tab,action)=>({key,title,hint,tab,action});
  const jump=(title,hint,href)=>({title,hint,href});
  const cases= {
    producer:{
      title:'Producer desk',desc:'Register harvests, follow testing and reconcile your site’s records.',
      steps:['Register a lot','Independent testing','Release decision'],metric:['1.0%','Pilot flower total THC ceiling'],
      actions:[job('register','Register a lot','Record the origin, form and metered units.','laboratory','newLot'),job('environment','Record a site assessment','Enter energy, yield and exposure controls.','environment','environment'),job('finance','Reconcile receipts','Review deposits, allocations and federal evidence.','finance','finance')],
      queue:'My medical lots',empty:'No medical lots are registered to this producer.',rules:[['0.50 g','Maximum flower per unit'],['5 mg','Maximum total THC per flower unit']]
    },
    lab:{
      title:'Laboratory desk',desc:'Match a sealed sample to its lot and record a certificate decision.',
      steps:['Verify sample custody','Record the panel','Issue a certificate'],metric:['66','Pesticides in the proposed panel'],
      actions:[job('panel','Test a lot','Record analytes and review every release limit.','laboratory','panel'),jump('Review the pesticide schedule','Read the complete proposed action levels.','https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/pesticide-schedule.csv')],
      queue:'Sample intake',empty:'No lots are awaiting an initial panel.',rules:[['4','Regulated metals'],['5 µg/kg','Aflatoxin B1 maximum']]
    },
    retailer:{
      title:'Retail dispensing desk',desc:'Verify a fictional order, check the released lot and record handover.',
      steps:['Verify the order','Match product and dose','Record the receipt'],metric:['10 mg','Current THC ceiling per dosage unit'],
      actions:[job('dispense','Fill a medical order','Check remaining quantity and recipient identity.','dispensing','dispense'),{key:'package',title:'Verify a released package',hint:'Read the certificate, dose and packaging decision.'},jump('Report a product event','Send a fictional safety report for review.','#safety')],
      queue:'Released medical inventory',empty:'No released medical inventory is available.',rules:[['1,000 mg','Current THC ceiling per package or device'],['1 receipt','For each completed handover']]
    },
    courier:{
      title:'Courier desk',desc:'Track sealed orders from dispatch through verified delivery or return.',
      steps:['Match the manifest','Record dispatch','Verify handover'],metric:['1 job','Scope of a courier delivery token'],
      actions:[job('manifest','Update a manifest','Dispatch, confirm delivery or return a sealed order.','delivery','delivery'),jump('View delivery reservation workflow','See how a retailer prepares an order for pickup.','#station/retailer/dispense'),jump('Report a product event','Record a damaged product or suspected exposure.','#safety')],
      queue:'Active manifests',empty:'No pickups are waiting. A retailer’s delivery reservation creates the first manifest.',rules:[['2 checks','Seal and authorized recipient at handover'],['1 return','Quarantine each failed delivery']]
    },
    personal:{
      title:'Personal production desk',desc:'Check one fictional residence against the proposed medical permit limits.',
      steps:['Select a residence','Count plants and flower','Verify secure storage'],metric:['6','Rooted plants per permitted residence'],
      actions:[job('inventory','Review household inventory','Check rooted plants, flowering plants and dried material.','personal','permit'),jump('Prepare a permit packet','Review the evidence for a household application.','#apply'),jump('Family safety','Find storage, child exposure and pet guidance.','#family')],
      queue:'Household reviews',empty:'No household review has been saved. Check a fictional residence to start.',rules:[['3','Maximum flowering plants'],['30 g','Maximum dried material per residence']]
    },
    regulator:{
      title:'Regulator desk',desc:'Review licensing, act on exceptions and track policy changes affecting Texas.',
      steps:['Review evidence','Record a decision','Verify the outcome'],metric:['24 months','Lookback for a qualifying repeat violation'],
      actions:[job('licenses','Review a license','Decide an open case or request evidence.','licensing','reviewLicense'),job('notice','Open an infraction notice','Record the allegation and protective action.','enforcement','enforceOpen'),job('case','Advance an enforcement case','Review a hearing, mitigation or correction.','enforcement','enforceStep'),jump('12-month policy watch','Federal and state changes to monitor.','#workbench/outlook'),jump('Model fee revenue','Compare annual fee schedules and volumes.','#revenue'),jump('Safety reports','Review and triage fictional adverse events.','#safety/review'),jump('Outdoor endorsements','Inspect, authorize or suspend an outdoor area.','#workbench/outdoor'),jump('Full oversight desk','Open laboratory release, recalls and other controls.','#workbench/licensing')],
      queue:'Regulatory work queue',empty:'No open applications or filed notices are waiting.',rules:[['Annual','Commercial site inspections'],['10 days','Emergency hearing in business days']]
    },
    cpa:{
      title:'CPA review desk',desc:'Compare transactions with independent records and follow factual findings through correction.',
      steps:['Freeze the population','Compare the evidence','Report findings'],metric:['60','Random handovers per site or all if fewer'],
      actions:[job('audit','Run agreed-upon procedures','Compare the full sample sales register with its evidence.','audits','audit'),job('findings','Follow up findings','Record a corrective plan or independent re-test.','audits','remediate')],
      queue:'Engagements and findings',empty:'No reports have been filed. Run the procedures on the opening medical sales register.',rules:[['45 days','Quarterly filing deadline'],['90 days','Authorized annual filing deadline']]
    },
    clinician:{
      title:'Clinician desk',desc:'Enter the separate clinician portal to review fictional patient charts, orders and education records.',
      steps:['Open the clinician portal','Review an assigned chart','Sign or renew an order'],metric:['4 hours','Proposed initial clinician education'],
      actions:[jump('Enter clinician portal','Sign in to the dedicated chart workspace.','#clinicians'),jump('Browse CME courses','Compare courses, dates and available credits.','#cme'),jump('Find a registered physician','Search public physician listings.','#physicians')],
      queue:'Clinical resources',rules:[['2 hours','Proposed annual refresher'],['90 days','Maximum initial prescribed supply']]
    },
    applicant:{
      title:'Applicant desk',desc:'Choose the right license class, prepare the evidence and try a fictional filing.',
      steps:['Choose your class','Prepare the evidence','Open a sample application'],metric:['6','Proposed classes of authorization'],
      actions:[jump('Prepare an application','Select a route and build your evidence checklist.','#apply'),job('file','File a sample business application','Create a fictional commercial licensing case.','licensing','applyLicense'),jump('Official Texas program','Check DPS licensing notices and applicant instructions.','https://www.dps.texas.gov/section/compassionate-use-program')],
      queue:'Sample applications',empty:'No sample applications are open. Choose a class and prepare the evidence first.',rules:[['3','Active dispensers on the Dec. 14, 2026 roster'],['12','Additional conditional selections in 2026']]
    }
  };
  const roleGroups=[
    ['Community and care',['public','patient','caregiver','clinician']],
    ['Licensed activities',['producer','manufacturer','lab','retailer','courier','personal','applicant']],
    ['Research and oversight',['researcher','board','sustainability','cpa','regulator']]
  ];
  function startRole(id){
    return ({public:'#overview',researcher:'#research',board:'#board/review',sustainability:'#sustainability/review',applicant:'#apply'})[id]||'#compliance/'+id;
  }
  function mountPicker(root,currentRole,onSwitch){
    const selected=Object.hasOwn(labels,currentRole)?currentRole:'public';
    let select=root.querySelector('select');
    if(!select){
      const label=document.createElement('label');label.className='station-select';
      const text=document.createElement('span');text.textContent='Choose your role';label.append(text);
      select=document.createElement('select');
      for(const [name,ids] of roleGroups){
        const group=document.createElement('optgroup');group.label=name;
        for(const role of ids)group.append(new Option(labels[role],role));
        select.append(group);
      }
      label.append(select);root.replaceChildren(label);
    }
    select.value=selected;
    select.onchange=()=>onSwitch(select.value,startRole(select.value));
  }
  function taskLink(role,a){return a.href||url(role,a.key);}
  function queueRows(role,s){
    const labelLot=l=>[l.id,scope.benchModel.catalog.products[l.form].name,l.status];
    const medical=s.lots.filter(l=>(l.channel||'Medical')==='Medical');
    switch(role){
      case 'producer':return medical.filter(l=>l.producer==='PRO-101').slice().reverse().sort((a,b)=>Number(b.status==='Awaiting panel')-Number(a.status==='Awaiting panel')).map(labelLot);
      case 'lab':return s.lots.filter(scope.benchModel.lab.needsPanel).map(l=>[l.id,scope.benchModel.catalog.products[l.form].name,'Awaiting panel']);
      case 'retailer':return medical.filter(l=>l.status==='Released'&&l.units>0).map(l=>[l.id,scope.benchModel.catalog.products[l.form].name,l.units+' units']);
      case 'courier':return s.deliveries.filter(x=>['Prepared','In transit'].includes(x.status)&&(!x.courier||x.courier==='COU-404')).map(x=>[x.id,x.lot,x.status]);
      case 'personal':return s.permits.map(x=>[x.id,x.home,x.rooted+' rooted · '+x.bloom+' flowering']);
      case 'cpa':return s.audits.slice().reverse().map(x=>[x.id,x.total+' completed sales',x.status]);
      case 'applicant':return s.licenses.filter(x=>['In review','Needs evidence'].includes(x.status)).map(x=>[x.id,x.role,x.status]);
      case 'regulator':return [...s.licenses.filter(x=>['In review','Needs evidence'].includes(x.status)).map(x=>[x.id,x.role+' application',x.status]),...(s.enforcement||[]).filter(x=>!x.history && !['Closed','Reversed','Dismissed'].includes(x.stage)).map(x=>[x.id,x.duty,x.stage]),...s.lots.filter(x=>['Hold','Packaging hold'].includes(x.status)).map(labelLot)];
      default:return [];
    }
  }
  const actionCard=(role,a)=>'<a class="station-card-action" href="'+esc(taskLink(role,a))+'"><span><strong>'+esc(a.title)+'</strong><small>'+esc(a.hint)+'</small></span>'+icon('arrow')+'</a>';
  function renderQueue(box,role,rows,source){
    const d=cases[role];
    box.innerHTML='<div class="station-qhead"><h2>'+esc(d.queue)+'</h2><span class="station-qcount">'+rows.length+'</span></div>'+
      (source?'<p class="station-source">'+esc(source)+'</p>':'')+
      (rows.length?'<ul class="station-queue">'+rows.slice(0,5).map(([id,label,status])=>'<li><div><b>'+esc(id)+'</b><small>'+esc(label)+'</small></div><span>'+esc(status)+'</span></li>').join('')+'</ul>':'<p class="station-empty">'+esc(d.empty)+'</p>')+
      (rows.length>5?'<p class="station-source">Showing the first 5 of '+rows.length+' sample records.</p>':'');
  }
  async function packageLookup(root){
    let state;
    try{state=(await scope.caseStore.read()).state;}catch{root.textContent='Sign in to the hosted research workspace to look up saved case records.';return;}
    const eligible=state.lots.filter(l=>(l.channel||'Medical')==='Medical' && l.status==='Released' && l.certificateVersion);
    if(!eligible.length){root.textContent='No released medical package is available for verification.';return;}
    root.innerHTML='<section class="station-actions"><h2>Medical package lookup</h2><label class="bench-field"><span>Released lot</span><select>'+eligible.map(l=>'<option value="'+esc(l.id)+'">'+esc(l.id+' · '+scope.benchModel.catalog.products[l.form].name)+'</option>').join('')+'</select></label><div class="station-package" aria-live="polite"></div></section>';
    const select=root.querySelector('select'),pane=root.querySelector('.station-package');
    function lookup(){
      const lot=eligible.find(l=>l.id===select.value),coa=state.trials.find(x=>x.id===lot.coa),pack=lot.packageHistory?.at(-1);
      const links=[['Certificate',lot.coa],['Laboratory',coa?.lab||'Unavailable'],['Package decision',pack?.pass?'Verified':'Review required'],['Dose on record',lot.dose+' mg THC per unit'],['Package contents',lot.pack+' units'],['Dose calculation',+(lot.pack*lot.dose).toFixed(4)+' mg THC per package']];
      pane.innerHTML='<dl>'+links.map(([key,val])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(val)+'</dd></div>').join('')+'</dl><p class="station-source">Read-only verification. The original release decision remains with its authorized reviewer.</p>';
    }
    select.addEventListener('change',lookup);lookup();
  }
  async function render(main,role,task){
    if(role==='public'){location.hash='#overview';return;}
    const d=Object.hasOwn(cases,role)?cases[role]:null;
    if(!d){main.innerHTML='<p class="station-empty">Choose a role to open its workspace.</p>';return;}
    const selected=task ? d.actions.find(a=>a.key===task) : undefined;
    if(selected){
      main.innerHTML='<section class="station-view station-task"><a class="station-back" href="'+url(role)+'">← '+esc(d.title)+'</a><div class="station-context">'+icon(role)+' Fictional casework</div><h1>'+esc(selected.title)+'</h1><div class="station-form"></div></section>';
      const area=main.querySelector('.station-form');if(role==='retailer'&&task==='package')await packageLookup(area);else await scope.bench.render(area,selected.tab,[selected.action]);return;
    }
    const first=d.actions[0],steps=d.steps.map((s,i)=>'<li><span>'+String(i+1).padStart(2,'0')+'</span>'+esc(s)+'</li>').join('');
    main.innerHTML='<div class="station-view" data-role="'+role+'"><section class="station-hero"><div class="station-headcopy"><div class="station-context">'+icon(role)+' Role workspace</div><h1>'+esc(d.title)+'</h1><p>'+esc(d.desc)+'</p><a class="station-primary" href="'+esc(taskLink(role,first))+'">'+esc(first.title)+icon('arrow')+'</a></div><div class="station-feature"><span class="station-feature-icon">'+icon(role)+'</span><strong>'+esc(d.metric[0])+'</strong><span>'+esc(d.metric[1])+'</span></div></section>'+
      '<div class="station-route"><ol aria-label="Typical workflow">'+steps+'</ol></div>'+
      '<div class="station-grid"><section class="station-actions"><h2>Workspace actions</h2><div class="station-action-list">'+d.actions.map(a=>actionCard(role,a)).join('')+'</div></section><div class="station-secondary"><section class="station-queue-box" aria-live="polite" aria-busy="true"><h2>'+esc(d.queue)+'</h2><p class="station-source">Loading sample records…</p></section><section class="station-rules"><h2>At a glance</h2><dl>'+d.rules.map(([val,detail])=>'<div><dt>'+esc(detail)+'</dt><dd>'+esc(val)+'</dd></div>').join('')+'</dl></section></div></div>'+
      '<p class="station-disclosure">Role selection changes the research view. Case actions use fictional records and do not grant a state credential.</p></div>';
    const box=main.querySelector('.station-queue-box');
    if(role==='clinician'){
      box.innerHTML='<h2>Before a chart review</h2><ul class="station-check"><li>Confirm the assigned patient and current order.</li><li>Review documented consent and ongoing care.</li><li>Verify metered dose, route and remaining supply.</li></ul>';
    } else {
      try{const record=await scope.caseStore.read();if(!box.isConnected)return;renderQueue(box,role,queueRows(role,record.state));}
      catch(err){if(!box.isConnected)return;renderQueue(box,role,queueRows(role,scope.benchModel.initial()),'Illustrative opening records. Sign in to the research site to load saved cases.');}
    }
    box.setAttribute('aria-busy','false');
  }
  scope.roleDesk={mountPicker,render,startRole,labels};
})(globalThis);
