import { readFileSync } from "node:fs";
import { guide07 } from "./agents.mjs";
import { chapitre } from "./pratique.mjs";
import { action } from "./outils.mjs";
import { cas, source } from "../src/cas.mjs";
import { e, arrow } from "./outils.mjs";
const live = true;
const parties=[
 ["soit","mot","Donnez un nom à une valeur. On pourra la réutiliser sans réécrire le nombre."],
 ["heures","nom","Vous choisissez le nom. Ici, heures désigne la durée à convertir en minutes."],
 ["=","op","Dans cette ligne, on associe le nom à la valeur située à droite. Dans une condition, ce signe compare deux valeurs."],
 ["12","nombre","Douze est un entier. Le calcul heures * 60 donne 720 minutes."]
];
const lire=`<div class="syntaxe10"><p>Choisissez un mot ou un symbole</p><div role="group" aria-label="Les quatre parties de la ligne">${parties.map(([mot,c,s],i)=>`<button type="button" class="sa-${c}" data-mot="${e(s)}" aria-pressed="${i===0}">${mot}</button>`).join("")}</div><p id="sens" aria-live="polite">${parties[0][2]}</p><a href="/formation?projet=programmes#libre">Écrire dans l’éditeur ${arrow("ne")}</a></div>`;
export const guideBody = `<section class="guide"><div class="guidebody">
<article id="debut"><h2>Commencer par trois lignes.</h2>
<p>Un programme donne une suite de consignes. Le nom accueil identifie le programme. L’instruction afficher écrit le texte situé entre les guillemets. Le mot fin marque la fin du programme.</p>
<pre><code>programme accueil
  afficher "Bonjour"
fin</code></pre>
<div class="actions">${action("/formation#etape-1","Modifier le message")}${action("/installer","Installer SiAlors","textlink")}</div>
<details class="aide-longue"><summary>Comment lancer ce fichier en dehors du navigateur ?</summary>
<p>Enregistrez les trois lignes dans <code>bonjour.sialors</code>. Depuis un dossier neuf, <code>siac executer bonjour.sialors</code> écrit Bonjour. Pour obtenir un fichier à relancer avec <code>./bonjour</code>, utilisez <code>siac compiler bonjour.sialors bonjour</code>. Le compilateur et la machine sont déjà dans le paquet de poste.</p>
<p>Pour un calcul compatible, <code>siac natif bonjour.sialors salut</code> construit aussi un programme sans machine SiAlors embarquée. <a class="textlink" href="/formation?aide=technique#calcul-natif">Lire les prérequis et les limites</a>.</p></details>
<h3>Nommer une valeur et s’en servir</h3><p>La ligne ci-dessous se place entre <code>programme</code> et <code>fin</code>. Touchez chaque élément pour en lire le sens.</p>
${lire}
<pre><code>programme horloge
  soit heures = 12
  afficher heures * 60
fin</code></pre>
<p>Le programme affiche 720. Que donnera le calcul si la durée passe à 3 heures ?</p>
<details class="aide-longue"><summary>Voir le calcul</summary><p>À la ligne 2, remplacez 12 par 3. À la ligne 3, l’ordinateur lit 3 à la place de <code>heures</code>. Il affiche 180.</p></details>
<h3>Que voulez-vous programmer ?</h3>
<p>Apprenez à <a class="textlink" href="/formation#etape-11">écrire une fonction</a>, <a class="textlink" href="/formation#etape-21">indexer des données</a>, <a class="textlink" href="/formation#etape-33">répartir un calcul</a>, <a class="textlink" href="/formation#etape-34">faire une prévision</a> ou <a class="textlink" href="/formation#etape-41">décrire une API</a>. L’éditeur de chaque exercice vous propose du code pendant la saisie.</p>
<p><a class="textlink" href="/langage.txt">Lire la référence complète</a></p></article>
<article id="trajet-guide"><h2 id="deux-formes">Un trajet, deux écritures.</h2>
<p>Votre question est la même dans les deux cas. Le trajet dépasse-t-il une heure ? À exactement 60 minutes, la réponse est non. Essayez d’abord ce programme, qui affiche une réponse pour 61 minutes.</p>
<pre><code>programme train
  soit minutes = 61
  si minutes &gt; 60 alors
    afficher "Long"
  sinon
    afficher "Court"
  fin
fin</code></pre>
<p>Pour reprendre cette question avec de nombreux trajets, déclarez une règle. Chaque ligne du fichier fournit une durée. La règle propose « Long » au-delà d’une heure. Dans les autres cas, elle conserve la décision existante.</p><pre><code>règle trajet_long
  entrée trajet : durée
  si trajet &gt; 1 h alors proposer "Long"
  sinon conserver
fin</code></pre>
<h3>Comment le lire ?</h3><p>« entrée » indique le fait dont on a besoin. Ici, c’est la durée du trajet. Le symbole &gt; signifie « strictement plus grand que ». Si la condition est vraie, on propose de classer le trajet comme long. Sinon, on garde son classement.</p><h3>Quel résultat à 60 minutes ?</h3><p>La condition est fausse. Une heure et 60 minutes sont égales. Le mot <code>sinon</code> s’applique et la décision est <code>conserver</code>. Avec <code>&gt;=</code>, le résultat serait « Long ».</p>
<dl><dt>règle et fin</dt><dd>La première ligne nomme la règle. La dernière la termine.</dd><dt>entrée</dt><dd>Chaque donnée porte un nom et un type. Une durée s’écrit avec une unité, par exemple 30 min ou 2 h. Un booléen vaut vrai ou faux. Un choix limite les réponses possibles.</dd><dt>soit</dt><dd>Donnez un nom à une condition avant le premier « si ». Par exemple, <code>soit en_retard = attente &gt;= 2 h</code> permet ensuite d’écrire <code>si en_retard alors vérifier</code>.</dd><dt>si et alors</dt><dd>Les conditions sont lues de haut en bas. La première qui correspond suffit. On peut les combiner avec et, ou et non.</dd><dt>sinon</dt><dd>La dernière ligne de décision est obligatoire. Elle couvre tous les autres cas.</dd><dt>proposer, conserver et vérifier</dt><dd>Une règle peut suggérer une action nommée, garder la situation actuelle ou demander un contrôle.</dd><dt>exemple</dt><dd>Un test est une situation dont on connaît déjà la réponse. Le bloc précise les données avec le mot « avec » et la décision attendue avec « alors ». Ces exemples servent de tests. Une erreur dans un test ne change pas automatiquement la règle.</dd><dt>Données CSV</dt><dd>La première ligne énumère les colonnes, séparées par une virgule. Utilisez <code>id</code> pour un identifiant unique, puis une colonne pour chaque entrée. Les durées acceptent s, min, h et j. Les valeurs d’un choix s’écrivent sans guillemets dans la règle. Les chaînes de type texte utilisent des guillemets doubles dans le programme.</dd></dl>
<h3>Pourquoi ces différences ?</h3>
<div class="table10"><table><thead><tr><th>Notion</th><th>Programme</th><th>Règle</th></tr></thead><tbody>
<tr><th>Choisir</th><td>Un bloc si se ferme par fin. Le sinon est facultatif.</td><td>Une condition par ligne. La première vraie gagne. Un sinon final est obligatoire.</td></tr>
<tr><th>Bloquer une donnée invalide</th><td>vérifier condition arrête le calcul si elle est fausse.</td><td>exiger condition sinon erreur refuse le dossier. La décision vérifier invite une personne à le relire.</td></tr>
<tr><th>Premier élément</th><td>liste[0] dans un programme.</td><td>La première position porte le numéro 1.</td></tr>
<tr><th>Tester</th><td>test contient les vérifications.</td><td>exemple donne les entrées et la décision attendue.</td></tr>
</tbody></table></div>
</article>
<article id="programme-guide"><h2 id="programmes">Parcourir une liste</h2>
<p>Un programme exécute une suite d’instructions. Une boucle répète les mêmes instructions pour chaque valeur. Ici, un pluviomètre mesure la pluie en millimètres pendant trois jours.</p>
<pre><code>programme pluie
  variable total = 0
  pour chaque jour dans [2, 5, 7]
    total devient total + jour
  fin
  afficher total
fin</code></pre>
<p>Au départ, le compteur vaut zéro. Les trois relevés font passer le total à 2, puis à 7 et enfin à 14. Le premier <code>fin</code> ferme la boucle, le second ferme le programme.</p>
<h3>Que faire du reste d’une division ?</h3>
<p>À 12 images par seconde, 17 images correspondent à une seconde entière suivie de 5 images. Avec des entiers, <code>17 / 12</code> signale que le résultat serait inexact. Choisissez quelle partie du calcul vous intéresse.</p>
<pre><code>programme film
  afficher quotient(17, 12)
  afficher 17 % 12
fin</code></pre>
</article>
<article id="reponse-json"><h2 id="json-type">Lire des données envoyées par une application</h2>
<p>Le service renvoie <code>{"degres":6}</code>. Dans le programme, décrivez ce que vous attendez. Les barres inverses permettent d’insérer des guillemets dans un texte.</p>
<pre><code>utiliser json
structure Mesure
  champ degres : entier
fin
programme reception
  soit message = "{\\"degres\\":6}"
  soit lu = json.decoder(message, "Mesure")
  si valide(lu) alors
    afficher valeur(lu).degres
  sinon
    afficher raison(lu)
  fin
fin</code></pre>
<p>La réponse est 6. Si le nombre de degrés est un texte, <code>valide</code> est faux et <code>raison</code> explique l’erreur. <code>json.decoder</code> refuse les champs inattendus. Utilisez <code>json.projeter</code> quand le fournisseur envoie aussi d’autres informations. <code>json.encoder</code> réalise le trajet inverse.</p>
<p>À partir de la dev.4, <code>json.encoderType</code> conserve aussi les unités d’un tarif. Avec <code>json.decoderType(document, "liste(port.Offre)")</code>, chaque élément doit contenir un seul cas. Un prix porte la clé <code>port.Centimes</code>. La clé <code>port.Grammes</code> à sa place signale une erreur. <a href="/types?etape=6">Essayer les deux fichiers ↗</a> · <a href="/exemples/offres.json" download>Télécharger les réponses JSON</a></p>
<p>Dans l’exemple météo, on cherche une ville, puis on utilise les deux coordonnées reçues pour demander la température. Chaque adresse est autorisée séparément. Seules les valeurs marquées <code>{valeur}</code> peuvent changer.</p>
<div class="actions">${action("/debuter#etape-17","Essayer le JSON")}<a href="/exemples/meteo.sialors" download class="textlink">Télécharger le programme météo</a></div>
</article>
<article id="boucles"><h2>Comment répéter, choisir et chercher ?</h2>
<p><code>tant que</code> répète une action tant que la réponse est vraie. Modifiez le compteur à chaque passage. <code>selon</code> permet de choisir parmi plusieurs cas, puis de prévoir un cas de secours avec <code>sinon</code>.</p>
<div class="actions">${action("/debuter#etape-8","Tester la boucle","textlink")}${action("/debuter#etape-9","Tester selon","textlink")}</div>
<p>Un dictionnaire associe un nom à une valeur. Quand une clé peut manquer, la fonction <code>chercher</code> retourne une option. Les fonctions <code>valide(x)</code> et <code>valeur(x)</code> permettent de vérifier sa présence puis de la lire.</p>
${action("/debuter#etape-15","Consulter une station météo","textlink")}
<h3>Quand écrire « soit » ?</h3><p>Utilisez <code>soit</code> pour une valeur fixe. Seule une <code>variable</code> peut changer avec <code>devient</code>. Pour retrouver chaque étape, lancez <code>sialors deboguer colis.sialors --pas</code>.</p>
${action("/programmes#exercices","Faire les quatre exercices")}
</article>
<article id="version-09"><h2 id="services">Un premier service local</h2>
<p>Un service attend des demandes. Une API définit les demandes possibles et les réponses. Une route associe un verbe et une adresse à une action. GET lit une information. Ici, la route /etat renvoie le texte « Ouvert ».</p>
<pre><code>action etat() : texte requiert public
  route GET "/etat"
  retourner "Ouvert"
fin
service accueil
  écouter http "127.0.0.1:8091"
  base sqlite "accueil.db"
fin</code></pre>
<p>Avec la distribution Mac, copiez cet exemple dans un nouveau dossier sous le nom <code>principal.sialors</code>. Vérifiez les permissions puis accordez seulement l’écoute locale et la base. Ouvrez <code>http://127.0.0.1:8091/etat</code> sur le même ordinateur. Arrêtez le service avec Ctrl + C.</p>
<pre><code>siac permissions .
siac lancer . --ecouter http://127.0.0.1:8091 --base accueil.db</code></pre>
<p>Une transaction valide ensemble les opérations qui doivent réussir ensemble. Un jeton est un secret présenté pour prouver son identité. Gardez-le en dehors du code. Un workflow relie plusieurs étapes et transmet le résultat de l’une à la suivante.</p>
<h2>Une boutique sur votre ordinateur</h2>
<p>Dans le dossier de la version Mac, ouvrez <strong>Essayer la boutique.command</strong>. Le terminal affiche une adresse et une clé temporaire. Ouvrez l’adresse et saisissez-la dans « Clé de session ». Ne partagez pas la clé. L’essai se termine avec Ctrl + C.</p>
<h3>Conserver votre propre projet</h3><p>Dans le dossier de SiAlors, lancez ces commandes dans un terminal privé. La première copie le projet complet. La suivante génère une clé pour Léa.</p>
<pre><code>./bin/sialors creer magasin boutique
cle=$(./bin/sialors cle)
export SIALORS_COMPTES=$(printf '[{"nom":"lea","role":"vente","jeton":"%s"}]' "$cle")
printf '%s\\n' "$cle"
./bin/sialors lancer magasin --ecouter http://127.0.0.1:9080 --base boutique.db</code></pre>
<p>Ouvrez <code>http://127.0.0.1:9080</code>. Après connexion, réservez une unité de la référence A. La quantité passe de 1 à 0. Le dernier tableau affiche votre réservation. Essayez à nouveau et lisez le refus. Arrêtez le serveur avec Ctrl + C puis consultez le journal.</p>
<pre><code>./bin/sialors messages magasin expeditions --base boutique.db
unset cle SIALORS_COMPTES</code></pre>
<h3>Envoyer dix mille messages</h3><p>À la racine du dossier SiAlors, créez deux projets. Le serveur démarre en arrière-plan. Attendez le message « prêt » avant de lancer le client.</p>
<pre><code>./bin/sialors creer depot messagerie
./bin/sialors creer expediteur client
export SIALORS_CLE_RESEAU=$(./bin/sialors cle)
./bin/sialors lancer depot --ecouter tcp://127.0.0.1:9081 --base messages.db &amp;
serveur=$!</code></pre>
<pre><code>./bin/sialors executer expediteur --connecter tcp://127.0.0.1:9081 --cle-reseau tcp://127.0.0.1:9081
kill -INT "$serveur"
wait "$serveur"
unset SIALORS_CLE_RESEAU</code></pre>
<p>Le client affiche le nombre de reçus, même si les traitements continuent. Pour commencer plus petit, changez <code>10000</code> en <code>100</code> dans <code>expediteur/principal.sialors</code>. La référence décrit aussi les échanges binaires.</p>
${action("/services#simulation","Rejouer les incidents dans le navigateur")}</article>
<section id="version-10"><h2>Prévoir à partir du passé.</h2><p>Un historique est une liste ordonnée, de la première observation à la dernière. <code>utiliser ia</code> donne accès aux fonctions locales. Le nom « hiver-1 » vous permet de retrouver la version de la série.</p>
<pre><code>utiliser ia
programme prevision
  soit ventes = ia.Serie("hiver-1", [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27])
  soit demain = ia.prevoir(ventes, 1)
  afficher demain.valeur
  afficher demain.bas
  afficher demain.haut
fin</code></pre>
<p>Le 1 demande le prochain jour. Les trois nombres imprimés sont l’estimation, la borne basse et la borne haute. Cette fourchette résume les erreurs passées. Les ventes réelles peuvent en sortir.</p><p>Pour passer à une semaine, essayez huit semaines d’observations et demandez 7 jours. Vérifiez <code>incertain</code> avant de proposer un achat. Le programme du magasin limite aussi le coût, la quantité et le délai de livraison.</p>
<div class="actions">${action("/decision","Passer de la quantité à l’achat","textlink")}</div>
</section>
<section><h2 id="mesures-fichier">Exercice · Quand prévenir l’atelier&nbsp;?</h2>
<p>Un capteur mesure la pression. Son relevé habituel se situe à 101. On veut prévenir une personne lorsque la mesure est à plus de 15 unités de ce centre. Le nombre <code>1</code> signifie «&nbsp;prévenir&nbsp;» et <code>0</code> signifie «&nbsp;continuer&nbsp;».</p>
<p>Sur votre ordinateur, créez un fichier <code>mesures.txt</code>. Écrivez 117, 101 et 86 sur trois lignes. Avant de lancer le programme, essayez de deviner les trois réponses.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/capteurs.sialors",import.meta.url),"utf8").trim())}</code></pre>
<p><code>requiert lecture</code> déclare le seul fichier à lire. La fonction <code>fichiers.entiers</code> transforme chaque ligne en nombre entier, dans l’ordre d’arrivée. Une lettre, une ligne vide ou une valeur hors de la plage des entiers signés sur 64 bits provoque une erreur. Un fichier contient au plus 100&nbsp;000 lignes et 8 Mio.</p>
<p>Les sept valeurs entre crochets sont les anciennes mesures. Le centre est la quatrième une fois les valeurs triées. La distance médiane au centre vaut 3. La fonction retient le plus grand nombre entre le minimum de 10 et cinq fois cette distance. Ici, le rayon vaut donc 15.</p>
<details class="explication09"><summary>Vérifier mes trois réponses</summary><p>Le résultat est <code>1, 0, 0</code>. La première mesure s’écarte de 16, la deuxième de 0 et la dernière de 15. Une mesure exactement sur la limite ne déclenche aucune alerte. Remplacez 86 par 85 pour provoquer une alerte supplémentaire.</p></details>
<p>Enregistrez ce code dans <code>capteurs.sialors</code>, à côté de <code>mesures.txt</code>. Depuis le dossier, utilisez <code>siac compiler capteurs.sialors capteurs</code> puis <code>./capteurs --lire mesures.txt</code> avec le compilateur installé. Le navigateur n’a pas accès à ce fichier.</p>
<div class="actions">${action("/performances#valeurs-melangees","Comparer 10 000 mesures","textlink")}</div>
</section>
<section><h2 id="tarif-envoi">Exercice · Le gramme qui change de tarif</h2>
<p>Un atelier expédie ses commandes. Les 50 premiers grammes coûtent 290 centimes en tout. Ensuite, chaque gramme supplémentaire coûte un centime jusqu’à 500 g, deux jusqu’à 3 000 g et trois au-delà. Le poids est un entier positif ou nul. Dans ce programme, <code>x</code> représente ce poids en grammes.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/expeditions.sialors",import.meta.url),"utf8").trim())}</code></pre>
<p>Enregistrez ce programme dans <code>expeditions.sialors</code>. Dans un dossier d’exercice, écrivez <code>50</code>, <code>51</code>, <code>500</code> et <code>501</code> sur quatre lignes dans <code>mesures.txt</code>. Prédisez les réponses avant d’exécuter <code>siac compiler expeditions.sialors expeditions</code> puis <code>./expeditions --lire mesures.txt</code>.</p>
<details class="explication09"><summary>Décomposer les quatre montants</summary><p>À 50 g, la première condition est vraie. <code>retourner</code> termine la fonction avec 290. À 51 g, le calcul donne 240 + 51, soit 291. À 500 g, on atteint 740. À 501 g, seul le dernier gramme coûte deux centimes. On obtient 742.</p><p>Essayez ensuite 3 000 et 3 001. Les résultats attendus sont 5 740 et 5 743. Si vous remplacez une ligne par <code>501g</code>, le lecteur refuse le fichier. Les unités doivent rester dans l’explication.</p></details>
</section>
<section><h2 id="facturer">Exercice · Une facture d’énergie en trois tranches</h2>
<p>Pour cet exemple fictif, une facture comprend 500 centimes d’abonnement. Chaque unité consommée coûte 12 centimes jusqu’à 100 unités, puis 18 jusqu’à 600 et enfin 25 au-delà. <code>x</code> désigne le nombre entier d’unités consommées. On suppose qu’il est positif ou nul.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/energie.sialors",import.meta.url),"utf8").trim())}</code></pre>
<p>Entrez 100, 101, 600 et 601 dans <code>mesures.txt</code>, un nombre par ligne. Pourquoi la dernière unité n’a-t-elle pas le même prix que la première&nbsp;?</p>
<details class="explication09"><summary>Comprendre les montants</summary><p>À 100, la facture vaut 500 + 100 × 12 = 1 700 centimes. À 101, on ajoute seulement 18. À 600, on a ajouté 500 × 18, soit un total de 10 700. À 601, le dernier palier ajoute 25, pour un total de 10 725 centimes.</p><p>Écrivez le programme dans <code>energie.sialors</code>, puis exécutez <code>siac compiler energie.sialors energie</code> et <code>./energie --lire mesures.txt</code>. Le premier appel compile tout le fichier. Le second accorde l’accès aux données.</p></details>
</section>
<section><h2 id="retard">Exercice · À quelle minute prévenir le client&nbsp;?</h2>
<p>Un suivi de livraison mesure le retard en minutes. Le niveau 0 continue le suivi, le niveau 1 signale le retard, le niveau 2 propose un contact et le niveau 3 demande une intervention humaine. Cette fonction calcule un niveau. Elle n’envoie aucun message.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/retards.sialors",import.meta.url),"utf8").trim())}</code></pre>
<details class="explication09"><summary>Vérifier les minutes 14, 15, 59, 60, 179 et 180</summary><p>Les six réponses sont 0, 1, 1, 2, 2 et 3. Le symbole <code>&lt;</code> exclut la borne. À 15 minutes, la première condition est donc fausse. Essayez de remplacer 15 par 20 et trouvez la première minute qui donnera le niveau 1.</p></details>
</section>
<section><h2 id="postes">Combien de postes faut-il ouvrir&nbsp;?</h2>
<p>Une boutique adapte son équipe au nombre de commandes. Sans commande, aucun poste. De 1 à 20 commandes, un poste suffit. De 21 à 60, il en faut deux. Au-delà, il en faut quatre.</p>
<p><b>1. Prévoyez le résultat.</b> Sur une feuille, notez le nombre de postes pour 0, 20, 21, 60 et 61 commandes. Le signe <code>&lt;</code> signifie « strictement inférieur à ».</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/equipes.sialors",import.meta.url),"utf8").trim())}</code></pre>
<details class="explication09"><summary>Pourquoi 60 et 61 donnent-ils des réponses différentes&nbsp;?</summary><p>Les cinq réponses sont 0, 1, 2, 2 et 4. Avec 60, le test <code>commandes &lt; 61</code> réussit et <code>retourner 2</code> termine la fonction. Avec 61, aucun test ne réussit. On atteint la dernière ligne et on obtient 4.</p></details>
</section>
<section><h2 id="camion">Combien de colis restent à quai&nbsp;?</h2>
<p><b>2. Adaptez la règle.</b> Le camion emporte 128 colis. Cherchez ce qui reste pour 127, 128 et 129 colis. On ne peut jamais laisser un nombre négatif de colis à quai.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/report.sialors",import.meta.url),"utf8").trim())}</code></pre>
<details class="explication09"><summary>Vérifier le calcul et changer la capacité</summary><p>Il reste 0, 0 et 1 colis. Pour un camion de 150 places, remplacez 129 par 151 et 128 par 150. Retestez avec 149, 150 et 151. Si vous oubliez de changer la première limite, le programme peut annoncer un nombre négatif.</p></details>
<p>Ces programmes lisent un nombre entier positif ou nul par ligne dans <code>mesures.txt</code>. Ils calculent une recommandation. Pour voir comment la machine traite des fichiers déjà chargés en mémoire, <a class="textlink" href="/performances#valeurs-melangees">comparez les situations mesurées</a>.</p>
</section>
<section><h2 id="douzaine">Exercice · Combien de pièces restent sur la table&nbsp;?</h2>
<p>Une boîte contient douze pièces. Avec 25 pièces, vous fermez deux boîtes et il reste une pièce. En SiAlors, <code>quotient(25, 12)</code> donne le nombre de boîtes pleines. <code>25 % 12</code> donne le reste. Que se passe-t-il pour 11, 12 et 13 pièces&nbsp;?</p>
<details class="explication09"><summary>Comparer mon calcul au programme des cartons</summary><p>Il reste 11, puis 0, puis 1 pièce. Le programme lit un nombre par ligne et affiche ce qui reste à chaque fois. Remplacez 12 par 6. Combien de pièces reste-t-il sur 17&nbsp;?</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/cartons.sialors",import.meta.url),"utf8").trim())}</code></pre>
<p>Deux boîtes contiennent 12 pièces. Il en reste 5.</p></details>
</section>
<section><h2 id="thermostat">Exercice · Faut-il corriger la température&nbsp;?</h2>
<p>Un appareil accepte les valeurs de 20 à 80, bornes comprises. Pour chaque relevé, écrivez le nombre de degrés qui le séparent de la zone admise. Essayez 18, 20, 57, 80 et 83.</p>
<details class="explication09"><summary>Voir les deux comparaisons et vérifier les cinq réponses</summary><p>Les résultats sont 2, 0, 0, 0 et 3. À 18, il manque 2 degrés. À 83, il y en a 3 de trop. À 20 et à 80, les deux tests sont faux. La dernière ligne de la fonction renvoie donc zéro.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/thermostat.sialors",import.meta.url),"utf8").trim())}</code></pre>
<p>Le programme calcule l’écart. Il ne pilote aucun appareil.</p></details>
</section>
<section><h2 id="stock-lampes">Exercice · Combien de lampes commander&nbsp;?</h2>
<p>La boutique vise 36 lampes en rayon. Si le stock tombe sous 12, elle vise exceptionnellement 48 pour éviter une nouvelle rupture. La fonction <code>commander</code> calcule la quantité à proposer. Elle ne passe aucune commande.</p>
<p>Avant de lire le code, prévoyez les réponses pour 11, 12, 35 et 36 lampes. Saisissez ces quatre valeurs dans <code>mesures.txt</code>, une par ligne.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/stock.sialors",import.meta.url),"utf8").trim())}</code></pre>
<details class="explication09"><summary>Pourquoi une lampe change-t-elle autant la réponse&nbsp;?</summary><p>Avec 11 en stock, la première condition est vraie. Il manque 48 − 11, soit 37 lampes. Avec 12, la première condition est fausse et la seconde vraie. Il en manque 36 − 12, soit 24. À 35, il manque une lampe. À 36, la dernière ligne renvoie zéro.</p><p>Remplacez <code>&lt; 12</code> par <code>&lt;= 12</code>. À 12, la première branche renvoie maintenant 36. Quand une règle change, vérifiez toujours la limite elle-même et ses deux voisines.</p></details>
</section>
<section><h2 id="alerte-file">Exercice · Quand faut-il intervenir&nbsp;?</h2>
<p>Une file contient des messages qui attendent leur traitement. Dans cet exercice, le niveau 0 correspond au fonctionnement habituel, 1 demande une surveillance, 2 appelle du renfort et 3 signale la saturation. Les seuils sont propres à cet exemple.</p>
<pre><code>${e(readFileSync(new URL("../../banc/flux/attente.sialors",import.meta.url),"utf8").trim())}</code></pre>
<details class="explication09"><summary>Vérifier les seuils de 32, 80 et 128 messages</summary><p>Les entrées 31, 32, 79, 80, 127 et 128 doivent donner 0, 1, 1, 2, 2 et 3. Dès qu’une ligne <code>retourner</code> est exécutée, le calcul de ce niveau s’arrête. Un niveau d’alerte ne confirme jamais qu’un message a été écrit sur disque.</p></details>
<div class="actions">${action("/performances#valeurs-melangees","Comparer 10 000 réponses","textlink")}</div>
</section>
<section><h2 id="message-rejoue">Exercice · Un reçu perdu</h2>
<p>Imaginez un envoi identifié par <code>colis-42</code>. Le serveur l’enregistre. Le réseau coupe avant l’arrivée du reçu. Le client peut renvoyer son message. Quelle clé faut-il choisir&nbsp;?</p>
<details class="explication09"><summary>Comparer les trois possibilités</summary><p>Même clé et même texte, le serveur reconnaît la demande et confirme le dépôt existant. Même clé et autre texte, il répond <code>CONFLIT</code>. Une nouvelle clé désigne un autre dépôt qui pourrait déclencher le traitement une seconde fois. Conservez donc la clé et le contenu jusqu’au reçu.</p><p>Une confirmation garantit l’enregistrement local. Pour vérifier qu’un destinataire externe a reçu le colis, contrôlez aussi l’état de livraison.</p></details>
<div class="actions">${action("/performances#confirmer","Comparer les confirmations sur disque","textlink")}${action("/relais","Suivre un relevé météo","textlink")}</div>
</section>
<section id="garder-calcul"><h2>Pourquoi refaire un calcul&nbsp;?</h2><p>Imaginez 53 types de magasins et 31 niveaux de consommation possibles. La machine peut préparer les 1&nbsp;643 couples au premier grand lot, puis lire chaque nouvelle mesure et retrouver le calcul qui lui correspond. Cette préparation prend du temps. Elle se justifie surtout quand les lots se répètent.</p><p>La machine peut aussi accélérer certaines boucles sur une colonne de nombres. Les cas qui dépendent d’un autre dossier ou dépassent les limites du calcul préparé suivent le chemin ordinaire. <a href="/performances#lots-repetes">Faites varier le nombre de lots</a> pour voir la différence.</p>
<h3>Et si les ventes alternent ?</h3><p>Avec 112 jours passés dans la série <code>historique</code>, <code>ia.rythme(historique, 32, 5, 14)</code> compare une observation de 32 unités aux jours comparables sur huit cycles de 14 jours. Le seuil d’écart minimal est de 5. Si le rythme est inconnu, commencez par <code>ia.anomalie(historique, 32, 5)</code>.</p><h3>Quelle partie est compilée en SiAlors ?</h3><p><code>siac</code> traduit les programmes, les règles et les services. Essayez <code>./bin/siac compiler projets/intelligence/prevision demain</code>, puis <code>./demain</code>. La machine intégrée à l’application contient les fonctions de calcul. Le compilateur n’est plus requis au lancement.</p><h3>Que faire en cas de doute&nbsp;?</h3><p><code>ia.prevoirStable(ventes, 7)</code> estime la prochaine semaine à partir de douze semaines complètes. Une vente exceptionnelle déplace peu la médiane. Vérifiez le champ <code>incertain</code> avant de décider. Pour les messages, <code>ia.apprendreFormes(exemples, "tri-1")</code> prend aussi en compte la ponctuation. Avec <code>ia.orienter(modele, phrase, 40, "urgent", 70)</code>, la classe « urgent » exige 70 points au lieu de 40. Si <code>relire</code> vaut vrai, une personne prend le relais.</p>${action("/compilateur","Voir les instructions","textlink")}</section>
${guide07}
${chapitre}
<article id="version-05"><p class="eyebrow">Version 0.5</p><h2>Une date, une limite, un refus.</h2>
<p>Votre équipe veut relire les contrats qui expirent au plus tard le 31 mars. Le type <code>date</code> vérifie que le jour existe. Le signe <code>&lt;=</code> inclut le 31 mars.</p>
<pre><code>règle trimestre
  entrée expiration : date
  si expiration &lt;= "2027-03-31" alors vérifier
  sinon conserver
fin</code></pre>
<p>Dans le CSV, écrivez <code>2027-03-31</code>. Le 29 février 2028 est valide. Le 29 février 2027 est refusé. Pour comparer deux dates du dossier, utilisez <code>si livraison &gt; $limite alors vérifier</code> avec deux entrées de type date.</p>
<div class="actions">${action("/atelier?cas=echeance", "Essayer les contrats", "textlink")}${action("/formation#lecon-10", "Faire l’exercice", "textlink")}</div>
<h3>Vérifier que la règle refuse le bon dossier</h3>
<p>Un atelier a contrôlé 200 pièces. Quelqu’un en déclare 201 défectueuses. La précondition <code>exiger</code> arrête le calcul. Pour vérifier la cause du refus, ajoutez cet exemple à une règle qui déclare le code COMPTAGE.</p>
<pre><code>exemple "Comptage impossible"
  avec controlees = 200, defauts = 201
  alors erreur COMPTAGE
fin</code></pre>
<p>Un autre code fait échouer le test. Dans le fichier CSV réel, une seule ligne incohérente interrompt le lot entier. Dans l’atelier, essayez de remplacer <code>201</code> par <code>199</code> dans l’exemple pour observer la différence.</p>
<div class="actions">${action("/atelier?cas=qualite", "Tester le refus", "textlink")}${action("/formation#lecon-11", "Écrire la précondition", "textlink")}</div>
<h3>Réexaminer un document modifié</h3>
<p>Une capacité autorise une proposition dans la règle. L’application hôte peut limiter son usage à la version approuvée du document, pour une personne et une seule tentative. Dans la démonstration, approuvez le fichier puis ajoutez une ligne.</p>
<div class="actions">${action("/securite#accord", "Essayer l’accord unique", "textlink")}${action("/technique#lots", "Préparer un lot en Go", "textlink")}</div></article>
<article id="version-04"><p class="eyebrow">Version 0.4</p><h2>Que faut-il vérifier avant de décider ?</h2>
<h3>1. Regrouper les informations</h3><p>Une structure nomme les champs obligatoires. Ici, <code>article.stock</code> est le nombre en rayon. Le point indique que le stock appartient à cet article. Les colonnes du CSV reprennent ces noms.</p>
<pre><code>structure Article
  champ stock : entier
  champ quantite : entier
fin
règle reserve
  entrée article : Article
  exiger article.stock &gt;= 0 et article.quantite &gt; 0 sinon erreur QUANTITE "Vérifiez les quantités."
  soit reste = article.stock - article.quantite
  si reste &lt; 0 alors vérifier
  si reste &lt; 5 alors proposer "Réassort"
  sinon conserver
fin</code></pre>
<h3>2. Refuser une donnée ou prévoir un repli</h3><p>Une quantité nulle arrête le lot avec le code <code>METIER.QUANTITE</code>. Pour un calcul dont on sait traiter l’échec, <code>essayer</code> donne une seconde expression. Elle doit avoir le même type et n’est calculée qu’en cas d’erreur arithmétique.</p>
<pre><code>soit cadence = essayer(lot.pieces / lot.heures, -1)
si cadence &lt; 0 alors vérifier</code></pre>
<p>Avec zéro heure ou un quotient non entier, la valeur −1 sert ici à demander un contrôle. Un champ absent ou mal typé interrompt toujours le lot.</p>
<div class="actions">${action("/atelier?cas=reserve", "Modifier le stock", "textlink")}${action("/atelier?cas=rendement", "Provoquer le repli", "textlink")}</div>
<h3>3. Protéger une proposition</h3><pre><code>si message.externe et message.fichiers &gt; 0 alors proposer "Relecture externe" requiert diffusion_externe</code></pre>
<p>Sans capacité, la décision est « vérifier ». Dans l’atelier, simulez l’accord de <code>diffusion_externe</code>. Comparez les deux traces. La règle ne donne aucun droit réel et ne peut contacter personne.</p>
<h3>4. Lire la trace</h3><p>Le premier dossier du CSV est expliqué sous le résultat. Les huit dernières traces disparaissent au rechargement. Dans la commande locale, <code>--trace</code> explique un dossier et <code>--journal</code> enregistre une trace par évaluation dans un dossier existant.</p>
<div class="actions">${action("/atelier?cas=diffusion", "Tester l’autorisation", "textlink")}${action("/technique", "Voir les commandes", "textlink")}</div>
</article>
<article id="version-03"><p class="eyebrow">Nouveautés · 0.3</p>
<h2>Un devis, deux frais, un centime de trop.</h2>
<p>Un client accepte jusqu’à 54,99 € de réparations. Il y a trois interventions de 20 €, 0 € et 30 €. L’atelier ajoute 2,50 € par intervention payante. La deuxième est sous garantie. Elle est gratuite, frais compris.</p>
<pre><code>20,00 € + 2,50 € = 22,50 €
 0,00 €          =  0,00 €
30,00 € + 2,50 € = 32,50 €
Total            = 55,00 €</code></pre>
<p>Le total dépasse le plafond de 0,01 €. Le programme propose de redemander l’accord. Dans les données de l’atelier, remplacez <code>54.99</code> par <code>55.00</code>, puis cliquez sur « Exécuter ». Observez la ligne D2.</p>
<a class="textlink" href="/atelier?cas=reparation">Modifier le devis ${arrow("ne")}</a>
<h3>Écrire une fonction</h3>
<p>Une fonction reçoit des valeurs, applique une formule et renvoie un résultat. Les deux mentions <code>décimal</code> indiquent le type du montant reçu et celui du résultat. Le point sert de séparateur décimal dans le programme.</p>
<pre><code>fonction avec_frais(montant : décimal) : décimal = montant + 2.50</code></pre>
<p>Les opérations <code>+</code>, <code>-</code>, <code>*</code> et <code>/</code> respectent les parenthèses et les priorités usuelles. Avec des entiers, <code>5 / 2</code> est refusé car le résultat n’est pas entier. Écrivez <code>5.00 / 2</code> pour obtenir exactement 2,50. Le moteur signale une division par zéro ou une précision insuffisante.</p>
<h3>Traiter une liste</h3>
<p><code>filtrer</code> garde seulement les montants positifs. <code>transformer</code> applique la fonction à chacun. <code>somme</code> additionne les nouveaux montants. La liste d’origine reste inchangée.</p>
<pre><code>soit payants = filtrer(montants, atelier.facturable)
soit facturés = transformer(payants, atelier.avec_frais)
soit total = somme(facturés)</code></pre>
<p>Les listes contiennent au plus 32 valeurs du même type. <code>taille</code> donne leur nombre. Vérifiez que la liste contient des éléments avant d’en demander le minimum ou le maximum. La première position vaut 1.</p>
<h3>Réutiliser un module</h3>
<p>Le devis et le suivi peuvent partager le module <code>atelier</code>. Son nom précède celui de la fonction. Seul le seuil de décision change entre les deux programmes.</p>
<pre><code>utiliser atelier
règle reparation
  entrée montants : liste(décimal)
  entrée plafond : décimal
  si taille(montants) = 0 ou minimum(montants) &lt; 0 ou plafond &lt; 0 alors vérifier
  si atelier.total(montants) &gt; $plafond alors proposer "Demander un accord"
  sinon conserver
fin</code></pre>
<p>Dans le navigateur, le module se trouve au début du programme. Pour le terminal, téléchargez les fichiers ci-dessous dans le même dossier. La commande fournit explicitement le module. Le texte de la règle ne peut ouvrir aucun fichier.</p>
<div class="actions"><a href="/projet/atelier.sialors" class="download" download>Module</a><a href="/projet/devis.sialors" class="download" download>Devis</a><a href="/projet/suivi.sialors" class="download" download>Suivi</a><a href="/projet/lot.csv" class="download" download>Données CSV</a></div>
<pre><code>sialors --module atelier.sialors comparer devis.sialors suivi.sialors lot.csv</code></pre>
<p>Seul le dossier D1 change. Son total atteint exactement le plafond. Le suivi utilise <code>&gt;=</code> tandis que le devis utilise <code>&gt;</code>.</p>
<a class="textlink" href="/cas/reparation">Lire le cas complet ${arrow("ne")}</a>
</article>
<article id="types-20"><p class="eyebrow">Aperçu 2.0 · Types</p><h2>Que remplace la lettre T ?</h2>
<p>Un type indique quelles valeurs une opération accepte. Un entier se prête à une addition. Un code comme « A17 » est du texte. Une liste de colis contient toujours des colis.</p>
<p>Dans <code>Etiquette[T]</code>, la lettre T laisse le type du contenu à préciser. Si vous donnez un poids entier, SiAlors comprend que T désigne un entier. Pour associer un numéro à un poids, <code>Etiquette[A, B]</code> réserve deux places et <code>Etiquette(texte, entier)</code> précise ces deux types.</p>
<p><code>series.appliquer</code> utilise une fonction sur chaque élément. Vous pouvez ainsi passer des colis à leurs numéros. Pour obtenir une seule valeur, comme la masse totale, utilisez <code>series.reduire</code>. Pour les retrouver par ville, utilisez <code>series.regrouper</code>. Si chaque numéro doit être unique, <code>series.indexer</code> refuse les doublons.</p>
<h3>400 représente-t-il un poids ou un prix&nbsp;?</h3>
<p>Avec <code>type Grammes = entier</code>, la fonction de pesée exige une masse. Elle refusera <code>Centimes(400)</code>. Une masse nulle demande une nouvelle pesée. Une masse excessive produit un refus. Les autres colis ont un prix.</p>
<pre><code>type Grammes = entier
type Centimes = entier
variante Offre = Tarif(Centimes) ou Refus(texte) ou AVerifier</code></pre>
<p>Le mot <code>variante</code> énumère les réponses possibles. Dans <code>selon offre</code>, écrivez un <code>cas</code> par réponse. Si vous en oubliez un sans prévoir de <code>sinon</code>, la compilation s’arrête. <a href="/exemples/affranchissement.sialors">Lire le fichier complet</a>.</p>
<p>Une fonction générique peut aussi servir d’argument. Si <code>copier[A]</code> reçoit une valeur et la renvoie, <code>series.appliquer(prix, copier)</code> déduit le type de chaque valeur à partir de la liste. Si la signature reste ambiguë, précisez-la avec <code>soit f : fonction(entier,entier) = copier</code>.</p>
<a class="textlink" href="/types">Corriger six erreurs de type ↗</a></article>
<article id="version-20"><p class="eyebrow">Aperçu 2.0 · Application</p><h2>Pourquoi séparer le calcul de la règle ?</h2><p>Si la boutique change son délai de retour, modifiez <code>garantie.sialors</code>. Le programme qui présente la demande reste le même. <code>Faits(montant: 100.00, jours: 30)</code> donne un nom à chaque valeur. <code>garantie.decider(achat)</code> retourne la décision, sa proposition, sa ligne et une empreinte des instructions.</p><p>Le montant est conservé au millionième. Le nom et le type de chaque champ doivent être exacts. Les trois exemples de la règle sont contrôlés par la commande <code>tester</code>. Aucune proposition n’effectue un remboursement.</p><a class="textlink" href="/retours">Ouvrir les deux fichiers et tester une limite</a></article>
<article id="relais-guide"><p class="eyebrow">Services · Deux hôtes</p><h2>Une station, un bulletin.</h2>
<p>Essayez d’abord <a class="textlink" href="/formation#etape-43">les exercices 43 à 45</a>. Une clé sert à reconnaître une demande déjà enregistrée. Un bail réserve un message pendant une durée limitée. Une génération distingue les tentatives successives.</p>
<pre><code>${e(readFileSync(new URL("../../projets/controles/transmission.sialors",import.meta.url),"utf8").split("\n\n")[0])}</code></pre>
<p>À la ligne 7, une confirmation ou un bail encore valide empêche un second envoi. La ligne 8 demande une vérification lorsqu’un contact a eu lieu sans garantie suffisante. La ligne 9 suspend une première émission si les droits ont changé. La ligne 10 réutilise la clé du message. La dernière branche correspond à l’envoi initial.</p>
<p>Dans la file réelle, le nombre de tentatives reste borné. La ligne <code>livrer</code> de la station déclare une adresse HTTPS. Ajoutez <code>dédupliquer</code> uniquement si le destinataire sait rendre le reçu du premier envoi.</p>
<div class="actions">${action("/relais","Essayer les règles")}${action("/technique#service-partage","Déclarer les hôtes","textlink")}</div></article>
<article id="dates-guide"><p class="eyebrow">Aperçu 2.0 · Calendrier</p><h2>Un retour le 29 février.</h2>
<p>La boutique attend une demande au plus tard trente jours après l’achat. Le 30 janvier 2028 plus trente jours donne le 29 février. L’année 2100 n’aura pas de 29 février.</p>
<pre><code>utiliser temps

programme delai
  soit achat = temps.lireDate("2028-01-30")
  si valide(achat) alors
    afficher temps.ajouterJours(valeur(achat), 30)
  fin
fin</code></pre>
<p>À la ligne 4, <code>lireDate</code> renvoie une option. La ligne 5 empêche de lire une date invalide. La ligne 6 affiche le jour civil. Une durée s’écrit avec son unité, par exemple <code>temps.lireDuree("2 h")</code>. Sa valeur représente 7 200 secondes. Un jour de calendrier ne dépend pas du fuseau horaire.</p>
<h3>Clef absente, valeur effacée ou zéro&nbsp;?</h3>
<p>Sur le retour R01, une mise à jour partielle sans le champ <code>frais</code> garde la valeur courante. Avec <code>"frais": null</code>, elle l’efface. Avec <code>"frais": 0</code>, elle enregistre zéro. <code>fourni</code> vérifie si la clé figure dans la demande, <code>valide</code> si elle porte une valeur.</p>
<h3>Écrire avec les suggestions</h3>
<p>Tapez <code>temps.</code> après avoir importé le module. La liste montre la signature et la valeur de retour. En tapant une parenthèse ou une virgule dans un appel connu, repérez l’argument à compléter. Si vous préférez faire apparaître la liste à la demande, désactivez Auto et utilisez Ctrl + Espace ou Compléter.</p>
<div class="actions">${action("/echeances#retour-boutique","Intégrer une règle à une boutique")}${action("/echeances#calendrier","Modifier les trente jours","textlink")}${action("/programmes#libre","Écrire librement","textlink")}</div></article>
<article id="vigilance-guide"><p class="eyebrow">Aperçu 2.0 · IA locale</p><h2>Comment lire une prévision ?</h2>
<p>La liste va du jour le plus ancien au plus récent. L’horizon de 1 signifie que l’on veut prévoir la journée suivante. Le résultat de <code>ia.surveiller</code> conserve le dernier relevé, la médiane et la raison d’une alerte.</p>
<pre><code>${e(readFileSync(new URL("../../projets/intelligence/retours/principal.sialors",import.meta.url),"utf8").split("\ntest ")[0].trim())}</code></pre>
<p>Le dernier relevé vaut 200 et la médiane vaut 100. La prévision reste à 100 avec une alerte. Dans l’atelier, choisissez « Jour 2 » et relevez la ligne qui demande encore une vérification. Comparez avec « Jour 4 ».</p>
<div class="actions">${action("/vigilance","Essayer trois durées")}${action("/llms/exemples/retours.sialors","Lire le programme et les tests","textlink")}</div></article>
<article id="historique-avis"><p class="eyebrow">Aperçu 2.0 · Historique</p><h2>Que change le signe égal à 100 € ?</h2>
<p>Avec <code>montant &gt; 100.00</code>, un retour de 100 € à J30 passe en revue simplifiée à la ligne 6. Avec <code>montant &gt;= 100.00</code>, la ligne 5 demande une vérification. À J31, la règle s’arrête déjà à la ligne 4.</p>
<p>Pour garder la preuve dans une action protégée en transaction, écrivez <code>garantie.consigner(faits, x.code)</code>. Pour calculer sans enregistrer, gardez <code>garantie.decider(faits)</code>.</p>
<p>Relisez d’abord le reçu, puis recalculez la décision avec la règle et les faits enregistrés. Simulez enfin un autre seuil. Un changement de ligne seul n’a pas le même effet qu’un changement d’action.</p>
<a class="textlink" href="/avis">Retrouver le reçu et simuler la règle</a></article>
<article id="nouveautes"><p class="eyebrow">Version 0.2</p><h2>Et si le seuil change à chaque dossier ?</h2>
<h3>Comparer deux colonnes</h3><p>Treize invités, douze places. La règle lit les deux chiffres dans la demande. Le signe <code>$</code> indique que la valeur de droite vient du dossier. Les deux champs doivent avoir le même type.</p>
<pre><code>si invités &gt; $capacité alors proposer "Chercher une autre salle"</code></pre>
<p>Dans les données de l’atelier, remplacez <code>13,12</code> par <code>13,14</code>, puis cliquez sur « Exécuter ». Les treize personnes tiennent désormais dans la salle. La règle reste identique.</p>
<a class="textlink" href="/atelier?cas=reservation">Essayer avec une salle ${arrow("ne")}</a>
<h3>Traiter un pourcentage exact</h3><p>Une offre standard à 14,99 % suit le circuit ordinaire. À 15 %, elle part en relecture. Écrivez <code>14.99</code> avec un point dans le programme et le fichier CSV. Le type <code>décimal</code> refuse les valeurs à plus de six chiffres après le point. Aucun arrondi ne fait franchir un seuil.</p>
<pre><code>entrée remise : décimal
si non (remise entre 0 et 100) alors vérifier</code></pre>
<p>Les bornes 0 et 100 sont incluses. Une valeur de 100,01 % demande donc une vérification.</p>
<a class="textlink" href="/atelier?cas=devis">Tester les remises ${arrow("ne")}</a>
<h3>Regrouper plusieurs cas</h3><p>Pour un assistant, modifier une tâche ou la supprimer exige le même accord. Le mot <code>dans</code> permet de regrouper jusqu’à 32 valeurs distinctes dans une condition.</p>
<pre><code>si opération dans (modification, suppression) alors proposer "Demander un accord"</code></pre>
<p>Remplacez <code>modification</code> par <code>suppression</code> dans le CSV. Vérifiez que l’accord reste demandé. Aucune opération n’est exécutée.</p>
<a class="textlink" href="/atelier?cas=assistant">Tester l’assistant ${arrow("ne")}</a></article>
${cas.map((c) => `<article id="${c.id}"><p class="eyebrow">${c.nom}</p><h2>${c.titre}</h2><p>${c.contexte}</p><pre><code>${e(source(c)).trim()}</code></pre><div class="actions"><a class="textlink" href="${live ? "/atelier?cas=" : "/?cas="}${c.id}${live ? "" : "#exemples"}">Essayer cette règle ${arrow("ne")}</a><a class="download" href="/exemples/${c.id}.sialors" download>Télécharger le fichier</a></div></article>`).join("")}</div></section>`;
