// Petits programmes entiers. Les tests exécutent exactement les textes proposés
// au lecteur, avec les deux valeurs de chaque exercice. Aucun eval côté client.
export const exemples = [
  {
    id: "salle",
    nom: "Une condition",
    question: "Une salle a 12 places. Faut-il en changer ?",
    unite: "invités",
    valeurs: [12, 13],
    resultats: ["Garder", "Changer"],
    explications: [
      "Douze places suffisent. La condition est fausse, on suit « sinon ».",
      "Il manque une place. La condition est vraie, on suit « alors ».",
    ],
    lecon: "etape-4",
  },
  {
    id: "billet",
    nom: "Un calcul",
    question: "Une place coûte 4 €. Combien faut-il payer ?",
    unite: "places",
    valeurs: [2, 3],
    resultats: ["8", "12"],
    explications: [
      "Deux places à 4 € coûtent 8 €. Le signe * multiplie les deux nombres.",
      "Trois places à 4 € coûtent 12 €. Le signe * multiplie les deux nombres.",
    ],
    lecon: "etape-2",
  },
  {
    id: "livraison",
    nom: "Une boucle",
    question: "On reçoit 2 colis, puis 5. Ajoutez la dernière livraison.",
    unite: "colis",
    valeurs: [3, 7],
    resultats: ["10", "14"],
    explications: [
      "La boucle répète l’addition pour chaque lot. Le total passe de 0 à 2, puis à 7 et enfin à 10.",
      "La boucle répète l’addition pour chaque lot. Le total passe de 0 à 2, puis à 7 et enfin à 14.",
    ],
    lecon: "etape-7",
  },
];
const contenu = (fichier, choix, detail, source) => ({
  fichier,
  choix,
  detail,
  source,
});
const bloc = (entete, texte, pied = "}") =>
  [entete, ...texte.split("\n").map((l) => "  " + l), pied].join("\n");
const condition = (declaration, condition, afficher) => `${declaration}
if (${condition}) {
  ${afficher('"Changer"')}
} else {
  ${afficher('"Garder"')}
}`;
const accolades =
  ({ variable, log, liste, boucle }) =>
  (n) => [
    condition(variable("invites", n), "invites > 12", log),
    variable("places", n) + "\n" + log("places * 4"),
    `${variable("total", 0, true)}
${liste ? liste(n) + "\n" : ""}${boucle(n)} {
  total += lot;
}
${log("total")}`,
  ];
const js = (ts) =>
  accolades({
    variable: (k, n, mod) =>
      `${mod ? "let" : "const"} ${k}${ts ? ": number" : ""} = ${n};`,
    log: (val) => `console.log(${val});`,
    boucle: (n) => `for (const lot of [2, 5, ${n}])`,
  });
const entier = (k, n) => `int ${k} = ${n};`;
const programme = (entete, corps, pied) => (n) =>
  corps(n).map((texte) => bloc(entete, texte, pied));
const c = (n) => `int lots[] = {2, 5, ${n}};`;
export const langages = {
  sialors: contenu(
    "salle.sialors",
    "Vous voulez relire une règle en français avec la personne qui l’a demandée, puis vérifier ensemble ce qu’elle change.",
    "Le texte entre guillemets est affiché tel quel.",
    (n) => [
      `programme salle
  soit invites = ${n}
  si invites > 12 alors
    afficher "Changer"
  sinon
    afficher "Garder"
  fin
fin`,
      `programme billet
  soit places = ${n}
  afficher places * 4
fin`,
      `programme livraison
  variable total = 0
  pour chaque lot dans [2, 5, ${n}]
    total devient total + lot
  fin
  afficher total
fin`,
    ],
  ),
  python: contenu(
    "salle.py",
    "Vous analysez des tableaux de données ou vous utilisez déjà des bibliothèques de calcul Python.",
    "Les retraits en début de ligne regroupent les instructions.",
    (n) => [
      `invites = ${n}
if invites > 12:
    print("Changer")
else:
    print("Garder")`,
      `places = ${n}
print(places * 4)`,
      `total = 0
for lot in [2, 5, ${n}]:
    total += lot
print(total)`,
    ],
  ),
  javascript: contenu(
    "salle.js",
    "Vous voulez faire réagir une page web à un clic et mettre à jour ce que voit le visiteur.",
    "La commande « console.log » écrit la réponse dans la console.",
    js(false),
  ),
  typescript: contenu(
    "salle.ts",
    "Vous entretenez une application JavaScript et voulez repérer les incompatibilités de types avant son lancement.",
    "L’annotation number indique que la valeur est un nombre.",
    js(true),
  ),
  go: contenu(
    "salle.go",
    "Vous développez un service réseau en Go et voulez réutiliser ses outils de déploiement et de concurrence.",
    "Le programme commence dans « main ». La commande « fmt.Println » affiche une ligne.",
    programme('package main\n\nimport "fmt"\n\nfunc main() {', (n) => [
      `invites := ${n}
if invites > 12 {
  fmt.Println("Changer")
} else {
  fmt.Println("Garder")
}`,
      `places := ${n}
fmt.Println(places * 4)`,
      `total := 0
for _, lot := range []int{2, 5, ${n}} {
  total += lot
}
fmt.Println(total)`,
    ]),
  ),
  java: contenu(
    "Exemple.java",
    "Votre service et les bibliothèques de votre équipe s’exécutent sur la machine virtuelle Java.",
    "Ici, la méthode main de la classe Exemple lance le programme.",
    programme(
      "class Exemple {",
      programme(
        "public static void main(String[] args) {",
        accolades({
          variable: entier,
          log: (v) => `System.out.println(${v});`,
          boucle: (n) => `for (int lot : new int[]{2, 5, ${n}})`,
        }),
      ),
    ),
  ),
  csharp: contenu(
    "Exemple.cs",
    "Vous créez un service ou un logiciel de bureau avec les outils .NET de votre équipe.",
    "System.Console.WriteLine affiche la valeur dans le terminal.",
    accolades({
      variable: entier,
      log: (v) => `System.Console.WriteLine(${v});`,
      boucle: (n) => `foreach (int lot in new[] {2, 5, ${n}})`,
    }),
  ),
  c: contenu(
    "salle.c",
    "Vous programmez un appareil avec peu de mémoire ou vous devez dialoguer directement avec le matériel.",
    "Le fichier stdio.h donne accès aux fonctions d’affichage.",
    programme(
      "#include <stdio.h>\n\nint main(void) {",
      (n) => [
        condition(entier("invites", n), "invites > 12", (v) => `puts(${v});`),
        `int places = ${n};
printf("%d\\n", places * 4);`,
        `int total = 0;
${c(n)}
for (int i = 0; i < 3; i++) {
  total += lots[i];
}
printf("%d\\n", total);`,
      ],
      "  return 0;\n}",
    ),
  ),
  cpp: contenu(
    "salle.cpp",
    "Vous travaillez sur un moteur de jeu ou un logiciel qui contrôle précisément ses ressources.",
    "Le programme envoie chaque valeur vers la sortie standard avec std::cout.",
    programme(
      "#include <iostream>\n\nint main() {",
      accolades({
        variable: entier,
        log: (v) => `std::cout << ${v} << "\\n";`,
        liste: c,
        boucle: () => "for (int lot : lots)",
      }),
    ),
  ),
  swift: contenu(
    "salle.swift",
    "Votre application cible l’iPhone ou le Mac et vous utilisez les interfaces natives d’Apple.",
    "Avec « let », la valeur reste fixe. Avec « var », elle peut changer.",
    (n) => [
      `let invites = ${n}
if invites > 12 {
  print("Changer")
} else {
  print("Garder")
}`,
      `let places = ${n}
print(places * 4)`,
      `var total = 0
for lot in [2, 5, ${n}] {
  total += lot
}
print(total)`,
    ],
  ),
  ruby: contenu(
    "salle.rb",
    "Vous travaillez sur un site construit avec Ruby on Rails et souhaitez garder les règles près de ses données.",
    "Le mot « end » ferme un bloc. La commande « puts » affiche le résultat.",
    (n) => [
      `invites = ${n}
if invites > 12
  puts "Changer"
else
  puts "Garder"
end`,
      `places = ${n}
puts places * 4`,
      `total = 0
[2, 5, ${n}].each do |lot|
  total += lot
end
puts total`,
    ],
  ),
  lua: contenu(
    "salle.lua",
    "Votre jeu ou votre logiciel permet déjà d’ajouter des scripts Lua.",
    "Le mot « end » termine un bloc. Avec « local », un nom reste dans le bloc qui le déclare.",
    (n) => [
      `local invites = ${n}
if invites > 12 then
  print("Changer")
else
  print("Garder")
end`,
      `local places = ${n}
print(places * 4)`,
      `local total = 0
for _, lot in ipairs({2, 5, ${n}}) do
  total = total + lot
end
print(total)`,
    ],
  ),
  dart: contenu(
    "salle.dart",
    "Vous concevez une interface avec Flutter pour plusieurs appareils.",
    "Le programme démarre dans la fonction main.",
    programme(
      "void main() {",
      accolades({
        variable: entier,
        log: (v) => `print(${v});`,
        boucle: (n) => `for (final lot in [2, 5, ${n}])`,
      }),
    ),
  ),
  perl: contenu(
    "salle.pl",
    "Vous maintenez des scripts Perl qui extraient des données de fichiers texte.",
    "Le signe $ précède ici les noms qui représentent une valeur.",
    (n) => [
      condition(
        `my $invites = ${n};`,
        "$invites > 12",
        (v) => `print ${v}, "\\n";`,
      ),
      `my $places = ${n};
print $places * 4, "\\n";`,
      `my $total = 0;
for my $lot (2, 5, ${n}) {
  $total += $lot;
}
print $total, "\\n";`,
    ],
  ),
  bash: contenu(
    "salle.sh",
    "Vous enchaînez des commandes sur votre ordinateur ou dans un script d’administration.",
    "Les doubles parenthèses servent ici à calculer avec des entiers.",
    (n) => [
      `invites=${n}
if (( invites > 12 )); then
  echo "Changer"
else
  echo "Garder"
fi`,
      `places=${n}
echo $(( places * 4 ))`,
      `total=0
for lot in 2 5 ${n}; do
  total=$(( total + lot ))
done
echo "$total"`,
    ],
  ),
};
export const noms = {
  sialors: "SiAlors",
  python: "Python",
  javascript: "JavaScript",
  typescript: "TypeScript",
  go: "Go",
  java: "Java",
  csharp: "C#",
  c: "C",
  cpp: "C++",
  swift: "Swift",
  ruby: "Ruby",
  lua: "Lua",
  dart: "Dart",
  perl: "Perl",
  bash: "Bash",
};
export function exemple(langue, tache, indice) {
  const ex = exemples[tache];
  const code = langages[langue].source(ex.valeurs[indice])[tache];
  const lignes = code.split("\n");
  const repere =
    tache === 0
      ? lignes.findIndex((l) => l.includes('"' + ex.resultats[indice] + '"'))
      : lignes.findLastIndex((l) =>
          /afficher|printf|echo|println|Println|print|log\(|cout|puts|WriteLine/.test(
            l,
          ),
        );
  if (repere < 0) throw Error("Ligne manquante " + langue);
  return {
    code,
    ligne: repere + 1,
    sortie: ex.resultats[indice],
    fichier: langages[langue].fichier.replace("salle.", ex.id + "."),
  };
}
