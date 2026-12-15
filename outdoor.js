(function (scope) {
  'use strict';
  const controls = {
    open:'Entirely open sides and verified measured site plan',
    local:'Local opt-in, notice and site clearances verified',
    access:'Separate accessible route and protected employee stations',
    medical:'21+ medical entry and own metered product controls',
    smoke:'No combustion, tobacco, outside product or unapproved device',
    plan:'Worker, incident, weather, transportation and waste plans',
    wind:'No drift, hazard or unresolved exposure complaint'
  };
  function inspect(state, command, id) {
    const retail=state.licenses.find(x=>x.id===command.retailer);
    if(!retail || retail.status!=='Active' || retail.channel==='Adult-use simulation' || retail.role!=='Retailer') throw Error('An active medical retail license is required.');
    const records=state.outdoor || (state.outdoor=[]);
    const prior=records.filter(x=>x.retailer===retail.id).at(-1);
    let status='',findings=[];
    if(command.action==='hold') {
      if(prior?.status!=='Active') throw Error('Only an active endorsement can be placed on hold.');
      status='Regulatory hold';findings=['Inspection or exposure review required.'];
    } else {
      if(command.action!=='inspect') throw Error('Select a valid review action.');
      if(!Number.isInteger(command.distance)||command.distance<0||command.distance>10000||!Number.isInteger(command.aqi)||command.aqi<0||command.aqi>500) throw Error('Enter valid setback and air quality readings.');
      for(const [key,description] of Object.entries(controls)) if(command[key]!==true) findings.push(description);
      if(command.distance<50) findings.push('Less than 50 feet to a protected receptor');
      if(command.aqi>=101) findings.push('AQI requires closure');
      if(prior?.status==='Regulatory hold' && command.clearance!==true) findings.push('Written DPS clearance required after regulatory hold');
      status=findings.length ? (prior && prior.status!=='Needs correction'?'Regulatory hold':'Needs correction') : 'Active';
    }
    const measurements=command.action==='inspect'?{distance:command.distance,aqi:command.aqi,checks:Object.fromEntries(Object.keys(controls).map(k=>[k,command[k]===true])),clearance:command.clearance===true}:{};
    records.push({id,retailer:retail.id,status,findings,...measurements});
    return id+' · '+retail.id+' outdoor endorsement · '+status+'.';
  }
  scope.outdoorModel={inspect};
  if(typeof document==='undefined') return;
  async function render(root) {
    const data=await scope.caseStore.read();
    const options=data.state.licenses.filter(r=>r.role==='Retailer'&&r.status==='Active'&&r.channel!=='Adult-use simulation');
    const history=(data.state.outdoor||[]).slice().reverse();
    root.innerHTML='<div class="bench-shell"><h2>Outdoor endorsement</h2><p class="bench-intro">Inspect a fictional medical retailer’s outdoor use area. A hold applies to the endorsement. Check the site, boundaries and exposure controls before approval or reopening.</p><div class="bench-columns"><form class="bench-card"><div class="bench-card-head"><h3>Site inspection</h3></div><div class="bench-grid"><label class="bench-field">Medical retailer<select name="retailer"></select></label><label class="bench-field">Action<select name="action"><option value="inspect">Inspect or reinspect</option><option value="hold">Issue regulatory hold</option></select></label></div><fieldset class="bench-group" id="outdoor-controls"><legend>Inspection evidence</legend><div class="bench-grid"><label class="bench-field">Nearest protected receptor (feet)<input type="number" min="0" max="10000" name="distance" value="65" required></label><label class="bench-field">Current air quality index<input type="number" min="0" max="500" name="aqi" value="45" required></label></div>'+Object.entries(controls).map(([k,v])=>'<label class="bench-check"><input name="'+k+'" type="checkbox">'+v+'</label>').join('')+'<label class="bench-check"><input type="checkbox" name="clearance">Written clearance after a regulatory hold</label></fieldset><button class="bench-submit">Record decision</button><p class="bench-feedback" role="status"></p></form><section class="bench-card"><h3>Inspection history</h3><ul class="bench-records"></ul><a class="bench-link" href="#rules/licenses">Read § R.08</a></section></div></div>';
    const form=root.querySelector('form'),el=form.elements,list=root.querySelector('ul');
    options.forEach(r=>el.retailer.add(new Option(r.name+' · '+r.id,r.id)));
    const box=(parent,tag,msg)=>{const x=document.createElement(tag);x.textContent=msg;parent.appendChild(x);return x;};
    if(!history.length)box(list,'li','No inspection recorded yet.').className='bench-empty';
    for(const item of history) {
      const row=box(list,'li','');row.className='bench-record';box(row,'strong',item.status+' · '+item.retailer);box(row,'small',item.id+' · '+(item.findings.join(' / ')||'All inspection controls verified.'));
    }
    el.action.onchange=()=>root.querySelector('fieldset').disabled=el.action.value==='hold';
    form.onsubmit=async e=>{
      e.preventDefault();const submit=form.querySelector('button');submit.disabled=true;
      const cmd={type:'outdoor',retailer:el.retailer.value,action:el.action.value,distance:el.distance.valueAsNumber,aqi:el.aqi.valueAsNumber,clearance:el.clearance.checked};
      for(const k of Object.keys(controls))cmd[k]=el[k].checked;
      try{await scope.caseStore.submit(cmd,data.version);await render(root);const msg=root.querySelector('[role=status]');msg.classList.add('bench-success');msg.textContent='Decision saved to the inspection history.';}
      catch(error){const msg=form.querySelector('[role=status]');msg.classList.add('bench-error');msg.textContent=error.message;submit.disabled=false;}
    };
  }
  scope.outdoorDesk={render};
})(globalThis);
