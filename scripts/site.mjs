// Assemble le site à partir des fichiers déjà testés, sans dépendance ni requête réseau.
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {join, resolve} from 'node:path';

const root = fileURLToPath(new URL('../',import.meta.url));
export async function buildSite(output, host) {
  const at = path => join(output,path);
  const src = path => join(root,path);
  if(host && !/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/i.test(host)) throw new Error('Domaine invalide');
  // Vercel conserve le premier sous-domaine attribué, même après l’ajout de l’adresse publique.
  if(host==='atlas-osint-five.vercel.app') host='atlas-osint-fr.vercel.app';
  const base = host ? 'https://'+host : '';
  const title = 'Atlas OSINT · Répertoire de sources ouvertes';
  const description = 'Une carte en français pour explorer 1 171 fiches, comparer les sources et garder ses notes en local. Disponible hors ligne.';
  const meta = [
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Atlas OSINT">',
    '<meta property="og:locale" content="fr_FR">',
    '<meta property="og:title" content="'+title+'">',
    '<meta property="og:description" content="'+description+'">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="'+title+'">',
    '<meta name="twitter:description" content="'+description+'">',
    '<meta property="og:image" content="'+base+'/atlas.png">',
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="Atlas OSINT, répertoire de sources ouvertes en français">',
    '<meta name="twitter:image" content="'+base+'/atlas.png">'
  ];
  if (base) meta.push('<link rel="canonical" href="'+base+'/">','<meta property="og:url" content="'+base+'/">');
  await mkdir(at('telecharger'),{recursive:true});
  await mkdir(at('classique'),{recursive:true});
  const html = await readFile(src('dist/Atlas-OSINT.html'),'utf8');
  if(!html.includes('<style>')) throw new Error('Page Atlas absente');
  await writeFile(at('index.html'),html.replace('<style>',meta.join('\n')+'\n<style>'));
  for(const name of ['Atlas-OSINT.html','OSINT-Framework.html']) {
    await copyFile(src('dist/'+name),at('telecharger/'+name));
  }
  await copyFile(src('dist/OSINT-Framework.html'),at('classique/index.html'));
  await copyFile(src('web/atlas.png'),at('atlas.png'));
  await copyFile(src('web/404.html'),at('404.html'));
  await writeFile(at('robots.txt'),'User-agent: *\nAllow: /\nDisallow: /telecharger/\nDisallow: /classique/\n');
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  await buildSite(join(root,'site'),process.env.VERCEL_PROJECT_PRODUCTION_URL);
}
