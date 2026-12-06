"use strict";
/* Capture original generated TeX before MathJax replaces its text nodes.
   The cache follows the actual DOM node, not an exercise number or an old answer. */
(function(){
 const values=new WeakMap(),ids=["enonce","enonce2","solution","correctiond"];
 function read(node){
  const copy=node.cloneNode(true);
  copy.querySelectorAll("script,.MathJax,.MathJax_Display,mjx-container,.MJX_Assistive_MathML").forEach(n=>n.remove());
  const text=copy.textContent,pattern=/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$|\$([^$]*?)\$/g;
  const sources=[];let m;
  while((m=pattern.exec(text)))sources.push(m[1]??m[2]??m[3]??m[4]);
  if(sources.length)values.set(node,sources);
  else if(text.trim()&&!node.querySelector(".MathJax,.MathJax_Display,mjx-container,script[type^='math/tex']"))values.set(node,[]);
 }
 const refresh=()=>{for(const id of ids){const node=document.getElementById(id);if(node)read(node);}};
 new MutationObserver(refresh).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
 refresh();
 window.DesumathsMathSources={capture:refresh,get:node=>{
  read(node);
  if(!node.textContent.trim()&&!node.querySelector(".MathJax,.MathJax_Display,mjx-container,script[type^='math/tex']"))return [];
  return values.has(node)?[...values.get(node)]:null;
 }};
})();
