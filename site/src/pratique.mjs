const q = (s) => document.querySelector(s);
const texte = (id, v) => {
  q(id).textContent = v;
};
let moteur,
  minuteur,
  tour = 0;
function annuler() {
  clearTimeout(minuteur);
  tour++;
}
function lancer(params, afficher) {
  annuler();
  const id = tour;
  const echec = () => {
    if (tour !== id) return;
    annuler();
    moteur?.terminate();
    moteur = null;
    afficher({
      erreur:
        "Calcul interrompu. Vérifiez le chargement du moteur, puis réessayez.",
    });
  };
  try {
    moteur ||= new Worker("/calcul.mjs");
    moteur.onerror = echec;
    minuteur = setTimeout(echec, 18000);
    moteur.onmessage = ({ data }) => {
      if (data.id !== tour || tour !== id) return;
      annuler();
      afficher(data.resultat);
    };
    moteur.postMessage({ ...params, id });
  } catch {
    echec();
  }
}
async function lire(f) {
  const r = await fetch(f);
  if (!r.ok) throw Error();
  const s = await r.text();
  if (s.length > 65536) throw Error();
  return s;
}
async function tri() {
  const phrase = q("#phrase"),
    seuil = q("#seuil-ia"),
    piste = q(".reglette");
  const [initial, boutique] = await Promise.all(
    ["/exemples/tri.sialors", "/boutique-modele.sialors"].map(lire),
  );
  let pro = true;
  document.querySelectorAll("[data-profil]").forEach(
    (b) =>
      (b.onclick = () => {
        pro = b.dataset.profil === "boutique";
        document
          .querySelectorAll("[data-profil]")
          .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        seuil.value = pro ? "60" : "80";
        texte(
          "#profil-tri",
          pro
            ? "24 phrases d’apprentissage et deux précautions."
            : "4 phrases, sans les précautions de la boutique.",
        );
        calcul();
      }),
  );

  function calcul() {
    annuler();
    const limite = Number(seuil.value),
      message = phrase.value.trim();
    texte("#note-seuil", limite + " / 100");
    piste.querySelector("i").style.left = limite + "%";
    document
      .querySelectorAll("[data-phrase]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.phrase === message),
      );
    const vide = (raison) => {
      texte("#score", "—");
      texte("#motif-ia", raison);
      texte("#service", "En attente");
      texte("#cause", "");
      piste.querySelector("div").style.width = "0%";
    };
    if (!message) return vide("Écrivez un message pour voir son classement.");
    minuteur = setTimeout(() => {
      lancer(
        {
          source: (pro ? boutique : initial)
            .split("\n\n")[0]
            .replace(
              pro ? "message, 60)" : "message, 80)",
              "message, " + limite + ")",
            ),
          csv:
            (pro ? 'id,message\nM1,"' : 'id,message,urgent\nM1,"') +
            message.replaceAll('"', '""') +
            (pro ? '"\n' : '",faux\n'),
          base: "",
          expliquer: true,
        },
        (r) => {
          const etape = r.trace?.etapes.find(
            (x) => x.type === "classification",
          );
          if (!etape) return vide(r.erreur || "Aucun résultat.");
          const garde = r.trace.etapes.find((x) => x.type === "prudence");
          const [motif, valeur] = etape.etat.split(" · "),
            score = Number(valeur.split("/")[0]);
          const avis = r.bilan.details[0].apres;
          texte("#score", score);
          piste.querySelector("div").style.width = score + "%";
          texte(
            "#motif-ia",
            garde
              ? garde.etat === "sujets incompatibles"
                ? "Deux sujets incompatibles. Une personne doit les départager."
                : "Une expression signalée demande une relecture, quel que soit le seuil."
              : score === 0
                ? "Aucun mot reconnu ou deux sujets à égalité."
                : score < limite
                  ? "Score sous le seuil de " +
                    limite +
                    ". La catégorie reste inconnue."
                  : "Sujet retenu · " +
                    motif +
                    ". Le score atteint le seuil de " +
                    limite +
                    ".",
          );
          texte("#service", avis.proposition || "À relire");
          texte(
            "#cause",
            "Ligne " +
              avis.ligne +
              " · " +
              (motif === "inconnu" || motif === "autre"
                ? "La règle demande une vérification humaine."
                : !pro &&
                    message === q("[data-phrase]:last-child").dataset.phrase
                  ? "Erreur de tri. Le modèle a ignoré la négation."
                  : "L’équipe est proposée. Rien n’est envoyé."),
          );
          q(".lecture-ia").dataset.etat = motif;
        },
      );
    }, 115);
  }
  document.querySelectorAll("[data-phrase]").forEach(
    (b) =>
      (b.onclick = () => {
        phrase.value = b.dataset.phrase;
        calcul();
      }),
  );
  phrase.oninput = seuil.oninput = calcul;
  calcul();
}
async function projet() {
  const ed = q("#source-projet"),
    btn = q("#tester-projet"),
    liste = q("#controles");
  const [a, b] = await Promise.all(
    ["tarif", "commande"].map((n) => lire("/projet/" + n + ".sialors")),
  );
  const depart = {
    tarif: a.replace("q * prix", "q + prix"),
    commande: b.replace(">= 2500", "> 2500"),
  };
  let sources = { ...depart },
    actif = "tarif";
  ed.fichiersSiAlors = () => [sources[actif==="tarif"?"commande":"tarif"]];
  function afficher(n, focus = true) {
    actif = n;
    ed.value = sources[n];
    texte("#nom-source", n + ".sialors");
    document
      .querySelectorAll("[data-fichier]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.fichier === n));
    if (focus) ed.focus();
  }
  function modif() {
    annuler();
    btn.disabled = false;
    liste.replaceChildren();
    texte("#retour-projet", "Vérification à lancer.");
    texte("#consigne-projet", "Les deux fichiers seront compilés ensemble.");
  }
  function nouveau(v) {
    if (
      (sources.tarif !== depart.tarif ||
        sources.commande !== depart.commande) &&
      !confirm("Remplacer les modifications des deux fichiers ?")
    )
      return;
    sources = { ...v };
    modif();
    afficher("tarif");
  }
  ed.disabled = btn.disabled = false;
  ed.oninput = () => {
    sources[actif] = ed.value;
    modif();
  };
  document
    .querySelectorAll("[data-fichier]")
    .forEach((b) => (b.onclick = () => afficher(b.dataset.fichier)));
  q("#retablir-projet").onclick = () => nouveau(depart);
  q("#blanc").onclick = () => nouveau({ tarif: "", commande: "" });
  q("#solution-projet").onclick = () => {
    const detail = q("#corrige-projet");
    detail.hidden = !detail.hidden;
    detail.open = !detail.hidden;
    texte(
      "#solution-projet",
      detail.open ? "Masquer le corrigé" : "Voir le corrigé",
    );
    if (detail.open) detail.querySelector("summary").focus();
  };
  document.querySelectorAll("[data-export]").forEach(
    (b) =>
      (b.onclick = () => {
        const a = document.createElement("a"),
          n = b.dataset.export;
        a.href = URL.createObjectURL(
          new Blob([sources[n]], { type: "text/plain;charset=utf-8" }),
        );
        a.download = n + ".sialors";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }),
  );
  btn.onclick = () => {
    btn.disabled = true;
    liste.replaceChildren();
    texte("#retour-projet", "Vérification en cours…");
    texte("#consigne-projet", "");
    lancer({ projet: sources }, (r) => {
      btn.disabled = false;
      if (r.erreur) {
        texte("#retour-projet", "Programme à corriger");
        texte("#consigne-projet", r.erreur);
      } else {
        const nb = r.controles.filter((c) => c.ok).length,
          erreurs = (r.tests || []).filter((t) => !t.ok);
        texte("#retour-projet", nb + " / 8 contrôles réussis");
        texte(
          "#consigne-projet",
          erreurs.length
            ? "Exemples intégrés à revoir · " +
                erreurs.map((t) => t.nom).join(", ")
            : nb === 8
              ? "Le tarif, le seuil, la permission et les refus sont validés. " +
                (r.tests?.length || 0) +
                " exemple(s) intégré(s) réussi(s)."
              : "Examinez les écarts. Un total juste sous le seuil doit rester inchangé.",
        );
        for (const c of r.controles) {
          const li = document.createElement("li");
          li.dataset.ok = c.ok;
          for (const v of [
            c.cas,
            c.ok
              ? "Validé · " + c.obtenu
              : "Attendu · " + c.attendu + " / Obtenu · " + c.obtenu,
          ]) {
            const p = document.createElement("span");
            p.textContent = v;
            li.append(p);
          }
          liste.append(li);
        }
      }
      q("#resultat-projet").focus({ preventScroll: true });
      q("#resultat-projet").scrollIntoView({ block: "start" });
    });
  };
  afficher("tarif", false);
}
const indisponible = "Fichier indisponible. Rechargez la page pour réessayer.";
if (q("#phrase"))
  tri().catch(() => {
    texte("#service", "Essai indisponible");
    texte("#motif-ia", indisponible);
  });
if (q("#source-projet"))
  projet().catch(() => texte("#retour-projet", indisponible));
