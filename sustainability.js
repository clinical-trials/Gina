(function (scope) {
  'use strict';

  const topics = {
    power: { title: 'Electricity and peak demand', agencies: ['DPS', 'PUCT'], recommendation: 'Compare seasonal peak demand, cooling loads and the cost of shifting discretionary loads.' },
    air: { title: 'Air quality and facility siting', agencies: ['TCEQ', 'DSHS'], recommendation: 'Screen air intake and nearby sensitive receptors using traffic exposure, monitoring coverage and local wind data.' },
    water: { title: 'Water and agricultural drift', agencies: ['TDA', 'TCEQ'], recommendation: 'Review the local water budget, drift monitoring and the costs of neighboring-farm protections.' },
    worker: { title: 'Heat exposure and community health', agencies: ['DSHS', 'DPS'], recommendation: 'Compare heat exposure, worker safeguards and access to public complaints across cultivation methods.' }
  };
  const agencies = { DPS:'Department of Public Safety', PUCT:'Public Utility Commission of Texas', TCEQ:'Texas Commission on Environmental Quality', DSHS:'Department of State Health Services', TDA:'Texas Department of Agriculture' };
  const comments = ['Request a local monitoring baseline', 'Consider the cost to smaller producers', 'Include rural and neighborhood testimony', 'Publish missing measurements and uncertainty'];
  const responses = {
    study: { label:'Commission a baseline study', reason:'Local measurements are needed to assess feasibility.', timing:'Review baseline data in the next quarterly report.', cost:'Staff time within the existing review budget.' },
    implement: { label:'Adopt an administrative monitoring step', reason:'The proposed measurement is within the agency’s existing technical remit.', timing:'Schedule implementation in the next two quarters.', cost:'Estimate monitoring and staff costs before purchase.' },
    decline: { label:'Decline the recommended action', reason:'The record does not establish an adequate basis for the proposed intervention.', timing:'Reconsider when new local evidence is filed.', cost:'No new expenditure approved.' }
  };
  const scenarios = {
    indoor:{title:'Indoor',kwh:180000,yieldKg:200,factor:0.40,peak:185,cooling:42,ozone:64,water:38000,region:'Central Texas'},
    greenhouse:{title:'Greenhouse',kwh:70000,yieldKg:200,factor:0.40,peak:78,cooling:24,ozone:62,water:48000,region:'Central Texas'},
    outdoor:{title:'Outdoor',kwh:16000,yieldKg:200,factor:0.40,peak:26,cooling:5,ozone:65,water:63000,region:'Central Texas'}
  };
  const error = (message,status=422) => { throw Object.assign(new Error(message), {status}); };
  function day(value) {
    if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) error('Choose a valid sample calendar date.');
    const date = new Date(value+'T00:00:00Z');
    if (!Number.isFinite(+date) || date.toISOString().slice(0,10)!==value) error('Choose a valid sample calendar date.');
    return value;
  }
  function plusDays(value,days) {
    const d=new Date(day(value)+'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function footprint(kwh,yieldKg,factor) {
    if (![kwh,yieldKg,factor].every(Number.isFinite) || kwh<0 || yieldKg<=0 || factor<0) error('Enter nonnegative electricity and emissions factor, and a marketable yield above zero.');
    const energy=kwh/yieldKg, emissions=energy*factor;
    if (![energy,emissions].every(Number.isFinite)) error('The scenario exceeds the calculation range.');
    return {energy, emissions};
  }
  const initial = () => ({
    version:0, operations:[], cases:[
      {id:'SAB-0001',topic:'air',filed:'2027-01-15',inputs:[{date:'2027-01-15',issue:comments[0]}],votes:[],replies:{}},
      {id:'SAB-0002',topic:'power',filed:'2027-01-05',inputs:[{date:'2027-01-05',issue:comments[1]}],votes:[{date:'2027-01-20',present:6,yes:5,recused:1}],sent:'2027-01-20',due:'2027-04-20',replies:{}}
    ]
  });
  function stage(row,asOf) {
    if (row.filed>asOf) return 'Filed after reporting date';
    if (!row.sent || row.sent>asOf) return row.votes.some(v=>v.date<=asOf)?'For reconsideration':'Open for review';
    const outstanding=topics[row.topic].agencies.filter(a=>!row.replies[a] || row.replies[a].date>asOf);
    if (!outstanding.length) return 'Responses published';
    if (row.due<asOf) return 'Agency response overdue';
    return 'Awaiting agency response';
  }
  function next(old,payload,desk) {
    if (!['public','review'].includes(desk)) error('Choose a valid desk.',400);
    if (!payload || Object.keys(payload).sort().join(',')!=='command,operation,version' || !Number.isSafeInteger(payload.version) || payload.version<0 || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.operation)) error('The sample transaction is invalid.',400);
    const c=payload.command;
    const keys={file:['topic','issue'],comment:['id','issue'],vote:['id','present','yes','recused'],respond:['id','agency','decision']} ;
    if (!c || !Object.hasOwn(keys,c.kind) || Object.keys(c).sort().join(',')!==['kind','date',...keys[c.kind]].sort().join(',')) error('Use only the listed sample fields.');
    if ((desk==='public')!==['comment','file'].includes(c.kind)) error('Select the appropriate review desk for this action.',403);
    day(c.date);
    if (Object.hasOwn(c,'topic') && !Object.hasOwn(topics,c.topic)) error('Choose a listed sustainability issue.');
    if (Object.hasOwn(c,'issue') && !comments.includes(c.issue)) error('Choose a listed sample observation.');
    const signature=JSON.stringify([desk,c.kind,c.date,...keys[c.kind].map(k=>c[k])]);
    const repeat=old.operations.find(o=>o.id===payload.operation);
    if (repeat) { if (repeat.signature!==signature) error('That receipt was used for a different action.',409); return old; }
    if (payload.version!==old.version) error('Another tab changed the docket. Refresh and try again.',409);
    if (old.version>=600) error('The sample docket is full.');
    const state=JSON.parse(JSON.stringify(old));
    let row;
    if (c.kind==='file') {
      if (state.cases.length>=100) error('The sample filing limit has been reached.');
      row={id:'SAB-'+String(state.cases.length+1).padStart(4,'0'),topic:c.topic,filed:c.date,inputs:[],votes:[],replies:{}};
      state.cases.push(row);
    } else {
      row=state.cases.find(r=>r.id===c.id);
      if (!row) error('Select an existing docket record.');
      const last=[row.filed,...row.inputs.map(i=>i.date),...row.votes.map(v=>v.date),...Object.values(row.replies).map(r=>r.date)].sort().at(-1);
      if (c.date<last) error('Use a date on or after the last entry.');
    }
    if (c.kind==='file' || c.kind==='comment') row.inputs.push({date:c.date,issue:c.issue});
    if (c.kind==='vote') {
      if (row.sent) error('The board already issued this recommendation.');
      if (![c.present,c.yes,c.recused].every(v=>Number.isInteger(v)&&v>=0&&v<=7) || c.present+c.recused>7 || c.yes>c.present) error('Reconcile attendance, recusals and affirmative votes to the seven seats.');
      if (c.present<4) error('Four nonrecused members are required for a quorum.');
      row.votes.push({date:c.date,present:c.present,yes:c.yes,recused:c.recused});
      if (c.yes>c.present/2) { row.sent=c.date; row.due=plusDays(c.date,90); }
    }
    if (c.kind==='respond') {
      if (!row.sent || !topics[row.topic].agencies.includes(c.agency) || !Object.hasOwn(responses,c.decision) || row.replies[c.agency]) error('Choose an outstanding agency and a written response.');
      row.replies[c.agency]={date:c.date,decision:c.decision};
    }
    state.version+=1;
    state.operations.push({id:payload.operation,signature});
    return state;
  }
  const project=({version,cases})=>({version,cases});
  scope.sustainabilityModel={initial,next,project,footprint,stage};
  if (typeof document==='undefined') return;

  const cacheKey='tx-sustainability-practice-v1';
  let visit=initial();
  async function client(mode,desk,packet) {
    if (mode==='hosted') {
      const res=await fetch('/api/sustainability?desk='+desk,{method:packet?'POST':'GET',credentials:'same-origin',cache:'no-store',...(packet?{headers:{'Content-Type':'application/json'},body:JSON.stringify(packet)}:{})});
      const data=await res.json();
      if (!res.ok) error(data.error||'The practice docket could not load.',res.status);
      return data;
    }
    function apply() {
      const old=mode==='local'?(JSON.parse(localStorage.getItem(cacheKey)||'null')||initial()):visit;
      const result=packet?next(old,packet,desk):old;
      if (packet && mode==='local') localStorage.setItem(cacheKey,JSON.stringify(result));
      if (mode==='guest') visit=result;
      return project(result);
    }
    return packet && mode==='local' && navigator.locks?.request?navigator.locks.request(cacheKey,apply):apply();
  }
  const node=(tag,cls='',value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
  function link(label,url) { const a=node('a','',label);a.href=url;return a; }
  function field(text,name,options,type='text',value) {
    const label=node('label','sat-field'), control=node(options?'select':'input');
    label.append(node('span','',text),control);
    control.name=name;control.required=true;
    if (options) for(const item of options){const [v,t]=Array.isArray(item)?item:[item,item];control.add(new Option(t,v));}
    else control.type=type;
    if (value!==undefined) control.value=value;
    return label;
  }
  function metric(label,value,unit) {
    const block=node('div','sat-metric');block.append(node('span','',label),node('strong','',value),node('small','',unit));return block;
  }
  const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  function calculator() {
    const card=node('section','sat-card');
    card.append(node('h2','','Cultivation footprint'),node('p','sat-note','Compare fictional facilities in Central Texas over the same 12-month period. Select a cultivation method to load its example, then change the calculator inputs.'));
    const select=field('Example cultivation method','method',Object.entries(scenarios).map(([k,s])=>[k,s.title]));
    const grid=node('div','sat-grid'),controls={};
    for (const [key,title] of [['kwh','Purchased electricity (kWh)'],['yieldKg','Marketable harvest (kg)'],['factor','Grid emissions factor (kg CO₂e/kWh)']]) {
      const label=field(title,key,null,'number');controls[key]=label.querySelector('input');controls[key].min='0';controls[key].step='any';grid.append(label);
    }
    const results=node('div','sat-results');results.setAttribute('aria-live','polite');
    const observations=node('div','sat-observations');
    const note=node('p','sat-note','Energy intensity divides purchased kWh by marketable kg. Multiply by the grid factor for electricity-related emissions per kg. Inputs exclude fuel, transport, construction and other life-cycle emissions.');
    const src=node('p','sat-links');src.append(link('Find an EPA eGRID factor','https://www.epa.gov/egrid'),link('ERCOT load reports','https://www.ercot.com/gridinfo/load'),link('Texas ozone monitoring','https://www.tceq.texas.gov/airquality/monops/historical-ozone-days'));
    function calculate() {
      results.replaceChildren();
      try {
        const vals=Object.values(controls).map(c=>c.valueAsNumber);
        const out=footprint(...vals);
        results.append(metric('Electricity intensity',fmt.format(out.energy),'kWh per kg'),metric('Electricity emissions',fmt.format(out.emissions),'kg CO₂e per kg'));
      } catch(e) {results.append(node('p','sat-note',e.message));}
    }
    function preset() {
      const s=scenarios[select.querySelector('select').value];
      for(const [key,c] of Object.entries(controls))c.value=s[key];
      observations.replaceChildren(metric('Peak facility load',s.peak,'kW'),metric('Cooling share',s.cooling+'%','of purchased electricity'),metric('Water withdrawal',fmt.format(s.water),'litres per year'),metric('Ozone observation',s.ozone,'ppb, example daily maximum 8-hour average'));
      calculate();
    }
    grid.addEventListener('input',calculate);select.addEventListener('change',preset);
    card.append(select,node('h3','','Sample facility indicators'),observations,node('h3','','Test an electricity scenario'),grid,results,note,src);preset();return card;
  }
  function forms(row,review,asOf,save) {
    const form=node('form','sat-form'),grid=node('div','sat-grid');
    const kind=row?(review?(row.sent?'respond':'vote'):'comment'):'file';
    const last=row?[row.filed,...row.inputs.map(i=>i.date),...row.votes.map(v=>v.date),...Object.values(row.replies).map(r=>r.date)].sort().at(-1):asOf;
    const actionDate=field('Sample action date','date',null,'date',asOf>last?asOf:last);if(row)actionDate.querySelector('input').min=last;grid.append(actionDate);
    if(kind==='file') grid.append(field('Policy issue','topic',Object.entries(topics).map(([k,t])=>[k,t.title])));
    if(kind==='comment'||kind==='file')grid.append(field('Sample public observation','issue',comments));
    if(kind==='vote'){
      const nums=Array.from({length:8},(_,i)=>String(i));
      grid.append(field('Nonrecused members present','present',nums,'',6),field('Affirmative votes','yes',nums,'',5),field('Members recused','recused',nums,'',1));
      form.append(node('p','sat-note','Four nonrecused members form a quorum. A majority of nonrecused members present must vote in favor to send the recommendation.'));
    }
    if(kind==='respond'){
      const outstanding=topics[row.topic].agencies.filter(a=>!row.replies[a]);
      if(!outstanding.length)return null;
      grid.append(field('Responding agency','agency',outstanding.map(a=>[a,agencies[a]])),field('Written decision','decision',Object.entries(responses).map(([k,r])=>[k,r.label])));
      const summary=node('p','sat-note');const decision=grid.querySelector('[name=decision]');
      const preview=()=>{const d=responses[decision.value];summary.textContent=[d.reason,d.timing,d.cost].join(' ');};decision.onchange=preview;preview();form.append(summary);
    }
    const action=node('button','sat-button',{file:'Open sample docket',comment:'Record observation',vote:'Record board vote',respond:'Publish agency response'}[kind]);action.type='submit';form.append(grid,action);
    form.onsubmit=async e=>{e.preventDefault();const c=Object.fromEntries(new FormData(form));c.kind=kind;if(row)c.id=row.id;if(kind==='vote'){for(const k of ['present','yes','recused'])c[k]=Number(c[k]);}action.disabled=true;try{await save(c);}finally{action.disabled=false;}};
    return form;
  }
  async function render(root,desk='public') {
    const review=desk==='review';desk=review?'review':'public';
    const shell=node('section','sat-shell');root.replaceChildren(shell);
    const header=node('header','sat-head');
    header.append(node('p','sat-eyebrow','Proposed Texas program · § 1.2.11'),node('h1','',review?'Sustainability review desk':'Sustainability Advisory Board'),node('p','sat-lede',review?'Record a board vote and track each agency’s written response.':'Explore cultivation energy use, raise a siting concern and follow the board’s recommendations.'));
    const nav=node('nav','sat-nav');nav.setAttribute('aria-label','Sustainability board views');
    const pub=link('Public docket','#sustainability'),priv=link('Board and agency review','#sustainability/review');(review?priv:pub).setAttribute('aria-current','page');nav.append(pub,priv);header.append(nav);
    const authority=node('details','sat-card');authority.append(node('summary','','Board membership and authority'),node('p','','Seven voting members represent grid planning, air science, environmental health, agriculture, efficient buildings and two affected communities, including a rural community. Five agencies provide nonvoting technical advice.'),node('p','','The board would meet at least quarterly and publish votes, recusals and annual comparisons. The responsible agencies would publish their responses within 90 calendar days. Environmental permits remain with the responsible agencies.'),link('Read proposed § 1.2.11','#law/1.2.11'));
    const air=node('aside','sat-air');air.append(node('h2','','How siting affects air exposure'),node('p','','Traffic contributes nitrogen oxides, other exhaust pollutants and dust. Nitrogen oxides and volatile organic compounds can form ground-level ozone in sunlight. Wind, background pollution, sensitive neighbors and monitoring coverage all matter when reviewing a site.'),link('TCEQ ozone science','https://www.tceq.texas.gov/airquality/airsuccess/airsuccesscriteria'));
    const body=node('div','sat-docket'),feedback=node('p','sat-feedback');feedback.setAttribute('role','status');feedback.tabIndex=-1;
    shell.append(header);if(!review)shell.append(calculator());shell.append(feedback,body);if(review)shell.append(calculator());shell.append(air,authority);
    const local=true;
    let mode=local?'local':'hosted',state,selected=null,pending=null,busy=false,asOf='2027-03-31';
    try {state=await client(mode,desk);} catch(e) {if(e.status===401){mode='guest';state=await client(mode,desk);}else{feedback.textContent='The docket could not load. Refresh to retry.';return;}}
    if(!shell.isConnected)return;
    async function save(command) {
      if(busy)return;busy=true;
      const sig=JSON.stringify(command);
      if(!pending||pending.sig!==sig)pending={sig,packet:{version:state.version,operation:crypto.randomUUID(),command}};
      try {
        state=await client(mode,desk,pending.packet);pending=null;
        if(command.kind==='file')selected=state.cases.at(-1).id;
        if(command.date>asOf)asOf=command.date;
        draw();feedback.textContent='Saved to your practice docket.';
      } catch(e) {
        if(e.status===409){pending=null;try{state=await client(mode,desk);draw();}catch{}}
        feedback.textContent=e.message;
      } finally {busy=false;if(shell.isConnected)feedback.focus();}
    }
    function draw() {
      body.replaceChildren();
      const intro=node('section','sat-card');intro.append(node('h2','',review?'Agency response tracker':'Community docket'),node('p','sat-note',mode==='local'?'Fictional cases and observations are saved in this browser.':mode==='guest'?'Fictional cases and observations are kept for this visit.':'Fictional cases and observations are private to your signed-in account.'));
      const clock=field('Sample reporting date','asOf',null,'date',asOf);
      clock.addEventListener('change',()=>{try{asOf=day(clock.querySelector('input').value);draw();}catch(e){feedback.textContent=e.message;}});
      const actionable=state.cases.filter(r=>r.sent&&r.sent<=asOf);
      const outstanding=actionable.reduce((sum,r)=>sum+topics[r.topic].agencies.filter(a=>!r.replies[a]||r.replies[a].date>asOf).length,0);
      const overdue=actionable.filter(r=>r.due<asOf).reduce((sum,r)=>sum+topics[r.topic].agencies.filter(a=>!r.replies[a]||r.replies[a].date>asOf).length,0);
      const stats=node('div','sat-observations');stats.append(metric('Board recommendations',actionable.length,'by reporting date'),metric('Agency responses due',outstanding,'awaiting publication'),metric('Overdue responses',overdue,'past 90 calendar days'));intro.append(clock,stats);body.append(intro);
      if(!review){const opening=node('details','sat-card');opening.append(node('summary','','Raise a sample concern'),forms(null,false,asOf,save));body.append(opening);}
      const layout=node('div','sat-columns'),list=node('section','sat-card'),detail=node('section','sat-card');list.append(node('h2','','Docket records'));
      const rows=state.cases.slice().reverse();const row=rows.find(r=>r.id===selected)||rows[0];if(row)selected=row.id;
      for(const record of rows){const b=node('button','sat-row');b.type='button';b.setAttribute('aria-pressed',String(row===record));b.append(node('small','',record.id),node('strong','',topics[record.topic].title),node('span','',stage(record,asOf)));b.onclick=()=>{selected=record.id;draw();};list.append(b);}
      if(row) {
        const topic=topics[row.topic];detail.append(node('p','sat-eyebrow',row.id),node('h2','',topic.title),node('p','sat-status',stage(row,asOf)),node('h3','','Recommendation for review'),node('p','',topic.recommendation));
        if(row.sent)detail.append(node('p','sat-note','Sent '+row.sent+' · each agency response due '+row.due+'.'));
        const history=node('ul','sat-history');
        for(const i of row.inputs)history.append(node('li','',i.date+' · '+i.issue+'.'));
        for(const v of row.votes)history.append(node('li','',v.date+' · '+v.yes+' of '+v.present+' nonrecused members voted in favor. '+v.recused+' recused.'));
        detail.append(node('h3','','Public observations and votes'),history);
        if(row.sent){
          const agencyList=node('ul','sat-history');
          for(const agency of topic.agencies){
            const r=row.replies[agency],item=node('li');item.append(node('strong','',agencies[agency]),node('p','',r?r.date+' · '+responses[r.decision].label+'. '+responses[r.decision].reason+' '+responses[r.decision].timing+' '+responses[r.decision].cost:'Response due '+row.due+'.'));agencyList.append(item);
          }
          detail.append(node('h3','','Agency responses'),agencyList);
        }
        const action=forms(row,review,asOf,save);if(action)detail.append(node('h3','',review?(row.sent?'Record an agency response':'Board vote'):'Add an observation'),action);
      }
      layout.append(list,detail);body.append(layout);
    }
    draw();
  }
  scope.sustainabilityBoard={render};
})(globalThis);
