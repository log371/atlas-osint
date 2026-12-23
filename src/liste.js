  const tabNames={all:'Répertoire',stars:'Favoris',mine:'Mes ajouts',notes:'Mes notes'};
  const emptyInfo={
    stars:['star','Aucun favori','Sélectionne l’étoile d’une fiche pour la retrouver ici.'],
    mine:['bookmark','Tes sources personnelles','Ajoute un site à la rubrique de ton choix. Il apparaîtra ici et sur la carte.'],
    notes:['note','Aucune note','Ouvre une fiche et écris dans « Ma note » pour la retrouver ici.']
  };
  const pick=(k,label,v)=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(label)}</option>`;
  function choices(selection,all=true){
    return (all?pick('','Toutes les rubriques',selection):'')+db.themes.map(g=>
      `<optgroup label="${g.name}">${all?pick(g.id,'Tout le thème · '+g.name,selection):''}${g.children.map(c=>pick(c.id,c.name,selection)).join('')}</optgroup>`
    ).join('');
  }
  function selectMenu(id,label,html){
    return `<label class="select"><select id="${id}" aria-label="${label}">${html}</select>${ico('down')}</label>`;
  }
  function listing(reset=true) {
    if(tab==='map')return;
    if(reset){$('#catalog').scrollTop=0;pageSize=50;}
    const folder=category.get(scope);
    const subset=folder?folder.items:db.all;
    const relevant=tab==='all'?subset:subset.filter(o=>tab==='stars'?saved.stars.has(o.id):tab==='mine'?o.personal:!!saved.notes[o.id]);
    matches=Atlas.search(relevant,q.value,filter,saved);
    const selected=folder?.parents?.[0]?.id || scope;
    const sub=folder?.parents?.length;
    const name=tabNames[tab];
    $('#listTitle').innerHTML=`<h1>${name}</h1><span class="muted" aria-live="polite">${numberOf(matches.length,'résultat')}</span>${folder?.parents?`<button class="plain" aria-label="Sur la carte" data-folder="${folder.id}">${ico('map')} Sur la carte</button>`:''}`;
    const filterNames=[['','Tous les accès'],['free','Gratuit'],['local','À installer'],['account','Inscription requise']];
    const subs=db.byFolder.get(selected);
    let list='';
    function addSub(d,prefix=''){
      for(const f of d.children.filter(x=>x.items)){
        list+=pick(f.id,prefix+f.name,scope);
        addSub(f,prefix+f.name+' / ');
      }
    }
    if(subs)addSub(subs);
    $('#filters').innerHTML=selectMenu('scope','Rubrique',choices(selected))+
      (list?selectMenu('sub','Sous-rubrique',pick(selected,'Toutes les sous-rubriques',sub?'':selected)+list):'')+
      (tab==='mine'?'':selectMenu('filter','Conditions d’accès',filterNames.map(([v,k])=>pick(v,k,filter)).join('')))+
      (q.value||scope||filter?`<button id="reset" class="plain">${ico('x')}Tout effacer</button>`:'');
    if(!matches.length){
      const [icon,title,help]=(!q.value&&!scope&&!filter&&emptyInfo[tab])||['search','Aucun résultat','Essaie un autre terme ou retire un filtre.'];
      $('#listing').innerHTML=`<div class="empty">${ico(icon)}<h2>${title}</h2><p class="muted">${help}</p><button class="secondary" ${tab==='mine'&&!q.value&&!scope?'data-add':'data-list=""'}>${tab==='mine'&&!q.value&&!scope?'Ajouter une source':'Parcourir le répertoire'}</button></div>`;
    }else{
      $('#listing').innerHTML=matches.slice(0,pageSize).map(item=>{
        const note=saved.notes[item.id];
        const flags=[item.personal?'Personnel':'',item.local?'À installer':'',item.label].filter(Boolean).join(' · ');
        return `<div class="result" style="${shade(item.group)}">
          <button class="rowOpen" data-item="${esc(item.key)}">
            <span class="emblem">${ico(item.group.icon)}</span>
            <span class="identity"><strong>${esc(item.title)}</strong><small>${esc(tab==='notes' && note?note:item.host)}</small></span>
            <span class="location">${esc(item.cat.name)}<small>${esc(item.parents.slice(1).map(p=>p.name).join(' / '))}</small></span>
            <span class="access">${esc(flags)}</span></button>
          ${note?`<button class="plain hasNote" data-item="${esc(item.key)}" title="Afficher ma note" aria-label="Afficher ma note">${ico('note')}</button>`:''}
          ${star(item)}</div>`;
      }).join('');
    }
    $('#more').innerHTML=matches.length>pageSize?`<button class="secondary" id="next">Afficher ${Math.min(50,matches.length-pageSize)} de plus</button>`:'';
  }
  function render(reset=true){
    counters();
    $('#map').hidden=tab!=='map';
    $('#catalog').hidden=tab==='map';
    if(tab==='map')draw(reset);else listing(reset);
  }
  function navigate(next,where='',keepQuery=false){
    if(modal.open) closeBox();
    if(!keepQuery) q.value='';
    tab=next;
    scope=next==='map'?'':where;
    branch=next==='map'?where:'';
    filter='';scale=1;
    prevTab=tab;
    lastBranch=branch;
    render();
  }
  let lastBranch='';
  function search(){
    if(tab==='map'&&q.value){
      lastBranch=branch;
      prevTab='map'; tab='all';scope=branch;
    }else if(!q.value && prevTab==='map' && !filter && scope===lastBranch){
      tab='map';branch=lastBranch;
    }
    render();
  }
  function toggleStar(item){
    if(saved.stars.has(item.id))saved.stars.delete(item.id);
    else saved.stars.add(item.id);
    save();counters();
    const active=document.activeElement;
    const focused=active?.dataset?.star===item.key;
    if(modal.open && displayed) $('#favSlot').innerHTML=star(item);
    else render(false);
    if(focused){
      const area=modal.open?'#favSlot ':tab==='map'?'#plot ':'#listing ';
      const target=$$(area+'[data-star]').find(b=>b.dataset.star===item.key);
      (target||$('#q')).focus({preventScroll:true});
    }
  }
