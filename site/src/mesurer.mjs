const launch = document.querySelector("#mesure"),
  output = document.querySelector("#chrono"),
  volume = document.querySelector("#volume");
function format(n) {
  return n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}
if (launch)
  launch.addEventListener("click", () => {
    const n = Number(volume.value);
    if (![100, 1000, 10000].includes(n)) return;
    const worker = new Worker("/calcul.mjs");
    output.textContent = "Préparation des dossiers et du moteur…";
    launch.disabled = volume.disabled = true;
    const stop = () => {
      worker.terminate();
      clearTimeout(timeout);
      launch.disabled = volume.disabled = false;
    };
    const fail = () => {
      stop();
      output.textContent =
        "Mesure interrompue. Vérifiez votre connexion ou essayez avec un lot plus petit.";
    };
    const timeout = setTimeout(fail, 30000);
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (data.erreur || !data.temps) return fail();
      stop();
      const sorted = [...data.temps].sort((a, b) => a - b);
      const b = document.createElement("strong");
      b.textContent =
        sorted[2] > 0
          ? format(sorted[2]) + " ms"
          : "Sous la résolution du chronomètre";
      const p = document.createElement("p");
      p.textContent = `Médiane pour ${format(n)} demandes. ${format(data.nb)} décisions différentes entre les deux versions.`;
      const s = document.createElement("small");
      s.textContent =
        "Cinq essais en ms · " + data.temps.map(format).join(" / ");
      output.replaceChildren(b, p, s);
    };
    worker.postMessage({ mesurer: n });
  });
