import { bases } from "../src/bases.mjs";
import { action, arrow, e } from "./outils.mjs";
import { version } from "./edition.mjs";
const premier = bases[0];
export const installer = `<section class="wrap cahier installer">
<div class="tete-cahier"><div><p class="eyebrow">SiAlors · ${version}</p><h1>Premier démarrage<span>.</span></h1></div><div><p>Le plus simple est d’écrire trois lignes dans le navigateur. Le <a href="https://github.com/Leghis/SiAlors">code source est disponible sur GitHub</a>. Les paquets d’essai Mac et Linux restent privés.</p>${action("/debuter", "Essayer sans installer")}</div></div>
<div class="plan-cahier"><div class="sujet"><p class="eyebrow">01 · Choisir sa version</p><h2>Où puis-je l’utiliser ?</h2><p>Une version de développement peut encore changer. Conservez vos projets dans un dossier distinct et travaillez sur des copies de vos données.</p></div>
<dl class="plateformes">
<dt>Navigateur récent</dt><dd>Disponible en ligne. Calculs et tests locaux avec WebAssembly. Pas de fichiers du poste, de ports ni de base réelle.</dd>
<dt>Mac avec puce Apple</dt><dd>Installation testée dans des dossiers vierges, avec les deux outils et le service local. Signature locale, sans notarisation Apple.</dd>
<dt>Linux x64 et ARM64</dt><dd>Installation et retour de version dans deux machines virtuelles Alpine sur le même Mac. Les essais incluent le compilateur et une application de calcul.</dd>
<dt>Windows et Mac Intel</dt><dd>Distribution native à qualifier. Utilisez le parcours dans le navigateur.</dd></dl></div>
<div class="plan-cahier"><div class="sujet"><p class="eyebrow">02 · Depuis le dépôt</p><h2>Construire les outils.</h2><p>Depuis un poste de développement avec Git, Make, Go et un compilateur C pour SQLite, préparez un nouveau dossier. La compilation initiale peut télécharger les dépendances. Pour le détail, lisez le <a class="textlink" href="https://github.com/Leghis/SiAlors#démarrer-depuis-les-sources">guide du dépôt</a>.</p></div>
<div><pre data-titre="Terminal"><code>git clone --branch main https://github.com/Leghis/SiAlors.git
cd SiAlors
make executable
./bin/siac version</code></pre><p>Pour ajouter l’aide à la saisie dans Visual Studio Code, lancez <code>make extension</code> avec Node.js et Python 3 puis utilisez la commande d’installation depuis un VSIX avec <code>bin/SiAlors.vsix</code>. Dans un fichier <code>.sialors</code>, tapez <code>p</code> et choisissez <code>programme</code>. La palette de commandes permet de vérifier les accès, de lancer les tests et de lire le C produit. <a class="textlink" href="https://github.com/Leghis/SiAlors/tree/main/editeur/vscode">Mode d’emploi de l’extension</a>.</p>
<details class="aide-longue"><summary>Si vous avez déjà reçu un paquet de poste</summary><p>Contrôlez la provenance et l’empreinte de l’archive avant de l’ouvrir. Les <a class="textlink" href="/paquets-v2.json">empreintes et signatures de cette édition</a> permettent une comparaison avec une copie de confiance. Extrayez le contenu dans un dossier privé vide. Le guide inclus détaille le retour à l’édition précédente.</p>
<pre><code>./installer verifier
./installer essayer
./installer activer ../mes-outils
../mes-outils/courant/siac version</code></pre>
<p>Le deuxième appel crée un service temporaire accessible uniquement sur ce poste. Il vérifie la restauration d’un reçu fictif. Pour revenir à la version précédente sur ce poste d’essai, arrêtez les applications et contrôlez d’abord vos sauvegardes. La commande <code>./installer retour ../mes-outils</code> sélectionne la dev.8 sans modifier la base. Les données de travail restent séparées. Utilisez ensuite un nouveau dossier et <code>../mes-outils/courant/siac</code> pour les exemples.</p></details>
<details class="aide-longue"><summary>Avec l’archive complète pour Mac</summary>
<pre data-titre="Terminal"><code>shasum -a 256 -c SiAlors-${version}-SHA256.txt</code></pre><p>Chaque fichier doit indiquer OK. En cas d’écart, arrêtez-vous. Les empreintes contrôlent les fichiers. Vérifiez aussi la provenance de la liste.</p>
<p>Décompressez l’archive dans un dossier neuf. Ouvrez un terminal dans le dossier SiAlors qui contient <code>bin</code>. Si macOS bloque l’ouverture, conservez ses protections et utilisez la version en ligne.</p>
<pre><code>./bin/sialors version
./bin/siac version</code></pre><p>La version affichée doit être <strong>${version}</strong>. Le second outil indique aussi SIA2.</p></details></div></div>
<div class="plan-cahier"><div class="sujet"><p class="eyebrow">03 · Écrire et lancer</p><h2>Bonjour, SiAlors.</h2><p>Créez un fichier en texte brut nommé <code>bonjour.sialors</code> à côté du dossier <code>bin</code>. Copiez les trois lignes. Enregistrez en UTF-8 pour préserver les accents.</p>
<a href="/exemples/bonjour.sialors" download class="textlink">Télécharger ce premier fichier ${arrow()}</a></div>
<div><pre><code>${e(premier.source)}</code></pre>
<pre><code>./bin/siac permissions bonjour.sialors
./bin/siac executer bonjour.sialors</code></pre>
<p>Le premier appel énumère les droits demandés sans exécuter votre programme. Ici, aucun droit système n’est nécessaire. Le deuxième affiche <strong>Bonjour</strong>.</p>
<p>Gardez <code>siac</code> pour compiler et lancer vos projets. Utilisez <code>sialors</code> pour les outils comme le formateur, le débogueur et la vérification avec le lecteur historique.</p>
${action("/programmes#ordinateur", "Construire une première application", "textlink")}</div></div></section>`;
