(function(scope){
  'use strict';
  const options={
    reporter:['Patient','Parent, guardian or caregiver','Clinician','Commercial licensee or worker','Member of the public'],
    lot:['Unknown lot','LOT-215 · metered oral solution','LOT-216 · metered flower','LOT-217 · continuity compound'],
    route:['Unknown','Oral','Pulmonary device','Topical','Other prescribed route','Unintended exposure'],
    symptom:['Dizziness or drowsiness','Nausea or vomiting','Anxiety or confusion','Breathing difficulty','Seizure','Other reported symptom','Product problem without reported injury','Suspected accidental child ingestion, with or without symptoms','Unknown'],
    age:['Unknown','Child (under 12)','Adolescent (12–17)','Adult (18–64)','Older adult (65+)'],
    packagingFactor:['Unknown','No package or dosing factor reported','Closure or seal failed','Package left open or accessible','Product resembled candy or a familiar food','Dose, device or label confusion','Other suspected packaging factor'],
    dose:['Unknown','4 mg THC sample unit','5 mg THC sample unit','5 mg THC and 50 mg CBD sample unit','10 mg THC sample unit','Other or uncertain amount'],
    concurrent:['Unknown','None reported','Another prescribed medicine','Alcohol or another substance','Multiple possible exposures'],
    action:['Unknown','Emergency services contacted','Poison Center contacted','Clinician notified','Affected stock isolated','No action yet reported'],
    onset:['Unknown','Within one hour','1–6 hours','6–24 hours','More than 24 hours'],
    severity:['Unknown','Mild','Moderate','Severe'],
    serious:['No serious outcome reported','Outcome uncertain','Death','Life-threatening event','Inpatient admission or prolonged hospitalization','Persistent or significant disability','Congenital anomaly','Other medically important intervention'],
    outcome:['Unknown','Symptoms ongoing','Recovering','Recovered','Lasting effects','Death'],
    urgency:['No current emergency reported','Emergency now','Unknown'],
    hazard:['No credible lot hazard reported','Possible hazard under review','Credible hazardous lot or cluster'],
    contact:['No follow-up contact permission','Allow follow-up in fictional workspace'],
    referral:['Product safety / DPS','Recall evaluation / DPS','FDA reporting assessment','Poison center or clinical consultation'],
    disposition:['Corrective action verified','Review completed, monitoring continues','Unable to establish association','Patient follow-up unavailable','Product warning issued and containment documented'],
    follow:['Interim seven-day update','Material new information','Correction to earlier information'],
    priority:['Routine clinical review','Serious clinical review','Immediate on-call review']
  };
  const serious=x=>options.serious.indexOf(x)>=2;
  const receipt=id=>/^AE-[0-9]{4}$/.test(id);
  function pick(k,v){if(!options[k].includes(v))throw Error('Choose a listed value for '+k+'.');return v;}
  function instant(v,now,optional){
    if(optional&&v==='')return '';
    if(typeof v!=='string'||!/^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}Z$/.test(v))throw Error('Enter a valid UTC date and time.');
    const stamp=Date.parse(v);
    if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,16)!==v.slice(0,16)||stamp>Date.parse(now)+300000)throw Error('A date is invalid or in the future.');
    return v;
  }
  function requiredPriority(c){
    if(c.urgency==='Emergency now'||c.hazard==='Credible hazardous lot or cluster'||['Death','Life-threatening event'].includes(c.serious)||c.outcome==='Death')return 2;
    return serious(c.serious)?1:0;
  }
  function validOutcome(c){
    if(c.outcome==='Death'&&c.serious!=='Death'||c.serious==='Death'&&c.outcome!=='Death')throw Error('Record death consistently in both the seriousness and outcome fields.');
  }
  function parse(raw,now){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Choose a supported safety action.');
    const kind=raw.kind;
    const schema={
      report:['reporter','lot','route','symptom','age','packagingFactor','dose','concurrent','action','onset','severity','serious','outcome','urgency','hazard','contact','eventAt','awareAt'],
      follow:['id','follow','serious','outcome','urgency','hazard'],triage:['id','priority'],hold:['id'],refer:['id','referral'],resolve:['id','referral','disposition'],close:['id','disposition','supervisor']
    };
    if(!Object.hasOwn(schema,kind))throw Error('Unknown safety action.');
    if(Object.keys(raw).some(k=>k!=='kind'&&!schema[kind].includes(k)))throw Error('Use only the listed fictional case fields.');
    const c={kind};
    for(const k of schema[kind]){
      if(k==='id'){if(typeof raw.id!=='string'||!receipt(raw.id))throw Error('Choose a valid sample receipt.');c.id=raw.id;}
      else if(k==='awareAt'||k==='eventAt')c[k]=instant(raw[k],now,k==='eventAt');
      else if(k==='supervisor'){if(typeof raw[k]!=='boolean')throw Error('Choose a supervision status.');c[k]=raw[k];}
      else if(k==='packagingFactor'&&raw[k]===undefined)continue;
      else if(['age','dose','concurrent','action'].includes(k)&&raw[k]===undefined)c[k]='Unknown';
      else c[k]=pick(k,raw[k]);
    }
    if(kind==='report'&&c.eventAt&&c.eventAt>c.awareAt)throw Error('Awareness cannot precede the recorded event.');
    if(kind==='report'||kind==='follow')validOutcome(c);
    return c;
  }
  const initial=()=>({version:0,cases:[],operations:[]});
  function fingerprint(c){return JSON.stringify(c);}
  function apply(prior,payload,now){
    if(!payload||!Number.isSafeInteger(payload.version)||payload.version<0||typeof payload.operation!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.operation))throw Error('A valid revision and save identifier are required.');
    const c=parse(payload.command,now),key=fingerprint(c),previous=prior.operations.find(x=>x.id===payload.operation);
    if(previous){if(previous.key!==key)throw Object.assign(Error('Save identifier already used for another action.'),{status:409});return {record:prior,id:previous.caseId};}
    if(payload.version!==prior.version)throw Object.assign(Error('A newer case revision exists. Refresh the case and review it before saving again.'),{status:409});
    if(prior.version>=1200)throw Error('The fictional case workspace has reached its event limit.');
    const records=prior.cases.slice();let row,message;
    if(c.kind==='report'){
      if(records.length>=100)throw Error('This workspace has reached 100 sample receipts.');
      const {kind,...values}=c;
      row={...values,original:{...values},id:'AE-'+String(records.length+1).padStart(4,'0'),received:now,phase:'Received',priority:options.priority[requiredPriority(c)],held:false,referrals:[],events:[]};
      message='Report received. '+row.priority+' assigned by intake.';
      if(c.hazard==='Credible hazardous lot or cluster'){
        row.referrals.push({to:options.referral[0],phase:'Requested',when:now});
        message+=' Product-safety referral opened. The two-hour notice obligation runs from awareness of the hazard.';
      }
      records.push(row);
    }else{
      const idx=records.findIndex(x=>x.id===c.id);if(idx<0)throw Error('Receipt does not exist in this workspace.');
      row=structuredClone(records[idx]);records[idx]=row;
      if(row.phase==='Closed'&&c.kind!=='follow')throw Error('Submit material new information to reopen this case.');
      switch(c.kind){
        case 'follow': {
          if(row.phase==='Closed'&&c.follow!=='Material new information')throw Error('Select material new information to reopen a closed case.');
          const priorPhase=row.phase;Object.assign(row,{outcome:c.outcome,serious:c.serious,urgency:c.urgency,hazard:c.hazard});
          const needed=requiredPriority(row);
          if(needed>options.priority.indexOf(row.priority))row.priority=options.priority[needed];
          if(priorPhase==='Closed'||row.priority===options.priority[2])row.phase='Needs triage';
          if(row.hazard==='Credible hazardous lot or cluster'&&!row.referrals.some(x=>x.to===options.referral[0]&&x.phase==='Requested'))row.referrals.push({to:options.referral[0],phase:'Requested',when:now});
          message=c.follow+'. Outcome: '+c.outcome+'. Seriousness: '+c.serious+'.';break;
        }
        case 'triage':
          if(options.priority.indexOf(c.priority)<requiredPriority(row))throw Error('This case meets the criteria for a higher triage priority.');
          row.priority=c.priority;row.phase='In review';message='DSHS review assigned · '+c.priority+'.';break;
        case 'hold':
          if(row.lot==='Unknown lot')throw Error('An identified lot is required for a lot hold. Refer an unknown lot for investigation.');
          if(row.held)throw Error('This case already has a lot hold recorded.');
          row.held=true;
          if(!row.referrals.some(x=>x.to===options.referral[0]&&x.phase==='Requested'))row.referrals.push({to:options.referral[0],phase:'Requested',when:now});
          message='Simulated lot hold recorded. Product-safety disposition required.';break;
        case 'refer':
          if(row.referrals.some(x=>x.to===c.referral&&x.phase==='Requested'))throw Error('That referral is already open.');
          row.referrals.push({to:c.referral,phase:'Requested',when:now});message='Referral requested · '+c.referral+'.';break;
        case 'resolve': {
          const ref=row.referrals.find(x=>x.to===c.referral&&x.phase==='Requested');if(!ref)throw Error('Choose an outstanding referral.');
          if(c.referral===options.referral[0]&&row.hazard==='Credible hazardous lot or cluster'&&row.lot!=='Unknown lot'&&!row.held)throw Error('Record containment of the known hazardous lot before resolving its product-safety referral.');
          Object.assign(ref,{phase:'Acknowledged and resolved',disposition:c.disposition,closedAt:now});
          message='Receiving service acknowledged referral and recorded disposition · '+c.referral+' · '+c.disposition+'.';break;
        }
        case 'close':
          if(row.phase!=='In review')throw Error('Complete DSHS triage before closing the case.');
          if(row.referrals.some(x=>x.phase==='Requested'))throw Error('Record a disposition for every outstanding referral before closure.');
          if((row.supervisionRequired||row.serious==='Death'||row.hazard==='Credible hazardous lot or cluster')&&!c.supervisor)throw Error('A documented supervisor check is required for a death or credible hazard/cluster.');
          row.phase='Closed';message='Case closed · '+c.disposition+(c.supervisor?' · Supervisor checked.':'.');break;
      }
    }
    row.supervisionRequired=Boolean(row.supervisionRequired||row.serious==='Death'||row.hazard==='Credible hazardous lot or cluster');
    const version=prior.version+1;
    row.events.push({at:now,kind:c.kind,message,phase:row.phase,...(c.kind==='follow'?{update:{serious:c.serious,outcome:c.outcome,urgency:c.urgency,hazard:c.hazard}}:{})});
    const record={version,cases:records,operations:[...prior.operations,{id:payload.operation,key,caseId:row.id}]};
    return {record,id:row.id};
  }
  scope.safetyModel={options,initial,apply,requiredPriority};
  if(typeof document==='undefined')return;

  const offline=true;
  const storage='tx-safety-practice-v1';let guestRecord=initial();
  async function client(mode,payload){
    if(mode==='guest'||mode==='offline'){
      function run(){
        let old;
        if(mode==='guest')old=guestRecord;else old=JSON.parse(localStorage.getItem(storage)||'null')||initial();
        if(!payload)return {record:old};
        const result=apply(old,payload,new Date().toISOString());
        if(mode==='guest')guestRecord=result.record;else localStorage.setItem(storage,JSON.stringify(result.record));
        return result;
      }
      return payload&&mode==='offline'&&navigator.locks?.request?navigator.locks.request(storage,run):run();
    }
    const resp=await fetch('/api/safety',{method:payload?'POST':'GET',cache:'no-store',credentials:'same-origin',...(payload?{headers:{'content-type':'application/json'},body:JSON.stringify(payload)}:{})});
    let data;try{data=await resp.json();}catch{throw Error('The private safety service is unavailable.');}
    if(!resp.ok)throw Object.assign(Error(data.error||'The service rejected that action.'),{status:resp.status});
    return data;
  }
  function el(t,c,s){const n=document.createElement(t);if(c)n.className=c;if(s!==undefined)n.textContent=s;return n;}
  function anchor(s,h,c){const n=el('a',c,s);n.href=h;return n;}
  function button(s,c='ae-btn'){const n=el('button',c,s);n.type='button';return n;}
  function field(s,control){const n=el('label','ae-field');n.append(el('span','',s),control);return n;}
  function selection(vals,defaultValue){const n=el('select');vals.forEach(v=>n.append(new Option(v,v)));if(defaultValue!==undefined)n.value=defaultValue;return n;}
  function choice(key,def){const n=selection(options[key],def);n.name=key;return n;}
  function outcomes(){const n=choice('serious');n.value='Outcome uncertain';return n;}
  function formValues(form){return Object.fromEntries(new FormData(form).entries());}
  function notice(){
    const n=el('aside','ae-alert');n.setAttribute('aria-label','Real emergency assistance');
    n.append(el('strong','','For an actual emergency, call 911 now.'),el('p','','For suspected poisoning or possible child ingestion, call Texas Poison Help immediately, even if no symptoms have appeared. This demonstration cannot contact an emergency service or file a real report.'));
    const a=el('div','ae-links');a.append(anchor('Call 911','tel:911'),anchor('Poison Help · 1-800-222-1222','tel:18002221222'),anchor('Texas Poison Center Network','https://poisoncontrol.org/'),anchor('Report to FDA MedWatch','https://www.fda.gov/safety/medwatch-fda-safety-information-and-adverse-event-reporting-program/reporting-serious-problems-fda'));n.append(a);return n;
  }
  function clock(){
    const now=new Date();return now.toISOString().slice(0,16);
  }
  async function render(root,tab='report'){
    const section=el('section','ae-shell');
    const title=tab==='review'?'Safety review desk':'Report an adverse event';
    section.append(el('p','ae-eyebrow','Product safety'),el('h1','ae-title',title),el('p','ae-intro','Practice reporting a suspected reaction, exposure or product problem. Choose fictional examples only. Each receipt stays in this demonstration.'));
    section.append(notice());
    const tabs=el('nav','ae-links ae-tabs');tabs.setAttribute('aria-label','Safety workspace');
    tabs.append(anchor('Report or follow up','#safety/report'),anchor('Review reports','#safety/review'));section.append(tabs);
    const headline=el('p','ae-note'),content=el('div','ae-content'),status=el('p','ae-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    section.append(headline,content,status);root.replaceChildren(section);
    let mode=offline?'offline':'host',record,chosen=null,busy=false;
    try{
      const data=await client(mode);record=data.record;
    }catch(e){
      if(!root.contains(section))return;
      if(e.status===401){mode='guest';record=guestRecord;}
      else{status.textContent='The private safety service could not be loaded. Official help is available above.';return;}
    }
    if(!root.contains(section))return;
    headline.textContent=mode==='guest'?'Anonymous practice session. Reports are stored in this page’s memory and clear on reload.':mode==='offline'?'Offline practice. Fictional records stay in this browser.':'Signed-in practice. Fictional records are private to this account.';
    if(mode==='guest')headline.append(document.createTextNode(' '),anchor('Sign in to save private sample cases','https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/signin-with-chatgpt?returnTo=%2F%23safety%2F'+(tab==='review'?'review':'report')));
    let pending=null;
    async function submit(command){
      if(busy)return;
      busy=true;content.inert=true;status.textContent='Recording fictional case action…';
      try {
        const bodyKey=JSON.stringify(command);
        if(!pending||pending.key!==bodyKey)pending={key:bodyKey,payload:{version:record.version,operation:crypto.randomUUID(),command}};
        const result=await client(mode,pending.payload);record=result.record;chosen=result.id;pending=null;draw();content.inert=false;
        status.textContent='Recorded under '+chosen+' · '+record.cases.find(c=>c.id===chosen).phase+'.';
        const target=content.querySelector('.ae-receipt');if(target){target.tabIndex=-1;target.focus();}
      }catch(e){status.textContent=e.message;status.tabIndex=-1;status.focus();if(e.status===409){pending=null;const fresh=button('Refresh case');fresh.onclick=async()=>{try{record=(await client(mode)).record;draw();status.textContent='Latest case revision loaded.';}catch{status.textContent='Refresh failed. Try reopening the safety desk.';}};status.append(document.createTextNode(' '),fresh);}}
      finally{busy=false;content.inert=false;}
    }
    function intake(){
      const form=el('form','ae-panel');form.append(el('h2','','Fictional report'));
      const inputs=el('div','ae-grid');
      const at=el('input');at.type='datetime-local';at.name='eventAt';at.max=clock();
      const awareness=el('input');awareness.type='datetime-local';awareness.name='awareAt';awareness.required=true;awareness.value=clock();awareness.max=clock();
      inputs.append(field('Reporting as',choice('reporter')),field('Fictional product and lot',choice('lot')),field('Exposure route',choice('route')),field('Symptom or problem',choice('symptom')),field('Age band (if known)',choice('age')),field('Packaging or dosing factor',choice('packagingFactor')),field('Reported sample dose',choice('dose')),field('Other possible exposures',choice('concurrent')),field('Action already taken',choice('action')),field('Time to onset',choice('onset')),field('Symptom intensity',choice('severity')),field('Serious outcome criteria',outcomes()),field('Current outcome',choice('outcome')),field('Current urgency',choice('urgency')),field('Product hazard signal',choice('hazard')),field('Event date and time (UTC, if known)',at),field('When reporter learned of event (UTC)',awareness),field('Permission for follow-up',choice('contact')));
      const go=button('Submit fictional report','ae-primary');go.type='submit';
      form.append(inputs,go);form.onsubmit=e=>{e.preventDefault();const values=formValues(form);values.eventAt=values.eventAt?values.eventAt+'Z':'';values.awareAt+='Z';submit({kind:'report',...values});};return form;
    }
    function follow(row){
      const f=el('form','ae-panel'),g=el('div','ae-grid');f.append(el('h3','','Add a reporter update'));
      g.append(field('Update type',choice('follow')),field('Seriousness now',choice('serious',row.serious)),field('Outcome now',choice('outcome',row.outcome)),field('Urgency now',choice('urgency',row.urgency)),field('Hazard now',choice('hazard',row.hazard)));
      const s=button('Record fictional follow-up');s.type='submit';f.append(g,s);f.onsubmit=e=>{e.preventDefault();submit({kind:'follow',id:row.id,...formValues(f)});};return f;
    }
    function review(row){
      const p=el('section','ae-panel'),g=el('div','ae-grid');p.append(el('h3','','Regulator actions'),el('p','ae-note','Actions update this fictional case. Use the oversight desk to practice separate inventory or recall actions.'));
      function operation(label,input,text,make){const group=el('div','ae-op');if(input)group.append(field(label,input));const b=button(text);b.onclick=()=>submit({id:row.id,...make()});group.append(b);g.append(group);}
      const priority=choice('priority',row.priority);
      operation('Clinical triage',priority,'Record DSHS triage',()=>({kind:'triage',priority:priority.value}));
      if(!row.held && row.lot!=='Unknown lot')operation('',null,'Record a lot hold',()=>({kind:'hold'}));
      const target=choice('referral');operation('Assessment destination',target,'Open referral',()=>({kind:'refer',referral:target.value}));
      const open=row.referrals.filter(r=>r.phase==='Requested');
      if(open.length){const group=el('div','ae-op'),ref=selection(open.map(x=>x.to)),disp=choice('disposition'),btn=button('Record acknowledgment and disposition');btn.onclick=()=>submit({kind:'resolve',id:row.id,referral:ref.value,disposition:disp.value});group.append(field('Open referral',ref),field('Disposition',disp),btn);g.append(group);}
      const group=el('div','ae-op'),disp=choice('disposition'),sup=el('input');sup.type='checkbox';const approve=el('label','ae-check');approve.append(sup,document.createTextNode('Supervisor review documented'));
      const close=button('Close fictional case');close.onclick=()=>submit({kind:'close',id:row.id,disposition:disp.value,supervisor:sup.checked});group.append(field('Case disposition',disp),approve,close);g.append(group);
      p.append(g);return p;
    }
    function draw(){
      content.replaceChildren();
      if(tab!=='review')content.append(intake());
      const panel=el('section','ae-case');
      panel.append(el('h2','',tab==='review'?'Private sample queue':'Receipts and follow-up'));
      if(!record.cases.length){panel.append(el('p','','No fictional reports in this workspace.'),anchor('Open reporting form','#safety/report'));content.append(panel);return;}
      if(!record.cases.some(x=>x.id===chosen))chosen=record.cases.at(-1).id;
      const selector=el('select');[...record.cases].reverse().forEach(x=>selector.append(new Option(x.id+' · '+x.phase+' · '+x.priority,x.id)));selector.value=chosen;selector.onchange=()=>{chosen=selector.value;draw();};panel.append(field('Select receipt',selector));
      const row=record.cases.find(x=>x.id===chosen),head=el('h3','ae-receipt',row.id+' · '+row.phase);
      panel.append(head,el('p','',row.priority+' · '+row.reporter+' · '+row.lot),el('p','',row.symptom+' · '+row.severity+' intensity · '+row.serious+' · '+row.outcome),el('p','ae-note','Age band: '+(row.age||'Unknown')+' · Packaging factor: '+(row.packagingFactor||'Unknown')+' · Route: '+row.route+' · Dose: '+(row.dose||'Unknown')+' · Onset: '+row.onset+' · Other exposure: '+(row.concurrent||'Unknown')+' · Action: '+(row.action||'Unknown')),el('p','ae-note','Awareness '+row.awareAt+' · Event '+(row.eventAt||'unknown')+' · Received '+row.received+' · '+row.contact));
      if(row.urgency==='Emergency now'||row.serious==='Death'||row.serious==='Life-threatening event')panel.append(el('p','ae-signal','Urgent on-call clinical review. In an actual emergency, call 911.'));
      const due=new Date(Date.parse(row.awareAt)+86400000).toISOString();
      const interim=new Date(Date.parse(row.received)+7*86400000).toISOString();
      panel.append(el('p','ae-note','Proposed mandatory reporting for participating clinicians and commercial licensees: '+(serious(row.serious)?'serious report within 24 hours of awareness ('+due+').':'nonserious reports within five business days of awareness. Assess cases with uncertain outcomes promptly.')+' Interim follow-up due '+interim+'. Material new information is due within two business days. A credible product hazard calls for immediate containment and notification within two hours of awareness.'));
      if(row.held)panel.append(el('p','ae-signal','Fictional lot hold recorded on this case.'));
      if(row.referrals.length){const ul=el('ul','ae-log');row.referrals.forEach(r=>ul.append(el('li','',r.to+' · '+r.phase+(r.disposition?' · '+r.disposition:''))));panel.append(el('h3','','Referrals'),ul);}
      const log=el('ol','ae-log');row.events.forEach(e=>log.append(el('li','',e.at+' · '+e.message)));panel.append(el('h3','','Case history'),log);
      if(tab==='review'&&row.phase!=='Closed')panel.append(review(row));else if(tab!=='review')panel.append(follow(row));
      if(tab==='review'&&row.phase==='Closed')panel.append(el('p','ae-note','A reporter can reopen this closed case by providing material new information.'));
      content.append(panel);
    }
    draw();
  }
  scope.safetyDesk={render};
})(globalThis);
