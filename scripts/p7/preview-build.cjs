"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../.."),web=path.join(root,"dist/web");
function dashboard(manifest){
 const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
 const cards=manifest.pages.map(row=>{
  const p=row.pedagogy||{},label=row.route;
  return '<li data-level="'+esc(p.level||"Autres")+'" data-exercise="'+Boolean(p.exercise)+'"><a href="'+row.route.split("/").map(encodeURIComponent).join("/")+'">'+esc(label)+'</a><small>'+esc(p.exercise?(p.incomplete?"Prototype historique incomplet":p.level+" · "+p.family):"Menu, atelier ou accueil")+'</small></li>';
 }).join("\n");
 return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aperçu P7 — Desumaths</title><link rel="stylesheet" href="StylesIndex.css"><link rel="stylesheet" href="components/refonte/refonte.css"><style>main{max-width:1180px;margin:auto;padding:30px 20px}fieldset{display:flex;flex-wrap:wrap;gap:16px;border:1px solid var(--grille);padding:20px}input,select{font:inherit;max-width:100%;padding:10px}ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;padding:0;list-style:none}li{min-width:0;background:var(--craie);color:var(--encre);border:1px solid var(--grille);border-radius:14px;padding:16px;overflow-wrap:anywhere}li[hidden]{display:none}li a{display:block;min-height:44px;font-weight:600}small{display:block;margin-top:8px}a:focus-visible{outline:3px solid #a21d32}</style><script defer src="components/refonte/runtime.js"></script></head><body><header class="entete"><a class="marque" href="index.html">Desum@ths</a></header><main><h1>Aperçu de la refonte P7</h1><p>Parcourir les vrais exercices, leurs générateurs, les réponses et les corrections. Aperçu de recette : validation finale et publication en attente.</p><p><a href="2nde/Equations/Equationsdegre1/Equationsdegre1.html">Ouvrir la page de référence</a> · <a href="index.html">Accueil du site</a></p><fieldset><legend>Choisir une activité</legend><label>Rechercher <input id="p7-search" type="search"></label><label>Niveau <select id="p7-level"><option value="">Tous les niveaux</option>'+[...new Set(manifest.pages.map(r=>r.pedagogy?.level||"Autres"))].map(s=>'<option>'+esc(s)+'</option>').join("")+'</select></label><label><input id="p7-only-exercises" type="checkbox" checked> Exercices uniquement</label></fieldset><p id="p7-count" role="status"></p><ol>'+cards+'</ol></main><script>const rows=[...document.querySelectorAll("li")],search=document.getElementById("p7-search"),level=document.getElementById("p7-level"),only=document.getElementById("p7-only-exercises");function filter(){let n=0;for(const row of rows){row.hidden=!(row.textContent.toLocaleLowerCase().includes(search.value.toLocaleLowerCase())&&(!level.value||row.dataset.level===level.value)&&(!only.checked||row.dataset.exercise==="true"));if(!row.hidden)n++;}document.getElementById("p7-count").textContent=n+" activités affichées";}for(const e of [search,level,only])e.addEventListener("input",filter);filter();</script></body></html>';
}
function pack(){
 const out=path.join(root,"dist/apercu-p7");
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 fs.cpSync(web,path.join(out,"dist/web"),{recursive:true});
 for(const route of ["scripts/p7/preview.cjs","scripts/refonte/server.cjs"]){
  const dest=path.join(out,route);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,route),dest);
 }
 fs.writeFileSync(path.join(out,"DEMARRER.cmd"),'@echo off\r\ncd /d "%~dp0"\r\nnode scripts/p7/preview.cjs\r\npause\r\n');
 fs.writeFileSync(path.join(out,"README.txt"),"APERÇU NAVIGABLE P7 — aucune publication\nExtraire toute l’archive. Node.js doit être disponible.\nWindows : ouvrir DEMARRER.cmd\nAutres systèmes : node scripts/p7/preview.cjs\nOuvrir http://127.0.0.1:8765/dist/web/apercu-p7.html\nLes liens, générateurs, trois apparences et moteurs Web sont ceux testés en CI.\nMathJax et certaines polices historiques nécessitent Internet.\nArrêter : Ctrl+C. La recette humaine reste nécessaire avant fusion.\n");
 console.log("P7_PREVIEW_PACKAGE="+out);
}
if(require.main===module)pack();
module.exports={dashboard,pack};
