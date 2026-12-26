const select = document.querySelector("#exemple78");
const fiches = Array.from(document.querySelectorAll("[data-phrase78]"));
function ouvrir(i) {
  select.value = String(i);
  for (const [n, fiche] of fiches.entries()) fiche.hidden = i !== n;
  document.querySelector("#question78").textContent = fiches[i].dataset.texte;
  document.querySelector("#attendu78").textContent =
    "Réponse attendue · " + fiches[i].dataset.attendu;
}
select.addEventListener("change", () => ouvrir(select.selectedIndex));
document
  .querySelector("#avant78")
  .addEventListener("click", () =>
    ouvrir((select.selectedIndex + fiches.length - 1) % fiches.length),
  );
document
  .querySelector("#apres78")
  .addEventListener("click", () =>
    ouvrir((select.selectedIndex + 1) % fiches.length),
  );
ouvrir(select.selectedIndex);
