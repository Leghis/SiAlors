"use strict";
const $ = (id) => document.getElementById(id),
  formulaires = [...document.querySelectorAll("[data-post]")],
  vues = [...document.querySelectorAll("[data-lire]")];
let cle = "",
  generation = 0,
  enCours = false,
  ordre = 0,
  worker;
const envois = new WeakMap();
const headers = () => (cle ? { Authorization: "Bearer " + cle } : {});
const mettre = (el, texte) => {
  el.textContent = texte;
  return el;
};
function valider(champs, texte) {
  return new Promise((resolve) => {
    try {
      if (!worker) worker = new Worker("/_ui/validation.js");
      const id = ++ordre;
      const recevoir = (event) => {
        if (event.data.id === id) {
          clearTimeout(timer);
          worker.removeEventListener("message", recevoir);
          resolve(event.data.valide);
        }
      };
      const timer = setTimeout(() => {
        worker.removeEventListener("message", recevoir);
        resolve(null);
      }, 2500);
      worker.addEventListener("message", recevoir);
      worker.postMessage({ champs, texte, id });
    } catch {
      resolve(null);
    }
  });
}
function session(token, nom = "", role = "") {
  for (const section of document.querySelectorAll("[data-role]")) section.hidden = section.dataset.role!=="public" && section.dataset.role!==role;
  generation++;
  clearTimeout(session.expiration);
  if (token)
    session.expiration = setTimeout(
      () => {
        session("");
        mettre($("statut"), "Session expirée. Reconnectez-vous.");
      },
      15 * 60 * 1000,
    );
  cle = token;
  enCours = false;
  $("connexion").hidden = !!cle;
  $("identite").hidden = !cle;
  mettre($("identite").querySelector("strong"), nom);
  mettre(
    $("statut"),
    cle
      ? "Session ouverte pour quinze minutes."
      : "Les données privées nécessitent une connexion.",
  );
  for (const f of formulaires) {
    f.reset();
    f.querySelector("button").disabled = !cle || f.closest("[data-role]").hidden;
    mettre(f.querySelector("output"), "");
    envois.delete(f);
  }
  for (const v of vues) {
    delete v.dataset.contenu;
    v.querySelector("tbody,.barres").replaceChildren();
  }
  actualiser();
}
$("connexion").onsubmit = async (ev) => {
  ev.preventDefault();
  const f = ev.target,
    b = f.querySelector("button");
  b.disabled = true;
  try {
    const key = f.elements.namedItem("cle").value;
    f.reset();
    const r = await fetch("/_session", {
      method: "POST",
      headers: { Authorization: "Bearer " + key },
    });
    if (!r.ok) throw Error("Clé refusée. Réessayez avec une clé valide.");
    const v = await r.json();
    session(v.session, v.nom, v.role);
  } catch (e) {
    mettre($("statut"), e.message);
  } finally {
    b.disabled = false;
  }
};
$("sortir").onclick = () => {
  fetch("/_session", { method: "DELETE", headers: headers() }).catch(() => {});
  session("");
};
$("theme").onclick = () => {
  const racine = document.documentElement;
  racine.dataset.mode = racine.dataset.mode === "sombre" ? "clair" : "sombre";
};
function peindre(v, rows) {
  const contenu = JSON.stringify(rows);
  if (v.dataset.contenu === contenu) return;
  v.dataset.contenu = contenu;
  const zone = v.querySelector("tbody,.barres");
  zone.replaceChildren();
  mettre(
    v.querySelector(".vide"),
    rows.length ? "" : "Aucune donnée disponible.",
  );
  const colonnes = [...v.querySelectorAll("th")].map((c) => c.dataset.col),
    champ = v.dataset.champ;
  const max = champ ? Math.max(1, ...rows.map((r) => r[champ])) : 0;
  for (const r of rows) {
    if (champ) {
      const label = document.createElement("label"),
        barre = document.createElement("progress");
      barre.max = max;
      barre.value = Math.max(0, r[champ]);
      label.append(
        String(r.reference ?? Object.values(r)[0]),
        barre,
        r[champ] === 0 ? "Épuisé" : String(r[champ]),
      );
      zone.append(label);
    } else {
      const tr = document.createElement("tr");
      for (const [j, k] of colonnes.entries()) {
        const th = v.querySelectorAll("th")[j],
          devise = th.dataset.devise;
        const texte = devise
          ? new Intl.NumberFormat("fr-FR", {
              style: "currency",
              currency: devise,
            }).format(r[k] / 100)
          : k === "disponible" && r[k] === 0
            ? "Épuisé"
            : String(r[k]);
        const td = mettre(document.createElement("td"), texte);
        td.dataset.titre = th.textContent;
        if(k==="empreinte" && typeof r.code==="string") {
          const choisir = mettre(document.createElement("button"),"Reprendre ce dossier");
          choisir.type="button";
          choisir.addEventListener("click",()=> {
            for(const f of formulaires) {
              const empreinte=f.elements.namedItem("empreinte");
              if (empreinte && !f.closest("[data-role]").hidden) {
                empreinte.value=r.empreinte;
                f.elements.namedItem("code").value=r.code;
                f.querySelector("button").focus();
              }
            }
          });
          mettre(td,r[k].slice(0,10)+"… ");
          td.append(choisir);
        }
        tr.append(td);
      }
      zone.append(tr);
    }
  }
}
async function actualiser() {
  if (enCours || document.hidden) return;
  enCours = true;
  const g = generation;
  try {
    const commun = new Map();
    const visibles=vues.filter(v=>!v.closest("[data-role]").hidden);
    for (const v of visibles) {
      const path = v.dataset.lire;
      if (!commun.has(path))
        commun.set(
          path,
          fetch(path, {
            headers: headers(),
            signal: AbortSignal.timeout(5000),
          }).then((r) => (r.ok ? r.json() : [])),
        );
    }
    await Promise.all(
      visibles.map(async (v) => {
        const rows = await commun.get(v.dataset.lire);
        if (g === generation) peindre(v, rows);
      }),
    );
  } catch {
    if (g === generation)
      mettre(
        $("statut"),
        "Actualisation interrompue. Nouvelle tentative automatique.",
      );
  } finally {
    if (g === generation) enCours = false;
  }
}
for (const f of formulaires) {
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const b = f.querySelector("button"),
      o = f.querySelector("output"),
      g = generation;
    if (!cle || b.disabled) return;
    b.disabled = true;
    mettre(o, "Envoi en cours…");
    try {
      const obj = Object.create(null);
      for (const el of f.querySelectorAll("input")) {
        if (el.type === "number" && !Number.isSafeInteger(el.valueAsNumber))
          throw Error("Un nombre entier exact est requis.");
        obj[el.name] =
          el.type === "number"
            ? el.valueAsNumber
            : el.type === "checkbox"
              ? el.checked
              : el.value;
      }
      const texte = JSON.stringify(obj),
        ancien = envois.get(f);
      if (ancien && ancien.texte !== texte)
        throw Error(
          "Le résultat précédent est incertain. Rétablissez les valeurs et réessayez.",
        );
      const id = ancien?.id ?? crypto.randomUUID();
      const ok = await valider(f.dataset.schema, texte);
      if (g !== generation) return;
      if (ok === false)
        throw Error("Les champs ne respectent pas le contrat de l’action.");
      envois.set(f, { texte, id });
      const r = await fetch(f.dataset.post, {
        method: "POST",
        body: texte,
        headers: {
          ...headers(),
          "Content-Type": "application/json",
          "Idempotency-Key": id,
        },
        signal: AbortSignal.timeout(9000),
      });
      const rep = await r.json();
      if (g !== generation) return;
      if (r.status < 500) envois.delete(f);
      if (r.status === 403) {
        session("");
        mettre($("statut"), "Session expirée ou rôle insuffisant.");
        return;
      }
      mettre(
        o,
        r.ok
          ? "Enregistré · " +
              (rep.numero?.toString().slice(0, 10) ?? JSON.stringify(rep))
          : rep.erreur,
      );
    } catch (e) {
      if (g === generation)
        mettre(
          o,
          envois.has(f)
            ? "Réponse incertaine. Réessayez les mêmes valeurs."
            : e.message,
        );
    } finally {
      if (g === generation) {
        b.disabled = !cle;
        actualiser();
      }
    }
  };
}
document.addEventListener("visibilitychange", actualiser);
setInterval(actualiser, 1200);
actualiser();
