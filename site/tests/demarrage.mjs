import { setTimeout as attendre } from "node:timers/promises";

// Le lancement de Chrome ne garantit pas que le binaire fraîchement construit
// écoute déjà. Ne réessayer que les refus de connexion au démarrage.
export async function attendreService(proc, url) {
  const fin = Date.now() + 15000;
  while (proc.exitCode === null && proc.signalCode === null) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(3000),
        redirect: "error",
      });
      await r.body?.cancel();
      if (!r.ok) throw Error("Le service a répondu avec le statut " + r.status);
      return;
    } catch (e) {
      if (e.cause?.code !== "ECONNREFUSED" || Date.now() >= fin) throw e;
      await attendre(75);
    }
  }
  throw Error(
    "Le service s’est arrêté avant de répondre (" +
      (proc.exitCode ?? proc.signalCode) +
      ").",
  );
}
