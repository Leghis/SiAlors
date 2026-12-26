// Ce pilote, le dictionnaire et le Worker sont assemblés dans un seul HTML.
// Les fichiers choisis restent en mémoire. Aucun chemin système n’est transmis.
const champLocal = (id) => document.getElementById(id);
const codeLocal = champLocal("code-r2"),
  projetsLocaux = champLocal("projet-local");
const exemplesLocaux = new Map(modelesLocaux.map((x) => [x.nom, x]));
const espacesLocaux = [];
let projetLocal,
  fichierLocal,
  calculLocal,
  delaiLocal,
  idLocal = 0;
const editeurLocal = editeurSiAlors(codeLocal, {
  barre: champLocal("aide-locale"),
  autres: () =>
    [...projetLocal.fichiers]
      .filter(([nom]) => nom !== fichierLocal)
      .map(([, src]) => src),
  regle: () => /^\s*règle\s/m.test(codeLocal.value),
});
function positionLocale() {
  const ligne = codeLocal.value.slice(0, codeLocal.selectionStart).split("\n");
  champLocal("position-locale").textContent =
    "L " + ligne.length + " · Col " + (Array.from(ligne.at(-1)).length + 1);
}
function terminerLocal(force = false) {
  idLocal++;
  clearTimeout(delaiLocal);
  if (force) {
    calculLocal?.terminate();
    calculLocal = null;
  }
  champLocal("run-r2").disabled = champLocal("verifier-local").disabled = false;
  champLocal("stop-local").hidden = true;
}
function retourLocal(bilan, detail = "", sortie = "", image = null) {
  champLocal("bilan-local").textContent = bilan;
  champLocal("detail-local").textContent = detail;
  const texte = champLocal("texte-local"),
    vue = champLocal("dessin-local");
  texte.textContent = sortie;
  texte.hidden = !sortie;
  vue.replaceChildren();
  vue.hidden = !image;
  if (image) vue.append(image);
  champLocal("erreur-locale").hidden = true;
}
function activerFichier(nom) {
  fichierLocal = nom;
  codeLocal.value = projetLocal.fichiers.get(nom);
  champLocal("nom-local").textContent = nom + ".sialors";
  codeLocal.scrollTop = codeLocal.scrollLeft = 0;
  codeLocal.setSelectionRange(0, 0);
  editeurLocal.colorer();
  positionLocale();
  const liste = champLocal("fichiers-locaux");
  liste.replaceChildren();
  for (const n of projetLocal.fichiers.keys()) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = n + ".sialors";
    b.setAttribute("aria-pressed", String(n === nom));
    b.onclick = () => {
      activerFichier(n);
      codeLocal.focus();
    };
    liste.append(b);
  }
  liste.hidden = projetLocal.fichiers.size === 1;
}
function choisirLocal(i) {
  terminerLocal(true);
  projetsLocaux.selectedIndex = i;
  projetLocal = espacesLocaux[i];
  activerFichier(projetLocal.entree);
  const ex = exemplesLocaux.get(projetLocal.exemple);
  champLocal("conseil-local").textContent = ex
    ? ex.detail + " " + ex.consigne
    : "Chaque programme possède son propre brouillon. Choisissez Vérifier avant d’exécuter un fichier importé.";
  retourLocal(
    "Prêt à vérifier",
    projetLocal.fichiers.size > 1
      ? "Point d’entrée · " + projetLocal.entree + ".sialors"
      : "Aucune exécution automatique.",
  );
}
function ajouterLocal(titre, entree, fichiers, exemple) {
  projetsLocaux.add(new Option(titre, String(espacesLocaux.length)));
  espacesLocaux.push({ entree, fichiers, exemple });
  return espacesLocaux.length - 1;
}
ajouterLocal(
  "Premier programme",
  "principal",
  new Map([["principal", departLocal]]),
);
for (const m of modelesLocaux)
  ajouterLocal(m.titre, m.nom, new Map([[m.nom, m.source]]), m.nom);
choisirLocal(0);
projetsLocaux.onchange = () => choisirLocal(projetsLocaux.selectedIndex);
champLocal("nouveau-local").onclick = () => {
  const id = espacesLocaux.length - modelesLocaux.length;
  choisirLocal(
    ajouterLocal("Brouillon " + id, "principal", new Map([["principal", ""]])),
  );
  codeLocal.focus();
};
codeLocal.addEventListener("input", () => {
  terminerLocal(!champLocal("stop-local").hidden);
  projetLocal.fichiers.set(fichierLocal, codeLocal.value);
  editeurLocal.colorer();
  positionLocale();
  retourLocal("Code modifié", "Lancez le calcul pour actualiser le résultat.");
});
codeLocal.addEventListener("keyup", positionLocale);
codeLocal.addEventListener("pointerup", positionLocale);
codeLocal.addEventListener("select", positionLocale);
function lancerLocal(verifier) {
  terminerLocal(!champLocal("stop-local").hidden);
  const id = idLocal,
    programme = projetLocal.fichiers.get(projetLocal.entree);
  if (!programme.trim()) {
    retourLocal("Écrivez un programme ou ouvrez un fichier.");
    return;
  }
  const autres = Object.fromEntries(
    [...projetLocal.fichiers].filter(([n]) => n !== projetLocal.entree),
  );
  retourLocal(verifier ? "Vérification…" : "Calcul en cours…");
  champLocal("run-r2").disabled = champLocal("verifier-local").disabled = true;
  champLocal("stop-local").hidden = false;
  function echouer(message) {
    if (id === idLocal) {
      terminerLocal(true);
      retourLocal("Exécution interrompue", message);
    }
  }
  try {
    calculLocal ??= new Worker("/calcul.mjs");
    calculLocal.onerror = () => echouer("Le moteur local n’a pas démarré.");
    calculLocal.onmessage = ({ data }) => {
      if (data.id !== id || id !== idLocal) return;
      terminerLocal();
      const r = data.resultat;
      if (r?.erreur || !r) {
        retourLocal("À corriger", r?.erreur || "Aucune réponse du moteur.");
        const nom = r?.fichier?.replace(/\.sialors$/, "") || projetLocal.entree;
        const origine = projetLocal.fichiers.has(nom)
          ? nom
          : projetLocal.entree;
        const ligne = Number(r?.ligne || r?.erreur?.match(/ligne (\d+)/)?.[1]);
        if (
          ligne >= 1 &&
          ligne <= projetLocal.fichiers.get(origine).split("\n").length
        ) {
          const lien = champLocal("erreur-locale");
          lien.hidden = false;
          lien.textContent = origine + ".sialors · ligne " + ligne;
          lien.onclick = () => {
            activerFichier(origine);
            const lignes = codeLocal.value.split("\n"),
              debut = lignes
                .slice(0, ligne - 1)
                .reduce((n, s) => n + s.length + 1, 0);
            codeLocal.focus();
            codeLocal.setSelectionRange(
              debut,
              debut + lignes[ligne - 1].length,
            );
            editeurLocal.colorer(ligne);
            codeLocal.scrollTop = Math.max(
              0,
              (editeurLocal.miroir.children[ligne - 1]?.offsetTop || 0) -
                codeLocal.clientHeight / 2,
            );
          };
        }
        return;
      }
      if (r.limite) {
        retourLocal("Code valide", r.limite);
        return;
      }
      const texte = verifier ? (r.droits || []).join("\n") : r.sortie || "";
      const dessin = projetLocal.exemple
        ? dessinerLocal(projetLocal.exemple, texte)
        : null;
      retourLocal(
        dessin?.titre || (verifier ? "Code valide" : "Exécution terminée"),
        dessin?.precision ||
          (verifier
            ? texte
              ? "Droits demandés, aucun accord donné."
              : "Aucun droit système demandé."
            : "Calcul effectué sur cet appareil."),
        texte,
        dessin?.svg,
      );
    };
    delaiLocal = setTimeout(
      () => echouer("Délai dépassé. Vérifiez les boucles."),
      12000,
    );
    calculLocal.postMessage({ id, programme, modules: autres, verifier });
  } catch {
    echouer("Impossible de charger le moteur dans ce navigateur.");
  }
}
champLocal("verifier-local").onclick = () => lancerLocal(true);
champLocal("run-r2").onclick = () => lancerLocal(false);
champLocal("stop-local").onclick = () => {
  terminerLocal(true);
  retourLocal("Calcul arrêté");
};
const choixFichiers = champLocal("ouvrir-local");
champLocal("choisir-local").onclick = () => choixFichiers.click();
choixFichiers.onchange = async () => {
  const liste = [...choixFichiers.files];
  choixFichiers.value = "";
  if (!liste.length) return;
  terminerLocal(true);
  const id = idLocal;
  try {
    const sources = new Map();
    if (liste.length > 9 || liste.reduce((n, f) => n + f.size, 0) > 262144)
      throw Error(
        "Sélectionnez un programme et au plus huit modules, 256 Kio au total.",
      );
    for (const f of liste) {
      const nom = f.name.replace(/\.sialors$/, "");
      if (
        !f.name.endsWith(".sialors") ||
        !nom ||
        nom.length > 128 ||
        /[\x00-\x1f/\\]/.test(nom) ||
        f.size > 32768
      )
        throw Error("Choisissez des fichiers .sialors de 32 Kio au plus.");
      if (sources.has(nom)) throw Error("Deux fichiers portent le même nom.");
      let contenu;
      try {
        contenu = new TextDecoder("utf-8", { fatal: true }).decode(
          await f.arrayBuffer(),
        );
      } catch {
        throw Error("Lecture impossible. Enregistrez le fichier en UTF-8.");
      }
      if (contenu.includes("\0"))
        throw Error("Un fichier doit contenir du texte.");
      sources.set(nom, contenu.replace(/\r\n?/g, "\n"));
    }
    if (id !== idLocal) return;
    const entree = sources.has("principal")
      ? "principal"
      : sources.keys().next().value;
    if (sources.size > 1 && !sources.has("principal"))
      throw Error("Sélectionnez aussi principal.sialors.");
    choisirLocal(
      ajouterLocal(
        "Import " +
          (espacesLocaux.length - modelesLocaux.length) +
          " · " +
          entree,
        entree,
        sources,
      ),
    );
  } catch (e) {
    if (id === idLocal) retourLocal("Ouverture refusée", e.message);
  }
};
function telechargerLocal() {
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(
    new Blob([codeLocal.value], { type: "text/plain;charset=utf-8" }),
  );
  lien.download = fichierLocal + ".sialors";
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 5000);
}
champLocal("sauver-local").onclick = telechargerLocal;
document.addEventListener("keydown", (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.isComposing || e.altKey) return;
  if (e.key === "Enter") {
    e.preventDefault();
    lancerLocal(false);
  }
  if (e.key.toLowerCase() === "s") {
    e.preventDefault();
    telechargerLocal();
  }
});
