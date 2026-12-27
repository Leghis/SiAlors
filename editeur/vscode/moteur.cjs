// Processus de travail de l’extension. Les seules lectures portent sur les
// ressources du paquet. Un chemin provenant du document ne sert jamais à lire.
const {parentPort}=require("node:worker_threads");
const fs=require("node:fs");
const path=require("node:path");
const {gunzipSync}=require("node:zlib");
globalThis.crypto ??= require("node:crypto").webcrypto;
require("./wasm_exec.js");
const go=new Go();
const instance=new WebAssembly.Instance(
  new WebAssembly.Module(gunzipSync(fs.readFileSync(path.join(__dirname,"langage.bin")))),go.importObject);
go.run(instance).catch(()=>process.exit(1));
parentPort.on("message",({mode,source,modules})=>{
  let r;
  if(!["executer","verifier","emettre"].includes(mode))throw Error("Commande invalide");
  if (/^\s*règle\s/mu.test(source) && !/^\s*(?:programme|service)\s/mu.test(source)){
    if(mode!=="executer") r={erreur:"Pour une règle seule, utilisez « Tester et exécuter » pour vérifier ses exemples."};
    else if(Buffer.byteLength(source)>65536)r={erreur:"Règle limitée à 64 Kio."};
    else {
      const v=JSON.parse(globalThis.sialors(source,"",""));
      const echecs=(v.tests||[]).filter(t=>!t.ok).length;
      r=v.erreur?v:{sortie:echecs?echecs+" exemple(s) à revoir.":"Exemples vérifiés.",tests:v.tests?.length||0};
    }
  }else{
    const args=[source,modules,mode==="verifier"];
    if(mode==="emettre")args.push("emettre-c");
    r=JSON.parse(globalThis.sialorsProgramme(...args));
  }
  parentPort.postMessage(r);
});
