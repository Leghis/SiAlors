// Le lanceur de l'exemple fournit le compte éphémère par un canal local.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { serviceRetours, preparerRetour } from "./boutique.mjs";

const { port, jeton, panne } = JSON.parse(readFileSync(0, "utf8"));
const magasin = serviceRetours({ port, jeton });
const client = "client-demo";
const achat = {
  code: "C12",
  article: "Sac en toile",
  centimes: 12000,
  livraison: "2028-02-17",
  client,
};
const retour = { code: "R12", commande: "C12", jour: "2028-02-29" };
const soumettre = () => magasin.demanderRetour(client, achat, retour);
if (panne) {
  assert.deepEqual(await soumettre(), { suite: "En attente de réponse" });
  console.log("Service arrêté · demande en attente, aucun reçu inventé.");
} else {
  assert.deepEqual(preparerRetour(client, achat, retour), {
    commande: "C12",
    code: "R12",
    montant: 120,
    jours: 12,
  });
  await assert.rejects(
    magasin.demanderRetour("autre", achat, retour),
    /inaccessible/,
  );
  for (const jour of ["2028-02-16", "2028-02-30"])
    assert.throws(() => preparerRetour(client, achat, { ...retour, jour }));
  for (const centimes of [-1, 1.5, 1000000000, NaN])
    assert.throws(() => preparerRetour(client, { ...achat, centimes }, retour));
  await magasin.inscrireCommande(achat);
  // Le même identifiant a été réservé par le serveur pour les deux clics.
  const [un, deux] = await Promise.all([soumettre(), soumettre()]);
  assert.deepEqual(un, deux);
  assert.equal(un.suite, "Vérification par le support");
  assert.equal(un.recu.action, "vérifier");
  assert.equal(un.recu.ligne, 5);
  console.log("120,00 € · 12 jours · ligne", un.recu.ligne, "·", un.suite);
  const conflit = await magasin.demanderRetour(client, achat, {
    ...retour,
    jour: "2028-03-01",
  });
  assert.deepEqual(conflit, { suite: "Examiner la demande" });
  assert.deepEqual(await soumettre(), un);
  for (const [centimes, jours, ligne, suite] of [
    [10000, 30, 6, "Ouvrir la revue simplifiée"],
    [10001, 30, 5, "Vérification par le support"],
    [12000, 31, 4, "Demander un examen du délai"],
  ]) {
    const code = "C" + ligne,
      commande = { ...achat, code, centimes };
    await magasin.inscrireCommande(commande);
    const reponse = await magasin.demanderRetour(client, commande, {
      commande: code,
      code: "R" + ligne,
      jour: jours === 30 ? "2028-03-18" : "2028-03-19",
    });
    assert.equal(reponse.recu.ligne, ligne);
    assert.equal(reponse.suite, suite);
    console.log(
      (centimes / 100).toFixed(2).replace(".", ",") + " € ·",
      jours,
      "jours · ligne",
      ligne,
      "·",
      suite,
    );
  }
}
