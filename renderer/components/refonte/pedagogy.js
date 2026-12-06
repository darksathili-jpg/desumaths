"use strict";
/* Move the historical nodes, keeping their identities, math, graphics and listeners. */
(function(){
  const script=document.currentScript,route=script.dataset.route;
  const catalog=window.DesumathsExerciseCatalog,validators=window.DesumathsValidators;
  const metadata=JSON.parse(script.dataset.exercise);
  if(!metadata.exercise)return;
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  document.body.classList.add("p7-app");
  document.body.dataset.p7Family=metadata.family;
  document.body.dataset.p7Route=route;
  const state={route,...metadata,validatorStatus:"self-comparison"};
  function mathSources(node){
    if(!node)return [];
    const captured=window.DesumathsMathSources?.get(node);
    if(captured!==null&&captured!==undefined)return captured;
    const result=[];
    node.querySelectorAll('script[type^="math/tex"]').forEach(n=>result.push(n.textContent));
    const math=window.MathJax;
    if(typeof math?.startup?.document?.getMathItemsWithin==="function")
      result.push(...math.startup.document.getMathItemsWithin([node]).map(item=>item.math));
    else if(math?.startup?.document?.math)for(const item of math.startup.document.math)
      if(node.contains(item.typesetRoot))result.push(item.math);
    if(result.length)return [...new Set(result)];
    const copy=node.cloneNode(true);
    copy.querySelectorAll(".MathJax,.MathJax_Display,mjx-container,.MJX_Assistive_MathML,script").forEach(n=>n.remove());
    const text=copy.textContent,pattern=/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$|\$([^$]*?)\$/g;
    let m;while((m=pattern.exec(text)))result.push(m[1]??m[2]??m[3]??m[4]);
    return result;
  }
  function expected(){return validators.expected(metadata.validation,mathSources($("solution")));}
  if(metadata.reference){
    state.validatorStatus="native-exact-equation";
    document.querySelector("main").dataset.p7Contract="reference";
    window.DesumathsPedagogy={inspect:()=>({...state}),mathSources};
    return;
  }
  const enonce=$("enonce"),answer=$("solution"),detail=$("correctiond");
  const controls=Object.fromEntries(["solutions","correction","recommencer","accueil","MenuSeconde","MenuSecondeEquations"].map(id=>[id,$(id)]));
  const sourceStatement=$("enonces")||enonce.closest(".exercice-feuille,.dm-panel,.panel")||enonce;
  const oldMain=enonce.closest("main");
  const title=metadata.titleOverride||document.querySelector("h1")?.textContent.trim()||document.title.replace(/\s*[—·].*$/,"");
  if(metadata.titleOverride)document.title=title+" — Desumaths";
  const main=el("main","exercice-layout p7-layout");main.dataset.p7Contract="shared";
  // Keep the original main ID (skip links and historical selectors).
  if(oldMain?.id){main.id=oldMain.id;oldMain.removeAttribute("id");}
  const crumb=el("div","fil-ariane",metadata.level+" / "+title);
  const intro=el("header","exercice-intro");
  intro.append(el("p","sur-titre","Entraînement interactif · "+metadata.level),el("h1","",title),
    el("p","","Cherche sur ton cahier, compare ta réponse et comprends la méthode."));
  const columns=el("div","exercice-colonnes");
  const sheet=el("section","exercice-feuille p7-statement");sheet.dataset.p7Slot="statement";
  const heading=el("div","feuille-titre");heading.append(el("span","num-exercice","01"),el("h2","","À toi de jouer"));
  sheet.append(heading);
  const wrapper=el("div","p7-source-statement");
  if(sourceStatement!==enonce){
    sourceStatement.querySelectorAll(":scope > h2,:scope > .feuille-titre").forEach(n=>{n.hidden=true;});
    sourceStatement.classList.add("p7-original-statement");
  }
  wrapper.append(sourceStatement);sheet.append(wrapper);
  const notice=document.querySelector(".refonte-notice");
  if(notice)sheet.prepend(notice);
  if(!sourceStatement.querySelector(".conseil,.dm-note")){
    const advice=el("p","conseil",metadata.advice);sheet.append(el("div","separateur-note"),advice);
  }
  const actions=el("div","actions-exercice");
  const restart=controls.recommencer;
  if(restart){restart.className="action-principale";restart.textContent="↻ Nouvel exercice";actions.append(restart);sheet.append(actions);}
  columns.append(sheet);
  const aids=el("section","exercice-aides");aids.setAttribute("aria-label","Réponse et méthode");
  function panel(slot,title,button,node){
    const section=el("article","panneau-reponse");section.dataset.p7Slot=slot;
    section.append(el("h2","",title));
    if(button&&node){
      const origin=button.closest(".panneau-reponse,.dm-panel,.panel");
      if(origin)for(const child of [...origin.children])
        if(child!==node&&child!==button&&(child.matches("p,.hint"))&&!child.contains(enonce))section.append(child);
      button.className="action-secondaire";
      button.textContent=slot==="answer"?"Afficher la solution":"Afficher la correction détaillée";
      section.append(button,node);
      node.classList.add("p7-math-region");
    }
    return section;
  }
  let answerPanel;
  if(controls.solutions&&answer){
    answerPanel=panel("answer","Vérifier ma réponse",controls.solutions,answer);
    aids.append(answerPanel);
  }
  if(controls.correction&&detail)aids.append(panel("method","Comprendre la méthode",controls.correction,detail));
  if(aids.children.length)columns.append(aids);
  main.append(crumb,intro,columns);
  const nav=el("nav","retour-exercice");nav.setAttribute("aria-label","Retours");
  const knownNav=document.querySelector(".retour-exercice,.dm-retours,.nav");
  if(knownNav&&!main.contains(knownNav))nav.append(...knownNav.childNodes);
  for(const id of ["accueil","MenuSeconde","MenuSecondeEquations"]){
    const button=controls[id];if(button&&!main.contains(button)&&!nav.contains(button))nav.append(button);
  }
  if(nav.childNodes.length)main.append(nav);
  const header=document.querySelector(".entete,.dm-nav,.dm-vintage-header");
  if(header){
    header.classList.add("entete","p7-header");
    header.querySelector(".dm-brand")?.classList.add("marque");
    const brand=header.querySelector(".marque");
    if(brand){const accent=el("span","marque-accent","@");brand.replaceChildren(document.createTextNode("Desum"),accent,document.createTextNode("ths"));}
    if(!header.querySelector("nav")){
      const navigation=el("nav","nav-principale");navigation.setAttribute("aria-label","Navigation");
      const levels={"Seconde":"Menus/MenuSeconde.html","Première technologique":"Menus/Menu1ST.html","Terminale spécialité":"Menus/MenuTaleSpe.html","Terminale technologique":"Menus/MenuTaleTechno.html"};
      for(const [text,target] of [[metadata.level,levels[metadata.level]],["Accueil","index.html"]]){
        if(!target)continue;const a=el("a","",text);a.href=new URL("../../"+target,script.src).href;navigation.append(a);
      }
      header.querySelector(".marque")?.after(navigation);
    }
    header.querySelector(".dm-nav-links")?.classList.add("nav-principale");
  }
  if(oldMain){oldMain.after(main);oldMain.hidden=true;oldMain.classList.add("p7-historical-shell");}
  else {document.body.append(main);}
  // Old wrappers stay in the document for compatibility. Hide only their empty presentation shells.
  document.querySelectorAll("body > .dm-shell,body > .exercice-layout").forEach(n=>{if(n!==main&&!n.contains(main)){n.hidden=true;n.classList.add("p7-historical-shell");}});
  if(!document.querySelector(".marge-rouge")){const margin=el("div","marge-rouge");margin.setAttribute("aria-hidden","true");document.body.prepend(margin);}
  if(!document.querySelector(".pied-de-page"))document.body.append(el("footer","pied-de-page","Desum@ths — le cahier de maths interactif"));
  for(const canvas of main.querySelectorAll("canvas")){
    const region=el("div","p7-figure-region");
    region.tabIndex=0;region.setAttribute("role","region");region.setAttribute("aria-label","Figure à parcourir");
    region.style.setProperty("--figure-width",canvas.width+"px");
    canvas.before(region);region.append(canvas);
  }
  for(const [button,target,noun] of [[controls.solutions,answer,"la solution"],[controls.correction,detail,"la correction détaillée"]]){
    if(!button||!target)continue;
    let open,pending=false;
    button.addEventListener("click",()=>{
      open=pending?!open:target.hidden||getComputedStyle(target).display==="none";pending=true;
    },true);
    button.addEventListener("click",()=>requestAnimationFrame(()=>{
      pending=false;target.hidden=!open;target.style.display=open?"block":"none";
      button.setAttribute("aria-controls",target.id);button.setAttribute("aria-expanded",String(open));
      button.textContent=(open?"Masquer ":"Afficher ")+(button.dataset.p7Noun||noun);
      if(open){
        const math=window.MathJax;
        if(math?.Hub?.Queue)math.Hub.Queue(["Typeset",math.Hub,target]);
        else if(math?.typesetPromise)math.typesetPromise([target]).catch(e=>console.warn("MathJax",e.message));
      }
    }));
  }
  document.body.dataset.p7Ready="true";
  window.DesumathsPedagogy={inspect:()=>({...state}),mathSources};
  if(!answerPanel)return;
  const comparison=answerPanel.querySelector(":scope > p")||el("p","","Compare ton résultat à la solution, puis justifie ta démarche avec le corrigé.");
  comparison.classList.add("p7-comparison");
  const incompleteNotice=el("p","refonte-notice p7-source-reservation","La réponse courte historique est incomplète. Appuie-toi sur la correction détaillée pour vérifier ta démarche.");
  incompleteNotice.setAttribute("role","note");incompleteNotice.hidden=true;
  const form=el("form","p7-answer-form");
  const label=el("label","libelle-reponse","Ma réponse");label.htmlFor="p7-response";
  const row=el("div","saisie-reponse");
  const input=el("input");input.id="p7-response";input.type="text";input.autocomplete="off";input.maxLength=350;
  const descriptions={
    scalar:["Ex. : -7/9 ou 0,5","Entier, fraction ou décimal exact."],
    polynomial:["Ex. : 2x^2-3x+1","Expressions polynomiales en x : puissances entières de 0 à 8, parenthèses et fractions numériques."],
    "finite-set":["Ex. : {-7/9 ; 2}","Solutions rationnelles séparées par un point-virgule ; ∅ pour aucune solution. L’ordre ne compte pas."],
    tuple:["Ex. : (-3/2 ; 4)","Coordonnées exactes, séparées par un point-virgule, dans l’ordre demandé."],
    intervals:["Ex. : ]-∞ ; 2]","Intervalles à bornes rationnelles ; ∪ pour une réunion. Respecte les bornes ouvertes ou fermées."]
  };
  const help=el("p","aide-saisie",descriptions[metadata.validation]?.[1]||"");
  help.id="p7-input-help";input.setAttribute("aria-describedby",help.id);
  input.placeholder=descriptions[metadata.validation]?.[0]||"";
  const submit=el("button","action-principale","Vérifier");submit.type="submit";
  row.append(input,submit);
  const feedback=el("p","retour-verification");feedback.id="p7-feedback";feedback.setAttribute("role","status");feedback.setAttribute("aria-live","polite");
  form.append(label,row,help,feedback);
  answerPanel.querySelector("h2").after(incompleteNotice,comparison,form);
  let scheduled=false,signature="";
  function refresh(){
    scheduled=false;
    const value=expected(),supported=value!==null;
    const next=JSON.stringify(value,(_,v)=>typeof v==="bigint"?String(v):v);
    if(next!==signature){signature=next;input.value="";feedback.textContent="";feedback.className="retour-verification";}
    const incomplete=catalog.shortAnswerIncomplete(answer.textContent,
      mathSources(answer).length>0||Boolean(answer.querySelector("canvas,svg,iframe")),metadata.hasMethod);
    state.historicalAnswerIncomplete=incomplete;
    incompleteNotice.hidden=!incomplete;
    form.hidden=!supported;comparison.hidden=supported||incomplete;
    const reveal=controls.solutions,noun=incomplete?"la réponse courte historique":"la solution";
    reveal.dataset.p7Noun=noun;
    const visible=!answer.hidden&&getComputedStyle(answer).display!=="none";
    reveal.textContent=(visible?"Masquer ":"Afficher ")+noun;
    state.validatorStatus=supported?"implemented":"self-comparison";
    answerPanel.dataset.p7Validation=state.validatorStatus;
    answerPanel.dataset.p7Validator=metadata.validation;
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(refresh);}}
  const observer=new MutationObserver(schedule);
  observer.observe(answer,{childList:true,subtree:true,characterData:true});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    // Read the current generated result every time, never a cached previous exercise.
    const value=expected(),result=validators.check(metadata.validation,input.value,value,{form:metadata.responseForm});
    feedback.dataset.result=result.status;
    if(result.status==="correct"){
      feedback.textContent="Ta réponse est équivalente au résultat du corrigé. Explique aussi ta démarche.";
      feedback.className="retour-verification succes";
    }else if(result.status==="incorrect"){
      feedback.textContent="Ce résultat diffère du corrigé. Reprends tes étapes, puis essaie à nouveau.";
      feedback.className="retour-verification erreur";
    }else if(result.status==="equivalent-form-required"){
      feedback.textContent=metadata.responseForm==="factorized"?"Expression équivalente au corrigé ; donne maintenant une forme factorisée.":"Expression équivalente au corrigé ; développe et réduis ton résultat.";
      feedback.className="retour-verification avertissement";
    }else if(result.status==="invalid"){
      feedback.textContent="Cette écriture ne peut pas être vérifiée ici. Utilise le format indiqué ou compare avec la solution.";
      feedback.className="retour-verification avertissement";
    }else refresh();
  });
  restart?.addEventListener("click",()=>{input.value="";feedback.textContent="";feedback.removeAttribute("data-result");schedule();});
  refresh();
  window.addEventListener("load",schedule,{once:true});
}());
