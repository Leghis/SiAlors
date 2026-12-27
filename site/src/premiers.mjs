import { bases, autreEssai, parcoursProgrammes } from "./bases.mjs";
import { autreVersion } from "./pratiquer.mjs";
import { expliquerLignes } from "./lecture-cours.mjs";
const $ = (id) => document.getElementById(id);
const cle = "sialors.bases.1";
const champ = $("essai-base"),
  boutons = [...document.querySelectorAll("[data-base]")];

const brouillons = new Map();
let faits = new Set(),
  num = 0,
  travail,
  delai,
  version = 0,
  aide = false;
const lireCode = $("lecture-base"),
  variation = $("variation-base");
function selection(i) {
  const lignes = champ.value.split("\n");
  if (!i || i > lignes.length) return;
  const debut = lignes.slice(0, i - 1).reduce((n, l) => n + l.length + 1, 0);
  champ.focus();
  champ.setSelectionRange(debut, debut + lignes[i - 1].length);
  const ligne = document.querySelectorAll('[data-seance="etape"] .texte-sa')[
    i - 1
  ];
  if (ligne)
    champ.scrollTop = Math.max(0, ligne.offsetTop - champ.clientHeight / 2);
}
function relire() {
  if (lireCode.open) expliquerLignes($("pas-base"), champ.value, selection);
}
lireCode.ontoggle = relire;
try {
  const stock = JSON.parse(localStorage.getItem(cle));
  if (Array.isArray(stock))
    faits = new Set(
      stock.filter((i) => Number.isInteger(i) && i >= 0 && i < bases.length),
    );
} catch {}
export const acquisBases = () => new Set(faits);
export function effacerBases() {
  faits.clear();
  brouillons.clear();
  try {
    localStorage.removeItem(cle);
  } catch {}
}
export const progression = () => {
  $("score-bases").textContent = faits.size + " / " + bases.length;
  boutons.forEach((b, i) => {
    b.setAttribute(
      "aria-label",
      i + 1 + " · " + bases[i].titre + (faits.has(i) ? " · réussi" : ""),
    );
    b.classList.toggle("acquis", faits.has(i));
    b.lastElementChild.textContent = faits.has(i) ? "✓" : "";
  });
  document.dispatchEvent(new Event("progression-cours"));
};
function sortie(titre, info, etat = "pret") {
  $("export-base").hidden = num < 45 || !["ok", "solution"].includes(etat);
  $("export-base").open = false;
  $("etat-export").textContent = "";
  $("ligne-base").hidden = true;
  $("modifier-message").hidden = etat !== "essai";
  if (etat !== "pret") document.dispatchEvent(new Event("sortie-cours"));
  $("resultat-base").textContent = titre;
  $("detail-base").textContent = info;
  $("resultat-base").closest(".retour-base").dataset.etat = etat;
}
export function arret() {
  version++;
  clearTimeout(delai);
  travail?.terminate();
  travail = null;
  $("lancer-base").disabled = false;
  $("autre-base").disabled = $("export-c").disabled = false;
}
function modifier() {
  arret();
  brouillons.set(num, champ.value);
  variation.hidden = true;
  relire();
  sortie(
    "À vous de lancer.",
    "Votre code a changé. Exécutez-le pour vérifier la nouvelle réponse.",
  );
}
export function choisir(n) {
  arret();
  num = n;
  aide = false;
  champ.readOnly = false;
  const x = bases[n];
  const [, chapitre, niveau] = parcoursProgrammes.find(([fin]) => n < fin);
  $("chap-base").textContent =
    niveau + " · " + chapitre + " · " + (n + 1) + " / " + bases.length;
  $("lancer-base").lastChild.textContent = x.verifier
    ? " Vérifier les droits"
    : " Exécuter";
  $("parcours-intro").hidden = n !== 0;
  lireCode.open = false;
  $("pas-base").replaceChildren();
  variation.hidden = true;
  $("detail-variation").textContent = "";
  $("lien-base").hidden = !x.lien;
  $("lien-base").textContent = x.action ?? "";
  if (x.lien) $("lien-base").href = x.lien;
  else $("lien-base").removeAttribute("href");
  $("nom-base").textContent =
    (x.source.match(/(?:programme|service) (\S+)/)?.[1] || "essai") +
    ".sialors";
  $("but-base").textContent = x.titre;
  $("notion-base").textContent = x.notion;
  $("defi-base").textContent = x.consigne;
  $("conseil-base").open = false;
  $("indice-base").textContent = x.indice;
  $("corrige-base").textContent = "Voir une solution";
  $("avant-base").hidden = n === 0;
  $("apres-base").firstChild.textContent =
    n === bases.length - 1 ? "Découvrir les règles " : "Étape suivante ";
  champ.value = brouillons.get(n) ?? x.source;
  champ.rows = Math.min(
    16,
    Math.max(4, champ.value.split("\n").length + 1, x.controle ? 9 : 0),
  );
  champ.scrollTop = 0;
  sortie(
    x.controle ? "Page blanche." : "À vous de lancer.",
    x.controle
      ? "Écrivez le programme en entier. Besoin d’aide ? Ouvrez l’indice."
      : x.verifier
        ? "Vérifiez les droits sans ouvrir de fichier, de port ou de base."
        : "Le code s’exécute ici, sans installation.",
  );
  progression();
}
function erreurLigne(texte) {
  const numero = Number(texte.match(/ligne\s+(\d+)/i)?.[1]);
  if (!numero || numero > champ.value.split("\n").length) return;
  const bouton = $("ligne-base");
  bouton.textContent = "Corriger la ligne " + numero;
  bouton.hidden = false;
  bouton.onclick = () => selection(numero);
}
function lancer() {
  arret();
  variation.hidden = true;
  const s = champ.value,
    x = bases[num],
    id = version;
  if (!s.trim()) {
    sortie(
      "Une page à remplir",
      "Commencez par écrire programme suivi d’un nom, ou consultez la solution.",
      "erreur",
    );
    champ.focus();
    return;
  }
  $("lancer-base").disabled = true;
  sortie(
    "En cours…",
    x.verifier
      ? "Le moteur vérifie les accès demandés."
      : "Le programme s’exécute dans votre navigateur.",
  );
  const echec = () => {
    if (id !== version) return;
    arret();
    sortie(
      "Calcul interrompu",
      "Vérifiez la boucle et la connexion au site, puis réessayez.",
      "erreur",
    );
  };
  let controle = null;
  try {
    travail = new Worker("/calcul.mjs");
    delai = setTimeout(echec, 14000);
    travail.onerror = echec;
    travail.onmessage = ({ data }) => {
      if (version !== id || data.id !== id) return;
      const r = data.resultat;
      if (!r) {
        echec();
        return;
      }
      if (r.limite || r.erreur) {
        arret();
        sortie(
          r.limite
            ? "Code valide"
            : controle
              ? "Autre cas à vérifier"
              : "À corriger",
          r.limite || r.erreur,
          r.limite ? "pret" : "erreur",
        );
        if (r.erreur) erreurLigne(r.erreur);
        return;
      }
      const lu = x.verifier
        ? (r.droits ?? []).join("\n")
        : (r.sortie?.trim() ?? "");
      if (x.verifier && (!r.valide || !lu)) {
        arret();
        sortie(
          "Droits à vérifier",
          "Conservez le programme et les accès indiqués dans la consigne.",
          "erreur",
        );
        return;
      }
      if (num === 0 && lu === "Bonjour" && !controle) {
        arret();
        sortie(
          "Bonjour",
          "Votre programme fonctionne. Sur la ligne 2, écrivez « Bonjour Léa » entre les guillemets. Cliquez à nouveau sur « Exécuter ».",
          "essai",
        );
        return;
      }
      if (
        lu !== (controle ? controle[1] : x.sortie) ||
        (r.tests ?? 0) < (x.tests ?? (num === 11 ? 1 : 0))
      ) {
        arret();
        sortie(
          lu || "Aucun affichage",
          controle
            ? "Le deuxième essai attendait " +
                controle[1] +
                ". Relisez l’indice."
            : (r.tests ?? 0) < (x.tests ?? (num === 11 ? 1 : 0))
              ? "Gardez les tests dans votre fichier."
              : x.verifier
                ? "Comparez les accès indiqués à ceux de la consigne."
                : "Essayez encore. Vous cherchez à afficher « " +
                  x.sortie +
                  " ».",
          "erreur",
        );
        return;
      }
      // Le deuxième cas porte sur le code saisi. Une écriture différente
      // peut ne pas offrir le point de remplacement du modèle. Dans ce cas,
      // garder le retour principal et identifier la solution de référence.
      const variantes = varier(x, s);
      if ((x.controle || variantes) && !controle) {
        controle = x.controle ? autreEssai(x, s) : variantes;
        if (!controle[0]) {
          arret();
          sortie(
            lu,
            "Reprenez le nom et la valeur de départ indiqués dans la consigne pour vérifier un deuxième cas.",
            "erreur",
          );
          return;
        }
        travail.postMessage({
          id,
          programme: controle[0],
          verifier: !!x.verifier,
        });
        return;
      }
      arret();
      sortie(x.sortie, x.preuve, aide ? "solution" : "ok");
      variation.hidden = false;
      $("detail-variation").textContent = variantes
        ? "Comparez les résultats de votre programme sur deux entrées. Votre code reste dans l’éditeur."
        : "La seconde entrée sera appliquée à la solution de référence. Votre code reste dans l’éditeur.";
      if (!aide) {
        faits.add(num);
        try {
          localStorage.setItem(cle, JSON.stringify([...faits]));
          localStorage.setItem("sialors.section", "programmes");
        } catch {}
        progression();
      } else {
        $("detail-base").textContent +=
          " Reprenez votre essai pour valider cette étape.";
      }
    };
    travail.postMessage({ id, programme: s, verifier: !!x.verifier });
  } catch {
    echec();
  }
}

$("modifier-message").onclick = () => {
  const i = champ.value.indexOf('"Bonjour"');
  champ.focus();
  if (i !== -1) champ.setSelectionRange(i + 8, i + 8);
};
$("lancer-base").onclick = lancer;
champ.oninput = modifier;
champ.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    lancer();
  }
};
$("avant-base").onclick = () => {
  location.hash = "etape-" + Math.max(1, num);
};
$("apres-base").onclick = () => {
  location.hash = num + 1 === bases.length ? "depart" : "etape-" + (num + 2);
};
$("corrige-base").onclick = () => {
  arret();
  if (!aide) {
    brouillons.set(num, champ.value);
    champ.value = bases[num].solution;
    sortie("Une solution", bases[num].preuve);
    aide = true;
    champ.readOnly = true;
  } else {
    champ.value = brouillons.get(num) ?? bases[num].source;
    aide = false;
    champ.readOnly = false;
    modifier();
  }
  relire();
  $("corrige-base").textContent = aide
    ? "Revenir à mon essai"
    : "Voir une solution";
  champ.focus();
};
$("reset-base").onclick = () => {
  brouillons.delete(num);
  choisir(num);
  champ.focus();
};

function varier(x, source) {
  const [a] = x.variante;
  if (
    !source.includes(a) ||
    source.split(a).length !== x.solution.split(a).length
  )
    return null;
  // Éviter une substitution partielle dans une écriture libre ou un commentaire.
  if (source !== x.solution && (source.includes("#") || /^\d+$/.test(a)))
    return null;
  return autreVersion(x, source);
}
$("autre-base").onclick = () => {
  const x = bases[num],
    variationEleve = varier(x, champ.value),
    [programme, attendu] = variationEleve || autreVersion(x, x.solution);
  const [depart, arrivee] = x.variante;
  arret();
  const id = version,
    info = $("detail-variation");
  $("autre-base").disabled = true;
  info.textContent = "Deuxième essai en cours…";
  function fin(message) {
    if (version !== id) return;
    arret();
    info.textContent = message;
  }
  try {
    travail = new Worker("/calcul.mjs");
    travail.onerror = () => fin("Moteur indisponible. Réessayez.");
    delai = setTimeout(() => fin("Le délai est dépassé. Réessayez."), 14000);
    travail.onmessage = ({ data }) => {
      if (version !== id || data.id !== id) return;
      const r = data.resultat;
      const vu = x.verifier ? (r.droits ?? []).join("\n") : r.sortie?.trim();
      if (r.erreur || r.limite || vu !== attendu)
        return fin(
          r.erreur ||
            r.limite ||
            "Résultat inattendu. Vérifiez la version du moteur.",
        );
      fin(
        (variationEleve && !aide
          ? "Dans votre programme, « "
          : "Dans la solution, « ") +
          depart +
          " » devient « " +
          arrivee +
          " ». " +
          (x.verifier ? "Droits vérifiés" : "Résultat obtenu") +
          " · " +
          vu,
      );
    };
    travail.postMessage({ id, programme, verifier: !!x.verifier });
  } catch {
    fin("Le moteur ne s’est pas ouvert. Réessayez.");
  }
};

function recevoir(nom, texte) {
  const a = document.createElement("a");
  a.download = nom;
  a.href = URL.createObjectURL(
    new Blob([texte], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
$("export-si").onclick = () => {
  recevoir("calcul.sialors", champ.value.trimEnd() + "\n");
  $("etat-export").textContent =
    "Programme testé, enregistré sous calcul.sialors.";
};
$("export-c").onclick = () => {
  arret();
  const id = version,
    etat = $("etat-export");
  $("export-c").disabled = true;
  etat.textContent = "Vérification du programme…";
  const echec = () => {
    if (id !== version) return;
    arret();
    etat.textContent = "La traduction n’a pas abouti. Relancez le calcul.";
  };
  try {
    travail = new Worker("/calcul.mjs");
    delai = setTimeout(echec, 14000);
    travail.onerror = echec;
    travail.onmessage = ({ data }) => {
      if (id !== version || data.id !== id) return;
      arret();
      if (!data.resultat?.sourceC) {
        etat.textContent =
          data.resultat?.erreur ?? "Ce calcul ne peut pas être traduit.";
        return;
      }
      recevoir("calcul.c", data.resultat.sourceC);
      etat.textContent =
        "Source C produit sur cet appareil. Compilez calcul.c dans un dossier neuf.";
    };
    travail.postMessage({
      id,
      programme: champ.value,
      modules: {},
      natif: true,
    });
  } catch {
    echec();
  }
};
