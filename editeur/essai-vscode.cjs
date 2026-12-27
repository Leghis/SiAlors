// Exécuté dans l'hôte d'extensions de VS Code avec le VSIX déjà installé.
const v=require("vscode");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs/promises");

exports.run=async function(){
  const ext=v.extensions.getExtension("Leghis.sialors");
  assert.ok(ext);
  await ext.activate();
  assert(v.workspace.isTrusted,"Dossier de test de confiance requis pour exécuter");
  const dossier=await fs.mkdtemp(path.join(require("node:os").tmpdir(),"si-docs-"));
  async function ouvrir(nom,texte){
    const fichier=path.join(dossier,nom+".sialors");
    await fs.writeFile(fichier,texte);
    const doc=await v.workspace.openTextDocument(v.Uri.file(fichier));
    assert.equal(doc.languageId,"sialors");
    await v.window.showTextDocument(doc,{preview:false});
    return doc;
  }
  async function proposer(doc){
    return (await v.commands.executeCommand("vscode.executeCompletionItemProvider",
      doc.uri,doc.positionAt(doc.getText().length))).items;
  }
  try{
    const depart=await ouvrir("essai","p");
    const premier=(await proposer(depart)).find(i=>i.label==="programme");
    assert.match(premier?.insertText?.value,/programme.*exemple/);
    await ouvrir("brouillon","programme essai\n  afficher 1\nfin\n");
    const b=await ouvrir("station","utiliser temps\nprogramme station\n  afficher temps.");
    assert((await proposer(b)).some(i=>i.label==="lireDate"));
    const t=await ouvrir("mesure",'programme mesure\n  afficher "sept" + 1\nfin');
    const probleme=await v.commands.executeCommand("sialors.verifier");
    assert.equal(probleme.ligne,2);
    assert.equal(v.languages.getDiagnostics(t.uri)[0].range.start.line,1);
    await ouvrir("mesures","module mesures\nfonction doubler(n : entier) : entier = n * 2\nfin");
    const principal=await ouvrir("principal","utiliser mesures\nprogramme essai\n  afficher mesures.doubler(7)\nfin");
    const r=await v.commands.executeCommand("sialors.executer");
    assert.equal(r.sortie,"14\n");
    assert.equal(v.languages.getDiagnostics(principal.uri).length,0);
    await v.commands.executeCommand("sialors.emettre");
    assert.equal(v.window.activeTextEditor.document.languageId,"c");
    assert.match(v.window.activeTextEditor.document.getText(),/int main\(/);
    const txt=await ouvrir("acces",'utiliser fichiers\nprogramme sismographe\n  requiert lecture "essai.txt"\n  afficher taille(fichiers.lignes("essai.txt"))\nfin\n');
    const droits=await v.commands.executeCommand("sialors.verifier");
    assert.deepEqual(droits.droits,["lecture:essai.txt"]);
    const limite=await v.commands.executeCommand("sialors.executer");
    assert.match(limite.limite,/droit/);
    assert.equal(txt.isDirty,false);
    console.log("SIALORS-VSCODE-OK",v.version,ext.packageJSON.version);
  } finally {
    await fs.rm(dossier,{recursive:true,force:true});
  }
};
