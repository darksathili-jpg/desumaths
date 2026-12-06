"use strict";
const fs=require("node:fs"),path=require("node:path"),{inventory}=require("../refonte.cjs"),{analyze}=require("../refonte/engine.cjs");
const root=path.resolve(__dirname,"../.."),{report}=inventory();
const rows=report.pages.map(row=>{
 const html=fs.readFileSync(path.join(root,"renderer",row.route),"utf8"),info=analyze(html,row.route);
 const classes=new Set(info.tags.flatMap(t=>(t.attrs.class||"").split(/\s+/)));
 const criteria={
  statement:info.ids.includes("enonce"),commonSheet:classes.has("exercice-feuille"),
  numberedHeading:classes.has("feuille-titre")&&classes.has("num-exercice"),
  responsePanel:classes.has("panneau-reponse"),responseInput:info.ids.includes("reponse-eleve"),
  method:info.ids.includes("correctiond"),restart:info.ids.includes("recommencer"),
  responsiveLayout:classes.has("exercice-colonnes"),
  sharedP7Runtime:info.resources.some(r=>r.value.includes("components/refonte/pedagogy.js"))
 };
 return {route:row.route,sourceSha256:row.sourceSha256,structure:row.family,...row.pedagogy,
  sourceCriteria:criteria,sourceScore:Object.values(criteria).filter(Boolean).length,
  criterionCount:Object.keys(criteria).length,
  candidateState:row.pedagogy?.exercise?"ATTENTE_CONTROLE_CHROMIUM":"HORS_GABARIT_EXERCICE",
  mathematicalQualification:"NON_RECETTE_HUMAINE"};
});
const out=path.join(root,"artifacts/refonte/p7");fs.mkdirSync(out,{recursive:true});
const count=key=>rows.filter(r=>r.exercise).reduce((a,r)=>(a[r[key]]=(a[r[key]]||0)+1,a),{});
const audit={reference:require("../../renderer/components/refonte/catalog.js").REFERENCE,
 automaticAcceptance:false,trackedHTML:rows.length,exercises:rows.filter(r=>r.exercise).length,
 validationFamilies:count("validation"),graphicFamilies:count("family"),pages:rows};
fs.writeFileSync(path.join(out,"structural-audit.json"),JSON.stringify(audit,null,2));
console.log("P7_SOURCE_AUDIT="+JSON.stringify({...audit,pages:undefined}));

console.log("P7_TITLE_CORRECTIONS="+JSON.stringify(rows.filter(r=>r.titleIssue).map(r=>({route:r.route,source:r.sourceTitle,candidate:r.titleOverride,issue:r.titleIssue}))));
