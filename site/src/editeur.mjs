import { exercices, bonjour, libre } from "./cours08.mjs";
const $ = (id) => document.getElementById(id + "08"),
  code = $("source"),
  options = [...document.querySelectorAll("[data-prog]")],
  memoire = new Map();
// Rejouer le programme choisi dans Comparer. L’adresse ne contient qu’un
// identifiant et un choix parmi deux valeurs. Le code vient du catalogue local.
const parametres = new URLSearchParams(location.search);
let comparaison;
if (parametres.has("modele")) {
  const { exemples, exemple, noms } = await import("./langages.mjs");
  const i = exemples.findIndex((ex) => ex.id === parametres.get("modele"));
  if (i >= 0) {
    const cas = exemples[i],
      choix = parametres.get("choix") === "0" ? 0 : 1;
    const programme = exemple("sialors", i, choix);
    const langue = parametres.get("langage");
    const retour = new URLSearchParams({
      exemple: cas.id,
      choix,
      langage:
        Object.hasOwn(noms, langue) && langue !== "sialors" ? langue : "python",
    });
    const lien = document.querySelector(".barre-outil a");
    lien.href = "/comparer?" + retour;
    lien.textContent = "← Comparer";
    comparaison = {
      nom: cas.nom + " · " + cas.valeurs[choix] + " " + cas.unite,
      titre: cas.question,
      fichier: cas.id,
      objectif:
        "Exécutez le programme. À la ligne " +
        (i === 2 ? 3 : 2) +
        ", remplacez " +
        cas.valeurs[choix] +
        " par " +
        cas.valeurs[1 - choix] +
        " et relancez. Qu’affiche-t-il cette fois ?",
      indice: cas.explications[choix],
      source: programme.code,
      variante: exemple("sialors", i, 1 - choix).code,
      explication: cas.explications[1 - choix],
    };
    $("modele").add(new Option(comparaison.nom, "-3"));
  }
}
const sujet = (i) =>
  i === -3 ? comparaison : i === -2 ? libre : i === -1 ? bonjour : exercices[i];
let num = 0,
  worker,
  timer,
  tour = 0,
  ligne,
  faits = new Set();
try {
  const lut = JSON.parse(localStorage.getItem("sialors.programmes.08"));
  if (Array.isArray(lut))
    faits = new Set(lut.filter((n) => Number.isInteger(n) && n >= 1 && n <= 4));
} catch {}
function progression() {
  $("suivi").textContent = faits.size + " / 4 exercices réussis";
  options.forEach((o, i) => {
    o.textContent = exercices[i].nom + (faits.has(i) ? " · réussi" : "");
  });
}
function arreter() {
  tour++;
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
  $("lancer").disabled = false;
  $("lancer").firstChild.textContent = "Exécuter ";
}
function etat(titre, info, nature) {
  $("reponse").textContent = titre;
  $("etat").textContent = info;
  const ticket = $("etat").parentElement;
  ticket.dataset.etat = nature;
  ticket.classList.toggle("long08", titre.length > 22 || titre.includes("\n"));
  $("suite").hidden = true;
  $("erreur").hidden = true;
}
function changement() {
  arreter();
  memoire.set(num, code.value);
  if (num <= 0) {
    const x = sujet(num);
    const exemple =
      num === 0
        ? /programme panier\b/.test(code.value) &&
          code.value.includes("intervalle(") &&
          code.value.includes("monnaie(")
        : num === -3
          ? code.value.startsWith("programme " + x.fichier)
          : num === -1 && code.value.startsWith("programme accueil");
    const fiche = exemple ? x : libre;
    $("position").textContent = exemple ? "Exemple libre" : "À vous de créer";
    $("titre").textContent = fiche.titre;
    $("consigne").textContent = fiche.objectif;
    $("aide").querySelector("p").textContent = fiche.indice;
    $("modifier").hidden = !exemple || num !== 0;
  }
  if (num === 0 && !$("modifier").hidden) {
    const match = /intervalle\(0,\s*(\d+)\)/.exec(code.value);
    $("modifier").hidden = !match;
    if (match)
      $("modifier").textContent = "Sélectionner " + match[1] + " dans le code";
  }
  etat("À calculer", "Exécutez le programme pour voir le résultat.", "neutre");
}
function choisir(i) {
  num = i;
  const x = sujet(i);
  $("modele").value = String(i);
  $("libre").setAttribute("aria-pressed", String(i === -2));

  code.value = memoire.get(i) ?? x.source;
  code.rows = Math.max(5, Math.min(15, code.value.split("\n").length + 1));
  code.scrollTop = 0;
  $("modifier").hidden = i !== 0;
  document.querySelector('label[for="source08"]').textContent =
    x.fichier + ".sialors";
  $("titre").textContent = x.titre;
  $("consigne").textContent = x.objectif;
  $("position").textContent = x.avant
    ? "Exercice " + i + " sur 4"
    : "Exemple libre";
  $("aide").open = false;
  $("aide").querySelector("p").textContent = x.indice;
  $("aide").querySelector("summary").textContent = x.avant
    ? "Besoin d’un indice ?"
    : "Comprendre le programme";
  $("solution").hidden = !x.avant;
  changement();
}
function erreur(s) {
  arreter();
  etat("À corriger", s, "erreur");
  ligne = Number(s.match(/ligne (\d+)/)?.[1]);
  if (ligne > 0 && ligne <= code.value.split("\n").length) {
    $("erreur").hidden = false;
    $("erreur").textContent = "Aller à la ligne " + ligne;
  }
}
function autre(i, src) {
  switch (i) {
    case 1:
      return [src.replace(/(soit\s+metres\s*=\s*)250\b/, "$1 400"), "1200"];
    case 2:
      return [src.replace(/\[\s*2\s*,\s*5\s*,\s*7\s*\]/, "[4, 2, 1]"), "7"];
    case 3:
      return [
        src + '\ntest "Une autre grille"\n vérifier pixels(5) = 60\nfin',
        "48",
      ];
    case 4:
      return [
        src +
          '\ntest "Autour de la limite"\n vérifier allumer(51) et allumer(50) et non allumer(49)\nfin',
        "vrai",
      ];
  }
}
function lancer() {
  arreter();
  const id = tour,
    x = sujet(num),
    s = code.value;
  if (!s.trim()) {
    erreur("Écrivez un programme ou utilisez Rétablir.");
    return;
  }
  $("lancer").disabled = true;
  $("lancer").firstChild.textContent = "Calcul… ";
  etat("En cours…", "Chargement du moteur local.", "attente");
  try {
    worker = new Worker("/calcul.mjs");
    timer = setTimeout(
      () => erreur("Délai dépassé. Vérifiez les boucles ou réessayez."),
      12000,
    );
    worker.onerror = () => {
      if (tour === id) erreur("Impossible de démarrer le moteur. Réessayez.");
    };
    let premier, controle;
    worker.onmessage = ({ data }) => {
      if (tour !== id || data.id !== id) return;
      const r = data.resultat;
      if (r?.limite) {
        arreter();
        etat("Code valide", r.limite, "neutre");
        return;
      }
      if (!r || r.erreur) {
        if (controle) {
          arreter();
          etat(
            premier,
            "Le deuxième essai échoue. Relisez la condition et l’indice.",
            "erreur",
          );
          return;
        }
        erreur(r?.erreur || "Réessayez dans un navigateur récent.");
        return;
      }
      const sortie = r.sortie.trim();
      if (x.avant && !controle && sortie === x.attendu) {
        premier = sortie;
        controle = autre(num, s);
        worker.postMessage({ id, programme: controle[0] });
        return;
      }
      arreter();
      if (x.avant) {
        if (!controle || sortie !== controle[1]) {
          etat(
            premier ?? (sortie || "Rien à afficher"),
            "Essayez encore. Attendu pour l’exemple initial\u00a0: " +
              x.attendu +
              ". Consultez l’indice.",
            "erreur",
          );
          return;
        }
        faits.add(num);
        try {
          localStorage.setItem(
            "sialors.programmes.08",
            JSON.stringify([...faits]),
          );
        } catch {}
        progression();
        etat(premier, "Les deux situations sont vérifiées.", "ok");
        $("suite").textContent =
          num === 4 ? "Essayer le tri" : "Exercice suivant";
        $("suite").hidden = false;
      } else {
        etat(
          sortie || "Rien à afficher",
          num === -3 && s.trim() === x.source
            ? x.indice
            : num === -3 && s.trim() === x.variante
              ? x.explication
              : num === -1 && s.trim() === x.source.trim()
                ? "Le texte entre guillemets apparaît ici. Changez le message de la ligne 2 et relancez."
                : (r.tests === 1
                    ? "1 test réussi"
                    : r.tests
                      ? r.tests + " tests réussis"
                      : "Aucun test déclaré") +
                  " · " +
                  r.operations.toLocaleString("fr-FR") +
                  " opérations.",
          "ok",
        );
      }
    };
    worker.postMessage({ id, programme: s });
  } catch {
    erreur("Le moteur est indisponible. Réessayez.");
  }
}
$("erreur").onclick = () => {
  const a = code.value.split("\n"),
    pos = a.slice(0, ligne - 1).reduce((n, v) => n + v.length + 1, 0);
  code.focus();
  code.setSelectionRange(pos, pos + a[ligne - 1].length);
  code.scrollTop = Math.max(
    0,
    (ligne - 3) * parseFloat(getComputedStyle(code).lineHeight),
  );
};
$("modifier").onclick = () => {
  const match = /intervalle\(0,\s*(\d+)\)/.exec(code.value);
  code.focus();
  if (!match) return;
  const first = match.index + match[0].length - 1 - match[1].length;
  code.setSelectionRange(first, first + match[1].length);
  code.scrollTop = Math.max(
    0,
    (code.value.slice(0, first).split("\n").length - 3) *
      parseFloat(getComputedStyle(code).lineHeight),
  );
};
$("lancer").onclick = lancer;
code.oninput = changement;
code.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    lancer();
  }
};
$("restaurer").onclick = () => {
  memoire.delete(num);
  choisir(num);
  code.focus();
};
$("solution").onclick = () => {
  const x = sujet(num);
  code.value = x.source.replace(x.avant, x.apres);
  changement();
  code.focus();
};
$("suite").onclick = () => {
  choisir(num + 1);
  document.getElementById("modele08-choix").focus();
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.download = sujet(num).fichier + ".sialors";
  a.href = URL.createObjectURL(
    new Blob([code.value], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
$("modele").onchange = () => choisir(Number($("modele").value));
$("libre").onclick = () => {
  choisir(-2);
  code.focus();
};
choisir(
  comparaison
    ? -3
    : location.hash === "#exercices"
      ? 1
      : location.hash === "#devis"
        ? 0
        : location.hash === "#libre"
          ? -2
          : -1,
);
progression();
