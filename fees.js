(function (scope) {
  'use strict';
  const classes = [
    {id:'producer', label:'Producers', newAwards:12, renewals:6, issueFee:4000, renewalFee:2500, waiver:5, collection:96, term:2},
    {id:'manufacturer', label:'Manufacturers (commercial kitchens)', newAwards:4, renewals:2, issueFee:3000, renewalFee:1800, waiver:0, collection:95, term:2},
    {id:'lab', label:'Laboratories', newAwards:4, renewals:2, issueFee:3000, renewalFee:1800, waiver:0, collection:98, term:2},
    {id:'retailer', label:'Retailers', newAwards:24, renewals:12, issueFee:2400, renewalFee:1400, waiver:5, collection:95, term:2},
    {id:'courier', label:'Couriers', newAwards:10, renewals:5, issueFee:900, renewalFee:600, waiver:5, collection:95, term:2},
    {id:'personal', label:'Personal permits', newAwards:120, renewals:80, issueFee:40, renewalFee:30, waiver:30, collection:90, term:1},
    {id:'outdoor', label:'Outdoor consumption endorsement', newAwards:3, renewals:2, issueFee:500, renewalFee:250, waiver:0, collection:95, term:1}
  ];
  const free=(label,years,term)=>({label,initial:0,renewal:0,years,term});
  scope.credentialFeeSchedule={
    patient:free('Patient medical-use license',2,'2 years'),
    caregiver:free('Linked caregiver',2,'Limited to the linked patient authorization'),
    clinician:free('Physician program endorsement',1,'Subject to current professional and program credentials'),
    ...Object.fromEntries(classes.map(row=>[row.id,{label:row.label,initial:row.issueFee,renewal:row.renewalFee,years:row.term,term:row.term===2?'2 years':row.id==='outdoor'?'Annual · contingent on activation':'Annual · hardship waiver available'}])),
    personnel:free('Individual workforce registration',1,'Current underlying registration and assignment'),
    cpa:free('Independent CPA access',1,'Current professional authority and engagement'),
    researcher:free('Researcher study credential',1,'Until earliest study or data-authorization expiry'),
    board:free('Medical advisory board appointment',2,'Appointment term'),
    sustainability:free('Sustainability board appointment',2,'Appointment term'),
    regulator:free('Authorized agency reviewer',1,'Current agency assignment')
  };
  const fields = {
    newAwards: {label:'New awards',max:1000000,step:1},
    renewals: {label:'Renewals due',max:1000000,step:1},
    issueFee: {label:'Issuance fee ($)',max:100000,step:.01},
    renewalFee: {label:'Renewal fee ($)',max:100000,step:.01},
    waiver: {label:'Waived (%)',max:100,step:.01},
    collection: {label:'Collected (%)',max:100,step:.01},
    term: {label:'Term (years)',min:1,max:10,step:1}
  };
  function defaults() {
    return classes.map(({label,...row})=>({...row,enabled:row.id!=='outdoor'}));
  }
  function validate(rows) {
    if (!Array.isArray(rows)) throw Error('Enter one row per license class and outdoor endorsement.');
    const legacyLength=rows.length===5||rows.length===6;
    if(legacyLength&&!rows.some(r=>r?.id==='manufacturer')){
      const additions=defaults().filter(r=>r.id==='manufacturer'||(rows.length===5&&r.id==='outdoor'));
      rows=[...rows,...additions.map(r=>({...r,enabled:false}))];
    }
    if(rows.length!==classes.length)throw Error('Enter the six license classes and the outdoor endorsement once each.');
    return classes.map(({id,label})=>{
      const candidates=rows.filter(row=>row && row.id===id);
      if(candidates.length!==1 || typeof candidates[0].enabled!=='boolean') throw Error('Each class must occur exactly once with an on/off choice.');
      const row=candidates[0],result={id,enabled:row.enabled};
      for(const [key,field] of Object.entries(fields)) {
        const value=row[key],scale=field.step===1?1:100;
        if (!Number.isFinite(value) || value<(field.min||0) || value>field.max || Math.abs(value*scale-Math.round(value*scale))>0.000001) {
          throw Error(label+' · '+field.label+' must be '+(field.step===1?'a whole number':'a number with at most two decimal places')+' from '+(field.min||0)+' to '+field.max+'.');
        }
        result[key]=value;
      }
      return result;
    });
  }
  function rounded(n,d) { return Number((n+d/2n)/d); }
  function totals(rows) {
    const detail=validate(rows).map(row=>{
      const base=BigInt(row.newAwards)*BigInt(Math.round(row.issueFee*100))+BigInt(row.renewals)*BigInt(Math.round(row.renewalFee*100));
      const net=row.enabled ? base*BigInt(10000-Math.round(row.waiver*100))*BigInt(Math.round(row.collection*100)) : 0n;
      return {id:row.id,cash:rounded(net,100000000n),cohort:rounded(net,100000000n*BigInt(row.term))};
    });
    return {detail,cash:detail.reduce((a,r)=>a+r.cash,0),cohort:detail.reduce((a,r)=>a+r.cohort,0)};
  }
  function cleanName(value) {
    if(typeof value!=='string'||!value.trim()||value.trim().length>80||/[\x00-\x1f\x7f]/.test(value))throw Error('Give this version a name of 1–80 printable characters.');
    return value.trim();
  }
  function next(history,payload,now) {
    if (!payload || !Number.isSafeInteger(payload.version) || payload.version<0 || typeof payload.operation!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.operation)) throw Error('The revision or save identifier is invalid.');
    const name=cleanName(payload.name), rows=validate(payload.rows);
    const prior=history.versions.find(v=>v.operation===payload.operation);
    if(prior){
      if (prior.name!==name || JSON.stringify(validate(prior.rows))!==JSON.stringify(rows)) throw Object.assign(Error('This save identifier is already in use.'),{status:409});
      return history;
    }
    if(payload.version!==history.version)throw Object.assign(Error('Another tab saved a version. Refresh the history, then review your draft and save again.'),{status:409});
    if(history.version>=200)throw Error('This planner has reached its limit of 200 preserved versions.');
    const version=history.version+1;
    return {version,versions:[...history.versions,{version,name,createdAt:now,operation:payload.operation,rows}]};
  }
  scope.feeModel={defaults,validate,totals,cleanName,next};
  if(typeof document==='undefined')return;
  const local=true;
  const diskKey='tx-fee-planning-v1';
  const empty=()=>({version:0,versions:[]});
  const money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100);
  function el(tag,cls,content){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(content!==undefined)node.textContent=content;
    return node;
  }
  function btn(text,cls='fee-btn'){
    const b=el('button',cls,text); b.type='button';return b;
  }
  function field(label,input) {
    const l=el('label','fee-field');
    l.append(el('span','',label),input);return l;
  }
  async function service(payload) {
    if(local) {
      const run=()=>{
        let history;
        try {history=JSON.parse(localStorage.getItem(diskKey)||'null')||empty();}
        catch {throw Error('Offline scenario storage is unavailable. Check this browser’s storage settings.');}
        if(!payload)return history;
        const updated=next(history,payload,new Date().toISOString());
        if(updated!==history)localStorage.setItem(diskKey,JSON.stringify(updated));
        return updated;
      };
      return payload && navigator.locks?.request ? navigator.locks.request(diskKey,run) : run();
    }
    const response=await fetch('/api/fees',{method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
    let body;
    try {body=await response.json();} catch {throw Error('The hosted fee service is unavailable. Try again.');}
    if(!response.ok)throw Object.assign(Error(body.error||'The fee service could not complete the request.'),{status:response.status});
    return body;
  }
  function csvCell(value){
    let t=String(value??'');
    if(typeof value==='string' && /^[\s]*[=+@\-]/.test(t))t="'"+t;
    return '"'+t.replace(/"/g,'""')+'"';
  }
  function exportCsv(name,rows,baseline){
    const cur=totals(rows), base=baseline?totals(baseline.rows):null;
    const columns=['License class','Enabled','New awards','Renewals due','Issuance fee USD','Renewal fee USD','Waiver percent','Collection percent','Term years','Annual cash USD','Annualized cohort USD','Cash change USD','Cohort change USD'];
    const arr=[['Texas license-fee planning, hypothetical scenarios only'],['Draft name',name],['Comparison version',baseline?'v'+baseline.version+' '+baseline.name:'None'],columns];
    rows.forEach((r,i)=>{
      const d=cur.detail[i],b=base?.detail[i];
      arr.push([classes[i].label,r.enabled?'Yes':'No',...Object.keys(fields).map(k=>r[k]),d.cash/100,d.cohort/100,b?(d.cash-b.cash)/100:'',b?(d.cohort-b.cohort)/100:'']);
    });
    arr.push(['TOTAL','','','','','','','','',cur.cash/100,cur.cohort/100,base?(cur.cash-base.cash)/100:'',base?(cur.cohort-base.cohort)/100:'']);
    const url=URL.createObjectURL(new Blob(['\ufeff'+arr.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));
    const a=el('a');a.href=url;a.download='texas-fee-scenario.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function render(root) {
    const section=el('section','fee-shell');
    const h=el('header','fee-head');
    h.append(el('p','fee-eyebrow','Regulator workspace'),el('h1','','License-fee revenue planner'),el('p','fee-intro','Model proposed license fees, compare saved scenarios and export a fiscal-year estimate. Starting fees match the proposed opening schedule. Volume, collections and waivers are planning assumptions.'));
    const body=el('div','fee-body');
    section.append(h,body);root.replaceChildren(section);
    const status=el('p','fee-status','Loading scenario history…');
    status.setAttribute('role','status');body.append(status);
    let history;
    try {history=await service();}
    catch(error) {
      if(!root.contains(section))return;
      status.textContent=error.status===401?'Sign in to open your private scenario history.':error.message;
      if(error.status===401){const a=el('a','fee-primary','Sign in to the policy workspace');a.href='https://texas-cannabis-policy-review.yoyoyoyoyoyoyoyoyoyoyo.chatgpt.site/signin-with-chatgpt?returnTo=%2F%23revenue';body.append(a);}
      else {const retry=btn('Retry');retry.onclick=()=>render(root);body.append(retry);}
      return;
    }
    if(!root.contains(section))return;
    const latest=history.versions.at(-1);
    let rows=latest?validate(latest.rows):defaults();
    let baseline=null, busy=false;
    const name=el('input');name.type='text';name.maxLength=80;name.value=latest?latest.name:'Illustrative baseline';
    const compare=el('select'),load=el('select');
    const versionControls=el('div','fee-versions');
    const loadButton=btn('Load version'),fresh=btn('Reset to example'),refresh=btn('Refresh history');
    versionControls.append(field('Version to load',load),loadButton,field('Compare draft with',compare),refresh);
    const caption=el('p','fee-note',local?'Offline preview. Versions are kept in this browser.':'Signed-in scenario history is private to your account.');
    const historical=el('p','fee-note');
    function explainHistorical(v){
      historical.hidden=!v||v.rows.length===classes.length;
      if(!historical.hidden){
        const added=v.rows.length===5?'the commercial kitchen and outdoor endorsement rows':'the commercial kitchen row';
        historical.textContent='Version '+v.version+' used an earlier fee schedule. This draft opened with '+added+' switched off to preserve the saved revenue estimate. You can include new activity and save a new version.';
      }
    }
    explainHistorical(latest);
    const stats=el('div','fee-totals');
    const cashStat=el('strong'),cohortStat=el('strong'),diffCash=el('small'),diffCohort=el('small');
    function stat(label,number,delta){const d=el('div','fee-stat');d.append(el('span','',label),number,delta);return d;}
    stats.append(stat('Estimated annual cash receipts',cashStat,diffCash),stat('Annualized cohort contribution',cohortStat,diffCohort));
    const explanations=el('details','fee-help');
    explanations.append(el('summary','','Forecast assumptions and calculation'),el('p','','Enter new awards and renewals actually due in the modeled fiscal year. The same waived share and collection rate apply to issuance and renewal fees within each class. An inactive class or endorsement contributes zero. Count an outdoor consumption endorsement only as a separate fee actually projected in addition to the premises license. The optional endorsement starts disabled and has a proposed one-year term. Each licensed commercial kitchen counts as a manufacturer. The example assumes four new kitchen awards and two renewals in this fiscal year. The personal permit waiver input includes expected hardship waivers.'),el('p','','Annual cash = (new awards × issuance fee + renewals due × renewal fee) × (1 − waiver share) × collection rate. Divide each class’s receipts by its term for the annualized contribution of that cohort. Totals sum separately rounded class results. This second measure is a comparison figure, not a forecast of the next year or a revenue recognition rule. The proposal uses two-year commercial and one-year personal terms. Other terms are sensitivity tests. Editing a scenario changes no license charge.'));
    const grid=el('div','fee-classes');
    const form=el('form','fee-form');form.onsubmit=e=>e.preventDefault();
    form.append(field('Scenario name',name),versionControls,grid);
    const actions=el('div','fee-actions'),save=btn('Save immutable version','fee-primary'),exp=btn('Export draft CSV');
    actions.append(save,exp,fresh);
    body.replaceChildren(caption,historical,stats,explanations,form,actions,status);
    function refreshPicks() {
      const b=compare.value,l=load.value;
      compare.replaceChildren(new Option('No comparison',''));load.replaceChildren(new Option('Choose a saved version',''));
      [...history.versions].reverse().forEach(v=>{
        const label='v'+v.version+' · '+v.name;
        compare.append(new Option(label,String(v.version)));load.append(new Option(label,String(v.version)));
      });
      compare.value=b;load.value=l;loadButton.disabled=!load.value;
    }
    function inputs() {
      return classes.map(({id})=>{
        const box=grid.querySelector('[data-class="'+id+'"]');
        const r={id,enabled:box.querySelector('[name="enabled"]').checked};
        Object.keys(fields).forEach(k=>r[k]=box.querySelector('[name="'+k+'"]').valueAsNumber);
        return r;
      });
    }
    function update(){
      try {
        const t=totals(inputs()),b=baseline?totals(baseline.rows):null;
        cashStat.textContent=money(t.cash);cohortStat.textContent=money(t.cohort);
        diffCash.textContent=b?'Change '+money(t.cash-b.cash):'';
        diffCohort.textContent=b?'Change '+money(t.cohort-b.cohort):'';
        t.detail.forEach((row,i)=>{
          const line=grid.querySelector('[data-result="'+row.id+'"]');
          line.textContent='Cash '+money(row.cash)+' · Cohort '+money(row.cohort)+(b?' · Cash change '+money(row.cash-b.detail[i].cash)+' · Cohort change '+money(row.cohort-b.detail[i].cohort):'');
        });
        save.disabled=busy;exp.disabled=false;
        status.textContent=history.version+' saved '+(history.version===1?'version':'versions')+(baseline?' · Comparing with v'+baseline.version:'');
        return true;
      } catch(error) {
        cashStat.textContent=cohortStat.textContent='—';diffCash.textContent=diffCohort.textContent='';
        grid.querySelectorAll('[data-result]').forEach(line=>line.textContent='Review inputs to calculate.');
        status.textContent=error.message;save.disabled=true;exp.disabled=true;return false;
      }
    }
    function paint() {
      grid.replaceChildren();
      rows.forEach((r,i)=>{
        const box=el('fieldset','fee-class');box.dataset.class=r.id;
        const enabled=el('input');enabled.type='checkbox';enabled.name='enabled';enabled.checked=r.enabled;
        const toggle=el('label','fee-toggle');toggle.append(enabled,document.createTextNode('Include in totals'));
        box.append(el('legend','',classes[i].label),toggle);
        const controls=el('div','fee-inputs');
        Object.entries(fields).forEach(([key,f])=>{
          const input=el('input');input.type='number';input.required=true;input.name=key;input.min=String(f.min||0);input.max=String(f.max);input.step=String(f.step);input.value=String(r[key]);controls.append(field(f.label,input));
        });
        const result=el('p','fee-result');result.dataset.result=r.id;
        box.append(controls,result);grid.append(box);
      });
      update();
    }
    let pending=null;
    function edit(){pending=null;update();}
    grid.addEventListener('input',edit);
    name.addEventListener('input',()=>{pending=null;});
    load.addEventListener('change',()=>loadButton.disabled=!load.value);
    compare.addEventListener('change',()=>{baseline=history.versions.find(v=>v.version===Number(compare.value))||null;update();});
    loadButton.onclick=()=>{
      const v=history.versions.find(v=>v.version===Number(load.value));if(!v)return;
      rows=validate(v.rows);explainHistorical(v);name.value=v.name;pending=null;paint();status.textContent='Loaded v'+v.version+' as an editable draft.';
    };
    fresh.onclick=()=>{rows=defaults();explainHistorical(null);name.value='Illustrative baseline';pending=null;paint();status.textContent='Example inputs restored. Saved versions are preserved.';};
    refresh.onclick=async()=>{
      try{history=await service();pending=null;refreshPicks();update();}catch(error){status.textContent=error.message;}
    };
    save.onclick=async()=>{
      if(busy || !update())return;
      try {
        const title=cleanName(name.value);
        busy=true;save.disabled=true;form.inert=true;actions.inert=true;
        pending??={version:history.version,operation:crypto.randomUUID(),name:title,rows:validate(inputs())};
        history=await service(pending);explainHistorical(null);pending=null;refreshPicks();update();status.textContent='Saved v'+history.version+' · '+title+'.';
      } catch(error) {status.textContent=error.message;if(error.status===409)pending=null;}
      finally {busy=false;form.inert=false;actions.inert=false;save.disabled=false;}
    };
    exp.onclick=()=>{if(update())exportCsv(name.value,validate(inputs()),baseline);};
    refreshPicks();paint();
  }
  scope.fees={render};
})(globalThis);
