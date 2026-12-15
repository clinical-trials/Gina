(function(scope){
  'use strict';
  const institutions=['Sample university medical center','Sample public health institute'];
  const investigators=['Sample investigator A','Sample investigator B'];
  const studies={
    outcomes:{title:'Patient-reported functioning',scope:'Health outcomes',measure:'Change at follow-up',rows:[['Improved functioning',84],['Little change',48],['Reduced functioning',8],['Follow-up unavailable',17]]},
    program:{title:'Program access and waiting times',scope:'Program operations',measure:'Time to initial service',rows:[['Seven days or less',110],['Eight to thirty days',39],['More than thirty days',6],['Interval unavailable',14]]},
    policy:{title:'Continuity after a policy change',scope:'Policy evaluation',measure:'Continuity at renewal',rows:[['On-time renewal',77],['Later renewal',27],['Discontinued participation',9],['Outcome unavailable',15]]}
  };
  const determinations=['IRB approval','Formal IRB determination of exemption','Formal determination of non-human-subjects research'];
  const authorities=['De-identified aggregate data','Individual authorization verified','IRB or privacy-board waiver verified'];
  const findings=['Institution and protocol verified','Missing institutional verification','Revise the requested population or measures','Update the IRB determination or data-use agreement'];
  const fields={draft:['investigator','institution','study','irb','determination','authority','start','irbEnd','duaEnd'],revise:['investigator','institution','study','irb','determination','authority','start','irbEnd','duaEnd'],submit:['dua'],approve:['institutionVerified','protocolVerified','authorityVerified'],return:['reason'],release:['disclosure'],withdraw:[],close:[]};
  const researcherKinds=['draft','revise','submit','withdraw'];
  const fail=(msg,status=422)=>{throw Object.assign(Error(msg),{status});};
  const initial=()=>({version:0,cases:[],operations:[]});
  const today=()=>new Date().toISOString().slice(0,10);
  function plus(day,n){const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
  function date(value){
    if(typeof value!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(value))fail('Use a valid calendar date.');
    const d=new Date(value+'T00:00:00Z');
    if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)fail('Use a valid calendar date.');
    return value;
  }
  function one(options,value){if(!options.includes(value))fail('Choose a listed sample value.');}
  function until(row){return row.irbEnd<row.duaEnd?row.irbEnd:row.duaEnd;}
  function active(row,now){return ['Approved','Released'].includes(row.phase)&&row.start<=now&&now<=until(row);}
  function phase(row,now){
    if(['Approved','Released'].includes(row.phase)){
      if(until(row)<now)return 'Expired';
      if(now<row.start)return 'Scheduled';
    }
    return row.phase;
  }
  function report(study){
    const {measure,rows}=studies[study];
    const hidden=new Set(rows.filter(([,n])=>n<=10).map(([name])=>name));
    if(hidden.size===1){
      const complement=rows.filter(([label])=>!hidden.has(label)).sort((a,b)=>a[1]-b[1])[0];
      if(complement)hidden.add(complement[0]);
    }
    return {measure,rows:rows.map(([label,n])=>[label,hidden.has(label)?null:n])};
  }
  function project(state,desk,now=today()){
    return {version:state.version,cases:state.cases.map(row=>({
      ...row,status:phase(row,now),expires:until(row),eligible:active(row,now),
      report:row.phase==='Released'&&active(row,now)?report(row.study):null
    }))};
  }
  function next(old,payload,desk='researcher',now=today()){
    date(now);
    if(!['researcher','review'].includes(desk))fail('Select a research desk.',400);
    if(!payload||Object.keys(payload).some(k=>!['version','operation','command'].includes(k))||!Number.isSafeInteger(payload.version)||payload.version<0||typeof payload.operation!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.operation))fail('Invalid operation receipt.',400);
    const raw=payload.command;if(!raw||!Object.hasOwn(fields,raw.kind))fail('Choose a study action.');
    if((desk==='researcher')!==researcherKinds.includes(raw.kind))fail('This action belongs to the other study desk.',403);
    const names=['kind',...(raw.kind==='draft'?[]:['id']),...fields[raw.kind]];
    if(Object.keys(raw).some(k=>!names.includes(k))||names.some(k=>!Object.hasOwn(raw,k)))fail('Use the specified sample fields only.');
    const c=Object.fromEntries(names.map(n=>[n,raw[n]]));
    if(c.kind!=='draft'&&(typeof c.id!=='string'||!/^TXR-\d{4}$/.test(c.id)))fail('Select a protocol.');
    const signature=JSON.stringify([desk,c]),seen=old.operations.find(o=>o.id===payload.operation);
    if(seen){if(seen.signature!==signature)fail('The receipt identifies another action.',409);return old;}
    if(old.version!==payload.version)fail('Another tab updated the study. Reload the latest record.',409);
    if(old.version>=800)fail('The practice workspace has reached its record limit.');
    const state=structuredClone(old);
    let row;
    if(c.kind==='draft'){
      if(state.cases.length>=60)fail('The practice workspace has reached its protocol limit.');
      row={id:'TXR-'+String(state.cases.length+1).padStart(4,'0'),events:[]};state.cases.push(row);
    }else{
      row=state.cases.find(r=>r.id===c.id);if(!row)fail('Select an existing protocol.');
    }
    const need=(...allowed)=>{if(!allowed.includes(row.phase))fail('That action is unavailable at this stage.');};
    let message;
    switch(c.kind){
      case 'draft':case 'revise':
        if(c.kind==='revise')need('Draft','Returned');
        one(investigators,c.investigator);one(institutions,c.institution);one(Object.keys(studies),c.study);
        one(['DEMO-IRB-101','DEMO-IRB-202','DEMO-IRB-303'],c.irb);one(determinations,c.determination);one(authorities,c.authority);
        date(c.start);date(c.duaEnd);date(c.irbEnd);
        if(c.start>c.duaEnd||c.start>c.irbEnd)fail('Both approvals must cover the study start date.');
        for(const key of fields.draft)row[key]=c[key];row.phase='Draft';row.dua=false;
        message='Saved a scoped sample protocol.';break;
      case 'submit':
        need('Draft','Returned');if(c.dua!==true)fail('Confirm a signed sample data-use agreement before submission.');
        if(until(row)<now)fail('Update the expired protocol or agreement before submission.');
        row.dua=true;row.phase='Submitted';message='Submitted the protocol, IRB record and signed agreement.';break;
      case 'return':
        need('Submitted');one(findings.slice(1),c.reason);row.phase='Returned';row.dua=false;message='Data office requested a correction. '+c.reason+'.';break;
      case 'approve':
        need('Submitted');if(!row.dua||[c.institutionVerified,c.protocolVerified,c.authorityVerified].some(v=>v!==true))fail('Verify the named researcher’s affiliation, IRB record and data authority.');
        if(until(row)<now)fail('An approval has expired. Return the protocol for correction.');
        row.phase='Approved';message='Data office verified the named investigator, institutional affiliation, IRB record, agreement and data authority. Issued a no-fee credential for this protocol.';break;
      case 'release':
        need('Approved');if(!active(row,now))fail('The protocol must be within its approved access period.');
        if(c.disclosure!==true)fail('Record the disclosure review before releasing results.');
        row.phase='Released';message='Data office released the approved synthetic table after disclosure review.';break;
      case 'withdraw':case 'close':
        if(['Closed','Withdrawn'].includes(row.phase))fail('This protocol is already closed.');
        row.phase=c.kind==='close'?'Closed':'Withdrawn';message=c.kind==='close'?'Data office closed access.':'Investigator withdrew the protocol and closed access.';break;
    }
    row.events.push({date:now,message});state.version++;state.operations.push({id:payload.operation,signature});return state;
  }
  scope.researchModel={initial,next,project};
  if(typeof document==='undefined')return;
  const local=true;
  const store='tx-research-desk-v1';let temp=initial();
  async function client(mode,desk,payload){
    if(mode!=='hosted'){
      const run=()=>{
        const current=mode==='browser'?JSON.parse(localStorage.getItem(store)||'null')||initial():temp;
        const updated=payload?next(current,payload,desk):current;
        if(payload){if(mode==='browser')localStorage.setItem(store,JSON.stringify(updated));else temp=updated;}
        return project(updated,desk);
      };
      return payload&&mode==='browser'&&navigator.locks?.request?navigator.locks.request(store,run):run();
    }
    const response=await fetch('/api/research?desk='+desk,{method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
    const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||'Unable to retrieve the study.'),{status:response.status});return data;
  }
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function link(title,href){const a=el('a','',title);a.href=href;return a;}
  function select(label,name,options,val){
    const wrap=el('label','mb-field'),input=el('select');input.required=true;input.name=name;
    for(const entry of options){const [key,text]=Array.isArray(entry)?entry:[entry,entry];input.add(new Option(text,key));}
    if(val!==undefined)input.value=val;wrap.append(el('span','',label),input);return wrap;
  }
  function dateField(label,name,value){
    const wrap=el('label','mb-field'),input=el('input');input.name=name;input.type='date';input.required=true;input.value=value;wrap.append(el('span','',label),input);return wrap;
  }
  function check(label,name){
    const wrap=el('label','rs-check'),input=el('input');input.type='checkbox';input.required=true;input.name=name;wrap.append(input,el('span','',label));return wrap;
  }
  const labels={draft:'Save sample draft',revise:'Save revised protocol',submit:'Submit for review',approve:'Approve scoped access',return:'Return for correction',release:'Release reviewed aggregate',withdraw:'Withdraw protocol',close:'Close access'};
  function actions(row,review){
    if(['Closed','Withdrawn'].includes(row.phase))return [];
    if(review){
      if(row.phase==='Submitted')return ['approve','return'];
      if(row.phase==='Approved'&&row.eligible)return ['release','close'];
      return ['Approved','Released'].includes(row.phase)?['close']:[];
    }
    return ['Draft','Returned'].includes(row.phase)?['revise','submit','withdraw']:['withdraw'];
  }
  async function render(root,desk='researcher'){
    const review=desk==='review';desk=review?'review':'researcher';
    const shell=el('section','mb-shell rs-shell'),hero=el('header','mb-hero');
    root.replaceChildren(shell);shell.append(hero);
    hero.append(el('p','mb-kicker','Proposed Texas program'),el('h1','',review?'Research data office':'Researcher portal'),el('p','mb-lede',review?'Review study authority, verify credentials and release approved aggregate results.':'Request a no-fee, protocol-specific credential to study program access, policy or patient outcomes.'));
    const nav=el('nav','mb-nav');nav.setAttribute('aria-label','Research workspaces');
    for(const [d,t,h]of [['researcher','Researcher workspace','#research'],['review','Data office review','#research/review']]){
      const a=link(t,h);if(d===desk)a.setAttribute('aria-current','page');nav.append(a);
    }hero.append(nav);
    const stages=el('ol','mb-stages');stages.setAttribute('aria-label','Research workflow');
    for(const title of ['Protocol and IRB','Data-use agreement','Data office review','Disclosure review'])stages.append(el('li','',title));
    const status=el('p','mb-feedback');status.setAttribute('role','status');status.tabIndex=-1;
    const main=el('div','mb-body');shell.append(stages,status,main);
    const foot=el('p','mb-sources');foot.append(link('Read the proposed research access rule','#law/1.2.10'));shell.append(foot);
    let mode=local?'browser':'hosted',model,selected,choice,pending,busy=false;
    try{model=await client(mode,desk);}catch(e){if(e.status===401){mode='guest';model=project(temp,desk);}else{status.textContent='The research workspace could not load. Reopen this page to try again.';return;}}
    if(!shell.isConnected)return;
    async function save(c,button){
      if(busy)return;busy=true;button.disabled=true;
      const signature=JSON.stringify(c);
      if(!pending||pending.signature!==signature)pending={signature,payload:{version:model.version,operation:crypto.randomUUID(),command:c}};
      try{
        model=await client(mode,desk,pending.payload);pending=null;if(c.kind==='draft')selected=model.cases.at(-1).id;choice=null;draw();
        status.classList.remove('mb-error');status.textContent='Saved to your sample research workspace.';
      }catch(e){
        if(e.status===409){pending=null;try{model=await client(mode,desk);draw();}catch{}}
        status.classList.add('mb-error');status.textContent=e.message;
      }finally{busy=false;button.disabled=false;if(shell.isConnected)status.focus();}
    }
    function form(kind,row){
      const f=el('form','mb-form'),grid=el('div','mb-grid');f.append(grid);
      if(['draft','revise'].includes(kind)){
        grid.append(select('Named investigator','investigator',investigators,row?.investigator),select('Affiliated institution','institution',institutions,row?.institution),select('Protocol and permitted measure','study',Object.entries(studies).map(([id,s])=>[id,s.title]),row?.study),select('Sample IRB reference','irb',['DEMO-IRB-101','DEMO-IRB-202','DEMO-IRB-303'],row?.irb),select('IRB documentation','determination',determinations,row?.determination),select('Data access authority','authority',authorities,row?.authority),dateField('Study start','start',row?.start||today()),dateField('IRB approval or review end','irbEnd',row?.irbEnd||plus(today(),180)),dateField('Data-use agreement end','duaEnd',row?.duaEnd||plus(today(),180)));
      }
      if(kind==='submit')f.append(check('The named investigator and institution signed the sample data-use agreement.','dua'));
      if(kind==='approve')f.append(check('Verified investigator identity and institutional affiliation.','institutionVerified'),check('Verified IRB reference, determination, population, scope and dates.','protocolVerified'),check('Verified data authority and signed agreement.','authorityVerified'));
      if(kind==='return')grid.append(select('Reason for return','reason',findings.slice(1)));
      if(kind==='release')f.append(check('Reviewed small cells, complementary suppression and risk of identification against earlier releases.','disclosure'));
      if(kind==='withdraw'||kind==='close')f.append(el('p','mb-small','Saving this action closes the sample protocol and removes access to the table.'));
      const b=el('button','mb-primary',labels[kind]);b.type='submit';f.append(b);
      f.onsubmit=e=>{e.preventDefault();const c=Object.fromEntries(new FormData(f));for(const cb of f.querySelectorAll('input[type=checkbox]'))c[cb.name]=cb.checked;c.kind=kind;if(row)c.id=row.id;save(c,b);};return f;
    }
    function draw(){
      main.replaceChildren();
      main.append(el('p','mb-demo','Fictional research workspace. '+(mode==='guest'?'Practice records last for this visit.':mode==='browser'?'Practice records are saved in this browser.':'Practice records are private to this signed-in account.')));
      if(!review){const add=el('details','mb-intake');add.open=!model.cases.length;add.append(el('summary','','Prepare a sample protocol'),form('draft'));main.append(add);}
      const layout=el('div','mb-columns'),ledger=el('section','mb-card'),detail=el('section','mb-card');
      ledger.append(el('h2','','Study register'),el('p','mb-small',model.cases.length+' sample protocol'+(model.cases.length===1?'':'s')));
      const rows=model.cases.slice().reverse(),row=rows.find(r=>r.id===selected)||rows[0];if(row)selected=row.id;
      for(const r of rows){const b=el('button','mb-row');b.type='button';b.setAttribute('aria-pressed',String(r===row));b.append(el('span','mb-id',r.id),el('strong','',studies[r.study].title),el('span','mb-tag',r.status));b.onclick=()=>{selected=r.id;choice=null;draw();};ledger.append(b);}
      if(!rows.length){ledger.append(el('p','','Saved protocols appear here.'));if(review)ledger.append(link('Create a sample protocol','#research'));}
      if(!row){
        detail.append(el('h2','','Who can request access?'),el('p','','A named investigator at a verified institution supplies a protocol, an IRB approval or applicable formal determination, a signed data-use agreement and authority for the requested data.'),el('p','mb-rule','Credentials are tied to a single investigator, institution, study and approval period. This workspace displays synthetic aggregate results only.'));
      }else{
        detail.append(el('div','mb-kicker',row.id+' · '+row.status),el('h2','',studies[row.study].title));
        const facts=el('dl','rs-facts');
        for(const [k,v]of [['Investigator',row.investigator+' · '+row.institution],['Research scope',studies[row.study].scope+' · '+studies[row.study].measure],['IRB record',row.irb+' · '+row.determination],['Data authority',row.authority],['Study starts',row.start],['IRB review ends',row.irbEnd],['Agreement expires',row.duaEnd],['Credential expires',row.expires],['Data-use agreement',row.dua?'Signature recorded':'Awaiting signature']])facts.append(el('dt','',k),el('dd','',v));
        detail.append(facts);
        if(row.report){
          detail.append(el('h3','','Synthetic aggregate results'));
          const table=el('table','rs-table'),cap=el('caption','',row.report.measure),head=el('thead'),tr=el('tr');
          for(const label of ['Category','Sample count']){const h=el('th','',label);h.scope='col';tr.append(h);}head.append(tr);
          const body=el('tbody');for(const [label,n]of row.report.rows){const line=el('tr'),th=el('th','',label);th.scope='row';line.append(th,el('td','',n===null?'Suppressed':String(n)));body.append(line);}table.append(cap,head,body);detail.append(table,el('p','mb-small','Counts from 1 to 10 and an additional cell are suppressed. Totals are withheld to limit reconstruction. These values are fictional.'));
        }else detail.append(el('p','mb-rule',row.status==='Expired'?'Access expired with the earliest approval.':row.status==='Closed'||row.status==='Withdrawn'?'Research access is closed.':'Aggregate results become available after active approval and a separate disclosure review.'));
        const list=actions(row,review);
        if(list.length){
          if(!list.includes(choice))choice=list.includes('submit')?'submit':list[0];
          detail.append(el('h3','',review?'Data office action':'Researcher action'));
          if(list.length>1){const bar=el('div','mb-choices');for(const k of list){const b=el('button','',labels[k]);b.type='button';b.setAttribute('aria-pressed',String(choice===k));b.onclick=()=>{choice=k;draw();};bar.append(b);}detail.append(bar);}detail.append(form(choice,row));
        }
        detail.append(el('h3','','Protocol history'));const log=el('ol','mb-history');for(const entry of row.events.slice().reverse()){const li=el('li');li.append(el('time','mb-id',entry.date),el('span','',entry.message));log.append(li);}detail.append(log);
      }
      layout.append(ledger,detail);main.append(layout);
    }
    draw();
    // Recheck authorizations if a reviewer leaves this workspace open overnight.
    const refresh=async()=>{
      if(!shell.isConnected||document.hidden||busy)return;
      try{
        const updated=await client(mode,desk);
        const changed=updated.version!==model.version||updated.cases.some((r,i)=>r.status!==model.cases[i]?.status);
        model=updated;if(changed||!main.querySelector('.mb-columns'))draw();
      }catch{main.replaceChildren(el('p','mb-feedback mb-error','Access could not be reverified. Reopen the research workspace.'));}
    };
    const storageChanged=event=>{if(event.key===store)refresh();};
    window.addEventListener('storage',storageChanged);
    const tick=setInterval(()=>{if(!shell.isConnected){clearInterval(tick);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('storage',storageChanged);return;}if(model.cases.some(r=>r.report))refresh();},30000);
    document.addEventListener('visibilitychange',refresh);
  }
  scope.medicalResearch={render};
})(globalThis);
