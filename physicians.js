(function(scope){
  const search='https://curt.dps.texas.gov/app/public/searchPhysician.xhtml';
  const program='https://www.dps.texas.gov/section/compassionate-use-program';
  function make(tag,txt,cls){const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n;}
  function jump(text,url){const a=make('a',text,'btn');a.href=url;return a;}
  function page(root,clinical){
    const h=make('header','','page-intro');h.append(make('p','Clinical access','eyebrow'),make('h1',clinical?'Physician portal':'Find a participating physician'),make('p',clinical?'Choose a fictional treatment panel or open the official Texas registry for prescription management.':'Search the live Compassionate Use Registry of Texas by the location or name of a participating physician.'));
    const choices=make('div','','src-file');
    if(clinical)choices.append(jump('Review assigned sample patients','#compliance/clinician'),jump('Compare physician education courses','#cme'),jump('Official CURT sign-in','https://curt.dps.texas.gov/'));
    choices.append(jump('Search the official physician directory',search),jump('Texas DPS program',program));root.replaceChildren(h,choices);
  }
  scope.clinicians={directory:root=>page(root,false),portal:root=>page(root,true)};
})(globalThis);
