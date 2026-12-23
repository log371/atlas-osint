'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const A=require('../src/catalogue.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('dist/Atlas-OSINT.html');
const extract=doc=>JSON.parse(doc.match(/<script id="dataSource" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const data=extract(html);
const db=A.tree(data);
const find=(term,flags='',s=A.blank())=>A.search(db.all,term,flags,s);

test('Les huit fichiers originaux correspondent à la révision Git',()=>{
  const files=JSON.parse(read('revision.json')).fichiers;
  for(const entry of files) {
    const bytes=fs.readFileSync(path.join(__dirname,'../original',entry.path));
    assert.equal(bytes.length,entry.size);
    const sha=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(sha,entry.sha,entry.path);
  }
  assert.equal(files.length,8);
});
for (const name of ['Atlas-OSINT','OSINT-Framework']) {
  test(name+' — catalogue intégral, scripts valides et intégrés, réseau bloqué',()=>{
    const page=read('dist/'+name+'.html');
    const embedded=extract(page);
    assert.deepEqual(embedded.root??embedded,JSON.parse(read('original/public/arf.json')));
    assert.match(page,/connect-src 'none'/);
    assert.doesNotMatch(page.replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/g,"<script></script>"),/<(?:iframe|script|img|object)\b[^>]*\bsrc\s*=|<link [^>]+href=["']http|\sonclick\s*=|%%[A-Z]+%%/i);
    const blocks=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.equal(blocks.length,name==='Atlas-OSINT'?1:4);
    for(const [,script] of blocks){
      new vm.Script(script);
      const sha=crypto.createHash('sha256').update(script).digest('base64');
      assert.ok(page.includes("'sha256-"+sha+"'"));
      // D3 embarque une bibliothèque générique de lecture de données, inactive ici.
      if(!script.startsWith('// https://d3js.org'))assert.doesNotMatch(script,/\bfetch\s*\(|sendBeacon|XMLHttpRequest|new WebSocket|d3\.json\s*\(|\/api\//);
    }
    assert.ok(page.includes('Copyright (c) 2017 Justin Nordine'));
  });
}
test('Six thèmes, 33 rubriques, 1 171 fiches et 1 111 adresses distinctes',()=>{
  assert.equal(db.themes.length,6); assert.equal(db.cats.length,33);
  assert.equal(db.byFolder.size,251); assert.equal(db.all.length,1171);
  assert.equal(db.all.filter(x=>x.link).length,1170);
  assert.equal(new Set(db.all.map(x=>x.key)).size,1171);
  assert.equal(find('').length,1111);
  assert.equal(find('').filter(x=>x.link).length,1110);
  assert.deepEqual(db.themes.flatMap(g=>g.children.flatMap(c=>c.items)),db.all);
  for(const node of db.all){
    assert.ok(node.title && node.cat && node.group);
    assert.ok(node.parents.every(p=>p.items.includes(node)));
  }
});
test('Recherche en français, en anglais, sans accents, par nom et adresse',()=>{
  assert.equal(find('OpenStreetMap')[0].title,'OpenStreetMap');
  assert.equal(find('OpenStreetMap').filter(x=>x.title==='OpenStreetMap').length,1);
  assert.ok(find('geolocalisation').some(x=>x.title==='OpenStreetMap'));
  assert.ok(find('Geolocation Tools').some(x=>x.title==='OpenStreetMap'));
  assert.ok(find('web.archive.org').some(x=>x.title.includes('Wayback Machine')));
  assert.equal(find('archives common crawl')[0].title,'Common Crawl');
  assert.equal(find('xxxx-fiche-inexistante-xxxx').length,0);
});
test('Filtres de prix, installation et inscription',()=>{
  for (const [k,pred] of [['free',v=>v.raw.pricing==='free'],['local',v=>v.local],['account',v=>v.account]]){
    const hits=find('',k);assert.ok(hits.length>10);assert.ok(hits.every(pred));
  }
});
test('URL refusées et liens web lisibles',()=>{
  for (const s of ['javascript:1','data:,test','file:///tmp','//test.test','https://user:test@example.org','https:///bad','https://ex ample.org','']) assert.equal(A.validURL(s),null);
  assert.equal(A.validURL('https://example.org/a').hostname,'example.org');
  assert.equal(A.validURL('http://127.0.0.1:8000').hostname,'127.0.0.1');
});
test('Création personnelle, note, favori, export et restauration',()=>{
  const saved=A.blank();
  saved.personal.push({id:'perso',name:'Ma revue',url:'https://example.org/',description:'Test',category:'Archives'});
  const model=A.tree(data,saved.personal);
  assert.equal(model.all.length,1172);
  assert.equal(model.byId.get('p:perso').cat.name,'Archives');
  const id=find('OpenStreetMap')[0].id;
  saved.stars.add(id);saved.notes[id]='Repère bleu à vérifier';
  saved.notes['p:perso']='Revue locale';
  const restored=A.read(A.dump(saved),db);
  assert.deepEqual(restored,saved);
  assert.equal(find('repere bleu','notes',restored).length,1);
  assert.equal(find('','stars',restored).length,1);
  assert.equal(A.search(model.all,'revue','mine',restored)[0].title,'Ma revue');
});
test('Une sauvegarde altérée ne remplace jamais les données',()=>{
  const r=A.blank();const dump=A.dump(r);
  for(const extra of [{format:'autre'},{notes:{'p:inconnue':'x'}},{stars:['bad']},{personal:[{id:'p',name:'x',category:'Archives',description:'',url:'javascript:1'}]}]){
    assert.throws(()=>A.read(JSON.stringify({...JSON.parse(dump),...extra}),db));
  }
  assert.equal(A.dump(r),dump);
});

