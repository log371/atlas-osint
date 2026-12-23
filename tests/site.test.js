'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');
const root=path.join(__dirname,'..');
const config=require('../vercel.json');
const origin='atlas.example.org';

async function build(t){
  const {buildSite}=await import('../scripts/site.mjs');
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-'));
  t.after(()=>fs.rmSync(out,{recursive:true,force:true}));
  await buildSite(out,origin);
  return {out,read:p=>fs.readFileSync(path.join(out,p))};
}
test('Le site ne publie que les sept fichiers attendus et préserve les deux téléchargements',async t=>{
  const {out,read}=await build(t);
  const files=fs.readdirSync(out,{recursive:true,withFileTypes:true}).filter(d=>d.isFile()).map(d=>
    path.relative(out,path.join(d.parentPath || d.path,d.name)).split(path.sep).join('/')).sort();
  assert.deepEqual(files,['404.html','atlas.png','classique/index.html','index.html','robots.txt',
    'telecharger/Atlas-OSINT.html','telecharger/OSINT-Framework.html']);
  for(const file of ['Atlas-OSINT.html','OSINT-Framework.html']){
    assert.deepEqual(read('telecharger/'+file),fs.readFileSync(path.join(root,'dist',file)));
  }
  assert.deepEqual(read('classique/index.html'),read('telecharger/OSINT-Framework.html'));
  assert.match(read('404.html').toString(),/<a href="\/">Revenir à la carte<\/a>/);
});
test('Le partage utilise le domaine public, avec une image de 1 200 × 630 et sans modifier les scripts',async t=>{
  const {read}=await build(t);
  const online=read('index.html').toString();
  const offline=read('telecharger/Atlas-OSINT.html').toString();
  assert.equal(online.slice(online.indexOf('<style>')),offline.slice(offline.indexOf('<style>')));
  assert.ok(online.startsWith(offline.split('<style>')[0]));
  assert.ok(online.indexOf('og:image')<4096);
  assert.ok(online.includes('<link rel="canonical" href="https://'+origin+'/">'));
  for(const key of ['og:image','twitter:image']){
    assert.ok(online.includes(key+'" content="https://'+origin+'/atlas.png"'));
  }
  assert.ok(online.includes('og:url" content="https://'+origin+'/"'));
  const png=read('atlas.png');
  assert.deepEqual([png.toString('hex',0,8),png.readUInt32BE(16),png.readUInt32BE(20)],['89504e470d0a1a0a',1200,630]);
});
test('Le domaine public ne peut pas inclure un chemin ou du balisage',async t=>{
  const {buildSite}=await import('../scripts/site.mjs');
  const {out}=await build(t);
  for(const host of ['a.example/test','" onload="','a.example?contenu']){
    await assert.rejects(buildSite(out,host),/Domaine invalide/);
  }
});
test('Le serveur protège les pages et propose les fichiers hors ligne en téléchargement',()=>{
  const headers=rule=>Object.fromEntries(config.headers.find(h=>h.source===rule).headers.map(h=>[h.key,h.value]));
  assert.equal(config.outputDirectory,'site');
  assert.equal(headers('/(.*)')['Referrer-Policy'],'no-referrer');
  assert.match(headers('/(.*)')['Content-Security-Policy'],/frame-ancestors 'none'/);
  assert.equal(headers('/telecharger/(.*)')['Content-Disposition'],'attachment');
  assert.equal(headers('/telecharger/(.*)')['X-Robots-Tag'],'noindex');
});

test('Le lien copié, l’aperçu et la redirection mènent à la même origine publique',async t=>{
  const {buildSite}=await import('../scripts/site.mjs');
  const {out,read}=await build(t);
  const first='atlas-osint-five.vercel.app', target='atlas-osint-fr.vercel.app';
  const rule=config.redirects.find(r=>r.has.some(h=>h.type==='host'&&new RegExp(h.value).test(first)));
  assert.equal(rule.destination,'https://'+target+'/:path*');
  assert.equal(new RegExp(rule.has[0].value).test(target),false);
  for(const name of [first,target]){
    await buildSite(out,name);
    const head=read('index.html').toString().split('<style>')[0];
    assert.ok(head.includes('<link rel="canonical" href="https://'+target+'/">'));
    assert.ok(head.includes('og:image" content="https://'+target+'/atlas.png"'));
    assert.ok(!head.includes(first));
  }
});
