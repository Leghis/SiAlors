"""Reproduire la campagne avec l'archive publique déjà vérifiée."""
from massive import racine, empreinte, nettoyer
from pathlib import Path
import hashlib,tarfile,sys,subprocess,json,os
f=Path(sys.argv[1])
with f.open("rb") as h:assert hashlib.file_digest(h,"sha256").hexdigest()==empreinte
with tarfile.open(f) as a:
    membres=sorted((json.loads(x) for x in a.extractfile("1.0/data/fr-FR.jsonl")),key=lambda x:int(x["id"]))
s="".join(x["partition"]+"\t"+x["intent"]+"\t"+nettoyer(x["utt"])+"\n" for x in membres if x["partition"] in ("train","test"))
v=subprocess.check_output(["go","run","./banc/qualite"],input=s,env=dict(os.environ,GOMAXPROCS="1"),text=True,cwd=racine)
Path(sys.argv[2]).write_text(json.dumps(json.loads(v),ensure_ascii=False,indent=2)+"\n")
