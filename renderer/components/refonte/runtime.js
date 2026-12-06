"use strict";
(function () {
  const valid = ["cahier", "clair", "sombre"];
  let preferred = "cahier";
  try { const saved = localStorage.getItem("desumaths.apparence"); if (valid.includes(saved)) preferred = saved; } catch {}
  document.documentElement.dataset.theme = preferred;
  function accessibleMath(root) {
    const selector="#enonce,#enonce2,#solution,#correctiond,.MathJax_Display,mjx-container[display='true']";
    const elements=[...root.querySelectorAll(selector)];
    if(root.matches?.(selector))elements.unshift(root);
    for (const element of elements) {
      if (element.clientWidth && element.scrollWidth > element.clientWidth + 2) {
        element.classList.add("refonte-scrollable");
        element.tabIndex = 0;
        if (!element.hasAttribute("role")) element.setAttribute("role", "region");
        if (!element.hasAttribute("aria-label")) element.setAttribute("aria-label", "Expression mathématique à faire défiler horizontalement");
      }
    }
  }
  window.addEventListener("resize", () => accessibleMath(document.body));
  function typeset(target) {
    const math = window.MathJax;
    if (math?.Hub?.Queue) math.Hub.Queue(["Typeset", math.Hub, target || document.body], () => accessibleMath(target || document.body));
    else if (math?.typesetPromise) {
      Promise.resolve(math.startup?.promise).then(() => math.typesetPromise([target || document.body])).then(() => accessibleMath(target || document.body))
        .catch(error => console.warn("Desumaths MathJax:", error.message));
    }
  }
  let wrappedTypeset;
  function captureBeforeTypesetting(){
    const math=window.MathJax;
    if(typeof math?.typesetPromise==="function"&&math.typesetPromise!==wrappedTypeset){
      const original=math.typesetPromise;
      wrappedTypeset=function(...args){
        window.DesumathsMathSources?.capture();
        return original.apply(this,args);
      };
      math.typesetPromise=wrappedTypeset;
    }
  }
  captureBeforeTypesetting();
  if(window.MathJax?.startup?.promise)Promise.resolve(window.MathJax.startup.promise).then(captureBeforeTypesetting);
  window.addEventListener("load",captureBeforeTypesetting,{once:true});
  function sync(button, target) {
    const visible = !target.hidden && getComputedStyle(target).display !== "none" && getComputedStyle(target).visibility !== "hidden";
    button.setAttribute("aria-controls", target.id);
    button.setAttribute("aria-expanded", String(visible));
  }
  let header = document.querySelector(".entete,.dm-nav,.dm-vintage-header");
  if (!header) {
    header = document.createElement("header"); header.className = "entete";
    const brand = document.createElement("a"); brand.className = "marque";
    brand.href = new URL("../../index.html", document.currentScript.src).href;
    brand.textContent = "Desum@ths"; header.append(brand); document.body.prepend(header);
  }
  if (header && !header.querySelector(".refonte-projection")) {
    const label=document.createElement("label");label.className="refonte-projection";
    const checkbox=document.createElement("input");checkbox.type="checkbox";
    try{checkbox.checked=localStorage.getItem("desumaths.projection")==="true";}catch{}
    document.documentElement.dataset.projection=String(checkbox.checked);
    checkbox.addEventListener("change",()=>{
      document.documentElement.dataset.projection=String(checkbox.checked);
      try{localStorage.setItem("desumaths.projection",String(checkbox.checked));}catch{}
      requestAnimationFrame(()=>accessibleMath(document.body));
    });
    label.append(checkbox,document.createTextNode("Vidéoprojection"));header.append(label);
  }
  if (header && !header.querySelector(".refonte-theme")) {
    const label = document.createElement("label");
    label.className = "refonte-theme";
    label.append(document.createTextNode("Apparence "));
    const select = document.createElement("select");
    for (const [value, text] of [["cahier", "Cahier"], ["clair", "Clair"], ["sombre", "Sombre"]]) {
      const option = document.createElement("option"); option.value = value; option.textContent = text; select.append(option);
    }
    select.value = preferred;
    select.addEventListener("change", () => {
      document.documentElement.dataset.theme = select.value;
      try { localStorage.setItem("desumaths.apparence", select.value); } catch {}
    });
    label.append(select); header.append(label);
  }
  for (const [buttonId, targetId] of [["solutions", "solution"], ["correction", "correctiond"]]) {
    const button = document.getElementById(buttonId), target = document.getElementById(targetId);
    if (!button || !target) continue;
    sync(button, target);
    button.addEventListener("click", () => requestAnimationFrame(() => { sync(button, target); typeset(target); }));
  }
  // Clear registered MathJax v3 items BEFORE an in-place generator replaces their DOM.
  // Generator and historical correction sources stay unchanged.
  document.getElementById("recommencer")?.addEventListener("click",()=>{
    if(typeof window.MathJax?.typesetClear==="function")
      window.MathJax.typesetClear(["enonce","enonce2","solution","correctiond"].map(id=>document.getElementById(id)).filter(Boolean));
  },true);
  if (document.readyState === "complete") typeset();
  else window.addEventListener("load", () => typeset(), {once: true});
}());
