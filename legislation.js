(function(scope){
  const items=scope.publicOutline;
  function el(tag,text,cls){const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;}
  function link(label,url){const a=el('a',label,'btn');a.href=url;return a;}
  function render(root,target){
    const home=scope.privateReviewOrigin,h=el('header','','page-intro');
    h.append(el('p','Independent discussion draft','eyebrow'),el('h1','Proposed legislation'),el('p','Explore the subjects and section numbers in the proposed Texas law. The complete watermarked edition is available in the private review site.'));
    const files=el('div','','src-file');files.append(link('Review the law (PDF)',home+'/Texas-Medical-Cannabis-2.0.pdf'),link('Editable Word edition',home+'/Texas-Medical-Cannabis-2.0.docx'),link('Private policy workspace',home+'/#law'));
    const label=el('label','Search subjects or section numbers','fill'),q=el('input','');q.type='search';label.append(q);const tools=el('div','','toolbar');tools.append(label);
    const status=el('p','','hint');status.setAttribute('role','status');const panel=el('div','');root.replaceChildren(h,files,tools,status,panel);
    function draw(){const term=q.value.trim().toLowerCase();panel.replaceChildren();let found=0;
      for(const part of items){const match=part.sections.filter(r=>(part.title+' '+part.note+' '+r.number+' '+r.title).toLowerCase().includes(term));if(!match.length)continue;
        const box=el('section','','law-group');box.append(el('h2',part.title),el('p',part.note));for(const r of match){
          const line=el('details','','faq-item');line.id='law-'+r.number;line.open=r.number===target;
          const detail=el('p','');detail.append(link('Read § '+r.number+' in the private proposal',home+'/#law/'+r.number));line.append(el('summary',r.number+'  '+r.title),detail);box.append(line);found++;}panel.append(box);
      }status.textContent=found+' matching sections';}
    q.addEventListener('input',draw);draw();if(target)document.getElementById('law-'+target)?.scrollIntoView();
  }
  scope.lawReader={render};
})(globalThis);
