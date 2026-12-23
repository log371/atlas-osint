#!/usr/bin/env python3
"""Construit deux fichiers autonomes, sans dépendance ni connexion."""
from pathlib import Path
from datetime import datetime
import base64
import hashlib
import json
import re

P = Path(__file__).resolve().parent
SRC, UP = P/'src', P/'original'
PUB, OUT = UP/'public', P/'dist'
OUT.mkdir(exist_ok=True)


def read(path):
    return path.read_text(encoding='utf-8')


def source(path):
    return read(SRC / path)


def script_data(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def integrity(code):
    encoded = base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
    return "'sha256-" + encoded + "'"


def policy(scripts):
    return ("default-src 'none'; script-src " + ' '.join(integrity(s) for s in scripts) +
            "; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; object-src 'none'; "
            "frame-src 'none'; form-action 'none'; base-uri 'none'; worker-src 'none'")


def count(obj):
    if 'children' not in obj:
        return 1
    return sum(count(c) for c in obj['children'])


def remove_between(text, first, last, insert=''):
    a = text.index(first)
    b = text.index(last, a)
    return text[:a] + insert + text[b:]


revision = json.loads(read(P / 'revision.json'))
root = json.loads(read(PUB / 'arf.json'))
license_up = read(UP / 'LICENSE')
def build_atlas():
    groups = json.loads(source('rubriques.json'))
    assert sorted(c['name'] for c in root['children']) == sorted(k for g in groups for k,_ in g[3])
    data = dict(root=root, groups=groups, fr=json.loads(source('fr.json')),
                revision=revision['revision'], rootCount=count(root), license=license_up,
                version=datetime.fromisoformat(revision['date'][:10]).strftime('%d/%m/%Y'))
    js = '\n'.join(source(name + '.js') for name in ('catalogue','interface','liste','fiches','actions'))
    css = source('style.css') + '\n' + source('panneaux.css')
    icons = ''.join(f'<symbol id="i-{name}" viewBox="0 0 24 24"><path d="{path}"/></symbol>'
                    for name,path in json.loads(source('icones.json')).items())
    assert '</script' not in js.lower()
    html = (source('index.html').replace('%%CSP%%',policy([js])).replace('%%CSS%%',css)
            .replace('%%ICONS%%',icons).replace('%%CODE%%',js).replace('%%DATA%%',script_data(data)))
    (OUT/'Atlas-OSINT.html').write_text(html,encoding='utf-8')


def build_classic():
    # Version d’origine adaptée au double-clic. Aucun serveur requis.
    js = read(PUB/'js/arf.js')
    js = js.replace('d3.json("arf.json")','Promise.resolve(JSON.parse(document.getElementById("dataSource").textContent))')
    js = remove_between(js,'  // Generate/store session hash','  // Populate panel')
    js = remove_between(js,'  // Community rating:','  // CTA')
    js = remove_between(js,'      // Fire-and-forget','    } else {\n      ctaSection')
    js = remove_between(js,'// === Community Rating','// Toggle light/dark mode')
    js = js.replace('localStorage.setItem("theme", isLight ? "light" : "dark");',
                    'try{localStorage.setItem("osint-classic-theme", isLight ? "light" : "dark");}catch(e){}')
    js = js.replace('duration = 1250','duration = 420')
    assert all(w not in js for w in ('sendBeacon','/api/', 'fetch(', 'd3.json(', 'sessionStorage'))
    html = read(PUB/'index.html').replace('<html>', '<html lang="en">')
    css = read(PUB/'css/arf.css') + '\n' + read(PUB/'css/panel.css')
    css += '\n#panel-body{padding-bottom:2rem}#header-notes-btn,#header-theme-toggle{cursor:pointer}'
    d3 = read(PUB/'js/d3.min.js')
    html = remove_between(html,'    <link type=', '    <title>', '<style>'+css+'</style>\n<script>'+d3+'</script>\n')
    html = remove_between(html,'        <div id="panel-rating-section"','    <script src="js/arf.js">','      </div>\n    </div>\n')
    html = html.replace('localStorage.getItem("theme")', '(function(){try{return localStorage.getItem("osint-classic-theme")}catch(e){return null}})()')
    html = re.sub(r' onclick="(?:goDark|toggleNotesPanel)\(\)"','',html)
    js += '''
document.addEventListener("DOMContentLoaded", function(){
  ["header-notes-btn","mobile-notes-btn","notes-panel-close"].forEach(function(id){
    document.getElementById(id).addEventListener("click",toggleNotesPanel);
  });
  document.getElementById("header-theme-toggle").addEventListener("click",goDark);
});'''
    html = html.replace('<script src="js/arf.js"></script>',
                        '<script id="dataSource" type="application/json">'+script_data(root)+'</script>\n<script>'+js+'</script>')
    html = html.replace('<a href="https://','<a rel="noopener noreferrer" target="_blank" href="https://')
    scripts = re.findall(r'<script>(.*?)</script>',html,flags=re.S)
    assert len(scripts)==4
    meta = '<meta name="referrer" content="no-referrer"><meta http-equiv="x-dns-prefetch-control" content="off">'
    meta += '<meta http-equiv="Content-Security-Policy" content="'+policy(scripts)+'">'
    html = html.replace('<meta charset="UTF-8">','<meta charset="UTF-8">'+meta)
    html = html.replace('<title>OSINT Framework</title>', '<title>OSINT Framework · Local</title>')
    html = html.replace('</body>', '<!--\n'+license_up+'\nD3.js\n'+read(P/'third_party/d3/LICENSE')+'\n-->\n</body>')
    (OUT/'OSINT-Framework.html').write_text(html, encoding='utf-8')


if __name__ == '__main__':
    build_atlas()
    build_classic()
    print(f"{count(root)} fiches. Fichiers autonomes écrits dans {OUT}")

