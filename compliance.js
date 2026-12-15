(function(scope){
  'use strict';
  const desks={
    patient:['My patient license','Apply, update your details or request renewal. Your physician sets the treatment schedule.'],
    caregiver:['Caregiver access','Check your linked authorization before collecting a patient’s prescribed product.'],
    clinician:['My clinical panel','Review assigned patient records, document follow-up and check the current order.'],
    manufacturer:['Commercial kitchen','Receive a producer shipment, reconcile its contents and link the finished batch to the source manifest.'],
    producer:['Production & custody','Register a lot and follow its independent test and release decision.'],
    lab:['Independent laboratory','Apply for a laboratory license, receive assigned samples and record test findings.'],
    retailer:['Dispensing counter','Verify the patient, prescriber, order, product and remaining quantity at handoff.'],
    courier:['Delivery manifest','Check the chain of custody and document delivery to the authorized recipient.'],
    personal:['Personal production permit','Apply for a residential permit and maintain the licensed household inventory.'],
    regulator:['Regulatory casework','Review applications, releases, recalls, audit assignments and enforcement decisions.'],
    cpa:['Independent audit','Run the assigned procedures against the dispensing evidence and report exceptions.'],
    board:['Board member credential','Review the appointment record. The medical and sustainability boards maintain separate dockets.'],
    applicant:['License application','Select the credential for your activity and submit its supporting references.']
  };
  const labels={inputs:'Source lots',manifests:'Transfer manifests',licenses:'Credentials & applications',orders:'Treatment orders',reviews:'Clinical reviews',assignments:'Assignments',lots:'Product lots',sales:'Handoffs',incidents:'Safety reports',findings:'Audit findings',enforcements:'Enforcement decisions',households:'Household inventory',events:'Activity history'};
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
  function el(tag,txt,cls){const node=document.createElement(tag);if(txt!==undefined&&txt!==null)node.textContent=String(txt);if(cls)node.className=cls;return node;}
  function link(label,url,cls=''){const a=el('a',label,cls);a.href=url;return a;}
  const nice=k=>k.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase());
  const local=()=>true;
  const login=role=>'https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/signin-with-chatgpt?returnTo='+encodeURIComponent('/#compliance/'+role);
  const key='gina-compliance-review-v3';
  async function service(role,profile,body){
    if(local()){
      const job=()=>{
        const engine=scope.complianceEngine,now=new Date().toISOString(),rev=scope.policyRelease.revision;
        const actor={role,id:'demo-'+role+(profile==='new'?'-new':''),org:'TX-DEMO-'+(role+(profile==='new'?'-new':'')).toUpperCase()};
        const record=JSON.parse(localStorage.getItem(key)||'null')||{version:0,state:engine.sample(now),receipts:{}};
        if(body&&!Object.hasOwn(record.receipts,body.operation)){
          if(body.version!==record.version||body.revision!==rev)throw Error('Another tab changed this case. Reload its records.');
          record.state=engine.apply(record.state,actor,body.command,now);
          record.receipts[body.operation]=true;record.version++;
        }
        localStorage.setItem(key,JSON.stringify(record));
        const view=engine.view(record.state,actor,now);
        return {actor,view,actions:engine.actions(actor,view),version:record.version,mode:'local',revision:rev};
      };
      return navigator.locks?.request?navigator.locks.request(key,job):job();
    }
    const r=await fetch('/api/compliance?role='+encodeURIComponent(role)+'&profile='+profile,{credentials:'same-origin',cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    let value;try{value=await r.json();}catch{throw Error('The private service is unavailable. Refresh to try again.');}
    if(!r.ok)throw Object.assign(Error(value.error||'The record could not be saved.'),{status:r.status});
    return value;
  }
  function rateCard(role){
    const fee=scope.credentialFeeSchedule[role];const card=el('aside',null,'ops-rate');
    card.append(el('span',fee?'PROPOSED ISSUE FEE':'PROGRAM ACCESS'),el('strong',fee?money(fee.initial):'Personal account'),el('small',fee?money(fee.renewal)+' renewal · '+fee.term:'Select a credential to see its fee.'),link('All license fees →','#license-fees'));return card;
  }
  function feeTable(root){
    const wrap=el('section',null,'ops-work'),intro=el('header',null,'page-intro');
    intro.append(el('div','Licensing · proposed opening schedule','eyebrow'),el('h1','License fees'),el('p','Find the issue fee, renewal fee and term for each program credential. Fees would take effect following enactment and adoption of implementing rules.'));
    const box=el('div',null,'ops-tablewrap'),table=el('table'),head=table.createTHead().insertRow();
    for(const h of ['Credential','Initial','Renewal','Term or condition'])head.append(el('th',h));
    const body=table.createTBody();
    for(const f of Object.values(scope.credentialFeeSchedule)){const row=body.insertRow();for(const v of [f.label,money(f.initial),money(f.renewal),f.term])row.append(el('td',v));}
    box.append(table);wrap.append(intro,box,el('p','Personal-production hardship waivers are available under the proposed schedule. Professional board fees remain separate. The outdoor endorsement requires separate activation. Revenue scenarios do not change the adopted fees.','ops-note'),link('Open the regulator’s annual revenue planner →','#revenue','btn'),link('Read the licensing and fee provisions →','#law/1.1.5','btn'));root.replaceChildren(wrap);
  }
  function records(view,role){
    const box=el('section',null,'ops-records');box.append(el('h2',role==='clinician'?'My assigned records':'Workspace records'));
    const preferred=({clinician:['orders','reviews','licenses'],manufacturer:['manifests','lots','licenses'],producer:['inputs','manifests','lots'],courier:['manifests','sales'],retailer:['manifests','lots','sales']})[role]||['licenses','lots','orders'];const keys=[...new Set([...preferred,...Object.keys(labels)])].filter(k=>view[k]?.length);
    if(!keys.length)box.append(el('p','Your submitted records will appear here.','ops-note'));
    for(const k of keys){
      const det=el('details'),sum=el('summary',labels[k]+'  ·  '+view[k].length);det.append(sum);det.open=k===keys[0];
      for(const item of [...view[k]].reverse()){
        const row=el('details',null,'ops-entry');
        const primary=item.id||item.ref||item.patientLicense||item.type||'Record';
        const subtitle=[item.class,item.status,item.form,item.label].filter(v=>typeof v==='string').join(' · ');
        row.append(el('summary',primary+(subtitle?'   '+subtitle:'')));
        const dl=el('dl');
        function add(obj,prefix=''){for(const [key,value] of Object.entries(obj)){if(value==null||value===''||key==='id'||key==='orgs')continue;if(typeof value==='object'){add(value,prefix+nice(key)+' / ');continue;}dl.append(el('dt',prefix+nice(key)),el('dd',key==='fee'?money(value):value===true?'Yes':value===false?'No':value));}}
        add(item);row.append(dl);det.append(row);
      }box.append(det);
    }return box;
  }
  function renderForm(area,action,data,save){
    const form=el('form',null,'ops-form');form.append(el('h3',action.label),el('p',action.description));
    for(const field of action.fields){
      const label=el('label',field.label),input=el(field.type==='select'?'select':'input');
      if(field.type==='select'){
        input.append(new Option('Choose an option',''));for(const op of field.options||[])input.append(new Option(op.label,op.value));
        if(field.required&&field.options?.length===1)input.value=field.options[0].value;
      }else input.type=field.type;
      input.name=field.name;input.required=!!field.required;
      for(const k of ['min','max','step','placeholder','maxLength'])if(field[k]!=null)input[k]=field[k];
      if(input.type==='text'){input.maxLength=160;input.autocomplete='off';}
      if(field.type==='checkbox'){label.className='ops-check';label.prepend(input);}else label.append(input);form.append(label);
    }
    if(['receiveManifest','dispatchManifest'].includes(action.type)){
      const pick=form.elements.namedItem('manifest'),expected=el('div',null,'ops-expect');
      expected.setAttribute('aria-live','polite');
      const show=()=>{const m=data.view.manifests?.find(row=>row.id===pick?.value);expected.replaceChildren();expected.hidden=!m;if(m)expected.append(el('strong','Declared on manifest '+m.manifestRef),el('p',m.fromSite+' → '+m.toSite),el('p','Expected '+m.quantity+' '+m.basis+' · Seal '+m.sealRef));};
      pick?.addEventListener('change',show);show();if(pick)pick.closest('label').after(expected);
    }
    const missing=action.fields.filter(f=>f.required&&f.type==='select'&&!f.options?.length);
    const hints={
      receiveManifest:'A courier must dispatch a prepared manifest to this licensed site before it can be received.',
      manufactureBatch:'A received input manifest with available material and the required licensed trading partners is needed to record a batch.',
      createInputManifest:'A cleared source lot and active kitchen and courier licenses are required before a shipment can be prepared.',
      createFinishedManifest:'An independently tested and released finished batch is required for an outbound manifest.',
      dispatchManifest:'A sender must prepare a manifest assigned to your courier license before dispatch.'
    };
    if(missing.length){
      const note=el('p',hints[action.type]||'No eligible record is available for '+missing.map(f=>f.label.toLowerCase()).join(', ')+'.','ops-pending');form.insertBefore(note,form.children[2]||null);
    }
    const refs=el('div',null,'ops-links');for(const s of action.sections||[])refs.append(link('§ '+s,'#law/'+s));
    const submit=el('button',action.type==='applyLicense'?'Submit application':action.label,'ops-submit');submit.type='submit';submit.disabled=missing.length>0;const message=el('p');message.setAttribute('role','alert');
    form.append(refs,submit,message);let receipt,values;
    form.onsubmit=async e=>{e.preventDefault();const command={type:action.type};
      for(const f of action.fields){const i=form.elements.namedItem(f.name);if(f.type==='checkbox')command[f.name]=i.checked;else if(i.value!=='') command[f.name]=f.type==='number'?Number(i.value):i.value;}
      const text=JSON.stringify(command);if(text!==values){values=text;receipt=crypto.randomUUID();}
      submit.disabled=true;message.textContent='Saving…';
      try{await save({version:data.version,revision:data.revision,command,operation:receipt});}catch(err){message.textContent=err.message;submit.disabled=false;}
    };area.replaceChildren(form);
  }
  async function render(root,requested,requestedAction){
    const role=Object.hasOwn(desks,requested)?requested:'patient';
    let profile='existing';try{profile=sessionStorage.getItem('gina-profile-'+role)||profile;}catch{}
    if(requestedAction==='applyLicense'&&!['regulator','board'].includes(role)){profile='new';try{sessionStorage.setItem('gina-profile-'+role,profile);}catch{}}
    const wrap=el('section',null,'ops-work');root.replaceChildren(wrap);
    async function refresh(notification='',incoming){
      const header=el('div',null,'ops-banner'),text=el('div');text.append(el('small','PROPOSED PROGRAM   /   ROLE WORKSPACE'),el('h1',desks[role][0]),el('p',desks[role][1]));header.append(text,rateCard(role));wrap.replaceChildren(header);
      const controls=el('div',null,'ops-controls');wrap.append(controls);
      let data;
      try{data=incoming||await service(role,profile);}catch(e){const p=el('p',e.message,'ops-note');controls.append(p,link('Sign in to this role',login(role),'btn primary'));return;}
      if(!root.contains(wrap))return;
      const context=el('div',null,'ops-context');context.append(el('b',data.mode==='local'?'Fictional records on this device':data.mode==='review'?'Signed-in private review':'Assigned account'),el('span',data.actor.id+' · '+data.revision));controls.append(context);
      if(data.mode!=='assigned'&&!['regulator','board'].includes(role)){
        const label=el('label','Review as '),sel=el('select');sel.setAttribute('aria-label','Review profile');sel.append(new Option('Existing participant','existing'),new Option('New applicant','new'));sel.value=profile;sel.onchange=()=>{profile=sel.value;requestedAction=null;sessionStorage.setItem('gina-profile-'+role,profile);refresh();};label.append(sel);controls.append(label);
      }
      if(notification){const n=el('p',notification,'ops-saved');n.setAttribute('role','status');wrap.append(n);}
      const links=el('nav',null,'ops-links');links.setAttribute('aria-label','Related work');
      for(const [title,href] of [['Report an adverse event','#safety'],['Children & pets','#family'],...(['manufacturer','producer','courier','retailer','lab','regulator'].includes(role)?[['Plant-to-sale guide','#trace/'+({manufacturer:'receive',producer:'grow',courier:'ship',retailer:'sell',lab:'test',regulator:'test'})[role]]]:[]),...(role==='regulator'?[['Fees & revenue','#revenue'],['IRB review','#research/review'],['Medical board','#board/review'],['Sustainability board','#sustainability/review']]:role==='clinician'?[['Physician CME','#cme']]:role==='board'?[['Medical board','#board/review'],['Sustainability board','#sustainability/review']]:[])])links.append(link(title,href));
      wrap.append(links);
      const columns=el('div',null,'ops-columns'),actions=el('section',null,'ops-actions'),active=el('div');actions.append(el('h2','Available actions'));
      const select=el('select');select.setAttribute('aria-label','Select an action');
      for(const a of data.actions)select.append(new Option(a.label,a.type));
      const preferred=requestedAction||(profile==='new'?'applyLicense':({patient:'updatePatient',clinician:'reviewChart',lab:'recordTest',regulator:'decideLicense',personal:'countHousehold',producer:'registerLot',retailer:'handoff',courier:'dispatchManifest',manufacturer:'receiveManifest',cpa:'auditSales'})[role]);
      if(data.actions.some(a=>a.type===preferred))select.value=preferred;
      if(data.actions.length){const caption=el('label','Choose an action');caption.className='ops-action-label';select.id='workspace-action';caption.htmlFor=select.id;actions.append(caption,select,active);select.onchange=()=>renderForm(active,data.actions.find(a=>a.type===select.value),data,async body=>{const result=await service(role,profile,body);const last=result.view.events?.at(-1);await refresh(last?'Saved · '+last.label+' · '+last.target:'Saved to the activity history.',result);});select.onchange();}
      columns.append(actions,records(data.view,role));wrap.append(columns);
    }
    await refresh();
  }
  scope.complianceUI={render,feeTable};
})(globalThis);
