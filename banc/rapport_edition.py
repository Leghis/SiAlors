"""Comparatifs autonomes et bilans imprimables des éditions de SiAlors."""

import base64
from datetime import date
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "site/public"


def num(v, n=1):
    return f"{v:,.{n}f}".replace(",", " ").replace(".", ",")


def variation(a, b):
    r = (a / b - 1) * 100
    return ("+" if r >= 0.05 else "") + num(r) + " %"


def police(famille, nom, poids):
    source = (PUBLIC / ("polices/" + nom + ".woff2")).read_bytes()
    data = base64.b64encode(source).decode("ascii")
    return f"@font-face{{font-family:{famille};font-weight:{poids};src:url(data:font/woff2;base64,{data}) format('woff2')}}"


def balise(x):
    return escape(str(x)).replace("\n", "<br>")


class Rapport:
    def __init__(self, version, numero, liens, edition=date(2026, 12, 26)):
        self.edition = edition
        mois = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()[edition.month - 1]
        self.version, self.numero, self.liens = version, numero, liens
        self.md = [f"# SiAlors {self.version} · Bilan de la tâche {self.numero} du {edition.day} {mois} {edition.year}"]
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
        t.insert(1, "|" + "---|" * len(colonnes))
        self.md.append("\n".join(t))
        entete = "".join(f'<th scope="col">{balise(k)}</th>' for k in colonnes)
        corps = "".join(
            '<tr><th scope="row">'
            + balise(r[0])
            + "</th>"
            + "".join(f"<td>{balise(c)}</td>" for c in r[1:])
            + "</tr>"
            for r in data[1:]
        )
        css = "dense" if dense else ""
        self.corps.append(
            f'<div class="zone" tabindex="0" role="region" aria-label="Tableau, {balise(self.sections[-1][0])}"><table class="{css}"><thead><tr>{entete}</tr></thead><tbody>{corps}</tbody></table></div>'
        )

    def reperes(self, items):
        self.md.append("\n".join(f"- **{a}** {b}" for a, b in items))
        self.corps.append(
            "<dl>"
            + "".join(f"<div><dt>{balise(a)}</dt><dd>{balise(b)}</dd></div>" for a, b in items)
            + "</dl>"
        )

    def graphique(
        self,
        items,
        unites="Médianes sur 10 000 colis en millisecondes",
        a_label="Voie générale",
        b_label="Dev.4 optimisée",
        format_nombre=num,
    ):
        maximum = max(v for _, a, b in items for v in [a, b])
        corps = [
            f'<figure aria-label="{balise(unites)}"><figcaption><span>{balise(a_label)}</span><span>{balise(b_label)}</span></figcaption>'
        ]
        for nom, a, b in items:
            corps.append('<div class="barre"><b>' + balise(nom) + "</b><div>")
            for formule, v in (("generale", a), ("rapide", b)):
                corps.append(
                    f'<div class="{formule}"><i style="width:{v / maximum * 100:.2f}%"></i><span>{format_nombre(v / 1e6, 2)}</span></div>'
                )
            corps.append("</div></div>")
        self.corps.append("".join(corps) + "</figure>")

    def livrer(self, sortie, markdown):
        logo = (PUBLIC / "logo.svg").read_text()
        logo2 = (PUBLIC / "logo-inverse.svg").read_text()
        style = (
            police("DM", "dm-sans", "100 1000")
            + police("Plex", "plex-mono", "400")
            + police("News", "newsreader", "200 800")
            + (ROOT / "banc/destinations/bilan.css").read_text()
        )
        pages = []
        total = len(self.sections)
        for j, (rubrique, titre, corps) in enumerate(self.sections, 1):
            ent = "h1" if j == 1 else "h2"
            if j == 1:
                corps.append(
                    '<nav aria-label="Sommaire">'
                    + "".join(
                        f'<a href="#p{i}"><small>{i:02}</small>{balise(r)}</a>'
                        for i, (r, _, _) in enumerate(self.sections[1:], 2)
                    )
                    + "</nav>"
                )
            pages.append(f"""<section id="p{j}"><header><a aria-label="Revenir au sommaire" href="#p1">{logo}{logo2}</a>
              <span>{self.version} &nbsp; / &nbsp; {self.edition:%d.%m.%Y}</span></header><article>
              <div class="rubrique">{balise(rubrique)}</div><{ent}>{balise(titre)}</{ent}>
              {"".join(corps)}</article><footer><a href="#p1">SiAlors &nbsp; / &nbsp; Tâche {self.numero} sur 6</a>
              <span>Version d’essai {self.version}</span><b>{j:02} &nbsp; / &nbsp; {total:02}</b></footer></section>""")
        html = f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>SiAlors · {self.version} · Bilan de la tâche {self.numero}</title>
<style>{style}</style></head><body><main>{"".join(pages)}</main></body></html>"""
        sortie.write_text(html, encoding="utf-8")
        self.md.append(self.liens)
        markdown.write_text("\n\n".join(self.md) + "\n", encoding="utf-8")
