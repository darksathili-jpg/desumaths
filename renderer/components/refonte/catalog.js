"use strict";
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.DesumathsExerciseCatalog=api;})(typeof globalThis!=="undefined"?globalThis:null,function(){
  const REFERENCE="2nde/Equations/Equationsdegre1/Equationsdegre1.html";
  const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function classify(route,info){
    const exercise=info.ids.includes("enonce")&&!["home","menu","laboratory","latex-workshop","custom"].includes(info.family);
    const r=normalize(route);
    const level=r.startsWith("2nde/")?"Seconde":r.startsWith("1st/")?"Première technologique":r.startsWith("1spe/")?"Première spécialité":r.startsWith("tst/")?"Terminale technologique":r.startsWith("tale spe/")?"Terminale spécialité":"Mathématiques";
    let validation="self-comparison",family="raisonnement";
    if(route===REFERENCE){validation="native-exact-equation";family="equation";}
    else if(/inequations|intersection reunion/.test(r)){validation="intervals";family="inequation";}
    else if(/\/equations\/|equationsln|eqs2ln|equationstrigos/.test(r)){validation="finite-set";family="equation";}
    else if(/developpements|factorisation|\/derivees\//.test(r)){validation="polynomial";family="expression";}
    else if(/calcul de raison|calcul de terme|somme de termes/.test(r)){validation="scalar";family="nombre";}
    else if(/sommet|milieu|coordonnees/.test(r)){validation="tuple";family="coordonnees";}
    if(/tableau|tableaux/.test(r))family="tableau";
    if(/graphi|arbre|venn|figure/.test(r)||info.graphics.length)family="figure";
    const advice={
      equation:"Vérifie tes solutions en les remplaçant dans l’équation de départ.",
      inequation:"Vérifie les bornes, leur inclusion et les éventuelles valeurs interdites.",
      expression:"Compare les expressions en conservant les étapes de ton calcul.",
      nombre:"Vérifie la formule utilisée, les indices et le signe du résultat.",
      coordonnees:"Indique les coordonnées dans l’ordre demandé par l’énoncé.",
      tableau:"Lis d’abord les intitulés, les bornes et la légende du tableau.",
      figure:"Appuie ton raisonnement sur les données de l’énoncé et de la figure.",
      raisonnement:"Rédige ta démarche sur ton cahier avant de consulter le corrigé."
    }[family];
    const sourceTitle=info.sourceTitle||"",normalizedTitle=normalize(sourceTitle);
    const copiedTitle=(normalizedTitle.includes("diagramme de venn")&&!r.includes("venn"))||
      (normalizedTitle.includes("arbres ponderes")&&!r.includes("arbre"))||
      (/fonctions? de degre 2/.test(normalizedTitle)&&r.includes("degre 3"));
    let titleOverride=null;
    if(copiedTitle){
      const prettify=s=>s.replace(/degre/gi,"degré").replace(/aleatoires/gi,"aléatoires").replace(/probabilites/gi,"probabilités")
        .replace(/equations/gi,"équations").replace(/geometriques/gi,"géométriques").replace(/arithmetiques/gi,"arithmétiques")
        .replace(/derivees/gi,"dérivées").replace(/schema/gi,"schéma").replace(/recurrentes/gi,"récurrentes").replace(/([a-zéè])([A-Z])/g,"$1 $2");
      titleOverride=/ExoDegre2Questions\.html$/i.test(route)?"Fonctions de degré 2 — questions":
        prettify(route.split("/").slice(1,-1).join(" · ")||route.split("/").at(-1).replace(/\.html$/i,""));
    }
    const responseForm=/factorisation/.test(r)?"factorized":/developpements/.test(r)?"expanded":null;
    return {exercise,level,family,validation,responseForm,advice,sourceTitle,titleOverride,titleIssue:copiedTitle?"TITRE_HISTORIQUE_COPIE":null,hasMethod:info.ids.includes("correction")&&info.ids.includes("correctiond"),reference:route===REFERENCE,incomplete:info.family==="legacy-table"};
  }
  function shortAnswerIncomplete(text,hasMath,hasMethod){
    const value=String(text||"").replace(/\s+/g,"");
    return Boolean(hasMethod&&!hasMath&&(!value||/^\d+\)$/.test(value)));
  }
  return {REFERENCE,classify,shortAnswerIncomplete};
});
