"""Créer un VSIX hors ligne à partir d'une liste fermée, sans registre distant."""

import gzip
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "editeur/vscode"


def fichiers():
    cfg = json.loads((EXT / "package.json").read_text())
    version = cfg["version"]
    if version != json.loads((ROOT / "site/package.json").read_bytes())["version"]:
        raise ValueError("Versions de l'extension et du site différentes")
    manifeste = f"""<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
 <Metadata>
  <Identity Language="fr-FR" Id="{cfg["name"]}" Version="{version}" Publisher="{cfg["publisher"]}"/>
  <DisplayName>{cfg["displayName"]}</DisplayName>
  <Description xml:space="preserve">{cfg["description"]}</Description>
  <Tags>SiAlors,français,langage</Tags>
  <Categories>Programming Languages</Categories>
  <Properties>
   <Property Id="Microsoft.VisualStudio.Code.Engine" Value="{cfg["engines"]["vscode"]}"/>
   <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace"/>
   <Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/>
  </Properties>
 </Metadata>
 <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
 <Dependencies/>
 <Assets>
  <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
  <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
 </Assets>
</PackageManifest>"""
    types = {
        "json": "application/json",
        "bin": "application/octet-stream",
        "js": "text/javascript",
        "cjs": "text/javascript",
        "md": "text/markdown",
        "txt": "text/plain",
        "vsixmanifest": "text/xml",
    }
    contenu = (
        """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">"""
        + "".join(f'<Default Extension="{ext}" ContentType="{mime}"/>' for ext, mime in types.items())
        + "</Types>"
    )
    yield "[Content_Types].xml", contenu.encode()
    yield "extension.vsixmanifest", manifeste.encode()
    for nom in ("package.json", "extension.cjs", "moteur.cjs", "langue.json", "syntaxe.json", "README.md"):
        yield "extension/" + nom, (EXT / nom).read_bytes()
    source = (
        (ROOT / "site/src/suggestions.mjs")
        .read_text()
        .replace("export const ", "const ")
        .replace("export function ", "function ")
    )
    vocabulaire = subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            'import {lexique} from "./site/vocabulaire.mjs";process.stdout.write(lexique);',
        ],
        cwd=ROOT,
    )
    yield (
        "extension/suggestions.cjs",
        vocabulaire + source.encode() + b"\nmodule.exports={proposerCode,lexiqueSiAlors};\n",
    )
    for nom in ("wasm_exec.js", "LICENCE-Go.txt", "langage.bin"):
        yield "extension/" + nom, (ROOT / "services/web" / nom).read_bytes()
    if (
        gzip.decompress((ROOT / "services/web/langage.bin").read_bytes())
        != (ROOT / "site/compilation/sialors.wasm").read_bytes()
    ):
        raise ValueError("Les deux copies de WebAssembly divergent")


def creer(fichier):
    with zipfile.ZipFile(fichier, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for nom, contenu in fichiers():
            i = zipfile.ZipInfo(nom, date_time=(1980, 1, 1, 0, 0, 0))
            i.create_system = 3
            i.external_attr = 0o100644 << 16
            z.writestr(i, contenu, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    print(hashlib.sha256(fichier.read_bytes()).hexdigest(), fichier.name)


if __name__ == "__main__":
    creer(Path(sys.argv[1]))
