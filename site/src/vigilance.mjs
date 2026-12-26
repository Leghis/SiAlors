import { sourcesVigilance } from "/sources-vigilance.mjs";

// Un travailleur par page. Toutes les réponses portent le numéro de l'essai.
// Invalider aussi au premier caractère saisi, avant la prochaine soumission.
const vg = (id) => document.getElementById("vg-" + id);
const groupeVG = (nom) => [
  ...document.querySelectorAll("[data-vg-" + nom + "]"),
];
const entierVG = (x) => x.toLocaleString("fr-FR");
const donneesVG = sourcesVigilance;
const modesVG = [
  vg("contexte").textContent,
  "Deux modèles locaux lisent le même message. Pouvez-vous laisser le dossier avancer ? Le droit de proposer doit encore être vérifié.",
];
let activiteVG = 0,
  casVG = 0,
  choixVG = 0,
  jourVG = 0,
  volumesVG = [];
let dernierVG,
  travailVG,
  essaiVG = 0,
  delaiVG;
const politiquesVG = [
  [
    "second",
    "reclamations-1",
    "Les deux modèles partagent neuf exemples. Le second ne regroupe pas les formes proches.",
  ],
  [
    "equilibre",
    "reclamations-2",
    "Le second modèle a quatre exemples par sujet. Il oriente davantage de demandes et laisse passer des erreurs.",
  ],
  [
    "inverse",
    "essai-inverse",
    "Panne simulée. On a inversé les exemples de livraison et de facture du second modèle pour tester le désaccord.",
  ],
];
function serieVG() {
  const suite = [[], [202], [202, 200, 198], [100]][jourVG];
  return [...donneesVG.base, ...suite].slice(-23);
}
function tracerVG(valeur) {
  const svg = vg("svg");
  const w = Math.max(250, Math.round(svg.getBoundingClientRect().width)),
    h = w < 480 ? 186 : 218;
  const maximum = Math.max(...volumesVG, valeur ?? 0);
  const haut = Math.ceil(maximum / 20) * 20;
  const marge = haut >= 1e6 ? 60 : 37;
  const xmax = w - (w < 380 ? 69 : 92),
    fin = w - 29;
  const x = (i) => marge + ((xmax - marge) * i) / 22;
  const y = (v) => h - 33 - (v * (h - 54)) / haut;
  const dessin = document.createDocumentFragment();
  const noeud = (type, attrs, texte) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", type);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (texte !== undefined) el.textContent = texte;
    dessin.append(el);
  };
  const axe = (n) =>
    n >= 1e9
      ? "1 Md"
      : n >= 1e6
        ? (n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " M"
        : n >= 10000
          ? Math.round(n / 1000) + " k"
          : entierVG(n);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("height", h);
  noeud("rect", {
    x: xmax + 7,
    y: 0,
    width: w - xmax - 7,
    height: h,
    rx: 9,
    class: "vg-futur",
  });
  for (const n of [0, haut / 2, haut]) {
    noeud("line", {
      x1: marge - 4,
      x2: w - 5,
      y1: y(n),
      y2: y(n),
      class: "vg-guide",
    });
    noeud("text", { x: marge - 10, y: y(n) + 4, "text-anchor": "end" }, axe(n));
  }
  noeud("polyline", {
    points: volumesVG.map((n, i) => [x(i), y(n)].join(",")).join(" "),
    class: "vg-observe",
  });
  if (valeur !== undefined) {
    noeud("line", {
      x1: xmax,
      x2: fin,
      y1: y(volumesVG.at(-1)),
      y2: y(valeur),
      class: "vg-projection",
    });
    noeud("circle", { cx: fin, cy: y(valeur), r: 5, class: "vg-estime" });
  }
  for (const [i, n] of volumesVG.entries())
    noeud("circle", {
      cx: x(i),
      cy: y(n),
      r: i === 22 ? 6 : w < 350 ? 1.65 : 2.7,
      class: i === 22 ? "vg-point" : "vg-jour",
    });
  noeud(
    "text",
    { x: marge - 6, y: h - 9 },
    w < 360 ? "J−22" : "Il y a 22 jours",
  );
  noeud("text", { x: xmax, y: h - 9, "text-anchor": "end" }, "Aujourd’hui");
  noeud("text", { x: w - 5, y: h - 9, "text-anchor": "end" }, "Demain");
  svg.replaceChildren(dessin);
  vg("description").textContent =
    `Trait plein · ${entierVG(volumesVG.at(-1))} aujourd’hui.` +
    (valeur === undefined
      ? ""
      : ` Pointillé · ${entierVG(valeur)} prévus demain.`);
  vg("jours").textContent =
    "Du plus ancien au plus récent, en demandes par jour. " +
    volumesVG.map(entierVG).join(" · ");
}
function indicateursVG(liste) {
  vg("chiffres").replaceChildren(
    ...liste.map(([label, valeur]) => {
      const n = document.createElement("div");
      const dt = document.createElement("dt"),
        dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = valeur;
      n.append(dt, dd);
      return n;
    }),
  );
}
function sourceVG(ligne, texte, versions) {
  vg("ligne").textContent = "Ligne " + ligne;
  vg("source").textContent = texte.split("\n")[ligne - 1].trim();
  vg("versions").textContent = versions;
  vg("justification").hidden = false;
}
function titreVG() {
  const debut = jourVG === 0 && volumesVG.at(-1) === 200;
  const pointe = jourVG === 3 && volumesVG.at(-1) === 100;
  const texte = activiteVG
    ? "Un message, deux avis"
    : debut
      ? "Les retours ont doublé"
      : pointe
        ? "Le pic est passé"
        : "Les retours évoluent";
  vg("titre").replaceChildren(
    texte,
    document.createElement("span"),
    document.createElement("br"),
    activiteVG ? "Et ensuite ?" : "Et demain ?",
  );
  vg("titre").querySelector("span").textContent = ".";
  vg("contexte").textContent = activiteVG
    ? modesVG[1]
    : debut
      ? modesVG[0]
      : `La boutique reçoit d’habitude 100 demandes par jour. Le dernier relevé en indique ${entierVG(volumesVG.at(-1))}. Faut-il modifier le planning ?`;
}
function previsionVG(r) {
  const d = r.diagnostic;
  tracerVG(d.valeur);
  vg("verdict").textContent = d.incertain ? "À vérifier" : "Prévision retenue";
  vg("conseil").textContent = {
    7: "Ajoutez des relevés avant de modifier le planning.",
    8: "Contrôlez le comptage. Un seul écart peut être une pointe isolée.",
    9: "Le changement se répète. Confirmez qu’il dure avant de modifier le planning.",
    10: "L’écart récent reste important. Vérifiez le pic et les doublons éventuels.",
    11: "Préparez le planning avec cette estimation. La boutique doit encore le valider.",
  }[r.avis.ligne];
  indicateursVG([
    ["Dernier jour", entierVG(d.dernier)],
    ["Médiane", entierVG(d.mediane)],
    ["Demain", entierVG(d.valeur)],
  ]);
  vg("explication").textContent =
    `Méthode retenue · ${d.methode}. ${d.suite === 0 ? "Aucun nouveau palier en cours." : d.suite === 1 ? "Un seul relevé atypique." : d.suite + " relevés consécutifs au nouveau niveau."} La médiane porte sur douze jours. La fourchette de ${entierVG(d.bas)} à ${entierVG(d.haut)} reprend le pire écart des ${d.temoins} contrôles. Elle ne garantit aucune couverture.`;
  sourceVG(
    r.avis.ligne,
    donneesVG.regle,
    `SiAlors ${r.moteur} · ${d.version} · ${d.politique}. ${d.motif || "Aucune alerte"}.`,
  );
}
function reponseVG(r) {
  const s = r.supervision,
    etat = r.etat;
  const score = (a) =>
    (a.classe === "securite" ? "sécurité" : a.classe || "sans classe") +
    " · " +
    a.score +
    "/100";
  for (const nom of ["local", "second"]) vg(nom).textContent = score(s[nom]);
  const [titre, conseil, actions] = {
    "en attente": [
      "Visa nécessaire",
      "Les avis concordent. Relisez le message avant de donner ou refuser le visa.",
      ["valider", "refuser"],
    ],
    "à relire": [
      "À relire",
      "Le dossier reste en attente d’une personne. Impossible de donner un visa sur ces avis.",
      [],
    ],
    validé: [
      "Visa donné",
      "À la reprise, SiAlors contrôlera une dernière fois le droit et la durée de validité.",
      ["reprendre", "retirer", "expirer", "revoquer"],
    ],
    refusé: ["Visa refusé", "La demande s’arrête ici.", []],
    révoqué: [
      "Visa révoqué",
      "Le visa ne peut plus servir à reprendre le dossier.",
      [],
    ],
    "droit retiré": [
      "Droit retiré",
      "Le relecteur n’est plus habilité. SiAlors bloque la reprise avant l’outil.",
      [],
    ],
    expiré: [
      "Avis expirés",
      "Les cinq minutes sont écoulées. Il faut demander de nouveaux avis.",
      [],
    ],
    terminé: r.nouveau
      ? [
          "Proposition obtenue",
          r.avis.proposition + ". L’application reste responsable de la suite.",
          ["etat", "reprendre"],
        ]
      : [
          "Résultat relu",
          r.avis.proposition + ". La lecture du reçu ne relance aucun outil.",
          ["reprendre"],
        ],
    "déjà traité": [
      "Déjà traité",
      "Le visa a déjà servi. Cette deuxième reprise est bloquée.",
      ["etat"],
    ],
  }[etat];
  vg("verdict").textContent = titre;
  vg("conseil").textContent = conseil;
  indicateursVG([
    ["Seuil", s.minimum + "/100"],
    ["Durée", "5 min"],
    ["Appel", r.nouveau ? s.outil : "aucun"],
  ]);
  vg("explication").textContent =
    `Motif initial · ${s.motif}. ${donneesVG.messages[casVG][2]}`;
  sourceVG(
    r.avis.ligne,
    donneesVG.local,
    `SiAlors ${r.moteur} · ${s.politique} · émis le ${new Date(s.local.emis * 1000).toISOString()}. Modèle enrichi · ${s.local.version}. Second avis · ${s.second.version}.`,
  );
  vg("actions").hidden = false;
  for (const b of groupeVG("action")) {
    const op = b.dataset.vgAction;
    b.hidden = op !== "lancer" && !actions.includes(op);
    b.disabled = false;
  }
}

function effacerVG(statut) {
  clearTimeout(delaiVG);
  dernierVG = null;
  essaiVG++;
  vg("verdict").textContent = statut;
  for (const id of [
    "conseil",
    "chiffres",
    "explication",
    "ligne",
    "source",
    "versions",
    "local",
    "second",
    "erreur",
  ])
    vg(id).textContent = "";
  vg("export").disabled = true;
  vg("justification").hidden = true;
  vg("nombre").removeAttribute("aria-invalid");
  for (const b of groupeVG("action")) b.disabled = true;
  if (!activiteVG) tracerVG();
}
function panneVG() {
  travailVG?.terminate();
  travailVG = null;
  effacerVG("Calcul interrompu");
  vg("actions").hidden = true;
  vg("conseil").textContent =
    "Sélectionnez à nouveau un scénario pour réessayer. Si le problème persiste, rechargez la page dans un navigateur récent.";
}
function calculVG(operation) {
  titreVG();
  const action = document.activeElement?.hasAttribute("data-vg-action");
  effacerVG("Calcul en cours…");
  const id = essaiVG;
  const q = { operation };
  const [cle, politique] = politiquesVG[choixVG];
  if (operation === "prevoir")
    Object.assign(q, {
      programme: donneesVG.retours,
      regle: donneesVG.regle,
      volumes: volumesVG,
    });
  if (operation === "lancer")
    Object.assign(q, {
      programme: donneesVG.local,
      message: donneesVG.messages[casVG][1],
      second: donneesVG[cle],
      politique,
    });
  try {
    travailVG ??= new Worker("/calcul.mjs");
    travailVG.onerror = panneVG;
    delaiVG = setTimeout(panneVG, 20000);
    travailVG.onmessage = ({ data }) => {
      if (data.id !== essaiVG) return;
      clearTimeout(delaiVG);
      const r = data.resultat;
      if (!r || r.erreur || !r.avis) return panneVG();
      try {
        if (activiteVG) reponseVG(r);
        else previsionVG(r);
        dernierVG = activiteVG
          ? {
              simulation: true,
              operation,
              message: donneesVG.messages[casVG][1],
              ...r,
            }
          : { simulation: true, operation, volumes: volumesVG, ...r };
        vg("export").disabled = false;
        if (action) vg("verdict").focus({ preventScroll: true });
      } catch {
        panneVG();
      }
    };
    travailVG.postMessage({ id, vigilance: q });
  } catch {
    panneVG();
  }
}
function selectionVG(nom, i) {
  groupeVG(nom).forEach((b, k) =>
    b.setAttribute("aria-pressed", String(i === k)),
  );
}
function ouvrirVG() {
  vg("observer").hidden = !!activiteVG;
  vg("lettre").hidden = !activiteVG;
  vg("actions").hidden = true;
  vg("justification").open = false;
  if (activiteVG) {
    vg("message").textContent = "« " + donneesVG.messages[casVG][1] + " »";
    vg("precaution").textContent = politiquesVG[choixVG][2];
    calculVG("lancer");
  } else {
    selectionVG("serie", jourVG);
    volumesVG = serieVG();
    vg("nombre").value = volumesVG.at(-1);
    calculVG("prevoir");
  }
}
for (const nom of ["mode", "serie", "cas", "politique"]) {
  groupeVG(nom).forEach((b, i) =>
    b.addEventListener("click", () => {
      selectionVG(nom, i);
      if (nom === "mode") activiteVG = i;
      if (nom === "serie") jourVG = i;
      if (nom === "cas") casVG = i;
      if (nom === "politique") choixVG = i;
      ouvrirVG();
    }),
  );
}
for (const b of groupeVG("action"))
  b.addEventListener("click", () => calculVG(b.dataset.vgAction));
vg("verdict").tabIndex = -1;
vg("nombre").addEventListener("input", () => {
  effacerVG("Recalcul nécessaire");
  vg("conseil").textContent =
    "Validez le dernier relevé pour afficher la nouvelle prévision.";
  vg("description").textContent =
    "Historique du dernier calcul. Le nouveau relevé reste à valider.";
});
vg("form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const brut = vg("nombre").value.trim();
  if (!/^(?:0|[1-9][0-9]{0,9})$/.test(brut) || Number(brut) > 1000000000) {
    effacerVG("Relevé invalide");
    vg("erreur").textContent =
      "Saisissez un entier de 0 à 1 milliard, sans espace ni signe.";
    vg("nombre").setAttribute("aria-invalid", "true");
    vg("nombre").focus();
    return;
  }
  volumesVG = [...serieVG().slice(0, -1), Number(brut)];
  selectionVG("serie", volumesVG.at(-1) === serieVG().at(-1) ? jourVG : -1);
  calculVG("prevoir");
});
vg("export").addEventListener("click", () => {
  if (!dernierVG) return;
  const lien = document.createElement("a");
  lien.href = URL.createObjectURL(
    new Blob([JSON.stringify(dernierVG, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  lien.download = activiteVG ? "reclamation.json" : "prevision.json";
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 15000);
});
// Seule la largeur sert au tracé. La hauteur dépend de la légende et du
// SVG. Écrire pendant la notification de taille rebouclerait sous WebKit.
let largeurVG = 0,
  dessinVG;
new ResizeObserver(([entree]) => {
  const largeur = Math.round(entree.contentRect.width);
  if (largeur === largeurVG) return;
  largeurVG = largeur;
  cancelAnimationFrame(dessinVG);
  if (!largeur) return;
  dessinVG = requestAnimationFrame(() => {
    if (activiteVG || !volumesVG.length) return;
    tracerVG(dernierVG?.diagnostic?.valeur);
    if (vg("nombre").value.trim() !== String(volumesVG.at(-1)))
      vg("description").textContent =
        "Historique du dernier calcul. Le nouveau relevé reste à valider.";
  });
}).observe(vg("observer"));
if (new URLSearchParams(location.search).get("activite") === "reclamation") {
  activiteVG = 1;
  selectionVG("mode", 1);
}
ouvrirVG();
