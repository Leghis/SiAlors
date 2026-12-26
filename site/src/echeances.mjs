import { editeurSiAlors } from "./edition-code.mjs";
import { sourcesEcheances } from "./sources-echeances.mjs";

const choisirEch = (nom) => document.getElementById(nom);
function noeudEch(tag, s) {
  const n = document.createElement(tag);
  n.textContent = s;
  return n;
}
function telechargerEch(nom, s, type) {
  const a = document.createElement("a");
  a.download = nom;
  a.href = URL.createObjectURL(new Blob([s], { type }));
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function simulationEch() {
  const cadre = document.querySelector(".ech-simu"),
    btn = choisirEch("ech-suite"),
    reset = choisirEch("ech-repartir");
  const indice = choisirEch("ech-indice"),
    titre = choisirEch("ech-titre"),
    explication = choisirEch("ech-explication"),
    commande = choisirEch("ech-commande");
  const fiche = choisirEch("ech-info"),
    registre = choisirEch("ech-registre"),
    phase = choisirEch("ech-moment");
  const plan = fiche.cloneNode(true);
  const original = {
    titre: titre.textContent,
    description: explication.textContent,
    action: btn.textContent,
  };
  const r1 = {
    code: "R01",
    montant: "100.000001",
    decision: "Vérifier",
    ligne: 5,
  };
  const r2 = {
    code: "R02",
    montant: "76.00",
    decision: "Revue simple",
    ligne: 6,
  };
  const r3 = {
    code: "R03",
    montant: "12.00",
    decision: "Hors délai",
    ligne: 4,
  };
  const ajout = {
    echeance: "2028-02-29",
    attente: "7200 s",
    frais: "0.000000",
  };
  let etape = 0,
    apres = false;
  function afficher() {
    const suite = [
      [0, original.titre, original.description, original.action, "plan"],
      [
        0,
        "La copie est prête",
        "Deux dossiers et leurs reçus correspondent à l’original. Les trois champs sont vides. Choisissez le moment de la coupure.",
        "Simuler la coupure",
        "essayer",
      ],
      [
        1,
        "La réponse n’est pas arrivée",
        "La connexion a été interrompue. Ne restaurez rien. Relisez d’abord l’état du lot avec la même version du service.",
        "Consulter l’état",
        "appliquer LOT",
      ],
      [
        2,
        apres ? "Le lot est appliqué" : "La base est intacte",
        apres
          ? "La validation a précédé la coupure. Répétez la commande avec le même lot pour vérifier qu’aucun champ n’est ajouté deux fois."
          : "Les changements non validés ont été annulés. Appliquez à nouveau le lot sur les deux dossiers d’origine.",
        apres ? "Rejouer le même lot" : "Appliquer le lot",
        "etat",
      ],
      [
        2,
        "Trois champs, une seule fois",
        "Le service peut rouvrir. Ajoutez une échéance à R01 et enregistrez R03, une demande reçue 31 jours après l’achat.",
        "Enregistrer les deux écritures",
        "appliquer LOT",
      ],
      [
        3,
        "Deux écritures à garder",
        "R01 a maintenant une échéance. R03 a reçu la décision « Hors délai » à la ligne 4. Une copie prise avant la mise à jour ignorerait ces deux changements.",
        "Revenir à l’ancien schéma",
        "rapprocher LOT",
      ],
      [
        3,
        "Trois dossiers retrouvés",
        "R03 reste visible avec son reçu. Les anciens champs de R01 restent lisibles. Les trois valeurs ajoutées sont conservées à part pour une décision humaine.",
        "Télécharger le bilan",
        "retour LOT",
      ],
    ][etape];
    const [index, h, texte, label, op] = suite;
    cadre.dataset.phase = String(etape);
    cadre.querySelectorAll(".ech-frise li").forEach((el, i) => {
      el.classList.toggle("ech-fait", i < index);
      if (i === index) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    titre.textContent = h;
    explication.textContent = texte;
    btn.textContent = label;
    indice.textContent = "Simulation locale · " + (etape + 1) + " / 7";
    commande.textContent = "siac migration suivi " + op + " --base retours.db";
    phase.hidden = etape !== 1;
    reset.hidden = etape === 0;
    const liste = etape >= 5 ? [r1, r2, r3] : [r1, r2],
      avec =
        etape === 1 || etape === 4 || etape === 5 || (etape === 3 && apres);
    choisirEch("ech-compte").textContent =
      etape === 2
        ? "État à vérifier"
        : liste.length + " dossiers" + (etape === 1 ? " · copie" : "");
    choisirEch("ech-colonne").textContent = avec ? "Échéance" : "Décision";
    registre.replaceChildren();
    for (const r of liste) {
      const tr = document.createElement("tr"),
        cle = noeudEch("th", r.code);
      cle.scope = "row";
      tr.append(
        cle,
        noeudEch("td", r.montant.replace(".", ",")),
        noeudEch(
          "td",
          avec
            ? r === r1 && etape === 5
              ? "29 fév. 2028"
              : "Non fixée"
            : r.decision,
        ),
      );
      if (etape >= 5 && r !== r2) tr.className = "ech-change";
      registre.append(tr);
    }
    if (etape === 0) fiche.replaceChildren(...plan.cloneNode(true).childNodes);
    else {
      const [nom, texte] = [
        [],
        [
          "Essai sur copie",
          "2 décisions · 2 reçus · 2 événements\nAucune modification de l’original.",
        ],
        [
          "Dernier état connu",
          "Réponse absente après la coupure.\nLa validation reste à confirmer.",
        ],
        [
          "État du lot",
          apres
            ? "Appliqué · 3 champs ajoutés"
            : "Initial · aucun champ ajouté",
        ],
        [
          "Prochaine modification",
          "R01 · 29 février 2028 · 2 h · frais 0\nR03 · 12,00 · demande à 31 jours",
        ],
        [
          "Rapprochement",
          "3 décisions · 4 reçus de requête\n3 événements · 1 dossier à examiner",
        ],
        [
          "R01 · valeurs conservées à part",
          "Échéance 2028-02-29\nAttente 7 200 s · frais 0,000000",
        ],
      ][etape];
      fiche.replaceChildren(noeudEch("p", nom), noeudEch("samp", texte));
    }
  }
  btn.addEventListener("click", () => {
    if (etape === 6) {
      const data = {
        simulation: true,
        coupure: apres ? "après validation" : "avant validation",
        etat: "revenu",
        dossiers: [r1, r2, r3],
        aExaminer: [{ code: r1.code, ...ajout }],
        ecritures: [
          { operation: "modifier", code: r1.code, ...ajout },
          { operation: "creer", ...r3 },
        ],
        recus: 4,
        evenements: 3,
      };
      telechargerEch(
        "bilan-simulation.json",
        JSON.stringify(data, null, 2) + "\n",
        "application/json",
      );
      return;
    }
    if (etape === 1) apres = phase.querySelector(":checked").value === "apres";
    etape++;
    afficher();
    if (etape === 1)
      phase.querySelector(":checked").focus({ preventScroll: true });
  });
  reset.addEventListener("click", () => {
    etape = 0;
    apres = false;
    phase.querySelector('[value="avant"]').checked = true;
    afficher();
    btn.focus({ preventScroll: true });
  });
  afficher();
}

// Les deux exercices se partagent la machine locale. Les numéros de demande
// empêchent qu'une réponse lente n'efface une saisie plus récente.
function moteurEch() {
  let machine,
    sequence = 0;
  const attente = new Map();
  function erreur(message) {
    machine?.terminate();
    machine = null;
    for (const { fin, minuterie } of attente.values()) {
      clearTimeout(minuterie);
      fin({ erreur: message });
    }
    attente.clear();
  }
  return (requete, fin) => {
    const id = ++sequence;
    const minuterie = setTimeout(
      () => erreur("Calcul interrompu après douze secondes. Réessayez."),
      12000,
    );
    attente.set(id, { fin, minuterie });
    try {
      machine ??= new Worker("/calcul.mjs");
      machine.onmessage = ({ data }) => {
        const m = attente.get(data.id);
        if (!m) return;
        clearTimeout(m.minuterie);
        attente.delete(data.id);
        m.fin(data.resultat);
      };
      machine.onerror = () =>
        erreur("Le moteur local n’a pas démarré. Réessayez.");
      machine.postMessage({ id, ...requete });
    } catch {
      erreur("Le navigateur a bloqué le moteur local.");
    }
  };
}

function filtrerEch(calcul) {
  const { lignes, periode, selection } = sourcesEcheances;
  const debut = choisirEch("ech-debut"),
    fin = choisirEch("ech-fin"),
    min = choisirEch("ech-minimum"),
    max = choisirEch("ech-maximum");
  const bilan = choisirEch("ech-total"),
    motif = choisirEch("ech-motif"),
    texte = choisirEch("ech-texte"),
    choix = choisirEch("ech-choix");
  const form = choisirEch("ech-criteres");
  let revision = 0,
    actif = 1;
  function decimal(s) {
    if (!/^\d{1,13}([.,]\d{1,6})?$/.test(s)) return null;
    const [a, b = ""] = s.replace(",", ".").split(".");
    const valeur = BigInt(a + b.padEnd(6, "0"));
    if (valeur > 9223372036854775807n) return null;
    return { valeur, texte: BigInt(a).toString() + "." + (b || "00") };
  }
  function vider(message) {
    bilan.textContent = message;
    choix.replaceChildren();
    motif.textContent = "";
    texte.replaceChildren();
  }
  function lancer() {
    const id = ++revision;
    const bas = decimal(min.value.trim()),
      haut = decimal(max.value.trim());
    for (const v of [debut, fin, min, max]) v.removeAttribute("aria-invalid");
    function refus(el, s) {
      vider(s);
      el.setAttribute("aria-invalid", "true");
      el.focus();
    }
    for (const el of [debut, fin]) {
      if (!el.validity.valid || !/^\d{4}-\d{2}-\d{2}$/.test(el.value))
        return refus(
          el,
          "Indiquez une date valide entre les années 0001 et 9999.",
        );
    }
    if (fin.value < debut.value)
      return refus(
        fin,
        "La fin de la période doit suivre le premier jour ou lui être égale.",
      );
    if (!bas || !haut)
      return refus(
        !bas ? min : max,
        "Saisissez un montant positif ou nul, avec six décimales au maximum, dans les limites du type décimal.",
      );
    if (bas.valeur > haut.valeur)
      return refus(max, "Le maximum doit être supérieur ou égal au minimum.");
    const valeurs = {
      "2028-02-29": debut.value,
      "2028-03-31": fin.value,
      "10.00": bas.texte,
      100.000001: haut.texte,
    };
    const regle = periode.replace(
      /2028-02-29|2028-03-31|100\.000001|10\.00/g,
      (cle) => valeurs[cle],
    );
    vider("Lecture des cinq dossiers…");
    calcul({ programme: selection, modules: { periode: regle } }, (r) => {
      if (id !== revision) return;
      if (r.erreur || r.limite) {
        vider(r.erreur || r.limite);
        return;
      }
      let avis;
      try {
        avis = r.sortie
          .trim()
          .split("\n")
          .map((s) => JSON.parse(s));
        if (
          avis.length !== lignes.length ||
          avis.some((x) => ![5, 6, 7, 8].includes(x.ligne))
        )
          throw Error();
      } catch {
        vider("Réponse incomplète du moteur.");
        return;
      }
      const nb = avis.filter((v) => v.action === "proposer").length;
      bilan.textContent =
        nb +
        (nb === 1 ? " dossier retenu" : " dossiers retenus") +
        " sur 5 · toutes les décisions sont visibles.";
      const code = regle
        .trimEnd()
        .split("\n")
        .map((l, i) =>
          noeudEch("span", String(i + 1).padStart(2, "0") + "  " + l),
        );
      texte.replaceChildren(...code);
      function voir(i) {
        actif = i;
        const ligne = avis[i].ligne;
        Array.from(choix.children).forEach((b, k) =>
          b.setAttribute("aria-pressed", String(i === k)),
        );
        code.forEach((l, j) =>
          l.classList.toggle("ech-execute", j + 1 === ligne),
        );
        motif.textContent =
          lignes[i][0] +
          " · ligne " +
          ligne +
          ". " +
          {
            5: "Ce dossier appartient à un autre compte.",
            6: "L’échéance est hors de la période choisie.",
            7: "Le montant est hors de l’intervalle.",
            8: "Le titulaire, la date et le montant conviennent.",
          }[ligne];
      }
      lignes.forEach(([id, , jour, montant], i) => {
        const btn = noeudEch("button", "");
        btn.type = "button";
        btn.append(
          noeudEch("b", id),
          noeudEch("span", jour.split("-").reverse().join("/")),
          noeudEch("span", montant.replace(".", ",")),
          noeudEch(
            "strong",
            avis[i].action === "proposer" ? "Retenu" : "Écarté",
          ),
        );
        btn.onclick = () => voir(i);
        choix.append(btn);
      });
      voir(actif);
    });
  }
  form.onsubmit = (ev) => {
    ev.preventDefault();
    lancer();
  };
  form.addEventListener("input", (ev) => {
    ev.target.removeAttribute("aria-invalid");
    revision++;
    vider("Critères modifiés. Relancez le filtre.");
  });
  choisirEch("ech-seuil").onclick = () => {
    max.value = "100,000002";
    actif = 1;
    lancer();
  };
  choisirEch("ech-zero").onclick = () => {
    form.reset();
    actif = 1;
    lancer();
  };
  lancer();
}

function calendrierEch(calcul) {
  const ed = choisirEch("code-r2"),
    run = choisirEch("run-r2");
  const { colorer } = editeurSiAlors(ed);
  const titre = choisirEch("ech-jour"),
    detail = choisirEch("ech-detail"),
    statut = choisirEch("ech-statut"),
    sortie = choisirEch("ech-sortie");
  let revision = 0;
  function afficher(nom, jour, texte, brut = "") {
    statut.textContent = nom;
    titre.textContent = jour;
    detail.textContent = texte;
    sortie.textContent = brut;
  }
  function lancer() {
    if (run.disabled) return;
    const id = ++revision,
      programme = ed.value;
    colorer();
    if (programme.split("\n").length > 1024 || programme.length > 32768) {
      afficher(
        "À corriger",
        "Fichier trop long",
        "Raccourcissez le programme.",
      );
      return;
    }
    run.disabled = true;
    afficher(
      "Calcul local",
      "Exécution…",
      "Vérification des types et des tests.",
    );
    calcul({ programme }, (r) => {
      if (id !== revision) return;
      run.disabled = false;
      if (r.erreur || r.limite) {
        afficher("À corriger", "Vérifiez le code.", r.erreur || r.limite);
        if (r.ligne) colorer(r.ligne);
        return;
      }
      const [jour, secondes, json] = r.sortie.trim().split("\n");
      const tests =
        (r.tests || 0) + (r.tests === 1 ? " test réussi" : " tests réussis");
      if (
        /^\d{4}-\d\d-\d\d$/.test(jour) &&
        /^\d+$/.test(secondes) &&
        json &&
        r.sortie.trim().split("\n").length === 3
      )
        afficher(
          tests,
          jour,
          "Deuxième ligne en secondes · " +
            secondes +
            ". La troisième ligne conserve le montant au millionième.",
          json,
        );
      else
        afficher(
          tests,
          "Sortie libre",
          "Résultat de votre programme.",
          r.sortie.trim() || "Aucune sortie.",
        );
    });
  }
  ed.addEventListener("input", () => {
    revision++;
    run.disabled = false;
    colorer();
    afficher(
      "Modifié",
      "À exécuter",
      "Lancez le programme pour actualiser le résultat.",
    );
  });
  ed.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      lancer();
    }
  });
  run.onclick = lancer;
  choisirEch("reset-r2").onclick = () => {
    ed.value = sourcesEcheances.calendrier;
    ed.scrollTop = ed.scrollLeft = 0;
    run.disabled = false;
    lancer();
  };
  choisirEch("export-r2").onclick = () =>
    telechargerEch("calendrier.sialors", ed.value, "text/plain;charset=utf-8");
  lancer();
}
simulationEch();
const calculEch = moteurEch();
filtrerEch(calculEch);
calendrierEch(calculEch);

function boutiqueEch(calcul) {
  const { garantie, panier, decision } = sourcesEcheances;
  const boutons = [...choisirEch("ech-achats").querySelectorAll("button")];
  const regle = choisirEch("ech-politique"),
    suite = choisirEch("ech-suite-achat");
  const diff = choisirEch("ech-difference");
  const envoi = choisirEch("ech-envoi"),
    reception = choisirEch("ech-reception");
  const donnees = new Map();
  let actif = 0;

  function afficher() {
    const plafond = document.querySelector(
      '.ech input[name="plafond"]:checked',
    ).value;
    const cas = donnees.get(plafond);
    if (!cas) return;
    const [code, commande, prix, jours] = panier[actif];
    boutons.forEach((bouton, i) =>
      bouton.setAttribute("aria-pressed", String(i === actif)),
    );
    const { action, proposition, ligne } = cas.avis[actif];
    const arrivee =
      action === "vérifier"
        ? "Le support doit vérifier le dossier."
        : proposition === "Hors délai"
          ? "Le support examine le dépassement du délai."
          : "La boutique ouvre la revue simplifiée.";
    const nombres = cas.source.split("\n").map((texte, i) => {
      const span = noeudEch(
        "span",
        String(i + 1).padStart(2, "0") + "  " + texte,
      );
      if (i + 1 === ligne) span.className = "ech-execute";
      return span;
    });
    regle.replaceChildren(...nombres);
    suite.textContent = code + " · ligne " + ligne + ". " + arrivee;
    envoi.textContent = JSON.stringify(
      { code, commande, montant: Number(prix), jours },
      null,
      2,
    );
    reception.textContent = JSON.stringify(
      { code, action, motif: proposition || "", ligne },
      null,
      2,
    );
    const change =
      donnees.get("100").avis[actif].ligne !==
      donnees.get("150").avis[actif].ligne;
    const nb = donnees
      .get("100")
      .avis.filter(
        (r, i) => r.ligne !== donnees.get("150").avis[i].ligne,
      ).length;
    diff.textContent =
      nb +
      " dossiers sur 4 changent de traitement. " +
      (change ? code + " en fait partie." : code + " reste sur la même ligne.");
  }
  const radios = [...document.querySelectorAll('.ech input[name="plafond"]')];
  for (const element of [...radios, ...boutons]) element.disabled = true;
  boutons.forEach(
    (b, i) =>
      (b.onclick = () => {
        actif = i;
        afficher();
      }),
  );
  for (const radio of radios) radio.onchange = afficher;
  for (const plafond of ["100", "150"]) {
    const source = garantie.replace("100.00", plafond + ".00");
    calcul({ programme: decision, modules: { garantie: source } }, (r) => {
      try {
        if (r.erreur || r.limite) throw Error();
        const avis = r.sortie
          .trim()
          .split("\n")
          .map((l) => JSON.parse(l));
        if (
          avis.length !== panier.length ||
          avis.some(
            (d) =>
              ![4, 5, 6].includes(d.ligne) ||
              !(
                d.action === "vérifier" ||
                (d.action === "proposer" &&
                  ["Revue simplifiée", "Hors délai"].includes(d.proposition))
              ),
          )
        )
          throw Error();
        donnees.set(plafond, { source, avis });
        if (donnees.size === 2) {
          for (const element of [...radios, ...boutons])
            element.disabled = false;
          afficher();
        }
      } catch {
        suite.textContent =
          r.erreur || r.limite || "Réponse incomplète du moteur.";
        diff.textContent =
          "Calcul indisponible. Rechargez la page pour réessayer.";
      }
    });
  }
}
boutiqueEch(calculEch);
