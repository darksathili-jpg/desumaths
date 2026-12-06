"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../.."),artifacts=path.join(root,"artifacts/refonte");
const source=JSON.parse(fs.readFileSync(path.join(root,"dist/web/refonte-manifest.json"),"utf8"));
const read=file=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):null;
const samples=read(path.join(artifacts,"samples/report.json")),batch=read(path.join(artifacts,"batch/report.json"));
const records=[...(samples?.records||[]),...(batch?.records||[])];
for(const row of source.pages){
 const cases=records.filter(r=>r.route===row.route);
 row.browserEvidence=cases.map(record=>({mode:record.seed===7919?"seed-7919":"seed-"+record.seed,
  width:record.width,state:record.state,captures:record.evidence,errors:record.errors,newErrors:record.newErrors,
  pedagogy:record.p7,beforeCapture:record.beforeEvidence,
  themes:record.themes,baselineErrors:record.baselineErrors,failedRequests:record.failedRequests}));
 if(!cases.length)row.state="NON_TESTE_NAVIGATEUR";
 else if(cases.some(r=>r.newErrors.length))row.state="ECHEC_NAVIGATEUR";
 else if(cases.some(r=>r.errors.length||r.failedRequests.length))row.state="EXCEPTION_SOURCE_OU_DEPENDANCE";
 else if(![390,1280].every(width=>cases.some(r=>r.width===width)) || cases.some(r=>r.themes.length!==3))row.state="NON_TESTE_MATRICE_INCOMPLETE";
 else row.state="CONTROLES_AUTOMATIQUES_OK";
 if(row.route==="2nde/Factorisation/Facteur Commun Latex/latex_javascript.html"){
  row.presentationState=row.state;
  if(row.state==="CONTROLES_AUTOMATIQUES_OK")row.state="NON_TESTE_COMPILATION_HISTORIQUE";
  row.anomalies.push({code:"SOURCE_LATEX_HISTORIQUE_TIKZ_PSTRICKS",note:"La compilation du document historique complet n'est pas couverte par le contrôle PDFLaTeX du modèle Web."});
 }
 if(row.route==="1ST/Pourcentages/Tableau et pourcentage/Tableauxpourcentage.html")
  row.anomalies.push({code:"PROTOTYPE_HISTORIQUE_DOM_INCOMPLET",note:"Le script historique attend des contrôles absents et contient des libellés de cellules provisoires. Aucun contenu pédagogique inventé."});
 if(cases.some(r=>r.p7?.state?.historicalAnswerIncomplete)){
  row.presentationState=row.state;
  if(row.state==="CONTROLES_AUTOMATIQUES_OK")row.state="RESERVE_PEDAGOGIQUE_SOURCE";
  row.anomalies.push({code:"REPONSE_COURTE_HISTORIQUE_INCOMPLETE",note:"La réponse courte est vide ou limitée à un numéro ; l’interface oriente vers la méthode sans inventer de résultat."});
 }
 // A successful browser run never constitutes human or pedagogical acceptance.
 row.humanAcceptance="ATTENTE_RECETTE_FINALE";
}
source.browserSummary={sampleStructures:samples?.structures||0,sampleCases:samples?.cases||0,
 batchCases:batch?.cases||0,states:Object.fromEntries([...new Set(source.pages.map(p=>p.state))].map(state=>[state,source.pages.filter(p=>p.state===state).length]))};
source.p7Summary={
 exercisedPages:source.pages.filter(p=>p.pedagogy?.exercise).length,
 observedValidatorStates:Object.fromEntries([...new Set(records.filter(r=>r.p7?.applicable).map(r=>r.p7.validation?.status||"unobserved"))].map(state=>[state,records.filter(r=>r.p7?.validation?.status===state).length])),
 pages:source.pages.filter(p=>p.pedagogy?.exercise).map(row=>{
  const cases=records.filter(r=>r.route===row.route&&r.p7?.applicable);
  return {route:row.route,family:row.pedagogy.family,validationFamily:row.pedagogy.validation,
   sourceReservations:cases.some(r=>r.p7.state?.historicalAnswerIncomplete)?["REPONSE_COURTE_HISTORIQUE_INCOMPLETE"]:[],
   measuredCases:cases.length,validatorStates:[...new Set(cases.map(r=>r.p7.validation?.status))],
   structuralState:row.pedagogy.incomplete?"EXCEPTION_PROTOTYPE_HISTORIQUE":
    !cases.length?"NON_TESTE":cases.some(r=>r.p7.errors?.length||r.p7.themes?.some(t=>t.errors.length))?"ECHEC":"CONTROLES_AUTOMATIQUES_OK",
   humanAcceptance:"ATTENTE_RECETTE_FINALE"};
 })
};
fs.mkdirSync(path.join(artifacts,"p7"),{recursive:true});
fs.writeFileSync(path.join(artifacts,"p7/conformance.json"),JSON.stringify(source.p7Summary,null,2));
console.log("P7_CONFORMANCE_SUMMARY="+JSON.stringify({...source.p7Summary,pages:undefined}));
console.log("P7_VALIDATION_PAGES="+JSON.stringify(source.p7Summary.pages));
source.engineChecks=read(path.join(artifacts,"engines/report.json"));
source.visualReview="ATTENTE_RECETTE_FINALE";
source.summary.conforming=0;
fs.mkdirSync(artifacts,{recursive:true});
fs.writeFileSync(path.join(artifacts,"page-manifest.json"),JSON.stringify(source,null,2)+"\n");
console.log(JSON.stringify({browserSummary:source.browserSummary,engineChecks:source.engineChecks,automaticAcceptance:false}));
