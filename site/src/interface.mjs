import { couleur } from "./lecture.mjs";
import { preparerRecherche, rechercher } from "./recherche.mjs";
import "./annexes.mjs";
import { seuils } from "./seuils.mjs";
import "./mesurer.mjs";
import { cas, source } from "./cas.mjs";
const q = (s) => document.querySelector(s);
if (q(".measure")) {
  const messages = {
    1: [
      "Trois demandes changent de file. Quatre sont prioritaires au lieu d’une.",
      "Même la demande #42 dépasse une heure. La demande #46 reste dans la file normale car un conseiller a répondu.",
    ],
    2: [
      "Deux demandes changent de file. Trois sont prioritaires au lieu d’une.",
      "La demande #43 attend depuis deux heures pile. Le robot a répondu, mais la personne attend toujours un conseiller. La demande #47 reste à vérifier, car on ignore qui a répondu.",
    ],
    3: [
      "Une demande change de file. Deux sont prioritaires au lieu d’une.",
      "Seule la demande #44 change. La demande #43 attend depuis deux heures, ce qui reste sous le seuil de trois heures.",
    ],
    4: [
      "Aucune demande ne change de file. Le délai est identique à la référence.",
      "La demande #45 est la seule à remplir les deux conditions. Elle attend depuis au moins quatre heures et aucun conseiller n’a répondu.",
    ],
  };
  const dossier = q("#dossier-etudie");
  function expliquer(h) {
    const choisi = seuils[h].lignes.find((l) => l.id === dossier.value);
    const motifs = {
      4: "On ne sait pas qui a répondu. La règle s’arrête avant d’examiner le délai.",
      5: "Un conseiller a répondu. L’attente ne suffit donc plus à changer la priorité.",
      6:
        "Aucun conseiller n’a répondu et le délai de " +
        h +
        " h est atteint. La règle propose de traiter la demande en priorité.",
      7:
        "Le délai de " +
        h +
        " h n’est pas encore atteint. La demande garde sa place.",
    };
    q("#diagnostic").textContent =
      "Ligne " + choisi.ligne + " · " + motifs[choisi.ligne];
    const c = cas.find((c) => c.id === "support");
    const lignes = source(c)
      .split("\n\n")[0]
      .replace(">= 2 h", ">= " + h + " h")
      .split("\n");
    const code = q("#regle-priorite");
    code.replaceChildren();
    lignes.forEach((libelle, i) => {
      const l = document.createElement("span");
      l.append(couleur(libelle));
      l.dataset.numero = i + 1;
      if (i + 1 === choisi.ligne) l.className = "retenue";
      code.append(l);
    });
  }
  dossier.onchange = () =>
    expliquer(Number(q("[data-delay][aria-pressed=true]").dataset.delay));
  function changer(h) {
    expliquer(h);
    const s = seuils[h];
    q("#nombre").textContent = s.changements;
    q("#prochain").textContent = "Avec " + h + " h";
    q("#verdict").textContent = messages[h][0];
    q("#lecture").textContent = messages[h][1];
    q(".transfert").href = "/formation?projet=atelier&cas=support&seuil=" + h;
    for (const b of document.querySelectorAll("[data-delay]"))
      b.setAttribute("aria-pressed", String(+b.dataset.delay === h));
    const rows = document.querySelectorAll(".tickets tbody tr");
    s.lignes.forEach(({ etat }, i) => {
      const row = rows[i];
      const change = seuils[4].lignes[i].etat !== etat;
      row.classList.toggle("change", change);
      row.lastElementChild.textContent = (change ? "↑ " : "") + etat;
    });
  }
  document
    .querySelectorAll("[data-delay]")
    .forEach((b) =>
      b.addEventListener("click", () => changer(+b.dataset.delay)),
    );
  changer(2);
  for (const b of document.querySelectorAll("[data-delay]")) b.disabled = false;
}
if (q("#recherche")) {
  const input = q("#recherche"),
    list = q("#famille");
  const index = preparerRecherche(
    [...document.querySelectorAll("[data-group]")].map((row) => ({
      row,
      nom: row.querySelector("strong").textContent,
      mots:
        [...row.querySelectorAll("span")].map((n) => n.textContent).join(" ") +
        " " +
        new URL(row.href).searchParams.get("exemple"),
    })),
  );
  const precedent = q("#cas-avant"),
    suivant = q("#cas-apres");
  const taille = 8;
  let debut = 0;
  function filtre(decalage = 0) {
    const correspondances = rechercher(index, input.value).filter(
      ({ row }) => !list.value || list.value === row.dataset.group,
    );
    const total = correspondances.length;
    debut = decalage
      ? Math.max(
          0,
          Math.min(debut + decalage, Math.floor((total - 1) / taille) * taille),
        )
      : 0;
    const extrait = new Set(correspondances.slice(debut, debut + taille));
    for (const fiche of index) fiche.row.hidden = !extrait.has(fiche);
    q("#total").textContent =
      total > taille
        ? debut +
          1 +
          " à " +
          (debut + extrait.size) +
          " sur " +
          total +
          " exemples"
        : total + " exemple" + (total > 1 ? "s" : "");
    q(".changer-cas").hidden = total <= taille;
    precedent.disabled = !debut;
    suivant.disabled = debut + taille >= total;
    if (decalage) {
      const bouton = decalage > 0 ? suivant : precedent;
      if (bouton.disabled)
        (decalage > 0 ? precedent : suivant).focus({ preventScroll: true });
      const grille = q(".directory");
      if (grille.getBoundingClientRect().top < 0)
        grille.scrollIntoView({ block: "start", behavior: "instant" });
    }
    q("#vide").hidden = total !== 0;
  }
  precedent.onclick = () => filtre(-taille);
  suivant.onclick = () => filtre(taille);
  input.oninput = () => filtre();
  list.onchange = () => filtre();
  q("#effacer").onclick = () => {
    input.value = "";
    list.value = "";
    filtre();
    input.focus();
  };
  filtre();
}
