// Analyse tolérante d'un préfixe en cours d'écriture. Les suggestions ne
// compilent ni n'exécutent le texte. Les deux budgets bornent chaque frappe.
const normaliserCode = (s) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const identifiantCode = /^[\p{L}_][\p{L}\p{N}_\p{M}]*$/u;
const nomFin = /[\p{L}\p{M}\p{N}_]+$/u;
const premiersTypes = [
  "entier",
  "texte",
  "décimal",
  "booléen",
  "date",
  "durée",
];
const aidesNatives = {
  "temps.lireDate":
    "Lire un jour civil, par exemple 2028-02-29. Vérifier le résultat avec valide.",
  "temps.lireDuree": "Lire une durée avec une unité, par exemple 2 h.",
  "temps.ajouterJours": "Décaler une date d’un nombre entier de jours.",
  "temps.joursEntre":
    "Compter les jours entre deux dates, dans l’ordre indiqué.",
  "temps.secondes": "Exprimer la durée en secondes entières.",
  "json.encoder": "Écrire une valeur en JSON.",
  "json.encoderType": "Conserver le nom des unités et des cas.",
  "json.decoder": "Lire un document et contrôler les types.",
  "ia.apprendre":
    "Entraîner un classifieur local à partir de phrases étiquetées.",
  "ia.classer": "Classer une phrase avec un seuil de relecture.",
  "ia.anomalie": "Comparer une mesure aux valeurs précédentes.",
  "ia.prevoir": "Prévoir le total du prochain bloc de périodes.",
  "taches.appliquer":
    "Appliquer une fonction pure à une liste en répartissant les calculs.",
  "ia.surveiller": "Comparer la prévision, le dernier relevé et la médiane.",
  "ia.confronter": "Examiner deux avis avant une décision.",
  "series.appliquer": "Appliquer une fonction à chaque élément.",
  "series.filtrer": "Garder les éléments qui satisfont une condition.",
  "series.regrouper": "Rassembler les éléments qui ont la même clé.",
  "textes.correspond": "Vérifier un texte avec une expression régulière.",
};
function sansChaine(s) {
  let quote = "",
    texte = "";
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (quote) {
      if (c === "\\") {
        j++;
        continue;
      }
      if (c === quote) {
        quote = "";
        texte += '"';
      }
    } else if (c === "#" || (c === "/" && s[j + 1] === "/")) {
      return { texte, bloque: true };
    } else if (c === '"' || c === "'") {
      texte += '"';
      quote = c;
    } else texte += c;
  }
  return { texte, bloque: !!quote };
}
function decouperCode(s) {
  let d = 0,
    debut = 0;
  const champs = [];
  for (let i = 0; i < s.length; i++) {
    if ("([".includes(s[i])) d++;
    if (")]".includes(s[i])) d--;
    if (s[i] === "," && d === 0) {
      champs.push(s.slice(debut, i).trim());
      debut = i + 1;
    }
  }
  champs.push(s.slice(debut).trim());
  return champs;
}
function argumentsCode(texte) {
  return decouperCode(texte)
    .map((x) => {
      let i = x.indexOf(":");
      return i < 0
        ? { nom: "", type: x }
        : { nom: x.slice(0, i).trim(), type: x.slice(i + 1).trim() };
    })
    .filter((x) => x.type);
}
function fonctionCode(ligne) {
  const debut = /^fonction\s+([\p{L}\p{N}_]+)(?:\[[^\]]*\])?\s*\(/u.exec(ligne);
  if (!debut) return;
  let i = debut[0].length,
    profondeur = 1;
  for (; i < ligne.length && profondeur; i++) {
    if (ligne[i] === "(") profondeur++;
    if (ligne[i] === ")") profondeur--;
  }
  if (profondeur) return;
  return {
    nom: debut[1],
    params: argumentsCode(ligne.slice(debut[0].length, i - 1)),
    type: ligne
      .slice(i)
      .split("=")[0]
      .replace(/^\s*:\s*/, "")
      .trim(),
    court: ligne.slice(i).includes("="),
  };
}
function defautCode(type, nom, variables) {
  if (variables.get(nom)?.type === type) {
    variables.delete(nom);
    return nom;
  }
  if (type)
    for (const [n, v] of variables)
      if (v.type === type) {
        variables.delete(n);
        return n;
      }
  if (type === "texte") return '"«' + (nom || "texte") + '»"';
  if (type === "booléen") return "«vrai»";
  if (type === "entier") return "«1»";
  if (type === "décimal") return "«0.00»";
  return "«" + (nom || "valeur") + "»";
}
// Un repère «=2» réutilise le deuxième champ du modèle. Les plages
// sont relatives au remplacement, sans rechercher un mot ailleurs dans le fichier.
function modeleCode(s, decalage) {
  const reperes = [],
    liens = [];
  let decal = 0;
  const texte = s
    .replace(/\n/g, "\n" + decalage)
    .replace(/«([^»\n]+)»/g, (mot, v, i) => {
      const pos = i - decal;
      const ref = /^=([1-9])$/.exec(v);
      if (ref && reperes[Number(ref[1]) - 1]) {
        const champ = Number(ref[1]) - 1;
        v = reperes[champ][2];
        liens.push({ champ, plage: [pos, pos + v.length] });
      } else reperes.push([pos, pos + v.length, v]);
      decal += mot.length - v.length;
      return v;
    });
  return { texte, reperes: reperes.map(([a, b]) => [a, b]), liens };
}
function signatureCode(nom, params, type) {
  return (
    nom +
    "(" +
    params.map((p) => (p.nom ? p.nom + " : " : "") + p.type).join(", ") +
    ")" +
    (type ? " → " + type : "")
  );
}

// Lit les déclarations en respectant la fermeture des fonctions et des
// blocs. Les symboles d'un module externe ne remontent jamais au premier plan.
const nomsArguments = {
  "temps.ajouterJours": ["debut", "jours"],
  "ia.anomalie": ["serie", "mesure", "sensibilite"],
  "ia.classer": ["modele", "phrase", "seuil"],
  "ia.apprendre": ["exemples", "version"],
  "ia.prevoir": ["serie", "horizon"],
  "ia.prevoirStable": ["serie", "horizon"],
  "textes.decouper": ["texte", "separateur"],
  "textes.joindre": ["elements", "separateur"],
  "textes.decoder": ["donnees"],
  "compression.compresser": ["texte"],
  "compression.decompresser": ["bloc"],
  "temps.joursEntre": ["debut", "finPeriode"],
  "temps.secondes": ["attente"],
  "temps.lireDate": ["jour"],
  "temps.lireDuree": ["delai"],
  "textes.remplacer": ["texte", "avant", "apres"],
  "textes.contient": ["texte", "motif"],
  "ia.surveiller": ["serie", "horizon"],
};
function contexteCode(avant, fichiers, catalogue, regle) {
  const fonctions = new Map(),
    structures = new Map(),
    modules = new Set(["réseau", "taches"]),
    imports = new Set(),
    tables = new Map(),
    files = new Map(),
    unites = new Set();
  let dansStructure = false;
  const piles = [{ genre: "racine", variables: new Map() }];
  const variables = () => new Map(piles.flatMap((x) => [...x.variables]));
  const actif = () => piles.at(-1);
  function declarer(nom, type, genre, ligne) {
    if (identifiantCode.test(nom) && actif().variables.size < 256)
      actif().variables.set(nom, { nom, type, genre, ligne });
  }
  function ouvrir(genre, params = [], autorise = false) {
    if (piles.length >= 64) return;
    piles.push({ genre, variables: new Map(), autorise });
    for (const p of params) declarer(p.nom, p.type, "paramètre", 0);
  }
  function fonction(
    nom,
    params,
    type,
    genre = "fonction",
    ligne = 0,
    explication = "",
  ) {
    if (fonctions.size < 512)
      fonctions.set(nom, {
        nom,
        params,
        type,
        genre,
        ligne,
        explication: explication || aidesNatives[nom],
      });
  }
  function struct(nom, params = [], lettres = []) {
    if (structures.size > 256) return;
    structures.set(nom, { params, lettres });
    fonction(nom, params, nom, "structure");
  }
  function champs(type = "") {
    const i = type.indexOf("("),
      nom = i < 0 ? type : type.slice(0, i);
    const desc = structures.get(nom);
    if (!desc) return [];
    if (i < 0 || !desc.lettres.length) return desc.params;
    const remplacants = decouperCode(type.slice(i + 1, -1));
    return desc.params.map((c) => ({
      ...c,
      type: c.type.replace(
        /\b[A-Z]\b/g,
        (k) => remplacants[desc.lettres.indexOf(k)] || k,
      ),
    }));
  }
  function typeDe(expr, prof = 0) {
    if (prof > 6 || expr.length > 1024) return "";
    expr = expr.trim();
    if (/^"/.test(expr)) return "texte";
    if (/^-?\d+\.\d+/.test(expr)) return "décimal";
    if (/^-?\d+/.test(expr))
      return /\d\s*(?:s|min|h|j)\b/.test(expr) ? "durée" : "entier";
    if (/^(vrai|faux)\b/.test(expr)) return "booléen";
    if (expr.startsWith("["))
      return "liste(" + typeDe(expr.slice(1).split(",")[0], prof + 1) + ")";
    if (/^(?:liste|option|ensemble|dictionnaire)\(/.test(expr)) return expr;
    const appel = /^([\p{L}_][\p{L}\p{N}_.]*)\s*\(/u.exec(expr);
    if (appel) {
      const terme = appel[1];
      let niveau = 1,
        i = appel[0].length;
      while (i < expr.length && niveau > 0) {
        if (expr[i] === "(") niveau++;
        if (expr[i] === ")") niveau--;
        i++;
      }
      if (niveau) return "";
      if (expr[i] === ".") {
        let type = typeDe(expr.slice(0, i), prof + 1);
        for (const nom of expr
          .slice(i + 1)
          .split(".")
          .slice(0, 8))
          type = champs(type).find((p) => p.nom === nom)?.type || "";
        return type;
      }
      if (i !== expr.length) return "";
      if (
        terme.includes(".") &&
        !imports.has(terme.split(".")[0]) &&
        !tables.has(terme.split(".")[0])
      )
        return "";
      const arg = expr.slice(appel[0].length, -1);
      if (terme === "valeur" || terme === "ou_sinon")
        return typeDe(decouperCode(arg)[0], prof + 1)
          .replace(/^option\((.+)\)$/, "$1")
          .replace(/^résultat\((.+),texte\)$/, "$1");
      if (
        [
          "taches.appliquer",
          "series.appliquer",
          "series.filtrer",
          "trier",
        ].includes(terme)
      ) {
        const [liste, operation] = decouperCode(arg);
        if (terme === "series.filtrer" || terme === "trier")
          return typeDe(liste, prof + 1);
        const resultat = fonctions.get(operation)?.type;
        if (resultat) return "liste(" + resultat + ")";
      }
      if (terme === "présent") return "option(" + typeDe(arg, prof + 1) + ")";
      if (terme.endsWith(".lire") && tables.has(terme.split(".")[0]))
        return tables.get(terme.split(".")[0]).type;
      return fonctions.get(terme)?.type || "";
    }
    const morceaux = expr.replace(/^\$/, "").split(".");
    const nom = morceaux.shift().split("[")[0];
    let type = variables().get(nom)?.type || "";
    if (expr.startsWith(nom + "["))
      type = type.replace(/^liste\((.+)\)$/, "$1");
    for (const field of morceaux.slice(0, 8))
      type = champs(type).find((p) => p.nom === field)?.type || "";
    return type;
  }
  function lire(source, second) {
    let espace = "",
      structure = "",
      ln = 0,
      table;
    for (const brute of source.split("\n")) {
      ln++;
      if (brute.length > 2048) continue;
      const texte = sansChaine(brute).texte.trim();
      if (!texte) continue;
      const ligne = texte.replace(/^privé\s+/u, "");
      if (second && ligne !== texte) continue;
      const [mot, nom] = ligne.split(/\s+/, 2);
      if (mot === "module" && nom) {
        modules.add(nom);
        espace = second ? nom + "." : "";
        if (!second) ouvrir("module");
        continue;
      }
      if (mot === "utiliser" && nom && !second) {
        imports.add(nom);
        continue;
      }
      if (second && !espace) {
        if (mot === "règle" && nom) {
          modules.add(nom);
          espace = nom + ".";
          const decision = espace + "Decision";
          struct(
            decision,
            argumentsCode(
              "action:texte, proposition:texte, ligne:entier, empreinte:texte",
            ),
          );
          fonction(
            espace + "decider",
            [{ nom: "faits", type: "structure" }],
            decision,
            "règle",
            0,
            "Calculer une décision sans la consigner.",
          );
          if (piles.some((x) => x.autorise))
            fonction(
              espace + "consigner",
              argumentsCode("faits:structure, reference:texte"),
              decision,
              "règle",
              0,
              "Conserver la preuve dans la transaction.",
            );
        }
        continue;
      }
      if (mot === "structure" && nom) {
        const id = espace + nom.split("[")[0];
        struct(
          id,
          [],
          ligne.includes("[")
            ? decouperCode(ligne.split("[")[1].split("]")[0]).map((s) =>
                s.split(":")[0].trim(),
              )
            : [],
        );
        structure = id;
        if (!second) dansStructure = true;
        continue;
      }
      if (structure) {
        if (mot === "fin") {
          structure = "";
          if (!second) dansStructure = false;
          continue;
        }
        if (mot === "champ" && structures.has(structure)) {
          const c = argumentsCode(ligne.slice(6))[0];
          if (c?.nom) structures.get(structure).params.push(c);
        }
        continue;
      }
      if (mot === "type" && nom) {
        const type = ligne.split("=")[1]?.trim() || "";
        const id = espace + nom;
        struct(id, [{ nom: "valeur", type }]);
        unites.add(id);
        continue;
      }
      if (mot === "variante" && nom) {
        const id = espace + nom.split("[")[0];
        structures.set(id, { params: [], lettres: [], variante: true });
        for (const item of (ligne.split("=")[1] || "").split(/\s+ou\s+/u)) {
          const [cas, charge] = item.trim().split("(");
          if (identifiantCode.test(cas))
            fonction(
              espace + cas,
              charge ? [{ nom: "valeur", type: charge.slice(0, -1) }] : [],
              id,
              "cas",
            );
        }
        continue;
      }
      if (mot === "fonction") {
        const f = fonctionCode(ligne);
        if (f) {
          let typ = f.type;
          if (second && /^[A-Z]/.test(typ) && !typ.includes("."))
            typ = espace + typ;
          fonction(espace + f.nom, f.params, typ, "fonction", ln);
          if (!second && !f.court) ouvrir("fonction", f.params);
        }
        continue;
      }
      if (second) continue;
      if (mot === "fin") {
        if (table) {
          table = null;
          continue;
        }
        if (piles.length > 1) piles.pop();
        continue;
      }
      if (mot === "règle" || mot === "workflow" || mot === "exemple") {
        regle = true;
        ouvrir(mot);
        continue;
      }
      if (mot === "programme" || mot === "test" || mot === "service") {
        regle = false;
        ouvrir(mot);
        if (mot === "programme") actif().droits = new Map();
        continue;
      }
      if (mot === "requiert" && actif().droits) {
        // Ne reprendre qu’un littéral déjà déclaré par l’auteur, exclusivement
        // dans le programme en cours. Ne jamais ajouter un droit à sa place.
        const m =
          /^\s*requiert\s+(lecture|écriture|répertoire|connexion|environnement)\s+"([^"\\«»\x00-\x1f]{1,512})"\s*(?:#.*|\/\/.*)?$/u.exec(
            brute,
          );
        if (m) {
          const droits = actif().droits;
          const noms = droits.get(m[1]) || [];
          if (noms.length < 32 && !noms.includes(m[2])) noms.push(m[2]);
          droits.set(m[1], noms);
        } else if (/^requiert\s+(?:horloge|arguments|hasard)$/.test(ligne))
          actif().droits.set(nom, [nom]);
        continue;
      }
      if (mot === "file" && nom && actif().genre === "racine") {
        const type = ligne.split(/\s+/)[3];
        if (type && identifiantCode.test(nom)) {
          files.set(nom, type);
          ouvrir("file");
          actif().typeMessage = type;
          actif().clauses = new Set();
        }
        continue;
      }
      if (actif().genre === "file") {
        actif().clauses.add(mot);
        continue;
      }
      if (mot === "action") {
        const f = fonctionCode(ligne.replace(/^action /, "fonction "));
        ouvrir("action", f?.params);
        continue;
      }
      if (mot === "route") {
        actif().autorise = ligne.endsWith("en transaction");
        continue;
      }
      if (mot === "table" && nom) {
        table = { type: ligne.split(/\s+/)[3], liens: [] };
        tables.set(nom, table);
        continue;
      }
      if (mot === "index" && table && ligne.includes(" vers "))
        table.liens.push(nom);
      if (mot === "sinon" && actif().genre === "si") {
        actif().variables.clear();
        continue;
      }
      if (
        (mot === "si" && ligne.endsWith("alors")) ||
        mot === "tant" ||
        mot === "selon"
      ) {
        ouvrir(mot);
        continue;
      }
      if (mot === "pour") {
        const entree = /^pour chaque (\S+) dans (.+)$/.exec(ligne);
        const typ = entree
          ? typeDe(entree[2]).replace(/^liste\((.+)\)$/, "$1")
          : "";
        ouvrir("pour");
        if (entree) declarer(entree[1], typ, "élément", ln);
        continue;
      }
      const declaration =
        /^(soit|variable|entrée|étape)\s+([\p{L}_][\p{L}\p{N}_]*)(?:\s*:\s*([^=]+))?(?:\s*=\s*(.*))?$/u.exec(
          ligne,
        );
      if (declaration) {
        let type = declaration[3]?.trim() || typeDe(declaration[4] || "");
        if (
          !declaration[3] &&
          imports.has("json") &&
          /^json\.(decoder|decoderType|projeter)\s*\(/.test(
            declaration[4] || "",
          )
        ) {
          const cible =
            /,\s*"([\p{L}_][\p{L}\p{N}_.]*)"\s*\)\s*(?:#.*)?$/u.exec(
              brute,
            )?.[1];
          if (cible && structures.has(cible))
            type = "résultat(" + cible + ",texte)";
        }
        declarer(declaration[2], type, declaration[1], ln);
      }
    }
  }
  // Seules les signatures des outils de la bibliothèque sont chargées.
  for (const [nom, signature] of Object.entries(catalogue.appels)) {
    const ts = signature.split(" "),
      type = ts.pop();
    if (nom.startsWith("fichiers.") || nom === "environnement")
      ts.unshift("texte");
    if (nom.includes(".")) modules.add(nom.split(".")[0]);
    fonction(
      nom,
      ts.map((type, i) => ({ nom: nomsArguments[nom]?.[i] || "", type })),
      type,
      "outil",
    );
  }
  for (const [op, [protocoles, params, type, aide]] of Object.entries(
    catalogue.reseau,
  )) {
    fonction(
      "réseau." + op,
      argumentsCode("adresse:texte" + (params ? ", " + params : "")),
      type,
      "réseau",
      0,
      aide,
    );
  }
  fonction(
    "taches.appliquer",
    argumentsCode("elements:liste(T), operation:fonction(T, U), nombre:entier"),
    "liste(U)",
    "outil",
  );
  fonction(
    "fichiers.lire_csv",
    argumentsCode("nom:texte, structure:type"),
    "liste(T)",
    "outil",
  );
  for (const [nom, texte] of Object.entries(catalogue.structures)) {
    struct("ia." + nom, argumentsCode(texte.split(" ").join(",")));
  }
  for (const [mod, signatures] of Object.entries(catalogue.modules)) {
    modules.add(mod);
    for (const s of signatures) {
      const f = fonctionCode(s);
      if (f) fonction(mod + "." + f.nom, f.params, f.type);
    }
  }
  for (const [n, p, t] of [
    ["json.encoder", "valeur:T", "texte"],
    ["json.encoderType", "valeur:T", "texte"],
    ["json.decoder", "document:texte, type:texte", "résultat"],
    ["json.decoderType", "document:texte, type:texte", "résultat"],
    ["json.projeter", "document:texte, type:texte", "résultat"],
    ["taille", "elements:collection", "entier"],
    ["valeur", "choix:option(T)", "T"],
    ["fourni", "choix:option(T)", "booléen"],
    ["valide", "choix:option(T)", "booléen"],
    ["présent", "valeur:T", "option(T)"],
    ["ou_sinon", "choix:option(T), repli:T", "T"],
    ["intervalle", "debut:entier, fin:entier", "liste(entier)"],
    ["somme", "valeurs:liste(T)", "T"],
    ["trier", "valeurs:liste(T)", "liste(T)"],
  ])
    fonction(n, argumentsCode(p), t, "outil");
  lire(avant, false);
  for (const source of fichiers.slice(0, 8))
    if (typeof source === "string" && source.length <= 65536)
      lire(source, true);
  return {
    fonctions,
    structures,
    droits: piles.find((p) => p.droits)?.droits,
    acces: catalogue.acces,
    reseau: catalogue.reseau,
    modules,
    imports,
    variables: variables(),
    files, typeMessage: actif().typeMessage, clauses: actif().clauses,
    tables,
    unites,
    champs,
    typeDe,
    regle,
    bloc: actif().genre,
    transaction: piles.some((p) => p.autorise),
    action: piles.some((p) => p.genre === "action"),
    structure: dansStructure,
  };
}

function recepteurCode(texte) {
  let profondeur = 0;
  for (let i = texte.length - 1; i >= 0; i--) {
    const c = texte[i];
    if (c === ")" || c === "]") {
      profondeur++;
      continue;
    }
    if (c === "(" || c === "[") {
      if (!profondeur) return texte.slice(i + 1);
      profondeur--;
      continue;
    }
    if (!profondeur && !/[\p{L}\p{N}\p{M}_.$]/u.test(c))
      return texte.slice(i + 1);
  }
  return texte;
}
function dernierAppelCode(s) {
  let niv = 0;
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] === ")") niv++;
    if (s[i] === "(") {
      if (niv) {
        niv--;
        continue;
      }
      const nom = s
        .slice(0, i)
        .trimEnd()
        .match(/[\p{L}_][\p{L}\p{M}\p{N}_.]*$/u)?.[0];
      if (!nom) return;
      const args = decouperCode(s.slice(i + 1));
      return { nom, args };
    }
  }
}
function derniereListe(ctx, numerique = false) {
  return [...ctx.variables.values()]
    .reverse()
    .find((v) =>
      numerique
        ? ["liste(entier)", "liste(décimal)"].includes(v.type)
        : v.type.startsWith("liste("),
    );
}
function structureEditee(ctx) {
  return [...ctx.structures]
    .reverse()
    .find(
      ([id, d]) =>
        !id.includes(".") &&
        !ctx.unites.has(id) &&
        !d.variante &&
        !d.lettres.length,
    )?.[0];
}
// Une opération sans permission ne prend pas de littéral. Pour les autres,
// un tableau vide signifie que le programme ne déclare aucune cible compatible.
function cibleExplicite(f, ctx) {
  if (f.nom.startsWith("réseau.")) {
    const op = f.nom.slice("réseau.".length);
    const protocoles = ctx.reseau[op][0].split(" ");
    return (ctx.droits?.get("connexion") || []).filter((uri) => {
      const protocole = uri.split(":")[0];
      if (!protocoles.includes(protocole)) return false;
      if (!/[{}]/u.test(uri)) return op !== "interroger";
      if (op !== "interroger") return false;
      const point = uri.indexOf("?");
      if (point < 0 || /[{}#]/.test(uri.slice(0, point))) return false;
      const noms = new Set();
      let nombre = 0;
      for (const param of uri.slice(point + 1).split("&")) {
        const pos = param.indexOf("="),
          nom = param.slice(0, pos),
          valeur = param.slice(pos + 1);
        if (pos < 1 || !/^[\w.~-]+$/.test(nom) || noms.has(nom)) return false;
        noms.add(nom);
        if (valeur === "{valeur}") nombre++;
        else if (/[{};]/.test(valeur)) return false;
      }
      return nombre > 0 && nombre <= 8;
    });
  }
  const droit = Object.hasOwn(ctx.acces, f.nom) ? ctx.acces[f.nom] : null;
  if (droit) return ctx.droits?.get(droit) || [];
}
function offreCode(f, base, ctx, bout) {
  const nom = f.nom.slice(base.length),
    sig = signatureCode(f.nom, f.params, f.type);
  if (
    /^\s*\(/u.test(bout) ||
    (f.genre === "structure" && ctx.unites.has(f.nom) && bout.startsWith("."))
  ) {
    return {
      nom,
      genre: f.genre,
      signature: sig,
      modele: nom,
      aide: f.explication,
    };
  }
  const variables = new Map(ctx.variables);
  const cible = cibleExplicite(f, ctx);
  const litteral =
    cible?.length && !["arguments", "horloge", "hasard"].includes(f.nom);
  let params = f.params.map((p, i) =>
    i === 0 && litteral
      ? '"«' + cible[0] + '»"'
      : defautCode(p.type, p.nom, variables),
  );
  if (f.nom === "temps.lireDate" && params[0]?.includes("«"))
    params = ['"«2028-02-29»"'];
  if (f.nom === "temps.lireDuree" && params[0]?.includes("«"))
    params = ['"«2 h»"'];
  if (f.nom === "temps.ajouterJours" && params[1] === "«1»") params[1] = "«30»";
  if (
    f.nom === "json.decoder" ||
    f.nom === "json.decoderType" ||
    f.nom === "json.projeter"
  )
    params[1] = '"«' + (structureEditee(ctx) || "Type") + '»"';
  if (f.nom === "fichiers.lire_csv")
    params[1] = "«" + (structureEditee(ctx) || "Type") + "»";
  if (f.nom === "réseau.lot") {
    if (params[3] === "«1»") params[3] = "«2»";
    if (params[2] === "«messages»") params[2] = '["«Bonjour»"]';
  }
  if (
    f.nom === "réseau.interroger" &&
    params[1] === "«parametres»" &&
    cible?.length
  )
    params[1] =
      "[" +
      Array.from(
        { length: cible[0].split("{valeur}").length - 1 },
        (_, i) => '"«valeur' + (i + 1) + '»"',
      ).join(", ") +
      "]";
  if (f.nom === "ia.classer" && params[2] === "«1»") params[2] = "«60»";
  if (
    [
      "somme",
      "trier",
      "taille",
      "taches.appliquer",
      "series.appliquer",
      "series.filtrer",
    ].includes(f.nom)
  ) {
    const liste = derniereListe(ctx, f.nom === "somme");
    if (liste) {
      params[0] = liste.nom;
      if (
        ["series.appliquer", "series.filtrer", "taches.appliquer"].includes(
          f.nom,
        )
      ) {
        const type = liste.type.slice(6, -1);
        const op = [...ctx.fonctions.values()]
          .reverse()
          .find(
            (g) =>
              g.ligne &&
              !g.nom.includes(".") &&
              g.genre === "fonction" &&
              g.params.length === 1 &&
              g.params[0].type === type &&
              (f.nom !== "series.filtrer" || g.type === "booléen"),
          );
        if (op) params[1] = op.nom;
        if (f.nom === "taches.appliquer" && params[2] === "«1»")
          params[2] = "«2»";
      }
    }
  }
  if (f.nom === "intervalle") params = ["«0»", "«5»"];
  if (f.genre === "structure" && !ctx.unites.has(f.nom) && params.length < 8)
    params = params.map((v, i) => f.params[i].nom + ": " + v);
  const modele =
    nom + "(" + (params.length > 8 ? "«arguments»" : params.join(", ")) + ")";
  return { nom, genre: f.genre, signature: sig, modele, aide: f.explication };
}

// Les propositions décrivent un remplacement, jamais une exécution. Le
// curseur et les plages utilisent les mêmes offsets UTF-16 que le textarea.
export function proposerCode({
  source,
  position,
  autres = [],
  avant = "",
  regle = false,
  manuel = false,
  court = false,
  catalogue,
  cache,
}) {
  const vide = (raison = "") => ({ liste: [], raison });
  if (
    typeof source !== "string" ||
    position < 0 ||
    position > source.length ||
    source.length > 65536
  )
    return vide("Ce document dépasse la limite de l’aide.");
  const borne = source.lastIndexOf("\n", position - 1) + 1,
    finLigne = source.indexOf("\n", position);
  const ligne = source.slice(borne, position),
    apres = source.slice(position, finLigne < 0 ? source.length : finLigne);
  if (ligne.length > 2048) return vide("La ligne est trop longue pour l’aide.");
  const lu = sansChaine(ligne);
  if (lu.bloque)
    return vide("Aucune suggestion dans un texte ou un commentaire.");
  // Dans une instruction composée, remplacer aussi le premier mot déjà
  // saisi. Conserver l’indentation et ne jamais doubler « pour » ou « écouter ».
  const compose = ligne.match(
    /^\s*((?:pour|écouter|ecouter|base|ordre|conserver|à|route) [\p{L}\p{M}]+)$/iu,
  )?.[1];
  const partiel = compose || ligne.match(nomFin)?.[0] || "";
  if (/^\d/.test(partiel) || partiel.length > 80) return vide();
  const avantMot = lu.texte.slice(0, lu.texte.length - partiel.length);
  const membre = avantMot.endsWith(".");
  const indiceAppel =
    !manuel && !membre && !partiel && /[,(]\s*$/.test(avantMot);
  if (!manuel && !membre && !indiceAppel && !partiel) return vide();
  const debut = position - partiel.length,
    fin = position + (apres.match(/^[\p{L}\p{M}\p{N}_]*/u)?.[0] || "").length;
  const bout = source.slice(fin, fin + 128).split("\n")[0];
  const deja = source.slice(debut, fin);
  const prefixe = avant + source.slice(0, borne);
  // Ne jamais proposer des variables d’une portée tronquée.
  if (
    prefixe.length > 65536 ||
    prefixe.split("\n", 1502).length > 1501 ||
    autres.length > 8 ||
    autres.some(
      (f) =>
        typeof f !== "string" ||
        f.length > 65536 ||
        f.split("\n", 1501).length > 1500,
    )
  )
    return vide("Le projet dépasse la limite de l’aide locale.");
  if (!Number.isInteger(position)) return vide();
  const ctx =
    cache &&
    cache.prefixe === prefixe &&
    cache.regle === regle &&
    cache.autres?.length === autres.length &&
    autres.every((s, i) => s === cache.autres[i])
      ? cache.ctx
      : contexteCode(prefixe, autres, catalogue, regle);
  if (cache) Object.assign(cache, { prefixe, regle, autres: [...autres], ctx });
  const cle = normaliserCode(partiel),
    choix = new Map();
  const decalage = ligne.match(/^\s*/)[0].slice(0, 64);
  function ajouter(o, priorite = 10) {
    if (!o.nom || o.nom.length > 120 || o.modele?.length > 2048) return;
    const n = normaliserCode(o.nom);
    let rang = 0;
    if (cle && !n.startsWith(cle)) {
      // Dès la première lettre, seules les correspondances en début de mot sont utiles.
      if (cle.length < 2) return;
      if (n.includes(cle)) rang = 20;
      else if (cle.length >= 3 && cle.length <= n.length) {
        let j = 0;
        for (const c of n) if (c === cle[j]) j++;
        if (j !== cle.length) return;
        rang = 35;
      } else return;
    }
    if (
      !manuel &&
      deja === partiel &&
      o.nom === deja &&
      (!o.modele || o.nom === o.modele)
    )
      return;
    const remplacer =
      !o.modele ||
      (court && o.modele.includes("\n")) ||
      (bout.trim() && o.genre === "bloc")
        ? o.nom
        : o.modele;
    if (court && remplacer.includes("\n")) return;
    const item = {
      ...o,
      ...modeleCode(remplacer, decalage),
      rang:
        rang +
        priorite +
        (deja !== partiel && o.nom === deja ? -9 : cle && n === cle ? -5 : 0),
    };
    if (!choix.has(n) || choix.get(n).rang > item.rang) choix.set(n, item);
  }
  const mot = (nom, modele, aide, priorite = 10, genre = "mot clé") =>
    ajouter({ nom, modele, genre, aide }, priorite);
  const bloc = (nom, modele, aide, p) => mot(nom, modele, aide, p, "bloc");
  const texteAvant = avantMot.trim();
  const enTete = !texteAvant;
  const appel = dernierAppelCode(avantMot);
  const fn =
    appel &&
    (!appel.nom.includes(".") || ctx.imports.has(appel.nom.split(".")[0]))
      ? ctx.fonctions.get(appel.nom)
      : null;
  const typeAttendu =
    /(?:^|\s)(?:champ|soit|variable|entrée)\s+\S+\s*:\s*$/u.test(texteAvant) ||
    /\bfonction\s+.*(?:\):|\)\s+:|:)\s*$/u.test(texteAvant) ||
    /(?:liste|option|ensemble|dictionnaire)\(\s*$/u.test(texteAvant);
  const nomParam = appel?.args
    .at(-1)
    .match(/^([\p{L}_][\p{L}\p{N}_]*)\s*:/u)?.[1];
  const attendu = nomParam
    ? fn?.params.find((p) => p.nom === nomParam)
    : fn?.params[appel?.args.length - 1];
  const signature = fn ? signatureCode(fn.nom, fn.params, fn.type) : "";
  const indice = attendu ? fn.params.indexOf(attendu) + 1 : 0;
  const argument = indice
    ? "Argument " +
      indice +
      " sur " +
      fn.params.length +
      " · " +
      (attendu.nom ? attendu.nom + " : " : "") +
      attendu.type
    : "";
  if (indiceAppel) {
    // Une signature seule ne capture ni Entrée ni Tab.
    if (
      !indice ||
      partiel ||
      ctx.regle ||
      /^(fonction|action)\s/.test(texteAvant)
    )
      return vide();
    return {
      ...vide(),
      signature,
      argument: indice,
      indication: argument,
      seulementSignature: true,
    };
  }
  if (ctx.bloc === "file") {
    const type = ctx.typeMessage, clauses = ctx.clauses;
    const traitements = [...ctx.fonctions.values()].filter(f =>
      f.ligne && !f.nom.includes(".") && f.params.length === 1 &&
      f.params[0].type === type && ["texte","booléen"].includes(f.type));
    const groupes = ctx.champs(type).filter(c=>c.type==="texte" || c.type==="entier");
    if(/^ordre par$/u.test(texteAvant)){
      for(const c of groupes)
        mot(c.nom,c.nom,`Ordonner les messages de type ${type} par ${c.nom}.`,0,"champ");
    } else if (/^\s*livrer\s+"https:\/\/[^"]+"\s+$/u.test(ligne.slice(0, ligne.length-partiel.length))) {
      mot("dédupliquer","dédupliquer","Uniquement si le destinataire sait reconnaître la même clé de livraison.",0);
    } else if (enTete) {
      if(!clauses.has("conserver")) {
        bloc("conserver sur disque","conserver sur disque","Rendre la file persistante avant de définir ses options.",0);
      } else if(!clauses.has("à")){
        if(!clauses.has("limite"))bloc("limite","limite «10000» messages","Capacité de la file, de 1 à 100 000 messages.",3);
        if(!clauses.has("traiter"))bloc("traiter","traiter «4» en parallèle","De 1 à 8 traitements simultanés par hôte.",2);
        if(!clauses.has("réessayer"))bloc("réessayer","réessayer «3» fois","De 0 à 10 reprises. Un envoi incertain sans garantie attend une vérification.",2);
        if(!clauses.has("ordre") && groupes.length)bloc("ordre par",`ordre par «${groupes[0].nom}»`,"Traiter dans l’ordre les messages d’un même groupe.",1);
        if(!clauses.has("livrer"))bloc("livrer",'livrer "https://«127.0.0.1:9444»/«bulletins»"',"Déclarer l’adresse HTTPS exacte. Le destinataire doit accepter la clé de livraison.",2);
        for(const f of traitements)bloc("à chaque "+f.nom,`à chaque avis appeler ${f.nom}(avis)`,"Appliquer la fonction à un message de type "+type+".",0);
      } else mot("fin","fin","Terminer la file.",0);
    }
  } else if (ctx.bloc === "service" && enTete) {
    bloc(
      "écouter http",
      'écouter http "127.0.0.1:«9080»"',
      "Déclarer une écoute locale. Le lancement demandera une autorisation.",
      0,
    );
    bloc(
      "base sqlite",
      'base sqlite "«service.db»"',
      "Nom du fichier local ouvert par le service.",
      1,
    );
    bloc("écouter https",'écouter https "127.0.0.1:«9443»"',"Écouter localement en HTTPS avec un certificat. Le mode partagé exige deux identités vérifiées.",1);
    bloc("base postgres",'base postgres "«BASE_PRIVEE»"',"Nom de la variable d’environnement portant la connexion. Gardez les secrets hors du code.",2);
    for (const [protocole, type, port] of [
      ["tcp", "texte", 9082],
      ["udp", "octets", 9083],
    ]) {
      const f = [...ctx.fonctions.values()].find(
        (f) =>
          f.ligne &&
          !f.nom.includes(".") &&
          f.type === type &&
          f.params.length === 1 &&
          f.params[0].type === type,
      );
      if (f)
        bloc(
          "écouter " + protocole,
          `écouter ${protocole} "127.0.0.1:«${port}»" appeler «${f.nom}»`,
          "Utiliser la fonction " +
            f.nom +
            " pour les messages de type " +
            type +
            ".",
          0,
        );
    }
    mot("fin", "fin", "Terminer le service.", 1);
  } else if (ctx.bloc === "programme" && /^requiert$/u.test(texteAvant)) {
    for (const d of [
      "lecture",
      "écriture",
      "répertoire",
      "connexion",
      "horloge",
      "environnement",
      "arguments",
      "hasard",
    ]) {
      const literal = {
        lecture: "mesures.txt",
        écriture: "sortie.txt",
        répertoire: "donnees",
        connexion: "tcp://127.0.0.1:9082",
        environnement: "REGION",
      }[d];
      mot(
        d,
        literal ? d + ' "«' + literal + '»"' : d,
        "Déclaration à vérifier au lancement. Aucun accès n’est accordé par l’éditeur.",
        0,
        "permission",
      );
    }
  } else if (/^utiliser\s*$/u.test(texteAvant)) {
    for (const nom of ctx.modules)
      if (!ctx.imports.has(nom))
        mot(
          nom,
          nom,
          "Rendre les fonctions de " + nom + " disponibles dans ce fichier.",
          1,
          "module",
        );
  } else if (membre) {
    const objet = recepteurCode(avantMot.slice(0, -1));
    if (
      !ctx.imports.has(objet) &&
      ctx.modules.has(objet) &&
      !ctx.variables.has(objet)
    )
      return vide(
        "Ajoutez « utiliser " +
          objet +
          " » en tête de fichier pour accéder au module.",
      );
    const table = ctx.tables.get(objet);
    if (ctx.imports.has(objet)) {
      for (const f of ctx.fonctions.values())
        if (f.nom.startsWith(objet + ".")) {
          const cibles = cibleExplicite(f, ctx);
          if (cibles && !cibles.length) continue;
          if (f.nom === "fichiers.lire_csv" && !structureEditee(ctx)) continue;
          if (typeAttendu) {
            if (f.genre === "structure")
              mot(f.nom.slice(objet.length + 1), undefined, f.nom, 1, "type");
          } else
            ajouter(
              offreCode(f, objet + ".", ctx, bout),
              f.genre === "structure" ? 6 : 2,
            );
        }
      if (
        (objet === "réseau" || objet === "fichiers") &&
        choix.size === 0 &&
        !partiel
      )
        return vide(
          "Déclarez d’abord une permission compatible avec « requiert » dans le programme principal.",
        );
      for (const [nom, x] of ctx.structures)
        if (typeAttendu && x.variante && nom.startsWith(objet + "."))
          mot(nom.slice(objet.length + 1), undefined, nom, 1, "type");
    } else if (ctx.files.has(objet) && ctx.transaction) {
      const type = ctx.files.get(objet);
      const valeur = [...ctx.variables.values()].find(v=>v.type===type)?.nom;
      const argument = valeur ? `«${valeur}»` : type==="texte" ? '"«message»"' : "«message»";
      mot("envoyer",bout.trimStart().startsWith("(")?"envoyer":`envoyer(${argument})`,
        `Déposer un message de type ${type} dans la même transaction.`,0,"fonction");
    } else if (table && ctx.action) {
      for (const [nom, s, aide] of [
        ["lire", '"«R1»"', "Lire une ligne par clé."],
        ["compter", "", "Compter les lignes visibles."],
        ["apres", '"«R1»", 20', "Lire une page après cette clé."],
        ["lister", "«20», 0", "Limiter la lecture à une page."],
        [
          "chercher",
          '"«champ»", «valeur», 20, 0',
          "Chercher une valeur exacte.",
        ],
        [
          "entre",
          '"«champ»", «minimum», «maximum», 20, 0',
          "Sélectionner un intervalle inclusif.",
        ],
        ["creer", "«ligne»", "Enregistrer une nouvelle ligne."],
        ["modifier", "«ligne»", "Modifier la ligne désignée par sa clé."],
        ["supprimer", '"«code»"', "Retirer la ligne sélectionnée."],
      ]) {
        if (
          ["creer", "modifier", "supprimer"].includes(nom) &&
          !ctx.transaction
        )
          continue;
        mot(
          nom,
          bout.trimStart().startsWith("(") ? nom : nom + "(" + s + ")",
          aide,
          2,
          "table",
        );
      }
      const ch = ctx.champs(table.type),
        d = ch.find((c) => ["date", "option(date)"].includes(c.type)),
        m = ch.find((c) => ["décimal", "option(décimal)"].includes(c.type));
      if (d && m)
        mot(
          "filtrer",
          bout.trimStart().startsWith("(")
            ? "filtrer"
            : 'filtrer("' +
                d.nom +
                "," +
                m.nom +
                '", «debut», «finPeriode», «minimum», «maximum», option(date), "", 20, faux)',
          "Période et montant, par date puis par clé.",
          1,
          "table",
        );
      if (table.liens.length)
        mot(
          "joindre",
          bout.trimStart().startsWith("(")
            ? "joindre"
            : 'joindre("' + table.liens[0] + '", "", 20)',
          "Relation déclarée, même titulaire.",
          1,
          "table",
        );
    } else {
      const type = ctx.typeDe(objet);
      for (const c of ctx.champs(type))
        ajouter(
          {
            nom: c.nom,
            genre: "champ",
            signature: objet + "." + c.nom + " : " + c.type,
            aide: "Champ de " + type,
          },
          1,
        );
    }
  } else if (typeAttendu) {
    for (const n of ctx.regle
      ? [...premiersTypes, "choix"]
      : [...premiersTypes, "flottant", "octets"])
      mot(
        n,
        n,
        n === "date"
          ? "Un jour civil au format AAAA-MM-JJ."
          : n === "durée"
            ? "Un nombre entier avec une unité de temps."
            : "Type " + n + ".",
        1,
        "type",
      );
    for (const n of [
      "option",
      "liste",
      "dictionnaire",
      "ensemble",
      "résultat",
    ]) {
      if (ctx.regle && n !== "liste") continue;
      mot(
        n,
        bout.trimStart().startsWith("(")
          ? n
          : n +
              (n === "dictionnaire" || n === "résultat"
                ? "(«texte», «entier»)"
                : "(«entier»)"),
        "Préciser les types entre parenthèses.",
        3,
        "type",
      );
    }
    for (const n of ctx.structures.keys())
      if (!n.includes(".") || ctx.imports.has(n.split(".")[0]))
        mot(n, n, "Type déclaré dans le projet.", 0, "type");
  } else {
    if (
      fn?.genre === "structure" &&
      appel.args.at(-1).trim() === "" &&
      !ctx.unites.has(fn.nom)
    ) {
      const dejaDonnes = new Set(appel.args.map((p) => p.split(":")[0].trim()));
      for (const c of fn.params)
        if (!dejaDonnes.has(c.nom))
          ajouter(
            {
              nom: c.nom,
              genre: "champ",
              modele: c.nom + (/^\s*:/.test(bout) ? "" : ": "),
              signature: c.nom + " : " + c.type,
              aide: "Champ nommé de " + fn.nom,
            },
            0,
          );
    }
    const debutRegle =
      ctx.regle ||
      /^(règle|entrée|exiger|exemple|proposer|avec)\b/u.test(texteAvant);
    if (enTete) {
      if (ctx.bloc === "racine") {
        if (!debutRegle)
          bloc(
            "programme",
            'programme «exemple»\n  afficher "«Bonjour»"\nfin',
            "Écrire puis exécuter un premier programme.",
            0,
          );
        bloc(
          "règle",
          "règle «controle»\n  entrée «minutes» : entier\n  si «=2» > «60» alors vérifier\n  sinon conserver\nfin",
          "Tester une durée en minutes.",
          debutRegle ? 0 : 6,
        );
        mot("utiliser", "utiliser ", "Importer un module du projet.", 4);
        if (!debutRegle && prefixe.trim() === "")
          bloc(
            "calendrier",
            'utiliser temps\n\nprogramme calendrier\n  soit debut = valeur(temps.lireDate("«2028-01-30»"))\n  afficher temps.ajouterJours(debut, «30»)\nfin',
            "Avancer de trente jours sur le calendrier.",
            5,
          );
        if (!debutRegle) {
          if (prefixe.trim() === "") {
            bloc(
              "service",
              'action lire() : texte requiert public\n  route GET "/«signal»"\n  retourner "«Station en service»"\nfin\n\nservice radio\n  écouter http "127.0.0.1:«9080»"\n  base sqlite "radio.db"\nfin',
              "Déclarer un serveur HTTP local. Le navigateur vérifie les droits sans ouvrir de port.",
              7,
            );
            bloc(
              "prévision",
              'utiliser ia\n\nprogramme station\n  soit jours = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, «25»]\n  soit serie = ia.Serie("velos", jours)\n  soit estimation = ia.prevoir(serie, «1»)\n  afficher estimation.valeur\nfin',
              "Estimer les locations du lendemain à partir d’une série de jours.",
              7,
            );
            bloc(
              "parallèle",
              "utiliser taches\nfonction carre(n : entier) : entier = n * n\nprogramme calcul\n  soit valeurs = taches.appliquer([«1, 2, 3, 4»], carre, «2»)\n  afficher somme(valeurs)\nfin",
              "Appliquer une fonction à plusieurs valeurs, puis additionner les résultats.",
              7,
            );
          }
          if (prefixe.trim() !== "")
            bloc(
              "service",
              'service «station»\n  écouter http "127.0.0.1:«9080»"\n  base sqlite "«station.db»"\nfin',
              "Décrire les entrées d’un serveur local.",
              4,
            );
          bloc(
            "structure",
            "structure «Point»\n  champ «x» : «entier»\nfin",
            "Réunir les champs d’un même objet.",
            3,
          );
          bloc(
            "fonction",
            "fonction «doubler»(«x» : entier) : entier\n  retourner «=2» * «2»\nfin",
            "Déclarer un calcul réutilisable.",
            4,
          );
          bloc(
            "test",
            'test "«Une vérification»"\n  vérifier «vrai»\nfin',
            "Vérifier un résultat attendu.",
            6,
          );
          // Une table doit s’appuyer sur une structure et sur un champ texte.
          // Rechercher de préférence la dernière structure locale qui en contient un.
          const choixStructure = [...ctx.structures]
            .reverse()
            .find(
              ([id, v]) =>
                !id.includes(".") &&
                !v.variante &&
                !v.lettres.length &&
                !ctx.unites.has(id) &&
                v.params.some((p) => p.type === "texte" && p.nom),
            );
          const [typeTable, declaration] = choixStructure ?? ["Station", null];
          const cleTable =
            declaration?.params.find(
              (p) => p.nom === "code" && p.type === "texte",
            )?.nom ??
            declaration?.params.find((p) => p.type === "texte" && p.nom)?.nom ??
            "code";
          const nomTable =
            typeTable[0].toLowerCase() + typeTable.slice(1) + "s";
          const derniereTable = [...ctx.tables.keys()].at(-1);
          const traitement=[...ctx.fonctions.values()].reverse().find(f=>f.ligne && !f.nom.includes(".") &&
            f.params.length===1 && ["texte","booléen"].includes(f.type) &&
            (f.params[0].type==="texte"||ctx.structures.has(f.params[0].type)));
          bloc("file",(traitement?"":"fonction preparer(avis : texte) : texte = avis\n")+
            `file «messages» de ${traitement?.params[0].type||"texte"}\n  conserver sur disque\n  à chaque avis appeler ${traitement?.nom||"preparer"}(avis)\nfin`,
            "Préparer les messages après la validation de la transaction.",6);
          bloc(
            "table",
            (declaration
              ? ""
              : "structure Station\n  champ code : texte\nfin\n") +
              `table «${nomTable}» de «${typeTable}» privée\n  clé «${cleTable}»\nfin`,
            "Stocker des lignes de type " +
              typeTable +
              " par titulaire et par clé.",
            9,
          );
          bloc(
            "action",
            derniereTable
              ? `action «total»() : entier requiert «gestion»\n  route GET "/total"\n  retourner «${derniereTable}».compter()\nfin`
              : 'action «etat»() : texte requiert «gestion»\n  route GET "/etat"\n  retourner "«Prêt»"\nfin',
            "Définir une lecture protégée dans un service.",
            9,
          );
          bloc("type", "type «Grammes» = «entier»", "Nommer une unité.", 5);
          bloc(
            "variante",
            "variante «Etat» = «Ouvert» ou «Ferme»",
            "Énumérer les résultats possibles.",
            6,
          );
          bloc(
            "module",
            "module «geometrie»\n  fonction «aire»(a : entier, b : entier) : entier = a * b\nfin",
            "Partager des définitions entre fichiers.",
            7,
          );
        }
      }
      if (ctx.structure)
        bloc(
          "champ",
          "champ «code» : «texte»",
          "Donner un nom et un type au champ.",
          0,
        );
      if (debutRegle) {
        const entree = [...ctx.variables.values()]
          .reverse()
          .find(
            (v) =>
              v.genre === "entrée" &&
              ["entier", "décimal", "durée"].includes(v.type),
          );
        const entreeNom = entree?.nom ?? "minutes";
        const limite =
          entree?.type === "décimal"
            ? "60.00"
            : entree?.type === "durée"
              ? "1 h"
              : "60";
        const zero =
          entree?.type === "décimal"
            ? "0.00"
            : entree?.type === "durée"
              ? "0 s"
              : "0";
        bloc(
          "entrée",
          "entrée «minutes» : «entier»",
          "Déclarer une donnée.",
          1,
        );
        bloc(
          "si",
          `si «${entreeNom}» > «${limite}» alors vérifier`,
          "Tester une condition avant la décision.",
          2,
        );
        bloc(
          "sinon",
          "sinon «conserver»",
          "Décision quand les conditions précédentes échouent.",
          3,
        );
        bloc(
          "exiger",
          `exiger «${entreeNom}» >= ${zero} sinon erreur VALEUR "«Valeur négative.»"`,
          "Refuser une donnée invalide.",
          3,
        );
        bloc(
          "exemple",
          `exemple "«Une limite»"\n  avec «${entreeNom}» = «${limite}»\n  alors conserver\nfin`,
          "Documenter une situation vérifiable.",
          6,
        );
      } else {
        if (ctx.bloc === "programme")
          mot(
            "requiert",
            "requiert ",
            "Déclarer les besoins du programme avant ses instructions.",
            4,
          );
        if (ctx.bloc === "action"){
          bloc("route POST",'route POST "/«releves»" en transaction',"Enregistrer le reçu et les écritures ensemble. Rôle privé et clé de demande requis.",3);
          bloc(
            "route",
            'route GET "/«etat»"',
            "Associer un chemin HTTP à une lecture.",
            2,
          );
        }
        mot(
          "afficher",
          bout.trim() ? "afficher" : "afficher ",
          "Montrer une valeur dans le résultat.",
          ctx.bloc === "programme" ? 0 : 5,
        );
        bloc(
          "si",
          "si «vrai» alors\n  afficher «1»\nfin",
          "Écrire une condition et fermer son bloc.",
          3,
        );
        bloc(
          "si sinon",
          "si «vrai» alors\n  afficher «1»\nsinon\n  afficher «0»\nfin",
          "Prévoir les deux réponses possibles.",
          6,
        );
        bloc(
          "pour chaque",
          `pour chaque «element» dans «${derniereListe(ctx)?.nom || "[1, 2, 3]"}»\n  afficher «=1»\nfin`,
          "Parcourir une collection.",
          4,
        );
        bloc(
          "variable",
          "variable «total» = «0»",
          "Créer une valeur modifiable.",
          4,
        );
        if (ctx.bloc === "si")
          mot("sinon", "sinon", "Prévoir le cas contraire.");
        if (["fonction", "action", "si", "pour"].includes(ctx.bloc))
          mot(
            "retourner",
            "retourner ",
            "Renvoyer le résultat de la fonction.",
            1,
          );
      }
      bloc("soit", "soit «nombre» = «1»", "Nommer une valeur.", 3);
      mot("fin", "fin", "Fermer le bloc courant.", 5);
    }
    if (!enTete || cle) {
      if (debutRegle || /(\balors|\bsinon)$/u.test(texteAvant)) {
        mot(
          "proposer",
          'proposer "«À examiner»"',
          "Décrire la proposition de la règle.",
          2,
        );
        mot("conserver", "conserver", "Laisser le dossier tel quel.", 2);
        mot("requiert", "requiert ", "Nommer le droit exigé.", 6);
      }
      if (!enTete)
        for (const n of [
          "alors",
          "et",
          "ou",
          "non",
          "vrai",
          "faux",
          "dans",
          "devient",
        ])
          mot(n, n, "Mot du langage.", 12);
    }
    mot(
      "vérifier",
      debutRegle ? "vérifier" : "vérifier ",
      "Contrôler la condition.",
      4,
    );
    for (const v of ctx.variables.values())
      ajouter(
        {
          nom: v.nom,
          genre: v.genre,
          signature: v.nom + (v.type ? " : " + v.type : ""),
          aide: v.ligne
            ? "Déclaration à la ligne " + v.ligne + "."
            : "Paramètre du bloc courant.",
        },
        v.type && v.type === attendu?.type ? -3 : enTete ? 7 : 1,
      );
    for (const n of ctx.imports)
      mot(
        n,
        n + ".",
        "Afficher les membres du module.",
        enTete ? 9 : 3,
        "module",
      );
    if(ctx.transaction) {
      for(const [n,type] of ctx.files)
        mot(n,n+".","Déposer un message de type "+type+" dans la file.",2,"file");
      for(const [n,args,aide] of [
        ["identifiant","","Référence du dépôt. Elle reste la même pour une relecture."],
        ["version_droits","","Révision à associer à un accord et à vérifier avant de l’utiliser."],
        ["habilite", '«compte()», "«gestion»"', "Vérifier le rôle actuel d’un compte avant l’écriture."],
      ])mot(n,bout.trimStart().startsWith("(")?n:`${n}(${args})`,aide,2,"fonction");
    }
    if(ctx.action)mot("compte",bout.trimStart().startsWith("(")?"compte":"compte()","Nom du titulaire actuel.",3,"fonction");
    if (ctx.action)
      for (const n of ctx.tables.keys())
        mot(n, n + ".", "Afficher les opérations autorisées.", 2, "table");
    for (const f of ctx.fonctions.values()) {
      if (
        f.nom.includes(".") ||
        (debutRegle && (f.genre === "outil" || f.genre === "structure"))
      )
        continue;
      if (Object.hasOwn(ctx.acces, f.nom) && !ctx.droits?.has(ctx.acces[f.nom]))
        continue;
      if (!enTete || cle)
        ajouter(offreCode(f, "", ctx, bout), f.ligne ? 3 : 10);
    }
    if (debutRegle && !enTete)
      for (const [nom, a] of [
        ["jours_entre", "«debut», «finPeriode»"],
        ["ajouter_jours", "«jour», «30»"],
        ["taille", "«texte»"],
        ["essayer", "«calcul», «repli»"],
      ])
        mot(nom, nom + "(" + a + ")", "Calcul de règle.", 7, "fonction");
  }
  const liste = [...choix.values()]
    .sort((a, b) => a.rang - b.rang || a.nom.localeCompare(b.nom, "fr"))
    .slice(0, 32);
  return {
    debut,
    fin,
    liste,
    partiel,
    signature,
    argument: indice,
    indication: argument,
    raison: liste.length ? "" : "Aucune suggestion à cet endroit.",
  };
}
