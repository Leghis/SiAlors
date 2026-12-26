"""Rapport HTML autonome, généré depuis les échantillons validés par scripts/preuves.py."""
from pathlib import Path
import json
import base64
import sys
import html
from statistics import median

root=Path(__file__).resolve().parents[2]
mesures=root/"docs/mesures"
site=root/"site/dist"
def lire(n):
    return json.loads((mesures/(n+".json")).read_text())
def fmt(n,d=3):
    return f"{n:,.{d}f}".replace(",","\u202f").replace(".",",")
def police(n,nom):
    p=site/"polices"
    data=base64.b64encode((p/(n+".woff2")).read_bytes()).decode()
    return f"@font-face{{font-family:{nom};src:url(data:font/woff2;base64,{data}) format('woff2');font-weight:100 1000}}"+("\n/* "+(p/(n+".txt")).read_text().replace("*/","* /")+" */\n")
jeu=lire("mediane160")
a=jeu["B"]["autonomie"]
v=a["version"]
d=lire("duel")
for x,y in zip(d["cas"],lire("deux")["cas"],strict=True):
    assert x["id"]==y["id"]
    x["stats"].update(y["stats"])
    x["mesures"].update(y["mesures"])
validation=lire("distribution-sia2")["validations"]
def gain(n,champ):
    mesure=lire(n)["cas"]
    cle="SIA2" if n=="ecritures" else "RC8"
    return 100*(median(x[champ] for x in mesure[cle])/median(x[champ] for x in mesure["GoMultiple"])-1)
def lecture(n,champ):
    g=gain(n,champ)
    return fmt(abs(g),1)+"\u00a0% de "+("plus" if g>0 else "moins")
def victoires(n):
    return sum(c["stats"]["SiAlors"+n]["p50"]<c["stats"]["Go"+n]["p50"] for c in d["cas"])
ia=lire("terrain-test")
labels={"achats":"Achats et accords","boutique":"Boutique","compilateur":"Compilateur lui-même","colisage":"Colisage","tri":"Classement de messages","relais":"Relais entre deux agents","anomalies":"Détection d’écarts","remises":"Remises sur prix","stable":"Prévision sur 12 périodes","previsions":"Médiane de 12 ventes","colis":"Choix d’un emballage"}
def ligne(c):
    x,y=c["Go"],c["SiAlors"]
    def valeur(m):
        return f'<td data-ms="{fmt(m["P50"]/1e6,4)}" data-p95="{fmt(m["P95"]/1e6,4)}" data-ko="{fmt(m["Alloues"]/1024,1)}">{fmt(m["P50"]/1e6,4)}</td>'
    rapports=[y[k]/x[k] for k in ["P50","P95","Alloues"]]
    return f'<tr><th scope="row">{labels[c["Nom"]]}</th>{valeur(x)}{valeur(y)}<td data-ms="{fmt(rapports[0])} ×" data-p95="{fmt(rapports[1])} ×" data-ko="{fmt(rapports[2])} ×">{fmt(rapports[0])} ×</td></tr>'
def bloc(id,numero,titre,texte,legende):
    cas=[c for c in a["cas"] if c["Phase"]==id]
    corps="".join(ligne(c) for c in cas)
    return f'''<section><div class="k">{numero} / {legende}</div><h2>{titre}</h2><p>{texte}</p>
    <table><caption class="unite">Temps médian en millisecondes</caption><thead><tr><th scope="col">Épreuve</th><th scope="col">Go</th><th scope="col">SiAlors</th><th scope="col">Rapport</th></tr></thead><tbody>{corps}</tbody></table></section>'''
ph=jeu["B"]["phases"]["cas"]
ancien=jeu["A"]["autonomie"]
def suivi(jeu):
    return next(c for c in jeu["cas"] if c["Nom"]=="compilateur")
def fixe(nom,noms,lignes):
    lib="".join(f'<th scope="col">{html.escape(s)}</th>' for s in noms)
    entete=f'<table><caption>{nom}</caption><thead><tr><th scope="col">Épreuve</th>{lib}</tr></thead><tbody>'
    return entete+"".join('<tr><th scope="row">'+html.escape(s)+'</th>'+"".join('<td>'+x+'</td>' for x in q)+'</tr>' for s,*q in lignes)+'</tbody></table>'
def milli(ns):
    return fmt(ns/1e6,4)
def duree(x,key):
    return milli(x["Mesures"][key]["P50"])
def progression():
    lignes=[]
    for a1,a2 in zip(ancien["cas"],a["cas"]):
        assert (a1["Phase"],a1["Nom"])==(a2["Phase"],a2["Nom"])
        if a2["Phase"]!="compilation":continue
        u,z=[x["SiAlors"]["P50"] for x in (a1,a2)]
        lignes.append((labels[a2["Nom"]],milli(u),milli(z),fmt(u/z,2)+" ×"))
    return '''<section><div class="k">01B / Avant et après</div><h2>Ce que la RC8 change.</h2><p>Nous avons alterné les deux candidates sur le même Mac, quatre fois chacune. Les neuf fichiers sont identiques d’une version à l’autre, y compris la source du compilateur.</p>'''+fixe("Temps médian en millisecondes. Le gain divise le temps précédent par le nouveau.",["RC7","RC8","Gain"],lignes)+f'''<p>La reconstruction alloue {fmt(suivi(ancien)['SiAlors']['Alloues']/1e6,2)} Mo au total en RC7 et {fmt(suivi(a)['SiAlors']['Alloues']/1e6,2)} Mo en RC8. Le volume alloué ne mesure pas la mémoire de pointe.</p><p>Quand on modifie le port du service d’achats, l’éditeur reprend {ph[2]["Lignes"]} traductions de lignes et revérifie les types et les permissions. La validation interactive conserve le chemin interprété. Elle prend {duree(ph[2],"Edition")} ms, contre {duree(ph[2],"SIA2")} ms pour une reprise complète en SiAlors et {duree(ph[2],"Go")} ms avec le lecteur historique.</p></section>'''
def sources():
    cas=lire("sources")["cas"]
    h="""<section id="sources"><div class="k">01C / Code inédit</div><h2>Que se passe-t-il quand tout le fichier change ?</h2>
<p>Les tarifs et les valeurs de chaque commande changent à chaque passage. Chaque compilateur reçoit les mêmes 40 sources par taille après quatre échauffements. La vérification des prix produits a lieu après la compilation chronométrée. Ces essais ne réutilisent aucun document ouvert.</p>"""
    for cle,titre in [("P50","Médiane"),("P95","P95")]:
        lignes=[]
        for c in cas:
            x,y=(c["Mesures"][k][cle] for k in ("Go","SIA2"))
            lignes.append((c["Nom"]+(" fonction" if c["Nom"]=="1" else " fonctions"),fmt(x/1000,2),fmt(y/1000,2),fmt(y/x,2)+" ×"))
        h+=fixe(titre+" · µs par fichier complet",["Go","SiAlors","Rapport"],lignes)
    return h+"""<p>La RC8 embarque une traduction native générée en Go à partir de la grammaire SiAlors liée et vérifiée. Elle ne s’active que pour les octets exacts de cette grammaire. Les variantes restent interprétables et le validateur de document garde sa mémoire de lignes distincte. Ces mesures comparent deux lecteurs du langage SiAlors. Elles ne chronomètrent pas la commande go build.</p></section>"""
def regles_courtes():
    lignes=[]
    for cas in lire("courtes")["cas"]:
        v=cas["Mesures"]
        lignes.append((labels[cas["Nom"]],fmt(v["SIA2"]["P50"]/1000,2),fmt(v["Go"]["P50"]/1000,2),fmt(v["SIA2"]["P50"]/v["Go"]["P50"],2)+" ×"))
    return """<section id="petites"><div class="k">01E / Petites règles</div><h2>Et si le seuil change à chaque fichier ?</h2><p>Le nombre de cartons par palette, la destination d’un colis et le délai d’intervention changent à chaque passage. Chaque lecteur compile 40 fichiers distincts par cas. Les trois exemples de chaque fichier sont contrôlés après chronométrage. SiAlors gagne les trois médianes. Le lecteur Go garde le meilleur P95 sur le colisage et le tri.</p>"""+fixe("Traduction en mémoire · durée médiane en µs",["SiAlors","Go","Rapport"],lignes)+"</section>"
def livraison():
    lignes=[]
    for nom,c in lire("livraison")["cas"].items():
        valeurs=[fmt(c["mesures"][k][stat]/1e6,2) for stat in ("p50","p95") for k in ("RC7","RC8")]
        lignes.append((labels[nom],*valeurs))
    return """<section id="livraison"><div class="k">01D / De bout en bout</div><h2>Quel délai avant de pouvoir lancer le fichier ?</h2><p>Le chronomètre démarre avec la commande. Il couvre le lancement, la compilation, les tests intégrés, l’écriture du fichier et la signature locale. Les deux versions passent par SiAlors pour créer leurs exécutables. Le lecteur Go historique ne réalise pas cette opération.</p>"""+fixe("Mac M3 · durée de la commande en ms",["RC7 méd.","RC8 méd.","RC7 P95","RC8 P95"],lignes)+"""<p>Les deux chronomètres mesurent des opérations différentes. Le temps passé dans le terminal reste sensible à la charge du Mac.</p><p>Trois séries par cas et par version. Chaque série comprend deux échauffements puis vingt commandes, en alternant le premier à passer. Chaque fichier a été vérifié après chronométrage, signature locale et contenu compris.</p></section>"""
def couts():
    html_='''<section class="annexe"><div class="k">03B / Démarrage et répétitions</div><h2>Que coûte le premier lot&nbsp;?</h2><p>Les deux calculs varient avec les entrées. L’un choisit une instruction d’emballage. L’autre estime les ventes en prenant le milieu de douze valeurs triées. SiAlors prépare les combinaisons possibles au premier grand lot, sans retenir le fichier d’entrée. Les mesures suivantes réutilisent la même instance. Relancer un programme dans un nouveau processus fait repayer cette préparation.</p>'''
    variantes=[("SiAlors","SIA2Premier","SIA2Suivant"),("Go direct","GoDirect","GoDirect"),("Go avec table","GoPremier","GoSuivant"),("Go compact","GoCompactPremier","GoCompact")]
    for c in ph[:2]:
        m=c["Mesures"]
        html_+=fixe(labels[c["Nom"]]+" · 10 000 dossiers · médianes en µs",["Premier","Suivants"],[(nom,fmt(m[debut]["P50"]/1e3,2),fmt(m[suite]["P50"]/1e3,2)) for nom,debut,suite in variantes])
        premier=m["SIA2Premier"]["P50"]
        suite=m["SIA2Suivant"]["P50"]
        def seuil(n,initial):
            if m[n]["P50"]<=suite:return "jamais avec ces mesures"
            return str(1+max(0,int(((premier-suite)-(m[initial]["P50"]-m[n]["P50"]))//(m[n]["P50"]-suite))))
        html_+=f'''<p>Avec ces médianes, SiAlors rattraperait Go direct au lot <b>{seuil("GoDirect","GoDirect")}</b> et Go avec table au lot <b>{seuil("GoSuivant","GoPremier")}</b>. Sur les lots suivants, SiAlors prend {fmt(suite/1000,2)} µs contre {fmt(m["GoCompact"]["P50"]/1000,2)} µs pour Go compact.</p>'''
    return html_+'''<p>Les quatre approches réservent le tampon de sortie. Go direct recalcule chaque réponse et utilise une conversion courte des entiers. Son temps unique est repris dans les deux colonnes. Go avec table prépare les résultats possibles. Go compact prépare aussi leur représentation, puis écrit les petits entiers par blocs. SiAlors automatise la sélection, tient les compteurs d’opérations et de mémoire et contrôle les limites.</p><p>Chaque lot change de point de départ. Chaque série fait tourner les variantes sur 40 points de départ. Quatre séries fournissent 160 observations par édition. Le témoin direct reçoit l’entier, SiAlors lit un argument virtuel. Chaque fois, on compare les 10 000 lignes, dans le même ordre, hors chronomètre. Le calcul du seuil utilise le premier passage plus la médiane des suivants pour chaque lot supplémentaire. Les seuils sont des estimations.</p></section>'''
def intelligence():
    noms=["Écarts","Fournisseurs","Prévision stable","Rythme cyclique","Consommation par profil","Consommation en hausse"]
    x=lire("intelligence")["cas"]
    rows=[(nom,duree(p,"SIA2Premier"),milli(c["stats"]["SiAlors"]["p50"]),milli(c["stats"]["Go"]["p50"]))for nom,p,c in zip(noms,ph[3:],x)]
    return '''<section><div class="k">05A / Calculs locaux</div><h2>Lorsque la préparation aide.</h2><p>Avec 53 profils et 31 écarts de consommation, les 1 643 possibilités tiennent dans la limite de 4 096. Quand la consommation de référence monte à chaque dossier, la machine peut traiter les écarts identiques ensemble. Les six programmes terminent devant les témoins Go directs après échauffement.</p>'''+fixe("10 000 résultats · médianes en ms",["1er lot SA","Suite SA","Go"],rows)+'''<p>SA désigne SiAlors. Le premier lot est mesuré 160 fois sur des programmes fraîchement traduits, compilation exclue. Les deux colonnes suivantes utilisent 100 passages après échauffement. Les témoins Go appellent les mêmes fonctions de calcul. Les six séries sont aussi comparées ligne à ligne à JavaScript et Python.</p></section>'''


titresFlux={"cartons":"Reste des cartons","thermostat":"Correction thermique","equipes":"Postes à ouvrir","report":"Colis à reporter","stock":"Réapprovisionnement","attente":"Saturation d’une file","retards":"Retards de livraison","energie":"Énergie","capteurs":"Capteurs","commandes":"Commandes","froid":"Chaîne du froid","expeditions":"Expéditions"}

def irregulier():
    h='''<section><div class="k">03C / Entrées imprévisibles</div><h2>Lorsque l’ordre change.</h2>
<p>Douze situations servent à tester des fichiers de 10 000 nombres. Les deux nouvelles épreuves déterminent le nombre de pièces hors carton et la correction de température. Les valeurs changent entre chaque passage. Le temps inclut la conversion des nombres, le calcul puis la production du texte. Il exclut le disque, le lancement et la compilation.</p>'''
    noms={"SiAlors":"SiAlors","Go":"Go direct","GoPrepare":"Go seuil préparé","GoCompact":"Go optimisé","JavaScript":"JavaScript","Python":"Python","Reference":"SiAlors de référence"}
    for c in lire("flux")["cas"]:
        label=titresFlux[c["id"]]
        m=c["stats"]
        h+=fixe(label+" · 40 fichiers mesurés · µs",["Médiane","P95","Relatif"],[(libelle,fmt(m[k]["p50"]/1000,2),fmt(m[k]["p95"]/1000,2),fmt(m[k]["p50"]/m["SiAlors"]["p50"],2)+" ×") for k,libelle in noms.items() if k in m])
    return h+'''<p>Le temps relatif est divisé par la médiane de SiAlors. Go optimisé accélère la lecture des petits entiers. Pour les capteurs, il calcule le seuil une seule fois par fichier. Une deuxième campagne étudie les retards sur un échantillon plus grand.</p>
<p>La référence exécute le même programme SiAlors sans les transformations de boucle. Les 4 800 000 décisions attendues sont vérifiées hors chronomètre pour chaque participant commun. Les valeurs sont synthétiques. Les cinq échauffements de chaque série sont exclus.</p></section>'''

def avantLot():
    lignes=[]
    for x,y in zip(jeu["A"]["phases"]["cas"],ph):
        if x["Nom"]=="achats":continue
        a1,a2=x["Mesures"]["SIA2Premier"]["P50"],y["Mesures"]["SIA2Premier"]["P50"]
        nom={**labels,"seuils":"Consommation par profil","derive":"Consommation en hausse","offres":"Comparer les offres","rythme":"Écart cyclique"}[x["Nom"]]
        lignes.append((nom,fmt(a1/1000,1),fmt(a2/1000,1),fmt(a1/a2,2)+" ×"))
    return '''<section><div class="k">03A / Première exécution</div><h2>Que devient le premier lot ?</h2><p>Les changements du compilateur ne se traduisent pas systématiquement par une accélération du premier lot. Pour trier des historiques décalés, ajouter la même valeur aux ventes ne change pas leur ordre. SiAlors vérifie cette propriété, trie les valeurs de base et réapplique le décalage. Si la relation ne tient plus, il reprend le calcul habituel.</p>'''+fixe("Durée du premier lot, programme déjà traduit · µs",["RC7","RC8","Gain"],lignes)+'''<p>La machine traite chaque entrée et produit toutes les réponses. Un gain inférieur à 1 indique un ralentissement. La comparaison du premier passage ne permet pas de conclure pour tous les lots.</p></section>'''


def retards():
    h="""<section id="latences"><div class="k">03D / Latences hautes</div><h2>Que se passe-t-il sur les lots les plus lents ?</h2>
<p>Pour chaque moteur et chaque situation, 60 séries de 20 fichiers mesurés, après cinq échauffements. Nous alternons les six ordres de passage dix fois. Les entrées et les 10 000 résultats sont contrôlés hors chronomètre. Les valeurs ci-dessous sont des microsecondes par fichier complet.</p>"""
    cas=lire("latences")["cas"]
    for cle,titre in [("p50","Médiane"),("p95","P95"),("p99","P99"),("maximum","Maximum observé")]:
        h+=fixe(titre+" · 1 200 fichiers par situation · µs",["RC7","RC8","Go optimisé"],[(titresFlux[c["id"]],*(fmt(c["stats"][m][cle]/1000,1) for m in ("RC7","RC8","GoCompact")))for c in cas])
    return h+"""<p>Classés du plus court au plus long, le 1 140ᵉ temps donne le P95 et le 1 188ᵉ donne le P99. Le maximum est le cas isolé le plus lent. Il peut s’écarter du P99, surtout si un autre processus sollicite la machine.</p>
<p>Le classement du P99 varie avec la charge du Mac. Il ne constitue pas une garantie de délai.</p></section>"""

def disque():
    h="""<section id="stockage"><div class="k">03E / Stockage durable</div><h2>Quand la réponse attend le disque.</h2><p>100 connexions locales, 10 000 messages, SQLite en mode WAL avec synchronisation FULL. Les tableaux donnent la médiane des débits et celle des seuils de chaque passage. Les campagnes comptent respectivement 12, 24 et 12 passages par serveur. Un débit élevé et un délai faible sont préférables.</p>"""
    for nom,legende,series in [
        ("alternance","Une transaction par lot, une requête par ligne pour Go",[("RC7","SiAlors RC7"),("RC8","SiAlors RC8"),("GoLots","Go par lots")]),
        ("ecritures","Plusieurs lignes dans chaque requête, pour les trois serveurs",[("SIA2","RC8 · siac"),("SiAlors","RC8 · lecteur Go"),("GoMultiple","Go optimisé")]),
        ("rejeux","Rejeu de 9 000 dépôts et refus de 1 000 conflits · réponses par seconde",[("RC7","SiAlors RC7"),("RC8","SiAlors RC8"),("GoMultiple","Go optimisé")])]:
        jeu=lire(nom)["cas"]
        h+=fixe(legende,["Réponses/s" if nom=="rejeux" else "Reçus/s","P95 (ms)","P99 (ms)"],[(label,fmt(median(r["debit"] for r in jeu[id]),1).removesuffix(",0"),*(fmt(median(r[n] for r in jeu[id])/1e6,3)for n in ("p95Ns","p99Ns")))for id,label in series])
    return h+"""<p>Le premier essai compare les versions avec le lecteur historique. Le deuxième ajoute le compilateur SiAlors et un témoin Go qui regroupe plusieurs lignes par requête. Le témoin Go conserve une clé et un contenu. Chaque serveur est mesuré 24 fois. Pour les nouveaux dépôts, siac traite """+lecture("ecritures","debit")+""" de messages par seconde que le témoin optimisé. Son P99 représente """+lecture("ecritures","p99Ns")+""" de temps par réponse. SiAlors conserve aussi le résultat et l’état de la tâche. La différence entre les deux compilateurs après démarrage ne prouve pas que l’un produit du code plus rapide. Leur machine est commune.</p>
<p>Les trois campagnes sont distinctes. Les 1 080 000 dépôts des deux premières ont été relus. Pour la troisième, les trois serveurs doivent reconnaître les messages inchangés, refuser les conflits et conserver les originaux. La RC8 vérifie d’abord les messages déjà enregistrés quand les reprises sont majoritaires. Sur les reprises, le P99 représente """+lecture("rejeux","p99Ns")+""" de temps face au témoin Go. Les réponses en conflit sont comptées, à raison de 1 000 par passage. Les données sont vérifiées après chronométrage. Une interruption forcée a aussi permis de retrouver 64 reçus, de rejouer leurs messages et de refuser 64 conflits par compilateur. Ce test ne reproduit pas une panne électrique.</p></section>"""

def regularite():
    lignes=[]
    for cle,lib in (("RC7","RC7"),("RC8","RC8"),("GoMultiple","Go optimisé")):
        serie=lire("continu")["cas"][cle]
        p=sorted(t["p99Ns"]/1e6 for t in serie)
        lignes.append((lib,fmt(int(median(t["debit"]for t in serie)+0.5),0),fmt(median(p[:12])),fmt(median(p)),fmt(median(p[12:]))))
    return """<section id="dispersion"><div class="k">03G / Régularité</div><h2>Les délais se ressemblent-ils d’un passage à l’autre ?</h2><p>Autre série à cent clients actifs, 24 passages de 10 000 messages chacun. Les deux éditions de siac et Go optimisé passent dans les six ordres possibles. Pour chaque passage, on retient le délai que 99 % des reçus ne dépassent pas.</p>"""+fixe("Reçus par seconde et dispersion des P99 en ms",["Reçus/s","Q1","Médiane","Q3"],lignes)+"""<p>La moitié centrale des P99 se situe entre Q1 et Q3. Un intervalle plus court indique davantage de régularité. Le P99 médian de la RC8 représente """+lecture("continu","p99Ns")+""" de temps face à Go optimisé. Le P99 de SiAlors est plus court dans 13 des 24 paires face à Go et 9 des 24 face à la RC7. La dispersion est plus forte qu’en RC7. Dans la série des deux lecteurs, l’avantage au P99 face à Go s’inverse. Ces résultats ne prouvent aucun gain stable sur les nouvelles écritures.</p></section>"""

def pointes():
    mesures=lire("rafales")["cas"]
    lignes=[]
    for i,nom in enumerate(["Départ · 1","Montée · 8","Affluence · 32","Pointe · 100","Retour · 8","Fin · 1"]):
        lignes.append((nom,*(fmt(median(x["phases"][i]["p99Ns"]for x in mesures[k])/1e6) for k in ["RC7","RC8","GoMultiple"])))
    return """<section id="rafales"><div class="k">03F / Charge variable</div><h2>Que se passe-t-il après une pointe ?</h2><p>Sur 100 connexions ouvertes, le nombre de clients actifs monte puis redescend. Une phase attend tous ses reçus avant le début de la suivante. Douze passages par serveur, avec 10 000 requêtes chacun. Les deux versions SiAlors utilisent siac.</p>"""+fixe("Clients actifs · médiane des P99 en ms",["RC7","RC8","Go optimisé"],lignes)+"""<p>Pour la première et la dernière phase, le P99 est le maximum de 40 requêtes. Le test vérifie chaque reçu et relit les 360 000 messages en base. La RC8 réunit les dépôts prêts sans minuterie et demande des points de contrôle SQLite plus fréquents. Chaque confirmation attend la validation de la transaction. Le P99 de l’ensemble des rafales est meilleur en RC8 qu’en RC7 dans 10 des 12 passages. En revenant de 100 à 8 clients, le délai reste plus élevé en RC8.</p></section>"""
def retouches():
    lignes=[]
    for c in lire("editions")["cas"]:
        q=c["Mesures"]
        lignes.append((labels[c["Nom"]],fmt(q["SIA2"]["P50"]/1000,2),fmt(q["Go"]["P50"]/1000,2),fmt(q["SIA2"]["P95"]/1000,2),fmt(q["Go"]["P95"]/1000,2)))
    return """<section><div class="k">01F / Dans l’éditeur</div><h2>Et avec un document ouvert ?</h2><p>Les mêmes 120 sources passent dans un second essai. SiAlors reprend les lignes inchangées du document et refait toute la liaison, y compris les autorisations. Le lecteur Go recompile tout le fichier. Ce gain dépend du contexte d’édition.</p>"""+fixe("Microsecondes par modification",["Ouvert","Go","P95 ouvert","P95 Go"],lignes)+"</section>"

def externe():
    def passages_gagnes(c, n):
        t = c["mesures"]
        sa, go = t["SiAlors"+n], t["Go"+n]
        assert len(sa) == len(go) == 100
        return sum(median(sa[i:i+25]) < median(go[i:i+25]) for i in range(0, 100, 25))
    fixes = [sum(passages_gagnes(c, n) == 4 for c in d["cas"]) for n in ("1", "2", "4")]
    def avantage(c,n):
        return c["stats"]["SiAlors"+n]["p50"]<c["stats"]["Go"+n]["p50"]
    def cellule(c,n):
        return f'<td class="{"oui" if avantage(c,n) else ""}">{fmt(c["stats"]["SiAlors"+n]["p50"]/c["stats"]["Go"+n]["p50"],2)} ×</td>'
    return '''<section id="multicoeur" class="annexe"><div class="k">04 / Comparaison externe · 100 mesures</div>
    <h2>Quand SiAlors devance un programme Go.</h2><p>Les 16 scénarios comparent deux règles sur 10 000 lignes CSV. Le moteur de règles spécialisé de SiAlors est lui-même écrit en Go. Ce banc externe mesure l’efficacité des méthodes choisies face à des programmes Go dédiés. Chaque lot est lu avant la comparaison des décisions. Les résultats portent sur ces implémentations et ces jeux de données.</p>
    <table><caption>Rapport des médianes de temps, SiAlors divisé par Go. Un rapport inférieur à 1 favorise SiAlors.</caption><thead><tr><th scope="col">Usage</th><th scope="col">1 cœur</th><th scope="col">2 cœurs</th><th scope="col">4 cœurs</th></tr></thead><tbody>'''+''.join(f'<tr><th scope="row">{html.escape(c["nom"])}</th>{cellule(c,"1")}{cellule(c,"2")}{cellule(c,"4")}</tr>' for c in d["cas"])+f'''</tbody><tfoot><tr><th scope="row">Médianes plus courtes pour SiAlors</th><td>{sum(avantage(c,"1") for c in d["cas"])}/16</td><td>{victoires("2")}/16</td><td>{sum(avantage(c,"4") for c in d["cas"])}/16</td></tr></tfoot></table><p><b>Le classement se répète-t-il ?</b> Chacun des quatre passages change l’ordre de départ des programmes. Si on exige une médiane plus courte à chacun des quatre passages de 25 mesures, SiAlors gagne {fixes[0]} scénarios sur 16 à un processeur, {fixes[1]} à deux et {fixes[2]} à quatre. À quatre, les cartons et le tri passent devant quatre fois sur quatre. Le contrôle de fabrication gagne deux fois sur quatre.</p><p>Un écart de quelques pour cent ne suffit pas à prouver un avantage reproductible. Le protocole mesure les décisions avec lecture du CSV, hors démarrage, compilation et disque.</p></section>'''
css="""
*{box-sizing:border-box}body{background:#faf8ef;color:#10382f;margin:0;font:17px/1.55 DM,Arial,sans-serif;letter-spacing:-.015em}
main{max-width:1050px;padding:0 5vw 5rem;margin:auto}header,footer{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:1rem;padding:2rem 0;border-bottom:1px solid #becbbd}
header svg{width:145px;height:auto}.k,header span,caption{font:14px/1.45 Plex,monospace;color:#48685c}.k{display:flex;align-items:center;gap:.8em;text-transform:uppercase;font-size:13px;letter-spacing:.03em}.k:before{content:'';background:#ff5b2b;width:2.5em;height:3px}
h1,h2{font-weight:610;letter-spacing:-.055em;line-height:1.06;text-wrap:balance}h1{font-size:clamp(2.65rem,5.3vw,4.6rem);max-width:22ch;margin:.65em 0 .4em}h2{font-size:clamp(1.8rem,3vw,2.65rem);margin:.5em 0}
p{max-width:75ch;margin:.85rem 0}section{border-top:1px solid #c2cdc0;margin-top:2.6rem;padding-top:2.6rem}
.lead{font-size:clamp(1.2rem,1.85vw,1.5rem);max-width:58ch}.notes{display:grid;grid-template-columns:repeat(3,1fr);background:#10382f;color:#f8f6ed;border-radius:18px;padding:1.7rem;gap:1.3rem;margin-block:2.1rem}.notes b{display:block;font-size:clamp(1.8rem,3.2vw,2.65rem);letter-spacing:-.055em;line-height:1.18;color:#c1edd7;margin-bottom:.32em}.notes span{line-height:1.3;font-size:.94rem}
fieldset{display:flex;align-items:center;flex-wrap:wrap;gap:.55rem;border:0;padding:0;margin:2rem 0 1rem}
legend{font-weight:650;margin-bottom:.7rem;padding:0}
button{border:1px solid #879d8e;border-radius:10px;padding:.72rem .99rem;background:none;color:inherit;font:inherit;font-size:1rem;cursor:pointer}button[aria-pressed=true]{background:#10382f;color:white;border-color:#10382f}button:focus-visible,a:focus-visible{outline:3px solid #c34018;outline-offset:3px}
table{border-collapse:collapse;width:100%;font:15px/1.45 Plex,monospace;text-align:right;font-variant-numeric:tabular-nums}caption{text-align:left;padding:1.4rem 0 .8rem}th,td{padding:.8rem .75rem;border-bottom:1px solid #c2cdc0}th{font:540 1rem/1.3 DM,Arial,sans-serif}thead,tfoot{background:#dfefe4}
thead th,tfoot th{font-weight:700}tr th:first-child{text-align:left}tbody tr:hover{background:#eef4e9}td.oui{color:#145337;font-weight:bold}
footer{border-top:1px solid #becbbd;margin-top:2rem;border-bottom:0}a{color:inherit;text-underline-offset:.18em}
@media(max-width:670px){body{font-size:16px}.notes{grid-template-columns:1fr;padding:1.3rem}.notes b{margin:0}th,td{padding:.6rem 0;font-size:.88rem}table{display:block}caption{width:100%;text-align:left}thead,tbody,tfoot{display:block}tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-bottom:1px solid #abc3b3;padding:.35rem .5rem}.annexe tr{grid-template-columns:repeat(2,minmax(0,1fr))}#multicoeur tr{grid-template-columns:repeat(3,minmax(0,1fr))}table tr:has(>:nth-child(5)){grid-template-columns:repeat(4,minmax(0,1fr));align-items:center}table tr:has(>:nth-child(5))>:not(:first-child){text-align:center;font-size:.79rem}table thead tr:has(>:nth-child(5)) th:not(:first-child){padding:.15rem .1rem;text-wrap:balance}#dispersion table tr{grid-template-columns:1.25fr .8fr 1.15fr .8fr}tr th:first-child{grid-column:1/-1;font-size:1.01rem}thead th:first-child{position:absolute;width:1px;clip-path:inset(100%)}tr>:nth-child(2){text-align:left}td,th{border:none;padding:.24rem 0}header{padding:1.25rem 0}caption{display:block}fieldset button{flex:1 1 auto}section{padding-top:1.7rem;margin-top:1.7rem}}
@media print{@page{margin:16mm}body{font-size:11pt;color:#143e31;background:white}main{padding:0}header{padding:.4rem 0}h1{font-size:29pt}h2{font-size:21pt}fieldset{display:none}.notes{background:#e1f0e7;color:#10382f;padding:1rem}.notes b{color:#10382f}th,td{padding:.39rem .5rem}tr,section{break-inside:avoid}section{margin-top:1.3rem;padding-top:1.3rem}p,.lead{font-size:11pt}caption{padding:.55rem 0}}
"""
script="""
const labels={ms:"Temps médian en millisecondes",p95:"95e percentile en millisecondes",ko:"Volume médian alloué par opération en Kio"};
for (const b of document.querySelectorAll("button"))b.onclick=()=>{
 for(const a of document.querySelectorAll("button"))a.setAttribute("aria-pressed",String(a===b));
 for(const x of document.querySelectorAll("[data-ms]"))x.textContent=x.dataset[b.value];
 for(const t of document.querySelectorAll(".unite"))t.textContent=labels[b.value];
 document.querySelector("#legende").textContent=b.value==="ko"?"Les allocations mesurent le volume cumulé créé pour une opération, pas le pic de RAM.":b.value==="p95"?"Le 95e percentile est la durée sous laquelle se terminent 95 % des passages mesurés.":"La moitié des mesures se situe sous la médiane, l’autre moitié au-dessus.";
};
"""
page=f'''<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SiAlors {v} · Compilation et exécution face à Go</title>
<style>{police("dm-sans","DM")}{police("plex-mono","Plex")}{css}</style>
<main><header>{(site/"logo.svg").read_text()}<span>v{v} · 22 décembre 2026</span></header>
<h1>SiAlors a-t-il dépassé Go&nbsp;?</h1><p class="lead">Avec quatre processeurs logiques, SiAlors gagne {victoires("4")} des 16 comparaisons de règles. SiAlors devance le lecteur Go sur les trois petites compilations en médiane. Le lecteur Go garde un meilleur P95 pour le relais entre agents. À charge constante, SiAlors traite {lecture("continu","debit")} de messages par seconde que Go optimisé. Pour les reçus lents (P99), le délai de SiAlors est de {fmt(median(x["p99Ns"] for x in lire("continu")["cas"]["RC8"])/1e6)} ms contre {fmt(median(x["p99Ns"] for x in lire("continu")["cas"]["GoMultiple"])/1e6)} ms pour Go. Sous trafic variable, SiAlors prend {lecture("rafales","p99Ns")} de temps au P99. Les délais restent irréguliers en continu, avec un classement qui varie selon la série.</p>
<div class="notes"><div><b>{sum(x["SiAlors"]["P50"]<x["Go"]["P50"] for x in a["cas"] if x["Phase"]=="compilation")} sur 9</b><span>Compilations complètes plus rapides avec SiAlors.</span></div><div><b>{fmt(100*(1-a["cas"][0]["SiAlors"]["P50"]/ancien["cas"][0]["SiAlors"]["P50"]),1)} %</b><span>Temps de compilation en moins pour le colisage depuis la RC7.</span></div><div><b>{validation["pariteProgrammes"]+validation["pariteDecisions"]} fichiers</b><span>{validation["pariteProgrammes"]} programmes ou services et {validation["pariteDecisions"]} règles ou workflows comparés.</span></div></div>
<p><strong>La différence essentielle</strong> tient à l’étape mesurée. Le compilateur traduit le texte. La machine exécute les instructions. Le compilateur SIA2 peut se reconstruire en SiAlors sans kit Go installé. La machine, les pilotes et les vérifications de types et de droits sont encore écrits en Go.</p>
<p><a href="#petites">Petites règles ↓</a> &nbsp; <a href="#rafales">Dépôts en rafales ↓</a> &nbsp; <a href="#multicoeur">Multicœur ↓</a> &nbsp; <a href="#latences">P95 et P99 ↓</a> &nbsp; <a href="#livraison">Fichier signé ↓</a></p><fieldset><legend>Mesure des trois tableaux internes</legend><button aria-pressed="true" value="ms">Médiane</button><button aria-pressed="false" value="p95">95e percentile</button><button aria-pressed="false" value="ko">Allocations</button></fieldset>
<p id="legende" aria-live="polite">La moitié des mesures se situe sous la médiane, l’autre moitié au-dessus.</p><p><strong>Lecture du rapport</strong> · SiAlors divisé par Go. Au-dessus de 1, SiAlors consomme davantage de temps ou de mémoire.</p>'''
page+=bloc("compilation","01","Traduire le code.","À gauche, le compilateur historique écrit en Go. À droite, le compilateur SiAlors et son éditeur de liens. La source est déjà en mémoire et la machine de départ est chargée. La signature et l’écriture sur disque sont exclues.","un fichier par passage")
page+=progression()
page+=sources()
page+=livraison()
page+=regles_courtes()
page+=retouches()
page+=bloc("execution","02","Exécuter le programme traduit.","Les colonnes désignent le compilateur qui a produit le programme. La même machine assure les calculs. Les sorties concordent. Les écarts modestes doivent être interprétés avec prudence. Les lots préparés sont mesurés après échauffement.","10 000 dossiers par passage")
page+=bloc("algorithme","03","Écrire deux fois le même calcul.","Le témoin historique en Go recalcule chaque résultat. SiAlors utilise les combinaisons préparées pendant l’échauffement. La section suivante inclut le premier passage et trois témoins Go plus poussés. Tous les résultats sont comparés, avec sérialisation en mémoire dans les deux cas. Les limites d’exécution et le contrôle arithmétique de SiAlors restent actifs.","10 000 résultats par passage")
page+=avantLot()
page+=couts()
page+=irregulier()
page+=retards()
page+=disque()
page+=pointes()
page+=regularite()
page+=externe()
page+=intelligence()
page+='''<section><div class="k">05B / Qualité des décisions</div><h2>Les décisions sont-elles plus justes&nbsp;?</h2><p>Sur les données déjà évaluées en RC1, les méthodes de classement et de prévision restent inchangées. Sur 756 SMS anglais réservés au test, le classifieur initial fait 13 erreurs. La variante qui apprend aussi des indices de forme en fait 8. Avec un seuil de 70, elle demande 7 relectures et commet 4 erreurs sur 749 décisions automatiques.</p>
<p>Sur 1 200 prévisions, l’écart moyen passe de 156,36 à 138,21 articles. La moyenne des quatre dernières semaines obtient 139,51. Avec 1 197 prévisions incertaines, il faut conserver la validation humaine des commandes.</p><p>Corpus publics UCI sous licence CC BY 4.0. <a href="https://archive.ics.uci.edu/dataset/228/sms+spam+collection">SMS Spam Collection</a> de Tiago Almeida et José María Gómez Hidalgo, textes dédupliqués. <a href="https://archive.ics.uci.edu/dataset/352/online+retail">Online Retail</a> de Daqing Chen, agrégation hebdomadaire. Ces chiffres ne mesurent pas encore les cas internes d’une entreprise.</p></section>
<section><div class="k">06 / Décision</div><h2>Ce qu’on peut valider.</h2><p><b>Pour les essais</b> · Autoriser le compilateur SiAlors sur les projets vérifiés. Les trois générations sont identiques sur le Mac de développement et dans chacun des deux environnements Linux isolés. Les applications testées fonctionnent sans le texte source du projet.</p>
<p><b>Pour le travail quotidien</b> · Conserver siac et le lecteur Go, notamment pour les petites règles et le débogage. Mesurer les prochaines optimisations sur les mêmes entrées. La machine écrite en Go reste indispensable aux deux chaînes.</p><p><b>Avant une diffusion générale</b> · Prévoir une revue indépendante, la signature Developer ID et la notarisation, un essai sur un second Mac, puis un pilote sur des données métier autorisées.</p>
<p><b>Ce qui a changé depuis la RC7</b> · Les expressions composées utilisent des profils issus de la grammaire. Le lecteur de texte vérifie les caractères en parcourant les colonnes. Pour les cartons, le moteur peut obtenir le quotient et le reste avec une seule division. Les fichiers de nombres et les CSV à deux règles sont deux campagnes différentes.</p>
<p><b>Protocole interne</b> · Mac M3, macOS 26.6.2, Go 1.27.5, un processeur logique pour le moteur. Pour les trois tableaux internes, chaque exécution comporte cinq échauffements par chemin puis 40 paires alternées. Le ramasse-miettes intervient avant chaque mesure. Les deux versions passent dans l’ordre ABBA puis BAAB, avec A pour la RC7. Les tableaux internes et les phases cumulent 20 160 observations en huit exécutions. Les douze flux et les écritures durables ont leurs propres protocoles. Une seule machine physique. La signature reste locale. Les mesures brutes et les sources sont dans l’archive.</p></section>
<footer><span>SiAlors · Qualification de la série 1.0</span><a href="https://sialors.ayinamaerik.workers.dev/performances#duel-interne">Comparatif en ligne ↗</a></footer></main>'''
Path(sys.argv[1]).write_text(page+"<script>"+script+"</script></html>",encoding="utf8")
