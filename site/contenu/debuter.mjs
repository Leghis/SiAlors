import { bases } from "../src/bases.mjs";
import { action, arrow, e } from "./outils.mjs";
import { version } from "./edition.mjs";
const premier = bases[0];
export const installer = `<section class="wrap cahier installer">
<div class="tete-cahier"><div><p class="eyebrow">SiAlors · ${version}</p><h1>Premier démarrage<span>.</span></h1></div><div><p>Le plus simple est d’écrire trois lignes dans le navigateur. Le <a href="https://github.com/Leghis/SiAlors">code source est disponible sur GitHub</a>. L’archive de test pour Mac reste privée.</p>${action("/debuter", "Essayer sans installer")}</div></div>
<div class="plan-cahier"><div class="sujet"><p class="eyebrow">01 · Choisir sa version</p><h2>Où puis-je l’utiliser ?</h2><p>Une version de développement peut encore changer. Conservez vos projets dans un dossier distinct et travaillez sur des copies de vos données.</p></div>
<dl class="plateformes">
<dt>Navigateur récent</dt><dd>Disponible en ligne. Calculs et tests locaux avec WebAssembly. Pas de fichiers du poste, de ports ni de base réelle.</dd>
<dt>Mac avec puce Apple</dt><dd>Archive de test privée. Les deux compilateurs et les services locaux sont disponibles. Signature locale, sans notarisation Apple.</dd>
<dt>Linux x64 et ARM64</dt><dd>Reconstruction du compilateur et essais ciblés en machine virtuelle. Aucune distribution Linux publique à installer.</dd>
<dt>Windows et Mac Intel</dt><dd>Distribution native à qualifier. Utilisez le parcours dans le navigateur.</dd></dl></div>
<div class="plan-cahier"><div class="sujet"><p class="eyebrow">02 · Mac avec puce Apple</p><h2>Vérifier l’archive.</h2><p>Si vous avez reçu l’archive Mac par un canal de confiance, réunissez dans le même dossier toutes les pièces de la distribution et la liste d’empreintes. Ouvrez le Terminal dans ce dossier.</p></div>
<div><pre data-titre="Terminal"><code>shasum -a 256 -c SiAlors-${version}-SHA256.txt</code></pre><p>Chaque fichier doit indiquer OK. En cas d’écart, arrêtez-vous. Les empreintes contrôlent les fichiers. Vérifiez aussi la provenance de la liste.</p>
<p>Décompressez l’archive dans un dossier neuf. Ouvrez un terminal dans le dossier SiAlors qui contient <code>bin</code>. Si macOS bloque l’ouverture, conservez ses protections et utilisez la version en ligne.</p>
<pre><code>./bin/sialors version
./bin/siac version</code></pre><p>La version affichée doit être <strong>${version}</strong>. Le second outil indique aussi SIA2.</p></div></div>
<div class="plan-cahier"><div class="sujet"><p class="eyebrow">03 · Écrire et lancer</p><h2>Bonjour, SiAlors.</h2><p>Créez un fichier en texte brut nommé <code>bonjour.sialors</code> à côté du dossier <code>bin</code>. Copiez les trois lignes. Enregistrez en UTF-8 pour préserver les accents.</p>
<a href="/exemples/bonjour.sialors" download class="textlink">Télécharger ce premier fichier ${arrow()}</a></div>
<div><pre><code>${e(premier.source)}</code></pre>
<pre><code>./bin/siac permissions bonjour.sialors
./bin/siac executer bonjour.sialors</code></pre>
<p>Le premier appel énumère les droits demandés sans exécuter votre programme. Ici, aucun droit système n’est nécessaire. Le deuxième affiche <strong>Bonjour</strong>.</p>
<p>Gardez <code>siac</code> pour compiler et lancer vos projets. Utilisez <code>sialors</code> pour les outils comme le formateur, le débogueur et la vérification avec le lecteur historique.</p>
${action("/programmes#ordinateur", "Construire une première application", "textlink")}</div></div></section>`;
