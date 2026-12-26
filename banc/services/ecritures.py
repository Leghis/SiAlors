"""Témoin Go avec INSERT multiple et deuxième compilateur, sur la même machine."""
from itertools import permutations
import json
import sys
from pathlib import Path
from statistics import median
import tempfile
import subprocess
import mesurer

def comparer(precedent=None):
    version=subprocess.check_output([mesurer.si,"version"],text=True).strip()
    assert subprocess.check_output([mesurer.si.with_name("siac"),"version"],text=True).strip()==version+" · SIA2"
    cas={k:[] for k in ("SiAlors","SIA2","GoMultiple")}
    ordre=list(permutations(cas))*4
    debut=0
    if precedent:
        assert precedent["version"]==version and precedent["ordre"]==[list(x)for x in ordre[:12]]
        assert precedent["demandes"]==10000 and precedent["connexions"]==100 and precedent["tours"]==12
        assert set(precedent["cas"])==set(cas) and all(len(v)==12 for v in precedent["cas"].values())
        debut=12
        cas=precedent["cas"]
    for serie in ordre[debut:]:
        for k in serie:
            with tempfile.TemporaryDirectory() as dossier:
                cas[k].append(mesurer.run(Path(dossier),k,"file"))
    for k,v in cas.items():
        print(k,*(median(c[n] for c in v)for n in ["debit","p50Ns","p95Ns","p99Ns","rssObserveKio"]))
    return dict(version=version,cas=cas,demandes=10000,connexions=100,tours=24,ordre=ordre)
if __name__=="__main__":
    (mesurer.racine/"docs/mesures/ecritures.json").write_text(json.dumps(comparer(json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv)>1 else None),indent=2)+"\n")
