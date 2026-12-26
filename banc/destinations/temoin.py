import csv
import io
import json
import sys
from time import perf_counter_ns


def lignes(s):
    lecteur = csv.reader(io.StringIO(s), strict=True)
    if next(lecteur) != ["code", "ville", "grammes"]:
        raise ValueError("en-tête")
    for code, ville, poids in lecteur:
        yield code, ville, int(poids)


def trier(s):
    index, groupes, totaux, sortie = {}, {}, {}, []
    for code, ville, poids in lignes(s):
        if code in index:
            return "doublon"
        index[code] = poids
        groupes.setdefault(ville, []).append(code)
        totaux[ville] = totaux.get(ville, 0) + poids
    for ville in ("Lyon", "Québec", "Liège", "Dakar", "Brest", "Sion", "Évry", ""):
        lot = groupes.get(ville, [])
        sortie.append(f"{ville}|{len(lot)}|{totaux.get(ville, 0)}")
        for code in lot:
            x = "conserver" if ville and 0 < index[code] <= 2000 else "vérifier"
            sortie.append(f"{code}|{x}")
    return "\n".join(sortie)+"\n"


def offre(g):
    if g <= 0:
        return {"AVerifier": None}
    if g > 2000:
        return {"Refus": "Plus de 2 kg"}
    return {"Tarif": {"port.Centimes": 290 if g <= 500 else 490}}


def encoder(v):
    return json.dumps(v, ensure_ascii=False, separators=(",", ":"))


def tarifer(s):
    document = encoder([offre(g) for _, _, g in lignes(s)])
    retour = json.loads(document)
    for x in retour:
        if len(x) != 1 or not (
            ("AVerifier" in x and x["AVerifier"] is None)
            or isinstance(x.get("Refus"), str)
            or ("Tarif" in x and list(x["Tarif"]) == ["port.Centimes"]
                and type(x["Tarif"]["port.Centimes"]) is int)
        ):
            raise ValueError("offre invalide")
    return encoder(retour)+"\n"


if __name__ == "__main__":
    traiter = tarifer if sys.argv[1] == "tarifs" else trier
    for fichier in json.load(sys.stdin):
        debut = perf_counter_ns()
        resultat = traiter(fichier)
        ns = perf_counter_ns() - debut
        print(encoder([ns, resultat]))
