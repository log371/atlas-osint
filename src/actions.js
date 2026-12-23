  $$('[data-icon]').forEach(n=>{n.outerHTML=ico(n.dataset.icon);});
  $('#theme').onclick=()=>{
    const el=document.documentElement;
    el.dataset.theme=el.dataset.theme==='nuit'?'jour':'nuit';
    try{localStorage.setItem(themeKey,el.dataset.theme);}catch{}
    themeIcon();
  };
  if(!/Mac|iPad|iPhone/.test(navigator.platform))$('#shortcut').textContent='Ctrl K';
  $('#home').onclick=()=>navigate('map');
  if (typeof location !== 'undefined' && location.protocol === 'https:') {
    $('#share').hidden=false;
    $('#share').onclick=shareAtlas;
  }
  $('#data').onclick=backup;
  $('#add').onclick=()=>editor();
  $('#mapHelp').onclick=$('#listHelp').onclick=help;
  $('#clear').onclick=()=>{q.value='';search();q.focus();};
  q.oninput=search;
  q.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&q.value.trim()&&matches.length){e.preventDefault();detail(matches[0]);}
  };
  modal.addEventListener('cancel',e=>{e.preventDefault();closeBox();});
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeBox();
  });
  document.addEventListener('keydown',e=>{
    if(modal.open||e.isComposing)return;
    if((e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))||(e.key==='/'&&e.target!==q)){
      e.preventDefault();q.focus();q.select();
    }else if(e.key==='Escape'){
      e.preventDefault();
      if(q.value){q.value='';search();}
      else if(tab==='map'&&branch) navigate('map',selectedFolder()?.parents.at(-1)?.id||'');
      else if(tab!=='map')navigate('map');else q.blur();
    }
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button||button.disabled)return;
    const d=button.dataset;
    if(d.tab)navigate(d.tab);
    else if('folder' in d)navigate('map',d.folder);
    else if('list' in d)navigate('all',d.list);
    else if(d.item)detail(items.get(d.item));
    else if(d.star)toggleStar(items.get(d.star));
    else if('add' in d)editor();
    else if(d.zoom){
      scale=d.zoom==='plus'?Math.min(2,scale+.15):d.zoom==='minus'?Math.max(.7,scale-.15):1;
      draw();
    }
    else if(button.id==='close')closeBox();
    else if(button.id==='next'){pageSize+=50;listing(false);}
    else if(button.id==='reset')navigate(tab);
  });
  $('#filters').onchange=e=>{
    if(e.target.id==='filter')filter=e.target.value;
    else scope=e.target.value;
    prevTab=tab;
    const filterId=e.target.id;
    listing();
    $('#'+filterId)?.focus({preventScroll:true});
  };
  let drag=null;
  view.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,summary')||scale<=1)return;
    drag={x:e.clientX+view.scrollLeft,y:e.clientY+view.scrollTop};
    view.setPointerCapture(e.pointerId);view.classList.add('dragging');
  });
  view.addEventListener('pointermove',e=>{
    if(!drag)return;
    view.scrollLeft=drag.x-e.clientX;view.scrollTop=drag.y-e.clientY;
  });
  view.addEventListener('lostpointercapture',()=>{drag=null;view.classList.remove('dragging');});
  let resize;
  window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>draw(false),95);});
  window.addEventListener('storage',e=>{
    if(e.key!==storeKey||!e.newValue||!canWrite)return;
    try{ saved=Atlas.read(e.newValue,db);sync();render(false);if(modal.open)closeBox();toast('Données actualisées depuis un autre onglet'); }catch{}
  });
  themeIcon();render();
})();
