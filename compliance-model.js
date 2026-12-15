/* Shared proposed-program rules. The server supplies the authenticated actor and clock. */
(function (scope) {
  'use strict';
  const classes = ['producer','manufacturer','lab','retailer','courier','personal','patient','caregiver','clinician','cpa','board'];
  const roles = [...classes,'regulator','applicant','registry'];
  const forms = ['Flower','Oral','Continuity compound'];
  const active = 'Active';
  const limits = {
    flowerPercent:1, flowerGrams:0.5, flowerThc:5, flowerPack:10, medicalThc:10, medicalPackThc:1000,
    rooted:6, flowering:3, dryGrams:30, aflatoxinB1:5, aflatoxinSum:20, ochratoxin:20,
    metals:{flower:{lead:0.5,arsenic:0.2,cadmium:0.2,mercury:0.1},oral:{lead:0.5,arsenic:1.5,cadmium:0.5,mercury:3}}
  };
  const tables = ['licenses','lots','orders','sales','incidents','findings','households','reviews','assignments','enforcements','events','inputs','manifests'];
  const authority={
    applyLicense:['1.1.5','1.2.1','1.3.2','1.3.11'],decideLicense:['1.1.5','1.3.2','1.3.11'],
    registerLot:['1.2.4','1.2.5','1.3.3'],recordTest:['1.3.4','1.4.3','1.4.4','1.4.5'],
    releaseLot:['1.2.5','1.3.4','1.6.1','1.6.2','1.6.3','1.6.4'],receiveLot:['1.3.5','1.9.2'],
    importOrder:['1.2.1','1.2.2','1.2.3','1.2.4','1.2.5'],revokeOrder:['1.2.3','1.9.2'],
    handoff:['1.2.3','1.3.5','1.3.6','1.9.2'],moveDelivery:['1.3.5','1.3.6','1.9.2'],
    reportIncident:['1.3.8','1.11.1','1.11.2','1.11.3'],recallLot:['1.3.8','1.11.3'],
    resolveIncident:['1.11.3','1.11.4','1.11.5'],auditSales:['1.8.1','1.8.3','1.8.4','1.8.7'],
    closeFinding:['1.8.7','1.9.1'],countHousehold:['1.3.7']
  };
  const permit={
    applyLicense:[...classes.filter(x=>x!=='board'),'applicant'],decideLicense:['regulator'],registerLot:['producer'],
    recordTest:['lab'],releaseLot:['regulator'],receiveLot:['retailer'],importOrder:['registry'],revokeOrder:['registry'],
    handoff:['retailer'],moveDelivery:['courier','retailer'],reportIncident:[...roles.filter(x=>x!=='registry')],
    recallLot:['regulator'],resolveIncident:['regulator'],auditSales:['cpa'],closeFinding:['regulator'],countHousehold:['personal']
  };
  Object.assign(authority,{updatePatient:['1.2.1','1.2.3'],renewLicense:['1.2.1','1.3.2'],decideRenewal:['1.2.1','1.3.2'],migratePatient:['1.1.7','1.2.1'],reviewChart:['1.2.2','1.2.3'],assignAudit:['1.8.1','1.8.2'],appointBoard:['1.1.3'],establishInfraction:['1.9.1','1.10.1','1.10.2']});
  Object.assign(permit,{updatePatient:['patient'],renewLicense:classes.filter(x=>x!=='board'),decideRenewal:['regulator'],migratePatient:['registry'],reviewChart:['clinician'],appointBoard:['regulator'],assignAudit:['regulator'],establishInfraction:['regulator']});
  const supplyRoles={registerInput:['producer'],clearInput:['regulator'],createInputManifest:['producer'],dispatchManifest:['courier'],receiveManifest:['manufacturer','retailer'],resolveManifest:['regulator'],manufactureBatch:['manufacturer'],createFinishedManifest:['manufacturer'],recallInput:['regulator']};
  for(const [action,roles] of Object.entries(supplyRoles)){
    permit[action]=roles;authority[action]=['1.3.12','1.3.3','1.3.4','1.9.2'];
  }
  const empty=()=>Object.fromEntries(tables.map(k=>[k,[]]));
  const initial=()=>({schema:1,sequence:0,...empty()});
  function check(test,message){if(!test)throw Error(message);}
  function actorCheck(a){check(a && roles.includes(a.role) && typeof a.org==='string' && a.org.length>0 && a.org.length<=200 && typeof a.id==='string' && a.id.length>0 && a.id.length<=200,'Authenticated role, organization and principal required.');}
  function date(value,label){check(typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value+'T12:00:00Z')) && new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value,'Enter a valid '+label+'.');return value;}
  function reference(value,label){check(typeof value==='string' && /^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,89}$/.test(value),'Enter an opaque '+label+' (letters, numbers, hyphen, period, slash or colon).');return value;}
  function number(value,min,max,label,integer=false){
    check((typeof value==='number' || typeof value==='string' && value.trim()!=='') && Number.isFinite(Number(value)),label+' is required.');
    const n=Number(value);check(n>=min && n<=max && (!integer||Number.isSafeInteger(n)),label+' is outside its allowed range.');return n;
  }
  function choice(x,options,label){check(options.includes(x),'Choose a listed '+label+'.');return x;}
  function attest(v,message){check(v===true,message);}
  function rec(s,key,id){const r=s[key].find(x=>x.id===id);check(r,'Record unavailable.');return r;}
  const personalClasses=['patient','clinician','caregiver','personal'];
  function scoped(l,a){return l.org===a.org&&(!personalClasses.includes(l.class)||l.subjectId===a.id);}
  function own(r,a){check(scoped(r,a),'Record unavailable to this organization or individual.');return r;}
  function isCurrent(l,day){return l.status===active && l.validFrom<=day && l.validUntil>=day;}
  function license(s,id,cls,day){const l=rec(s,'licenses',id);check(l.class===cls && isCurrent(l,day),'A current '+cls+' credential is required.');return l;}
  function currentOwn(s,a,cls,day){const l=s.licenses.find(x=>scoped(x,a) && x.class===cls && isCurrent(x,day));check(l,'A current '+cls+' credential is required for this organization.');return l;}
  const ref=(c,key)=>reference(c[key],key);
  const num=(c,key,max=1000000,min=0)=>number(c[key],min,max,key);
  const units=(c,key,min=1)=>number(c[key],min,1000000,key,true);
  function termEnd(start,years){const d=new Date(start+'T12:00:00Z');d.setUTCFullYear(d.getUTCFullYear()+years);return addDays(d.toISOString().slice(0,10),-1);}
  function terms(cls){const t={patient:[0,0,2],lab:[3000,1800,2],producer:[4000,2500,2],manufacturer:[3000,1800,2],retailer:[2400,1400,2],courier:[900,600,2],personal:[40,30,1]}[cls]||[0,0,1];return scope.credentialFeeSchedule?.[cls]||{initial:t[0],renewal:t[1],years:t[2]};}
  const addDays=(v,n)=>new Date(Date.parse(v+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
  const qtyEq=(a,b)=>Math.abs(a-b)<0.000001;
  const classLabel=key=>({manufacturer:'Commercial kitchen / manufacturer',lab:'Independent laboratory',personal:'Personal production',patient:'Patient medical enrollment',caregiver:'Caregiver authorization',cpa:'Independent CPA',clinician:'Prescriber verification'}[key]||key[0].toUpperCase()+key.slice(1));
  function visibleLot(s,l,a){return a.role==='regulator'||a.role==='producer'&&(l.producerOrg===a.org||l.allocations?.some(x=>x.producerOrg===a.org))||l.manufacturerOrg===a.org&&a.role==='manufacturer'||l.labOrg===a.org&&a.role==='lab'||l.retailOrg===a.org&&a.role==='retailer';}
  function recipientOK(s,sale,day){
    const o=rec(s,'orders',sale.order),p=license(s,o.patientLicense,'patient',day);
    if(sale.recipient===p.id)return true;
    const g=license(s,sale.recipient,'caregiver',day);check(g.patientLicense===p.id,'Recipient is not authorized for this patient.');return true;
  }
  function validOrder(s,o,day){
    check(o.status===active && o.validFrom<=day && o.validUntil>=day,'The medical fill authorization is inactive or outside its allowed dates.');
    license(s,o.patientLicense,'patient',day);license(s,o.clinicianLicense,'clinician',day);
    license(s,o.retailerLicense,'retailer',day);
  }
  function rollbackSale(s,sale,action,evidence){
    const l=rec(s,'lots',sale.lot),o=rec(s,'orders',sale.order);
    l.quarantineUnits+=sale.units;o.remaining+=sale.units;sale.status=action;sale.returnEvidence=evidence;
  }
  function productSpecification(c,form,day){
        const quantity=units(c,'units'),pack=units(c,'packUnits'),thc=num(c,'thcMg',10,0.000001),cbd=num(c,'cbdMg'),expires=date(c.expires,'product expiration date');
        check(expires>=day && pack<=quantity && thc*pack<=limits.medicalPackThc,'Verify package quantity, 1,000 mg THC package ceiling and expiry.');
        const weight=form==='Flower'||form==='Continuity compound'?num(c,'unitGrams',100,0.000001):0;
        if(form==='Flower')check(weight<=limits.flowerGrams&&thc<=limits.flowerThc&&100*thc/(weight*1000)<=limits.flowerPercent+1e-9&&pack<=limits.flowerPack,'Flower exceeds the proposed weight, potency, dose or package limit.');
        if(form==='Continuity compound')check(qtyEq(thc,weight*10)&&qtyEq(cbd,weight*100),'Continuity strength must equal 1% THC and 10% CBD by weight.');
    return {form,thcMg:thc,cbdMg:cbd,unitGrams:weight,packUnits:pack,units:quantity,available:quantity,quarantineUnits:0,expires,status:'Awaiting test'};
  }
  function mass(c,key,positive=false){
    const value=num(c,key,1000000,positive?0.001:0);
    check(qtyEq(value*1000,Math.round(value*1000)),'Enter grams to at most three decimal places.');
    return Math.round(value*1000)/1000;
  }
  const gramsLeft=(available,used)=>Math.round((available-used)*1000)/1000;
  function usableInput(s,id,day){
    const input=rec(s,'inputs',id);
    check(input.status==='Cleared'&&input.expires>=day,'Source material is held, unverified, recalled or expired.');
    return input;
  }
  function currentMaker(s,lot,day){
    return lot.manufacturerLicense?license(s,lot.manufacturerLicense,'manufacturer',day):license(s,lot.producerLicense,'producer',day);
  }
  function traceOK(s,lot,day){
    if(!lot.manufacturerLicense)return;
    for(const allocation of lot.allocations){
      const source=rec(s,'inputs',allocation.input),m=rec(s,'manifests',allocation.manifest);
      check(source.status==='Cleared'&&m.status==='Received'&&!m.hold,'Upstream material is held or recalled. Distribution is blocked.');
    }
  }
  function setHold(s,lot,reason,evidence){
    if(lot.status!=='Recalled')lot.status=reason;
    lot.containmentEvidence=evidence;
    for(const m of s.manifests.filter(m=>m.lot===lot.id))m.hold=lot.status;
  }
  function writeManifest(s,c,id,from,to,cargo,day){
    const refNo=ref(c,'manifestRef'),courier=license(s,c.courierLicense,'courier',day);
    check(!s.manifests.some(m=>m.manifestRef===refNo),'Manifest reference already recorded.');
    const m={id,manifestRef:refNo,status:'Prepared',fromLicense:from.id,fromOrg:from.org,fromSite:from.siteRef,toLicense:to.id,toOrg:to.org,toSite:to.siteRef,courierLicense:courier.id,courierOrg:courier.org,sealRef:ref(c,'sealRef'),storageRef:ref(c,'storageRef'),driverRef:ref(c,'driverRef'),prepared:day,...cargo};
    s.manifests.push(m);return m;
  }
  function routeCurrent(s,m,day){
    license(s,m.fromLicense,m.input?'producer':'manufacturer',day);
    license(s,m.toLicense,m.input?'manufacturer':'retailer',day);
    license(s,m.courierLicense,'courier',day);
    check(!m.hold,'This manifest is on hold.');
    if(m.input){usableInput(s,m.input,day);return;}
    const lot=rec(s,'lots',m.lot);
    check(lot.status==='Manifested for transfer'&&lot.expires>=day,'Finished batch is held, recalled or expired.');
    traceOK(s,lot,day);
  }
  function receiveCargo(s,m,day){
    m.status='Received';m.received=day;
    if(m.input){m.remainingGrams=m.quantity;return;}
    const lot=rec(s,'lots',m.lot);lot.receiptRef=m.manifestRef;lot.status='Available';
  }
  function apply(old,a,c,nowISO) {
    actorCheck(a);check(c && typeof c.type==='string' && Object.hasOwn(permit,c.type) && permit[c.type].includes(a.role),'This action is outside the authenticated role.');
    check(typeof nowISO==='string' && !Number.isNaN(Date.parse(nowISO)),'The service clock is unavailable.');
    const now=new Date(nowISO).toISOString(),day=now.slice(0,10),s=JSON.parse(JSON.stringify(old));
    // Earlier persisted dockets predate separate raw material and custody ledgers.
    if(s.inputs===undefined)s.inputs=[];
    if(s.manifests===undefined)s.manifests=[];
    check(s.schema===1 && tables.every(k=>Array.isArray(s[k])) && Number.isSafeInteger(s.sequence),'Unsupported case store.');
    const seq=++s.sequence,id=prefix=>prefix+'-'+String(seq).padStart(6,'0');
    let target='',orgs=[a.org],eventLabel='';
    switch(c.type){
      case 'applyLicense':{
        const cls=choice(c.class,classes.filter(x=>x!=='board'),'credential class');
        check(a.role==='applicant'||a.role===cls,'Apply in your assigned capacity.');
        const siteRef=ref(c,'siteRef'),evidence=ref(c,'evidence');
        check(!s.licenses.some(l=>scoped(l,a)&&l.class===cls&&l.siteRef===siteRef&&(l.status==='Pending'||isCurrent(l,day))),'This scope already has a pending or active credential.');
        if(cls==='patient')check(!s.licenses.some(l=>scoped(l,a)&&l.class===cls&&l.validUntil),'Update or renew the existing patient credential.');
        if(['patient','clinician','cpa'].includes(cls))check(!s.licenses.some(l=>scoped(l,a)&&l.class===cls&&(l.status==='Pending'||isCurrent(l,day))),'This identity already has a pending or active credential.');
        let patientLicense='';
        if(['caregiver','personal'].includes(cls)){const p=license(s,c.patientLicense,'patient',day);patientLicense=p.id;if(cls==='personal')check(scoped(p,a),'The household permit must match the applicant’s medical enrollment.');}
        target=id('LIC');s.licenses.push({id:target,status:'Pending',class:cls,org:a.org,subjectId:a.id,applicantId:a.id,siteRef,evidence,patientLicense,fee:terms(cls).initial,waiverRequested:c.waiver===true,submitted:day});eventLabel='Application filed';break;
      }
      case 'decideLicense':{
        const l=rec(s,'licenses',c.license);check(l.status==='Pending','Only a pending credential may be decided.');
        const decision=choice(c.decision,['Approved','Denied'],'decision');
        l.reasonRef=ref(c,'reasonRef');l.decided=day;
        if(decision==='Approved'){
          attest(c.verified,'Verify supporting evidence, scope, identity, due process and eligibility.');
          if(l.patientLicense)license(s,l.patientLicense,'patient',day);
          l.validFrom=day;
          if(l.class==='personal')check(s.orders.some(o=>o.patientLicense===l.patientLicense&&o.form==='Flower'&&o.device&&o.status===active&&o.validFrom<=day&&o.validUntil>=day),'Active prescribed pilot flower with an approved device is required.');
          if(l.waiverRequested&&c.waiverApproved===true)l.fee=0;
          l.validUntil=termEnd(day,terms(l.class).years);
          l.status=active;
        }else l.status='Denied';
        target=l.id;orgs.push(l.org);eventLabel='Credential '+decision.toLowerCase();break;
      }
      case 'registerInput':{
        const producer=own(license(s,c.producerLicense,'producer',day),a),batchRef=ref(c,'batchRef');
        check(!s.inputs.some(x=>x.producerOrg===producer.org&&x.batchRef===batchRef)&&!s.lots.some(x=>!x.manufacturerLicense&&x.producerOrg===producer.org&&x.batchRef===batchRef),'Source batch reference already recorded.');
        const quantity=mass(c,'grams',true),expires=date(c.expires,'source expiry');check(expires>=day,'The source has expired.');
        target=id('RAW');s.inputs.push({id:target,batchRef,producerLicense:producer.id,producerOrg:producer.org,grams:quantity,availableGrams:quantity,expires,evidence:ref(c,'evidence'),status:'Awaiting source clearance'});eventLabel='Producer source recorded';break;
      }
      case 'clearInput':{
        const input=rec(s,'inputs',c.input);check(input.status==='Awaiting source clearance'&&input.expires>=day,'A current source awaiting clearance is required.');
        license(s,input.producerLicense,'producer',day);attest(c.verified,'Verify source identity, lawful disposition and any required independent certificate.');
        input.sourceBasis=choice(c.sourceBasis,['Source COA verified','Documented input-stage disposition'],'source disposition');input.sourceRef=ref(c,'sourceRef');input.status='Cleared';
        target=input.id;orgs.push(input.producerOrg);eventLabel='Source cleared for licensed transfer';break;
      }
      case 'createInputManifest':{
        const input=usableInput(s,c.input,day),producer=own(license(s,input.producerLicense,'producer',day),a),kitchen=license(s,c.manufacturerLicense,'manufacturer',day);
        check(producer.org!==kitchen.org,'Source and receiving kitchen must be distinct operators.');
        const quantity=mass(c,'grams',true);check(quantity<=input.availableGrams,'The dispatch exceeds unreserved source grams.');
        const manifest=writeManifest(s,c,id('MAN'),producer,kitchen,{input:input.id,batchRef:input.batchRef,sourceBasis:input.sourceBasis,sourceRef:input.sourceRef,quantity,basis:'g'},day);
        input.availableGrams=gramsLeft(input.availableGrams,quantity);target=manifest.id;orgs.push(kitchen.org,manifest.courierOrg);eventLabel='Source reserved on a licensed manifest';break;
      }
      case 'dispatchManifest':{
        const m=rec(s,'manifests',c.manifest);own(license(s,m.courierLicense,'courier',day),a);routeCurrent(s,m,day);
        check(m.status==='Prepared','Only a prepared manifest may be dispatched.');check(ref(c,'sealRef')===m.sealRef,'The dispatch seal must match the prepared manifest.');
        m.dispatchRef=ref(c,'evidence');m.dispatched=day;m.status='In transit';target=m.id;orgs.push(m.fromOrg,m.toOrg);eventLabel='Licensed shipment dispatched';break;
      }
      case 'receiveManifest':{
        const m=rec(s,'manifests',c.manifest);check(a.role===(m.input?'manufacturer':'retailer'),'Only the destination role can receive this shipment.');own(license(s,m.toLicense,a.role,day),a);
        check(m.status==='In transit','Receipt requires a dispatched shipment.');
        const observed=m.input?mass(c,'observedQuantity'):units(c,'observedQuantity',0);
        m.observedQuantity=observed;m.observedSeal=ref(c,'sealRef');m.receiptEvidence=ref(c,'evidence');m.intact=c.intact===true;m.arrival=day;
        let blocked=false;try{routeCurrent(s,m,day);}catch{blocked=true;}
        if(blocked||m.sealRef!==m.observedSeal||!m.intact||!qtyEq(observed,m.quantity)){
          m.status='Quarantined';m.discrepancy=blocked?'Authorizations or source status require review':'Count or seal mismatch';eventLabel='Receipt discrepancy quarantined';
        }else{receiveCargo(s,m,day);eventLabel='Licensee confirmed sealed receipt';}
        target=m.id;orgs.push(m.fromOrg,m.courierOrg);break;
      }
      case 'resolveManifest':{
        const m=rec(s,'manifests',c.manifest);check(m.status==='Quarantined','Only quarantined receipts may be resolved.');
        const decision=choice(c.decision,['Confirm reconciled receipt','Close as destroyed'],'disposition');attest(c.verified,'Independently reconcile all shipped and received amounts and seal evidence.');
        m.resolutionEvidence=ref(c,'evidence');
        if(decision==='Confirm reconciled receipt'){
          routeCurrent(s,m,day);const verified=m.input?mass(c,'verifiedQuantity'):units(c,'verifiedQuantity',0);
          check(qtyEq(verified,m.quantity),'Document reconciliation of the entire manifested quantity.');receiveCargo(s,m,day);
        }else{m.status='Destroyed';m.dispositionDate=day;if(m.lot)setHold(s,rec(s,'lots',m.lot),'Closed — destroyed',m.resolutionEvidence);}
        target=m.id;orgs.push(m.fromOrg,m.toOrg);eventLabel='Regulator resolved quarantined receipt';break;
      }
      case 'manufactureBatch':{
        const primary=rec(s,'manifests',c.manifest),kitchen=own(license(s,primary.toLicense,'manufacturer',day),a);
        const allocations=[{manifest:primary.id,grams:mass(c,'inputGrams',true)}];
        if(c.secondManifest){check(c.secondManifest!==primary.id,'The same manifest cannot be allocated twice.');allocations.push({manifest:ref(c,'secondManifest'),grams:mass(c,'secondGrams',true)});}
        else check(!Number(c.secondGrams||0),'Select the second manifest before allocating its grams.');
        let total=0;for(const allocation of allocations){
          const m=rec(s,'manifests',allocation.manifest);
          check(m.input&&m.toLicense===kitchen.id&&m.status==='Received'&&!m.hold,'Use an accepted source receipt for the same licensed premises.');
          const input=usableInput(s,m.input,day);check(allocation.grams<=m.remainingGrams,'The batch exceeds unallocated input at this kitchen.');
          allocation.input=input.id;allocation.sourceRef=input.sourceRef;allocation.producerLicense=input.producerLicense;allocation.producerOrg=input.producerOrg;
          m.remainingGrams=gramsLeft(m.remainingGrams,allocation.grams);total+=allocation.grams;
        }
        const yieldGrams=mass(c,'yieldGrams',true),wasteGrams=mass(c,'wasteGrams');check(qtyEq(total,yieldGrams+wasteGrams),'Cannabis-input yield plus documented waste must equal grams allocated.');
        const batchRef=ref(c,'batchRef');check(!s.lots.some(l=>l.manufacturerLicense===kitchen.id&&l.batchRef===batchRef),'Finished batch reference already recorded.');
        const lab=license(s,c.labLicense,'lab',day),retailer=license(s,c.retailerLicense,'retailer',day);
        check(lab.org!==kitchen.org&&lab.org!==retailer.org&&allocations.every(x=>x.producerOrg!==lab.org),'The finished-product laboratory must be independent of each source, kitchen and retailer.');
        const form=choice(c.form,['Oral','Continuity compound'],'authorized formulated presentation'),spec=productSpecification(c,form,day);
        target=id('LOT');s.lots.push({id:target,batchRef,manufacturerLicense:kitchen.id,manufacturerOrg:kitchen.org,allocations,yieldGrams,wasteGrams,wasteRef:ref(c,'wasteRef'),producerLicense:allocations[0].producerLicense,producerOrg:allocations[0].producerOrg,labLicense:lab.id,labOrg:lab.org,retailerLicense:retailer.id,retailOrg:retailer.org,...spec});
        orgs.push(lab.org,retailer.org,...allocations.map(x=>x.producerOrg));eventLabel='Finished batch registered for independent testing';break;
      }
      case 'createFinishedManifest':{
        const lot=rec(s,'lots',c.lot);check(lot.manufacturerLicense,'Select a kitchen batch.');
        const kitchen=own(license(s,lot.manufacturerLicense,'manufacturer',day),a),retail=license(s,lot.retailerLicense,'retailer',day);
        check(lot.status==='Released for transfer'&&lot.test&&!lot.test.defects.length&&lot.packageEvidence&&lot.expires>=day,'Finished batch requires independent testing and regulatory release.');
        traceOK(s,lot,day);
        const m=writeManifest(s,c,id('MAN'),kitchen,retail,{lot:lot.id,batchRef:lot.batchRef,sourceRef:lot.test.certificateRef,quantity:lot.units,basis:'units'},day);
        lot.status='Manifested for transfer';lot.outboundManifest=m.id;target=m.id;orgs.push(retail.org,m.courierOrg);eventLabel='Finished lot reserved for licensed retailer';break;
      }
      case 'recallInput':{
        const input=rec(s,'inputs',c.input);check(input.status!=='Recalled','Source already recalled.');
        const disposition=choice(c.disposition,['Safety hold','Recalled'],'protective action');input.status=disposition;input.containmentEvidence=ref(c,'evidence');
        for(const m of s.manifests.filter(m=>m.input===input.id)){m.hold=disposition;orgs.push(m.toOrg,m.courierOrg);}
        for(const lot of s.lots.filter(l=>l.allocations?.some(x=>x.input===input.id))){setHold(s,lot,disposition,input.containmentEvidence);orgs.push(lot.retailOrg,lot.manufacturerOrg,lot.labOrg);}
        target=input.id;orgs.push(input.producerOrg);eventLabel='Source and descendant batches '+disposition.toLowerCase();break;
      }
      case 'registerLot':{
        const p=own(license(s,c.producerLicense,'producer',day),a),lab=license(s,c.labLicense,'lab',day),r=license(s,c.retailerLicense,'retailer',day);
        check(lab.org!==p.org && lab.org!==r.org,'The laboratory must be independent of the source and receiving retailer.');
        const form=choice(c.form,['Flower'],'producer presentation. A licensed kitchen must register formulated output'),batchRef=ref(c,'batchRef');
        check(!s.lots.some(x=>x.producerOrg===a.org&&x.batchRef===batchRef)&&!s.inputs.some(x=>x.producerOrg===a.org&&x.batchRef===batchRef),'This producer lot reference already exists.');
        const specification=productSpecification(c,form,day);
        target=id('LOT');s.lots.push({id:target,batchRef,producerLicense:p.id,producerOrg:p.org,labLicense:lab.id,labOrg:lab.org,retailerLicense:r.id,retailOrg:r.org,...specification});orgs.push(lab.org,r.org);eventLabel='Lot registered in quarantine';break;
      }
      case 'recordTest':{
        const l=rec(s,'lots',c.lot);own(license(s,l.labLicense,'lab',day),a);check(l.status==='Awaiting test','This lot is not awaiting an initial certificate.');
        const cert=ref(c,'certificateRef'),sample=ref(c,'sampleRef'),method=ref(c,'methodRef');check(!s.lots.some(x=>x.test?.certificateRef===cert),'Certificate reference already used.');
        const matrix=l.form==='Flower'?'flower':'oral',result={},defects=[];
        for(const [k,max] of Object.entries(limits.metals[matrix])){result[k]=num(c,k);if(result[k]>max)defects.push(k+' upper bound');}
        for(const [key,max] of [['aflatoxinB1',5],['aflatoxinSum',20],['ochratoxin',20]]){result[key]=num(c,key);if(result[key]>max)defects.push(key+' upper bound');}
        check(result.aflatoxinSum>=result.aflatoxinB1,'Aflatoxin total cannot be less than B1.');
        const measuredThc=num(c,'assayThcMg'),upperThc=num(c,'upperThcMg'),measuredCbd=num(c,'assayCbdMg');
        check(upperThc>=measuredThc,'THC upper bound cannot be below the assay.');
        if(upperThc>limits.medicalThc||upperThc*l.packUnits>limits.medicalPackThc)defects.push('THC ceiling');
        if(l.form==='Flower'&&(upperThc>limits.flowerThc || upperThc>l.unitGrams*10+1e-9))defects.push('pilot ceiling');
        if(Math.abs(measuredThc-l.thcMg)>l.thcMg*.1+1e-9||Math.abs(measuredCbd-l.cbdMg)>l.cbdMg*.1+1e-9)defects.push('label assay');
        for(const k of ['independent','pesticides','microbial','matrixPanel','uniformity'])if(c[k]!==true)defects.push(k);
        l.test={certificateRef:cert,sampleRef:sample,methodRef:method,date:day,lab:l.labLicense,upperBounds:result,measuredThc,upperThc,measuredCbd,defects,independent:c.independent===true,pesticides:c.pesticides===true,microbial:c.microbial===true,matrixPanel:c.matrixPanel===true,uniformity:c.uniformity===true};
        l.status=defects.length?'Failed — hold':'Awaiting release';target=l.id;orgs.push(l.producerOrg,l.retailOrg);eventLabel=defects.length?'Laboratory failure and hold':'Passing certificate recorded';break;
      }
      case 'releaseLot':{
        const l=rec(s,'lots',c.lot);check(l.status==='Awaiting release'&&l.test&&!l.test.defects.length,'A passing independent certificate is required.');
        currentMaker(s,l,day);traceOK(s,l,day);license(s,l.labLicense,'lab',day);license(s,l.retailerLicense,'retailer',day);
        check(l.expires>=day,'The product has expired.');
        for(const k of ['nonCandy','childResistant','labelVerified','sealVerified'])attest(c[k],'All presentation, packaging, seal and label requirements must be confirmed.');
        l.packageEvidence=ref(c,'packageRef');l.status='Released for transfer';target=l.id;orgs.push(l.producerOrg,l.retailOrg,l.labOrg);eventLabel='Lot released for licensed transfer';break;
      }
      case 'receiveLot':{
        const l=rec(s,'lots',c.lot);own(license(s,l.retailerLicense,'retailer',day),a);check(!l.manufacturerLicense,'A kitchen batch requires its dispatched outbound manifest.');license(s,l.producerLicense,'producer',day);
        check(l.status==='Released for transfer'&&l.expires>=day,'Only a released, unexpired lot can be received.');attest(c.intact,'A sealed transfer with matched sender and receiver is required.');
        l.receiptRef=ref(c,'manifestRef');l.status='Available';target=l.id;orgs.push(l.producerOrg);eventLabel='Retail custody acknowledged';break;
      }
      case 'importOrder':{
        attest(c.attested,'The authenticated registry service must attest the unspent fill, eligibility, consent and signed order.');const registryRef=ref(c,'registryRef');
        check(!s.orders.some(o=>o.registryRef===registryRef),'This fill authorization already exists.');
        const p=license(s,c.patientLicense,'patient',day),md=license(s,c.clinicianLicense,'clinician',day),r=license(s,c.retailerLicense,'retailer',day);
        const from=date(c.validFrom,'order start'),until=date(c.validUntil,'order expiry'),form=choice(c.form,forms,'prescribed form');
        check(until>=day&&until>=from&&(Date.parse(until)-Date.parse(from))/86400000<90,'The authorized period may cover at most 90 calendar days and must not have expired.');
        const thc=num(c,'thcMg',form==='Flower'?5:10,0.000001),cbd=num(c,'cbdMg');if(form==='Flower')attest(c.device,'Medical necessity and an approved metered noncombustion device must be verified.');
        const qty=units(c,'units');target=id('ORD');s.orders.push({id:target,status:active,registryRef,patientLicense:p.id,patientOrg:p.org,clinicianLicense:md.id,clinicianOrg:md.org,retailerLicense:r.id,retailOrg:r.org,form,thcMg:thc,cbdMg:cbd,units:qty,remaining:qty,validFrom:from,validUntil:until,device:c.device===true});orgs.push(p.org,md.org,r.org);eventLabel='Verified registry fill imported';break;
      }
      case 'revokeOrder':{
        const o=rec(s,'orders',c.order);check(o.status===active,'Order already revoked.');o.status='Revoked';o.revokeRef=ref(c,'reasonRef');target=o.id;orgs.push(o.patientOrg,o.retailOrg,o.clinicianOrg);eventLabel='Registry authority revoked';break;
      }
      case 'handoff':{
        const o=rec(s,'orders',c.order),l=rec(s,'lots',c.lot);check(o.retailOrg===a.org&&l.retailOrg===a.org&&o.retailerLicense===l.retailerLicense,'Order and lot must be assigned to this licensed retailer.');
        validOrder(s,o,day);traceOK(s,l,day);check(l.status==='Available' && l.expires>=day && l.test && !l.test.defects.length && l.packageEvidence,'Lot must be released, received, unexpired and free of holds.');
        check(o.form===l.form&&qtyEq(o.thcMg,l.thcMg)&&qtyEq(o.cbdMg,l.cbdMg),'Form, THC and CBD per unit must match the prescription.');
        const qty=units(c,'units');check(l.available>=qty&&o.remaining>=qty,'Insufficient stock or remaining medical authorization.');
        const mode=choice(c.mode,['Counter','Delivery'],'fulfillment mode'),sale={id:id('SAL'),status:mode==='Counter'?'Completed':'Reserved',mode,lot:l.id,order:o.id,retailOrg:a.org,retailerLicense:o.retailerLicense,recipient:ref(c,'recipient'),units:qty,date:day,receiptRef:ref(c,'receiptRef'),certificateRef:l.test.certificateRef};
        check(!s.sales.some(q=>q.retailOrg===a.org&&q.receiptRef===sale.receiptRef),'Retail receipt already recorded.');
        recipientOK(s,sale,day);attest(c.identity,'Verify recipient identity and the current registry balance.');sale.identityVerified=true;sale.authorityEvidence=o.registryRef;
        if(mode==='Delivery'){const courier=license(s,c.courierLicense,'courier',day);sale.courierLicense=courier.id;sale.courierOrg=courier.org;orgs.push(courier.org);}
        l.available-=qty;o.remaining-=qty;s.sales.push(sale);target=sale.id;orgs.push(o.patientOrg);eventLabel=mode==='Counter'?'Dispensing handoff recorded':'Sealed delivery reserved';break;
      }
      case 'moveDelivery':{
        const x=rec(s,'sales',c.sale);check(x.mode==='Delivery'&&(a.role==='courier'?x.courierOrg:x.retailOrg)===a.org,'Delivery unavailable.');
        const stage=choice(c.stage,['Dispatch','Complete','Return'],'stage'),ev=ref(c,'evidence');
        if(stage==='Return'){check(['Reserved','In transit'].includes(x.status),'Return already recorded or delivery completed.');rollbackSale(s,x,'Returned to quarantine',ev);}
        else{
          check(a.role==='courier','Only the assigned courier can dispatch or complete delivery.');license(s,x.courierLicense,'courier',day);
          const l=rec(s,'lots',x.lot),o=rec(s,'orders',x.order);validOrder(s,o,day);check(l.status==='Available'&&l.expires>=day,'Held or expired stock requires return to quarantine.');traceOK(s,l,day);
          attest(c.intact,'Seal verification required.');
          if(stage==='Dispatch'){check(x.status==='Reserved','Only a reserved delivery may be dispatched.');x.status='In transit';x.dispatchEvidence=ev;}
          else{check(x.status==='In transit','Dispatch is required first.');attest(c.identity,'Verify the intended recipient at handoff.');check(c.recipient===x.recipient,'Presented recipient does not match this manifest.');recipientOK(s,x,day);x.status='Completed';x.completionEvidence=ev;}
        }
        target=x.id;orgs.push(x.courierOrg,x.retailOrg);eventLabel='Delivery '+x.status.toLowerCase();break;
      }
      case 'migratePatient':{
        const org=ref(c,'patientOrg'),patientId=ref(c,'patientId');attest(c.verified,'Verify an existing active CURT enrollment, eligibility and identity.');
        check(!s.licenses.some(l=>l.class==='patient'&&l.org===org&&l.subjectId===patientId&&l.status!=='Denied'),'A patient application or credential already exists.');
        target=id('LIC');s.licenses.push({id:target,class:'patient',org,subjectId:patientId,status:active,siteRef:'Registry-migration',evidence:ref(c,'evidence'),fee:0,validFrom:day,validUntil:termEnd(day,2),submitted:day});orgs.push(org);eventLabel='Existing patient credential migrated';break;
      }
      case 'appointBoard':{
        const org=ref(c,'boardOrg');attest(c.verified,'Verify the appointment, disclosure and authority to serve.');
        check(!s.licenses.some(l=>l.org===org&&l.class==='board'&&isCurrent(l,day)),'An appointment already exists.');
        const until=date(c.validUntil,'appointment end');check(until>=day,'Appointment has expired.');
        target=id('LIC');s.licenses.push({id:target,class:'board',org,status:active,siteRef:'Medical-advisory-board',evidence:ref(c,'evidence'),fee:0,validFrom:day,validUntil:until});orgs.push(org);eventLabel='Board appointment recorded';break;
      }
      case 'updatePatient':{
        const p=own(rec(s,'licenses',c.license),a);check(p.class==='patient'&&p.validFrom,'A previously issued patient license is required.');
        p.updateEvidence=ref(c,'evidence');p.updated=day;target=p.id;eventLabel='Patient information update received';break;
      }
      case 'renewLicense':{
        const l=own(rec(s,'licenses',c.license),a);check(l.class===a.role&&l.status===active&&l.validUntil,'Only an issued credential in this capacity can be renewed.');
        check(day>=addDays(l.validUntil,-60),'Renewal opens 60 days before expiration.');check(l.renewal?.status!=='Pending','Renewal is already pending.');
        l.renewal={status:'Pending',submitted:day,evidence:ref(c,'evidence'),fee:terms(l.class).renewal,waiverRequested:c.waiver===true};
        target=l.id;eventLabel='Renewal submitted';break;
      }
      case 'decideRenewal':{
        const l=rec(s,'licenses',c.license);check(l.renewal?.status==='Pending','A pending renewal is required.');
        const decision=choice(c.decision,['Approved','Denied'],'decision');l.renewal.reasonRef=ref(c,'reasonRef');
        if(decision==='Approved'){
          attest(c.verified,'Verify current eligibility and supporting evidence.');if(l.patientLicense)license(s,l.patientLicense,'patient',day);
          if(l.class==='personal')check(s.orders.some(o=>o.patientLicense===l.patientLicense&&o.form==='Flower'&&o.device&&o.status===active&&o.validFrom<=day&&o.validUntil>=day),'A current pilot flower prescription is required.');
          const start=day>l.validUntil?day:addDays(l.validUntil,1);if(day>l.validUntil)l.validFrom=day;l.validUntil=termEnd(start,terms(l.class).years);
          if(l.renewal.waiverRequested&&c.waiverApproved===true)l.renewal.fee=0;
        }
        l.renewal.status=decision;l.renewal.decided=day;target=l.id;orgs.push(l.org);eventLabel='Renewal '+decision.toLowerCase();break;
      }
      case 'reviewChart':{
        const o=rec(s,'orders',c.order);own(license(s,o.clinicianLicense,'clinician',day),a);validOrder(s,o,day);
        attest(c.consent,'Confirm current assignment and consent to review.');const decision=choice(c.decision,['Continue','Reassess','Refer','Recommend discontinuation'],'clinical decision');
        target=id('REV');s.reviews.push({id:target,order:o.id,patientLicense:o.patientLicense,patientOrg:o.patientOrg,clinicianOrg:a.org,clinicianLicense:o.clinicianLicense,signedBy:a.id,date:day,decision,evidence:ref(c,'evidence')});
        orgs.push(o.patientOrg);eventLabel='Assigned patient review signed';break;
      }
      case 'reportIncident':{
        const level=choice(c.level,['Routine','Serious','Credible product hazard'],'severity'),kind=choice(c.kind,['Adverse reaction','Child exposure','Pet exposure','Suspected diversion','Product defect','Other'],'report type');
        let lot=null;if(c.lot){lot=rec(s,'lots',c.lot);check(visibleLot(s,lot,a)||s.sales.some(x=>x.lot===lot.id&&(x.courierOrg===a.org||rec(s,'orders',x.order).patientOrg===a.org)),'Lot unavailable to this reporter.');}
        const evidence=c.evidence?ref(c,'evidence'):'Unknown';let containment='Review requested';
        if(lot&&level==='Credible product hazard'&&visibleLot(s,lot,a)){if(lot.status!=='Recalled')setHold(s,lot,'Safety hold',evidence);containment='Distribution blocked';}
        target=id('INC');s.incidents.push({id:target,org:a.org,reportedBy:a.id,status:'Open',lot:lot?.id||'',level,kind,evidence,containment,at:now,notice:level==='Credible product hazard'?'Immediate hold, notify DPS and downstream within two hours; DSHS separately if reportable':level==='Serious'?'DSHS within 24 hours after awareness':'DSHS within five business days for mandatory reporters'});eventLabel='Safety report received';break;
      }
      case 'recallLot':{
        const l=rec(s,'lots',c.lot);const disposition=choice(c.disposition,['Safety hold','Recalled'],'protective action');check(l.status!=='Recalled','Lot is already recalled.');
        setHold(s,l,disposition,ref(c,'evidence'));target=l.id;orgs.push(l.producerOrg,l.labOrg,l.retailOrg);eventLabel='Lot '+disposition.toLowerCase();break;
      }
      case 'resolveIncident':{
        const x=rec(s,'incidents',c.incident);check(x.status==='Open','Only open cases can be closed.');attest(c.verified,'Verify triage, necessary referrals and corrective documentation.');
        x.closure=ref(c,'evidence');x.status='Closed';x.closed=day;target=x.id;orgs.push(x.org);eventLabel='Safety case closed';break;
      }
      case 'assignAudit':{
        const firm=license(s,c.cpaLicense,'cpa',day),r=license(s,c.retailerLicense,'retailer',day);check(firm.org!==r.org,'An independent CPA firm is required.');
        const from=date(c.validFrom,'period start'),until=date(c.validUntil,'period end');check(from<=until&&until<=day,'The audit period must be completed.');
        attest(c.independent,'Verify the independent engagement and minimum necessary access.');target=id('AUP');
        s.assignments.push({id:target,cpaOrg:firm.org,cpaLicense:firm.id,retailerLicense:r.id,retailOrg:r.org,validFrom:from,validUntil:until,evidence:ref(c,'evidence'),status:'Assigned'});orgs.push(firm.org,r.org);eventLabel='Independent engagement assigned';break;
      }
      case 'auditSales':{
        const as=rec(s,'assignments',c.assignment);own(license(s,as.cpaLicense,'cpa',day),a);check(as.status==='Assigned','This engagement has already been reported.');
        const population=s.sales.filter(x=>x.retailerLicense===as.retailerLicense&&x.date>=as.validFrom&&x.date<=as.validUntil);
        const exceptions=[];for(const x of population){const l=s.lots.find(z=>z.id===x.lot),o=s.orders.find(z=>z.id===x.order);
          if(!o||!l||!x.receiptRef||!x.certificateRef||x.certificateRef!==l.test?.certificateRef||o.retailerLicense!==x.retailerLicense||o.validFrom>x.date||o.validUntil<x.date||l.expires<x.date||!x.identityVerified||!x.authorityEvidence)exceptions.push(x.id);
        }
        const expected=units(c,'sourceCount',0),external=units(c,'externalExceptions',0);check(external<=Math.max(population.length,expected),'External exceptions exceed the population.');attest(c.verified,'Reconcile the independent source register and document the agreed procedures.');
        target=id('FND');s.findings.push({id:target,assignment:as.id,cpaOrg:a.org,retailOrg:as.retailOrg,checked:population.length,expected,exceptions,externalExceptions:external,status:exceptions.length||expected!==population.length||external?'Open':'No exceptions',evidence:ref(c,'evidence'),date:day});as.status='Reported';orgs.push(as.retailOrg);eventLabel='Agreed-upon procedures reported';break;
      }
      case 'closeFinding':{
        const f=rec(s,'findings',c.finding);check(f.status==='Open','Only open audit exceptions require correction.');attest(c.verified,'Verify corrective action independently.');
        f.correctiveRef=ref(c,'evidence');f.status='Closed';f.closed=day;target=f.id;orgs.push(f.cpaOrg,f.retailOrg);eventLabel='Audit exception closed';break;
      }
      case 'countHousehold':{
        const l=own(license(s,c.license,'personal',day),a);license(s,l.patientLicense,'patient',day);
        attest(c.complete,'Log totals for the entire shared residence, including quantities held offsite.');
        const rooted=units(c,'rooted',0),flowering=units(c,'flowering',0),dryGrams=num(c,'dryGrams');check(flowering<=rooted,'Flowering plants cannot exceed all rooted plants.');
        target=id('HOM');s.households.push({id:target,org:a.org,license:l.id,day,rooted,flowering,dryGrams,evidence:ref(c,'evidence'),status:rooted>limits.rooted||flowering>limits.flowering||dryGrams>limits.dryGrams?'Exceeds limit — review':'Within logged limits'});eventLabel='Household count filed';break;
      }
      case 'establishInfraction':{
        const l=rec(s,'licenses',c.license);check(l.validFrom,'A credential holder is required.');const occurrence=ref(c,'occurrence'),duty=ref(c,'duty'),on=date(c.occurred,'occurrence date');check(on<=day,'The occurrence cannot be in the future.');
        check(!s.enforcements.some(e=>e.license===l.id&&e.occurrence===occurrence),'The same occurrence has already been recorded.');
        attest(c.finalOrder,'Confirm service, opportunity to contest and final unstayed determination.');const severity=choice(c.severity,['Minor','Major','Critical'],'severity');
        const prior=s.enforcements.filter(e=>e.license===l.id&&e.duty===duty&&e.status==='Final'&&e.date<on&&on<=termEnd(e.date,2)).length;
        const max=['patient','personal','caregiver','clinician','cpa','board'].includes(l.class)?0:severity==='Minor'?(prior?500:0):severity==='Major'?(prior?3000:1500):5000;
        const penalty=number(c.penalty,0,max,'Commercial assessment in dollars');target=id('ENF');
        s.enforcements.push({id:target,org:l.org,license:l.id,occurrence,occurred:on,duty,severity,prior,penalty,status:'Final',date:day,evidence:ref(c,'evidence')});orgs.push(l.org);eventLabel='Final infraction order entered';break;
      }
    }
    s.events.push({id:id('EVT'),sequence:seq,type:c.type,target,label:eventLabel,actor:a.id,role:a.role,orgs:[...new Set(orgs)],at:now});return s;
  }
  function view(s,a,nowISO=new Date().toISOString()){
    actorCheck(a);const day=nowISO.slice(0,10),all=a.role==='regulator',service=a.role==='registry',v=empty();
    const commercial=['producer','manufacturer','lab','retailer','courier'];
    const ownLic=l=>scoped(l,a)&&(a.role===l.class||a.role==='applicant'&&l.applicantId===a.id);
    const activeOwn=cls=>s.licenses.some(l=>scoped(l,a)&&l.class===cls&&isCurrent(l,day));
    const ownPatients=s.licenses.filter(l=>l.class==='patient'&&scoped(l,a)&&['patient','personal'].includes(a.role)).map(l=>l.id);
    const guarded=a.role==='caregiver'?s.licenses.filter(l=>ownLic(l)&&isCurrent(l,day)).map(l=>l.patientLicense):[];
    v.orders=s.orders.filter(o=>all||service||a.role==='patient'&&ownPatients.includes(o.patientLicense)||a.role==='clinician'&&activeOwn('clinician')&&scoped(rec(s,'licenses',o.clinicianLicense),a)||a.role==='retailer'&&activeOwn('retailer')&&o.retailOrg===a.org||guarded.includes(o.patientLicense));
    const pts=v.orders.map(o=>o.patientLicense);
    v.licenses=s.licenses.filter(l=>all||service||ownLic(l)||a.role==='personal'&&ownPatients.includes(l.id)||l.class==='patient'&&(pts.includes(l.id)||guarded.includes(l.id))||l.class==='caregiver'&&isCurrent(l,day)&&(ownPatients.includes(l.patientLicense)||a.role==='retailer'&&pts.includes(l.patientLicense))).map(l=>{
      if(all||service||ownLic(l))return l;
      return {id:l.id,class:l.class,status:l.status,validFrom:l.validFrom,validUntil:l.validUntil,patientLicense:l.patientLicense||''};
    });
    v.sales=s.sales.filter(x=>all||a.role==='retailer'&&activeOwn('retailer')&&x.retailOrg===a.org||a.role==='courier'&&activeOwn('courier')&&x.courierOrg===a.org||['patient','caregiver'].includes(a.role)&&v.orders.some(o=>o.id===x.order)).map(x=>a.role==='courier'?{id:x.id,status:x.status,mode:x.mode,lot:x.lot,recipient:x.recipient,units:x.units,date:x.date,receiptRef:x.receiptRef}:x);
    v.manifests=(s.manifests||[]).filter(m=>all||activeOwn(a.role)&&(a.role==='producer'&&m.input&&m.fromOrg===a.org||a.role==='manufacturer'&&(m.input?m.toOrg:m.fromOrg)===a.org||a.role==='retailer'&&m.lot&&m.toOrg===a.org||a.role==='courier'&&m.courierOrg===a.org));
    v.inputs=(s.inputs||[]).filter(r=>all||a.role==='producer'&&activeOwn(a.role)&&r.producerOrg===a.org||a.role==='manufacturer'&&activeOwn(a.role)&&v.manifests.some(m=>m.input===r.id)).map(r=>{
      if(all||a.role==='producer')return r;
      const {availableGrams,evidence,...source}=r;return source;
    });
    v.lots=s.lots.filter(l=>visibleLot(s,l,a)&&(all||activeOwn(a.role))).map(l=>{
      if(a.role!=='producer'||!l.allocations)return l;
      const {allocations,producerLicense,producerOrg,...product}=l;
      return {...product,allocations:allocations.filter(x=>x.producerOrg===a.org)};
    });
    v.reviews=s.reviews.filter(x=>all||a.role==='clinician'&&activeOwn('clinician')&&scoped(rec(s,'licenses',x.clinicianLicense),a)||a.role==='patient'&&ownPatients.includes(x.patientLicense));
    v.incidents=s.incidents.filter(x=>all||x.reportedBy===a.id);
    v.households=s.households.filter(x=>all||a.role==='personal'&&scoped(rec(s,'licenses',x.license),a));
    v.assignments=s.assignments.filter(x=>all||a.role==='cpa'&&activeOwn('cpa')&&x.cpaOrg===a.org||a.role==='retailer'&&x.retailOrg===a.org);
    v.findings=s.findings.filter(x=>all||a.role==='cpa'&&activeOwn('cpa')&&x.cpaOrg===a.org||a.role==='retailer'&&x.retailOrg===a.org);
    v.enforcements=s.enforcements.filter(x=>all||x.org===a.org&&v.licenses.some(l=>l.id===x.license));
    const visibleIds=new Set(Object.values(v).flat().map(x=>x.id));
    v.events=s.events.filter(e=>all||visibleIds.has(e.target)&&(e.actor===a.id||e.orgs.includes(a.org))).map(e=>all?e:{id:e.id,sequence:e.sequence,type:e.type,target:e.target,label:e.label,at:e.at});
    v.directory=s.licenses.filter(l=>commercial.includes(l.class)&&isCurrent(l,day)).map(l=>({id:l.id,class:l.class,org:l.org,siteRef:l.siteRef,status:l.status,validUntil:l.validUntil}));
    v.summary={credentials:v.licenses.length,pending:v.licenses.filter(l=>l.status==='Pending'||l.renewal?.status==='Pending').length,lots:v.lots.length,orders:v.orders.length,openCases:v.incidents.filter(i=>i.status==='Open').length};
    return JSON.parse(JSON.stringify(v));
  }
  function actions(a,v){
    actorCheck(a);if(v?.schema===1)v=view(v,a);v=v||empty();
    const opt=(value,label=value)=>({value,label});
    const f=(name,label,type='text',extra={})=>({name,label,type,required:true,...extra});
    const t=(k,l,required=true)=>f(k,l,'text',{required,placeholder:'Opaque reference'});
    const n=(k,l,min=0,max=1000000,step='any')=>f(k,l,'number',{min,max,step});
    const u=(k,l,min=1)=>n(k,l,min,1000000,1);
    const b=(k,l,required=true)=>f(k,l,'checkbox',{required});
    const dt=(k,l)=>f(k,l,'date');
    const sel=(k,l,opts,required=true)=>f(k,l,'select',{required,options:opts.map(x=>typeof x==='string'?opt(x):x)});
    const records=(key,fn=()=>true)=>(v[key]||[]).filter(fn).map(x=>opt(x.id,[x.id,x.class&&classLabel(x.class),x.batchRef,x.manifestRef,x.form,x.status].filter(Boolean).join(' · ')));
    const pick=(k,l,key,fn,required=true)=>sel(k,l,records(key,fn),required);
    const lic=(k,l,cls,key='licenses',required=true)=>pick(k,l,key,x=>x.class===cls&&x.status===active,required);
    const lot=(...statuses)=>pick('lot','Product lot','lots',x=>!statuses.length||statuses.includes(x.status));
    const dec=()=>[sel('decision','Decision',['Approved','Denied']),t('reasonRef','Decision and reasons reference'),b('verified','I verified identity, authority, eligibility and the complete evidence.',false),b('waiverApproved','Approve documented hardship waiver if requested.',false)];
    const evidence=()=>t('evidence','Supporting record reference');
    const prodForm=()=>sel('form','Authorized presentation',forms);
    const dose=()=>[n('thcMg','THC per unit (mg)',0.000001,10),n('cbdMg','CBD per unit (mg)')];
    const dispatchFields=()=>[lic('courierLicense','Assigned licensed courier','courier','directory'),t('manifestRef','Unique shipment manifest'),t('sealRef','Expected seal ID'),t('driverRef','Authorized driver record'),t('storageRef','Storage and transport conditions record')];
    const accepted=m=>m.input&&m.status==='Received'&&!m.hold&&m.remainingGrams>0;
    const defs={
      registerInput:['Register source material','Register a traceable source batch before transferring it to a licensed kitchen.',[lic('producerLicense','Your producer license','producer'),t('batchRef','Source batch reference'),n('grams','Source mass in grams',.001,1000000,.001),dt('expires','Source expiration'),evidence()]],
      clearInput:['Verify source disposition','Confirm input-stage testing and source documentation before any dispatch.',[pick('input','Source awaiting clearance','inputs',x=>x.status==='Awaiting source clearance'),sel('sourceBasis','Clearance basis',['Source COA verified','Documented input-stage disposition']),t('sourceRef','Certificate or documented disposition'),b('verified','Source identity, applicable certificate and disposition verified.')]],
      createInputManifest:['Prepare a kitchen shipment','Reserve available source grams for a specific licensed kitchen and courier.',[pick('input','Cleared source batch','inputs',x=>x.status==='Cleared'&&x.availableGrams>0),lic('manufacturerLicense','Receiving kitchen premises','manufacturer','directory'),n('grams','Source grams to reserve',.001,1000000,.001),...dispatchFields()]],
      dispatchManifest:['Dispatch a licensed shipment','Check the prepared seal and route. Dispatch and receipt are recorded separately.',[pick('manifest','Prepared shipment','manifests',m=>m.status==='Prepared'&&!m.hold),t('sealRef','Seal observed at pickup'),evidence()]],
      receiveManifest:['Receive a manifested shipment','Record the observed count or weight and seal even when they differ. A discrepancy quarantines the shipment.',[pick('manifest','Incoming shipment','manifests',m=>m.status==='In transit'&&(a.role==='manufacturer'?m.input:m.lot)),n('observedQuantity','Observed quantity in manifest units',0,1000000,.001),t('sealRef','Observed seal reference'),b('intact','Seal intact and storage conditions maintained.',false),evidence()]],
      resolveManifest:['Resolve a quarantined shipment','Record destruction or independently verify a full reconciliation. Recall and upstream holds continue to bind.',[pick('manifest','Quarantined shipment','manifests',m=>m.status==='Quarantined'),sel('decision','Disposition',['Confirm reconciled receipt','Close as destroyed']),f('verifiedQuantity','Verified quantity for reconciled receipt','number',{required:false,min:0,max:1000000,step:.001}),evidence(),b('verified','Disposition and quantity reconciliation independently documented.')]],
      manufactureBatch:['Register a finished kitchen batch','Allocate accepted input grams and reconcile cannabis material retained and wasted, separately from finished dispensing units.',[pick('manifest','Accepted input receipt','manifests',accepted),n('inputGrams','Cannabis grams allocated from this receipt',.001,1000000,.001),pick('secondManifest','Additional accepted receipt, if used','manifests',accepted,false),f('secondGrams','Grams from additional receipt','number',{required:false,min:.001,max:1000000,step:.001}),n('yieldGrams','Cannabis input mass accounted for in output (g)',.001,1000000,.001),n('wasteGrams','Documented cannabis waste (g)',0,1000000,.001),t('wasteRef','Waste or zero-waste reconciliation record'),t('batchRef','Unique finished batch reference'),lic('labLicense','Independent final-product laboratory','lab','directory'),lic('retailerLicense','Receiving retailer','retailer','directory'),sel('form','Permitted finished presentation',['Oral','Continuity compound']),u('units','Finished dosing units'),u('packUnits','Units per package'),...dose(),f('unitGrams','Finished unit mass in grams for continuity compound','number',{required:false,min:.000001,step:'any'}),dt('expires','Finished product expiration')]],
      createFinishedManifest:['Prepare a finished batch shipment','Ship a specifically released kitchen batch to the licensed retailer named on the batch.',[pick('lot','Released kitchen batch','lots',l=>l.manufacturerLicense&&l.status==='Released for transfer'),...dispatchFields()]],
      recallInput:['Hold or recall source and descendants','Blocks all linked input shipments, finished batches, retail sales and pending delivery handoffs.',[pick('input','Producer source batch','inputs',i=>i.status!=='Recalled'),sel('disposition','Protective action',['Safety hold','Recalled']),evidence()]],
      applyLicense:['Apply for a credential','Use references to privately held evidence. The department reviews the applicant and the requested scope.',[
        sel('class','Credential class',(a.role==='applicant'?classes.filter(x=>x!=='board'):[a.role]).map(k=>opt(k,classLabel(k)))),t('siteRef','Premises or personal account reference'),evidence(),...(['personal','caregiver','applicant'].includes(a.role)?[t('patientLicense','Linked patient license (household or caregiver only)',a.role!=='applicant')]:[]),b('waiver','Request a hardship waiver if the credential has a fee.',false)]],
      decideLicense:['Decide an application','The signed decision records the reason and fee determination.',[pick('license','Pending application','licenses',l=>l.status==='Pending'),...dec()]],
      migratePatient:['Migrate an existing CURT patient','Authenticated registry service operation for verified existing patients.',[t('patientOrg','Patient organization reference'),t('patientId','Verified patient account identifier'),evidence(),b('verified','Existing CURT enrollment and current eligibility verified.')]],
      appointBoard:['Record a board appointment','Record the appointing instrument and authorized term.',[t('boardOrg','Appointee account reference'),dt('validUntil','Appointment end'),evidence(),b('verified','I verified appointment authority and disclosures.')]],
      updatePatient:['Update my license information','Submit a reference to verified changes. This preserves your present expiration date.',[pick('license','My patient license','licenses',l=>l.class==='patient'&&l.validFrom),evidence()]],
      renewLicense:['Request renewal','Patient licenses run for two years. Renewal opens 60 days before expiry and requires approval.',[pick('license','Issued credential','licenses',l=>l.class===a.role&&!!l.validUntil),evidence(),b('waiver','Request a hardship waiver if applicable.',false)]],
      decideRenewal:['Decide a renewal','Review the updated evidence and record a determination.',[pick('license','Pending renewal','licenses',l=>l.renewal?.status==='Pending'),...dec()]],
      registerLot:['Register a production lot','Identify the laboratory, receiving retailer and labeled unit quantities.',[lic('producerLicense','Your producer license','producer'),lic('labLicense','Independent laboratory','lab','directory'),lic('retailerLicense','Receiving retailer','retailer','directory'),t('batchRef','Producer batch reference'),sel('form','Presentation',['Flower']),u('units','Total units'),u('packUnits','Units per package'),...dose(),f('unitGrams','Unit mass in grams (flower and continuity compound)','number',{required:false,min:.000001,step:'any'}),dt('expires','Lot expiration')]],
      recordTest:['File laboratory certificate','Enter uncertainty-adjusted upper bounds and confirm the full matrix-specific panel. Failed criteria hold the lot.',[lot('Awaiting test'),t('certificateRef','Certificate of analysis reference'),t('sampleRef','Independent sample custody reference'),t('methodRef','Validated method and panel reference'),...['lead','arsenic','cadmium','mercury'].map(k=>n(k,k[0].toUpperCase()+k.slice(1)+' upper bound (µg/g)')),...[['aflatoxinB1','Aflatoxin B1'],['aflatoxinSum','Total aflatoxins'],['ochratoxin','Ochratoxin A']].map(([k,l])=>n(k,l+' upper bound (µg/kg)')),n('assayThcMg','Measured total THC (mg/unit)'),n('upperThcMg','Upper total THC (mg/unit)'),n('assayCbdMg','Measured CBD (mg/unit)'),...Object.entries({independent:'Independent sample, accredited scope and conflicts verified',pesticides:'All required pesticides passed',microbial:'Microbial and specified organisms panel passed',matrixPanel:'Full required matrix panel including identity, foreign matter and applicable solvents passed',uniformity:'Unit uniformity and label tolerances passed'}).map(([k,l])=>b(k,l,false))]],
      releaseLot:['Release a tested lot','Review the independent certificate and packaging evidence before transfer.',[lot('Awaiting release'),t('packageRef','Reviewed packaging evidence'),b('nonCandy','No candy-like presentation or child appeal.'),b('childResistant','Child-resistant package passed.'),b('labelVerified','Required identity, potency, warnings and lot codes verified.'),b('sealVerified','Tamper-evident seal verified.')]],
      receiveLot:['Receive producer inventory','Confirm sealed custody on the lot and receiving manifest.',[pick('lot','Released producer lot','lots',l=>!l.manufacturerLicense&&l.status==='Released for transfer'),t('manifestRef','Transfer manifest reference'),b('intact','Sender, receiver, unit count and seal match.')]],
      importOrder:['Import verified fill authorization','A registry-authenticated fill authorization reserves only its own unspent balance.',[t('registryRef','Unique registry fill authorization'),lic('patientLicense','Patient license','patient'),lic('clinicianLicense','Clinician credential','clinician'),lic('retailerLicense','Assigned retailer','retailer'),prodForm(),...dose(),u('units','Unspent authorized units'),dt('validFrom','First authorized date'),dt('validUntil','Last authorized date'),b('device','Prescribed, approved noncombustion flower device verified.',false),b('attested','Signed medical order, consent and unspent registry balance verified.')]],
      revokeOrder:['Revoke fill authority','Stops subsequent dispensing and completion of outstanding deliveries.',[pick('order','Current authorization','orders',o=>o.status===active),t('reasonRef','Revocation reference')]],
      reviewChart:['Sign a patient review','Record a structured decision in your assigned patient’s chart.',[pick('order','Assigned patient order','orders',o=>o.status===active),sel('decision','Clinical disposition',['Continue','Reassess','Refer','Recommend discontinuation']),evidence(),b('consent','I verified my assignment and current patient consent.')]],
      handoff:['Record a fill or reserve delivery','Verify the presented patient or caregiver license, current registry authorization and tested inventory.',[pick('order','Assigned prescription','orders',o=>o.status===active&&o.remaining>0),lot('Available'),pick('recipient','Presented patient or caregiver license','licenses',l=>['patient','caregiver'].includes(l.class)&&l.status===active),u('units','Dispensing units'),sel('mode','Fulfillment',['Counter','Delivery']),lic('courierLicense','Courier for delivery','courier','directory',false),t('receiptRef','Unique receipt reference'),b('identity','Identity, relationship and registry balance verified.')]],
      moveDelivery:['Update a delivery','Returned units enter quarantine. Completion rechecks the order and recipient.',[pick('sale','Reserved or dispatched delivery','sales',x=>x.mode==='Delivery'&&['Reserved','In transit'].includes(x.status)),sel('stage','Handoff stage',a.role==='retailer'?['Return']:['Dispatch','Complete','Return']),t('recipient','Presented recipient license (completion)',false),evidence(),b('intact','Seal intact and custody verified.',false),b('identity','Recipient identity verified at final handoff.',false)]],
      reportIncident:['Report a safety event','Anonymous clinical detail is unnecessary. A reviewer can triage reports with unknown lot or evidence.',[sel('level','Initial severity',['Routine','Serious','Credible product hazard']),sel('kind','Report type',['Adverse reaction','Child exposure','Pet exposure','Suspected diversion','Product defect','Other']),pick('lot','Known lot, if available','lots',()=>true,false),t('evidence','Optional incident reference',false)]],
      recallLot:['Place a hold or recall','Stops new dispensings and outstanding delivery handoffs for this lot.',[lot(),sel('disposition','Protective action',['Safety hold','Recalled']),evidence()]],
      resolveIncident:['Close a safety case','Record clinical triage, referrals and corrective evidence. A lot hold remains independently enforceable.',[pick('incident','Open case','incidents',x=>x.status==='Open'),evidence(),b('verified','I confirmed triage, referrals and closure evidence.')]],
      assignAudit:['Assign an independent CPA engagement','Select a completed period and licensed firm.',[lic('cpaLicense','Independent CPA','cpa'),lic('retailerLicense','Subject retailer','retailer'),dt('validFrom','Period start'),dt('validUntil','Period end'),evidence(),b('independent','Firm independence and engagement scope verified.')]],
      auditSales:['File agreed-upon procedures','Compare the entire dispensing population with independent source records and report each difference.',[pick('assignment','Assigned engagement','assignments',x=>x.status==='Assigned'),u('sourceCount','Independent register count',0),u('externalExceptions','Exceptions in independent source tests',0),evidence(),b('verified','I performed the engagement procedures and reconciled source records.')]],
      closeFinding:['Verify corrective action','Close an audit finding after independent verification.',[pick('finding','Open audit finding','findings',x=>x.status==='Open'),evidence(),b('verified','Corrective evidence independently verified.')]],
      countHousehold:['File a household count','Record the entire registered residence. Excess counts open a review.',[lic('license','Personal production permit','personal'),u('rooted','Living rooted plants',0),u('flowering','Flowering plants',0),n('dryGrams','Dried grams including material held offsite'),evidence(),b('complete','Totals cover this entire shared residence.')]],
      establishInfraction:['Record a final infraction','Calculate a qualifying prior after the recorded final decision and separately proven later occurrence.',[pick('license','Credential holder','licenses',l=>l.validFrom),t('occurrence','Unique occurrence reference'),t('duty','Comparable duty reference'),dt('occurred','Occurrence date'),sel('severity','Severity',['Minor','Major','Critical']),n('penalty','Final commercial assessment ($)',0,5000,.01),evidence(),b('finalOrder','Final order, notice, opportunity to contest and absence of stay verified.')]]
    };
    return Object.entries(defs).filter(([k])=>permit[k].includes(a.role)).map(([type,[label,description,fields]])=>({type,label,description,fields,sections:authority[type]}));
  }
  function example(nowISO=new Date().toISOString(),actors={}){
    let s=initial();const day=nowISO.slice(0,10),ls={},defaults=Object.fromEntries(roles.map(role=>[role,{role,id:'demo-'+role,org:'TX-DEMO-'+role.toUpperCase()}]));
    const a={...defaults,...actors};
    const write=(actor,type,fields,clock=nowISO)=>{s=apply(s,actor,{type,...fields},clock);return s.events.at(-1).target;};
    const grant=(actor,cls,siteRef,patientLicense)=>{
      const l=write(actor,'applyLicense',{class:cls,siteRef,evidence:'DEMO-APPLICATION-'+cls,patientLicense});
      write(a.regulator,'decideLicense',{license:l,decision:'Approved',verified:true,reasonRef:'DEMO-ELIGIBILITY-'+cls});return l;
    };
    for(const cls of ['patient','clinician','producer','lab','retailer','courier','cpa'])ls[cls]=grant(a[cls],cls,'DEMO-SCOPE-'+cls);
    ls.caregiver=grant(a.caregiver,'caregiver','DEMO-PATIENT-RELATIONSHIP',ls.patient);
    write(a.regulator,'appointBoard',{boardOrg:a.board.org,verified:true,evidence:'DEMO-APPOINTMENT',validUntil:addDays(day,180)});
    const orderBase={clinicianLicense:ls.clinician,retailerLicense:ls.retailer,units:20,validFrom:day,validUntil:addDays(day,29),attested:true,device:true};
    write(a.registry,'importOrder',{...orderBase,patientLicense:ls.patient,registryRef:'DEMO-REGISTRY-ORAL-1',form:'Continuity compound',thcMg:5,cbdMg:50});
    const pp=write(a.registry,'migratePatient',{patientOrg:a.personal.org,patientId:a.personal.id,verified:true,evidence:'DEMO-VERIFIED-EXISTING-PATIENT'});
    write(a.registry,'importOrder',{...orderBase,patientLicense:pp,registryRef:'DEMO-REGISTRY-FLOWER-1',form:'Flower',thcMg:4,cbdMg:8});
    ls.personal=grant(a.personal,'personal','DEMO-HOUSEHOLD',pp);
    const baseLot={producerLicense:ls.producer,labLicense:ls.lab,retailerLicense:ls.retailer,units:40,packUnits:5,expires:addDays(day,180),unitGrams:.5};
    ls.manufacturer=grant(a.manufacturer,'manufacturer','DEMO-KITCHEN-SITE');
    const input=write(a.producer,'registerInput',{producerLicense:ls.producer,batchRef:'DEMO-SOURCE-01',grams:100,expires:addDays(day,180),evidence:'DEMO-SOURCE-LEDGER'});
    write(a.regulator,'clearInput',{input,sourceBasis:'Source COA verified',sourceRef:'DEMO-INPUT-COA',verified:true});
    const shipment={courierLicense:ls.courier,sealRef:'DEMO-SEAL-01',driverRef:'DEMO-DRIVER-01',storageRef:'DEMO-TRANSPORT-LOG'};
    const inbound=write(a.producer,'createInputManifest',{...shipment,manifestRef:'DEMO-INBOUND-01',manufacturerLicense:ls.manufacturer,input,grams:40});
    write(a.courier,'dispatchManifest',{manifest:inbound,sealRef:shipment.sealRef,evidence:'DEMO-PICKUP-01'});
    write(a.manufacturer,'receiveManifest',{manifest:inbound,sealRef:shipment.sealRef,observedQuantity:40,intact:true,evidence:'DEMO-ARRIVAL-01'});
    const lot=write(a.manufacturer,'manufactureBatch',{...baseLot,manifest:inbound,inputGrams:20,yieldGrams:18,wasteGrams:2,wasteRef:'DEMO-RECON-01',batchRef:'DEMO-CONTINUITY-01',form:'Continuity compound',thcMg:5,cbdMg:50});
    write(a.lab,'recordTest',{lot,certificateRef:'DEMO-COA-01',sampleRef:'DEMO-SAMPLE-01',methodRef:'DEMO-METHOD-01',lead:.1,arsenic:.1,cadmium:.1,mercury:.05,aflatoxinB1:1,aflatoxinSum:3,ochratoxin:2,assayThcMg:5,upperThcMg:5.1,assayCbdMg:50,independent:true,pesticides:true,microbial:true,matrixPanel:true,uniformity:true});
    write(a.regulator,'releaseLot',{lot,packageRef:'DEMO-LABEL-01',nonCandy:true,childResistant:true,labelVerified:true,sealVerified:true});
    const outbound=write(a.manufacturer,'createFinishedManifest',{...shipment,lot,manifestRef:'DEMO-MANIFEST-01',sealRef:'DEMO-SEAL-02'});
    write(a.courier,'dispatchManifest',{manifest:outbound,sealRef:'DEMO-SEAL-02',evidence:'DEMO-PICKUP-02'});
    write(a.retailer,'receiveManifest',{manifest:outbound,sealRef:'DEMO-SEAL-02',observedQuantity:40,intact:true,evidence:'DEMO-ARRIVAL-02'});
    write(a.producer,'registerLot',{...baseLot,batchRef:'DEMO-PILOT-02',form:'Flower',thcMg:4,cbdMg:8});
    write(a.regulator,'assignAudit',{cpaLicense:ls.cpa,retailerLicense:ls.retailer,validFrom:day,validUntil:day,evidence:'DEMO-ENGAGEMENT-01',independent:true});
    const secondInput=write(a.producer,'registerInput',{producerLicense:ls.producer,batchRef:'DEMO-SOURCE-02',grams:30,expires:addDays(day,180),evidence:'DEMO-SECOND-SOURCE'});
    write(a.regulator,'clearInput',{input:secondInput,sourceBasis:'Source COA verified',sourceRef:'DEMO-INPUT-COA-02',verified:true});
    const arriving=write(a.producer,'createInputManifest',{...shipment,input:secondInput,manufacturerLicense:ls.manufacturer,grams:12,manifestRef:'DEMO-INBOUND-02',sealRef:'DEMO-SEAL-03'});
    write(a.courier,'dispatchManifest',{manifest:arriving,sealRef:'DEMO-SEAL-03',evidence:'DEMO-PICKUP-03'});
    return s;
  }
  scope.complianceEngine={initial,apply,view,actions,example,sample:example,limits,ruleLinks:authority};
  if(typeof module!=='undefined'&&module.exports)module.exports=scope.complianceEngine;
})(globalThis);
