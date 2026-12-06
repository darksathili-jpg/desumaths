"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),http=require("node:http");
const {createServer}=require("../scripts/refonte/server.cjs");
test("browser proof server serves exports and rejects decoded traversal outside them",async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"desumaths-refonte-server-"));
 fs.mkdirSync(path.join(root,"dist/web"),{recursive:true});
 fs.writeFileSync(path.join(root,"dist/web/check.html"),"export");
 fs.writeFileSync(path.join(root,"outside.txt"),"must not be served");
 const server=createServer(root);
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const request=route=>new Promise((resolve,reject)=>{
  const req=http.get({host:"127.0.0.1",port:server.address().port,path:route},response=>{
   let body="";response.setEncoding("utf8");response.on("data",chunk=>body+=chunk);
   response.on("end",()=>resolve({status:response.statusCode,body}));
  });req.on("error",reject);
 });
 try{
  assert.deepEqual(await request("/dist/web/check.html"),{status:200,body:"export"});
  for(const route of ["/outside.txt","/dist/web/%2f..%2f..%2foutside.txt","/dist/web/../../outside.txt"])
   assert.equal((await request(route)).status,404,route);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(root,{recursive:true,force:true});
 }
});
