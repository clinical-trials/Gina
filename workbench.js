(function (global) {
  'use strict';
  const C=global.benchModel.catalog;
  const tabs={
    enforcement:{description:'Review a reported occurrence, document protective action and preserve the affected party’s right to be heard.',actions:[['enforceOpen','Open a notice'],['enforceStep','Advance a case']]},
    licensing:{description:'Review a fictional operator’s ownership, credentials and authorized activities.',actions:[['applyLicense','New application'],['reviewLicense','Review application']]},
    laboratory:{description:'Follow a lot from its producer through testing, release and recall.',actions:[['panel','Test a lot'],['release','Release review'],['newLot','Register a lot'],['recall','Recall a lot']]},
    dispensing:{description:'Check a sample authorization and record the units handed over or reserved for delivery.',actions:[['dispense','Record a dispense']]},
    delivery:{description:'Track a sealed shipment through dispatch, handover or return to quarantine.',actions:[['delivery','Update a manifest']]},
    audits:{description:'Compare the sales register with independent records and follow factual findings through correction.',actions:[['audit','Run procedures'],['remediate','Correct findings']]},
    environment:{description:'Review cultivation siting, meter records and a voluntary state cultivation claim.',actions:[['environment','Record assessment']]},
    finance:{description:'Match receipts to deposits and record the evidence supporting banking and tax review.',actions:[['finance','Review financial record']]},
    personal:{description:'Review the proposed state home-production limits against a fictional household inventory.',actions:[['permit','Review household']]},
    clinical:{description:'Check a physician’s registration, specialty and education before authorizing a simulated prescription.',actions:[['chartOrder','Patient charts'],['cmeSubmit','Submit CME'],['clinical','Credential review']]}
  };
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el=(tag,cls,text)=>'<'+tag+' class="'+cls+'">'+esc(text)+'</'+tag+'>';
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
  const option=(v,label,selected)=>'<option value="'+esc(v)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';
  function choice(name,label,options,selected,live=false) {
    const opts=options.map(x=>Array.isArray(x)?x:[x,x]);
    return '<label class="bench-field"><span>'+esc(label)+'</span><select name="'+name+'" required'+(live?' data-update="yes"':'')+'>'+ (opts.length?opts.map(x=>option(x[0],x[1],x[0]===selected)).join(''):option('','No eligible record',true))+'</select></label>';
  }
  function number(name,label,value,min,max,step='1') {
    return '<label class="bench-field"><span>'+esc(label)+'</span><input type="number" name="'+name+'" value="'+esc(value)+'" min="'+min+'" max="'+max+'" step="'+step+'" required></label>';
  }
  function check(name,label,defaultOn=false) {return '<label class="bench-check"><input type="checkbox" name="'+name+'"'+(defaultOn?' checked':'')+'><span>'+esc(label)+'</span></label>';}
  const group=(name,fields)=>'<fieldset class="bench-group"><legend>'+esc(name)+'</legend><div class="bench-grid">'+fields.join('')+'</div></fieldset>';
  const note=(value)=>el('p','bench-note',value);
  const tip=(value)=>el('p','bench-tip',value);
  const link=(tab,label)=>'<a class="bench-link" href="#workbench/'+tab+'">'+esc(label)+' <span aria-hidden="true">↗</span></a>';
  const idOptions=rows=>rows.map(x=>[x.id,x.id+' · '+(x.name||x.status)]);
  const licenses=(s,role)=>idOptions(s.licenses.filter(x=>x.role===role && x.status==='Active'));
  const lots=rows=>rows.map(x=>[x.id,x.id+' · '+C.products[x.form].name+' · '+x.status]);
  const sites=Object.entries(C.sites).map(([key,p])=>[key,p.name+' · '+p.method]);
  const people=Object.entries(C.people).map(([id,p])=>[id,p.label]);
  const getMd=(s,id)=>s.physicians.find(x=>x.id===id);
  const enforcement=global.benchModel.enforcement;
  const caseRows=s=>s.enforcement||enforcement.seed();
  function availableSteps(r){
    const list=[];
    const open=['Notice served','Hearing pending','Hearing held'].includes(r.stage);
    if(open && r.diversion && !r.reconciled)list.push('Record reconciliation');
    if(open && r.reconciled==='Evidence supports deliberate transfer' && !r.referrals.includes('Law enforcement evidence review'))list.push('Refer supporting evidence');
    if((open||r.stage==='Final') && !r.plan)list.push('File corrective plan');
    if(r.stage==='Notice served' && r.stageDay<=20)list.push('Request hearing');
    if(r.stage==='Hearing pending')list.push('Record hearing');
    if(r.emergency && !r.emergencyHearing && open)list.push('Record emergency hearing');
    if(open && r.stage!=='Hearing pending')list.push('Enter final order');
    if(open)list.push('Dismiss allegation');
    if(r.stage==='Final')list.push('File appeal');
    if(r.stage==='Appeal pending')list.push('Stay challenged order');
    if(['Appeal pending','Stayed'].includes(r.stage))list.push('Affirm on review','Reverse on review');
    if(r.plan && !r.reinspected && !['Dismissed','Reversed','Closed'].includes(r.stage))list.push('Verify cure and reinspection');
    if(r.stage==='Final' && r.plan && r.reinspected)list.push('Close case');
    return list;
  }
  const describeBand=(r,b)=>b.occurrence+' occurrence · '+(b.prior.join(', ')||'no qualifying prior final order')+'. '+b.action+'. '+(b.plan?'Correction due in '+b.plan+' '+b.period+'. ':'Immediate protective response and prompt hearing. ')+(r.role==='Physician'?'Clinical discipline goes to TMB. No commercial fine.':r.role==='Personal permit'?'Residential permit remedies only. No commercial fine.':'Proposed range '+money(b.min)+'–'+money(b.max)+' for this occurrence. The decision-maker must document the disposition.');
  const controls={
    enforceOpen(s,v) {
      const id=Object.hasOwn(enforcement.incidents,v.incident)?v.incident:'EV-R01',i=enforcement.incidents[id],b=enforcement.policyFor(caseRows(s),i);
      return [group('Fictional evidence file',[choice('incident','Reported occurrence',Object.entries(enforcement.incidents).map(([id,x])=>[id,x.name]),id,true)]),
        tip(i.target+' · '+i.role+' · '+i.severity+' allegation · '+i.when+'. '+describeBand(i,b)),
        note('A repeat requires a final, unstayed order involving the same license and substantially similar duty in the prior 24 months. Records arising from the same underlying occurrence share one case. Pending or reversed orders do not count.'),
        i.diversion?note('An inventory discrepancy calls for reconciliation. A suspected deliberate transfer calls for immediate protection, preservation of evidence and a fair determination. A referral is separate from any criminal finding.'):'',
        check('evidence','Serve written facts, rule, scope, corrective deadlines and response/hearing rights.'),
        i.severity==='Critical'?check('emergency','Reviewer signed a specific imminent-danger finding. Stop affected activity and hold or recall the affected lot immediately.'):'',
        i.role==='Physician'?note('Refer the evidence to the Texas Medical Board. Protect patient continuity while the appropriate authority reviews the matter.'):'',
        i.role==='Laboratory'?note('Limit the hold to the affected analytical scope and trace issued certificates.'):'',
        'Serve sample notice'];
    },
    enforceStep(s,v) {
      const records=caseRows(s),pending=records.filter(r=>!r.history && availableSteps(r).length),r=pending.find(r=>r.id===v.id)||pending.at(-1);
      if(!r)return [note('Open a sample notice to create a case that can receive evidence, a hearing request and a disposition.'),choice('id','Open case',[]),'Record case step'];
      const steps=availableSteps(r),step=steps.includes(v.step)?v.step:steps[0],b=enforcement.policyFor(records,r);
      const fields=[group('Case and procedure',[choice('id','Case',pending.map(x=>[x.id,x.id+' · '+x.target+' · '+x.stage]),r.id,true),choice('step','Next action',steps,step,true),number('day','Calendar days since service',v.id===r.id?(v.day??r.stageDay):r.stageDay,r.stageDay,365)])];
      fields.push(tip(r.target+' · '+r.duty+' · '+r.stage+'. '+describeBand(r,b)));
      if(step==='Record reconciliation')fields.push(choice('conclusion','Inventory and manifest comparison',['Unresolved difference','Documented inventory error','Evidence supports deliberate transfer']));
      if(step==='Enter final order') {
        let opts=['Warning or corrective order','Limited privilege restriction','Continue targeted stop'];
        if(r.role==='Personal permit')opts.push('Supervised surrender');
        if(r.severity==='Critical' && b.prior.length)opts.push('Refer for revocation review');
        if(r.severity==='Minor' || r.role==='Physician')opts=['Warning or corrective order'];
        fields.push(group('Written disposition',[choice('outcome','Action selected',opts),choice('mitigation','Basis for amount or departure',['Reasoned decision','Documented corrective action','Documented inability to pay','Other supported mitigation']),number('fine','Amount selected by reviewer ($)',b.max===0?0:'',0,b.max,'.01')]));
        if(r.diversion==='Suspected')fields.push(check('finding','Decision-maker found an intentional diversion supported by corroborating evidence.'),choice('aggravation','Aggravating circumstance',['None established','Coercion documented','Involvement of a child documented']),note('First substantiated commercial diversion carries presumptive suspension of transfer privileges. A repeat merits revocation review. Record reasons for any departure. The portal makes no criminal finding.'));
        fields.push(check('waiver','A voluntary written waiver of the applicable response or hearing right is on file, if used.'),note('The model allows 20 calendar days for an ordinary hearing request. Critical protective orders require a prompt hearing within 10 business days unless waived. The proposed cap is $5,000 per violation per day. Each case here represents one underlying occurrence.'));
      }
      if(step==='File appeal')fields.push(check('timely','The competent reviewer verified the filing deadline and timely service under the governing review procedure.'));
      if(step==='Refer supporting evidence')fields.push(note('Transmit the documented evidence to the competent authority. Allegations, referrals and adjudicative findings are recorded separately.'));
      fields.push(check('evidence','Named reviewer examined the supporting record and authorized this step.'),'Record case step');return fields;
    },
    applyLicense(s,v) {return [
      group('Applicant packet',[choice('role','License class',C.roles),choice('packet','Evidence supplied',['Complete','Missing ownership evidence','Federal evidence pending'])]),
      tip('The sample packet covers site control, ownership, security, training, insurance and the role-specific federal scope review. An application opens in review.'),
      'Open application'];},
    reviewLicense(s,v) {return [
      group('Licensing decision',[choice('id','Open case',idOptions(s.licenses.filter(x=>['In review','Needs evidence'].includes(x.status)))),choice('decision','Disposition',['Approve','Request evidence','File supplemental packet'])]),
      note('Supplemental evidence enters the review queue. Approval requires a complete record.'),
      'Record decision'];},
    newLot(s,v) {const form=v.form||'flower';return [
      group('Origin and traceability',[choice('producer','Licensed producer',licenses(s,'Producer')),choice('site','Cultivation site',sites),choice('form','Product',Object.entries(C.products).map(([id,p])=>[id,p.name]),form,true)]),
      group('Batch specification',[number('units','Metered units in lot',80,1,10000),number('pack','Metered units per package',10,1,1000),number('strength',form==='flower'?'Total THC (% dry weight)':'THC per unit (mg)',form==='flower'?.8:5,.001,100,'.001')]),
      note(form==='flower'?'Each 0.50 g sample flower unit may contain up to 5 mg total THC at 1.0% dry weight.':form==='compound'?'Continuity specification per 0.50 g unit is 5 mg THC and 50 mg CBD.':'The noncombustible medical sample uses a 10 mg/unit and 1,000 mg/package ceiling.'),
      'Create held lot'];},
    panel(s,v) {
      const lab=global.benchModel.lab,pending=s.lots.filter(lab.needsPanel),lot=pending.find(x=>x.id===v.lot)||pending[0];
      if(!lot)return [note('Each eligible sample lot already has a certificate. Register a new lot to record results.'),'Record test results'];
      const form=lot.form,limits=C.metalLimits[form],spec=lab.panelMethods[form],seed=lab.sampleEvidence(lot);
      const source='<details class="bench-history"><summary>Methods, interpretation and sources</summary><p>These fictional bench results use the proposed Texas decision limits. The method packet links reference lot RS-'+spec.method+'-26, dated '+C.day+', matrix qualification, traceability, system suitability and reviewer evidence. For counts enter the certified upper decision value. For toxins enter the measured result and certified upper uncertainty that bounds each decision, including the sum.</p><p><a href="https://hmc.usp.org/monograph/cannabis-species-inflorescence">USP botanical monograph</a> · <a href="https://doi.usp.org/USPNF/USPNF_M17575_02_01.html">Clinical-investigation chapter</a> · <a href="https://doi.org/10.1021/acs.jnatprod.9b01200">Expert panel paper</a></p></details>';
      return [
        group('Sealed sample',[choice('lot','Lot for certificate review',lots(pending),lot.id,true),choice('lab','Assigned independent lab',licenses(s,'Laboratory'))]),
        check('custody','Representative sealed sample, custody and laboratory scope verified.'),
        group('Identity and method record',[choice('method',spec.title+' · validated method',[spec.method,'Suitability not established']),choice('identityResult','Source identity and matrix fingerprint',lab.outcome),choice('doseUniformity','Metered-unit uniformity',lab.outcome)]),
        group('Cannabinoids · '+spec.basis,[...['thc','thca','cbd','cbda'].map(k=>number(k,k==='thc'?'Delta-9 THC':k.toUpperCase(),seed[k],0,1000,'.0001')),number('potencyU','Total THC expanded uncertainty',seed.potencyU,0,100,'.0001')]),
        group('Metals · µg/g',[...C.metals.map(m=>number(m,m.charAt(0).toUpperCase()+m.slice(1)+' · limit '+limits[m],.02,0,10000,'.001')),number('uncertainty','Expanded uncertainty for metals and myclobutanil (µg/g)',.005,0,100,'.001')]),
        group('Pesticides, processing and physical quality',[choice('prohibited','Category I residues',['Not detected','Detected']),number('residue','Myclobutanil · limit '+C.pesticideLimit[form]+' µg/g',.01,0,10000,'.001'),choice('other','Other pesticide residues, foreign matter and applicable water activity',['Pass','Fail','Incomplete']),choice('process','Process and residual-solvent evidence',['Unextracted flower verified','Solvent panel passed','Solvent panel failed','Process evidence incomplete'],seed.process)]),
        group('Mycotoxins · µg/kg',[...lab.toxins.map((k,i)=>number(k,['Aflatoxin B1 · limit 5','Aflatoxin B2','Aflatoxin G1','Aflatoxin G2','Ochratoxin A · limit 20'][i],seed[k],0,100000,'.01')),number('toxinU','Largest expanded uncertainty for B1, sum or ochratoxin A',seed.toxinU,0,100,'.01')]),
        group('Microbial enumeration · CFU/g',[number('aerobic','Aerobic decision value · maximum '+spec.maxAerobic,seed.aerobic,0,10000000),number('yeast','Yeasts and molds · maximum '+spec.maxYeast,seed.yeast,0,10000000)]),
        group('Specified organisms · validated analytical unit',spec.targets.map(k=>choice(k,lab.organisms[k],lab.detections))),
        source,'Record test results'];
    },
    release(s,v) {
      const available=s.lots.filter(x=>['Ready for release','Packaging hold','Hold','Awaiting panel'].includes(x.status)||(x.status==='Released'&&!x.packageHistory?.at(-1)?.pass));
      return [group('Independent lot release',[choice('lot','Lot for quality review',lots(available))]),
        group('Form, package and label evidence',[choice('presentation','Product presentation',C.packaging.presentation),choice('pkgProtocol','Child-resistant and senior-friendly package',C.packaging.protocol),choice('pkgSeal','Seal and remaining-dose protection',C.packaging.seal),choice('pkgLabel','Dose and child-safety label',C.packaging.label)]),
        check('review','Quality manager verified the signed certificate, physical label and sample package.'),
        check('pkgCorrection','For a held package, written corrective approval and repeated checks are complete.'),
        note('Gummies, candy and food lookalikes cannot be released. Defective packaging stays on hold. A corrected label alone cannot clear a prohibited product.'),'Record packaging and release decision'];
    },
    recall(s,v) {return [group('Trace and hold',[choice('lot','Released or previously distributed lot',lots(s.lots.filter(x=>x.status==='Released'||(['Packaging hold','Prohibited presentation'].includes(x.status)&&s.sales.some(sale=>sale.lot===x.id)))))]),note('The recall blocks future dispensing and handovers. Linked receipts and manifests remain traceable.'),'Recall sample lot'];},
    dispense(s,v) {
      const channel=v.channel||'Medical', medical=channel==='Medical';
      const patient=medical?(Object.hasOwn(C.people,v.subject)?v.subject:'PAT-041'):null;
      const form=medical?s.care[patient].product:'flower';
      const available=s.lots.filter(x=>x.status==='Released' && (x.channel||'Medical')===channel).sort((a,b)=>Number(b.form===form)-Number(a.form===form));
      const subject=medical?choice('subject','Sample medical record',Object.entries(s.care).map(([key,p])=>[key,key+' · '+(p.active?'active':'inactive')+' · '+p.condition]),patient,true):choice('subject','Age-verified sample identity',[['ADULT-31','ADULT-31 · age 31'],['ADULT-19','ADULT-19 · age 19']],v.subject,true);
      let req=group('Authorization',[choice('channel','Simulation pathway',['Medical','Adult-use simulation'],channel,true),subject]);
      if(medical) {
        const p=s.care[patient];
        req+=tip(p.order+' · '+C.products[form].name+' · '+s.orders[patient]+' metered units remaining · '+(p.active?'order active':'order expired')+'.');
        req+=choice('recipient','Recipient presented',['Patient','Guardian','Unlisted person'],p.guardian?'Guardian':'Patient');
        req+=check('registry','Contemporaneous sample CURT eligibility response received.');
        if(form==='flower') req+=check('device','Special route authorization and metered device verified.');
        if(form==='compound') req+=note('Continuity option: 0.50 g per unit, with 5 mg THC and 50 mg CBD. The active order and regular dispensing limits still apply.');
      } else req+=tip('Hypothetical adult-only channel. The simulation checks age 21+, the 7 g daily limit and sealed pilot flower. No medical lookup is used.');
      return [req,group('Dispense record',[choice('retailer','Dispensing license',idOptions(s.licenses.filter(x=>x.role==='Retailer' && x.status==='Active' && (x.channel||'Medical')===channel))),choice('lot','Released lot',lots(available)),number('qty','Metered units',1,1,1000),choice('mode','Handover',['Counter','Delivery'])]),check('identity','Approved sample identity matches the recipient presented.'),'Record transaction'];
    },
    delivery(s,v) {
      const pending=s.deliveries.filter(x=>['Prepared','In transit'].includes(x.status)),pick=pending.find(x=>x.id===v.manifest)||pending[0];
      return [group('Shipment and custody',[choice('manifest','Active manifest',idOptions(pending),pick?.id,true),choice('action','Custody event',['Dispatch','Confirm handover','Return sealed shipment'],pick?.status==='In transit'?'Confirm handover':'Dispatch'),choice('courier','Carrier credential',licenses(s,'Courier'))]),check('seal','Package seal matches the manifest.'),check('identity','Handover evidence identifies the authorized recipient.'),pending.length?note('Returned packages enter quarantine. Their reserved authorization is restored.'):note('Create a delivery reservation in Dispensing to open a manifest.')+link('dispensing','Open dispensing'),'Record custody event'];
    },
    audit(s,v) {return [group('Independent engagement',[choice('cohort','Completed sale population',['Medical','Adult-use simulation'])]),check('independent','Engagement scope agreed and CPA firm credentials and independence verified.'),tip('The exercise compares every completed sample receipt to registry, handover and release evidence. Three opening medical receipts include two documentation exceptions. It reports findings without a compliance opinion.'),'Run procedures'];},
    remediate(s,v) {const arr=s.audits.filter(x=>['Action due','Re-test due'].includes(x.status)),r=arr.find(x=>x.id===v.audit)||arr[0];return [group('Findings response',[choice('audit','Open report',idOptions(arr),r?.id,true),choice('step','Stage',['Record corrective plan','Independent re-test'],r?.status==='Re-test due'?'Independent re-test':'Record corrective plan')]),check('review','Responsibility, correction and supporting evidence reviewed for this stage.'),note('A re-test assesses the correction. Findings on historical transactions remain on the original report.'),'Record response'];},
    environment(s,v) {const k=v.site||'west',site=C.sites[k];
      return [group('Site and reporting period',[choice('producer','License',licenses(s,'Producer')),choice('site','Proposed site',sites,k,true)]),
        tip(site.method+' · '+site.distance.toLocaleString()+' feet to qualifying road · '+site.road+'.'),
        group('Metered inventory',[number('kwh','Electricity used (kWh)',1200,0,10000000,'.01'),number('fuel','Direct fuel emissions (kg CO₂e)',45,0,100000,'.01'),number('yieldKg','Dried harvest (kg)',80,.001,100000,'.001')]),
        note('Illustrative grid factor 0.38 kg CO₂e/kWh. Report covers purchased electricity and direct fuel only. Time, location, refrigerants, transport and other inputs matter in a full inventory.'),
        group('Verification',[choice('controls','Exposure and input review',['Reviewed','Outstanding']),choice('claim','Cultivation claim',['None','Texas Verified Cultivation'])]),
        check('inputs','Independent cultivation-input and residue records reviewed.'),note('The proposed Texas designation has separate criteria from USDA organic certification.'),'File assessment'];},
    finance(s,v) {return [
      group('Compliance file',[choice('producer','Producer',licenses(s,'Producer')),choice('packet','Business due diligence evidence',['Complete','Ownership update outstanding','Federal scope outstanding']),choice('tax','Federal activity classification',['Qualifying medical Schedule III','Mixed medical and Schedule I','Schedule I activity'])]),
      check('allocate','Separate accounts and documented shared-cost allocation verified.'),
      group('Reconciliation · USD',[number('receipts','Total cash received',12500,0,10000000,'.01'),number('bank','Matched deposits',11500,0,10000000,'.01'),number('transit','Deposits in transit',1000,0,10000000,'.01'),number('related','Single or related cash receipts',1000,0,10000000,'.01')]),
      tip('A variance, incomplete file or related business cash receipts above $10,000 creates a review item. The state simulation does not collect bank SARs, determine tax liability or submit IRS forms.'),'Record financial review'];},
    permit(s,v) {return [group('Proposed personal production permit',[choice('home','Residence',['HOUSE-01','HOUSE-02']),choice('subject','Patient case',people.filter(([id])=>['PAT-041','PAT-077','PAT-085'].includes(id)))]),group('Household inventory',[number('rooted','All rooted plants',3,0,6),number('bloom','Flowering plants included',1,0,3),number('dry','Dried inventory (g)',10,0,30,'.01')]),check('secure','Locked, restricted space and no transfers. Inspection conditions reviewed.'),note('Proposed totals per residence: 6 rooted plants, up to 3 flowering, and 30 g dried. A state permit would not by itself establish federal authority.'),'Record permit review'];},
    chartOrder(s,v) {
      const who=Object.hasOwn(s.care,v.subject)?v.subject:'PAT-093',p=s.care[who],action=v.action||'Issue or renew',form=v.form||p.product;
      const info=group('Assigned chart',[choice('subject','Fictional patient',Object.entries(s.care).map(([k,x])=>[k,k+' · '+x.condition]),who,true),choice('physician','Assigned physician',[[p.phys,p.phys+' · '+getMd(s,p.phys).status]])]);
      const chart=tip(p.condition+' · '+p.order+' · '+(p.active?'active':'inactive')+' · '+s.orders[who]+' units remaining. '+C.products[p.product].name+', '+p.dose+' mg THC/unit.');
      const task=choice('action','Clinical decision',['Issue or renew','Hold order'],action,true);
      if(action==='Hold order') return [info,chart,task,note('A hold blocks new dispensing and undelivered medical handovers.'),'Place order on hold'];
      return [info,chart,task,group('Signed instructions',[choice('form','Authorized product',Object.entries(C.products).map(([k,x])=>[k,x.name]),form,true),number('dose','THC per unit (mg)',form==='flower'?4:5,.001,10,'.001'),number('perDay','Maximum metered units per day',2,1,100),number('days','Days of supply',30,1,90),number('qty','Total units authorized',20,1,9000)]),
        form==='compound'?tip('Continuity compound · 1% THC and 10% CBD by weight. One 0.50 g unit supplies 5 mg THC and 50 mg CBD.'):form==='flower'?check('device','Clinical route determination and metered-device plan documented.'):'',
        check('consent','Patient or guardian consent documented.'),check('resident','Verified permanent Texas residency and the qualifying diagnosis.'),check('ongoing','Ongoing care, benefit/risk review and follow-up documented.'),check('signed','Prescriber reviewed, signed and dated the sample instructions.'),'Sign sample order'];
    },
    cmeSubmit(s,v) {return [group('Education transcript',[choice('physician','Physician credential',idOptions(s.physicians.filter(x=>x.id==='MD-014'))),choice('cycle','Education cycle',['Initial','Annual']),number('hours','Completed hours',4,.25,80,'.25')]),check('record','I reviewed the fictional certificate and completed course record.'),note('A reviewer verifies the transcript independently. Proposed minimum: four hours initially and two annually.'),'Submit CME evidence'];},
    clinical(s,v) {return [group('Credential file',[choice('physician','Physician',idOptions([...s.physicians].reverse())),choice('cycle','Education cycle',['Initial','Annual']),number('hours','Verified CME hours',4,0,80,'.25'),choice('course','Course content and currency',['Complete curriculum','Missing patient counseling','Expired CME transcript'])]),check('license','Texas medical license verified.'),check('specialty','Required specialty or qualification verified.'),check('registry','Physician registry requirements verified.'),note('Proposed education covers patient selection, dosing, interactions, driving, dependence, emergencies, consent and follow-up. Four hours at entry and two hours annually.'),'Record clinical review'];}
  };
  function entries(tab,s) {
    switch(tab) {
    case 'enforcement': return caseRows(s).map(r=>[r.id,r.target+' · '+r.duty,r.history?('Historical order · '+r.finalDate):([r.severity,r.band.occurrence,r.restriction?'Affected activity restricted':'',r.fine===null?'No assessment':money(r.fine)+' assessed',r.reconciled,r.diversion==='Substantiated'?'Substantiated diversion':'',r.planLate?'Late plan':'',r.emergencyLate?'Late emergency hearing':'',r.referrals.join(', ')].filter(Boolean).join(' · ')),r.stage]);
    case 'licensing': return s.licenses.map(l=>[l.id,l.name,l.role+' · '+l.packet,l.status]);
    case 'laboratory': return s.lots.map(l=>[l.id,C.products[l.form].name,l.producer+' · '+l.units+' available units · '+(l.coa||'No certificate')+(l.packageHistory?.length?' · '+l.packageHistory.at(-1).id+(l.packageHistory.at(-1).pass?' passed':' held'):'')+(l.trace?' · '+l.trace.length+' linked records':''),l.status]);
    case 'dispensing': return s.sales.map(x=>[x.id,x.subject+' · '+x.qty+' units',x.lot+' · '+x.channel+' · '+x.mode,x.status]);
    case 'delivery': return s.deliveries.map(m=>[m.id,m.sale+' · '+m.recipient,m.lot+' · '+m.seal+' · '+(m.courier||'Awaiting carrier'),m.status]);
    case 'audits': return s.audits.map(a=>[a.id,a.total+' completed sales · '+a.cohort,a.findings.map(x=>x.sale+' '+x.issue).join(' / ')||'No differences in this comparison',a.status]);
    case 'environment': return s.environments.map(r=>[r.id,C.sites[r.site].name,r.intensity+' kg CO₂e/kg · '+r.carbon+' kg CO₂e total · '+r.claim,r.status]);
    case 'finance': return s.finance.map(f=>[f.id,f.license+' · '+f.channel,money(f.variance)+' variance · '+(f.issues.join(' / ')||'Reviewed'),f.issues.length?'Review due':'Balanced']);
    case 'personal': return s.permits.map(p=>[p.id,p.home+' · '+p.subject,p.rooted+' rooted · '+p.bloom+' flowering · '+p.dry+' g dried',p.status]);
    case 'clinical': return [...Object.entries(s.care).map(([id,p])=>[p.order,id+' · '+p.condition,C.products[p.product].name+' · '+s.orders[id]+' units · '+p.phys,p.active?'Active':'On hold / expired']),...s.physicians.map(p=>[p.id,'Physician credential','CME '+p.cme+(p.transcript?' · '+p.transcript.id+' / '+p.transcript.status:''),p.status])];
    default:return [];
    }
  }
  const legend={
    enforcement:['Notices and prior orders','Open a notice to start a sample enforcement case.'],
    licensing:['Operator register','No applications yet.'],
    laboratory:['Lot register','Register a sample lot to open a testing case.'],
    dispensing:['Transaction register','Completed sample transactions appear here.'],
    delivery:['Manifests','Create a delivery through Dispensing. The manifest will appear here.'],
    audits:['CPA reports','Run the sample procedures to open a report and see each finding.'],
    environment:['Site assessments','File a site assessment to compare its measured intensity.'],
    finance:['Financial reviews','Record a reconciliation to see its variance and review items.'],
    personal:['Household permits','Review a sample household to record its inventory.'],
    clinical:['Credential and chart register','Reviewed credentials and patient charts appear here.']};
  function recordList(tab,rows) {
    const [title,empty]=legend[tab];
    const items=rows.slice().reverse().map(x=>{
      const warn=/hold|expired|recall|due|pending|awaiting|exception|needs|quarantine/i.test(x[3]);
      return '<li class="bench-record"><div class="bench-record-top"><span class="bench-id">'+esc(x[0])+'</span><span class="bench-badge'+(warn?' bench-warn':'')+'">'+esc(x[3])+'</span></div><strong>'+esc(x[1])+'</strong><small>'+esc(x[2])+'</small></li>';
    }).join('');
    return '<aside class="bench-card bench-aside"><div class="bench-card-head"><h3>'+title+'</h3><span class="bench-count">'+rows.length+'</span></div>'+(items?'<ul class="bench-records">'+items+'</ul>':el('p','bench-empty',empty))+'</aside>';
  }
  function certificateLedger(state){
    const rows=state.trials.filter(x=>x.certificate).slice().reverse();
    if(!rows.length)return '';
    return '<details class="bench-history"><summary>Laboratory certificates · '+rows.length+'</summary>'+rows.map(r=>{
      const x=r.certificate, fmt=n=>Number(n.toFixed(4));
      const parts=[x.method+' · '+x.matrix+' · reference '+x.refLot+' · '+x.methodDate,
        'Total THC '+fmt(x.totalTHC)+' and total CBD '+fmt(x.totalCBD)+' '+x.unit,
        'Aflatoxin B1 '+x.values.afB1+', sum '+fmt(x.afTotal)+', ochratoxin A '+x.values.ochra+' µg/kg',
        'Aerobic '+x.counts.aerobic+' / yeast and mold '+x.counts.yeast+' CFU/g',
        Object.entries(x.microbes).map(([k,v])=>global.benchModel.lab.organisms[k]+' '+v.toLowerCase()).join(', '),
        x.process+' · '+(r.defects.length?'Held for '+r.defects.join(', '):'Passed for release review')];
      return '<details><summary>'+esc(r.id+' · '+r.lot)+'</summary>'+parts.map(t=>el('p','bench-note',t)).join('')+'</details>';
    }).join('')+'</details>';
  }
  function auditTrail(s,tab) {
    const history=s.log.filter(x=>x.area===tab).slice().reverse();
    return '<details class="bench-history"><summary>Case history <span>'+history.length+' event'+(history.length===1?'':'s')+'</span></summary>'+(history.length?'<ol>'+history.map(x=>'<li><span class="bench-id">'+esc(x.id)+'</span><span>'+esc(x.summary)+'<small>'+esc(x.officer)+' · '+C.rules+'</small></span></li>').join('')+'</ol>':el('p','bench-empty','New actions in this workspace appear here.'))+'</details>';
  }
  function data(form) {
    const values={}; for(const field of form.elements) {
      if(!field.name||field.disabled) continue;
      values[field.name]=field.type==='checkbox'?field.checked:field.type==='number'?(field.value===''?null:Number(field.value)):field.value;
    }return values;
  }
  const renders=new WeakMap();
  async function render(root,tab='licensing',onlyActions) {
    if(!root || !tabs[tab])return;
    const requested=Array.isArray(onlyActions)?onlyActions:typeof onlyActions==='string'?[onlyActions]:null;
    const permitted=tabs[tab].actions.filter(([id])=>!requested || requested.includes(id));
    if(!permitted.length){root.textContent='This action is unavailable in this workspace.';return;}
    const state={tab,root,view:permitted[0][0],record:null,busy:false,options:{},message:'',error:''};
    renders.set(root,state);
    const isCurrent=()=>renders.get(root)===state;
    const isClinicalPortal=()=>tab==='clinical' && (/^#clinician(?:s)?(?:\/|$)/.test(location.hash)||/^\/clinician(?:s)?\/?$/.test(location.pathname));
    function draw(focusName) {
      if(!isCurrent()) return;
      const s=state.record.state, config=tabs[tab], active=state.view;
      const actions=permitted.filter(([k])=>!isClinicalPortal()||k!=='clinical');
      const parts=controls[active](s,state.options),submit=parts.pop();
      const heading=actions.find(x=>x[0]===active)?.[1]||'Review record';
      root.innerHTML='<section class="bench-shell" aria-label="Fictional compliance workbench">'+el('p','bench-intro',config.description)+
        (actions.length>1?'<nav class="bench-actions" aria-label="Case actions">'+actions.map(([id,label])=>'<button type="button" data-action="'+id+'" aria-pressed="'+(id===active)+'">'+esc(label)+'</button>').join('')+'</nav>':'')+
        '<div class="bench-columns"><section class="bench-card bench-form-card"><div class="bench-card-head"><h3>'+esc(heading)+'</h3></div><form class="bench-form">'+parts.join('')+'<div class="bench-form-footer"><button class="bench-submit" type="submit">'+esc(submit)+' <span aria-hidden="true">→</span></button></div></form><div class="bench-feedback" aria-live="polite"></div></section>'+recordList(tab,entries(tab,s))+'</div>'+(tab==='laboratory'?certificateLedger(s):'')+auditTrail(s,tab)+'</section>';
      const form=root.querySelector('form'), feedback=root.querySelector('.bench-feedback');
      function notify(message,isError) {feedback.className='bench-feedback '+(isError?'bench-error':'bench-success');feedback.textContent=message;feedback.setAttribute('role',isError?'alert':'status');}
      if(state.message || state.error)notify(state.error||state.message,!!state.error);
      root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{if(state.busy)return;state.view=b.dataset.action;state.options={};state.error=state.message='';draw();root.querySelector('[data-action="'+state.view+'"]')?.focus();});
      form.querySelectorAll('[data-update]').forEach(f=>f.onchange=()=>{state.options=data(form);state.message=state.error='';draw(f.name);});
      if(focusName) form.elements.namedItem(focusName)?.focus();
      form.onsubmit=async event=>{
        event.preventDefault();if(state.busy)return;state.busy=true;
        const button=form.querySelector('[type=submit]');button.disabled=true;
        const cmd={...data(form),type:active};
        try {
          const response=await global.caseStore.submit(cmd,state.record.version);
          if(!isCurrent())return;
          state.record=response;state.options={};state.error='';state.message=response.state.log.at(-1)?.summary||'Case updated.';
          draw();const result=root.querySelector('.bench-feedback');if(result){result.tabIndex=-1;result.focus();}
        } catch(err) {
          if(!isCurrent())return;
          const msg=err?.message||'Unable to update the case.';
          if(/conflict|stale|version|changed in another/i.test(msg)) {
            try {state.record=await global.caseStore.read();state.options={};state.message='';state.error='Another reviewer changed this case. Review the refreshed record and submit again.';draw();}
            catch{notify(msg,true);}
          } else notify(msg,true);
        } finally {state.busy=false;button.disabled=false;}
      };
    }
    root.innerHTML=el('p','bench-empty','Loading sample cases…');
    try {state.record=await global.caseStore.read();if(isCurrent())draw();}
    catch(err) {if(isCurrent()){root.innerHTML=el('p','bench-error',err?.message||'Unable to load the sample cases.')+'<button type="button" class="bench-submit">Retry</button>';root.querySelector('button').onclick=()=>render(root,tab,onlyActions);}}
  }
  global.bench={render};
})(globalThis);
