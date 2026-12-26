// Node.js, sans dépendance. Aucune décision n'est déposée.
const port = Number(process.env.SIALORS_PORT || "8787");
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("Port invalide");
if (!process.env.SIALORS_JETON) throw Error("Jeton absent");
const reponse = await fetch("http://127.0.0.1:" + port + "/v1/expliquer", {
  method: "POST",
  redirect: "error",
  signal: AbortSignal.timeout(5000),
  headers: {
    Authorization: "Bearer " + process.env.SIALORS_JETON,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ message: "Mon colis est en retard", urgent: "faux" }),
});
if (!reponse.ok) throw Error("Requête refusée, HTTP " + reponse.status);
const { decision } = await reponse.json();
console.log(JSON.stringify(decision));
