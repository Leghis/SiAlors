// Côté serveur uniquement. La boutique associe un compte SiAlors à un magasin.
// L'identité du client final vient de la session de la boutique.
function identifiant(code) {
  if (typeof code !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(code))
    throw Error("Identifiant de dossier invalide.");
  return code;
}

function jour(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d\d-\d\d$/.test(iso))
    throw Error("Jour civil attendu.");
  const d = new Date(iso + "T00:00:00Z");
  if (
    !Number.isFinite(d.getTime()) ||
    d.toISOString().slice(0, 10) !== iso ||
    iso.startsWith("0000")
  )
    throw Error("Jour civil inexistant.");
  return d.getTime() / 86400000;
}

// Les dates et les centimes ont été enregistrés sur le serveur. La date de
// demande reste celle de la première tentative, y compris lors d'une reprise.
export function preparerRetour(client, commande, demande) {
  if (
    !commande ||
    !client ||
    commande.client !== client ||
    demande.commande !== commande.code
  )
    throw Error("Commande inaccessible.");
  const jours = jour(demande.jour) - jour(commande.livraison);
  if (jours < 0) throw Error("Commande non livrée.");
  const { centimes } = commande;
  if (!Number.isSafeInteger(centimes) || centimes < 0 || centimes > 999999999)
    throw Error("Prix en centimes hors des limites de la boutique.");
  // Sur cette plage de prix, le passage en JSON restitue chaque centime.
  return {
    code: identifiant(demande.code),
    commande: identifiant(commande.code),
    montant: centimes / 100,
    jours,
  };
}

export function serviceRetours({ jeton, port = 9091 }) {
  if (
    !Number.isInteger(port) ||
    port <= 0 ||
    port > 65535 ||
    typeof jeton !== "string" ||
    !jeton
  )
    throw Error("Configuration du service manquante.");
  const origine = "http://127.0.0.1:" + port;
  async function envoyer(chemin, cle, donnees) {
    const reponse = await fetch(origine + chemin, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + jeton,
        "Content-Type": "application/json",
        "Idempotency-Key": cle,
      },
      redirect: "error",
      signal: AbortSignal.timeout(3000),
      body: JSON.stringify(donnees),
    });
    if (!reponse.ok) {
      const erreur = Error(
        "Service de retours indisponible ou demande refusée.",
      );
      erreur.statut = reponse.status;
      throw erreur;
    }
    return reponse.json();
  }
  return {
    // À la livraison, envoyer seulement la référence et un libellé de produit.
    inscrireCommande({ code, article }) {
      return envoyer("/commandes", "commande-" + identifiant(code), {
        code,
        article,
      });
    },
    async demanderRetour(client, commande, demande) {
      const faits = preparerRetour(client, commande, demande);
      let recu;
      try {
        recu = await envoyer("/retours", "retour-" + faits.code, faits);
      } catch (erreur) {
        // En cas de réponse perdue, conserver la demande pour la rejouer à
        // l'identique. Sur un conflit ou un refus, examiner le dossier.
        return {
          suite:
            erreur.statut >= 400 && erreur.statut < 500
              ? "Examiner la demande"
              : "En attente de réponse",
        };
      }
      if (
        recu?.code !== faits.code ||
        !Number.isInteger(recu.ligne) ||
        recu.ligne < 1
      )
        return { suite: "Examiner la demande" };
      let suite = "Vérification par le support";
      if (recu.action === "proposer") {
        if (recu.motif === "Revue simplifiée")
          suite = "Ouvrir la revue simplifiée";
        if (recu.motif === "Hors délai") suite = "Demander un examen du délai";
      }
      return { suite, recu };
    },
  };
}
