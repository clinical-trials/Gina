(function (scope) {
  'use strict';
  const dps = 'https://www.dps.texas.gov/';
  const program = dps + 'section/compassionate-use-program/';
  const sources = {
    form: dps + 'internetforms/getForm.ashx?id=CUP-101.pdf',
    window: program + 'new-applications',
    supplemental: program + 'supplemental',
    fees: program + 'faq/application-information',
    april: dps + 'news/dps-update-phase-ii-texas-compassionate-use-program-expansion-selection-process',
    may: dps + 'news/dps-releases-corrected-tabulation-texas-compassionate-use-program-expansion',
    register: program + 'licensed-dispensaries',
    contact: dps + 'apps/rsd/contact/Contact?sProgram=CUP'
  };
  const shared = [
    'Map owners, controlling interests and financing, with evidence of good standing.',
    'Identify the proposed site, legal right to use it, insurance, responsible manager and worker roster.',
    'Prepare security, inventory, recall and continuity plans. Identify site, fire and environmental approvals.'
  ];
  const paths = {
    legacy: {
      label: 'Dispensing organization', law: 'Current Texas program',
      eligibility: ['Show capacity to cultivate, process and dispense under one organization, with two years of operating resources.', 'Check people in ownership and control against disqualifications. Address registered-prescriber ownership and direct or indirect interests in additional applications.', 'Check site eligibility and access, including the 1,000-foot separation from preexisting schools and day care measured property line to property line.'],
      evidence: ['CUP-101 • Select new or renewal, identify the business and owners, sign acknowledgments, and rank the listed health regions as instructed for the specific round.', 'A • Entity records from the Texas Secretary of State and Comptroller showing status and standing.', 'B • Personnel identities, criminal and disciplinary disclosures, other-state permits and hemp interests.', 'C • Insurance of $1 million per occurrence, $2 million aggregate and $1 million product liability. An intent letter is accepted at application. A certificate is required for final approval.', 'D • Site control and patient access, workplace safety, maps, floor plans, security and vehicle controls.', 'E • Plant and product tracking, diversion controls, incident, waste and recall procedures, staffing, launch timetable and statewide service plan.', 'F • Control and owner lists, two-year budget, asset and portfolio evidence, balance sheet and Dun & Bradstreet report or the explanation DPS permits.', 'G • Technical plans for cultivation, testing and laboratory methods, data security and patient privacy.'],
      next: 'During the cited round DPS took the signed form first, then invited secure exhibit uploads and issued a separate fee invoice. Applicants supplied exhibits and fees by September 29, 2025. After licensure, follow DPS instructions for worker registrations.',
      fee: '$7,356 application • $488,520 initial two-year license upon approval • $318,511 biennial renewal • $530 original or renewal personnel registration.'
    },
    producer: {
      label: 'Producer', law: 'Proposed 2.0',
      eligibility: ['Identify cultivation premises, production capacity, growing method and plans for transferring inputs to a separately licensed commercial kitchen.', 'Identify authorized recipients and an independent testing arrangement. Selling directly to patients requires a retail credential.'],
      evidence: [...shared,'Demonstrate plant tags, parent/child lots, inventory, sample handoff and quarantine controls.','Submit water, energy, air and drift records, input controls and finished packaging review.','Document segregation of duties, waste and reconciliation, and producer-to-kitchen manifests for material sent for manufacturing.']
    },
    manufacturer: {
      label: 'Commercial kitchen manufacturer', law: 'Proposed 2.0',
      eligibility: ['Identify the licensed kitchen and responsible manager for the cannabis-derived product operation.','List permitted product forms, independent laboratories and licensed trading partners.'],
      evidence: [...shared,'Provide sanitation, ingredient, allergen and child-resistant packaging controls.','Show how the kitchen receives producer manifests, verifies seals, holds discrepancies and links input lots to each finished batch.','Demonstrate mass balance, waste records, finished-batch testing and recall of affected units.'],
      fee: '$3,000 initial license and $1,800 renewal every two years under the proposed opening schedule.'
    },
    lab: {
      label: 'Independent laboratory', law: 'Proposed 2.0',
      eligibility: ['Define site, matrices, methods, analytes and the compliance report requested.','Disclose affiliates, clients, compensation and financial control. Existing hemp registration alone gives no medical testing authority.'],
      evidence: [...shared,'Supply ISO/IEC 17025:2017 accreditation with the relevant scope, proficiency and competency records.','Demonstrate independent sampling, reserves, sealed custody, calibration and signed certificates.','For existing services, document current legal scope, bridge status, split-sample validation and the transition decision under § R.09.']
    },
    retailer: {
      label: 'Retail dispenser', law: 'Proposed 2.0',
      eligibility: ['Identify each retail premises and the authorized medical products to be dispensed.','Confirm access to CURT can be restricted to authorized staff and every patient or guardian handoff can be verified.'],
      evidence: [...shared,'Show available-balance checks, patient or guardian identity controls and concurrent-fill handling.','Demonstrate quarantine, recall and packaging checks, sale receipts and exception reporting.','Document physical accessibility, confidential service, clinical referrals and trained staff. Outdoor service requires its own endorsement.']
    },
    courier: {
      label: 'Courier', law: 'Proposed 2.0',
      eligibility: ['Identify licensed sending customers and observe the intrastate, sealed-transport-only limit.','Identify qualified insured drivers, approved vehicles and custody controls. A driver may deliver only on the licensed sender’s authority.'],
      evidence: [...shared,'Provide transport contracts, vehicle security and tracking, driver training and insurance.','Test time-limited handoff tokens, identity verification, tamper seals and temperature records.','Demonstrate same-day return, discrepancy and diversion reporting plus daily manifest reconciliation.']
    },
    personal: {
      label: 'Personal production permit', law: 'Proposed 2.0',
      eligibility: ['Confirm permanent Texas residency and active CURT authorization expressly covering the pilot flower route.', 'Identify one lawful principal residence and a registered adult supervisor. Obtain any required premises or caregiver consent.', 'Confirm the household limit of six rooted plants, including at most three flowering, and a maximum 30 grams dried subject to any lower prescription limit.'],
      evidence: ['Document lawful premises control and locked growing and storage areas protected from children.','Supply any required guardian or caregiver authorization, household cap acknowledgment, electricity, water and waste plan.','Prepare a two-year plant log, lawful source record, state-funded testing, unit packaging, return and surplus destruction arrangements.','Review the annual term, earlier clinical disqualification, take-back process and indigency waiver.']
    }
  };
  const stages = ['Eligibility', 'Documents', 'Review & export'];
  const key = 'tcup2-applicant-checklist-v1';
  function object(tag, text, css) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.className = css;
    return node;
  }
  function link(text, url, css) {
    const a = object('a', text, css);
    a.href = url;
    return a;
  }
  function button(text, action, css = 'btn') {
    const b = object('button', text, css);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }
  function loadDrafts() {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }
  function render(el) {
    const drafts = loadDrafts();
    let selected = Object.hasOwn(paths, drafts.selected) ? drafts.selected : 'legacy';
    let stage = 0;
    let message = '';
    let memoryOnly = false;
    function save() {
      drafts.selected = selected;
      try { localStorage.setItem(key, JSON.stringify(drafts)); } catch { memoryOnly = true; }
    }
    function checklist() {
      if (!drafts[selected] || !Array.isArray(drafts[selected].marks)) drafts[selected] = {marks: [], completed: false};
      return drafts[selected];
    }
    const header = object('div', '', 'page-intro');
    header.append(object('div', 'Applicant services', 'eyebrow'), object('h1','License application workspace'), object('p','Prepare a fictional application for a Texas medical cannabis license. Compare the current DPS process with the proposed 2.0 requirements.'));
    const filing=object('div','','actions');
    for(const [title,route] of [['Patient application','#compliance/patient/applyLicense'],['Laboratory application','#compliance/lab/applyLicense'],['Commercial kitchen application','#compliance/manufacturer/applyLicense'],['Other license applications','#compliance/applicant/applyLicense'],['Research credential','#research'],['Proposed fees','#license-fees']])filing.append(link(title,route,'btn'));
    header.append(filing);
    const windowCard = object('section', '', 'bench-card');
    windowCard.append(object('h2','Texas application window'),object('p','Closed for new dispensing organization applications. The last published window ran August 15 to September 15, 2025, closing at 5 p.m. Central. Checked December 14, 2026.'));
    const primaryLinks = object('div','','actions');
    primaryLinks.append(link('Texas DPS program home', program.slice(0,-1), 'btn primary'),link('Official CUP-101 (PDF)', sources.form, 'btn'),link('Check DPS openings',sources.window,'btn'),link('Contact DPS about a filing',sources.contact,'btn'));
    windowCard.append(primaryLinks, object('p','Questions about an existing application or renewal? Call DPS at 512-424-7293, Monday–Friday, 7 a.m.–6 p.m. Only DPS can accept an actual filing or payment.'));
    const history = object('details','','fee-help');
    history.append(object('summary','April 2026 snapshot and the May correction'));
    history.append(object('p','CUP-101 was revised January 2026. On April 1, DPS selected GTI Texas (Region 9), Texas Medica Collective (4) and Cresco Labs Texas (5) for Phase II due diligence, following nine Phase I selections. Twelve others were placed on an eligibility list.'));
    history.append(object('p','On May 8, DPS applied the previously published 25% weighting for each of four categories. Three conditional selections changed. GTI remained on the conditional list. Texas Medica Collective and Cresco moved to the eligibility list. Conditional review grants no operating authority.'));
    history.append(object('p','The DPS active register reviewed December 14 lists Fluent (#0004), Texas Original (#0005) and Goodblend (#0006). Check the register for later decisions.'));
    const historyLinks = object('div','','refs');
    historyLinks.append(link('April 1 DPS notice',sources.april),link('May 8 corrected tabulation',sources.may),link('Active license register',sources.register),link('Prior-applicant instructions',sources.supplemental));
    history.append(historyLinks);
    const workspace = object('section','','bench-shell');
    workspace.setAttribute('aria-label','Practice application');
    const form = object('div','','bench-card');
    workspace.append(form);
    el.replaceChildren(header,windowCard,history,workspace);
    function stepsFor(role) { return [...role.eligibility, ...role.evidence]; }
    function draw(focus = '') {
      form.replaceChildren();
      const role = paths[selected];
      const draft = checklist();
      const all = stepsFor(role);
      const picked = all.filter((_,i) => draft.marks.includes(i)).length;
      const title = object('h2','Prepare a practice packet');
      const label = object('label','','bench-field');
      label.append(object('span','Choose a license pathway'));
      const select = object('select');
      select.id = 'app-path';
      for (const [id, value] of Object.entries(paths)) {
        const option = object('option',value.label + ' · ' + value.law);
        option.value = id; option.selected = selected === id;
        select.append(option);
      }
      select.addEventListener('change', () => { selected=select.value; stage=0; message=''; save(); draw('app-path'); });
      label.append(select);
      form.append(title,label);
      const isCurrent = selected === 'legacy';
      const availability = isCurrent ? 'Current program • last application window closed' : 'Proposed 2.0 • legislative approval and activation required';
      form.append(object('p',availability,'fee-eyebrow'),object('p',role.fee || 'The proposal requires a published cost-based fee schedule before this class opens. No adopted fee or filing window exists for this proposed class.'));
      const ref = isCurrent ? link('DPS fee schedule',sources.fees) : link('Read the proposed licensing rules','#rules/licenses');
      const referenceBlock=object('div','','refs'); referenceBlock.append(ref);form.append(referenceBlock);
      const nav = object('div','','bench-actions');
      nav.setAttribute('aria-label','Application steps'); nav.setAttribute('role','group');
      stages.forEach((stageText,i) => {
        const b=button((i+1)+'. '+stageText,()=>{stage=i;message='';draw('app-stage-'+i);});
        b.id='app-stage-'+i;b.setAttribute('aria-pressed',String(i===stage));nav.append(b);
      });
      form.append(nav);
      const status = object('p',picked+' of '+all.length+' items marked ready','fee-result');
      status.setAttribute('aria-live','polite');
      form.append(status);
      if (stage < 2) {
        const listing=stage === 0 ? role.eligibility : role.evidence;
        const start=stage === 0 ? 0 : role.eligibility.length;
        const list=object('fieldset','','bench-group');
        list.append(object('legend',stage===0?'Check the conditions your fictional applicant meets':'Mark each evidence group prepared for the fictional applicant'));
        listing.forEach((description,i) => {
          const number=start+i;
          const line=object('div'); const lab=object('label','','fee-toggle'); const box=object('input');
          box.type='checkbox'; box.checked=draft.marks.includes(number);
          box.addEventListener('change',()=>{
            const marks=new Set(draft.marks);
            if(box.checked) marks.add(number); else marks.delete(number);
            draft.marks=[...marks]; draft.completed=false; save();
            status.textContent=all.filter((_,n)=>marks.has(n)).length+' of '+all.length+' items marked ready';
          });
          lab.append(box,object('span',description));line.append(lab);list.append(line);
        });
        form.append(list, button(stage===0?'Continue to documents':'Review my checklist',()=>{stage++;draw('app-stage-'+stage);},'btn primary'));
      } else {
        form.append(object('h3','Packet review'));
        if(isCurrent) form.append(object('p',role.next));
        const pending=all.filter((_,i)=>!draft.marks.includes(i));
        form.append(object('p',pending.length ? pending.length+' outstanding item'+(pending.length===1?'':'s')+'. You can export this partial checklist and return to it later.' : 'All required practice items have been marked ready.'));
        if(pending.length) { const list=object('ul'); for(const item of pending) list.append(object('li',item));form.append(list); }
        const actions=object('div','','actions');
        const complete=button(draft.completed?'Practice review recorded':'Record completed practice review',()=>{
          if(all.every((_,i)=>draft.marks.includes(i))) {draft.completed=true;message='Practice review recorded on this device.';save();draw('app-export');}
        },'btn primary');
        complete.disabled=picked!==all.length||draft.completed;
        const download=button('Download checklist',()=>{
          const out=['Texas medical cannabis • fictional applicant checklist',role.label+' | '+availability,'Reviewed against sources December 14, 2026',role.fee || 'Proposed fees and intake await adoption and activation.','',...all.map((line,i)=>(draft.marks.includes(i)?'[Ready] ':'[Pending] ')+line),'', 'Practice review '+(draft.completed?'recorded':'in progress')+'. No submission to DPS.', '', 'Official form: '+sources.form, 'New application notices: '+sources.window,'Current active register: '+sources.register,'DPS contact: '+sources.contact];
          const url=URL.createObjectURL(new Blob([out.join('\n')+'\n'],{type:'text/plain;charset=utf-8'}));
          const a=link('Download checklist',url);a.download='Texas-'+selected+'-practice-checklist.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
        });
        download.id='app-export'; actions.append(complete,download);form.append(actions);
      }
      const privacy=object('p',memoryOnly?'This browser is blocking local storage. Your checklist lasts for this visit.':'Only readiness marks are stored in this browser. Keep real names, identification, patient details, documents and payments in the official DPS process.','hint');
      const result=object('p',message,'fee-status');result.setAttribute('role','status');form.append(privacy,result);
      if(focus) el.querySelector('#'+focus)?.focus();
    }
    draw();
  }
  scope.applicants = { render };
})(window);
