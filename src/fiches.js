  let previousFocus=null;
  function popup(title,body,aside=false,tag=''){
    if(!modal.open)previousFocus=document.activeElement;
    const box=$('#box');
    modal.className=aside?'side':'';
    box.innerHTML=`<div class="modalTop"><div class="headings">${tag?`<div class="tag">${tag}</div>`:''}<h2 id="modalHeading">${esc(title)}</h2></div><button id="close" class="plain" aria-label="Fermer">${ico('x')}</button></div><div class="modalBody">${body}</div>`;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;$('#close').focus({preventScroll:true});
  }
  function closeBox(){
    if(modal.open)modal.close();
    if(displayed){displayed=null;render(false);}
    if(previousFocus && !previousFocus.isConnected && previousFocus.dataset?.item){
      const key=previousFocus.dataset.item;
      const region=tab==='map'?'#plot ':'#listing ';
      const next=$$(region+'[data-item]').find(b=>b.dataset.item===key);
      (next||$('#q')).focus({preventScroll:true});
    }
    previousFocus=null;
  }
  function detail(item){
    displayed=item;
    const d=item.raw;
    const url=item.link;
    const status={degraded:'Service dégradé',down:'Indisponible',defunct:'Fermé',deprecated:'Obsolète'}[d.status];
    const chips=[item.personal?'Ajout personnel':'',item.label,item.local?'À installer':'',item.account?'Inscription requise':'',
      d.api?'API': '',d.invitationOnly?'Sur invitation':'',d.editUrl || d.name.includes('(M)')?'Adresse à adapter':'',
      d.deprecated?'Obsolète':'',status,url?.startsWith('http:')?'HTTP non chiffré':''].filter(Boolean);
    const breadcrumb=item.parents.map(p=>`<button data-folder="${p.id}">${esc(p.name)}</button>`).join(' / ');
    const note=saved.notes[item.id]||'';
    const currentText=storageOK?(note?'Enregistrée sur ce navigateur':'Enregistrement automatique'):'Note temporaire';
    const lnk = url?`<div class="address"><span dir="ltr">${esc(url)}</span><button class="plain" id="copy" aria-label="Copier l’adresse" title="Copier l’adresse">${ico('copy')}</button></div>`:'<p class="muted">Lien désactivé. Seules les adresses HTTP et HTTPS peuvent être ouvertes.</p>';
    popup(item.title,`<div class="breadcrumb">${breadcrumb}</div>
      ${lnk}<div class="cta">
      ${url?`<a class="button primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${ico('globe')}Ouvrir le site</a>`:''}
      <span id="favSlot">${star(item)}</span>
      ${item.personal?`<button id="edit" class="secondary">${ico('edit')}Modifier</button>`:''}</div>
      ${chips.length?`<div class="chips">${[...new Set(chips)].map(c=>`<span>${esc(c)}</span>`).join('')}</div>`:''}
      ${d.description?`<p class="description" ${item.personal?'':'lang="en"'}>${esc(d.description)}</p>`:'<p class="muted">Aucune description dans cette fiche.</p>'}
      <div class="notes"><label for="note">${ico('note')}Ma note</label>
      <textarea id="note" rows="5" spellcheck="false" maxlength="10000" placeholder="Contexte, fiabilité, date de consultation…">${esc(note)}</textarea>
      <small id="noteState">${currentText}</small></div>
      ${!item.personal?`<div class="origin">OSINT Framework · ${esc(data.version)}<br>Disponibilité et tarifs déclarés dans le catalogue d’origine. Ces informations peuvent avoir changé.</div>`:`<button class="danger plain" id="delete">${ico('trash')} Supprimer ma source</button>`}`,true,`<span class="glyph" style="${shade(item.group)}">${ico(item.group.icon)}${item.group.name}</span>`);
    $('#note').oninput=e=>{
      const val=e.target.value;
      if(val.trim())saved.notes[item.id]=val;else delete saved.notes[item.id];
      $('#noteState').textContent=save()?'Enregistrée sur ce navigateur':'Note temporaire · Exporte tes données avant de fermer.';
    };
    if(url)$('#copy').onclick=async()=>{
      try{await navigator.clipboard.writeText(url);}
      catch{
        const tmp=document.createElement('textarea');tmp.value=url;$('#box').append(tmp);tmp.select();
        const ok=document.execCommand('copy');tmp.remove();
        if(!ok){const r=document.createRange();r.selectNodeContents($('.address span'));const s=getSelection();s.removeAllRanges();s.addRange(r);return;}
      }
      if($('#copy')) {$('#copy').innerHTML=ico('check');setTimeout(()=>{if($('#copy'))$('#copy').innerHTML=ico('copy');},1500);}
    };
    if(item.personal) {
      $('#edit').onclick=()=>editor(item);
      $('#delete').onclick=()=>{
        popup('Supprimer cette source ?',`<p>La fiche « ${esc(item.title)} », sa note et son favori seront retirés de ce navigateur.</p>
         <div class="controls"><button id="cancel" class="secondary">Annuler</button><button id="remove" class="secondary danger">Supprimer</button></div>`);
        $('#cancel').onclick=()=>detail(item);
        $('#remove').onclick=()=>{
          saved.personal=saved.personal.filter(p=>p.id!==item.raw.id);
          saved.stars.delete(item.id);delete saved.notes[item.id];save();sync();closeBox();toast('Source supprimée');
        };
      };
    }
  }
  function editor(item=null){
    const raw=item?.raw;
    const cur=selectedFolder()||category.get(scope);
    const sel=item?.cat.id || cur?.parents?.[0]?.id || (cur?.parents?cur.id:'') || db.cats[0].id;
    popup(raw?'Modifier la source':'Ajouter une source',`<form id="editForm" autocomplete="off">
      <label for="name">Nom</label><input id="name" required maxlength="110" value="${esc(raw?.name)}" placeholder="Ex. Gallica">
      <label for="url">Adresse du site</label><input id="url" type="url" required maxlength="2048" placeholder="https://…" spellcheck="false" value="${esc(raw?.url)}">
      <label for="category">Rubrique</label>${selectMenu('category','Rubrique',choices(sel,false))}
      <label for="desc">Description <span class="muted">· facultatif</span></label><textarea id="desc" rows="3" maxlength="3000">${esc(raw?.description)}</textarea>
      <p class="error" role="alert"></p>
      <div class="controls"><button type="button" class="plain" id="cancel">Annuler</button><button type="submit" class="primary">${raw?'Enregistrer':'Ajouter au répertoire'}</button></div>
      </form>`);
    $('#name').focus();
    $('#cancel').onclick=()=>item?detail(item):closeBox();
    $('#editForm').onsubmit=e=>{
      e.preventDefault();
      const name=$('#name').value.trim(),link=Atlas.validURL($('#url').value.trim());
      const error=msg=>{$('.error').textContent=msg;};
      if(!Atlas.clean(name))return error('Donne un nom à cette source.');
      if(!link||link.href.length>2048)return error('Utilise une adresse HTTP ou HTTPS valide, sans identifiants.');
      if(!raw&&saved.personal.length>=Atlas.limit)return error('Limite de sources personnelles atteinte.');
      const match=db.all.find(v=>v.link===link.href && v.id!==item?.id);
      if(match){
        $('.error').innerHTML=`Cette adresse existe déjà. <button type="button" class="plain" data-item="${esc(match.key)}">Afficher la fiche de ${esc(match.title)}</button>`;
        return;
      }
      const id=raw?.id||Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16)).join('-');
      const personal={id,name,url:link.href,category:db.byFolder.get($('#category').value).en,description:$('#desc').value.trim()};
      if(raw)saved.personal=saved.personal.map(p=>p.id===id?personal:p);else saved.personal.push(personal);
      save();sync();closeBox();navigate('mine');detail(db.byId.get('p:'+id));
    };
  }
  function download(name,content){
    const a=document.createElement('a');
    const url=URL.createObjectURL(new Blob([content],{type:'application/json;charset=utf-8'}));
    a.href=url;a.download=name;$('#box').append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),20000);
  }
  const exportPersonal=()=>download('Atlas-perso-'+new Date().toISOString().slice(0,10)+'.json',Atlas.dump(saved));
  function backup(){
    const stats=s=>numberOf(s.personal.length,'ajout')+' · '+fmt(s.stars.size)+' favoris · '+numberOf(Object.keys(s.notes).length,'note');
    popup('Mes données',`<p>${stats(saved)}</p>
      <p>${storageOK?'Tes changements sont enregistrés dans ce navigateur pour ce fichier.':'Tes changements sont temporaires.'} Avant de déplacer ou renommer le fichier, de changer de navigateur ou d’effacer ses données, exporte une copie.</p>
      <div class="dataActions"><button class="primary" id="export">${ico('save')}Exporter mes données</button>
      <button class="secondary" id="import">${ico('folder')}Restaurer un fichier</button>
      <input type="file" id="load" accept=".json,application/json" hidden></div>
      <p class="error" role="alert"></p><p class="fine">La sauvegarde JSON est en clair. Elle contient les adresses annotées ou favorites, tes ajouts et tes notes. Évite d’y mettre des secrets.</p>
      <div class="origin"><h3>Catalogue d’origine</h3><p>${numberOf(data.rootCount,'fiche')} · OSINT Framework · ${esc(data.version)}</p><button class="secondary" id="raw">${ico('file')}Extraire le catalogue JSON</button></div>`);
    $('#export').onclick=exportPersonal;
    $('#raw').onclick=()=>download('arf.json',JSON.stringify(data.root,null,2));
    $('#import').onclick=()=>$('#load').click();
    const loadInput=$('#load');
    loadInput.onchange=async e=>{
      const f=e.target.files[0];if(!f)return;
      e.target.value='';
      try{
        if(f.size>15000000)throw new Error('Fichier trop volumineux.');
        const incoming=Atlas.read(await f.text(),db);
        if(!modal.open||$('#load')!==loadInput)return;
        popup('Restaurer cette sauvegarde ?',`<p>Le fichier « ${esc(f.name)} » contient ${stats(incoming)}.</p>
          <p>Il remplacera tes données actuelles sur ce navigateur (${stats(saved)}). Le catalogue d’origine restera intact.</p>
          <button class="secondary" id="export">${ico('save')}Exporter les données actuelles</button>
          <div class="controls"><button id="cancel" class="plain">Annuler</button><button id="restore" class="primary">Remplacer mes données</button></div>`);
        $('#export').onclick=exportPersonal;
        $('#cancel').onclick=backup;
        $('#restore').onclick=()=>{
          saved=incoming;canWrite=true;const ok=save();sync();closeBox();navigate('map');
          toast(ok?'Sauvegarde restaurée':'Sauvegarde chargée en mémoire seulement');
        };
      }catch{if(modal.open && $('#load')===loadInput && $('.error'))$('.error').textContent='Fichier incompatible. Choisis une sauvegarde Atlas personnelle au format JSON (15 Mo maximum). Aucun changement effectué.';}
    };
  }
  function shareAtlas(){
    // Partage l’accueil public, jamais le chemin local, les paramètres ou les données.
    const address=new URL('/', $('link[rel=canonical]')?.href || location.origin).href;
    popup('Partager Atlas',`<p>Ce lien ouvre le répertoire. Tes recherches, tes favoris et tes notes restent dans ce navigateur.</p>
      <label for="publicURL" class="fine">Lien public</label>
      <textarea id="publicURL" class="shareURL" dir="ltr" rows="2" readonly spellcheck="false">${esc(address)}</textarea>
      <button class="primary" id="copyShare">${ico('copy')}Copier le lien</button>
      <span class="fine" id="shareState" role="status"></span>
      <div class="origin"><h3>Utiliser Atlas hors ligne</h3>
        <p>Ouvre le fichier téléchargé dans ton navigateur. Pour y retrouver tes notes, exporte-les séparément depuis « Données ».</p>
        <a href="/telecharger/Atlas-OSINT.html" download="Atlas-OSINT.html">Télécharger Atlas OSINT (.html)</a>
        <a href="https://github.com/log371/atlas-osint" rel="noopener noreferrer" target="_blank">Voir le projet sur GitHub</a>
      </div>`);
    const field=$('#publicURL'), state=$('#shareState');
    field.onclick=()=>field.select();
    $('#copyShare').onclick=async()=>{
      try{
        await navigator.clipboard.writeText(address);
        state.textContent='Lien copié.';
      }catch{
        field.focus();field.select();
        state.textContent='Copie le lien sélectionné avec le menu de ton appareil.';
      }
    };
  }
  function help(){
    popup('Utiliser Atlas OSINT',`<p>Ouvre une rubrique pour explorer ses branches. Les pastilles pleines signalent un dossier, les cercles vides une fiche. Clique sur un thème ou au centre de la carte pour afficher la liste.</p>
      <p>Utilise <kbd>⌘ K</kbd> ou <kbd>Ctrl K</kbd> pour chercher dans la vue en cours. <kbd>Échap</kbd> ferme une fiche, efface la recherche ou remonte d’un niveau.</p>
      <h3>Fonctionnement local</h3>
      <p>Le catalogue et la recherche fonctionnent dans ton navigateur. Pour utiliser Atlas hors ligne, télécharge le fichier HTML. Les sites référencés s’ouvrent dans un nouvel onglet et nécessitent une connexion.</p>
      <p>La carte reprend les ${fmt(data.rootCount)} fiches du catalogue. Le répertoire regroupe les adresses identiques. Les descriptions d’origine restent dans leur langue de publication. Les statuts ne sont pas contrôlés en direct.</p>
      <p>Le site et le fichier téléchargé ont chacun leur propre stockage. Pour transférer tes ajouts, favoris et notes, utilise <strong>Données</strong> puis <strong>Exporter mes données</strong>. Garde cette sauvegarde privée, elle contient tes notes en clair.</p>
      <div class="origin"><h3>Sources et licence</h3>
      <p><a href="https://github.com/log371/atlas-osint" target="_blank" rel="noopener noreferrer">Atlas OSINT sur GitHub</a> · <a href="https://github.com/log371/atlas-osint/blob/main/LISEZ-MOI.md" target="_blank" rel="noopener noreferrer">Guide en français</a></p><p>Adaptation indépendante de <a href="https://osintframework.com/" target="_blank" rel="noopener noreferrer">OSINT Framework</a> de Justin Nordine. <a href="https://github.com/lockfale/OSINT-Framework/tree/${data.revision}" target="_blank" rel="noopener noreferrer">Révision ${data.revision.slice(0,8)}</a> du ${data.version}.</p>
      <details><summary>Licence MIT</summary><pre>${esc(data.license)}</pre></details></div>`);
  }
