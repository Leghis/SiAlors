// Les montants du témoin sont des millionièmes entiers dans la plage
// exacte de Number. Le calendrier emploie seulement des minuits UTC.
import {readFileSync} from "node:fs"
function choix(ligne,motif){
 if(motif==="?")return {action:"vérifier",ligne}
 return motif?{action:"proposer",ligne,proposition:motif}:{action:"conserver",ligne}
}
function echeancier([achat,demande,attente]){
 const d=new Date(Date.UTC(Math.trunc(achat/10000), Math.trunc(achat/100)%100-1,achat%100+30));
 const limite=d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate()
 if(demande<achat)return choix(6,"?")
 if(demande>limite)return choix(7,"Hors délai")
 return attente>=7200?choix(8,"Relancer"):choix(9)
}
function periode([compte,jour,montant]){
 if(!compte)return choix(5)
 if(jour<20280229||jour>20280331)return choix(6)
 if(montant<10_000_000||montant>100_000_001)return choix(7)
 return choix(8,"Inclure")
}
function rapprochement([recu,evenement,avant,apres,complement]){
 if(!recu||!evenement)return choix(7,"?")
 if(avant!==apres)return choix(8,"?")
 return complement?choix(9,"Examiner le complément"):choix(10)
}
function depot([autorise,connue,identique]){
 if(!autorise)return choix(5,"Refuser")
 if(!connue)return choix(6,"Enregistrer")
 return identique?choix(8):choix(7,"?")
}
function reservation([titulaire,numero,generation,instant,limite]){
 if(!titulaire)return choix(7,"?")
 if(numero!==generation)return choix(8,"Écarter la réponse")
 return instant>=limite?choix(9,"Libérer la place"):choix(10)
}
function transmission([confirme,enCours,contact,dedoublonne,autorise]){
 if(confirme||enCours)return choix(7)
 if(contact&&(!dedoublonne||!autorise))return choix(8,"?")
 if(!autorise)return choix(9,"Suspendre")
 return contact?choix(10,"Renvoyer avec la même clé"):choix(11,"Envoyer")
}
function piste([rouge,travaux,libre]){
 if(rouge)return choix(5,"Attendre")
 if(!travaux)return choix(6)
 return libre?choix(8,"Se déporter"):choix(7,"Laisser passer")
}
function cible([valide,acces,compatible,compilateur]){
 if(!valide)return choix(6,"?")
 if(acces||!compatible)return choix(7,"SIA2")
 return compilateur?choix(9):choix(8,"Source C")
}
function restaurer([copie,lisible,attendu,relu]){
 if(!copie)return choix(6,"Conserver le poste")
 if(!lisible)return choix(7,"?")
 return relu===attendu?choix(9):choix(8,"Revoir le lot")
}
const lot=JSON.parse(readFileSync(0,"utf8"))
const operation={echeancier,periode,rapprochement,depot,reservation,transmission,piste,cible,restaurer}[process.argv[2]]
for(let j=0;j<Number(process.argv[3]);j++){
 const depart=process.hrtime.bigint(),reponses=lot.map(operation)
 const ns=process.hrtime.bigint()-depart
 console.log(ns.toString(),process.resourceUsage().maxRSS*1024)
 console.log(JSON.stringify(reponses))
}
