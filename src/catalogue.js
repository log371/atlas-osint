/* Modèle indépendant de l’interface. Aucun accès réseau. */
'use strict';
const Atlas = (() => {
  const format = 'atlas-osint/1';
  const limit = 5000;
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replaceAll('œ','oe').replace(/['’_\/\-.,:]+/g,' ').replace(/\s+/g,' ').trim();
  const clean = s => s.replace(/\s*\([TDMR]\)/g,'').trim();
  const validURL = s => {
    if (typeof s !== 'string' || !/^https?:\/\/[^/\s\\]/i.test(s) || /[\u0000-\u0020\u007f\\]/.test(s)) return null;
    try {
      const url = new URL(s);
      return url.hostname && !url.username && !url.password ? url : null;
    } catch { return null; }
  };
  const labels = {free:'Gratuit',freemium:'Freemium','free/freemium':'Gratuit ou freemium',paid:'Payant'};
  function tree(data, personal = []) {
    const {root,groups,fr} = data;
    const all=[], cats=[], byId=new Map(), byFolder=new Map();
    const themes=groups.map(([name,icon,color,branches],index)=>({
      id:'g'+index, name, icon, color, branches, children:[], items:[]
    }));
    function index(node, group, parents, path) {
      const cat=parents[0];
      if (Array.isArray(node.children)){
        const folder={
          id:path, group, en:node.name,
          name:cat ? (fr[node.name] || node.name) : group.branches.find(e=>e[0]===node.name)[1],
          parents, children:[], items:[]
        };
        byFolder.set(path,folder);
        if (!cat) { cats.push(folder);group.children.push(folder); }
        const next=[...parents,folder];
        node.children.forEach((c,i)=>{
          const sub=index(c,group,next,path+'.'+i);
          if (!sub.items || sub.items.length) folder.children.push(sub);
        });
        return folder;
      }
      const {url, name, description, pricing} = node;
      const link=validURL(url);
      const host=link ? link.hostname.replace(/^www\./,'') : 'Lien inactif';
      const self = node.personal===true;
      const id = self ? 'p:'+node.id : 's:'+url;
      const title=clean(name);
      const local=!!node.localInstall || name.includes('(T)');
      const account=!!node.registration || name.includes('(R)');
      const item={
        key:path,id,raw:node,title,host,link:link && link.href,personal:self,group,cat,parents,local,account,
        label:labels[pricing] || '', titleIndex:normalize(title),
        body:normalize([name, host,link && url, description,node.bestFor,group.name,
          ...parents.flatMap(d=>[d.name,d.en]),cat.en==='Images / Videos / Docs'?'documents':'',cat.en==='Blockchain & Cryptocurrency'?'cryptomonnaies':'',labels[pricing],local?'installation local':'',
          account?'inscription compte':''].join(' '))
      };
      parents.forEach(p=>p.items.push(item));
      all.push(item);
      group.items.push(item);
      if (!byId.has(id)) byId.set(id,item);
      return item;
    }
    for (const g of themes) for(const [en] of g.branches){
      const i=root.children.findIndex(c=>c.name===en);
      if (i<0) throw new Error('Rubrique introuvable — '+en);
      index(root.children[i],g,[],'c'+i);
    }
    for (const entry of personal) {
      const cat=cats.find(c=>c.en===entry.category);
      if (!cat) throw new Error('Rubrique personnelle inconnue');
      cat.children.push(index({...entry,personal:true},cat.group,[cat],'p:'+entry.id));
    }
    return {all,byId,cats,byFolder,themes};
  }
  function search(src, query, filter, saved) {
    const q=normalize(query), words=q?q.split(' '):[];
    const out=[];
    const seen=new Set();
    for(const item of src) {
      if (seen.has(item.id)) continue;
      if (filter==='free' && item.raw.pricing!=='free' || filter==='local' && !item.local ||
          filter==='account' && !item.account || filter==='mine' && !item.personal ||
          filter==='notes' && !saved.notes[item.id] || filter==='stars' && !saved.stars.has(item.id)) continue;
      let rank=0;
      if(words.length) {
        const txt=item.body+' '+normalize(saved.notes[item.id]);
        if(!words.every(w=>txt.includes(w))) continue;
        rank=item.titleIndex===q?4:item.titleIndex.startsWith(q)?3:item.titleIndex.includes(q)?2:
          words.every(w=>item.titleIndex.includes(w))?1:0;
      }
      seen.add(item.id);
      out.push({item,rank});
    }
    out.sort((a,b)=>b.rank-a.rank || a.item.title.localeCompare(b.item.title,'fr',{sensitivity:'base'}));
    return out.map(x=>x.item);
  }
  function blank(){return {stars:new Set(),notes:Object.create(null),personal:[]};}
  function dump(s) {return JSON.stringify({format,personal:s.personal,stars:[...s.stars],notes:s.notes},null,2);}
  function read(text,base) {
    const obj=JSON.parse(text);
    const bad=()=>{throw new Error('Sauvegarde incompatible ou incomplète. Aucun changement.');};
    if (!obj || obj.format!==format || !Array.isArray(obj.personal) || obj.personal.length>limit ||
      !Array.isArray(obj.stars) || !obj.notes || typeof obj.notes!=='object' || Array.isArray(obj.notes)) bad();
    const s=blank(), ids=new Set(base.all.filter(x=>!x.personal).map(x=>x.id));
    const valid=(str,max)=>typeof str==='string' && str.length<=max;
    for (const x of obj.personal) {
      if(!x || !valid(x.id,80)|| !/^[a-zA-Z0-9_-]+$/.test(x.id) || ids.has('p:'+x.id) ||
        !valid(x.name,110) || !clean(x.name) || !valid(x.url,2048) || !validURL(x.url) ||
        !base.cats.some(c=>c.en===x.category) || !valid(x.description,3000)) bad();
      s.personal.push({id:x.id,name:x.name,url:x.url,description:x.description,category:x.category});
      ids.add('p:'+x.id);
    }
    for (const i of obj.stars){ if(!ids.has(i)) bad(); s.stars.add(i); }
    for (const [i,note] of Object.entries(obj.notes)){
      if(!ids.has(i)||!valid(note,10000)) bad();
      if(note.trim()) s.notes[i]=note;
    }
    return s;
  }
  return {tree,search,normalize,clean,validURL,blank,read,dump,limit};
})();
if (typeof module!=='undefined' && module.exports) module.exports=Atlas;
