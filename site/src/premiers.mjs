import { bases, autreEssai } from "./bases.mjs";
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
}
function modifier() {
  arret();
  brouillons.set(num, champ.value);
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
  $("chap-base").textContent =
    "Les bases · Étape " + (n + 1) + " / " + bases.length;
  $("nom-base").textContent =
    (x.source.match(/programme (\S+)/)?.[1] || "essai") + ".sialors";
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
  bouton.onclick = () => {
    const lignes = champ.value.split("\n");
    const debut = lignes
      .slice(0, numero - 1)
      .reduce((s, l) => s + l.length + 1, 0);
    champ.focus();
    champ.setSelectionRange(debut, debut + lignes[numero - 1].length);
    const ligne = document.querySelectorAll('[data-seance="etape"] .texte-sa')[
      numero - 1
    ];
    if (ligne)
      champ.scrollTop = Math.max(0, ligne.offsetTop - champ.clientHeight / 2);
  };
}
function lancer() {
  arret();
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
  sortie("En cours…", "Le programme s’exécute dans votre navigateur.");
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
      const lu = r.sortie.trim();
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
        (num === 11 && !r.tests)
      ) {
        arret();
        sortie(
          lu || "Aucun affichage",
          controle
            ? "Le deuxième essai attendait " +
                controle[1] +
                ". Relisez l’indice."
            : num === 11 && !r.tests
              ? "Gardez le test dans votre fichier."
              : "Essayez encore. Vous cherchez à afficher « " +
                x.sortie +
                " ».",
          "erreur",
        );
        return;
      }
      if (x.controle && !controle) {
        controle = autreEssai(x, s);
        if (!controle[0]) {
          arret();
          sortie(
            lu,
            "Reprenez le nom et la valeur de départ indiqués dans la consigne pour vérifier un deuxième cas.",
            "erreur",
          );
          return;
        }
        travail.postMessage({ id, programme: controle[0] });
        return;
      }
      arret();
      sortie(x.sortie, x.preuve, aide ? "solution" : "ok");
      if (!aide) {
        faits.add(num);
        try {
          localStorage.setItem(cle, JSON.stringify([...faits]));
        } catch {}
        progression();
      } else {
        $("detail-base").textContent +=
          " Reprenez votre essai pour valider cette étape.";
      }
    };
    travail.postMessage({ id, programme: s });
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
