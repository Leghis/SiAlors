import { editeurSiAlors } from "./edition-code.mjs";
import { sourcesRelais } from "./sources-relais.mjs";

const elRelais = (id) => document.getElementById(id);
const panneauRelais = elRelais("relais-prive");
if (panneauRelais) demarrerRelais();

function demarrerRelais() {
  const $ = elRelais,
    racine = panneauRelais;
  const tous = (selecteur) => Array.from(racine.querySelectorAll(selecteur));
  const suiv = $("rl-suivant"),
    absent = $("rl-absent"),
    rejouer = $("rl-rejouer"),
    debut = $("rl-repartir");
  const ed = $("code-r2"),
    lancer = $("run-r2");
  const titres = {
    depot: "Est-ce un nouveau dépôt ?",
    reservation: "La réponse est-elle encore valable ?",
    transmission: "Peut-on transmettre le bulletin ?",
    service: "Que demande le service ?",
  };
  const champs = {
    depot: ["Rôle autorisé", "Clé déjà connue", "Même contenu"],
    reservation: [
      "Bon titulaire",
      "Numéro du calcul",
      "Génération active",
      "Instant en ms",
      "Échéance en ms",
    ],
    transmission: [
      "Réception confirmée",
      "Bail encore valide",
      "Envoi déjà engagé",
      "Doublons reconnus",
      "Droits à jour",
    ],
  };
  const init = {
    depot: [true, false, false],
    reservation: [true, 1, 1, 1499, 1500],
    transmission: [false, false, true, true, true],
  };
  const valeurs = structuredClone(init),
    brouillons = {};
  let machine,
    numero = 0,
    revision = 0,
    fichier = "depot",
    étape = 0,
    phase = 0,
    dernier = null;
  const calculs = new Map();
  const journal = [];
  const { colorer, miroir, vue } = editeurSiAlors(ed, {
    regle: () => fichier !== "service",
    barre: racine.querySelector(".rl-nom"),
  });
  function panne(texte) {
    machine?.terminate();
    machine = null;
    for (const { minuterie, fin } of calculs.values()) {
      clearTimeout(minuterie);
      fin({ erreur: texte });
    }
    calculs.clear();
  }
  function calculer(donnees) {
    return new Promise((fin) => {
      const id = ++numero;
      calculs.set(id, {
        fin,
        minuterie: setTimeout(
          () =>
            panne("Calcul trop long. Réessayez avec un fichier plus court."),
          12000,
        ),
      });
      try {
        machine ??= new Worker("/calcul.mjs");
        machine.onmessage = ({ data }) => {
          const entree = calculs.get(data.id);
          if (!entree) return;
          calculs.delete(data.id);
          clearTimeout(entree.minuterie);
          entree.fin(data.resultat);
        };
        machine.onerror = () =>
          panne("Impossible de démarrer le moteur local. Réessayez.");
        machine.postMessage({ id, ...donnees });
      } catch {
        panne("Le navigateur a bloqué le calcul local.");
      }
    });
  }
  function entree(n, ligne) {
    const v = ligne.map((x) =>
      typeof x === "boolean" ? (x ? "vrai" : "faux") : String(x),
    );
    return sourcesRelais.csv[n].split("\n")[0] + "\nS17," + v.join(",") + "\n";
  }
  const appliquer = (nom, ligne, code = sourcesRelais[nom]) =>
    calculer({
      source: code,
      csv: entree(nom, ligne),
      base: "",
      expliquer: true,
    });
  const dedup = () =>
    racine.querySelector('input[name="rl-dedup"]:checked').value === "oui";
  const nomSource = (n) => (n === "service" ? "principal" : n) + ".sialors";

  // Le parcours est indépendant des brouillons. Ses décisions proviennent
  // des mêmes fichiers SiAlors que les exercices du dessous.
  function cadre(n, sansRecu = false) {
    const oui = dedup();
    switch (n) {
      case 0:
        return [
          "pret",
          "Station",
          "Le bulletin est prêt",
          "Atlas et Orion sont deux machines qui partagent un registre. Envoyez la mesure à Atlas avec une clé choisie par la station.",
          "Déposer sur Atlas",
          0,
          "En attente",
        ];
      case 1:
        return [
          "depot",
          "Atlas",
          "Enregistré une fois",
          "Atlas valide ensemble la mesure, son reçu et le message à transmettre. Coupez la liaison dès que le message part, avant que la station ait reçu sa réponse.",
          "Couper la liaison",
          0,
          "À envoyer",
          "depot",
          [true, false, false],
        ];
      case 2:
        return [
          "coupe",
          "Panne",
          "La réponse est perdue",
          "Atlas a engagé l’envoi et s’est arrêté. La station ignore si la mesure est enregistrée. Elle peut présenter à Orion la même clé, avec le même relevé.",
          "Interroger Orion",
          1,
          "Inconnue",
          "transmission",
          [false, false, false, oui, true],
        ];
      case 3:
        return [
          "retrouve",
          "Orion",
          "Le reçu est retrouvé",
          "Orion lit le reçu R17 dans le registre. Il n’ajoute aucune mesure. Atlas avait réservé le message pour 1 500 ms. Cette durée s’appelle le bail.",
          "Atteindre 1 500 ms",
          1,
          "En attente",
          "depot",
          [true, true, true],
        ];
      case 4:
        return [
          "expire",
          "Réservation",
          "Le bail a expiré",
          "Le temps est écoulé. Orion peut examiner le travail laissé par Atlas. Il doit tenir compte de l’envoi déjà engagé.",
          "Examiner l’envoi",
          1,
          "À vérifier",
          "reservation",
          [true, 1, 1, 1500, 1500],
        ];
      case 5:
        return oui
          ? [
              "confirme",
              "Clé reconnue",
              "Un seul bulletin compté",
              "Orion a repris le message avec la même clé de livraison. L’observatoire reconnaît le bulletin et confirme sa réception. Les deux tentatives correspondent à une seule mesure.",
              "Faire répondre Atlas en retard",
              2,
              "Confirmée",
              "transmission",
              [false, false, true, true, true],
            ]
          : [
              "doute",
              "Sans déduplication",
              "Livraison incertaine",
              "Un second envoi pourrait créer un doublon. Orion attend. Après avoir arrêté l’ancien envoi, vérifiez le registre de l’observatoire. Choisissez ce que vous y constatez.",
              "Reçu retrouvé",
              1,
              "Incertaine",
              "transmission",
              [false, false, true, false, true],
            ];
      case 6:
        return oui
          ? [
              "tardif",
              "Réponse tardive",
              "Atlas ne peut plus valider",
              "Atlas présente la génération 1. Orion a déjà validé la génération 2. L’ancienne réponse est écartée. Désactivez la reconnaissance des doublons pour explorer l’autre chemin.",
              "Essayer sans déduplication",
              2,
              "Confirmée",
              "reservation",
              [true, 1, 2, 1510, 3000],
            ]
          : sansRecu
            ? [
                "renvoi",
                "Absence vérifiée",
                "Un nouvel envoi autorisé",
                "L’observatoire a vérifié l’absence du premier bulletin. L’exploitant peut autoriser une reprise avec les droits actuels. L’observatoire confirme alors un seul effet.",
                "Essayer avec déduplication",
                2,
                "Confirmée",
                "transmission",
                [false, false, false, false, true],
              ]
            : [
                "manuel",
                "Reçu vérifié",
                "Confirmé sans renvoyer",
                "Le reçu distant prouve que le bulletin est arrivé. L’exploitant clôt le message avec son numéro de génération. L’observatoire ne reçoit rien de plus.",
                "Essayer avec déduplication",
                1,
                "Confirmée",
                "transmission",
                [true, false, true, false, true],
              ];
    }
  }

  async function avancer(n, sansRecu = false) {
    const tour = ++phase;
    const clavier = [suiv, absent].includes(document.activeElement);
    const [etat, lieu, titre, texte, libelle, envois, livraison, nom, v] =
      cadre(n, sansRecu);
    $("rl-erreur").hidden = true;
    let ligne;
    if (nom) {
      suiv.disabled = absent.disabled = true;
      const r = await appliquer(nom, v);
      if (tour !== phase) return;
      suiv.disabled = absent.disabled = false;
      ligne = r.bilan?.details[0]?.apres?.ligne;
      if (!ligne || r.erreur) {
        $("rl-erreur").textContent =
          r.erreur || "La règle n’a pas abouti. Réessayez.";
        $("rl-erreur").hidden = false;
        return;
      }
    }
    étape = n;
    dernier = nom ? { nom, v } : null;
    $("rl-plan").dataset.etat = etat;
    $("rl-etape").textContent = String(n + 1).padStart(2, "0") + " / " + lieu;
    $("rl-titre").textContent = titre;
    $("rl-texte").textContent = texte;
    $("rl-recu").textContent =
      n === 0 ? "En attente" : n === 2 ? "En base" : "R17";
    $("rl-depots").textContent = n === 0 ? "0" : "1";
    $("rl-envois").textContent = String(envois);
    $("rl-livraison").textContent = livraison;
    suiv.textContent = libelle;
    suiv.disabled = absent.disabled = false;
    absent.hidden = etat !== "doute";
    debut.hidden = n === 0;
    rejouer.hidden = !nom;
    $("rl-fichier").textContent = nom
      ? nomSource(nom) + " · L." + ligne
      : "Relevé du Col";
    $("rl-source").textContent = nom
      ? sourcesRelais[nom].split("\n")[ligne - 1].trim()
      : '{"code":"S17", "station":"Col", "pluie":6.25}';
    const li = document.createElement("li");
    li.textContent =
      titre + (nom ? " · " + nomSource(nom) + ", ligne " + ligne : "");
    if (!n) {
      $("rl-journal").replaceChildren();
      journal.length = 0;
    }
    $("rl-journal").append(li);
    // Les données de la scène sont fixes. Ne jamais sérialiser le
    // contenu de l’éditeur ou le DOM de la page dans le journal.
    journal.push({
      etape: n + 1,
      etat,
      titre,
      depots: n === 0 ? 0 : 1,
      envois,
      livraison,
      ...(nom ? { fichier: nomSource(nom), ligne } : {}),
    });
    if (
      clavier &&
      [document.body, suiv, absent].includes(document.activeElement)
    )
      suiv.focus({ preventScroll: true });
  }

  suiv.addEventListener("click", () => {
    if (étape < 6) {
      avancer(étape + 1);
      return;
    }
    const suivant = racine.querySelector(
      'input[name="rl-dedup"]:not(:checked)',
    );
    suivant.checked = true;
    avancer(0);
  });
  absent.addEventListener("click", () => avancer(6, true));
  debut.addEventListener("click", () => {
    avancer(0);
    suiv.focus({ preventScroll: true });
  });
  tous('input[name="rl-dedup"]').forEach((r) =>
    r.addEventListener("change", () => avancer(0)),
  );

  function afficher(bilan, decision, detail) {
    $("rl-bilan").textContent = bilan;
    $("rl-decision").textContent = decision;
    $("rl-detail").textContent = detail;
  }
  function marquer(n) {
    colorer(n);
    const cible = miroir.children[n - 1];
    if (cible) {
      ed.scrollTop = Math.max(0, cible.offsetTop - ed.clientHeight * 0.45);
      ed.scrollLeft = 0;
      vue();
    }
  }
  async function executer() {
    const tour = ++revision,
      n = fichier,
      donnees = valeurs[n];
    if (
      n !== "service" &&
      donnees.some(
        (x) =>
          typeof x !== "boolean" &&
          (!Number.isSafeInteger(x) || x < 0 || x > 999999999),
      )
    ) {
      lancer.disabled = false;
      afficher(
        "Entrée à vérifier",
        "Entier attendu",
        "Utilisez une valeur de 0 à 999 999 999.",
      );
      colorer();
      return;
    }
    lancer.disabled = true;
    afficher("Moteur WebAssembly", "Calcul en cours…", "");
    const r = await (n === "service"
      ? calculer({ programme: ed.value, verifier: true, modules: {} })
      : appliquer(n, donnees, ed.value));
    if (tour !== revision) return;
    lancer.disabled = false;
    if (r.erreur || r.limite) {
      const ligne =
        r.ligne || Number((r.erreur || "").match(/ligne (\d+)/i)?.[1]);
      afficher(
        "À corriger",
        ligne ? "Ligne " + ligne : "Vérifiez le code",
        r.erreur || r.limite,
      );
      marquer(ligne || 0);
      return;
    }
    if (n === "service") {
      colorer();
      afficher(
        "Vérification locale",
        r.service ? "Service valide" : "Programme valide",
        (r.droits || []).join("\n") +
          "\nAucun port ni accès à la base n’a été ouvert.",
      );
      return true;
    }
    const d = r.bilan?.details[0]?.apres;
    if (!d) {
      afficher(
        "À vérifier",
        "Aucune décision",
        "Rétablissez le fichier et réessayez.",
      );
      return;
    }
    const tests = r.tests || [],
      ok = tests.filter((x) => x.ok).length;
    const consequence =
      d.action === "conserver"
        ? n === "depot"
          ? "Le client retrouve le reçu existant."
          : n === "reservation"
            ? "La réservation reste valable."
            : "Aucun nouvel envoi."
        : d.action === "vérifier"
          ? n === "depot"
            ? "Le contenu a changé. La clé est en conflit."
            : n === "reservation"
              ? "Vérifiez le titulaire."
              : "Attendez une preuve de livraison ou d’absence."
          : d.proposition;
    const motif =
      ed.value === sourcesRelais[n]
        ? consequence
        : ed.value.split("\n")[d.ligne - 1]?.trim();
    const erreur = tests.find((x) => !x.ok);
    afficher(
      "Ligne " +
        d.ligne +
        " · " +
        ok +
        "/" +
        tests.length +
        " exemples réussis",
      d.proposition || d.action[0].toUpperCase() + d.action.slice(1),
      [
        motif === d.proposition
          ? ed.value.split("\n")[d.ligne - 1]?.trim()
          : motif,
        erreur ? "Exemple à revoir · " + erreur.nom : "",
      ]
        .filter(Boolean)
        .join("\n"),
    );
    marquer(d.ligne);
  }
  function choisir(n, ligne = 0) {
    if (fichier !== n) brouillons[fichier] = ed.value;
    fichier = n;
    ed.value = brouillons[n] ?? sourcesRelais[n];
    ed.setAttribute("aria-label", "Contenu de " + nomSource(n));
    ed.scrollTop = ed.scrollLeft = 0;
    $("rl-nom").textContent = nomSource(n);
    $("rl-question").textContent = titres[n];
    lancer.textContent = n === "service" ? "Vérifier" : "Exécuter";
    tous("[data-rl-fichier]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.rlFichier === n)),
    );
    $("rl-champs").replaceChildren();
    if (n === "service") {
      const p = document.createElement("p");
      p.textContent =
        "Vérifiez la syntaxe, les types et les permissions. La section suivante explique le rôle de chaque déclaration.";
      $("rl-champs").append(p);
    } else {
      champs[n].forEach((titre, i) => {
        const label = document.createElement("label"),
          input = document.createElement("input");
        const v = valeurs[n][i],
          booleen = typeof v === "boolean";
        input.type = booleen ? "checkbox" : "number";
        if (booleen) input.checked = v;
        else {
          input.min = 0;
          input.max = 999999999;
          input.step = 1;
          input.value = v;
        }
        label.append(titre, input);
        input.addEventListener("input", () => {
          valeurs[n][i] = booleen ? input.checked : input.valueAsNumber;
          executer();
        });
        $("rl-champs").append(label);
      });
    }
    colorer();
    const calcul = executer(),
      numeroCalcul = revision;
    calcul.then((valide) => {
      if (!valide || !ligne || fichier !== n || numeroCalcul !== revision)
        return;
      const modele = sourcesRelais[n].split("\n")[ligne - 1].trim();
      const dansLeBrouillon = ed.value.split("\n").map((l) => l.trim());
      const position = dansLeBrouillon.indexOf(modele);
      if (position !== -1 && position === dansLeBrouillon.lastIndexOf(modele)) {
        marquer(position + 1);
      } else {
        $("rl-detail").textContent +=
          "\nCette ligne du modèle a été modifiée ou déplacée dans plusieurs blocs. Votre code est conservé.";
      }
    });
  }
  ed.addEventListener("input", () => {
    revision++;
    lancer.disabled = false;
    brouillons[fichier] = ed.value;
    colorer();
    afficher(
      "Code modifié",
      fichier === "service" ? "À vérifier" : "À exécuter",
      "Le résultat précédent a été effacé.",
    );
  });
  lancer.addEventListener("click", executer);
  $("reset-r2").addEventListener("click", () => {
    delete brouillons[fichier];
    if (init[fichier]) valeurs[fichier] = [...init[fichier]];
    choisir(fichier);
  });
  function telecharger(nom, texte, mime) {
    const a = document.createElement("a");
    a.download = nom;
    a.href = URL.createObjectURL(
      new Blob([texte], { type: mime + ";charset=utf-8" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  $("export-r2").addEventListener("click", () =>
    telecharger(nomSource(fichier), ed.value, "text/plain"),
  );
  $("rl-suivi").addEventListener("click", () => {
    const rapport = {
      simulation: true,
      edition: racine.dataset.editionRelais,
      deduplication: dedup(),
      etapes: journal,
    };
    telecharger(
      "suivi-simule.json",
      JSON.stringify(rapport, null, 2) + "\n",
      "application/json",
    );
  });
  tous("[data-rl-fichier]").forEach((b) =>
    b.addEventListener("click", () => choisir(b.dataset.rlFichier)),
  );
  function viser() {
    $("rl-labo").focus({ preventScroll: true });
    $("rl-labo").scrollIntoView({ block: "start" });
  }
  rejouer.addEventListener("click", () => {
    if (!dernier) return;
    valeurs[dernier.nom] = [...dernier.v];
    choisir(dernier.nom);
    viser();
  });
  tous("[data-rl-lire]").forEach((b) =>
    b.addEventListener("click", () => {
      choisir("service", Number(b.dataset.rlLire));
      viser();
    }),
  );
  choisir("depot");
  avancer(0);
}
