(function(scope){
  'use strict';
  const steps=[
    {id:'grow',title:'Identify the harvest',owner:'Producer',description:'The producer gives the harvest a source lot number and records its origin and weight. The regulator checks the evidence before the lot can leave for a commercial kitchen.',record:'Harvest lot and source clearance',sections:['1.3.3','1.3.12'],actions:[['producer','registerInput','Register a source lot'],['regulator','clearInput','Review a source lot']]},
    {id:'ship',title:'Ship to the kitchen',owner:'Producer and courier',description:'The producer names the licensed kitchen, identifies the source lot, weighs the shipment and records its seal. The courier confirms the seal at dispatch. Each party signs its own custody entry.',record:'Producer-to-kitchen transfer manifest',sections:['1.3.6','1.3.12'],actions:[['producer','createInputManifest','Prepare an incoming-material manifest'],['courier','dispatchManifest','Record dispatch']]},
    {id:'receive',title:'Receive and reconcile',owner:'Commercial kitchen',description:'Staff at the licensed kitchen compare the observed quantity, seal and condition with the manifest. A broken seal or mismatched weight puts the shipment on hold for investigation.',record:'Signed receipt or discrepancy hold',sections:['1.3.12'],actions:[['manufacturer','receiveManifest','Receive a shipment'],['regulator','resolveManifest','Review a discrepancy']]},
    {id:'make',title:'Record the finished batch',owner:'Commercial kitchen',description:'The manufacturer links each source manifest to a new finished batch. The batch record reconciles material used, yield and waste and identifies the permitted presentation, independent laboratory and receiving retailer.',record:'Batch record with parent manifest IDs',sections:['1.3.12'],actions:[['manufacturer','manufactureBatch','Record a finished batch']]},
    {id:'test',title:'Test and release',owner:'Independent laboratory and regulator',description:'The laboratory tests the finished batch in its final product form. The regulator reviews the certificate and packaging evidence. Product remains on hold until it meets the release requirements.',record:'Certificate of analysis and release decision',sections:['1.3.4','1.3.12'],actions:[['lab','recordTest','File a laboratory certificate'],['regulator','releaseLot','Review a finished batch']]},
    {id:'sell',title:'Verify the handoff',owner:'Kitchen, courier and retailer',description:'The released batch travels to the retailer on an outbound manifest. Before dispensing, the retailer checks the active prescription, authorized recipient, product and remaining balance. A recall can be traced back to the original input.',record:'Outbound manifest, retail receipt and dispensing record',sections:['1.3.5','1.3.6','1.3.12'],actions:[['manufacturer','createFinishedManifest','Prepare the retail transfer'],['courier','dispatchManifest','Record dispatch'],['retailer','receiveManifest','Receive a finished batch'],['retailer','handoff','Verify patient handoff']]}
  ];
  function e(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function a(label,href,cls){const n=e('a',label,cls);n.href=href;return n;}
  function render(root,id,role){
    const index=Math.max(0,steps.findIndex(s=>s.id===id)),step=steps[index];
    const wrap=e('section',null,'chain-guide'),intro=e('header',null,'page-intro');
    intro.append(e('div','Proposed product oversight','eyebrow'),e('h1','Follow a product from plant to sale'),e('p','Explore how Texas would trace a cannabis-derived product through a licensed commercial kitchen. Flower dispensed without manufacturing follows the flower testing and release pathway.'));
    const layout=e('div',null,'chain-layout'),nav=e('nav',null,'chain-steps');nav.setAttribute('aria-label','Stages from harvest to patient');
    for(const [i,s] of steps.entries()){
      const x=a('', '#trace/'+s.id);x.append(e('span',String(i+1)),e('b',s.title));if(i===index)x.setAttribute('aria-current','step');nav.append(x);
    }
    const detail=e('article',null,'chain-detail');detail.append(e('small','STEP '+(index+1)+' OF '+steps.length+'   ·   '+step.owner.toUpperCase()),e('h2',step.title),e('p',step.description));
    const receipt=e('section',null,'chain-evidence');receipt.append(e('h3','Record to verify'),e('p',step.record));detail.append(receipt);
    if(['ship','receive','make'].includes(step.id)){
      const sample=e('details',null,'chain-sample');sample.append(e('summary','See a fictional transfer manifest'));
      const dl=e('dl');for(const [k,v] of [['Source lot','HARVEST-017'],['Manifest','MANIFEST-024'],['Sender → recipient','Licensed producer → licensed commercial kitchen'],['Material and weight','Harvest input · 100 g declared at dispatch'],['Custody checks','Pickup time and sender signature, courier and seal, arrival time, observed weight and receiver signature'],['Discrepancy','If only 98 g arrives, hold the shipment and document the difference.']])dl.append(e('dt',k),e('dd',v));sample.append(dl);detail.append(sample);
    }
    const controls=e('div',null,'actions');
    for(const [r,task,title] of step.actions)if(r===role)controls.append(a(title,'#compliance/'+r+'/'+task,'btn primary'));
    for(const n of step.sections)controls.append(a('Read § '+n,'#law/'+n,'btn'));
    detail.append(controls);
    const pager=e('nav',null,'chain-pager');pager.setAttribute('aria-label','Move between stages');
    if(index>0)pager.append(a('← '+steps[index-1].title,'#trace/'+steps[index-1].id));
    if(index<steps.length-1)pager.append(a(steps[index+1].title+' →','#trace/'+steps[index+1].id));
    detail.append(pager);layout.append(nav,detail);wrap.append(intro,layout);root.replaceChildren(wrap);
  }
  const services=[
    ['Find a participating physician','Search for clinicians in the current program.','#physicians','doctor care directory'],
    ['Continue my treatment','See what the proposal would mean for an existing prescription.','#rules/care','patient continuity medication'],
    ['What would change in Texas?','Read answers about the current program and the proposal.','#faq','frequently asked questions law public'],
    ['Follow a product from plant to sale','See how growers, commercial kitchens and retailers would document each handoff.','#trace','manifest batch flower product manufacturer processing tracking kitchen'],
    ['Read the proposed law','Browse numbered sections and download the legislative draft.','#law','bill legislation PDF'],
    ['Report an adverse event','Open the practice reporting form for a safety concern.','#safety','illness reaction injury side effect product'],
    ['Child or pet exposure','Find the correct emergency contact and immediate steps.','#family','poison emergency family'],
    ['Explore the policy timeline','Follow the milestones and read the original documents.','#timeline','history 1970 1972 2015 2019'],
    ['Petition for a qualifying condition','See how the medical advisory process would work.','#board','medical advisory public comment petition'],
    ['Review cultivation impacts','Explore electricity use, air quality and the community docket.','#sustainability','environment energy public observation']
  ];
  function finder(root){
    const head=e('div',null,'finder-head'),copy=e('div');copy.append(e('h2','What do you need to do?'));
    const label=e('label','Find a public service'),input=e('input');input.type='search';input.placeholder='Try “physician” or “product tracking”';input.setAttribute('aria-label','Search public services');label.append(input);head.append(copy,label);
    const results=e('div',null,'finder-results'),status=e('p',null,'finder-count');status.setAttribute('role','status');
    const more=e('button','Show all public services','finder-more');more.type='button';let expanded=false;
    function update(){
      const words=input.value.toLowerCase().trim().split(/\s+/).filter(Boolean),matched=services.filter(row=>words.every(w=>row.join(' ').toLowerCase().includes(w)));
      const rows=words.length||expanded?matched:matched.slice(0,4);results.replaceChildren();
      for(const [title,desc,href] of rows){const n=a('',href);n.append(e('strong',title),e('span',desc));results.append(n);}
      status.textContent=words.length?(matched.length?matched.length+' matching service'+(matched.length===1?'':'s'):'No service matches. Try a shorter word, such as “care”.'):'';
      more.hidden=!!words.length;more.textContent=expanded?'Show fewer services':'Show all public services';more.setAttribute('aria-expanded',String(expanded));
    }
    more.onclick=()=>{expanded=!expanded;update();};input.oninput=update;root.append(head,status,results,more);update();
  }
  scope.publicServices={render,finder};
})(globalThis);
