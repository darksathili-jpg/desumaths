"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const v=require("../renderer/components/refonte/validators.js");
const {classify,REFERENCE,shortAnswerIncomplete}=require("../renderer/components/refonte/catalog.js");
test("P7 exact rationals reuse the reference engine without rounding",()=>{
 const e=v.expected("scalar",["r=\\dfrac{7}{9}"]);
 for(const raw of ["7/9","14/18","(21)/(27)"])assert.equal(v.check("scalar",raw,e).status,"correct",raw);
 for(const raw of ["0,7777778","-7/9","8/9"])assert.equal(v.check("scalar",raw,e).status,"incorrect",raw);
 assert.equal(v.check("scalar","0,5",v.expected("scalar",["r=1/2"])).status,"correct");
});
test("P7 finite solution sets ignore order and duplicates but preserve exactness",()=>{
 const e=v.expected("finite-set",["S=\\left\\{-\\dfrac{2}{4}~;~2\\right\\}"]);
 for(const raw of ["{2;-0,5}","{-1/2;2;2}","S={-2/4;2}"])assert.equal(v.check("finite-set",raw,e).status,"correct");
 assert.equal(v.check("finite-set","{-1/2}",e).status,"incorrect");
 assert.equal(v.check("finite-set","∅",v.expected("finite-set",["S=\\varnothing"])).status,"correct");
});
test("P7 polynomial equivalence is exact, with requested developed or factored form",()=>{
 const e=v.expected("polynomial",["x^2-1"]);
 assert.equal(v.check("polynomial","(x+1)(x-1)",e).status,"correct");
 assert.equal(v.check("polynomial","x^2+1",e).status,"incorrect");
 assert.equal(v.check("polynomial","(x+1)(x-1)",e,{form:"expanded"}).status,"equivalent-form-required");
 assert.equal(v.check("polynomial","x^2-1",e,{form:"expanded"}).status,"correct");
 assert.equal(v.check("polynomial","x^2-1",e,{form:"factorized"}).status,"equivalent-form-required");
 assert.equal(v.check("polynomial","1*(x^2-1)",e,{form:"factorized"}).status,"equivalent-form-required");
 assert.equal(v.check("polynomial","(x^2-1)^1",e,{form:"factorized"}).status,"equivalent-form-required");
 assert.equal(v.check("polynomial","(x+1)(x-1)",e,{form:"factorized"}).status,"correct");
});
test("P7 tuples preserve coordinate order and intervals preserve open endpoints",()=>{
 const e=v.expected("tuple",["S(-1,5;-50)"]);
 assert.equal(v.check("tuple","(-3/2;-50)",v.expected("tuple",["S = (-1,5;-50)"])).status,"correct");
 assert.equal(v.check("tuple","(-3/2;-50)",e).status,"correct");
 assert.equal(v.check("tuple","(-50;-3/2)",e).status,"incorrect");
 const interval=v.expected("intervals",["S=]-\\infty;2]\\cup[2;3["]);
 assert.equal(v.check("intervals","]-∞;3[",interval).status,"correct");
 assert.equal(v.check("intervals","]-∞;3]",interval).status,"incorrect");
 assert.equal(v.check("intervals","]-∞;2[ ∪ ]2;3[",interval).status,"incorrect");
});
test("P7 never infers an answer from partial, multiple or unsupported mathematical content",()=>{
 for(const [kind,sources] of [["scalar",["1)"]],["scalar",["x=1","y=2"]],["finite-set",["S={\\sqrt{2}}"]],["polynomial",["\\ln(x)"]],["scalar",["x=1=2"]]])
  assert.equal(v.expected(kind,sources),null,JSON.stringify(sources));
 assert.equal(v.check("scalar","1",null).status,"unavailable");
});
test("P7 input parser rejects execution, nonconstant division, huge powers and zero denominators",()=>{
 for(const raw of ["<img src=x onerror=alert(1)>","alert(1)","1/0","0^0","(x-x)^0","1,2,3","2.3.4","x2","x/x","x^999","NaN","Infinity","1e4","{1}","(".repeat(80)+"1"+")".repeat(80)])
  assert.equal(v.canonical("polynomial",raw),null,raw);
});
test("P7 every exact validator can serialize a valid answer for property checks",()=>{
 for(const [kind,source] of [["scalar","r=-7/9"],["polynomial","-x^2+2x+3"],["finite-set","S={-2/4;2}"],["tuple","S(-1,5;-50)"],["intervals","S=]-\\infty;3["]]){
  const e=v.expected(kind,[source]);assert.notEqual(e,null);assert.equal(v.check(kind,v.sample(kind,e),e).status,"correct",kind);
 }
});
test("P7 classifies mathematical needs separately from graphic or table layouts",()=>{
 const info={ids:["enonce","solutions","solution","correction","correctiond","recommencer"],family:"legacy",graphics:[]};
 assert.equal(classify(REFERENCE,info).validation,"native-exact-equation");
 assert.equal(classify("2nde/Factorisation/Facteur commun/test.html",info).responseForm,"factorized");
 assert.equal(classify("Tale Spe/Primitives/Primitives/Primitives.html",info).validation,"self-comparison");
 assert.equal(classify("1ST/Fonctions/Tableaux de variations/a.html",info).family,"tableau");
 assert.equal(classify("Menus/MenuSeconde.html",{...info,family:"menu"}).exercise,false);
});

test("P7 distributivity and rational solution equivalence hold across reproducible families",()=>{
 let seed=7919;
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed%19-9;};
 for(let i=0;i<80;i++){
  const a=rand()||1,b=rand(),c=rand()||1,d=rand();
  const expanded=[a*c,b*c+a*d,b*d],source=expanded[0]+"*x^2+("+expanded[1]+")*x+("+expanded[2]+")";
  const expected=v.expected("polynomial",[source]);
  assert.equal(v.check("polynomial","("+a+"x+("+b+"))("+c+"x+("+d+"))",expected).status,"correct");
  const set=v.expected("finite-set",["S={"+a+"/"+c+";"+b+"/"+d+"}"]);
  if(d!==0)assert.equal(v.check("finite-set","{"+(b*6)+"/"+(d*6)+";"+(a*7)+"/"+(c*7)+"}",set).status,"correct");
 }
});

test("P7 fixes copied graphic titles from route families without changing the historical content",()=>{
 const info={ids:["enonce"],family:"legacy",graphics:[],sourceTitle:"Diagramme de Venn"};
 const row=classify("1ST/Fonctions/Fonctions degre 2/Equations/xcarreegala/ExoDegre2Questions.html",info);
 assert.equal(row.titleOverride,"Fonctions de degré 2 — questions");assert.equal(row.sourceTitle,"Diagramme de Venn");
 assert.equal(classify("1ST/Probabilites/Diagramme de Venn/ProbasVenn.html",info).titleOverride,null);
});

test("P7 incomplete historical short answers direct learners to the method without a fake validator",()=>{
 assert.equal(shortAnswerIncomplete("1)",false,true),true);
 assert.equal(shortAnswerIncomplete("",false,true),true);
 assert.equal(shortAnswerIncomplete("1/2",false,true),false);
 assert.equal(shortAnswerIncomplete("Elle est croissante.",false,true),false);
 assert.equal(shortAnswerIncomplete("1)",true,true),false);
 assert.equal(shortAnswerIncomplete("",false,false),false);
});
