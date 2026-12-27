const v = require("vscode");
const path = require("node:path");
const {Worker}=require("node:worker_threads");
const {proposerCode, lexiqueSiAlors}=require("./suggestions.cjs");
const estDocument=d=>d?.languageId==="sialors" && ["file","untitled"].includes(d.uri.scheme);
const estRegle=s=>/^\s*règle\s/mu.test(s)&&!/^\s*(programme|service)\s/mu.test(s);
function voisins(doc){
  if(doc.uri.scheme!=="file")return [];
  return v.workspace.textDocuments.filter(d=>estDocument(d)&&d!==doc&&d.uri.scheme==="file"&&
    path.dirname(d.uri.fsPath)===path.dirname(doc.uri.fsPath)&&!d.isClosed&&d.getText().length<=65536);
}
function aide(doc,pos,manuel){
  const source=doc.getText();
  return proposerCode({source,position:doc.offsetAt(pos),manuel,regle:estRegle(source),
    catalogue:lexiqueSiAlors,autres:voisins(doc).slice(0,8).map(d=>d.getText())});
}
function inserer(r){
  const texte=new v.SnippetString();
  const reperes=r.reperes.map(([a,b],index)=>({a,b,index}));
  for(const {champ,plage:[a,b]} of r.liens)reperes.push({a,b,index:champ,lien:true});
  let avant=0;
  for(const {a,b,index,lien} of reperes.sort((x,y)=>x.a-y.a)){
    texte.appendText(r.texte.slice(avant,a));
    if(lien)texte.appendTabstop(index+1);
    else texte.appendPlaceholder(r.texte.slice(a,b),index+1);
    avant=b;
  }
  texte.appendText(r.texte.slice(avant));
  return texte;
}
function completer(doc,pos,annulation,contexte){
  if (annulation.isCancellationRequested)return;
  const r=aide(doc,pos,contexte.triggerKind===v.CompletionTriggerKind.Invoke);
  const types=v.CompletionItemKind;
  return r.liste.map((x,i)=>{
    const item=new v.CompletionItem(x.nom,({variable:types.Variable,champ:types.Field,
      fonction:types.Function,outil:types.Method,bloc:types.Snippet,type:types.Class})[x.genre]??types.Keyword);
    const debut=doc.positionAt(r.debut),fin=doc.positionAt(r.fin);
    item.range={inserting:new v.Range(debut,pos),replacing:new v.Range(debut,fin)};
    item.detail=x.signature||x.genre;
    item.documentation=x.aide;
    item.sortText=String(i).padStart(3,"0");
    item.insertText=inserer(x);
    item.keepWhitespace=true;
    return item;
  });
}
function signature(doc,pos){
  const r=aide(doc,pos,false);
  if(!r.signature)return;
  const info=new v.SignatureInformation(r.signature,r.indication);
  const resultat=new v.SignatureHelp();
  resultat.signatures=[info];
  resultat.activeSignature=0;
  resultat.activeParameter=Math.max(0,r.argument||0);
  return resultat;
}
function contenu(doc){
  const modules=Object.create(null);
  let volume=Buffer.byteLength(doc.getText());
  const documents=new Map();
  for(const d of voisins(doc)){
    const nom=path.basename(d.uri.fsPath,".sialors");
    if(!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(nom)) continue;
    if(documents.size>=32||volume+Buffer.byteLength(d.getText())>262144)break;
    modules[nom]=d.getText();volume+=Buffer.byteLength(modules[nom]);documents.set(nom,d);
  }
  return {source:doc.getText(), modules,documents};
}
// Un Worker distinct par demande évite de partager un brouillon ou un état
// d'exécution avec un autre projet. Lire seulement les documents ouverts.
function moteur(source,modules,mode){
  const worker=new Worker(path.join(__dirname,"moteur.cjs"));
  let terminer;
  const resultat=new Promise(resolve=>{
    const delai=setTimeout(()=>terminer({erreur:"Le moteur a dépassé le délai de douze secondes."}),12000);
    terminer=(r)=>{
      clearTimeout(delai);
      resolve(r);
      worker.terminate();
    };
    worker.once("message",terminer);
    worker.once("error",()=>terminer({erreur:"Impossible de charger le moteur local de SiAlors."}));
    worker.once("exit",()=>{clearTimeout(delai);resolve({erreur:"Moteur interrompu."})});
    worker.postMessage({source,modules,mode});
  });
  return {resultat,annuler:()=>terminer(null)};
}
function activate(contexte){
  const canal=v.window.createOutputChannel("SiAlors");
  const erreurs=v.languages.createDiagnosticCollection("sialors");
  let attente,travail,manuel;
  const selecteur=[{language:"sialors",scheme:"file"},{language:"sialors",scheme:"untitled"}];
  function signaler(doc,r,documents) {
    erreurs.clear();
    if(!r?.erreur)return;
    const fichier=documents.get(r.fichier?.replace(/\.sialors$/,""))??doc;
    const n=Math.max(0,Math.min(fichier.lineCount-1,(r.ligne||Number(r.erreur.match(/ligne (\d+)/)?.[1])||1)-1));
    const l=fichier.lineAt(n);
    const debut=Math.max(0,Math.min(l.text.length,Array.from(l.text).slice(0,(r.colonne||1)-1).join("").length));
    const diagnostic=new v.Diagnostic(new v.Range(n,debut,n,l.text.length),r.erreur,v.DiagnosticSeverity.Error);
    diagnostic.source="SiAlors";
    erreurs.set(fichier.uri,[diagnostic]);
  }
  function programmer(){
    clearTimeout(attente);
    travail?.annuler();travail=null;
    erreurs.clear();
    const doc=v.window.activeTextEditor?.document;
    if(!estDocument(doc)||doc.isClosed||!v.workspace.isTrusted)return;
    attente=setTimeout(async()=>{
      const {source,modules,documents}=contenu(doc);
      if(!source.trim()||estRegle(source)||/^\s*module\s/mu.test(source)||source.length>65536)return;
      const t=moteur(source,modules,"verifier");
      travail=t;
      const r=await t.resultat;
      if(r&&travail===t)signaler(doc,r,documents);
    },340);
  }
  async function commander(mode){
    const doc=v.window.activeTextEditor?.document;
    if(!estDocument(doc))return;
    const {source,modules,documents}=contenu(doc);
    if(!v.workspace.isTrusted&&mode!=="verifier"){
      v.window.showInformationMessage("Les tests et la traduction demandent un dossier de confiance.");return;
    }
    if(source.length>65536){v.window.showWarningMessage("Le fichier dépasse la limite du moteur de l’éditeur.");return;}
    if(estRegle(source)&&mode!=="executer"){
      v.window.showInformationMessage("Utilisez « Tester et exécuter » pour les exemples d’une règle seule.");return;
    }
    const version=doc.version;
    manuel?.annuler();
    const t=moteur(source,modules,mode);manuel=t;
    const r=await t.resultat;
    if(!r||manuel!==t||doc.isClosed||doc.version!==version||v.window.activeTextEditor?.document!==doc)return;
    const maintenant=contenu(doc);
    if(JSON.stringify(maintenant.modules)!==JSON.stringify(modules))return;
    signaler(doc,r,documents);
    if(r.sourceC){
      return v.window.showTextDocument(await v.workspace.openTextDocument({language:"c",content:r.sourceC}));
    }
    canal.clear();
    if(r.erreur||r.limite)canal.appendLine(r.erreur||r.limite);
    else if(mode==="verifier")canal.appendLine(r.droits?.length?"Droits demandés\n"+r.droits.join("\n"):"Programme valide. Aucun droit système demandé.");
    else {
      canal.appendLine(r.sortie||"Aucune ligne affichée.");
      if(r.tests)canal.appendLine(r.tests+" test(s) exécuté(s).");
      if(r.operations!=null)canal.appendLine(r.operations+" opérations · "+r.memoireLogique+" octets logiques");
    }
    canal.show(true);
    return r;
  }
  contexte.subscriptions.push(canal,erreurs,
    v.languages.registerCompletionItemProvider(selecteur,{provideCompletionItems:completer},"."),
    v.languages.registerSignatureHelpProvider(selecteur,{provideSignatureHelp:signature},"(",","),
    v.workspace.onDidChangeTextDocument(e=>{if(estDocument(e.document))programmer()}),
    v.workspace.onDidOpenTextDocument(d=>{if(estDocument(d))programmer()}),
    v.workspace.onDidCloseTextDocument(d=>{if(estDocument(d))programmer()}),
    v.window.onDidChangeActiveTextEditor(programmer),
    v.workspace.onDidGrantWorkspaceTrust(programmer),
    ...["verifier","executer","emettre"].map(m=>v.commands.registerCommand("sialors."+m,()=>commander(m))),
    {dispose(){clearTimeout(attente);travail?.annuler();manuel?.annuler()}});
  programmer();
}
module.exports={activate};
