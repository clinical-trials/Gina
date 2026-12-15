/* Fictional regulatory workbench. All times and people are simulation fixtures. */
(function (scope) {
  'use strict';
  const catalog = Object.freeze({
    rules: 'TX proposal 2.0',
    day: '2026-12-14',
    roles: ['Producer', 'Laboratory', 'Retailer', 'Courier'],
    products: {
      flower: {name:'Metered flower', route:'Metered flower', weight:0.5, maxDose:5},
      oral: {name:'Metered oral solution', route:'Oral', weight:0, maxDose:10},
      compound:{name:'Continuity compound · 1% THC / 10% CBD',route:'Oral',weight:.5,maxDose:5}
    },
    sites: {
      west: {name:'West terrace', method:'Outdoor', road:'Air review complete', distance:1450, grid:0.38},
      north: {name:'North glasshouse', method:'Greenhouse', road:'Air review complete', distance:720, grid:0.38},
      east: {name:'East interchange', method:'Indoor', road:'Inside proposed exclusion zone', distance:360, grid:0.38}
    },
    people: {
      'PAT-041': {label:'PAT-041 · active adult patient',active:true,guardian:false,order:'RX-041',phys:'MD-014',product:'oral',start:40},
      'PAT-062': {label:'PAT-062 · guardian pickup',active:true,guardian:true,order:'RX-062',phys:'MD-014',product:'flower',start:24},
      'PAT-077': {label:'PAT-077 · expired medical order',active:false,guardian:false,order:'RX-077',phys:'MD-014',product:'oral',start:20},
      'PAT-093': {label:'PAT-093 · continuity compound order',active:true,guardian:false,order:'RX-093',phys:'MD-014',product:'compound',start:20},
      'PAT-085': {label:'PAT-085 · active flower order',active:true,guardian:false,order:'RX-085',phys:'MD-014',product:'flower',start:24}
    },
    packaging:{presentation:['Approved nonconfectionery presentation','Gummy, candy or confectionery','Snack or branded-food lookalike'],protocol:['Matched child-resistant and senior-friendly qualification','Missing or mismatched package qualification'],seal:['Tamper evidence and remaining-dose protection verified','Broken or unverified seal or reclosure'],label:['Matched dose, route, strength, warnings and accessible label','Missing warning, quantity mismatch or unreadable label']},
    metals:['lead','arsenic','cadmium','mercury'],
    metalLimits:{flower:{lead:.5,arsenic:.2,cadmium:.2,mercury:.1},oral:{lead:.5,arsenic:1.5,cadmium:.5,mercury:3},compound:{lead:.5,arsenic:1.5,cadmium:.5,mercury:3}},
    pesticideLimit:{flower:.1,oral:9,compound:9},
    leadOfficer:{licensing:'Licensing reviewer',laboratory:'Laboratory reviewer',dispensing:'Dispensing officer',delivery:'Courier reviewer',audits:'CPA reviewer',environment:'Environmental reviewer',finance:'Financial reviewer',personal:'Permit reviewer',clinical:'Clinical reviewer',enforcement:'Enforcement reviewer'}
  });
  function fail(message) { throw new Error(message); }
  function need(condition,message) { if (!condition) fail(message); }
  function pick(value,allowed,label) { need(allowed.includes(value),'Choose a listed '+label+'.'); return value; }
  function amount(value,min,max,label,integer) {
    need(typeof value==='number' && Number.isFinite(value) && value>=min && value<=max && (!integer || Number.isInteger(value)),label+' must be '+(integer?'a whole number ':'')+'between '+min+' and '+max+'.');
    return value;
  }
  function checked(value,label) { need(value===true,label); }
  function get(rows,id,label) { return rows.find(row=>row.id===id) || fail('Select a valid '+label+'.'); }
  function license(s,id,role) { const l=get(s.licenses,id,'license'); need(l.role===role && l.status==='Active','An active '+role.toLowerCase()+' credential is required.'); return l; }
  function product(key) { pick(key,Object.keys(catalog.products),'product'); return catalog.products[key]; }
  function evidence(identity,field) { return identity+':'+field; }
  const copy = value=>JSON.parse(JSON.stringify(value));
  // The simulated month and dates are fixed so that notice and repeat calculations replay identically.
  const incidents={
    'EV-R01':{name:'Retailer · incomplete custody acknowledgement',target:'RET-301',role:'Retailer',duty:'Custody documentation',group:'HANDOFF-140',severity:'Minor',when:'2026-12-14'},
    'EV-R02':{name:'Retailer · same handoff, second database row',target:'RET-301',role:'Retailer',duty:'Custody documentation',group:'HANDOFF-140',severity:'Minor',when:'2026-12-14'},
    'EV-R03':{name:'Retailer · unresolved eligibility match',target:'RET-301',role:'Retailer',duty:'Eligibility validation',group:'HANDOFF-145',severity:'Major',when:'2026-12-14'},
    'EV-D01':{name:'Courier · missing package with unresolved reconciliation',target:'COU-404',role:'Courier',duty:'Custody reconciliation',group:'ROUTE-440',lot:'LOT-216',severity:'Major',when:'2026-12-14',diversion:'Discrepancy'},
    'EV-D02':{name:'Courier · suspected deliberate diversion',target:'COU-404',role:'Courier',duty:'Diversion prevention',group:'ROUTE-444',lot:'LOT-216',severity:'Critical',when:'2026-12-14',diversion:'Suspected'},
    'EV-D03':{name:'Courier · later separate suspected diversion',target:'COU-404',role:'Courier',duty:'Diversion prevention',group:'ROUTE-842',lot:'LOT-215',severity:'Critical',when:'2027-06-14',diversion:'Suspected'},
    'EV-D04':{name:'Home permit · alleged transfer outside household',target:'PPL-DEMO2',role:'Personal permit',duty:'Diversion prevention',group:'HOUSE-02-TRANSFER',severity:'Critical',when:'2026-12-14',diversion:'Suspected'},
    'EV-R04':{name:'Retailer · later independent eligibility event',target:'RET-301',role:'Retailer',duty:'Eligibility validation',group:'HANDOFF-345',severity:'Major',when:'2027-06-14'},
    'EV-P01':{name:'Producer · critical contamination notification',target:'PRO-101',role:'Producer',duty:'Contamination response',group:'EXPOSURE-216',lot:'LOT-216',severity:'Critical',when:'2026-12-14'},
    'EV-L01':{name:'Lab · unsupported metal method release',target:'LAB-202',role:'Laboratory',duty:'Method quality',group:'ASSAY-120',severity:'Major',when:'2026-12-14'},
    'EV-C01':{name:'Courier · missing seal log',target:'COU-404',role:'Courier',duty:'Custody documentation',group:'ROUTE-420',severity:'Minor',when:'2026-12-14'},
    'EV-H01':{name:'Home permit · inventory discrepancy',target:'PPL-DEMO2',role:'Personal permit',duty:'Residential inventory',group:'HOUSE-02-COUNT',severity:'Minor',when:'2026-12-14'},
    'EV-M01':{name:'Physician · documentation and follow-up',target:'MD-014',role:'Physician',duty:'Clinical documentation',group:'CHART-140',severity:'Major',when:'2026-12-14'}
  };
  function enforcementSeed() {
    const prior=(id,target,duty,finalDate,stage)=>({id,target,duty,finalDate,stage,group:id,severity:'Minor',status:stage,history:true,restriction:false,stageDay:0,events:[]});
    return [
      prior('PRIOR-011','RET-301','Custody documentation','2025-07-10','Final'),
      prior('PRIOR-012','PRO-101','Contamination response','2025-11-19','Final'),
      prior('PRIOR-013','RET-301','Eligibility validation','2026-10-01','Appeal pending'),
      prior('PRIOR-014','COU-404','Custody documentation','2024-01-05','Final'),
      prior('PRIOR-015','LAB-202','Method quality','2026-03-01','Reversed'),
      prior('PRIOR-016','LAB-202','Method quality','2026-04-01','Stayed')
    ];
  }
  const rulesFor={
    Minor:[{plan:30,period:'calendar days',min:0,max:0,action:'Written warning and cure'},{plan:15,period:'calendar days',min:0,max:500,action:'Cure and reinspection'}],
    Major:[{plan:10,period:'business days',min:0,max:1500,action:'Targeted hold and correction'},{plan:5,period:'business days',min:500,max:3000,action:'Restricted privilege and correction'}],
    Critical:[{plan:0,period:'immediate',min:1000,max:5000,action:'Stop affected work and hold or recall product'},{plan:0,period:'immediate',min:2500,max:5000,action:'Stop affected work and review possible revocation'}]
  };
  function policyFor(records,incident){
    const cutoff=new Date(incident.when+'T00:00:00Z');cutoff.setUTCMonth(cutoff.getUTCMonth()-24);
    const prior=records.filter(r=>r.target===incident.target && r.duty===incident.duty && r.group!==incident.group && ['Final','Closed'].includes(r.stage) && r.finalDate && r.finalDate>=cutoff.toISOString().slice(0,10) && r.finalDate<incident.when);
    const band=copy(rulesFor[incident.severity][prior.length?1:0]);
    if(['Personal permit','Physician'].includes(incident.role)){band.min=0;band.max=0;}
    return {...band,prior:prior.map(x=>x.id),occurrence:prior.length?'Second or subsequent':'First'};
  }
  function asDay(start,elapsed){const d=new Date(start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+elapsed);return d.toISOString().slice(0,10);}
  function weekdayCount(start,days){
    let n=0;for(let i=1;i<=days;i++){const v=asDay(start,i),d=new Date(v+'T00:00:00Z').getUTCDay();if(d>0 && d<6 && !['2026-12-24','2026-12-25','2027-01-01','2027-01-18','2027-06-19','2027-07-05'].includes(v))n++;}return n;
  }
  function restricted(s,target,lot){return (s.enforcement||[]).some(r=>r.target===target && r.restriction===true && (!r.lot || r.lot===lot || r.band?.prior?.length || r.diversion==='Substantiated'));}
  function enforceOpen(s,c,id){
    const template=pick(c.incident,Object.keys(incidents),'documented incident'),v=incidents[template];
    checked(c.evidence,'Verify independent evidence and service of the written notice with hearing rights.');
    need(!s.enforcement.some(r=>r.target===v.target && r.group===v.group),'The occurrence or related lot already has a case. Add evidence to the existing record.');
    const band=policyFor(s.enforcement,v), emergency=v.severity==='Critical';
    if(emergency)checked(c.emergency,'A signed, specific imminent-danger finding is required.');
    const restrictions=v.severity!=='Minor' && v.role!=='Physician';
    const referrals=v.role==='Physician'?['Texas Medical Board']:v.severity==='Critical'?['DSHS health review','DPS recall coordination']:v.role==='Laboratory'?['Laboratory scope reviewer']:[];
    const row={...v,id,incident:template,stage:'Notice served',stageDay:0,band,restriction:restrictions,emergency,hearing:false,emergencyHearing:false,plan:false,reinspected:false,fine:null,referrals,notice:id+'-N',events:[{step:'Notice served',day:0}]};
    if(v.diversion)row.reconcile='Count stock, match manifests and preserve custody records';
    if(emergency && v.lot){const lot=get(s.lots,v.lot,'affected lot');lot.status='Recalled';lot.trace=s.sales.filter(x=>x.lot===v.lot && x.status!=='Returned').map(x=>x.id);}
    s.enforcement.push(row);return id+' · notice served for '+row.target+'; '+band.occurrence.toLowerCase()+' occurrence.';
  }
  function enforceStep(s,c){
    const r=get(s.enforcement,c.id,'enforcement case');need(!r.history,'Historical evidence is read-only.');
    const step=pick(c.step,['Record reconciliation','Refer supporting evidence','File corrective plan','Request hearing','Record hearing','Record emergency hearing','Enter final order','Dismiss allegation','File appeal','Stay challenged order','Affirm on review','Reverse on review','Verify cure and reinspection','Close case'],'case step');
    const days=amount(c.day,r.stageDay,365,'Elapsed calendar days',true);checked(c.evidence,'Record the reviewer’s evidence for this step.');
    const open=['Notice served','Hearing pending','Hearing held'].includes(r.stage);
    if(step==='Record reconciliation'){
      need(open && r.diversion && !r.reconciled,'Select an unresolved inventory or diversion case.');
      r.reconciled=pick(c.conclusion,['Unresolved difference','Documented inventory error','Evidence supports deliberate transfer'],'reconciliation result');
    } else if(step==='Refer supporting evidence'){
      need(open && r.reconciled==='Evidence supports deliberate transfer','Document supporting evidence before referring a suspected transfer.');
      need(!r.referrals.includes('Law enforcement evidence review'),'The evidence referral is already recorded.');
      r.referrals.push('Law enforcement evidence review');
    } else if(step==='File corrective plan'){
      need((open||r.stage==='Final')&&!r.plan,'The case cannot receive another initial plan.');r.plan=true;
      const elapsed=r.band.period==='business days'?weekdayCount(r.when,days):days;r.planLate=r.band.plan>0 && elapsed>r.band.plan;
    } else if(step==='Request hearing'){
      need(r.stage==='Notice served' && days<=20,'Request an ordinary hearing within the modeled 20-calendar-day response period.');r.stage='Hearing pending';
    } else if(step==='Record hearing'){
      need(r.stage==='Hearing pending','A timely hearing request must be on file.');r.hearing=true;r.stage='Hearing held';
    } else if(step==='Record emergency hearing'){
      need(r.emergency && !r.emergencyHearing && open,'No emergency hearing is outstanding.');r.emergencyHearing=true;r.emergencyLate=weekdayCount(r.when,days)>10;
    } else if(step==='Enter final order'){
      need(open && r.stage!=='Hearing pending' && (r.hearing || days>20 || c.waiver===true),'Wait for the response period, record a hearing, or document a voluntary written waiver.');
      if(r.emergency)need(r.emergencyHearing || c.waiver===true,'Record the prompt emergency hearing or written waiver.');
      r.band=policyFor(s.enforcement,r);
      const mitigation=pick(c.mitigation,['Reasoned decision','Documented corrective action','Documented inability to pay','Other supported mitigation'],'decision basis');
      const fee=amount(c.fine,0,Math.min(r.band.max,5000),'Discretionary assessment (USD)');
      need(fee>=r.band.min || mitigation!=='Reasoned decision','A below-range amount requires a supported mitigating finding.');
      const action=pick(c.outcome,['Warning or corrective order','Limited privilege restriction','Continue targeted stop','Supervised surrender','Refer for revocation review'],'final action');
      if(action==='Supervised surrender')need(r.role==='Personal permit','Supervised residential surrender applies only to the home permit.');
      if(action==='Refer for revocation review')need(r.severity==='Critical' && r.band.prior.length,'Revocation review requires a critical repeat on this schedule.');
      if(r.role==='Physician')need(action==='Warning or corrective order','Clinical discipline belongs to the Texas Medical Board.');
      if(r.severity==='Minor')need(action==='Warning or corrective order','Use the minor corrective and reinspection schedule.');
      if(r.diversion){
        need(r.reconciled,'Complete inventory and manifest reconciliation before an adverse finding.');
        if(r.diversion==='Suspected'){
          need(r.reconciled==='Evidence supports deliberate transfer' && c.finding===true,'An intentional diversion finding requires corroborated evidence and a signed adjudicative determination. Dismiss an unsubstantiated allegation.');
          r.diversion='Substantiated';
          r.aggravation=pick(c.aggravation,['None established','Coercion documented','Involvement of a child documented'],'aggravating finding');
          if(r.role==='Personal permit')need(['Limited privilege restriction','Continue targeted stop','Supervised surrender','Refer for revocation review'].includes(action)||mitigation!=='Reasoned decision','Record surrender, permit restriction or reasoned mitigation for a substantiated home transfer.');
          if(r.role!=='Personal permit'){
            const presumption=r.band.prior.length?'Refer for revocation review':'Limited privilege restriction';
            need(action===presumption || mitigation!=='Reasoned decision','A departure from the presumptive diversion response requires a reasoned mitigating finding.');
          }
        } else need(r.reconciled!=='Documented inventory error','Dismiss a resolved discrepancy or open a distinct supported recordkeeping case.');
      }
      r.finalDate=asDay(r.when,days);r.stage='Final';r.fine=fee;r.basis=mitigation;r.outcome=action;
      if(action==='Limited privilege restriction'||action==='Continue targeted stop')r.restriction=true;
    } else if(step==='Dismiss allegation'){
      need(open,'Only an unresolved allegation can be dismissed.');r.stage='Dismissed';r.restriction=false;
    } else if(step==='File appeal'){
      need(r.stage==='Final','An appeal requires a final order.');checked(c.timely,'Verify timeliness under the governing appeal or rehearing rule.');r.stage='Appeal pending';
    } else if(step==='Stay challenged order'){
      need(r.stage==='Appeal pending','A challenged order must be pending.');r.stage='Stayed';r.restriction=false;
    } else if(step==='Affirm on review'||step==='Reverse on review'){
      need(['Appeal pending','Stayed'].includes(r.stage),'An appeal or stay is required.');
      if(step==='Reverse on review'){r.stage='Reversed';r.restriction=false;r.fine=0;}
      else {r.stage='Final';r.finalDate=asDay(r.when,days);r.restriction=r.severity!=='Minor' && r.role!=='Physician' && !r.reinspected;}
    } else if(step==='Verify cure and reinspection'){
      need(r.plan && !r.reinspected && !['Dismissed','Reversed','Closed'].includes(r.stage),'File a corrective plan before documenting the verified cure.');
      r.reinspected=true;r.restriction=false;
    } else {
      need(r.stage==='Final' && r.plan && r.reinspected,'A final order, corrective plan and verified cure are required to close.');r.stage='Closed';r.restriction=false;
    }
    r.stageDay=days;r.events.push({step,day:days});return r.id+' · '+step+' recorded.';
  }
  const toxins=['afB1','afB2','afG1','afG2','ochra'];
  const organisms={
    salmonella:'Salmonella',stec:'Shiga toxin-producing E. coli',ecoli:'E. coli',
    niger:'A. niger',flavus:'A. flavus',fumigatus:'A. fumigatus',terreus:'A. terreus',
    staph:'S. aureus',pseudo:'P. aeruginosa',gram:'Bile-tolerant Gram-negative bacteria'
  };
  const panelMethods={
    flower:{title:'Flower · inhalation pilot',method:'FL-06',maxAerobic:200,maxYeast:20,targets:Object.keys(organisms),basis:'mg/g dry flower'},
    oral:{title:'Aqueous oral solution · sample formulation',method:'AQ-04',maxAerobic:200,maxYeast:20,targets:['salmonella','stec','ecoli'],basis:'mg per metered unit'},
    compound:{title:'Nonaqueous oral compound · sample formulation',method:'NC-03',maxAerobic:2000,maxYeast:200,targets:['salmonella','stec','ecoli'],basis:'mg per 0.50 g unit'}
  };
  const panelFields=['method','identityResult','process','aerobic','yeast','toxinU','thc','thca','cbd','cbda','potencyU','doseUniformity',...toxins,...Object.keys(organisms)];
  const outcome=['Verified','Failed','Incomplete'];
  const detections=['Not detected','Detected','Invalid'];
  function needsPanel(lot){
    return lot.status==='Awaiting panel'||(!lot.certificateVersion && ['Released','Ready for release','Packaging hold'].includes(lot.status));
  }
  function sampleEvidence(lot){
    const flower=lot.form==='flower', method=panelMethods[lot.form];
    return {method:method.method,identityResult:'Verified',process:flower?'Unextracted flower verified':'Solvent panel passed',
      aerobic:30,yeast:3,toxinU:.1,afB1:1,afB2:.3,afG1:.3,afG2:.2,ochra:1,
      thc:flower?lot.potency*10:lot.dose,thca:0,cbd:lot.form==='compound'?50:flower?10:0,cbda:0,potencyU:.01,doseUniformity:'Verified',
      ...Object.fromEntries(method.targets.map(k=>[k,'Not detected']))};
  }
  function labCertificate(lot,c,defects) {
    const spec=panelMethods[lot.form],flower=lot.form==='flower';
    const method=pick(c.method,[spec.method,'Suitability not established'],'method record');
    if(method!==spec.method) defects.push('matrix method qualification');
    const identityResult=pick(c.identityResult,outcome,'identity finding');
    if(identityResult!=='Verified') defects.push('identity or source trace');
    const process=pick(c.process,['Unextracted flower verified','Solvent panel passed','Solvent panel failed','Process evidence incomplete'],'process evidence');
    if(process!==(flower?'Unextracted flower verified':'Solvent panel passed')) defects.push('solvent history or panel');
    const counts={aerobic:amount(c.aerobic,0,10000000,'Aerobic count upper decision value',true),yeast:amount(c.yeast,0,10000000,'Yeast/mold count upper decision value',true)};
    if(counts.aerobic>spec.maxAerobic) defects.push('aerobic count');
    if(counts.yeast>spec.maxYeast) defects.push('yeast/mold count');
    const microbes={};
    for(const target of spec.targets){
      microbes[target]=pick(c[target],detections,organisms[target]+' result');
      if(microbes[target]!=='Not detected')defects.push(organisms[target]);
    }
    const values=Object.fromEntries(toxins.map(t=>[t,amount(c[t],0,100000,t+' (µg/kg)')]));
    const toxinU=amount(c.toxinU,0,100,'Mycotoxin uncertainty (µg/kg)');
    const afTotal=values.afB1+values.afB2+values.afG1+values.afG2;
    if(values.afB1+toxinU>5)defects.push('aflatoxin B1');
    if(afTotal+toxinU>20)defects.push('aflatoxin sum');
    if(values.ochra+toxinU>20)defects.push('ochratoxin A');
    const assay=Object.fromEntries(['thc','thca','cbd','cbda'].map(k=>[k,amount(c[k],0,1000,k+' ('+spec.basis+')')]));
    const potencyU=amount(c.potencyU,0,100,'Total THC upper uncertainty');
    const totalTHC=assay.thc+.877*assay.thca,totalCBD=assay.cbd+.877*assay.cbda;
    const dose=flower?totalTHC*.5:totalTHC,upperDose=flower?(totalTHC+potencyU)*.5:totalTHC+potencyU;
    if(upperDose>(flower?5:10) || upperDose*lot.pack>1000)defects.push('THC limit including uncertainty');
    if(Math.abs(dose-lot.dose)>lot.dose*.10 || (lot.form==='compound' && Math.abs(totalCBD-50)>5))defects.push('dose label assay');
    const doseUniformity=pick(c.doseUniformity,outcome,'unit uniformity');
    if(doseUniformity!=='Verified')defects.push('metered unit uniformity');
    return {edition:'E.05/2026-12',matrix:lot.form,method,methodDate:catalog.day,refLot:'RS-'+spec.method+'-26',identityResult,process,counts,microbes,values,toxinU,afTotal,assay,unit:spec.basis,totalTHC,totalCBD,potencyU,doseUniformity};
  }
  function initial() {
    const lots = [
      {id:'LOT-214',form:'flower',status:'Awaiting panel',units:80,dose:4,potency:.8,pack:10,producer:'PRO-101',site:'west',coa:null},
      {id:'LOT-215',form:'oral',status:'Released',units:77,dose:5,potency:0,pack:20,producer:'PRO-101',site:'north',coa:'COA-215'},
      {id:'LOT-217',form:'compound',status:'Released',units:80,dose:5,cbd:50,potency:1,pack:20,producer:'PRO-101',site:'north',coa:'COA-217'},
      {id:'LOT-216',form:'flower',status:'Released',units:57,dose:4,potency:.8,pack:10,producer:'PRO-101',site:'west',coa:'COA-216'}
    ];
    lots.push({id:'LOT-A21',form:'flower',status:'Released',units:80,dose:4,potency:.8,pack:10,producer:'AUP-111',site:'west',coa:'COA-A21',channel:'Adult-use simulation'});
    const trials=[];
    for(const lot of lots.filter(x=>x.status==='Released')) {
      const certificate=labCertificate(lot,sampleEvidence(lot),[]);
      lot.certificateVersion=certificate.edition;
      trials.push({id:lot.coa,lot:lot.id,lab:'LAB-202',certificate,defects:[],sample:evidence(lot.id,'sealed sample'),method:catalog.rules});
      lot.packageHistory=[{id:'PKG-'+lot.id,pass:true,protocol:'Fixture qualification for '+lot.form,label:'Fixture label matched to '+lot.coa,seal:'Intact',presentation:'Approved nonconfectionery presentation'}];
    }
    const licenses = [
      ['PRO-101','Red Bluff Cooperative','Producer'],['LAB-202','Pecos Analytical','Laboratory'],['RET-301','Mesa Dispensing','Retailer'],['COU-404','Llano Transit','Courier'],['AUP-111','Adult pilot producer','Producer'],['AUR-311','Adult pilot retailer','Retailer']
    ].map(([id,name,role])=>({id,name,role,channel:id.startsWith('AU')?'Adult-use simulation':'Medical',status:'Active',federal:id.startsWith('AU')?'Hypothetical Schedule I channel':'Scope reviewed',packet:'Complete'}));
    const sales = [
      {id:'SALE-081',lot:'LOT-215',qty:2,subject:'PAT-041',channel:'Medical',recipient:'Patient',order:'RX-041',registry:true,identity:true,receipt:'RECEIPT-081',mode:'Counter',status:'Completed',stock:true,coa:'COA-215'},
      {id:'SALE-082',lot:'LOT-216',qty:3,subject:'PAT-062',channel:'Medical',recipient:'Guardian',order:'RX-062',registry:true,identity:false,receipt:'RECEIPT-082',mode:'Counter',status:'Completed',stock:true,coa:'COA-216'},
      {id:'SALE-083',lot:'LOT-215',qty:1,subject:'PAT-041',channel:'Medical',recipient:'Patient',order:'RX-041',registry:false,identity:true,receipt:'RECEIPT-083',mode:'Counter',status:'Completed',stock:true,coa:'COA-215'}
    ];
    const conditions={'PAT-041':'Epilepsy','PAT-062':'Seizure disorder','PAT-077':'Multiple sclerosis','PAT-085':'Cancer','PAT-093':'Spasticity'};
    const care=Object.fromEntries(Object.entries(catalog.people).map(([id,p])=>[id,{...p,condition:conditions[id],dose:p.product==='flower'?4:5,consent:true,ongoing:true,resident:true,days:30,perDay:2}]));
    return {sequence:500,enforcement:enforcementSeed(),licenses,lots,sales,care,orders:{'PAT-041':37,'PAT-062':21,'PAT-077':20,'PAT-085':24,'PAT-093':20},adults:{'ADULT-31':0,'ADULT-19':0},physicians:[{id:'MD-014',status:'Current',cme:'Verified'},{id:'MD-026',status:'Awaiting review',cme:'Pending'}],deliveries:[],trials,audits:[],environments:[],finance:[],permits:[],log:[]};
  }
  function apply(current,command) {
    need(command && typeof command==='object' && !Array.isArray(command),'Invalid command.');
    const s=copy(current), c=command;
    if(!Array.isArray(s.enforcement))s.enforcement=enforcementSeed();
    if(['release','dispense','delivery'].includes(c.type) && !(c.type==='delivery' && c.action==='Return sealed shipment')){
      const id=c.type==='delivery'?s.deliveries.find(x=>x.id===c.manifest)?.lot:c.lot;
      const lot=s.lots.find(x=>x.id===id);
      if(lot && needsPanel(lot) && lot.status!=='Awaiting panel')fail('Record the detailed contaminant certificate in Test a lot before release or transfer.');
    }
    const n=++s.sequence;
    const key=prefix=>prefix+'-'+n;
    let summary='', area='';
    switch(c.type) {
    case 'outdoor': area='licensing';summary=scope.outdoorModel.inspect(s,c,key('OUT'));break;
    case 'enforceOpen': area='enforcement';summary=enforceOpen(s,c,key('ENF'));break;
    case 'enforceStep': area='enforcement';summary=enforceStep(s,c);break;
    case 'applyLicense': {
      area='licensing';
      const role=pick(c.role,catalog.roles,'role');
      const names={Producer:'Brazos Field Station',Laboratory:'Trinity Analytical Station',Retailer:'Hill Country Dispensary',Courier:'Prairie Transit'};
      need(!s.licenses.some(l=>l.name===names[role]),'This sample applicant already has a case.');
      const packet=pick(c.packet,['Complete','Missing ownership evidence','Federal evidence pending'],'packet');
      s.licenses.push({id:key('LIC'),name:names[role],role,status:'In review',packet,federal:packet==='Complete'?'Scope reviewed':'Pending'});
      summary='Opened '+key('LIC')+' for '+role.toLowerCase()+' review.'; break;
    }
    case 'reviewLicense': {
      area='licensing'; const l=get(s.licenses,c.id,'license');
      need(['In review','Needs evidence'].includes(l.status),'Select an open application.');
      const decision=pick(c.decision,['Approve','Request evidence','File supplemental packet'],'decision');
      if(decision==='Approve') {
        need(l.packet==='Complete' && l.federal==='Scope reviewed','Ownership, role qualifications and applicable federal authority must be evidenced.');
        l.status='Active';
      } else if(decision==='Request evidence') l.status='Needs evidence';
      else {l.packet='Complete'; l.federal='Scope reviewed';l.status='In review';}
      summary=l.id+' · '+decision+' recorded.'; break;
    }
    case 'newLot': {
      area='laboratory'; const l=license(s,c.producer,'Producer');const p=product(c.form);
      if(l.channel==='Adult-use simulation') need(c.form==='flower','The adult scenario permits only pilot flower.');
      pick(c.site,Object.keys(catalog.sites),'site');
      need(catalog.sites[c.site].road==='Air review complete','Site exposure review is outstanding.');
      const units=amount(c.units,1,10000,'Metered units',true), pack=amount(c.pack,1,1000,'Units per package',true);
      const strength=amount(c.strength,0.001,c.form==='flower'?1:p.maxDose,c.form==='flower'?'Total THC (% dry weight)':'THC per unit (mg)');
      if(c.form==='compound') need(strength===5,'The continuity specification is 5 mg THC and 50 mg CBD per 0.50 g unit.');
      const dose=c.form==='flower'?Number((strength*10*p.weight).toFixed(4)):strength;
      if(c.form==='flower')need(pack<=10,'The proposed flower package holds at most ten premeasured units.');
      need(dose*pack<=1000,'Package exceeds the 1,000 mg THC ceiling.');
      s.lots.push({id:key('LOT'),form:c.form,status:'Awaiting panel',units,dose,cbd:c.form==='compound'?50:0,potency:c.form==='compound'?1:c.form==='flower'?strength:0,pack,producer:l.id,channel:l.channel||'Medical',site:c.site,coa:null});
      summary=key('LOT')+' registered with '+units+' metered units on hold.'; break;
    }
    case 'panel': {
      area='laboratory';const lot=get(s.lots,c.lot,'lot'); const lab=license(s,c.lab,'Laboratory');
      need(needsPanel(lot),'This lot already has a certificate decision or a restrictive hold.');
      need(!restricted(s,lab.id),'The affected laboratory method is restricted. Complete its corrective review.');
      checked(c.custody,'Confirm the representative sample, seal and chain of custody.');
      const results={}, defects=[],uncertainty=amount(c.uncertainty,0,100,'Expanded measurement uncertainty');
      for(const m of catalog.metals) {
        results[m]=amount(c[m],0,10000,m+' (µg/g)');
        if(Math.round((results[m]+uncertainty)*1e9)/1e9>catalog.metalLimits[lot.form][m]) defects.push(m);
      }
      const residue=amount(c.residue,0,10000,'Myclobutanil (µg/g)');
      if(Math.round((residue+uncertainty)*1e9)/1e9>catalog.pesticideLimit[lot.form]) defects.push('myclobutanil');
      const prohibited=pick(c.prohibited,['Not detected','Detected'],'prohibited pesticide result');
      if(prohibited==='Detected') defects.push('prohibited pesticide');
      const other=pick(c.other,['Pass','Fail','Incomplete'],'remaining panel');
      if(other!=='Pass') defects.push('remaining panel '+other.toLowerCase());
      const certificate=labCertificate(lot,c,defects);
      const panel={certificate,id:key('COA'),lot:lot.id,lab:lab.id,results,uncertainty,residue,prohibited,other,defects,sample:evidence(lot.id,'sealed sample'),method:catalog.rules};
      s.trials.push(panel);lot.certificateVersion=certificate.edition;lot.coa=panel.id;lot.status=defects.length?'Hold':'Ready for release';
      summary=panel.id+' · '+(defects.length?'hold for '+defects.join(', '):'complete for independent release review')+'.';break;
    }
    case 'release': {
      area='laboratory';const lot=get(s.lots,c.lot,'lot');license(s,lot.producer,'Producer');
      need(!restricted(s,lot.producer,lot.id),'Producer release is restricted pending safety review.');
      const historical=lot.status==='Released'&&!lot.packageHistory?.at(-1)?.pass;
      need(['Ready for release','Packaging hold'].includes(lot.status)||historical,'A complete passing panel is required before packaging review.');
      const rpt=s.trials.find(x=>x.id===lot.coa);
      const openingCertificate=['LOT-215','LOT-216','LOT-217','LOT-A21'].includes(lot.id) && lot.coa===lot.id.replace('LOT','COA');
      need((rpt && !rpt.defects?.length)||openingCertificate,'A documented passing certificate is required for this lot.');
      if(rpt)license(s,rpt.lab,'Laboratory');
      checked(c.review,'Confirm independent review of the signed panel and product label.');
      const spec=catalog.packaging;
      const presentation=pick(c.presentation,spec.presentation,'product presentation');
      const protocol=pick(c.pkgProtocol,spec.protocol,'package qualification');
      const seal=pick(c.pkgSeal,spec.seal,'seal and reclosure inspection');
      const label=pick(c.pkgLabel,spec.label,'label verification');
      const issues=[];
      if(presentation!==spec.presentation[0])issues.push('prohibited confectionery or food lookalike');
      if(protocol!==spec.protocol[0])issues.push('package qualification');
      if(seal!==spec.seal[0])issues.push('tamper seal or remaining-dose protection');
      if(label!==spec.label[0])issues.push('label strength, warnings or accessibility');
      if(lot.status==='Packaging hold'&&!issues.length)checked(c.pkgCorrection,'Record written corrective approval and repeat verification before releasing a held package.');
      const verification={id:key('PKG'),presentation,protocol,seal,label,issues,pass:issues.length===0,correction:c.pkgCorrection===true,
        evidence:[evidence(lot.id,'container-closure qualification'),evidence(lot.id,'seal inspection'),evidence(lot.id,'label revision')],certificate:lot.coa};
      (lot.packageHistory??=[]).push(verification);
      lot.status=presentation!==spec.presentation[0]?'Prohibited presentation':issues.length?'Packaging hold':'Released';
      summary=lot.id+' · '+lot.status+' · '+verification.id+' · '+(issues.join(', ')||'verified package and '+lot.coa)+'.';break;
    }
    case 'recall': {
      area='laboratory';const lot=get(s.lots,c.lot,'lot');need(lot.status==='Released'||(['Packaging hold','Prohibited presentation'].includes(lot.status)&&s.sales.some(sale=>sale.lot===lot.id)),'Recall requires released inventory or a previously distributed lot under packaging review.');
      lot.status='Recalled';const ids=s.sales.filter(x=>x.lot===lot.id && x.status!=='Returned').map(x=>x.id);
      lot.trace=ids;summary=lot.id+' recalled. '+ids.length+' linked receipt or manifest record(s) traced.';break;
    }
    case 'dispense': {
      area='dispensing';const retailer=license(s,c.retailer,'Retailer');const lot=get(s.lots,c.lot,'lot'); license(s,lot.producer,'Producer');
      need(lot.status==='Released' && lot.coa,'Lot must have an active release and signed certificate.');
      need(lot.packageHistory?.at(-1)?.pass,'A passing child-protection and packaging review is required before dispensing.');
      need(!restricted(s,retailer.id,lot.id),'The affected retail handover privilege is restricted.');
      const qty=amount(c.qty,1,1000,'Metered units',true);
      need(qty<=lot.units,'Insufficient released stock.');
      const channel=pick(c.channel,['Medical','Adult-use simulation'],'channel');
      need((lot.channel||'Medical')===channel && (retailer.channel||'Medical')===channel,'Inventory and retailer must belong to the selected channel.');
      const mode=pick(c.mode,['Counter','Delivery'],'handover');
      checked(c.identity,'The approved identification check is required.');
      let recipient,order=null;
      if(channel==='Medical') {
        const subject=pick(c.subject,Object.keys(catalog.people),'sample patient'),p=s.care[subject];
        need(p.active,'The sample order has expired.');
        need(get(s.physicians,p.phys,'physician').status==='Current','Prescriber credential must be current.');
        checked(c.registry,'A successful contemporaneous registry check is required.');
        recipient=pick(c.recipient,['Patient','Guardian','Unlisted person'],'recipient');
        need(recipient===(p.guardian?'Guardian':'Patient'),'Recipient does not match the sample authorization.');
        if(lot.form==='flower') checked(c.device,'Confirm the documented clinical and metered-device authorization for medical flower.');
        need(Math.abs(p.dose-lot.dose)<.000001,'Labeled THC per unit does not match this signed order.');
        need(p.product===lot.form,'Product and route do not match the sample order.');
        need(qty<=s.orders[subject],'Requested units exceed the remaining medical order.');
        s.orders[subject]-=qty;order=p.order;
      } else {
        const subject=pick(c.subject,Object.keys(s.adults),'sample adult');
        need(subject==='ADULT-31','The adult-use simulation requires age 21 or older.');
        need(lot.form==='flower' && lot.potency<=1,'The adult scenario permits only released metered flower.');
        need(s.adults[subject]+qty*.5<=7,'The simulated 7 g daily adult limit would be exceeded.');
        s.adults[subject]+=qty*.5;recipient='Verified adult';
      }
      lot.units-=qty;
      const sale={id:key('SALE'),lot:lot.id,qty,subject:c.subject,channel,recipient,order,registry:channel==='Medical',identity:true,receipt:key('RECEIPT'),mode,status:mode==='Counter'?'Completed':'Reserved',stock:true,coa:lot.coa};
      s.sales.push(sale);
      if(mode==='Delivery') s.deliveries.push({id:key('MAN'),sale:sale.id,lot:lot.id,status:'Prepared',recipient,courier:null,seal:key('SEAL')});
      summary=sale.id+' · '+qty+' units '+(mode==='Delivery'?'reserved for '+key('MAN'):'dispensed against '+sale.receipt)+'.';break;
    }
    case 'delivery': {
      area='delivery';const man=get(s.deliveries,c.manifest,'manifest'),sale=get(s.sales,man.sale,'sale'),lot=get(s.lots,man.lot,'lot');
      const action=pick(c.action,['Dispatch','Confirm handover','Return sealed shipment'],'action');
      if(action==='Dispatch') {
        need(man.status==='Prepared' && lot.status==='Released' && lot.packageHistory?.at(-1)?.pass,'A prepared manifest and released lot are required.');
        license(s,c.courier,'Courier');need(!restricted(s,c.courier,lot.id),'The courier is restricted from this shipment.');checked(c.seal,'Confirm the custody seal.');
        man.status='In transit';man.courier=c.courier;
      } else if(action==='Confirm handover') {
        need(man.status==='In transit' && lot.status==='Released' && lot.packageHistory?.at(-1)?.pass,'Shipment must be in transit and its lot released.');
        if(sale.channel==='Medical') {const p=s.care[sale.subject];need(p.active && p.order===sale.order && get(s.physicians,p.phys,'physician').status==='Current','Medical authorization changed. Hold or return this shipment.');}
        license(s,man.courier,'Courier');need(!restricted(s,man.courier,lot.id),'The courier is restricted from this handover.');checked(c.seal,'Confirm the custody seal.');checked(c.identity,'Match the identified recipient to the manifest before handover.');
        man.status='Delivered';sale.status='Completed';
      } else {
        need(['Prepared','In transit'].includes(man.status),'Only an undelivered shipment may be returned.');
        man.status='Returned to quarantine';sale.status='Returned';
        lot.returned=(lot.returned||0)+sale.qty;
        if(sale.channel==='Medical') s.orders[sale.subject]+=sale.qty;
        else s.adults[sale.subject]-=sale.qty*.5;
      }
      summary=man.id+' · '+man.status+'.';break;
    }
    case 'audit': {
      area='audits';const cohort=pick(c.cohort,['Medical','Adult-use simulation'],'population');checked(c.independent,'Confirm verified CPA independence and an agreed engagement.');
      const records=s.sales.filter(x=>x.channel===cohort && x.status==='Completed'), findings=[];
      for(const sale of records) {
        if(cohort==='Medical' && (!sale.registry || !sale.order)) findings.push({sale:sale.id,issue:'Registry evidence missing'});
        if(!sale.identity) findings.push({sale:sale.id,issue:'Recipient ID evidence missing'});
        if(!sale.coa || !sale.stock) findings.push({sale:sale.id,issue:'Release or inventory evidence missing'});
      }
      const a={id:key('AUP'),cohort,total:records.length,source:records.map(x=>x.id),findings,status:findings.length?'Action due':'Filed'};
      s.audits.push(a);summary=a.id+' · '+a.total+' completed sales compared, '+findings.length+' factual finding(s).';break;
    }
    case 'remediate': {
      area='audits';const a=get(s.audits,c.audit,'AUP report');
      const step=pick(c.step,['Record corrective plan','Independent re-test'],'review stage');
      need((step==='Record corrective plan' && a.status==='Action due')||(step==='Independent re-test' && a.status==='Re-test due'),'Choose the next corrective stage.');
      checked(c.review,'Confirm that the selected evidence was reviewed.');
      a.status=step==='Record corrective plan'?'Re-test due':'Closed after re-test';summary=a.id+' · '+a.status+'. Original findings retained.';break;
    }
    case 'environment': {
      area='environment';const site=pick(c.site,Object.keys(catalog.sites),'site'),p=catalog.sites[site];license(s,c.producer,'Producer');
      const electricity=amount(c.kwh,0,10000000,'Metered electricity'),fuel=amount(c.fuel,0,100000,'Fuel emissions (kg CO₂e)'),yieldKg=amount(c.yieldKg,.001,100000,'Dry harvest (kg)');
      const carbon=Math.round((electricity*p.grid+fuel)*100)/100;
      const controls=pick(c.controls,['Reviewed','Outstanding'],'air and input review');
      let claim=pick(c.claim,['None','Texas Verified Cultivation'],'cultivation claim');
      const airOK=p.road==='Air review complete' && controls==='Reviewed';
      if(claim!=='None') need(airOK && c.inputs===true,'Complete site review, independent input-record verification and residue review before a state claim.');
      const report={id:key('ENV'),site,kwh:electricity,carbon,yieldKg,intensity:Number((carbon/yieldKg).toFixed(2)),claim,status:airOK?'Recorded':'Site review due'};
      s.environments.push(report);summary=report.id+' · '+report.intensity+' kg CO₂e/kg, '+report.status.toLowerCase()+'.';break;
    }
    case 'finance': {
      area='finance';const l=license(s,c.producer,'Producer');
      const channel=pick(c.tax,['Qualifying medical Schedule III','Mixed medical and Schedule I','Schedule I activity'],'tax treatment');
      const packet=pick(c.packet,['Complete','Ownership update outstanding','Federal scope outstanding'],'due diligence packet');
      const receipts=amount(c.receipts,0,10000000,'Cash received'),bank=amount(c.bank,0,10000000,'Deposits'),transit=amount(c.transit,0,10000000,'Deposits in transit');
      const variance=Number((receipts-bank-transit).toFixed(2));const cashEvent=amount(c.related,0,10000000,'Single or related receipts');
      need(cashEvent<=receipts,'Related cash receipts cannot exceed total receipts entered.');
      const separate=channel==='Mixed medical and Schedule I' && c.allocate!==true;
      const issues=[];if(variance) issues.push('Reconcile variance');if(packet!=='Complete') issues.push(packet);if(separate) issues.push('Document expense allocation');if(cashEvent>10000) issues.push('Form 8300 review');
      s.finance.push({id:key('FIN'),license:l.id,channel,packet,variance,issues});
      summary=key('FIN')+' · '+(issues.length?issues.join(' / '):'reconciliation balanced')+'.';break;
    }
    case 'permit': {
      area='personal';const home=pick(c.home,['HOUSE-01','HOUSE-02'],'sample household'),who=pick(c.subject,['PAT-041','PAT-077','PAT-085'],'sample patient');
      if(home==='HOUSE-02') need(!restricted(s,'PPL-DEMO2'),'Home permit privilege is under a state restriction.');
      need(s.care[who].active,'An active medical order is required.');
      const rooted=amount(c.rooted,0,6,'Rooted plants',true),bloom=amount(c.bloom,0,3,'Flowering plants',true),dry=amount(c.dry,0,30,'Dried flower at this residence');
      need(bloom<=rooted,'Flowering plants must be included in rooted plants.');
      checked(c.secure,'Confirm restricted access, enclosure, no transfers and inspection conditions.');
      const other=s.permits.filter(x=>x.home===home && x.subject!==who);
      need(other.reduce((n,v)=>n+v.rooted,rooted)<=6 && other.reduce((n,v)=>n+v.bloom,bloom)<=3 && other.reduce((n,v)=>n+v.dry,dry)<=30,'Aggregate household limits would be exceeded.');
      const existing=s.permits.find(x=>x.subject===who);if(existing) need(existing.home===home,'A participant may have one simulated cultivation address.');
      const row={id:existing?existing.id:key('PPL'),home,subject:who,rooted,bloom,dry,status:'State proposal only'};
      if(existing) Object.assign(existing,row);else s.permits.push(row);
      summary=row.id+' · '+home+' inventory recorded.';break;
    }
    case 'chartOrder': {
      area='clinical';const id=pick(c.subject,Object.keys(s.care),'patient chart'),p=s.care[id],md=get(s.physicians,c.physician,'physician');
      need(md.id===p.phys,'A physician may act only on their assigned sample chart.');
      const action=pick(c.action,['Issue or renew','Hold order'],'order action');
      if(action==='Hold order') {need(p.active,'This order is already inactive.');p.active=false;summary=id+' · '+p.order+' placed on hold.';break;}
      need(md.status==='Current' && md.cme==='Verified','A current physician credential and CME record are required.');
      need(!s.sales.some(x=>x.subject===id && x.status==='Reserved'),'Complete or return the reserved shipment before replacing this order.');
      checked(c.consent,'Document patient or guardian consent.');checked(c.ongoing,'Document ongoing care, benefit/risk and follow-up.');
      checked(c.resident,'Verify permanent Texas residency and the qualifying diagnosis in the chart.');
      checked(c.signed,'Sign and date the synthetic treatment plan and dispensing instruction.');
      const drug=product(c.form);const dose=amount(c.dose,.001,drug.maxDose,'Prescribed THC per unit (mg)');
      if(c.form==='compound') need(dose===5,'The 1% THC / 10% CBD continuity unit contains 5 mg THC and 50 mg CBD.');
      if(c.form==='flower') checked(c.device,'Document the required clinical route determination and metered-device plan.');
      const perDay=amount(c.perDay,1,100,'Metered units per day',true),days=amount(c.days,1,90,'Days supplied',true);
      const qty=amount(c.qty,1,9000,'Authorized units',true);need(qty<=perDay*days,'Quantity exceeds the signed daily amount and days supplied.');
      Object.assign(p,{order:key('RX'),active:true,product:c.form,dose,perDay,days,resident:true,consent:true,ongoing:true});s.orders[id]=qty;
      summary=id+' · '+p.order+' signed for '+qty+' metered units.';break;
    }
    case 'cmeSubmit': {
      area='clinical'; const md=get(s.physicians,c.physician,'sample physician');
      const hours=amount(c.hours,0.25,80,'Completed CME hours');const cycle=pick(c.cycle,['Initial','Annual'],'CME cycle');
      checked(c.record,'Select the evidence attestation for the sample transcript.');
      md.transcript={id:key('CME'),hours,cycle,status:'Pending reviewer verification'};
      summary=md.id+' · '+md.transcript.id+' submitted for review.';break;
    }
    case 'clinical': {
      area='clinical';const md=get(s.physicians,c.physician,'sample physician');
      const hours=amount(c.hours,0,80,'Verified CME hours');
      const cycle=pick(c.cycle,['Initial','Annual'],'CME cycle');
      const course=pick(c.course,['Complete curriculum','Missing patient counseling','Expired CME transcript'],'education record');
      const licenseOK=c.license===true && c.specialty===true && c.registry===true;
      md.cme=course==='Complete curriculum' && hours>=(cycle==='Initial'?4:2)?'Verified':'Incomplete';
      md.status=licenseOK && md.cme==='Verified'?'Current':'Awaiting review';if(md.transcript) md.transcript.status=md.status==='Current'?'Verified':'Further evidence required';
      summary=md.id+' · '+md.status+'.';break;
    }
    default: fail('Unknown workbench action.');
    }
    s.log.push({id:key('EV'),area,officer:catalog.leadOfficer[area],summary});
    return s;
  }
  const deskActions={
    producer:['newLot','environment','finance'],lab:['panel'],retailer:['dispense'],courier:['delivery'],
    personal:['permit'],cpa:['audit','remediate'],applicant:['applyLicense']
  };
  function canSubmit(role,command){
    if(role==='oversight')return true;
    if(role==='clinical')return ['chartOrder','cmeSubmit'].includes(command.type)&&command.physician==='MD-014';
    return !!deskActions[role]?.includes(command.type) && !(role==='retailer' && command.channel!=='Medical');
  }
  scope.benchModel={initial,apply,catalog,deskActions,canSubmit,lab:{panelFields,organisms,panelMethods,toxins,outcome,detections,needsPanel,sampleEvidence},enforcement:{incidents,policyFor,seed:enforcementSeed}};
})(globalThis);
