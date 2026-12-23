/* Tests unitaires de rendu et de gestion d’état, sans navigateur ni serveur.
 * Les objets de test ne calculent pas la mise en page CSS. */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../dist/Atlas-OSINT.html'),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const payload=html.match(/<script id="dataSource" type="application\/json">([\s\S]*?)<\/script>/)[1];
function unit(width=1440,height=715,store=new Map(),extra={}){
  const stub=()=>({dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},textContent:'',value:'',innerHTML:'',
    addEventListener(){},focus(){},select(){},setAttribute(){},removeAttribute(){},close(){this.open=false;},
    showModal(){this.open=true;},clientWidth:width,clientHeight:height});
  const nodes=new Map();
  const element=k=>{if(!nodes.has(k))nodes.set(k,stub());return nodes.get(k);};
  element('#dataSource').textContent=payload;
  const events={};
  const context={
    crypto,URL,Intl,setTimeout(){},clearTimeout(){},
    document:{
      querySelector:element,querySelectorAll:()=>[],documentElement:{dataset:{theme:'nuit'}},
      addEventListener(k,f){events[k]=f;}
    },
    navigator:{platform:'MacIntel'},
    window:{addEventListener(){}},
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    ...extra
  };
  vm.runInNewContext(code,context,{timeout:3000});
  const click=(dataset,id)=>events.click({target:{closest:()=>({dataset,id})}});
  return {el:element,click,graph:()=>element('#plot').innerHTML,box:()=>element('#box').innerHTML};
}
test('Carte initiale aux dimensions de bureau et navigation entre rubriques',()=>{
  const {el,click,graph,box}=unit();
  assert.equal((graph().match(/data-folder="/g)||[]).length,33);
  assert.equal((graph().match(/class="topic"/g)||[]).length,6);
  assert.equal((graph().match(/class="edge"/g)||[]).length,39);
  assert.doesNotMatch(graph(),/NaN|undefined/);
  click({folder:'c18'});
  assert.match(graph(),/Données publiques/);
  click({folder:'c18.0'});
  assert.match(graph(),/Wayback Machine/);
  const key=graph().match(/data-item="([^"]+)" title="Common Crawl"/)[1];
  click({item:key});
  assert.match(box(),/https:\/\/commoncrawl\.org\//);
  assert.match(box(),/rel="noopener noreferrer"/);
  click({},'close');
  assert.equal(el('#modal').open,false);
  click({zoom:'plus'});
  assert.equal(el('#percent').textContent,'115 %');
  click({zoom:'reset'});
  assert.equal(el('#percent').textContent,'100 %');
});
test('Vue étroite avec six groupes et 33 rubriques',()=>{
  const {graph,click}=unit(390,640);
  assert.equal((graph().match(/<details/g)||[]).length,6);
  assert.equal((graph().match(/data-folder="/g)||[]).length,33);
  click({folder:'c18'});assert.match(graph(),/Données publiques/);
});
test('Recherche, étoile, note et réouverture depuis les données locales',()=>{
  const store=new Map();
  const u=unit(1512,772,store);
  const search=u.el('#q');
  search.value='OpenStreetMap';search.oninput();
  const key=u.el('#listing').innerHTML.match(/data-item="([^"]+)"/)[1];
  u.click({item:key});u.click({star:key});
  assert.match(u.el('#favSlot').innerHTML,/aria-pressed="true"/);
  u.el('#note').oninput({target:{value:'Exemple <b>cartographie</b>'}});
  const v=unit(1512,772,store);
  v.click({tab:'notes'});
  assert.match(v.el('#listing').innerHTML,/Exemple &lt;b&gt;cartographie/);
  v.click({tab:'stars'});
  assert.match(v.el('#listing').innerHTML,/OpenStreetMap/);
  v.click({star:key});
  assert.match(v.el('#listing').innerHTML,/Aucun favori/);
});
test('Ajout, affichage de texte brut, édition et suppression d’une source personnelle',()=>{
  const u=unit();
  u.el('#add').onclick();
  const form=u.el('#editForm');
  u.el('#name').value='<Test> local';
  u.el('#url').value='https://example.org/revue-atlas';
  u.el('#desc').value='Essai';
  u.el('#category').value='c18';
  form.onsubmit({preventDefault(){}});
  assert.match(u.box(),/&lt;Test&gt; local/);
  u.el('#edit').onclick();
  u.el('#name').value='Revue';
  form.onsubmit({preventDefault(){}});
  assert.match(u.box(),/>Revue</);
  u.el('#delete').onclick();
  u.el('#remove').onclick();
  assert.match(u.el('#listing').innerHTML,/Tes sources personnelles/);
});
test('Mode temporaire si le stockage est inaccessible',()=>{
  const u=unit(1200,650,{get(){throw new Error('Désactivé');}});
  assert.equal(u.el('#warning').hidden,false);
  assert.match(u.graph(),/Archives/);
});

test('Le partage exclut recherche, fragment, favoris et notes et privilégie le lien public',async()=>{
  let copied;
  const u=unit(390,680,new Map(),{
    location:new URL('https://preview.example.org/prive?recherche=perso#secret'),
    navigator:{platform:'Linux',clipboard:{async writeText(s){copied=s;}}}
  });
  u.el('link[rel=canonical]').href='https://atlas.example.org/';
  const q=u.el('#q');
  q.value='OpenStreetMap';q.oninput();
  const key=u.el('#listing').innerHTML.match(/data-item="([^"]+)"/)[1];
  u.click({item:key});u.click({star:key});
  u.el('#note').oninput({target:{value:'Ma note confidentielle'}});
  u.click({},'close');
  assert.equal(u.el('#share').hidden,false);
  u.el('#share').onclick();
  assert.doesNotMatch(u.box(),/OpenStreetMap|preview\.example|confidentielle|secret|recherche=perso/);
  assert.match(u.box(),/href="\/telecharger\/Atlas-OSINT.html"/);
  await u.el('#copyShare').onclick();
  assert.equal(copied,'https://atlas.example.org/');
  assert.equal(u.el('#shareState').textContent,'Lien copié.');
});
test('Un navigateur sans accès au presse-papiers sélectionne l’adresse pour une copie manuelle',async()=>{
  const u=unit(360,640,new Map(),{location:new URL('https://atlas.example.org/?test=123')});
  let selected=false;
  u.el('#publicURL').select=()=>{selected=true;};
  u.el('#share').onclick();
  assert.ok(u.box().includes('>https://atlas.example.org/</textarea>'));
  await u.el('#copyShare').onclick();
  assert.equal(selected,true);
  assert.match(u.el('#shareState').textContent,/Copie le lien sélectionné/);
});
test('Le fichier hors ligne ne propose jamais de partager son chemin local',()=>{
  const u=unit(360,640,new Map(),{location:new URL('file:///documents/Atlas-OSINT.html')});
  assert.match(html,/<button id="share"[^>]* hidden /);
  assert.equal(u.el('#share').onclick,undefined);
});
