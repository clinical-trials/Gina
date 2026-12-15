(function (scope) {
  'use strict';
  const samples={
    mobility:'Illustrative condition A · mobility limitation',
    sensory:'Illustrative condition B · sensory symptoms',
    fatigue:'Illustrative condition C · functional fatigue'
  };
  const roles=['Texas resident','Texas patient or caregiver','Texas-licensed clinician'];
  const evidence=['Comparative studies and safety review','Observational studies and safety review','Uncertain benefit and safety signals'];
  const comments=['Consider the limits of the evidence','Request pediatric safety review','Consider access burdens','Consider interactions and long-term risks'];
  const requestedScopes=['Consider an adult indication within existing product limits','Consider a narrower adult indication with specialist follow-up'];
  const risks=['Potential interactions and uncertainty about long-term effects','Sedation and effects on daily functioning'];
  const interests=['No relevant financial interest in this example','Fictional research funding disclosed'];
  const safeguards=['Restrict to the specified population and review functional outcomes at each reassessment','Require specialist follow-up and review adverse events at reassessment'];
  const reasons=['Evidence supports consideration of a defined indication','Evidence remains insufficient for the requested population','Safety or interaction concerns require additional study','A narrower population and safeguards are supported'];
  const departures=['Narrower population and safeguards address the board’s concerns','Additional comparative evidence changes the benefit–risk assessment'];
  const populations=['Adults within the stated clinical criteria','Specified clinical subgroup with specialist oversight','Adults with treatment-refractory symptoms and follow-up'];
  const benefits=['Expected benefit outweighs foreseeable risks under stated safeguards','Expected benefit is uncertain even with the proposed safeguards','Expected risks outweigh benefit in the proposed population'];
  const fail=(message,status=422)=>{throw Object.assign(Error(message),{status});};
  function choose(list,value){if(!list.includes(value))fail('Select a listed sample option.');return value;}
  function day(value){
    if(typeof value!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(value))fail('Enter a valid sample date.');
    const d=new Date(value+'T00:00:00Z');
    if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)fail('Enter a valid calendar date.');
    return value;
  }
  function plus(date,n){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
  function reviewDate(effective){
    const year=Number(effective.slice(0,4))+3;
    const later=year+effective.slice(4);
    return effective.endsWith('-02-29')?year+'-02-28':later;
  }
  const initial=()=>({version:0,cases:[],operations:[]});
  const fields={
    file:['role','sample','evidence','population','request','risk','interest'],complete:[],deficiency:[],cure:['evidence'],expire:[],notice:['hearing'],
    comment:['topic'],vote:['ballots','reason'],propose:['reason','population','benefit','departure'],decline:['reason'],
    adopt:['filedRule','effective','reason','population','benefit','safeguard'],withdraw:['reason']
  };
  const seats=['Pediatric physician','Rural primary care physician','Palliative care physician','Addiction medicine physician','Specialist physician','Pharmacist','Evidence methodologist','Patient representative','Caregiver representative'];
  const ballots=['For','Against','Abstain','Recused','Absent'];
  const reviewOnly=['complete','deficiency','expire','notice','vote','propose','decline','adopt','withdraw'];
  function command(raw,desk) {
    if(!raw||!Object.hasOwn(fields,raw.kind))fail('Unknown petition action.');
    if(desk==='public'&&reviewOnly.includes(raw.kind))fail('Use the board review desk for this sample action.',403);
    if(desk==='review'&&!reviewOnly.includes(raw.kind))fail('Use the public desk for this sample action.',403);
    const keys=['kind','date',...(raw.kind==='file'?[]:['id']),...fields[raw.kind]];
    if(Object.keys(raw).some(k=>!keys.includes(k))||keys.some(k=>!Object.hasOwn(raw,k)))fail('Use the specified sample fields only.');
    const c=Object.fromEntries(keys.map(k=>[k,raw[k]]));day(c.date);
    if(c.kind!=='file' && (typeof c.id!=='string'||!/^MAB-\d{4}$/.test(c.id)))fail('Select a petition.');
    if('sample' in c)choose(Object.keys(samples),c.sample);
    if('role' in c)choose(roles,c.role);
    if('evidence' in c)choose(evidence,c.evidence);
    if('request' in c)choose(requestedScopes,c.request);
    if('risk' in c)choose(risks,c.risk);
    if('interest' in c)choose(interests,c.interest);
    if('safeguard' in c)choose(safeguards,c.safeguard);
    if('reason' in c)choose(reasons,c.reason);
    if('population' in c)choose(populations,c.population);
    if('benefit' in c)choose(benefits,c.benefit);
    if('departure' in c)choose(['Consistent with board recommendation',...departures],c.departure);
    if('topic' in c)choose(comments,c.topic);
    return c;
  }
  function next(old,payload,desk='public') {
    if(!['public','review'].includes(desk))fail('Choose a valid desk.',400);
    if(!payload||Object.keys(payload).some(k=>!['version','operation','command'].includes(k))||!Number.isSafeInteger(payload.version)||payload.version<0||typeof payload.operation!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.operation))fail('The sample operation could not be identified.',400);
    const c=command(payload.command,desk),signature=JSON.stringify([desk,c]);
    const seen=old.operations.find(o=>o.id===payload.operation);
    if(seen){if(seen.signature!==signature)fail('That receipt already records a different action.',409);return old;}
    if(payload.version!==old.version)fail('Another tab changed the docket. Refresh before trying again.',409);
    if(old.version>=800)fail('This sample docket has reached its record limit.');
    const state=JSON.parse(JSON.stringify(old));
    let row,msg;
    if(c.kind==='file'){
      if(state.cases.length>=60)fail('This sample docket has reached its petition limit.');
      row={id:'MAB-'+String(state.cases.length+1).padStart(4,'0'),sample:c.sample,filed:c.date,role:c.role,evidence:c.evidence,population:c.population,request:c.request,risk:c.risk,interest:c.interest,phase:'Received',events:[]};
      state.cases.push(row);msg='Petition received with a sample evidence packet.';
    }else{
      row=state.cases.find(r=>r.id===c.id);if(!row)fail('Select a petition on this docket.');
      if(c.date<row.events.at(-1).date)fail('The action date precedes the last docket entry.');
      const need=(...stages)=>{if(!stages.includes(row.phase))fail('That action is unavailable at this stage.');};
      switch(c.kind){
        case 'complete':need('Received');row.complete=c.date;row.phase='Complete';msg='DSHS accepted the packet for scientific review.';break;
        case 'deficiency':need('Received');row.cureDue=plus(c.date,30);row.phase='Correction requested';msg='DSHS requested the missing evidence summary. Cure due '+row.cureDue+'.';break;
        case 'cure':need('Correction requested');if(c.date>row.cureDue)fail('The correction period has expired. File a new sample petition.');row.evidence=c.evidence;row.phase='Received';msg='Petitioner supplied a corrected evidence packet.';break;
        case 'expire':need('Correction requested');if(c.date<=row.cureDue)fail('The full 30-day correction period must elapse.');row.phase='Closed incomplete';msg='DSHS closed the incomplete file. A new petition may be filed.';break;
        case 'notice':need('Complete');day(c.hearing);if(c.hearing<plus(c.date,30))fail('Allow at least 30 calendar days of public notice.');row.hearing=c.hearing;row.phase='Hearing noticed';msg='Published the de-identified notice for the '+c.hearing+' public hearing.';break;
        case 'comment':need('Hearing noticed','Rule proposed');if(row.phase==='Hearing noticed'&&c.date>row.hearing)fail('The scheduled hearing comment period has ended.');msg='Public comment recorded · '+c.topic+'.';break;
        case 'vote':{
          need('Hearing noticed');if(c.date!==row.hearing)fail('Record the vote on the noticed hearing date.');
          if(!Array.isArray(c.ballots)||c.ballots.length!==seats.length)fail('Record a vote, absence or recusal for each of the nine seats.');
          for(const v of c.ballots)choose(ballots,v);
          const participating=v=>['For','Against','Abstain'].includes(v);
          const present=c.ballots.filter(participating).length,phys=c.ballots.slice(0,5).filter(participating).length;
          const yes=c.ballots.filter(v=>v==='For').length,no=c.ballots.filter(v=>v==='Against').length,rec=c.ballots.filter(v=>v==='Recused').length;
          if(present<5||phys<3)fail('A vote requires five nonrecused members, including three physicians.');
          row.recommended=yes>present/2;row.ballots=c.ballots.slice();row.voteDate=c.date;row.phase='Recommendation issued';
          msg='Board '+(row.recommended?'recommended adding the condition':'issued no favorable recommendation')+'. Vote '+yes+' yes, '+no+' no, '+(present-yes-no)+' abstaining. '+phys+' physicians participated. '+rec+' members recused. Finding · '+c.reason+'.';break;
        }
        case 'propose':{
          need('Recommendation issued');
          if(c.benefit!==benefits[0])fail('A proposed addition requires a favorable independent benefit–risk finding.');
          if(!row.recommended&&!departures.includes(c.departure))fail('Record why the commissioner departs from the board’s recommendation.');
          if(row.recommended&&c.departure!=='Consistent with board recommendation')fail('Select the finding that matches the recorded recommendation.');
          row.proposed=c.date;row.phase='Rule proposed';msg='Commissioner opened Chapter 2001 rulemaking and published notice. '+c.reason+'. Population · '+c.population+'. Independent finding · '+c.benefit+'. '+c.departure+'.';break;
        }
        case 'decline':need('Recommendation issued');row.phase='Declined';msg='Commissioner declined rulemaking. Finding · '+c.reason+'.';break;
        case 'adopt':{
          need('Rule proposed');day(c.filedRule);day(c.effective);
          if(c.date<plus(row.proposed,30))fail('Allow at least 30 calendar days of notice before adoption.');
          if(c.filedRule<c.date)fail('The adopted rule must be filed on or after the adoption date.');
          if(c.effective<plus(c.filedRule,20))fail('For this ordinary-rule example, allow 20 days after filing for the rule to take effect.');
          if(c.benefit!==benefits[0])fail('Adoption requires a favorable independent benefit–risk finding for the requested population.');
          row.rulePopulation=c.population;row.safeguard=c.safeguard;row.reviewBy=reviewDate(c.effective);
          row.effective=c.effective;row.filedRule=c.filedRule;row.phase='Final rule adopted';msg='Commissioner adopted the sample rule after review of the comments. Filed '+c.filedRule+'. Published effective date '+c.effective+'. '+c.reason+'. Population · '+c.population+'. Independent finding · '+c.benefit+'.';break;
        }
        case 'withdraw':need('Rule proposed');row.phase='Withdrawn';msg='Commissioner withdrew the proposed rule. Finding · '+c.reason+'.';break;
      }
    }
    if(c.kind==='vote'&&!row.recommended)msg+=' Renewed review may address the record with additional comparative evidence and population-specific safety findings.';
    if(c.kind==='vote'&&c.date>plus(row.complete,120))msg+=' Recorded after the 120-day board reporting deadline.';
    if(['propose','decline'].includes(c.kind)&&c.date>plus(row.voteDate,60))msg+=' Recorded after the 60-day commissioner response deadline.';
    row.events.push({date:c.date,kind:c.kind,msg});state.version++;state.operations.push({id:payload.operation,signature});return state;
  }
  scope.boardModel={initial,next,plus};
  if(typeof document==='undefined')return;

  const local=true;
  const storage='tx-medical-board-review-v1';
  let temporary=initial();
  async function client(mode,desk,payload){
    if(mode==='offline'||mode==='guest'){
      function run(){
        const old=mode==='offline'?(JSON.parse(localStorage.getItem(storage)||'null')||initial()):temporary;
        const result=payload?next(old,payload,desk):old;
        if(payload){if(mode==='offline')localStorage.setItem(storage,JSON.stringify(result));else temporary=result;}
        return result;
      }
      return payload&&mode==='offline'&&navigator.locks?.request?navigator.locks.request(storage,run):run();
    }
    const response=await fetch('/api/board?desk='+desk,{method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',...(payload?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});
    const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||'Unable to load the sample docket.'),{status:response.status});return data;
  }
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function link(label,url,cls){const a=el('a',cls,label);a.href=url;return a;}
  function field(label,name,opts,value){
    const wrap=el('label','mb-field'),input=opts?el('select'):el('input');input.name=name;input.required=true;
    if(opts)for(const item of opts){const [v,t]=Array.isArray(item)?item:[item,item];input.add(new Option(t,v));}
    else input.type='date';
    if(value!==undefined)input.value=value;wrap.append(el('span','',label),input);return wrap;
  }
  function btn(text){const b=el('button','mb-primary',text);b.type='submit';return b;}
  const labels={file:'File sample petition',complete:'Accept complete packet',deficiency:'Request missing evidence',cure:'Supply corrected evidence',expire:'Close incomplete petition',notice:'Publish hearing notice',comment:'Record public comment',vote:'Record hearing and vote',propose:'Publish proposed rule',decline:'Decline rulemaking',adopt:'Adopt final rule',withdraw:'Withdraw proposed rule'};
  const today=()=>new Date().toISOString().slice(0,10);
  function stageActions(row,review){
    if(!review)return row.phase==='Correction requested'?['cure']:['Hearing noticed','Rule proposed'].includes(row.phase)?['comment']:[];
    return ({Received:['complete','deficiency'],'Correction requested':['expire'],Complete:['notice'],'Hearing noticed':['vote'],'Recommendation issued':['propose','decline'],'Rule proposed':['adopt','withdraw']})[row.phase]||[];
  }
  function deadline(row){
    switch(row.phase){
      case 'Received':return 'DSHS screens each filing within 15 business days.';
      case 'Correction requested':return 'Correction due by '+row.cureDue+'.';
      case 'Complete':return 'Board hearing and report due by '+plus(row.complete,120)+'.';
      case 'Hearing noticed':return 'Hearing scheduled for '+row.hearing+'. Board report due by '+plus(row.complete,120)+'.';
      case 'Recommendation issued':return 'Commissioner response due by '+plus(row.voteDate,60)+'.';
      case 'Rule proposed':return 'Earliest ordinary adoption after notice · '+plus(row.proposed,30)+'.';
      case 'Final rule adopted':return (today()<row.effective?'Adopted. The sample effective date is ':'The sample rule reached its published effective date on ')+row.effective+'. This simulation does not update CURT.';
      default:return 'This docket is closed. A new submission may present material new evidence.';
    }
  }
  async function render(root,desk='public'){
    const review=desk==='review';desk=review?'review':'public';
    const shell=el('section','mb-shell');root.replaceChildren(shell);
    const hero=el('header','mb-hero'),copy=el('div');
    copy.append(el('p','mb-kicker','Proposed Texas program'),el('h1','',review?'Medical advisory review desk':'Medical Cannabis Advisory Board'),el('p','mb-lede',review?'Screen an evidence packet, record the board’s vote and follow the commissioner’s decision.':'Ask for a qualifying condition to be considered and follow the evidence, hearing and decision.'));
    const nav=el('nav','mb-nav');nav.setAttribute('aria-label','Petition views');
    for(const [m,n,h] of [['public','Petitions & docket','#board'],['review','Board & commissioner review','#board/review']]){const a=link(n,h);if(m===desk)a.setAttribute('aria-current','page');nav.append(a);}
    hero.append(copy,nav);shell.append(hero);
    const strip=el('ol','mb-stages');strip.setAttribute('aria-label','How a condition would be added');
    for(const label of ['DSHS screening','Public hearing','Board recommendation','Commissioner rulemaking'])strip.append(el('li','',label));shell.append(strip);
    const main=el('div','mb-body'),status=el('p','mb-feedback');status.setAttribute('role','status');status.tabIndex=-1;shell.append(status,main);
    const sources=el('p','mb-sources');sources.append(link('Proposed board membership','#law/1.2.7'),document.createTextNode(' · '),link('Proposed petition and rule process','#law/1.2.8'),document.createTextNode(' · '),link('Current Texas physician request process','https://www.dshs.texas.gov/health-promotion-chronic-disease-prevention-section/low-thc-cannabis-medical-use'),document.createTextNode(' · '),link('Ordinary Texas rulemaking dates','https://www.sos.texas.gov/texreg/txreghelp.shtml'));shell.append(sources);
    let mode=local?'offline':'hosted',state,selected,action,pending,busy=false;
    try{state=await client(mode,desk);}
    catch(e){if(e.status===401){mode='guest';state=temporary;}else {status.textContent='The petition docket could not load. Reopen this page to try again.';return;}}
    if(!shell.isConnected)return;
    async function save(c){
      if(busy)return;busy=true;const signature=JSON.stringify(c);
      if(!pending||signature!==pending.signature)pending={signature,payload:{version:state.version,operation:crypto.randomUUID(),command:c}};
      const button=main.querySelector('button[type=submit]');if(button)button.disabled=true;
      try{state=await client(mode,desk,pending.payload);pending=null;if(c.kind==='file')selected=state.cases.at(-1).id;action=null;draw();status.textContent='Saved to the sample docket.';status.classList.remove('mb-error');}
      catch(e){if(e.status===409){pending=null;try{state=await client(mode,desk);draw();}catch{}}
        status.textContent=e.message;status.classList.add('mb-error');}
      finally{busy=false;if(button)button.disabled=false;if(shell.isConnected)status.focus();}
    }
    function makeForm(kind,row){
      const form=el('form','mb-form'),grid=el('div','mb-grid');
      const last=row?.events.at(-1)?.date||today();
      const min=kind==='vote'?row.hearing:kind==='adopt'?plus(row.proposed,30):kind==='expire'?plus(row.cureDue,1):last;
      grid.append(field('Simulated action date','date',null,min>last?min:last));
      if(kind==='file')grid.append(field('Petitioner role','role',roles),field('Illustrative condition','sample',Object.entries(samples)));
      if(kind==='file')grid.append(field('Requested population','population',populations),field('Requested scope','request',requestedScopes),field('Risk in sample evidence','risk',risks),field('Financial interests','interest',interests));
      if(kind==='file'||kind==='cure')grid.append(field('Sample evidence packet','evidence',evidence));
      if(kind==='comment')grid.append(field('De-identified sample comment','topic',comments));
      if(kind==='notice')grid.append(field('Public hearing date','hearing',null,plus(last,30)));
      if(['propose','decline','adopt','withdraw','vote'].includes(kind))grid.append(field('Recorded finding','reason',reasons));
      if(['adopt','propose'].includes(kind))grid.append(field('Population under review','population',populations),field('Independent benefit–risk finding','benefit',benefits));
      if(kind==='propose')grid.append(field('Response to the board','departure',row.recommended?['Consistent with board recommendation']:departures));
      if(kind==='adopt')grid.append(field('Safeguards and outcome monitoring','safeguard',safeguards),field('Filing date with secretary of state','filedRule',null,min>last?min:last),field('Ordinary rule effective date','effective',null,plus(min>last?min:last,20)));
      if(kind==='vote'){
        const preset=['For','For','For','For','Absent','For','Against','Against','Recused'];
        seats.forEach((seat,index)=>grid.append(field(seat,'seat'+index,ballots,preset[index])));
      }
      form.append(grid,btn(labels[kind]));form.onsubmit=e=>{e.preventDefault();const c=Object.fromEntries(new FormData(form));if(kind==='vote')c.ballots=seats.map((seat,i)=>{const value=c['seat'+i];delete c['seat'+i];return value;});c.kind=kind;if(row)c.id=row.id;save(c);};return form;
    }
    function draw(){
      main.replaceChildren();
      main.append(el('p','mb-demo',mode==='guest'?'Fictional review. This visit’s sample docket is held in memory.':mode==='offline'?'Fictional review. Sample petitions are saved in this browser.':'Fictional review. Your sample docket is private to your signed-in account. No personal medical details are needed.'));
      const guidance=el('details','mb-intake');guidance.append(el('summary','','Board membership, deadlines and evidence'),el('p','','Five Texas physicians bring pediatric, rural, palliative, addiction and specialty perspectives. A pharmacist, an evidence methodologist, a patient and a caregiver complete the nine seats. Conflicted members recuse themselves. A vote requires five nonrecused members, including three physicians.'),el('p','','A Texas resident, patient, caregiver or Texas-licensed clinician may file without a fee. The proposed review examines benefits, harms, alternatives and the population affected. The public docket omits personal medical information.'),el('p','','DSHS screens the packet within 15 business days. A petitioner has 30 calendar days to fix omissions. The board gives at least 30 days’ public hearing notice and reports within 120 days of completeness. The commissioner responds within 60 days and provides at least 30 days of public rule notice before ordinary adoption.'));main.append(guidance);
      if(!review){const intake=el('details','mb-intake');intake.open=!state.cases.length;intake.append(el('summary','','File a sample petition'),makeForm('file'));main.append(intake);}
      const grid=el('div','mb-columns'),ledger=el('section','mb-card'),detail=el('section','mb-card');
      ledger.append(el('h2','','Petition docket'),el('p','mb-small',state.cases.length+' practice record'+(state.cases.length===1?'':'s')));
      const rows=state.cases.slice().reverse();if(!rows.length){ledger.append(el('p','','A petition appears here when a sample filing is received.'));if(review)ledger.append(link('File the first sample petition','#board'));}
      let row=rows.find(r=>r.id===selected)||rows[0];if(row)selected=row.id;
      for(const r of rows){const b=el('button','mb-row');b.type='button';b.setAttribute('aria-pressed',String(r===row));b.append(el('span','mb-id',r.id),el('strong','',samples[r.sample]),el('span','mb-tag',r.phase));b.onclick=()=>{selected=r.id;action=null;draw();};ledger.append(b);}
      if(row){
        detail.append(el('div','mb-kicker',row.id),el('h2','',samples[row.sample]),el('p','mb-small',row.phase+' · '+row.evidence),el('p','mb-rule',deadline(row)));
        if(row.population){const packet=el('details','mb-rollcall');packet.append(el('summary','','Petition scope and evidence'),el('p','',row.request+'. '+row.population+'.'),el('p','','Evidence packet · '+row.evidence+'. Known risks · '+row.risk+'. '+row.interest+'.'));detail.append(packet);}
        if(row.rulePopulation){detail.append(el('p','mb-rule','Rule scope · '+row.rulePopulation+'. '+row.safeguard+'. Reassessment due by '+row.reviewBy+'.'));}
        const actions=stageActions(row,review);if(actions.length){if(!actions.includes(action))action=actions[0];const bar=el('div','mb-choices');for(const k of actions){const b=el('button','',labels[k]);b.type='button';b.setAttribute('aria-pressed',String(k===action));b.onclick=()=>{action=k;draw();};bar.append(b);}detail.append(el('h3','',review?'Review action':'Petitioner action'));if(actions.length>1)detail.append(bar);detail.append(makeForm(action,row));}
        if(row.ballots){const votes=el('details','mb-rollcall');votes.append(el('summary','','Recorded votes and recusals'));const roll=el('ul');seats.forEach((seat,i)=>roll.append(el('li','',seat+' · '+row.ballots[i])));votes.append(roll);detail.append(votes);}
        detail.append(el('h3','','Docket history'));const list=el('ol','mb-history');
        for(const v of row.events.slice().reverse()){const li=el('li');li.append(el('time','mb-id',v.date),el('span','',v.msg));list.append(li);}detail.append(list);
      }else{
        detail.append(el('h2','','Who can add a condition?'),el('p','','The proposed nine-member medical board would hear petitions and publish its findings after a public vote. The HHSC executive commissioner would decide whether to pursue a rule, take public comment and publish the outcome.'),el('p','mb-rule','An effective final rule is required before a new indication qualifies.'));
      }
      grid.append(ledger,detail);main.append(grid);
    }
    draw();
  }
  scope.medicalBoard={render};
})(globalThis);
