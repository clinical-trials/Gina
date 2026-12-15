(function(scope) {
  'use strict';
  const isLocal=true;
  function area(){
    if(/^#clinician(?:s)?(?:\/|$)/.test(location.hash)||/^\/clinician(?:s)?\/?$/.test(location.pathname))return 'clinical';
    const [,name,role]=/^#([^/]+)\/([^/]+)/.exec(location.hash)||[];
    return name==='station' && Object.hasOwn(scope.benchModel.deskActions,role)?role:'oversight';
  }
  const memory=new Map();
  function key(role){return 'tx-policy-casework-v2:'+(role==='clinical'?'clinical':'oversight');}
  function localRead(role) {
    let value;try {value=localStorage.getItem(key(role));}catch{value=memory.get(key(role));}
    if(value){try{return JSON.parse(value);}catch{throw Error('The saved fictional case file could not be read.');}}
    return {state:scope.benchModel.initial(),version:0};
  }
  async function api(path,options) {
    const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...options});
    let body;try{body=await response.json();}catch{throw Error('The hosted case service is unavailable.');}
    if(!response.ok){const e=Error(body.error||'The case service rejected the request.');e.status=response.status;throw e;}
    return body;
  }
  function localWrite(command,version,role){
    const prior=localRead(role);if(prior.version!==version)throw Error('Case version conflict. Refresh the record.');
    if(!scope.benchModel.canSubmit(role,command))throw Error('This action is outside the fictional '+role+' credential.');
    const next={state:scope.benchModel.apply(prior.state,command),version:version+1},value=JSON.stringify(next);
    try{localStorage.setItem(key(role),value);}catch{memory.set(key(role),value);}
    return next;
  }
  const caseStore={
    async identity(){return isLocal?{hosted:false,signedIn:false}:api('/api/identity');},
    async read(){const role=area();return isLocal?localRead(role):api('/api/cases/'+role);},
    async submit(command,version){
      const role=area();
      if(isLocal){
        if(typeof navigator!=='undefined' && navigator.locks?.request)return navigator.locks.request(key(role),()=>localWrite(command,version,role));
        return localWrite(command,version,role);
      }
      const operation=crypto.randomUUID(), options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({command,version,operation})};
      const path='/api/cases/'+role;
      try{return await api(path,options);}catch(e){if(e.status && e.status<500)throw e;return api(path,options);}
    }
  };
  scope.caseStore=caseStore;
})(globalThis);
