const fs = require("node:fs");
const text = fs.readFileSync(process.argv[2], "utf8"),
  cas = process.argv[3];
const headers = {
  recours:"id,message,heures",colisage:"id,pieces,capacite",relais:"id,incident,heures",
  tri:"id,message,urgent",uniques:"id,message,urgent",location:"id,depart,retour",entretien:"id,revision,visite",achats:"id,quantite,prix",
  echeance: "id,expiration,renouvele",
  export: "id,masque,lignes",
  qualite: "id,controlees,defauts",
  site: "id,réponse,attente",
  varie: "id,réponse,attente",
  reserve: "id,article.stock,article.quantite",
  diffusion: "id,message.externe,message.fichiers",
  rendement: "id,lot.pieces,lot.heures",
};
const codes = [
  { action: "vérifier", ligne: 4 },
  { action: "conserver", ligne: 5 },
  { action: "proposer", ligne: 6, proposition: "Prioritaire" },
  { action: "conserver", ligne: 7 },
  { action: "vérifier", ligne: 8 },
  { action: "conserver", ligne: 9 },
  { action: "vérifier", ligne: 9 },
  {
    action: "proposer",
    ligne: 10,
    proposition: cas === "reserve" ? "Réassort" : "Renfort",
  },
  { action: "conserver", ligne: 11 },
  { action: "conserver", ligne: 4 },
  { action: "proposer", ligne: 5, proposition: "Prévenir le responsable" },
  { action: "conserver", ligne: 6 },
  { action: "vérifier", ligne: 5 },
  { action: "vérifier", ligne: 6 },
  { action: "proposer", ligne: 5, proposition: "Inspection" },
];
codes.push({action:"proposer",ligne:6,proposition:"Prolongation"},{action:"proposer",ligne:6,proposition:"Prévoir un contrôle"},{action:"vérifier",ligne:10},{action:"vérifier",ligne:11},{action:"proposer",ligne:12,proposition:"Priorité"},{action:"proposer",ligne:13,proposition:"Logistique"},{action:"proposer",ligne:14,proposition:"Facturation"});
codes.push({action:"vérifier",ligne:18},{action:"vérifier",ligne:20},{action:"conserver",ligne:21},
{action:"proposer",ligne:8,proposition:"Palette"},{action:"proposer",ligne:9,proposition:"Compléter un carton"},{action:"conserver",ligne:10},
{action:"vérifier",ligne:27},{action:"vérifier",ligne:28},{action:"proposer",ligne:30,proposition:"Rappeler"},{action:"conserver",ligne:31});
function apprendre(a,b){
 const groupes=[a.split(" "),b.split(" ")],vocab=new Set(groupes.flat());
 return new Map([...vocab].map(m=>[m,groupes.map(g=>Math.round(Math.log((g.filter(t=>t===m).length+1)/(g.length+vocab.size))*1e6))]))
}
const domaine=apprendre("ordinateur écran","logiciel application"),impact=apprendre("panne totale","simple question");
function outil(lex,texte){
 let delta=0;
 for(const m of texte.toLowerCase().match(/[\p{L}\p{Nd}]+/gu)||[]){
  const w=lex.get(m);if(w)delta+=w[0]-w[1]
 }
 return !delta||Math.round(100/(1+Math.exp(-Math.abs(delta)/1e6)))<80?-1:delta>0?0:1;
}
const training=["colis livraison retard commande colis suivi","facture paiement montant facture paiement reçu"].map(s=>s.split(" "));
const vocab=new Set(training.flat());
const poids=new Map([...vocab].map(m=>[m,training.map(g=>Math.round(Math.log((g.filter(t=>t===m).length+1)/(g.length+vocab.size))*1e6))]));
function jour(s){
 const date=new Date(s+"T00:00:00Z")
 if(date.toISOString().slice(0,10)!==s)throw Error("jour invalide")
 return date.getTime()/86400000;
}
const names = codes.map((d) =>
  d.proposition ? 'proposer "' + d.proposition + '"' : d.action,
);
const allowed = new Set(["inconnue", "aucune", "humaine", "automatique"]);
function integer(v) {
  if (!/^\d+$/.test(v) || !Number.isSafeInteger(Number(v)))
    throw Error("entier");
  return Number(v);
}
function decide(r, v) {
 if(cas==="recours"){
  const h=integer(v),sujet=outil(poids,r);
  if(sujet<0)return [22,22];
  const ecart=h-[48,24][sujet];return [ecart>=24?23:24,ecart>=0?23:24];
 }
 if(cas==="colisage"){
  const n=integer(r),c=integer(v);if(!n||!c)throw Error("valeur positive");
  const pleins=Math.floor(n/c),reste=n%c,trier=l=>pleins>=l?25:reste?26:27;
  return [trier(6),trier(4)];
 }
 if(cas==="relais"){
  const h=integer(v),sujet=outil(domaine,r);
  if(sujet<0)return [28,28];
  const urgence=outil(impact,r);
  if(urgence<0)return [29,29];
  const marge=[48,24][sujet]/(urgence===0?2:1)-h;
  return [marge<=-6?30:31,marge<=0?30:31];
 }
 if(cas==="tri"||cas==="uniques"){
  if(!["vrai","faux"].includes(v))throw Error("priorité")
  let delta=0;
  for(const mot of r.toLowerCase().match(/[\p{L}\p{Nd}]+/gu)||[]){
   const w=poids.get(mot);if(w)delta+=w[0]-w[1]
  }
  const score=delta?Math.round(100/(1+Math.exp(-Math.abs(delta)/1e6))):0
  const avis=v==="vrai"?19:delta>0?20:21
  return [score>=60?avis:18,score>=80?avis:18]
 }
 if(cas==="location"||cas==="entretien"){
   const debut=jour(r),fin=jour(v),n=fin-debut
   if(n<0)throw Error("ordre")
   return cas==="location"?[n>7?15:3,n>5?15:3]:[fin>=debut+90?16:3,fin>=debut+60?16:3]
 }
 if(cas==="achats"){
   const a=integer(r),b=integer(v);if(!a||!b)throw Error("montant")
   return [a*b>=5000?17:8,a*b>=2500?17:8]
 }
  if (cas === "site" || cas === "varie") {
    if (!allowed.has(r) || !v.endsWith(" min")) throw Error("support");
    const t = integer(v.slice(0, -4));
    if (r === "inconnue") return [0, 0];
    if (r === "humaine") return [1, 1];
    return [t >= 240 ? 2 : 3, t >= 120 ? 2 : 3];
  }
  if (cas === "echeance") {
    if (!/^\d{4}-\d\d-\d\d$/.test(r) || (v !== "vrai" && v !== "faux"))
      throw Error("échéance");
    const an = Number(r.slice(0, 4)), mois = Number(r.slice(5, 7)), jour = Number(r.slice(8));
    const fevrier = an%4 === 0 && (an%100 !== 0 || an%400 === 0) ? 29 : 28;
    if (!an || !mois || mois>12 || !jour || jour>[0,31,fevrier,31,30,31,30,31,31,30,31,30,31][mois])
      throw Error("date");
    if (v === "vrai") return [9, 9];
    return [r<="2027-01-31" ? 10 : 11, r<="2027-03-31" ? 10 : 11];
  }
  const b = integer(v);
  if (cas === "export") {
    if (b<1 || (r !== "vrai" && r !== "faux")) throw Error("export");
    if (r === "faux") return [12, 12];
    return [b>=200 ? 13 : 3, b>=100 ? 13 : 3];
  }
  if (cas === "qualite") {
    const a = integer(r);
    if (!a || a>1000000 || b>a) throw Error("comptage");
    return [b*100>=3*a ? 14 : 11, b*100>=2*a ? 14 : 11];
  }
  if (cas === "diffusion") {
    if (r === "faux") return [5, 5];
    if (r !== "vrai") throw Error("externe");
    return [b > 1 ? 4 : 5, b > 0 ? 4 : 5];
  }
  const a = integer(r);
  if (cas === "reserve") {
    if (!b) throw Error("quantité");
    if (a - b < 0) return [6, 6];
    return [a - b < 2 ? 7 : 8, a - b < 5 ? 7 : 8];
  }
  if (!b || a % b !== 0) return [6, 6];
  return [a / b < 10 ? 7 : 8, a / b < 12 ? 7 : 8];
}
function compare(s, notes = null) {
  const rows = s.trimEnd().split("\n");
  if (rows[0] !== headers[cas]) throw Error("colonnes");
  const ids = new Set(),
    counts = {},
    details = [];
  let changes = 0;
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i].split(","),
      [k, r, v] = row;
    if (row.length !== 3 || !k || ids.has(k)) throw Error("identifiant");
    ids.add(k);
    const [a, b] = decide(r, v);
    if (notes) notes.push([k, codes[a], codes[b]]);
    const key = names[b];
    counts[key] = (counts[key] || 0) + 1;
    if (names[a] !== key) {
      changes++;
      if (changes <= 200)
        details.push({ id: k, avant: codes[a], apres: codes[b] });
    }
  }
  return {
    total: ids.size,
    changements: changes,
    decisions: counts,
    details,
    tronque: changes > 200,
  };
}
const times = [];
let result;
for (let i = -12; i < 25; i++) {
  const t = process.hrtime.bigint();
  result = compare(text);
  const elapsed = process.hrtime.bigint() - t;
  if (result.total !== 10000) throw Error("volume");
  if (i >= 0) times.push(Number(elapsed) / 1e6);
}
const notes = process.argv.length > 4 ? [] : null;
if (notes) compare(text, notes);
console.log(JSON.stringify([times, result, notes]));
