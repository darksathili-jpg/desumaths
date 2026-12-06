"use strict";
/* Exact, bounded mathematics; shared by browsers and Node. Never eval student input. */
(function(root,factory){
  const core=typeof module==="object"&&module.exports
    ? require("../../2nde/Equations/Equationsdegre1/equation-core.js") : root.DesumathsEquation;
  const api=factory(core);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.DesumathsValidators=api;
})(typeof globalThis!=="undefined"?globalThis:null,function(core){
  const fail=()=>{throw new Error("FORMAT_NON_PRIS_EN_CHARGE");};
  const R=(n,d=1n)=>core.rationnel(n,d),zero=()=>R(0n);
  const add=(a,b)=>R(a.num*b.den+b.num*a.den,a.den*b.den);
  const mul=(a,b)=>R(a.num*b.num,a.den*b.den);
  const neg=a=>R(-a.num,a.den);
  const eq=(a,b)=>a.num===b.num&&a.den===b.den;
  const cmp=(a,b)=>a.num*b.den<b.num*a.den?-1:a.num*b.den>b.num*a.den?1:0;
  const str=r=>r.den===1n?String(r.num):r.num+"/"+r.den;
  function clean(raw){
    if(typeof raw!=="string"||raw.length>500)fail();
    let s=raw.trim().replace(/\u2212/g,"-").replace(/\u00a0/g," ");
    s=s.replace(/\\(?:left|right|displaystyle|textstyle)\b/g,"")
      .replace(/\\[,;! ]|~/g," ").replace(/\\(?:times|cdot)/g,"*")
      .replace(/\\(?:dfrac|tfrac)/g,"\\frac").replace(/\^\{(\d+)\}/g,"^$1");
    // Parse each TeX fraction as two balanced groups, without global slash rewriting.
    let at;
    for(let i=0;(at=s.indexOf("\\frac"))>=0;i++){
      if(i>20)fail();
      const group=start=>{
        while(s[start]===" ")start++;
        if(s[start]!=="{")fail();
        let depth=1,end=start+1;
        for(;end<s.length&&depth;end++){if(s[end]==="{")depth++;if(s[end]==="}")depth--;}
        if(depth)fail();return {text:s.slice(start+1,end-1),end};
      };
      const a=group(at+5),b=group(a.end);
      s=s.slice(0,at)+"(("+a.text+")/("+b.text+"))"+s.slice(b.end);
    }
    return s.replace(/\s+/g,"");
  }
  function poly(raw){
    let s=clean(raw);
    if(!s||s.length>350||!/^[\d.,x()+*/^+-]+$/.test(s)||s.replace(/[^\d]/g,"").length>100)fail();
    const ts=s.match(/\d+(?:[.,]\d+)?|[.,]\d+|[x()+*/^+-]/g)||[];
    if(ts.join("")!==s||ts.length>150)fail();
    let i=0,depth=0,ops=0;
    const trim=p=>{while(p.length>1&&p.at(-1).num===0n)p.pop();if(p.length>9)fail();return p;};
    const plus=(a,b)=>trim(Array.from({length:Math.max(a.length,b.length)},(_,j)=>add(a[j]||zero(),b[j]||zero())));
    const times=(a,b)=>{if(++ops>150||a.length+b.length>10)fail();const p=Array.from({length:a.length+b.length-1},zero);a.forEach((v,j)=>b.forEach((w,k)=>p[j+k]=add(p[j+k],mul(v,w))));return trim(p);};
    const atom=()=>{
      if(++depth>20)fail();
      let p,t=ts[i++];
      if(t==="x")p=[zero(),R(1n)];
      else if(t==="("){p=sum();if(ts[i++]!==")")fail();}
      else {const v=core.parseReponse(t||"");if(!v)fail();p=[v];}
      depth--;return p;
    };
    const power=()=>{let p=atom();if(ts[i]==="^"){i++;const exponent=ts[i++];if(!/^[0-8]$/.test(exponent||"")||exponent==="0"&&p.every(v=>v.num===0n))fail();let result=[R(1n)];for(let n=0;n<Number(exponent);n++)result=times(result,p);p=result;}return p;};
    const unary=()=>{if(ts[i]==="+"||ts[i]==="-"){const t=ts[i++],p=unary();return t==="-"?p.map(neg):p;}return power();};
    const product=()=>{
      let p=unary();
      while(i<ts.length){
        const t=ts[i];
        if(t==="*"||t==="/"){i++;const q=unary();if(t==="/"){if(q.length!==1||q[0].num===0n)fail();p=p.map(v=>mul(v,R(q[0].den,q[0].num)));}else p=times(p,q);}
        else if(t==="x"||t==="("){p=times(p,unary());}
        else break;
      }return p;
    };
    const sum=()=>{let p=product();while(ts[i]==="+"||ts[i]==="-"){const t=ts[i++],q=product();p=plus(p,t==="-"?q.map(neg):q);}return p;};
    const p=sum();if(i!==ts.length)fail();return trim(p);
  }
  function scalar(raw){const p=poly(raw);if(p.length!==1)fail();return p[0];}
  function set(raw){
    let s=clean(raw).replace(/^(?:S|x)=/i,"");
    if(["\\varnothing","\\emptyset","{}","∅"].includes(s))return [];
    s=s.replace(/^\\\{/,"{").replace(/\\\}$/,"}");
    if(s.startsWith("{")&&s.endsWith("}"))s=s.slice(1,-1);
    // Semicolons separate elements; decimal commas are not separators.
    if(/[{}\[\]]/.test(s)||!s)fail();
    const values=s.split(";").map(scalar).sort(cmp);
    if(values.length>12)fail();
    return values.filter((v,j)=>!j||!eq(v,values[j-1]));
  }
  function tuple(raw){
    const s=clean(raw).replace(/^[A-Z](?:=)?/,"");
    if(!s.startsWith("(")||!s.endsWith(")"))fail();
    const values=s.slice(1,-1).split(";").map(scalar);
    if(values.length<2||values.length>3)fail();return values;
  }
  function intervals(raw){
    let s=clean(raw).replace(/^S=/i,"").replace(/\\(?:cup)/g,"∪").replace(/\\(?:infty)/g,"∞");
    if(["\\varnothing","\\emptyset","∅","{}"].includes(s))return [];
    if(["\\mathbb{R}","R","ℝ"].includes(s))s="]-∞;+∞[";
    const bound=v=>v==="-∞"?{inf:-1}:v==="+∞"||v==="∞"?{inf:1}:{value:scalar(v)};
    const compare=(a,b)=>a.inf||b.inf?(a.inf||0)-(b.inf||0):cmp(a.value,b.value);
    const rows=s.split("∪").map(part=>{
      const m=/^([\[\]])(.+);(.+)([\[\]])$/.exec(part);if(!m)fail();
      const a=bound(m[2]),b=bound(m[3]),left=m[1]==="[",right=m[4]==="]";
      if(compare(a,b)>0||a.inf===1||b.inf===-1||(a.inf&&left)||(b.inf&&right))fail();
      return {a,b,left,right};
    }).filter(r=>compare(r.a,r.b)!==0||(r.left&&r.right)).sort((a,b)=>compare(a.a,b.a)||Number(b.left)-Number(a.left));
    const out=[];
    for(const row of rows){
      const last=out.at(-1),touch=last?compare(last.b,row.a):-1;
      if(last&&(touch>0||touch===0&&(last.right||row.left))){
        const end=compare(last.b,row.b);
        if(end<0){last.b=row.b;last.right=row.right;}else if(end===0)last.right||=row.right;
      }else out.push({...row});
    }
    return out.map(r=>[r.a.inf||str(r.a.value),r.b.inf||str(r.b.value),r.left,r.right]);
  }
  const parse={scalar,polynomial:poly,"finite-set":set,tuple,intervals};
  function canonical(kind,raw){
    try {const value=parse[kind]?.(raw);return value===undefined?null:value;}
    catch{return null;}
  }
  const same=(a,b)=>JSON.stringify(a,(_,v)=>typeof v==="bigint"?String(v):v)===JSON.stringify(b,(_,v)=>typeof v==="bigint"?String(v):v);
  function responseForm(raw,form){
    if(!form)return true;
    let s=clean(raw);
    const outer=()=>{
      if(s[0]!=="("||s.at(-1)!==")")return false;
      let d=0;for(let i=0;i<s.length-1;i++){if(s[i]==="(")d++;if(s[i]===")")d--;if(d===0)return false;}
      s=s.slice(1,-1);return true;
    };
    while(outer()){}
    if(form==="expanded")return !/\([^)]*x[^)]*\)/.test(s);
    if(form==="factorized"){
      let depth=0;for(let i=0;i<s.length;i++){
        const c=s[i];if(c==="(")depth++;else if(c===")")depth--;
        else if(!depth&&(c==="+"||c==="-")&&i>0&&!/[*/^(+-]/.test(s[i-1]))return false;
      }
      const degree=poly(s).length-1;
      if(degree<2)return true;
      // Refuse the identity factor 1*(an unreduced degree-n sum).
      for(let i=0;i<s.length;i++)if(s[i]==="("){
        let j=i+1,d=1;for(;j<s.length&&d;j++){if(s[j]==="(")d++;if(s[j]===")")d--;}
        const part=s.slice(i+1,j-1);
        if(part.includes("x")&&poly(part).length-1===degree&&
          !s.slice(0,i).includes("x")&&!s.slice(j).includes("x"))return false;
        i=j-1;
      }
      return true;
    }
    return false;
  }
  function check(kind,raw,expected,options={}){
    const value=canonical(kind,raw);
    if(expected===null||expected===undefined)return {status:"unavailable"};
    if(value===null)return {status:"invalid"};
    if(!same(value,expected))return {status:"incorrect"};
    try{if(!responseForm(raw,options.form))return {status:"equivalent-form-required"};}catch{return {status:"invalid"};}
    return {status:"correct"};
  }
  function expected(kind,sources){
    if(!Array.isArray(sources)||sources.length!==1)return null;
    let s=sources[0].trim().replace(/\\(?:left|right|displaystyle|textstyle)\b/g,"");
    if(kind==="finite-set"||kind==="intervals"){
      if(!/^S\s*=/.test(s))return null;
    }else if(kind==="tuple"){
      if(!/^(?:[A-Z]\s*=?\s*)?\(/.test(s))return null;
    }else {
      // Only a single explicit result, never a question number or a derivation.
      const assignments=s.split("=");
      if(assignments.length===2){
        if(!/^(?:[a-zA-Z](?:_\{?\d+\}?)?|[a-zA-Z]'\(x\)|[a-zA-Z]\(x\))\s*$/.test(assignments[0].trim()))return null;
        s=assignments[1];
      }else if(assignments.length>1)return null;
    }
    return canonical(kind,s);
  }
  function sample(kind,value){
    if(kind==="scalar")return str(value);
    if(kind==="finite-set")return value.length?"{"+value.map(str).join(";")+"}":"∅";
    if(kind==="tuple")return "("+value.map(str).join(";")+")";
    if(kind==="polynomial")return value.map((v,i)=>"("+str(v)+")"+(i?"*x^"+i:"")).join("+");
    if(kind==="intervals")return value.length?value.map(([a,b,l,r])=>(l?"[":"]")+(a===-1?"-∞":a)+";"+(b===1?"+∞":b)+(r?"]":"[")).join("∪"):"∅";
    return "";
  }
  return {canonical,check,expected,sample,same};
});
