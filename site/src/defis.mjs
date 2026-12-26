const q = (s) => document.querySelector(s);
const mettre = (id, v) => (q("#" + id).textContent = v);
const fmt = (v, n = 0) =>
  v.toLocaleString("fr-FR", {
    maximumFractionDigits: n,
    minimumFractionDigits: n,
  });
function barre(k, texte, ratio) {
  mettre("chiffre-" + k, texte);
  q("#bande-" + k).style.width = 100 * ratio + "%";
}
if (q("#duel")) {
  const cas = JSON.parse(q("#duel").dataset.duel);
  function maj() {
    const n = q("#coeurs-duel").value,
      m = q("#mesure-duel").value,
      actif = cas.find((c) => c.id === q("#choix-duel").value);
    const valeurs = (c) => [c.stats["SiAlors" + n][m], c.stats["Go" + n][m]];
    const [a, b] = valeurs(actif),
      max = Math.max(a, b);
    mettre("nom-duel", actif.nom);
    barre("sa", fmt(a, 4) + " ms", a / max);
    barre("go", fmt(b, 4) + " ms", b / max);
    const diff = 100 * (a / b - 1);
    mettre(
      "ecart-duel",
      Math.abs(diff) < 0.05
        ? "Les temps mesurés sont équivalents."
        : "SiAlors prend " +
            fmt(Math.abs(diff), 1) +
            " % de temps en " +
            (diff < 0 ? "moins" : "plus") +
            " sur cette série." +
            (Math.abs(diff) < 5 ? " L’écart est faible." : ""),
    );
    mettre(
      "legende-duel",
      (m === "p50" ? "Médiane" : "95ᵉ percentile") +
        " en ms · " +
        n +
        " processeur" +
        (n === "1" ? " logique" : "s logiques"),
    );
    for (const ligne of document.querySelectorAll("[data-ligne-duel]")) {
      const [a, b] = valeurs(cas.find((c) => c.id === ligne.dataset.ligneDuel));
      ligne.cells[1].textContent = fmt(a, 4);
      ligne.cells[2].textContent = fmt(b, 4);
    }
  }
  for (const s of document.querySelectorAll("#duel select")) s.onchange = maj;
  maj();
}
if (q("#langues")) {
  const series = JSON.parse(q("#langues").dataset.langues);
  function expliquer() {
    const n = Number(q("#seuil-defi").value),
      l = series.find((s) => s.id === q("#langue-defi").value);
    const [j, f, r] = l.valeurs[1 + n / 20],
      t = j + f + r;
    mettre("valeur-defi", n + " / 100");
    mettre("nom-langue", l.nom + " · " + fmt(t) + " demandes");
    for (const [k, x] of [
      ["base", l.valeurs[0][0]],
      ["nouveau", j],
    ])
      barre(k, fmt((100 * x) / t, 2) + " %", x / t);
    mettre(
      "qualite-defi",
      fmt(j) +
        " réponses justes, " +
        fmt(f) +
        " erreurs et " +
        fmt(r) +
        " relectures. Parmi les demandes orientées, " +
        fmt((100 * j) / (j + f), 2) +
        " % sont justes.",
    );
  }
  q("#seuil-defi").oninput = q("#langue-defi").onchange = expliquer;
  expliquer();
}
if (q("#enrichi")) {
  const input = q("#message-it"),
    seuil = q("#seuil-it");
  let worker,
    programme,
    tour = 0,
    alarme;
  const montrer = (x, y, msg) => {
    mettre("simple-it", x);
    mettre("enrichi-it", y);
    mettre("explication-it", msg);
  };
  function invalider() {
    tour++;
    clearTimeout(alarme);
    mettre("texte-it", "Message à comparer");
    montrer("—", "—", "Cliquez sur Comparer pour examiner cette demande.");
  }
  async function lancer() {
    const demande = input.value.trim(),
      n = seuil.value;
    invalider();
    const id = tour;
    if (!demande) {
      montrer("—", "—", "Écrivez une demande fictive.");
      return;
    }
    mettre("texte-it", demande);
    montrer("…", "…", "Calcul en cours dans cet onglet.");
    function erreur() {
      if (tour !== id) return;
      tour++;
      clearTimeout(alarme);
      worker?.terminate();
      worker = null;
      montrer(
        "—",
        "—",
        "Calcul interrompu. Réessayez avec une demande courte.",
      );
    }
    alarme = setTimeout(erreur, 18000);
    try {
      if (!programme) {
        const rep = await fetch("/assistance.sialors");
        if (!rep.ok) throw Error();
        programme = (await rep.text()).split("\n\n")[0];
      }
      if (tour !== id) return;
      worker ||= new Worker("/calcul.mjs");
      const resultats = [];
      worker.onerror = erreur;
      worker.onmessage = ({ data }) => {
        if (tour !== id || data.id !== id) return;
        const r = data.resultat,
          d = r?.bilan?.details?.[0]?.apres;
        const etape = r?.trace?.etapes.find((s) => s.type === "classification");
        if (!etape || !d) {
          erreur();
          return;
        }
        resultats.push(
          (d.proposition || "À relire") + " · " + etape.etat.split(" · ")[1],
        );
        if (resultats.length === 2) {
          clearTimeout(alarme);
          const prudence = r.trace.etapes.find((s) => s.type === "prudence");
          const msg = prudence
            ? "Relecture obligatoire. Le moteur a repéré " +
              (prudence.etat === "sujets incompatibles"
                ? "deux sujets incompatibles."
                : "une expression signalée.")
            : demande.toLowerCase() === "mon écran est cassé"
              ? d.proposition
                ? "Erreur observée. Cet écran relève d’un autre service. Essayez 70."
                : "Le seuil évite l’orientation erronée vers les accès."
              : "Le score mesure la préférence de chaque méthode. Les équipes proposées restent à confirmer.";
          montrer(...resultats, msg);
        }
      };
      for (const enrichi of [false, true]) {
        const source = (
          enrichi ? programme : programme.replace("demande enrichi", "demande")
        ).replace("message, 60)", "message, " + n + ")");
        worker.postMessage({
          id,
          base: "",
          expliquer: true,
          source,
          csv: 'id,message\n1,"' + demande.replaceAll('"', '""') + '"\n',
        });
      }
    } catch {
      erreur();
    }
  }
  input.oninput = invalider;
  input.onkeydown = (e) => {
    if (e.key === "Enter") lancer();
  };
  seuil.oninput = () => {
    mettre("valeur-it", seuil.value + " / 100");
    invalider();
  };
  seuil.onchange = lancer;
  for (const b of document.querySelectorAll("[data-it]"))
    b.onclick = () => {
      input.value = b.dataset.it;
      lancer();
    };
  q("#essayer-it").onclick = lancer;
}
