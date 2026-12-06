"use strict";
// Real local preview of the same export tested in CI. No dependencies or deployment.
const path=require("node:path");
const root=path.resolve(__dirname,"../..");
const server=require("../refonte/server.cjs").createServer(root);
const port=Number(process.env.DESUMATHS_PREVIEW_PORT||8765);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error("Port invalide");
server.listen(port,"127.0.0.1",()=>console.log("Aperçu P7 : http://127.0.0.1:"+port+"/dist/web/apercu-p7.html\nArrêter avec Ctrl+C."));
