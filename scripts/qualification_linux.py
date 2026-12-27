"""Essai jetable sans réseau. Fournir localement les noyaux virt d'Alpine 3.22."""
import argparse
import json
import re
import hashlib
import os
from pathlib import Path
import stat
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]
NOYAUX={
    "aarch64":("arm64","ebf299aa6829b15166008db24b076ac0a8b3e778c72ed66be488742aaf05d741",["-machine","virt","-cpu","cortex-a57"],"ttyAMA0"),
    "x86_64":("amd64","8ce908a8cb28d55adcacacf8a16609fa400e07a8826f0084ae5b13b8cb91b9ab",["-machine","q35","-cpu","max"],"ttyS0")
}

def essai(arch,kernel,d,copie=None):
    cible,empreinte,carte,console=NOYAUX[arch]
    if hashlib.sha256(kernel.read_bytes()).hexdigest()!=empreinte:
        raise ValueError("Noyau différent de celui qualifié")
    if copie:
        subprocess.run(["go","build","-buildvcs=false","-tags","qualification,restitution,sqlite_omit_load_extension",
                        "-trimpath","-ldflags=-s -w -linkmode=external -extldflags=-static","-o",d/"init","./scripts"],
                       cwd=ROOT,env={**os.environ,"GOOS":"linux","GOARCH":cible,"CGO_ENABLED":"1"},check=True)
    else:
        for fichier,tags,src in [("init","qualification","./scripts"),("machine","sia2","./cmd/sialors")]:
            subprocess.run(["go","build","-buildvcs=false","-tags",tags,"-trimpath","-ldflags=-s -w","-o",d/fichier,src],
                           cwd=ROOT,env={**os.environ,"GOOS":"linux","GOARCH":cible,"CGO_ENABLED":"0"},check=True)
    ram=bytearray()
    def entree(nom,mode,b=b"",maj=0,minr=0):
        champs=[len(ram)+1,mode,0,0,1,0,len(b),0,0,maj,minr,len(nom)+1,0]
        ram.extend(("070701"+"".join("%08x"%v for v in champs)+nom+"\0").encode())
        ram.extend(bytes(-len(ram)%4))
        ram.extend(b)
        ram.extend(bytes(-len(ram)%4))
    for n in ["dev","tmp","proc","devis","offres"]:
        entree(n,stat.S_IFDIR|0o755)
    entree("dev/console",stat.S_IFCHR|0o600,b"",5,1)
    entree("dev/null",stat.S_IFCHR|0o666,b"",1,3)
    entree("init",stat.S_IFREG|0o755,(d/"init").read_bytes())
    if copie:
        for nom in ["copie.db","attendu.json"]:
            entree(nom,stat.S_IFREG|0o600,(copie/nom).read_bytes())
        sources=ROOT/"projets/services/echeances"
        for nom in ["principal.sialors","garantie.sialors","avant/principal.sialors"]:
            entree("avant.sialors" if "/" in nom else nom,stat.S_IFREG|0o600,(sources/nom).read_bytes())
    else:
        entree("machine",stat.S_IFREG|0o755,(d/"machine").read_bytes())
        for nom,source in [("independant.sia","compilateur/independant.sia"),
                           ("independant.sialors","compilateur/independant.sialors"),
                           ("prevision.sialors","projets/intelligence/prevision/principal.sialors"),
                           ("calendrier.sialors","projets/programmes/calendrier/principal.sialors"),
                           ("station.sialors","projets/services/relais/principal.sialors"),
                           *[(nom+"."+ext, "projets/controles/"+nom+"."+ext)
                             for nom in ("depot","reservation","transmission") for ext in ("sialors","csv")],
                           ("retours-ia.sialors","projets/intelligence/retours/principal.sialors"),
                           ("validation.sialors","projets/intelligence/validation/principal.sialors"),
                           *[(x+".sialors","projets/intelligence/reclamation/"+x+".sialors") for x in ["local","second","equilibre"]],
                           ("commandes.csv","projets/programmes/devis/commandes.csv"),
                           ("achats.sialors","exemples/achats/regle.sialors"),
                           *[(x,"exemples/avis/"+x) for x in ["regle.sialors","inclusive.sialors","retours.csv"]],
                           *[("offres/"+x,"projets/programmes/offres/"+x) for x in ["principal.sialors","port.sialors"]],
                           *[("devis/"+x,"projets/programmes/devis/"+x) for x in ["principal.sialors","tarif.sialors"]]]:
            entree(nom,stat.S_IFREG|0o600,(ROOT/source).read_bytes())
    entree("TRAILER!!!",0)
    (d/"initrd").write_bytes(ram)
    q=["qemu-system-"+arch,*carte,"-m","768","-smp","2","-kernel",kernel,"-initrd",d/"initrd",
       "-display","none","-serial","stdio","-monitor","none","-nic","none","-no-reboot",
       "-append","console="+console+" quiet panic=-1 random.trust_cpu=on"]
    proc=subprocess.run(q,capture_output=True,timeout=200)
    print((proc.stdout+proc.stderr).decode(errors="replace")[-2400:],flush=True)
    if proc.returncode or (b"REPRISE OK" if copie else b"VALIDATION OK") not in proc.stdout:
        raise ValueError("échec invité "+arch)
    if copie:
        return dict(architecture=cible,noyau=empreinte,octets=(copie/"copie.db").stat().st_size,
                    restaurationNS=int(re.search(rb"REPRISE OK (\d+) ns",proc.stdout)[1]),
                    dossiers=28,avis=28,evenements=28,recus=60,ecritures=56)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("noyaux",type=Path)
    p.add_argument("architectures",nargs="*")
    p.add_argument("--copie",type=Path)
    p.add_argument("--sortie",type=Path)
    args=p.parse_args()
    mesures=[]
    for arch in (args.architectures or NOYAUX):
        with tempfile.TemporaryDirectory() as tmp:
            mesures.append(essai(arch,args.noyaux/arch/"kernel",Path(tmp),args.copie))
    if args.sortie and args.copie:
        args.sortie.write_text(json.dumps(mesures,ensure_ascii=False,indent=2)+"\n")
