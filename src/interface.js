/* Atlas OSINT — interface autonome. Les favoris sont indexés par adresse. */
(() => {
  'use strict';
  const $ = sel=>document.querySelector(sel);
  const $$ = sel=>Array.from(document.querySelectorAll(sel));
  const esc = val=>String(val??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
  const ico = name=>`<svg aria-hidden="true" class="i"><use href="#i-${name}"/></svg>`;
  const fmt = n=>n.toLocaleString('fr-FR');
  const numberOf = (n,word)=>fmt(n)+' '+word+(n>1?'s':'');
  const data = JSON.parse($('#dataSource').textContent);
  const storeKey='atlas-osint.v1', themeKey=storeKey+'.theme';
  const graph=$('#plot'), view=$('#viewport'), q=$('#q'), modal=$('#modal');
  let saved=Atlas.blank(), db=Atlas.tree(data), items, category;
  let tab='map', branch='', scope='', filter='', pageSize=50, scale=1, prevTab='map', matches=[];
  let canWrite=true, storageOK=true, toastTimer, lastToast='', displayed=null;
  function warning(message){
    $('#warning').textContent=message;
    $('#warning').hidden=!message;
  }
  function temporary(){
    storageOK=false;
    warning('Stockage indisponible. Exporte tes données avant de fermer cette page.');
  }
  function save() {
    if(!canWrite) return false;
    try{localStorage.setItem(storeKey,Atlas.dump(saved)); storageOK=true; warning('');return true;}
    catch{temporary();return false;}
  }
  function sync(){
    db=Atlas.tree(data,saved.personal);
    items=new Map(db.all.map(item=>[item.key,item]));
    category=new Map([...db.themes.map(t=>[t.id,t]),...db.byFolder]);
  }
  try{
    const prev=localStorage.getItem(storeKey);
    if(prev) {
      try {saved=Atlas.read(prev,db);}
      catch {canWrite=false;storageOK=false;warning('Sauvegarde illisible. Les modifications restent temporaires. Exporte-les avant de fermer.');}
    }else{
      localStorage.setItem(storeKey+'.check','ok');
      localStorage.removeItem(storeKey+'.check');
    }
    if(localStorage.getItem(themeKey)==='jour') document.documentElement.dataset.theme='jour';
  }catch{temporary();}
  sync();
  function toast(msg){
    lastToast=msg;
    const t=$('#toast');
    t.textContent=msg;t.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{if(lastToast===msg)t.hidden=true;},3000);
  }
  function themeIcon(){
    const dark=document.documentElement.dataset.theme==='nuit';
    $('#themeColor').setAttribute('content',dark?'#101824':'#ffffff');
    const button=$('#theme');
    button.innerHTML=ico(dark?'sun':'moon');
    button.title=dark?'Thème clair':'Thème sombre';
    button.setAttribute('aria-label',button.title);
  }
  function counters(){
    $('#starCount').textContent=saved.stars.size||'';
    $('#counts').textContent=numberOf(db.all.length,'fiche')+' · '+numberOf(db.cats.length,'rubrique');
    $('#shortcut').hidden=!!q.value;
    $('#clear').hidden=!q.value;
    for(const b of $$('[data-tab]')) {
      if(b.dataset.tab===tab)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
  }
  const shade = g=>`--hue:var(--${g.color})`;
  const star = item=>`<button class="plain mark" data-star="${esc(item.key)}" aria-pressed="${saved.stars.has(item.id)}" aria-label="${saved.stars.has(item.id)?'Retirer des favoris':'Ajouter aux favoris'} — ${esc(item.title)}" title="${saved.stars.has(item.id)?'Retirer des favoris':'Ajouter aux favoris'}">${ico('star')}</button>`;
  const selectedFolder = ()=>db.byFolder.get(branch);
  const pathName = o=>[...o.parents,o].map(p=>p.name).join(' / ');
  const nameOf = o=>o.items?o.name:o.title;
  const attrsOf = o=>o.items?`data-folder="${o.id}"`:`data-item="${esc(o.key)}"`;
  const orb=`<svg class="orb" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true">
    <circle cx="26" cy="26" r="21"/><ellipse cx="26" cy="26" rx="10" ry="21"/><path d="M5 26h42M9 13c9 5 25 5 34 0M9 39c9-5 25-5 34 0M26 5v42"/>
    <g fill="currentColor" stroke="var(--bar)" stroke-width="1"><circle cx="16" cy="26" r="3.1"/><circle cx="35" cy="15.7" r="3.1"/><circle cx="35" cy="36.2" r="3.1"/></g></svg>`;
  function drawTrail(folder) {
    const trail=$('#trail');
    trail.hidden=!folder;
    trail.innerHTML=folder?`<div class="crumbs"><button data-folder="">${ico('map')}Carte</button>${[...folder.parents,folder].map(p=>`<span class="muted">/</span><button data-folder="${p.id}">${esc(p.name)}</button>`).join('')}</div>
      <button class="secondary" data-list="${folder.id}" aria-label="Voir en liste">${ico('list')} Voir en liste</button>`:'';
  }
  function smallMap(folder){
    const row=(v,g)=>`<button class="mobileRow" style="${shade(g)}" ${attrsOf(v)}>${ico(v.items?'folder':'link')}<span>${esc(nameOf(v))}</span>${v.items?`<span class="number">${v.items.length}</span>`:''}</button>`;
    graph.style.cssText='';
    graph.innerHTML=`<div class="mobileMap">${folder?folder.children.map(n=>row(n,folder.group)).join(''):
      db.themes.map((t,i)=>`<details style="${shade(t)}" ${!i?'open':''}><summary>${ico(t.icon)}${t.name}<span class="number">${t.items.length}</span>${ico('down')}</summary>${t.children.map(c=>row(c,t)).join('')}</details>`).join('')}</div>`;
  }
  function draw(recenter=true){
    if(tab!=='map')return;
    const folder=selectedFolder();
    drawTrail(folder);
    const mobile=view.clientWidth<1040 || (folder && folder.children.length>42);
    const expanded = !recenter && !folder ? $$('.mobileMap details').map(d=>d.open) : [];
    $('#zoom').hidden=mobile;
    $('#hint').innerHTML=mobile?numberOf(db.all.length,'fiche')+' · '+numberOf(db.cats.length,'rubrique'):
      ico('laptop')+(storageOK?'Catalogue local':'Session temporaire');
    if(mobile){
      smallMap(folder);
      if(expanded.length) $$('.mobileMap details').forEach((d,i)=>{d.open=!!expanded[i];});
      view.classList.remove('grab');
      if(recenter)view.scrollTop=0;
      return;
    }
    const w=Math.min(1700,view.clientWidth), mid=w/2;
    const n=folder?Math.ceil(folder.children.length/2):17;
    const h=Math.min(Math.max(view.clientHeight,folder?Math.max(260,n*35+16):540),990);
    const cy=h/2, step=Math.min(folder?52:49,(h-12)/(folder?n+0.5:18.6));
    const fs=w<1150?13.5:w<1290?14.5:w<1500?15.5:16.5;
    const xy=(x,y)=>`left:${x}px;top:${y}px;`;
    let edges='', nodes='';
    const wire=(x1,y1,x2,y2,color,width,op,bend=.46)=>{
      const d=(x2-x1)*bend;
      edges+=`<path class="edge" stroke="var(--${color})" stroke-width="${width}" opacity="${op}" d="M${x1} ${y1}C${x1+d} ${y1} ${x2-d} ${y2} ${x2} ${y2}"/>`;
    };
    function leaf(item,g,sign,x,y){
      const size=mid-x-2;
      const title=esc(nameOf(item));
      nodes+=`<button ${attrsOf(item)} title="${title}" class="branch ${sign===1?'right':'left'} ${item.items?'':'tool'}" style="${xy(mid+sign*(x+size/2-9),y)}width:${size}px;height:${Math.min(41,step-1)}px;${shade(g)}">
        <i></i>${folder?ico(item.items?'folder':'link'):''}<span class="label">${title}</span>${item.items?`<span class="count">${item.items.length}</span>`:saved.stars.has(item.id)?ico('star'):''}</button>`;
    }
    if(!folder) {
      nodes=`<button class="root" data-list="" aria-label="Ouvrir le répertoire" title="Ouvrir le répertoire" style="${xy(mid,cy)}">${orb}<b>OSINT</b></button>`;
      for(const sign of [-1,1]){
        const groups=sign===-1?db.themes.slice(0,3):db.themes.slice(3);
        const total=groups.reduce((s,t)=>s+t.children.length,0);
        let y=cy-(total-1+1.6)*step/2;
        for(const g of groups) {
          const y0=y+(g.children.length-1)*step/2;
          const size=Math.max(151,Math.min(194,w*.14));
          const tx=w*.146+(Math.abs(y0-cy)<step?9:0), end=w*.258;
          wire(mid+sign*50,cy,mid+sign*(tx-size/2+3),y0,g.color,2.4,.85,.58);
          nodes+=`<button class="topic" data-list="${g.id}" title="${numberOf(g.items.length,'fiche')}" style="${xy(mid+sign*tx,y0)}width:${size}px;height:${Math.min(54,Math.max(42,step*1.35))}px;${shade(g)}">${ico(g.icon)}${g.name}</button>`;
          for(const c of g.children){
            wire(mid+sign*(tx+size/2-3),y0,mid+sign*end,y,g.color,1.35,.67,.48);
            leaf(c,g,sign,end,y);
            y+=step;
          }
          y+=step*.8;
        }
      }
    } else {
      const g=folder.group;
      nodes=`<button class="root cat" data-list="${folder.id}" style="${xy(mid,cy)}${shade(g)}">${ico(g.icon)}${esc(folder.name)}<small>${numberOf(folder.items.length,'fiche')} · Voir la liste</small></button>`;
      folder.children.forEach((v,i)=>{
        const sign=i<n?-1:1, len=i<n?n:folder.children.length-n;
        const y=cy+(i%n-(len-1)/2)*step;
        const x=mid*.44;
        wire(mid+sign*107,cy,mid+sign*x,y,g.color,1.45,.75,.53);
        leaf(v,g,sign,x,y);
      });
    }
    graph.style.cssText=`width:${Math.max(view.clientWidth,w*scale)}px;height:${Math.max(view.clientHeight,h*scale)}px;--fs:${fs}px;`;
    graph.innerHTML=`<div id="chart" style="width:${w}px;height:${h}px;transform:scale(${scale})"><svg class="edges" width="${w}" height="${h}" aria-hidden="true">${edges}</svg>${nodes}</div>`;
    $('#percent').textContent=Math.round(scale*100)+' %';
    $('[data-zoom=minus]').disabled=scale<=.7;
    $('[data-zoom=plus]').disabled=scale>=2;
    view.classList.toggle('grab',scale>1);
    if(recenter){
      view.scrollLeft=(view.scrollWidth-view.clientWidth)/2;
      view.scrollTop=scale>1?(view.scrollHeight-view.clientHeight)/2:0;
    }
  }
