"use strict";
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".svg":"image/svg+xml",".jpg":"image/jpeg",".png":"image/png",".avif":"image/avif",".wasm":"application/wasm",".woff":"font/woff",".woff2":"font/woff2",".pdf":"application/pdf"};
function createServer(root) {
 return http.createServer((request,response)=>{
  try{
   const decoded=decodeURIComponent(new URL(request.url,"http://localhost").pathname);
   if(!["/dist/web/","/dist/refonte-source/"].some(prefix=>decoded.startsWith(prefix)))throw new Error("not found");
   const file=path.resolve(root,"."+decoded),relative=path.relative(root,file);
   const allowedRoots=[path.join(root,"dist/web"),path.join(root,"dist/refonte-source")];
   const allowed=allowedRoots.some(directory=>{
    const child=path.relative(directory,file);
    return child && child!==".." && !child.startsWith(".."+path.sep) && !path.isAbsolute(child);
   });
   if(!allowed||relative.startsWith("..")||path.isAbsolute(relative)||!fs.statSync(file).isFile())throw new Error("not found");
   response.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"});
   if(request.method==="HEAD")response.end();else fs.createReadStream(file).pipe(response);
  }catch{response.writeHead(404);response.end("Not found");}
 });
}
module.exports={createServer};
