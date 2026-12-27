// Worker local. Il charge le moteur et les exemples publics nécessaires à la démonstration.
importScripts("/moteur/wasm_exec.js");
const ready = (async () => {
  const go = new Go();
  const response = await fetch("/moteur/langage.bin");
  if (!response.ok) throw Error("Chargement impossible");
  const flux = response.body.pipeThrough(new DecompressionStream("gzip"));
  const wasm = await WebAssembly.instantiateStreaming(
    new Response(flux, { headers: { "Content-Type": "application/wasm" } }),
    go.importObject,
  );
  go.run(wasm.instance).catch(() => self.close());
  if (typeof self.sialors !== "function")
    throw Error("Initialisation impossible");
  return true;
})().catch(() => false);
let sourceAchats, approbation, exportSource, fluxSource, boutiqueSource;
self.onmessage = async ({ data }) => {
  try {
    if (!(await ready)) throw Error("Moteur indisponible");
    if (data.vigilance) {
      const texte = JSON.stringify(data.vigilance);
      if (texte.length > 32768) throw Error();
      self.postMessage({
        id: data.id,
        resultat: JSON.parse(self.sialorsVigilance(texte)),
      });
      return;
    }
    if (data.avis) {
      const texte = JSON.stringify(data.avis);
      if (texte.length > 98304) throw Error();
      self.postMessage({id: data.id, resultat: JSON.parse(self.sialorsAvis(texte))});
      return;
    }
    if (data.local) {
      if (!["achats", "compiler", "formater"].includes(data.local))
        throw Error();
      if (data.local === "achats" && !sourceAchats) {
        const r = await fetch("/exemples09/achats.sialors");
        if (!r.ok) throw Error();
        const regle = await fetch("/exemples09/approbation.sialors");
        if (!regle.ok) throw Error();
        approbation = await regle.text();
        sourceAchats = await r.text();
      }
      const source = data.local === "achats" ? sourceAchats : data.texte;
      if (typeof source !== "string" || source.length > 65536) throw Error();
      self.postMessage({
        id: data.id,
        resultat: JSON.parse(
          self.sialorsLocal(
            data.local,
            source,
            data.stock,
            data.reserve,
            data.jours,
            approbation,
          ),
        ),
      });
      return;
    }
    if (data.boutique) {
      if (!boutiqueSource) {
        const r = await fetch("/exemples09/boutique.sialors");
        if (!r.ok) throw Error();
        boutiqueSource = await r.text();
      }
      self.postMessage({
        id: data.id,
        resultat: JSON.parse(
          self.sialorsBoutique(boutiqueSource, data.mode, data.ordre),
        ),
      });
      return;
    }
    if (typeof data.programme === "string") {
      if (data.programme.length > 65536) throw Error("Programme trop long");
      self.postMessage({
        id: data.id,
        resultat: JSON.parse(
          data.natif===true
            ? self.sialorsProgramme(data.programme,data.modules??{},false,"emettre-c")
            : data.modules !== undefined || data.verifier === true
            ? self.sialorsProgramme(data.programme, data.modules ?? {}, data.verifier === true)
            : typeof data.regle === "string"
              ? self.sialorsProgramme(data.programme, data.regle)
              : self.sialorsProgramme(data.programme),
        ),
      });
      return;
    }
    if (data.flux) {
      if (!fluxSource) {
        const fichier = await fetch("/exemples/recours.sialors");
        if (!fichier.ok) throw Error();
        fluxSource = await fichier.text();
        if (fluxSource.length > 65536) throw Error();
      }
      const { op, message, heures, revision, autorise } = data.flux;
      if (
        typeof message !== "string" ||
        message.length > 300 ||
        typeof heures !== "string" ||
        heures.length > 8
      )
        throw Error();
      const resultat = JSON.parse(
        self.sialorsWorkflow(
          op,
          message,
          heures,
          revision,
          autorise === true,
          fluxSource,
        ),
      );
      self.postMessage({ id: data.id, resultat });
      return;
    }
    if (data.projet) {
      const { tarif, commande } = data.projet;
      if (
        typeof tarif !== "string" ||
        typeof commande !== "string" ||
        tarif.length + commande.length > 65536
      )
        throw Error();
      self.postMessage({
        id: data.id,
        resultat: JSON.parse(self.sialorsProjet(tarif, commande)),
      });
      return;
    }
    if (data.accord) {
      if (!exportSource) {
        const fichier = await fetch("/exemples/export.sialors");
        if (!fichier.ok) throw Error();
        exportSource = await fichier.text();
        if (exportSource.length > 65536) throw Error();
      }
      self.postMessage(
        JSON.parse(
          self.sialorsAccord(data.accord, data.revision, exportSource),
        ),
      );
      return;
    }
    if (data.mesurer) {
      const n = data.mesurer;
      if (![100, 1000, 10000].includes(n)) throw Error();
      const read = async (url) => {
        const r = await fetch(url);
        if (!r.ok) throw Error();
        return r.text();
      };
      const [apres, avant] = await Promise.all([
        read("/exemples/support.sialors"),
        read("/exemples/support-avant.sialors"),
      ]);
      const csv =
        "id,réponse,attente\n" +
        Array.from(
          { length: n },
          (_, i) => i + ",automatique," + (i % 240) + " min",
        ).join("\n") +
        "\n";
      const temps = [];
      let nb;
      for (let i = 0; i <= 5; i++) {
        const start = performance.now();
        const raw = self.sialors(apres, csv, avant);
        const duree = performance.now() - start;
        const reponse = JSON.parse(raw);
        if (
          reponse.erreur ||
          reponse.bilan.total !== n ||
          reponse.bilan.changements !== { 100: 0, 1000: 480, 10000: 4960 }[n] ||
          reponse.tests.some((t) => !t.ok)
        )
          throw Error();
        nb = reponse.bilan.changements;
        if (i) temps.push(duree);
      }
      self.postMessage({ nb, temps });
      return;
    }
    if (
      data.source.length > 65536 ||
      data.csv.length > 131072 ||
      data.base.length > 65536
    )
      throw Error();
    const r = JSON.parse(
      data.expliquer
        ? self.sialors(data.source, data.csv, data.base, data.droit || "")
        : self.sialors(data.source, data.csv, data.base),
    );
    self.postMessage({ id: data.id, resultat: r });
  } catch {
    self.postMessage({
      id: data.id,
      resultat: {
        fatal: true,
        erreur:
          "Le moteur n’a pas pu démarrer. Rechargez la page dans un navigateur récent.",
      },
    });
  }
};
