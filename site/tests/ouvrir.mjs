import { chromium, firefox, webkit } from "playwright-core";

export function lancerNavigateur(nom = process.env.NAVIGATEUR || "chrome") {
  if (nom === "chrome") return chromium.launch({ channel: "chrome" });
  if (nom === "firefox") return firefox.launch();
  if (nom === "webkit") return webkit.launch();
  throw Error("Navigateur de test inconnu " + nom);
}

// Le document statique est commun. Attendre aussi le module du cours ou
// de l’activité avant de lire ses éléments et de mesurer ses dimensions.
export async function ouvrir(p, url, options) {
  const r = await p.goto(url, options);
  if (!url.startsWith("file:")) {
    await p.waitForSelector('html[data-pret="oui"]');
    if (await p.locator("#recharger").count())
      throw Error("Ressource indisponible " + url);
  }
  await p.evaluate(() => document.fonts.ready);
  return r;
}
