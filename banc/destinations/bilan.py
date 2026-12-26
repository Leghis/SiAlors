"""Bilan de la dev.4, avec les mêmes nombres dans l’archive et la documentation."""
import base64
from html import escape
import json
from pathlib import Path
from statistics import median
import sys

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "docs/mesures"
PUBLIC = ROOT / "site/public"
VERSION = "2.0.0-dev.4"


def lire(nom):
    return json.loads((DATA / (nom + "-v2.json")).read_text(encoding="utf-8"))


def num(v, n=1):
    return f"{v:,.{n}f}".replace(",", " ").replace(".", ",")


def variation(a, b):
    r = (a/b - 1)*100
    return ("+" if r >= 0.05 else "") + num(r) + " %"


def police(famille, nom, poids):
    source = (PUBLIC / ("polices/" + nom + ".woff2")).read_bytes()
    data = base64.b64encode(source).decode("ascii")
    return f"@font-face{{font-family:{famille};font-weight:{poids};src:url(data:font/woff2;base64,{data}) format('woff2')}}"


def balise(x):
    return escape(str(x)).replace("\n", "<br>")


class Rapport:
    def __init__(self):
        self.md = [f"# SiAlors {VERSION} · Bilan de la tâche 1 du 26 décembre 2026"]
        self.sections = []
        self.corps = []

    def page(self, rubrique, titre, resume):
        self.corps = []
        self.sections.append((rubrique, titre, self.corps))
        self.md.append("## " + titre)
        self.texte(resume, "intro")

    def texte(self, s, classe=""):
        self.md.append(s)
        self.corps.append(f'<p class="{classe}">{balise(s)}</p>')

    def inter(self, s):
        self.md.append("### " + s)
        self.corps.append(f"<h3>{balise(s)}</h3>")

    def code(self, s, langage="sialors"):
        self.md.append(f"```{langage}\n{s}\n```")
        self.corps.append(f"<pre><code>{escape(s)}</code></pre>")

    def tableau(self, colonnes, lignes, dense=False):
        data = [colonnes] + list(lignes)
        assert all(len(r) == len(colonnes) for r in data)
        t = ["| " + " | ".join(str(x).replace("|", "&#124;") for x in r) + " |" for r in data]
        t.insert(1, "|" + "---|"*len(colonnes))
        self.md.append("\n".join(t))
        entete = "".join(f'<th scope="col">{balise(k)}</th>' for k in colonnes)
        corps = "".join('<tr><th scope="row">'+balise(r[0])+'</th>' +
                        "".join(f"<td>{balise(c)}</td>" for c in r[1:])+"</tr>" for r in data[1:])
        css = "dense" if dense else ""
        self.corps.append(f'<div class="zone" tabindex="0" role="region" aria-label="Tableau, {balise(self.sections[-1][0])}"><table class="{css}"><thead><tr>{entete}</tr></thead><tbody>{corps}</tbody></table></div>')

    def reperes(self, items):
        self.md.append("\n".join(f"- **{a}** {b}" for a, b in items))
        self.corps.append('<dl>' + "".join(f"<div><dt>{balise(a)}</dt><dd>{balise(b)}</dd></div>" for a,b in items) + '</dl>')

    def graphique(self, items):
        maximum = max(v for _, a, b in items for v in [a,b])
        corps = ['<figure aria-label="Médianes sur 10 000 colis en millisecondes"><figcaption><span>Voie générale</span><span>Dev.4 optimisée</span></figcaption>']
        for nom, a, b in items:
            corps.append('<div class="barre"><b>' + balise(nom) + '</b><div>')
            for formule, v in (("generale", a), ("rapide", b)):
                corps.append(f'<div class="{formule}"><i style="width:{v/maximum*100:.2f}%"></i><span>{num(v/1e6,2)}</span></div>')
            corps.append('</div></div>')
        self.corps.append("".join(corps) + '</figure>')

    def livrer(self, sortie, markdown):
        logo = (PUBLIC / "logo.svg").read_text()
        logo2 = (PUBLIC / "logo-inverse.svg").read_text()
        style = (police("DM", "dm-sans", "100 1000") + police("Plex", "plex-mono", "400") +
                 police("News", "newsreader", "200 800") + Path(__file__).with_suffix(".css").read_text())
        pages = []
        total = len(self.sections)
        for j,(rubrique,titre,corps) in enumerate(self.sections,1):
            ent = "h1" if j==1 else "h2"
            if j==1:
                corps.append('<nav aria-label="Sommaire">'+ "".join(
                    f'<a href="#p{i}"><small>{i:02}</small>{balise(r)}</a>' for i,(r,_,_) in enumerate(self.sections[1:],2)
                )+"</nav>")
            pages.append(f"""<section id="p{j}"><header><a aria-label="Revenir au sommaire" href="#p1">{logo}{logo2}</a>
              <span>{VERSION} &nbsp; / &nbsp; 26.12.2026</span></header><article>
              <div class="rubrique">{balise(rubrique)}</div><{ent}>{balise(titre)}</{ent}>
              {''.join(corps)}</article><footer><a href="#p1">SiAlors &nbsp; / &nbsp; Tâche 1 sur 6</a>
              <span>Version d’essai {VERSION}</span><b>{j:02} &nbsp; / &nbsp; {total:02}</b></footer></section>""")
        html = f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>SiAlors · {VERSION} · Bilan de la tâche 1</title>
<style>{style}</style></head><body><main>{''.join(pages)}</main></body></html>"""
        sortie.write_text(html,encoding="utf-8")
        self.md.append("[Choix de conception](architecture-2.0-dev.4.md) · [Référence](langage.md) · [Exemple Offres](../projets/programmes/offres/README.md) · [Service Envois](../projets/services/envois/README.md) · [Protocole du banc](../banc/README.md) · [Inventaire de distribution](mesures/distribution-v2.json) · [Publication du site](publication-site-2.0-dev.4.md)")
        markdown.write_text("\n\n".join(self.md)+"\n",encoding="utf-8")


def produire(r):
    editions = lire("editeurs")["cas"]
    lots = lire("destinations")["cas"]
    mem = lire("memoire-projets")["stats"]
    a, b = mem["2.0.0-dev.3"], mem[VERSION]
    long = lire("latences")["cas"]
    config = lire("distribution")
    assert config["version"] == VERSION
    tests = config["validations"]
    acces = tests["llms"]
    deploiement = tests["publication"]
    assert acces["atelierPublic"] == acces["atelierDuPaquet"] == VERSION
    assert deploiement["fichiers"] == tests["fichiersSite"]
    assert deploiement["pourcentage"] == 100
    reference = acces["ressources"]["langage.txt"]["public"]["octets"]
    noms = {"equilibre":"Répartition égale", "absentes":"Cinq groupes vides", "pointe":"Pointe sur Lyon", "tarifs":"Tarifs JSON"}
    durees = [(noms[c["id"]], c["stats"]["Reference"]["p50"], c["stats"]["SiAlors"]["p50"]) for c in lots[:3]]
    gains = [100 * (1 - y/x) for _,x,y in durees]
    assert min(gains) > 0
    r.page("Langage et outils", "Un même projet, du code au tarif.",
           "Dans les deux éditeurs, modifier le type d’un module signale désormais les appels à corriger. Une fois le projet valide, le prix garde son unité jusque dans la réponse JSON.")
    r.reperes([("21 / 21", "projets reconnus dans chaque éditeur et vérifiés sur le web"),
               ("2,3 M", "de colis contrôlés par voie de la dev.4 sur les quatre nouveaux cas"),
               ("0", "reçu enregistré pour les entrées invalides du test d’envoi")])
    r.inter("Ce que change cette édition")
    r.texte("Les 19 projets historiques passent dans les deux ordres d’ouverture. La dev.3 en acceptait 17 dans siac. Deux nouveaux projets, Offres et Envois, relient les fonctions génériques, les unités, les variantes et le contrat HTTP.")
    r.texte(f"Sur les trois tris par clé texte, la médiane baisse de {num(min(gains))} à {num(max(gains))} % face au parcours général. Go spécialisé reste plus rapide sur les quatre nouveaux cas. Les délais de diagnostic et les régressions sont détaillés ci-après.", "note")
    r.texte(f"Le site, les ateliers et le guide des assistants utilisent la version {VERSION}. Le paquet Mac reste privé. Cette édition ne modifie pas l’expérience d’entraînement menée séparément. La tâche 2 attend un nouveau feu vert.", "source")
    r.page("Projet et modules", "Une erreur visible au bon endroit.",
           "Le serveur de langage associe les textes ouverts dans le même dossier. Fermer un module le rend immédiatement indisponible, même s’il existe encore sur le disque.")
    r.inter("Le même essai dans sialors et siac")
    r.tableau(["Projet", "Modification volontaire", "Emplacement indiqué"], [
        ("Devis", "Le tarif attend une liste de textes.", "principal.sialors, ligne 6, colonne 30. Vérifier les lignes du devis."),
        ("Retours", "Le nombre de jours devient décimal.", "principal.sialors, ligne 46, colonne 21. Le champ jours reste entier."),
        ("Offres", "Le prix de 290 devient un poids.", "port.sialors, ligne 14, colonne 23. Centimes est attendu.")])
    r.texte("Deux fichiers ouverts utilisent le module modifié. Après correction, leurs diagnostics disparaissent. Si on ferme l’un des fichiers et qu’on réintroduit la faute, seul le fichier encore ouvert la signale.")
    r.inter("La correction à vérifier")
    r.code("retourner Tarif(Centimes(290))")
    r.texte("La commande de vérification au format JSON renvoie le fichier, la ligne et la colonne de la faute. L’éditeur indique le symbole. Le terminal et le navigateur comptent les caractères à partir de 1. Le protocole LSP compte à partir de 0, en unités UTF-16.")
    r.texte("La synchronisation accepte 64 documents ouverts. Un module seul est vérifié avec le programme qui l’importe. En cas de répétition d’un nom sur une ligne, la colonne peut viser la première occurrence plausible. La navigation et le formatage restent propres à sialors.", "note")
    r.texte("Preuves · scripts/parite_editeurs.py et site/tests/projets.mjs", "source")
    r.page("Signatures et unités", "Garder le sens d’un nombre.",
           "Un colis de 400 g coûte 290 centimes. Une masse de 0 g demande une nouvelle pesée. L’atelier des colis permet de corriger le code et de récupérer les deux résultats sans quitter le navigateur.")
    r.inter("Une fonction générique dans une série")
    r.code("fonction copier[A](x : A) : A = x\n\nsoit tarifs = series.appliquer(colis, port.calculer)\nsoit copie = series.appliquer(tarifs, copier)")
    r.texte("Le premier appel produit une liste de port.Offre. Ce type suffit à déterminer l’entrée et la sortie de copier pour le second appel. Une autre utilisation de copier peut choisir un autre type.")
    r.texte("Une lettre restée libre, une contrainte non démontrée, deux signatures incompatibles ou une équation de type circulaire arrêtent la compilation. La profondeur et l’effort de résolution sont bornés.")
    r.inter("Le document obtenu après relecture")
    r.code('[{"Tarif":{"port.Centimes":290}},{"AVerifier":null}]', "json")
    r.texte("Chaque variante ne porte qu’une branche. Chaque unité explicite porte son nom qualifié. L’atelier retire le téléchargement du résultat dès qu’on modifie le programme ou son module.")
    r.texte("Pour exiger cette distinction, utiliser json.encoderType et json.decoderType. Les clients historiques qui échangent une unité sous la clé valeur gardent ce format. Il ne permet pas de prouver que le nombre vient d’un prix.", "note")
    r.texte("Sources · projets/programmes/offres et docs/mesures/offres.json", "source")
    r.page("Contrat HTTP", "Refuser avant toute écriture.",
           "Le service Envois calcule une simulation pour un groupe de colis. Le code A17 vient de la route POST /envois/A17. Le corps peut préciser une note pour chaque colis et un plafond pour l’ensemble.")
    r.inter("Une demande de 500 g")
    r.code('{"colis":[{"masse":{"Grammes":400}},\n          {"masse":{"Grammes":100},"note":null}]}', "json")
    r.inter("La réponse reçue")
    r.code('{"code":"A17","masse":{"Grammes":500},\n "offre":{"Tarif":{"Centimes":290}}}', "json")
    r.tableau(["Situation", "HTTP", "Effet observé"], [
        ("Identité absente", "403", "Accès refusé."),
        ("Onze corps invalides", "400", "Aucun reçu en base."),
        ("Cinq demandes valides", "200", "Cinq réponses et cinq reçus."),
        ("Les cinq reprises", "200", "Réponses identiques, aucun reçu en plus."),
        ("Même clé, autre demande", "409", "Conflit, état conservé.")])
    r.texte("Ces contrôles passent sur sialors, siac et un exécutable sans les sources. Le contrat OpenAPI 3.1 est identique. Un validateur indépendant vérifie cinq couples demande et réponse ainsi que quatorze contre-exemples.")
    r.texte("Le schéma décrit les structures, les choix exclusifs et les limites numériques. Le lecteur contrôle aussi les clés répétées et la notation des nombres, qui peuvent disparaître après conversion en objets. Aucun transport réel n’est commandé.", "note")
    r.texte("Preuves · scripts/envois.py, scripts/valider-openapi.py et docs/mesures/envois-openapi.json", "source")
    r.page("Délais des éditeurs", "Du premier signal à la correction.",
           "Une petite règle contient un nom de variable inconnu. Le premier délai s’arrête à la réception du diagnostic. Le second part du texte corrigé et se termine quand la liste des erreurs est vide.")
    lignes = []
    for c in editions:
        for outil in ("siac", "sialors"):
            x, y = [c["stats"][outil+"-dev"+i] for i in "34"]
            lignes.append((c["nom"].capitalize()+" · "+outil, x, y))
    for k, nom in [("diagnostic", "Premier diagnostic"), ("correction", "Après correction")]:
        r.inter(nom + " en microsecondes")
        r.tableau(["Règle et éditeur", "P50 dev.3", "P50 dev.4", "Écart", "P95 dev.3", "P95 dev.4"], [
            [n, num(x[k]["p50"]/1000), num(y[k]["p50"]/1000), variation(y[k]["p50"],x[k]["p50"]),
             num(x[k]["p95"]/1000), num(y[k]["p95"]/1000)] for n,x,y in lignes], True)
    det = sum(y["diagnostic"]["p50"]>x["diagnostic"]["p50"] for n,x,y in lignes)
    cor = sum(y["correction"]["p50"]<x["correction"]["p50"] for n,x,y in lignes)
    r.texte(f"Le premier diagnostic prend plus de temps dans {det} cas sur six. La correction est plus rapide dans {cor} cas. Les deux éditeurs indiquent maintenant le mot erroné. Cette campagne ne permet pas d’isoler le coût de la seule localisation.", "note")
    r.texte("P50 désigne la médiane. Le P95 est la durée sous laquelle se terminent au moins 95 % des essais. Les 480 sessions sont réparties en 40 essais par règle, version et éditeur après initialisation. Ces durées ne comprennent ni le démarrage du processus ni le dessin de l’interface.", "source")
    r.page("Tri des colis", "Quand cinq destinations restent vides.",
           "Le programme lit les clés texte, refuse les doublons, regroupe les colis et conserve leur ordre. Même sans colis, chacune des huit destinations doit apparaître avec son nombre et son poids total.")
    r.inter("Médiane par lot de 10 000 colis en millisecondes")
    r.graphique(durees)
    r.tableau(["Profil", "Dev.3", "Dev.4", "Générale", "Go", "Python", "JS"], [
        [noms[c["id"]]]+[num(c["stats"][k]["p50"]/1e6,2) if k in c["stats"] else "—"
                         for k in ("Dev3","SiAlors","Reference","Go","Python","JavaScript")] for c in lots], True)
    r.texte("La voie générale exécute le même programme SiAlors sans le chemin optimisé. La dernière ligne mesure une autre opération, le calcul, l’encodage, la relecture et la réécriture des offres. La dev.3 ne propose pas ce format.", "source")
    r.inter("Sorties vérifiées après le chronométrage")
    r.tableau(["Tri", "Conserver", "Vérifier", "Total", "P95 dev.4"], [
        [noms[c["id"]],num(c["conserver"],0),num(c["verifier"],0),num(c["lots"]*10000,0),
         num(c["stats"]["SiAlors"]["p95"]/1e6,2)+" ms"] for c in lots[:3]])
    r.texte("Chaque tri porte sur 60 lots et les tarifs sur 50. La comparaison porte sur chaque ligne, y compris les colis conservés, et les 500 000 offres. Les cas du lot vide et du doublon final sont vérifiés séparément. Les quatre témoins Go restent plus rapides sur ces entrées.", "note")
    repet = lire("dev.4-confirmation/destinations")["cas"]
    reped = lire("dev.4-confirmation/editeurs")["cas"]
    r.page("Second passage", "Les gains se répètent-ils ?",
           "Un deuxième passage reprend les quatre profils, les 230 lots et les 480 sessions d’édition. Les empreintes des données, des résultats et des requêtes sont identiques. Les durées, elles, varient.")
    r.inter("Nouvelles médianes par lot en millisecondes")
    r.tableau(["Profil","Dev.4","Générale","Écart","Go","Python","JS"], [
        [noms[c["id"]],num(c["stats"]["SiAlors"]["p50"]/1e6,2),num(c["stats"]["Reference"]["p50"]/1e6,2),
         variation(c["stats"]["SiAlors"]["p50"],c["stats"]["Reference"]["p50"])] +
        [num(c["stats"][k]["p50"]/1e6,2) for k in ("Go","Python","JavaScript")] for c in repet], True)
    nouveaux = [100*(1-c["stats"]["SiAlors"]["p50"]/c["stats"]["Reference"]["p50"]) for c in repet[:3]]
    r.texte(f"Sur les trois tris, le gain face au parcours général est compris entre {num(min(nouveaux))} et {num(max(nouveaux))} % lors de cette répétition. Go reste plus rapide dans les quatre profils. Les chiffres des deux campagnes sont conservés séparément.")
    r.inter("Édition, nouvelles médianes en microsecondes")
    bis=[]
    for c in reped:
        for outil in ("siac","sialors"):
            x,y = [c["stats"][outil+"-dev"+v] for v in "34"]
            bis.append((c["nom"].capitalize()+" · "+outil,x,y))
    r.tableau(["Règle et éditeur","Erreur dev.3","Erreur dev.4","Corrigé dev.3","Corrigé dev.4"],
              [[nom]+[num(obj[phase]["p50"]/1000) for phase in ("diagnostic","correction") for obj in (x,y)] for nom,x,y in bis],True)
    avant = sum(y["diagnostic"]["p50"]<x["diagnostic"]["p50"] for _,x,y in bis)
    apres = sum(y["correction"]["p50"]<x["correction"]["p50"] for _,x,y in bis)
    r.texte(f"La dev.4 affiche le diagnostic plus vite dans {avant} cas sur six et efface l’erreur plus vite dans {apres} cas sur six. Les premiers diagnostics ralentissent donc le plus souvent, même lorsque la correction est plus rapide.", "note")
    r.texte("Une machine unique et deux passages ne suffisent pas à établir une durée garantie. Sources · docs/mesures/dev.4-confirmation et banc/destinations/confirmer.py.", "source")
    r.page("Compilation et mémoire", "Comparer deux campagnes.",
           "Chaque campagne regroupe quatre séries de 40 lectures par version et par chemin. Dans cette épreuve, Go désigne le lecteur de SiAlors écrit en Go. Le programme à compiler reste le même.")
    familles = []
    for fichier in ("mediane160","seconde"):
        d = lire(fichier)
        familles.append([{c["Nom"]: c for c in d[k]["autonomie"]["cas"] if c["Phase"]=="compilation"} for k in ("A","B")])
    (av,ap),(av2,ap2) = familles
    assert len(av)==9 and set(av)==set(ap)==set(av2)==set(ap2)
    r.inter("Compilation complète, médianes en microsecondes")
    r.tableau(["Source","Dev.3 A","Dev.4 A","Go A","Dev.3 B","Dev.4 B","Go B"], [
        [nom.capitalize()] + [num(item[nom][lect]["P50"]/1000,2) for avant,apres in familles
                             for item,lect in ((avant,"SiAlors"),(apres,"SiAlors"),(apres,"Go"))] for nom in av], True)
    vic = [sum(v["SiAlors"]["P50"]<v["Go"]["P50"] for v in obj.values()) for obj in (ap,ap2)]
    r.texte(f"La dev.4 devance le lecteur Go sur {vic[0]} sources puis {vic[1]} sur neuf. Les écarts sont calculés avant arrondi. Les rangs proches peuvent varier.")
    r.inter("Allocations par compilation de petite règle")
    r.tableau(["Règle", "Octets dev.3", "Octets dev.4", "Alloc. dev.3", "Alloc. dev.4"], [
        [n.capitalize()] + [num(v["Compilation/"+n][champ],0) for champ in ("octets","allocations")
                             for v in (a,b)] for n in ("tri","relais","colisage")])
    r.texte("Les compteurs de mémoire sont mesurés séparément, sur un processeur logique. Chaque valeur est la médiane de six séries de 2 000 compilations. Les octets alloués pendant le calcul diffèrent de la mémoire maximale du processus.", "source")
    r.page("Fichiers historiques", "Regarder aussi les délais élevés.",
           "Pour chaque ligne, les deux versions et Go optimisé traitent 1 200 fichiers de 10 000 enregistrements. Les temps sont exprimés en microsecondes par fichier. Un écart positif indique un ralentissement de la médiane.")
    r.tableau(["Fichier", "P50 dev.3", "P50 dev.4", "Écart", "P50 Go", "P99 dev.3", "P99 dev.4"], [
        [c["id"]]+[num(c["stats"][k]["p50"]/1000) for k in ("Dev3","Dev4")] +
        [variation(c["stats"]["Dev4"]["p50"],c["stats"]["Dev3"]["p50"]), num(c["stats"]["GoCompact"]["p50"]/1000)] +
        [num(c["stats"][k]["p99"]/1000) for k in ("Dev3","Dev4")] for c in long],True)
    def rang(k,temoin):
        return sum(c["stats"]["Dev4"][k]<c["stats"][temoin][k] for c in long)
    pire = max(long,key=lambda c:c["stats"]["Dev4"]["p99"]/c["stats"]["Dev3"]["p99"])
    r.texte(f"La dev.4 devance la dev.3 sur {rang('p50','Dev3')} des 18 médianes et {rang('p99','Dev3')} des 18 P99. Face à Go optimisé, les comptes sont de {rang('p50','GoCompact')} et {rang('p99','GoCompact')}. La variation relative du P99 la moins favorable concerne {pire['id']} ({variation(pire['stats']['Dev4']['p99'],pire['stats']['Dev3']['p99'])}).", "note")
    r.texte("Les 60 passages couvrent dix fois les six permutations. Cinq fichiers de chauffe précèdent les vingt fichiers comptés à chaque passage. Le P99 reste sensible à la charge du Mac. Source · latences-v2.json.", "source")
    r.page("Quatre langages", "Du même fichier aux mêmes lignes.",
           "Voici une seconde série sur les 18 situations. Chaque colonne repose sur 40 fichiers par cas. Les programmes utilisent les mêmes entrées et la vérification de la sortie entière se fait hors chronomètre.")
    r.inter("Médiane par fichier en microsecondes")
    r.tableau(["Fichier","Dev.4","Générale","Go","Go optimisé","Python","JavaScript"], [
        [c["id"]] + [num(c["stats"][k]["p50"]/1000) for k in ("SiAlors","Reference","Go","GoCompact","Python","JavaScript")]
        for c in lire("flux")["cas"]], True)
    r.texte("Les 18 situations de cette série et les quatre séries de colis ou de tarifs donnent les 22 cas du comparateur. Le générateur et la longueur de la série diffèrent de la campagne précédente. Les temps des deux pages ne doivent pas être additionnés.")
    versions = lire("comparatif")["versions"]
    r.texte(f"Environnement de mesure · {config['plateforme']}, {versions['Go']}, Python {versions['Python']}, Node.js {versions['JavaScript']}. Les témoins ont été écrits pour ces tâches. Le classement ne préjuge pas des performances de chaque langage sur une autre charge.", "source")
    r.page("Règles métier", "Changer une politique sur 10 000 dossiers.",
           "Le comparatif historique applique deux politiques à chaque dossier. Il conserve les décisions qui ne changent pas et vérifie les deux séries avant de comparer les temps à ressources égales.")
    duel = {n:lire("deux" if n=="2" else "duel")["cas"] for n in "124"}
    sorties = [sum(c["stats"]["SiAlors"+k]["p50"]<c["stats"]["Go"+k]["p50"] for c in duel[k]) for k in duel]
    r.inter("Médianes en millisecondes, par nombre de processeurs logiques")
    r.tableau(["Situation","SiAlors 1","Go 1","SiAlors 2","Go 2","SiAlors 4","Go 4"], [
        [c["id"]] + [num(duel[n][i]["stats"][lang+n]["p50"],3) for n in duel for lang in ("SiAlors","Go")]
        for i,c in enumerate(duel["1"])], True)
    r.texte(f"SiAlors obtient une médiane inférieure à celle du programme Go spécialisé sur {sorties[0]} situations avec un processeur logique, {sorties[1]} avec deux et {sorties[2]} avec quatre. Chaque série contient 100 passages.")
    change = sum(c["changements"] for c in duel["1"])
    r.texte(f"Le corpus compte {num(change,0)} changements et {num(160000-change,0)} décisions conservées. Les deux résultats par dossier représentent 320 000 avis contrôlés. Les 9 600 mesures à ressources égales figurent dans duel-v2.json et deux-v2.json. La comparaison historique à quatre langages est dans comparatif-v2.json.", "source")
    r.page("Clés et mémoire", "Ce que coûte une clé texte.",
           "Le classement par numéro de quai sert de repère. Une clé texte quelconque impose d’autres contrôles. Les lots aux numéros entiers et les nouveaux lots à identifiants texte restent séparés.")
    r.inter("Huit quais, médianes par lot en microsecondes")
    q = {"Référence":lire("quais"), **dict(zip(["Décalés","Dispersés","Forte pointe"],
                 [lire("variations")[k] for k in ("decalage","disperses","pointe")],strict=True))}
    r.tableau(["Numéros","Dev.3","Dev.4","Dev.4 direct","Go","Go dense"], [
        [n]+[num(v["stats"][k]["p50"]/1000) for k in ("Dev3","SiAlors","SiAlorsDirect","Go","GoDense")] for n,v in q.items()])
    r.texte("Le profil de référence porte sur 180 lots. Les trois variantes en ajoutent 90 chacune. La voie directe conserve les numéros de colis. L’autre regroupe les fiches. Le deuxième témoin Go adapte son index aux numéros reçus.", "source")
    r.inter("Octets alloués par lot de 10 000 envois")
    r.tableau(["Clés texte","Dev.3","Dev.4","Générale","Go"], [
        [noms[c["id"]]]+[num(v["Destinations/"+c["id"]+"/"+k]["octets"],0)
         if "Destinations/"+c["id"]+"/"+k in v else "—" for v,k in [(a,"SiAlors"),(b,"SiAlors"),(b,"Reference"),(b,"Go")]]
         for c in lots],True)
    r.texte("Six séries de dix lots mesurent séparément les allocations. Le chemin optimisé reconnaît une projection de champ sans effet et maintient les mêmes contrôles logiques que la voie générale. Les champs CSV complexes gardent le lecteur complet.")
    r.texte("Le coût de l’aller-retour typé reste important. Dans cette dernière ligne, le programme construit les offres puis deux documents JSON. La comparaison mesure la chaîne complète sur des entrées valides.", "note")
    r.texte("Sources · quais-v2.json, variations-v2.json, memoire-projets-v2.json et allocations-v2.json", "source")
    r.page("Stockage et prévisions", "Les limites à garder en vue.",
           "Les essais historiques vérifient que les changements de langage restent compatibles avec les services et la prévision intégrée. Ces deux expériences ont des limites différentes.")
    r.inter("SQLite sur 100 connexions locales")
    lignes = []
    for cle,etiquette in (("continu","Continu"),("rafales","Rafales")):
        donnees = lire(cle)["cas"]
        for k,nom in (("Dev3","Dev.3"),("Dev4","Dev.4"),("GoMultiple","Go")):
            liste = donnees[k]
            lignes.append([etiquette+" · "+nom, num(median(v["debit"] for v in liste),0)] +
                          [num(median(v[p+"Ns"] for v in liste)/1e6,3) for p in ("p50","p95","p99")])
    r.tableau(["Charge","Reçus/s","P50 en ms","P95 en ms","P99 en ms"],lignes,True)
    r.texte("Les 24 passages continus et 12 passages en rafales par outil représentent 1 080 000 reçus vérifiés. Sur ce Mac, le débit médian de la dev.4 baisse et le P99 augmente dans les deux profils par rapport à la dev.3.", "note")
    r.inter("Prévision, erreur absolue moyenne en unités")
    r.tableau(["Séries","Dernier relevé","Tendance","Incertains sur 500"],[
        [c["nom"],num(c["naif"],3),num(c["tendance"],3),str(c["incertains"])] for c in lire("previsions")["cas"]],True)
    r.texte("Les deux lecteurs ont reproduit les 3 000 prévisions historiques. Après une rupture, la dernière valeur connue fait mieux que la tendance. Aucun modèle n’a été entraîné dans cette tâche. Sources · continu-v2.json, rafales-v2.json et previsions-v2.json.", "source")
    r.page("Accès des assistants", "Lire le langage sans exécuter le site.",
           "La référence publique répondait déjà en HTTP 200. Elle contenait onze liens qui menaient à une page introuvable. Un lecteur web externe refusait aussi l’ensemble du domaine, y compris l’accueil.")
    r.inter(f"Site publié en {VERSION}")
    r.texte("Les liens de dépôt ont une destination publique. Les anciennes adresses rejoignent ces ressources. Le plan du site et l’en-tête des trois pages annoncent les documents. Les exemples peuvent être lus séparément et les caractères accentués sont servis en UTF-8.")
    r.tableau(["Point d’entrée", "Contenu disponible"],[
        ("/langage.txt",f"Référence du moteur en ligne, {num(reference, 0)} octets."),
        ("/llms/chapitres.txt",f"{acces['chapitres']} parties de 12 Kio au plus. Elles redonnent ensemble la référence du guide, à l’octet près."),
        ("/llms.txt","Liens directs vers les ressources et les cas pratiques."),
        ("/llms-full.txt",f"Guide complet et {acces['exemples']} exemples de la dev.4."),
        ("/llms.json","Versions, adresses, lignes, tailles et empreintes."),
        ("/grammaire.txt","Grammaire des premiers programmes de cette édition.")])
    r.texte(f"Sur le domaine public, {tests['fichiersSite']} fichiers correspondent au manifeste. Les contrôles couvrent {acces['documentsGETetHEAD']['public']} documents en GET et HEAD, 37 parcours, les onze anciens liens et 56 lectures avec en-têtes simulés. Le pied de page ouvre la dev.4, même après consultation d’une ancienne édition.")
    r.texte("Un service externe peut limiter les domaines qu’il consulte. Les essais HTTP ne garantissent pas l’accès de chaque assistant. Une copie texte réunit le guide, la référence et la grammaire publics pour les outils acceptant les pièces jointes.", "note")
    r.texte("Site · https://sialors.ayinamaerik.workers.dev/llms.txt\nContrôles · site/tests/llms.mjs et docs/publication-site-2.0-dev.4.md", "source")
    r.page("Vérifications", "Ce que couvre la validation.",
           "Les essais partent de la dev.3 et de la refonte terminée. Les deux projets ajoutés sont synthétiques. Les comparaisons sont locales et les validations Linux emploient des machines virtuelles.")
    r.tableau(["Périmètre","Vérification réalisée"],[
        ("Langage", f"{tests['pariteProgrammes']} programmes et {tests['pariteDecisions']} décisions en parité. Analyse statique, tests avec détection de courses et contrôle des instructions natives."),
        ("Entrées générées", f"{len(tests['fuzz'])} cibles et {num(sum(tests['fuzz'].values()),0)} exécutions sans échec pendant la campagne."),
        ("Éditeurs", "21 projets par éditeur, deux ordres. Modification, fermeture, réouverture et isolation des dossiers."),
        ("WebAssembly", "21 projets vérifiés, 10 sorties, 8 diagnostics partagés et 7 contrôles d’isolement. Les ports et les fichiers restent interdits."),
        ("Services", "SQLite et PostgreSQL local. Les deux lecteurs, les reprises, les droits et les refus sont contrôlés."),
        ("Compatibilité", "13 éditions de la 0.9 à la dev.3. Pour chacune, 101 résultats JSON et 123 lignes de simulation comparés. Migrations sur copies."),
        ("Construction", "Reconstruction du compilateur sur Mac et sous Linux arm64 et amd64. L’autonomie du lecteur siac est contrôlée séparément."),
        ("Site", f"Trois navigateurs, deux thèmes, {tests['navigateurs']['tailles']} contrôles de dimensions et {tests['navigateurs']['vuesAxe']} vues analysées avec axe-core. Clavier, toucher émulé, mouvement réduit et ateliers hors ligne."),
    ], True)
    r.inter("Essayer la version livrée")
    r.code("./bin/siac tester projets/programmes/offres\n./bin/siac executer projets/programmes/offres\n./bin/sialors tester projets/services/envois", "sh")
    r.texte("Sans terminal, ouvrir Atelier.html et choisir l’étape 6. Le site complet s’utilise en ligne ou avec son serveur local. La distribution Mac porte une signature locale et n’est pas notariée. L’atelier public exécute la dev.4.", "note")
    r.texte("Inventaire · docs/mesures/distribution-v2.json. Protocole · banc/README.md. Les relevés de la version précédente sont conservés dans docs/mesures/dev.3/.", "source")


if __name__ == "__main__":
    if len(sys.argv) != 3 or not sys.argv[1].endswith(".html") or not sys.argv[2].endswith(".md"):
        raise SystemExit("Indiquer le comparatif .html puis le bilan .md")
    r = Rapport()
    produire(r)
    r.livrer(Path(sys.argv[1]), Path(sys.argv[2]))
