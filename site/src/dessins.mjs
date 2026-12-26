// Le programme produit toutes les données. Ces tracés se limitent à leur mise
// en forme. Si le format change après une édition, la sortie reste du texte.
// Les valeurs et les libellés sont ajoutés comme données, jamais comme du HTML.
const ns = "http://www.w3.org/2000/svg";
const creme = "#fff8e5",
  mousse = "#b9f0ca",
  vert = "#5bceaa",
  orange = "#ff7948",
  peche = "#ffbf97",
  or = "#ffd674",
  pin = "#082f28",
  gris = "#608c7d",
  bleu = "#72cfe3",
  violet = "#baacf3";
const arr = (x) => (typeof x === "number" ? Math.round(x * 100) / 100 : x);
const nombre = (x) => x.toLocaleString("fr-FR");
const points = (p) => p.map(([x, y]) => arr(x) + "," + arr(y)).join(" ");
function el(n, attributs) {
  const t = document.createElementNS(ns, n);
  for (const [a, v] of Object.entries(attributs))
    t.setAttribute(a, String(arr(v)));
  return t;
}
const polaire = (x, y, r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
const tau = 2 * Math.PI;
const gamme = [mousse, vert, peche, orange, or, bleu, violet];
const entiers = (v, min, max) =>
  v.every((n) => Number.isSafeInteger(n) && n >= min && n <= max);
const tuiles = (v, n) =>
  Array.from({ length: Math.floor(v.length / n) }, (_, i) =>
    v.slice(i * n, (i + 1) * n),
  );
function dessin() {
  const svg = el("svg", {
    xmlns: ns,
    viewBox: "0 0 440 350",
    fill: "none",
    "aria-hidden": "true",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  const ajouter = (tag, props) => {
    const t = el(tag, props);
    svg.append(t);
    return t;
  };
  const rond = (cx, cy, r, fill, extra = {}) =>
    ajouter("circle", { cx, cy, r, fill, ...extra });
  const caseP = (x, y, width, height, fill, rx = 0, extra = {}) =>
    ajouter("rect", { x, y, width, height, rx, fill, ...extra });
  const trait = (x1, y1, x2, y2, stroke, w = 1, extra = {}) =>
    ajouter("line", { x1, y1, x2, y2, stroke, "stroke-width": w, ...extra });
  const ligne = (p, stroke, w = 1, extra = {}) =>
    ajouter("polyline", {
      points: points(p),
      stroke,
      "stroke-width": w,
      ...extra,
    });
  const poly = (p, fill, extra = {}) =>
    ajouter("polygon", { points: points(p), fill, ...extra });
  const courbe = (d, stroke, w = 1, fill = "none", extra = {}) =>
    ajouter("path", { d, fill, stroke, "stroke-width": w, ...extra });
  const mot = (
    x,
    y,
    s,
    taille = 17,
    fill = creme,
    a = "middle",
    gras = 550,
  ) => {
    const t = ajouter("text", {
      x,
      y,
      fill,
      "text-anchor": a,
      "font-family": "DM, system-ui, sans-serif",
      "font-weight": gras,
      "font-size": taille,
    });
    t.textContent = s;
    return t;
  };
  const etoile = (x, y, r, fill) =>
    poly(
      Array.from({ length: 8 }, (_, i) =>
        polaire(x, y, i % 2 ? r * 0.28 : r, (i * Math.PI) / 4),
      ),
      fill,
    );
  return { svg, rond, caseP, trait, ligne, poly, courbe, mot, etoile };
}

export function illustrer(nom, texte, etape = Infinity, petit = false) {
  if (typeof texte !== "string" || !texte.trim() || texte.length > 32768)
    return;
  const champs = texte.trim().split("\n");
  const v = champs.map((s) => (/^-?\d+$/.test(s) ? Number(s) : NaN));
  const { svg, rond, caseP, trait, ligne, poly, courbe, mot, etoile } =
    dessin();
  let max = 0,
    pos = 0,
    unite = "";
  const pas = (n, u) => {
    max = n;
    pos = Math.max(1, Math.min(n, etape));
    unite = u;
    return pos;
  };
  const resultat = (titre, precision = "") => ({
    svg,
    titre,
    precision,
    max,
    pos,
    unite,
  });
  switch (nom) {
    case "rosace": {
      if (v.length < 3 || v.length > 512 || !entiers(v, 0, v.length - 1))
        return;
      const p = v.map((_, i) =>
        polaire(220, 175, 156, (i / v.length - 0.25) * tau),
      );
      const n = pas(v.length, "Segments");
      for (let i = 0; i < n; i++)
        trait(...p[i], ...p[v[i]], i % 8 === 0 ? orange : mousse, 1.1, {
          opacity: 0.89,
        });
      if (!petit) for (const [x, y] of p) rond(x, y, 1.55, creme);
      return resultat(v.length + " points sur le cercle");
    }
    case "canopee": {
      if (!entiers(v, -100000, 100000) || v.length % 4 || v.length > 4096)
        return;
      const branches = tuiles(v, 4),
        xs = branches.flatMap((t) => [t[0], t[2]]),
        ys = branches.flatMap((t) => [t[1], t[3]]);
      const left = Math.min(...xs),
        top = Math.min(...ys);
      const w = Math.max(1, Math.max(...xs) - left),
        h = Math.max(1, Math.max(...ys) - top),
        k = Math.min(395 / w, 288 / h);
      const x = (t) => 220 + (t - left - w / 2) * k,
        y = (t) => 312 + (t - top - h) * k;
      const n = pas(Math.ceil(Math.log2(branches.length + 1)), "Étages");
      const nb = Math.min(2 ** n - 1, branches.length);
      rond(221, 155, 119, "#17493c");
      rond(294, 94, 46, "#ffa774");
      trait(120, 316, 320, 316, gris, 1.5);
      for (const [i, [a, b, c, d]] of branches.slice(0, nb).entries()) {
        const niveau = Math.floor(Math.log2(i + 1));
        const bout = niveau === n - 1;
        trait(
          x(a),
          y(b),
          x(c),
          y(d),
          niveau < 3 ? creme : mousse,
          Math.max(1.25, 9 * 0.76 ** niveau),
        );
        if (bout)
          rond(x(c), y(d), petit ? 4 : 3.3, [or, vert, peche, mousse][i % 4]);
      }
      return resultat(
        nombre(branches.length) + " branches",
        "La hauteur du dessin s’adapte à l’arbre.",
      );
    }
    case "tournesol": {
      if (v.length < 2 || v.length > 1500 || !entiers(v, -36000, 36000)) return;
      const n = pas(v.length, "Graines");
      for (let i = 0; i < n; i++) {
        const d = Math.sqrt((i + 0.5) / v.length);
        const p = polaire(220, 174, d * 153, (v[i] * tau) / 3600);
        const r = Math.min(11, Math.max(1.4, 129 / Math.sqrt(v.length)));
        rond(
          ...p,
          r * (0.55 + 0.45 * d),
          d > 0.9
            ? or
            : d > 0.65
              ? peche
              : d > 0.43
                ? orange
                : d > 0.25
                  ? "#d58852"
                  : mousse,
        );
        if (!petit && r > 3)
          rond(p[0] - 1.2, p[1] - 1.4, r * 0.29, creme, { opacity: 0.7 });
      }
      return resultat(
        nombre(v.length) + " graines",
        "Une direction par graine, en dixièmes de degré.",
      );
    }
    case "triangle": {
      if (
        v.length < 8 ||
        v.length % 2 ||
        v.length > 9000 ||
        !entiers(v, -10, 1050)
      )
        return;
      const coords = tuiles(v, 2);
      const n = pas(Math.ceil(coords.length / 50), "Lots de 50 points");
      const couleurs = [vert, mousse, or, peche, orange],
        d = couleurs.map(() => "");
      coords.slice(0, n * 50).forEach(([x, y]) => {
        const i = Math.min(4, Math.max(0, Math.floor((x + y) / 390)));
        d[i] += "M" + arr(38 + 0.364 * x) + " " + arr(18 + 0.364 * y) + "h.18";
      });
      d.forEach((s, i) => {
        if (s) courbe(s, couleurs[i], petit ? 4.3 : 2.85);
      });
      return resultat(nombre(coords.length) + " points calculés");
    }
    case "relief": {
      if (v.length !== 361 || !entiers(v, -100, 100)) return;
      const sommet = Math.max(0, ...v),
        k = 137 / Math.max(25, sommet),
        j = 10;
      const iso = (x, y, h) => [
        220 + (x - y) * j,
        17 + (x + y) * 4.68 + sommet * k - h * k,
      ];
      for (let y = 0; y < 19; y++)
        for (let x = 0; x < 19; x++) {
          const z = v[y * 19 + x],
            h = Math.max(z, 0);
          const a = iso(x, y, h),
            b = iso(x + 1, y, h),
            c = iso(x + 1, y + 1, h),
            d = iso(x, y + 1, h);
          const couleur =
            z < 0
              ? z < -3
                ? "#287582"
                : "#4299a1"
              : z === 0
                ? "#7bc2bd"
                : z < 3
                  ? "#f6d5a0"
                  : z < 6
                    ? "#aed78d"
                    : z < 10
                      ? "#61bb86"
                      : z < 15
                        ? "#2b926b"
                        : z < 19
                          ? "#73a37f"
                          : z < 22
                            ? "#c1d6bb"
                            : creme;
          const mur = (p, q, fond, teinte) => {
            if (fond > 0)
              poly([p, q, [q[0], q[1] + fond], [p[0], p[1] + fond]], teinte);
          };
          mur(
            d,
            c,
            y === 18
              ? 8 + h * k
              : (h - Math.max(0, v[(y + 1) * 19 + x])) * k + 0.3,
            z > 0 ? "#428365" : "#215465",
          );
          mur(
            b,
            c,
            x === 18
              ? 8 + h * k
              : (h - Math.max(0, v[y * 19 + x + 1])) * k + 0.3,
            z > 0 ? "#215d52" : "#173f4c",
          );
          poly([a, b, c, d], couleur, {
            stroke: couleur,
            "stroke-width": 0.45,
          });
          if (z <= 0 && (x * 3 + y * 5) % 13 === 0)
            trait(a[0] - 3, a[1] + 4, a[0] + 4, a[1] + 4, mousse, 1.3);
          if (z > 3 && z < 13 && (x * 11 + y * 2) % 7 === 0) {
            const [u, t] = a;
            trait(u, t, u, t + 4, pin, 2);
            poly(
              [
                [u, t - 11],
                [u - 4, t + 1],
                [u + 4, t + 1],
              ],
              "#154934",
            );
          }
        }
      return resultat(
        v.filter((n) => n > 0).length + " parcelles émergées",
        "Grille de 19 × 19 · vue en perspective isométrique",
      );
    }
    case "ondes": {
      if (v.length !== 55 * 39 || !entiers(v, -100000, 100000)) return;
      const palette = [
        "#1c5f67",
        "#2f8990",
        "#60c1b4",
        "#a8e0c6",
        "#fff0c4",
        "#ffb06d",
        "#eb7046",
        "#b7524a",
      ];
      const d = palette.map(() => ""),
        limite = Math.max(1, ...v.map(Math.abs));
      for (let i = 0; i < v.length; i++) {
        const niveau = Math.round(
          (0.5 + 0.5 * Math.sign(v[i]) * Math.sqrt(Math.abs(v[i]) / limite)) *
            (palette.length - 1),
        );
        d[niveau] +=
          "M" +
          (14 + (i % 55) * 7.5) +
          " " +
          (27 + Math.floor(i / 55) * 7.5) +
          "h.1";
      }
      d.forEach((s, i) => {
        if (s) courbe(s, palette[i], 7.1);
      });
      return resultat(
        nombre(v.length) + " points d’interférence",
        "La couleur indique le signe et l’intensité du produit.",
      );
    }
    case "cellules": {
      if (v.length !== 61 * 31 || !entiers(v, 0, 1)) return;
      const n = pas(31, "Générations");
      let total = 0;
      for (let y = 0; y < n; y++) {
        let d = "";
        for (let x = 0; x < 61; x++)
          if (v[y * 61 + x]) {
            total++;
            d += "M" + arr(18 + x * 6.65) + " " + arr(54 + y * 8) + "h.4";
          }
        if (d)
          courbe(
            d,
            y < 5
              ? or
              : y < 10
                ? peche
                : y < 16
                  ? orange
                  : y < 24
                    ? mousse
                    : vert,
            5.9,
          );
      }
      return resultat(
        total + " cellules actives",
        "Cumul sur " + n + " rangée" + (n > 1 ? "s" : ""),
      );
    }
    case "reines": {
      if (v.length < 1 || v.length > 16 || !entiers(v, 0, v.length - 1)) return;
      const n = v.length,
        k = 306 / n,
        nb = pas(n, "Reines");
      caseP(61, 16, 318, 318, gris, 10);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = 67 + x * k,
            t = 22 + y * k;
          caseP(
            u,
            t,
            k - 0.15,
            k - 0.15,
            (x + y) % 2 ? "#21725e" : "#bfead2",
            2,
          );
          if (y < nb && x === v[y]) {
            rond(u + k / 2, t + k / 2, k * 0.46, pin);
            const pts = [
              [0.18, 0.35],
              [0.39, 0.47],
              [0.5, 0.24],
              [0.61, 0.47],
              [0.82, 0.35],
              [0.71, 0.65],
              [0.29, 0.65],
            ];
            const forme = pts.map(([a, b]) => [u + k * a, t + k * b]);
            poly(forme, or);
            for (const i of [0, 2, 4]) rond(...forme[i], k * 0.047, peche);
            trait(
              u + 0.31 * k,
              t + 0.725 * k,
              u + 0.69 * k,
              t + 0.725 * k,
              orange,
              k * 0.07,
            );
          }
        }
      const valide = v.every((x, i) =>
        v.slice(0, i).every((y, j) => x !== y && Math.abs(x - y) !== i - j),
      );
      return resultat(
        n + " reines sur " + n + " × " + n,
        valide
          ? "Aucune colonne ni diagonale en commun."
          : "Plusieurs reines se menacent.",
      );
    }
    case "labyrinthe": {
      if (
        v.length < 226 ||
        v.length > 450 ||
        !entiers(v, 0, 224) ||
        !v.slice(1, 225).every((x) => x === 15 || x === 1)
      )
        return;
      const k = 21,
        chemin = v.slice(225);
      const xy = (i) => [73 + (i % 15) * k, 28 + Math.floor(i / 15) * k];
      caseP(58, 13, 324, 324, "#0b3029", 8);
      for (let i = 0; i < 225; i++) {
        const [x, y] = xy(i),
          a = x - k / 2,
          b = y - k / 2;
        if (v[i] !== 15) trait(a, b, a + k, b, mousse, 2.7);
        if (v[i] !== 1) trait(a, b, a, b + k, mousse, 2.7);
        if (i % 15 === 14) trait(a + k, b, a + k, b + k, mousse, 2.7);
        if (i >= 210) trait(a, b + k, a + k, b + k, mousse, 2.7);
      }
      const n = pas(chemin.length, "Positions");
      ligne(chemin.slice(0, n).map(xy), orange, 5);
      rond(...xy(0), 6, or);
      rond(...xy(chemin[n - 1]), 7, creme, {
        stroke: orange,
        "stroke-width": 3,
      });
      return resultat(
        chemin.length - 1 + " déplacements",
        "Du coin inférieur droit jusqu’à la sortie en jaune.",
      );
    }
    case "metro": {
      if (
        v.length < 3 ||
        v.length > 9 ||
        !entiers(v, 0, 10000) ||
        !entiers(v.slice(1), 0, 5)
      )
        return;
      const arrets = [
        [45, 177],
        [141, 81],
        [286, 81],
        [137, 269],
        [307, 269],
        [395, 181],
      ];
      const parcours = v.slice(1).reverse();
      const noms = ["Parc", "Atelier", "Jardin", "Canal", "Quai", "Phare"];
      for (let x = 20; x < 440; x += 26)
        for (let y = 15; y < 350; y += 26) rond(x, y, 1, "#508371");
      courbe("M280 -10C100 142 368 210 195 360", "#26666a", 36);
      courbe("M280 -10C100 142 368 210 195 360", "#388584", 2);
      for (const l of [
        [0, 1, 2, 5],
        [0, 3, 4, 5],
        [1, 4],
      ])
        ligne(
          l.map((i) => arrets[i]),
          gris,
          7,
        );
      ligne(
        parcours.map((i) => arrets[i]),
        orange,
        10,
      );
      arrets.forEach(([x, y], i) => {
        rond(x, y, 12, pin, {
          stroke: parcours.includes(i) ? creme : gris,
          "stroke-width": 4,
        });
        if (parcours.includes(i)) rond(x, y, 5, or);
        mot(x, y + (y < 180 ? -23 : 38), noms[i], 18, creme);
      });
      return resultat(
        v[0] + " minutes",
        parcours.map((i) => noms[i]).join(" → "),
      );
    }
    case "tri": {
      if (champs.length > 32) return;
      let etats;
      try {
        etats = champs.map((s) => JSON.parse(s));
      } catch {
        return;
      }
      if (
        !etats.every(
          (t) =>
            Array.isArray(t) &&
            t.length === etats[0].length &&
            t.length > 1 &&
            t.length <= 32 &&
            entiers(t, 0, 100000),
        )
      )
        return;
      const n = pas(etats.length, "Étapes"),
        val = etats[n - 1],
        maximum = Math.max(1, ...etats.flat()),
        k = 394 / val.length;
      const y = (t) => 296 - (225 * t) / maximum;
      for (let i = 0; i < 4; i++)
        trait(19, 296 - i * 75, 420, 296 - i * 75, gris, 1, {
          "stroke-dasharray": "2 6",
        });
      val.forEach((t, i) => {
        const x = 23 + k * (i + 0.5),
          b = Math.max(3, 296 - y(t));
        caseP(
          x - k * 0.35,
          296 - b,
          k * 0.7,
          b,
          i === n - 1 ? orange : i < n ? mousse : "#4e9282",
          k * 0.16,
        );
        if (val.length <= 15 && maximum <= 999)
          mot(x, 284 - b, t, 17, i === n - 1 ? peche : creme);
      });
      trait(24, 310, 21 + k * n, 310, or, 3);
      return resultat(
        n === 1
          ? "Liste de départ"
          : n === etats.length
            ? "Liste triée"
            : "Insertion " + (n - 1),
        n +
          " sur " +
          etats.length +
          " · La ligne souligne la partie déjà traitée.",
      );
    }
    case "robot": {
      if (
        v.length < 4 ||
        v.length % 2 ||
        v.length > 320 ||
        !entiers(v, -60, 60)
      )
        return;
      const trajet = tuiles(v, 2),
        xs = trajet.map(([x]) => x),
        ys = trajet.map(([, y]) => y);
      const n = pas(trajet.length, "Positions");
      const l = Math.min(...xs) - 1,
        t = Math.min(...ys) - 1,
        w = Math.max(...xs) - l + 2,
        h = Math.max(...ys) - t + 2;
      const k = Math.min(45, 398 / w, 312 / h);
      const xy = ([x, y]) => [
        220 + (x - l - w / 2 + 0.5) * k,
        175 + (y - t - h / 2 + 0.5) * k,
      ];
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const [x, y] = xy([i + l, j + t]);
          caseP(
            x - k * 0.47,
            y - k * 0.47,
            k * 0.94,
            k * 0.94,
            (i + j) % 2 ? "#175343" : "#10483a",
            3,
          );
        }
      const trace = trajet.slice(0, n).map(xy);
      ligne(trace, or, k * 0.16);
      for (const p of trace) rond(...p, k * 0.105, peche);
      const [x, y] = trace.at(-1);
      trait(x, y, x, y - k * 0.5, creme, k * 0.06);
      rond(x, y - k * 0.48, k * 0.087, orange);
      caseP(x - k * 0.47, y - k * 0.36, k * 0.94, k * 0.77, creme, k * 0.2);
      caseP(x - k * 0.34, y - k * 0.2, k * 0.68, k * 0.36, pin, k * 0.14);
      for (const dx of [-0.15, 0.15])
        rond(x + dx * k, y - k * 0.025, k * 0.065, orange);
      return resultat(
        n - 1 + " pas",
        "Position (" + trajet[n - 1].join(", ") + ")",
      );
    }
    case "trajectoire": {
      if (
        v.length < 4 ||
        v.length % 2 ||
        v.length > 800 ||
        !entiers(v, 0, 200000)
      )
        return;
      const traj = tuiles(v, 2),
        n = pas(traj.length, "Positions");
      const xmax = Math.max(...traj.map((p) => p[0]), 1),
        ymax = Math.max(...traj.map((p) => p[1]), 1);
      const k = Math.min(383 / xmax, 230 / ymax);
      const p = traj.map(([x, y]) => [28 + x * k, 287 - y * k]);
      for (let i = 0; i < 65; i++)
        rond(
          18 + ((i * 179) % 400),
          12 + ((i * i * 31) % 201),
          i % 11 === 0 ? 2 : 1,
          mousse,
          { opacity: 0.55 },
        );
      rond(354, 65, 45, or);
      rond(337, 52, 7, "#efad53");
      rond(373, 78, 11, "#efad53");
      poly(
        [
          [8, 299],
          [75, 238],
          [103, 253],
          [156, 218],
          [239, 278],
          [284, 260],
          [358, 286],
          [431, 244],
          [431, 314],
          [8, 314],
        ],
        "#286453",
      );
      trait(15, 299, 425, 299, mousse, 2);
      ligne(p, gris, 2, { "stroke-dasharray": "4 6" });
      ligne(p.slice(0, n), peche, 4);
      const [x, y] = p[n - 1];
      rond(x, y, 11, orange, { stroke: creme, "stroke-width": 3 });
      return resultat(
        nombre(traj[n - 1][0] / 200) + " m parcourus",
        "Hauteur · " +
          nombre(traj[n - 1][1] / 200) +
          " m. Le dessin s’adapte à la portée.",
      );
    }
    case "meteo": {
      if (
        v.length !== 3 ||
        !entiers(v, -150, 300) ||
        v[1] > 100 ||
        v[1] < 0 ||
        v[2] < 0
      )
        return;
      const [degres, pluie, vent] = v;
      const nuage = (x, y, k) => {
        const c = pluie ? "#b6d7d1" : creme;
        caseP(x, y, 124 * k, 38 * k, c, 19 * k);
        rond(x + 35 * k, y, 25 * k, c);
        rond(x + 76 * k, y - 8 * k, 34 * k, c);
      };
      caseP(18, 39, 404, 230, pluie ? "#295967" : "#45989f", 28);
      rond(297, 114, 52, or);
      for (let i = 0; i < 12; i++)
        trait(
          ...polaire(297, 114, 62, (i * tau) / 12),
          ...polaire(297, 114, 70, (i * tau) / 12),
          or,
          3,
        );
      poly(
        [
          [18, 206],
          [81, 152],
          [124, 178],
          [182, 143],
          [299, 207],
          [362, 175],
          [422, 216],
          [422, 248],
          [18, 248],
        ],
        "#4c9f82",
      );
      courbe(
        "M18 210Q118 188 231 222T422 212V243Q422 269 393 269H47Q18 269 18 241Z",
        "none",
        0,
        "#164b3f",
      );
      nuage(53, 119, 0.75);
      nuage(173, pluie ? 135 : 100, pluie ? 1.45 : 0.62);
      for (let i = 0; i < Math.min(75, pluie); i++) {
        const x = 177 + ((53 * i) % 161),
          y = pluie ? 193 + ((i * 19) % 55) : 190;
        trait(x, y, x - vent * 0.19, y + 8, bleu, 2.25);
      }
      caseP(47, 162, 85, 83, pin, 16);
      mot(90, 214, degres + "°", 30, creme, "middle", 650);
      trait(280, 292, 319, 292, mousse, 3);
      trait(293, 300, 309, 300, mousse, 2);
      mot(164, 303, pluie + " % de pluie", 17, creme);
      mot(365, 303, vent + " km/h", 16, creme);
      return resultat(
        degres + " °C · " + (pluie ? "averse possible" : "ciel dégagé"),
        "Probabilité de pluie " + pluie + " % · vent " + vent + " km/h",
      );
    }
    case "fevrier": {
      if (
        v.length !== 3 ||
        !entiers(v, 1, 9999) ||
        v[0] > 7 ||
        ![28, 29].includes(v[1])
      )
        return;
      caseP(33, 20, 374, 310, creme, 22);
      caseP(33, 20, 374, 61, orange, 22);
      caseP(33, 53, 374, 29, orange);
      for (const x of [84, 355]) caseP(x, 8, 12, 34, mousse, 6);
      mot(220, 60, "Février " + v[2], 25, pin, "middle", 680);
      const semaine = ["L", "M", "M", "J", "V", "S", "D"];
      semaine.forEach((j, i) => mot(73 + 49 * i, 110, j, 15, "#3d7264"));
      for (let j = 1; j <= v[1]; j++) {
        const i = j + v[0] - 2,
          x = 73 + 49 * (i % 7),
          y = 149 + 39 * Math.floor(i / 7);
        if (j === v[1]) rond(x, y - 6, 17, orange);
        mot(x, y, j, 18, pin, "middle", i % 7 >= 5 ? 730 : 520);
      }
      return resultat(
        v[1] + " jours en février " + v[2],
        v[1] === 29 ? "Année bissextile" : "Année ordinaire",
      );
    }
    case "archive": {
      if (v.length !== 2 || !entiers(v, 0, 10000000) || !Math.max(...v)) return;
      for (const [i, n] of v.entries()) {
        const x = 70 + 175 * i,
          h = (174 * n) / Math.max(...v),
          w = 108;
        caseP(x, 239 - h, w, h, i ? orange : mousse, 7);
        if (i && h > 25) {
          for (let k = 0; k + 6 < h; k += 8)
            caseP(x + w / 2 - (k % 16 ? 1 : 9), 239 - h + k, 9, 6, pin, 1);
          caseP(x + w / 2 - 10, 239 - h, 20, 23, peche, 5);
          caseP(x + w / 2 - 5, 249 - h, 10, 7, pin, 3);
        } else
          for (let k = 16; k < h - 8; k += 10)
            trait(
              x + 14,
              239 - h + k,
              x + 70 + ((k * 7) % 21),
              239 - h + k,
              "#388368",
              3,
            );
        mot(x + w / 2, 216 - h, nombre(n) + " o", 22);
        mot(x + w / 2, 273, i ? "Compressé" : "Original", 19);
      }
      mot(220, 307, "Taille en octets", 14, mousse);
      return resultat(
        nombre(Math.abs(v[0] - v[1])) +
          (v[0] >= v[1] ? " octets gagnés" : " octets en plus"),
        "Original " + nombre(v[0]) + " o · archive " + nombre(v[1]) + " o",
      );
    }
    case "sonar": {
      const alerte = champs.at(-1),
        distances = v.slice(0, -1);
      if (
        !["vrai", "faux"].includes(alerte) ||
        distances.length < 3 ||
        distances.length > 50 ||
        !entiers(distances, 0, 99999)
      )
        return;
      const r = 149 / Math.max(1, ...distances);
      for (let i = 1; i <= 5; i++)
        rond(220, 175, i * 30, "none", {
          stroke: gris,
          "stroke-width": 1,
          "stroke-dasharray": i === 5 ? "none" : "3 5",
        });
      const orig = -tau / 8;
      for (let j = 0; j < 16; j++)
        trait(
          220,
          175,
          ...polaire(220, 175, 150, orig + (j * tau) / 16),
          gris,
          1,
          { opacity: 0.44 },
        );
      for (let i = 0; i < 22; i++)
        trait(220, 175, ...polaire(220, 175, 148, orig - i * 0.015), vert, 3, {
          opacity: (22 - i) / 90,
        });
      distances.forEach((d, i) => {
        const dernier = i === distances.length - 1;
        const [x, y] = polaire(
          220,
          175,
          d * r,
          orig + ((i + 1) * tau) / distances.length,
        );
        if (dernier) {
          const c = alerte === "vrai" ? orange : or;
          trait(220, 175, x, y, c, 1.65);
          rond(x, y, 15, "none", { stroke: c, "stroke-width": 2 });
          mot(x + 24, y - 12, d, 21, c, "start");
        }
        rond(x, y, dernier ? 7 : 4, dernier ? creme : mousse);
      });
      return resultat(
        alerte === "vrai" ? "Écart à examiner" : "Dans la plage habituelle",
        "Dernière mesure · " + distances.at(-1) + " sur l’axe orange ou jaune.",
      );
    }
    case "ciel": {
      const classe = champs[0],
        score = v[1];
      if (
        champs.length !== 2 ||
        !entiers([score], 0, 100) ||
        !["mer", "ciel", "inconnu"].includes(classe)
      )
        return;
      const mer = classe === "mer";
      caseP(33, 19, 374, 308, mer ? "#527e92" : "#102e46", 36);
      if (classe === "inconnu") mot(220, 203, "?", 100, or);
      else if (mer) {
        rond(266, 115, 65, or);
        for (let i = 0; i < 6; i++) {
          const chemin = Array.from({ length: 15 }, (_, j) => [
            33 + (374 * j) / 14,
            170 + i * 24 + Math.sin(j + i) * 11,
          ]);
          poly(
            [...chemin, [407, 303], [33, 303]],
            ["#599d9a", "#418a89", "#316f77", "#255767", "#1d4b55", "#153b44"][
              i
            ],
          );
          ligne(chemin, creme, 1.8);
        }
        caseP(33, 277, 374, 50, "#153b44", 25);
        poly(
          [
            [136, 194],
            [136, 92],
            [74, 194],
          ],
          creme,
        );
        poly(
          [
            [142, 194],
            [142, 123],
            [186, 194],
          ],
          orange,
        );
        poly(
          [
            [74, 202],
            [192, 202],
            [174, 217],
            [87, 217],
          ],
          pin,
        );
        for (const [x, y] of [
          [96, 73],
          [60, 51],
          [350, 80],
        ])
          courbe(`M${x} ${y}q6 -6 14 0q6 -6 14 0`, pin, 2.4);
      } else {
        for (let i = 0; i < 72; i++)
          rond(
            53 + ((i * 101) % 334),
            41 + ((i * i * 29) % 220),
            ((i % 4) + 1) * 0.42,
            creme,
          );
        const constellation = [
          [88, 171],
          [125, 117],
          [171, 139],
          [207, 83],
          [237, 141],
          [272, 117],
        ];
        ligne(constellation, bleu, 1.4);
        for (const p of constellation) etoile(...p, 8, or);
        rond(318, 85, 36, creme);
        rond(333, 72, 32, "#102e46");
        courbe(
          "M34 277L100 206L154 237L206 200L283 262L348 221L407 280V289Q407 327 371 327H72Q33 327 33 289Z",
          "none",
          0,
          "#296255",
        );
        courbe(
          "M33 280L121 267L202 282L325 249L407 286V293Q407 327 371 327H72Q33 327 33 289Z",
          "none",
          0,
          "#0a2533",
        );
        trait(245, 303, 274, 223, peche, 5);
        trait(300, 303, 274, 223, peche, 5);
        trait(246, 202, 319, 166, creme, 20);
        trait(280, 202, 272, 225, peche, 5);
        trait(317, 154, 327, 177, orange, 7);
      }
      return resultat(
        classe === "inconnu"
          ? "Sujet incertain"
          : classe === "ciel"
            ? "Le ciel"
            : "La mer",
        "Score du modèle · " + score + " sur 100",
      );
    }
    case "vocabulaire": {
      const effectifs = v.filter((_, i) => i % 2),
        total = effectifs.reduce((a, b) => a + b, 0);
      if (
        v.length < 2 ||
        v.length > 20 ||
        v.length % 2 ||
        !entiers(effectifs, 1, 999)
      )
        return;
      const tons = new Map([
        ["ambre", or],
        ["corail", orange],
        ["ciel", bleu],
        ["jade", vert],
      ]);
      let x = 32;
      for (const [i, n] of effectifs.entries()) {
        const terme = champs[2 * i],
          k = (376 * n) / total;
        if (!/^[\p{L}’-]{1,16}$/u.test(terme)) return;
        const couleur =
          tons.get(terme.toLowerCase()) || gamme[i % gamme.length];
        caseP(x + 1, 65, Math.max(0.5, k - 2), 174, couleur, 3);
        if (k >= 23) mot(x + k / 2, 163, n, Math.min(42, k * 0.56), pin);
        x += k;
        const u = 54 + 98 * (i % 4),
          t = 273 + Math.floor(i / 4) * 24;
        rond(u, t - 5, 5, couleur);
        mot(u + 12, t, terme.slice(0, 9), 15, creme, "start");
      }
      return resultat(
        total + " mots · " + effectifs.length + " couleurs",
        effectifs.map((n, i) => champs[2 * i] + " × " + n).join(" · "),
      );
    }
    case "parallele": {
      if (v.length !== 5 || !entiers(v, 0, 1000000)) return;
      const k = 105 / Math.max(1, ...v.slice(0, 4).map(Math.sqrt));
      for (let i = 0; i < 4; i++) {
        const x = 119 + (i % 2) * 198,
          y = 95 + Math.floor(i / 2) * 152,
          c = [mousse, peche, bleu, or][i],
          w = k * Math.sqrt(v[i]);
        caseP(x - w / 2, y - w / 2, w, w, c, 5);
        if (w >= 26) mot(x, y + 6, v[i], Math.min(20, w * 0.42), pin);
        else mot(x, y - 18, v[i], 15, creme);
        trait(
          x + w * 0.47,
          y + w * 0.47,
          x + w * 0.47 + 8,
          y + w * 0.47 + 8,
          c,
          1.5,
        );
      }
      return resultat(
        nombre(v.at(-1)) + " unités de surface",
        v.slice(0, 4).join(" + ") + " · La taille des carrés suit leur aire.",
      );
    }
    case "signal":
    case "echo": {
      const ports = champs
        .map((s) =>
          s.match(/^écoute:(tcp|udp|http):\/\/127\.0\.0\.1:(\d{1,5})$/),
        )
        .filter(Boolean);
      const base = champs.find((s) => /^base:[\w.-]+$/.test(s))?.slice(5);
      if (
        !ports.length ||
        ports.length > 3 ||
        ports.length + (base ? 1 : 0) !== champs.length
      )
        return;
      const reseau = [
        ...ports.map((x) => [x[1].toUpperCase(), x[2]]),
        ...(base ? [["SQLite", base.slice(0, 16)]] : []),
      ];
      caseP(22, 122, 140, 106, "#23584b", 15, {
        stroke: gris,
        "stroke-width": 1.5,
      });
      caseP(49, 143, 86, 29, pin, 6);
      caseP(49, 178, 86, 29, pin, 6);
      for (const y of [157, 192]) {
        rond(63, y, 4, or);
        trait(80, y, 117, y, mousse, 3);
      }
      mot(92, 256, "127.0.0.1", 18, mousse);
      for (const [i, [type, port]] of reseau.entries()) {
        const y = 175 + (i - (reseau.length - 1) / 2) * 104,
          c = [peche, mousse, bleu][i];
        courbe(`M163 175C217 175 207 ${y} 260 ${y}`, c, 2.5, "none", {
          "stroke-dasharray": "5 6",
        });
        rond(163, 175, 5, creme);
        rond(260, y, 5, c);
        caseP(270, y - 40, 145, 80, "#174c40", 11, {
          stroke: c,
          "stroke-width": 1.5,
        });
        mot(342, y - 7, type, 16, c);
        mot(342, y + 20, port, port.length > 11 ? 14 : 20, creme);
      }
      return resultat(
        "Déclaration valide",
        "Droits demandés · aucun port ouvert",
      );
    }
    case "energie": {
      if (v.length < 2 || v.length > 30 || !entiers(v, 0, 999999)) return;
      const k = 360 / v.length,
        h = 172 / Math.max(1, ...v);
      rond(90, 72, 29, or);
      for (let i = 0; i < 12; i++)
        trait(
          ...polaire(90, 72, 39, (i * tau) / 12),
          ...polaire(90, 72, 47, (i * tau) / 12),
          or,
          2.4,
        );
      for (let i = 0; i < 4; i++)
        trait(36, 288 - i * 57, 404, 288 - i * 57, gris, 1, {
          "stroke-dasharray": "3 7",
        });
      const n = pas(v.length, "Jours");
      v.slice(0, n).forEach((t, i) => {
        const x = 40 + k * i,
          c = i === n - 1 ? orange : mousse;
        caseP(x + k * 0.13, 288 - t * h, k * 0.74, t * h, c, 4);
        if (k >= 37 && t < 1000) {
          mot(x + k / 2, 278 - t * h, t, 16, creme);
          mot(x + k / 2, 318, "J" + (i + 1), 15, mousse);
        }
      });
      return resultat(
        nombre(v[n - 1]) + " kWh en " + n + (n > 1 ? " jours" : " jour"),
        "Production cumulée",
      );
    }
    case "velos": {
      if (champs.length !== 2) return;
      let valeurs, prevision;
      try {
        valeurs = JSON.parse(champs[0]);
        prevision = JSON.parse(champs[1]);
      } catch {
        return;
      }
      if (
        !Array.isArray(valeurs) ||
        valeurs.length < 2 ||
        valeurs.length > 64 ||
        typeof prevision?.methode !== "string" ||
        !entiers([...valeurs, prevision.valeur], 0, 9999999)
      )
        return;
      const k = 343 / valeurs.length,
        h = 171 / Math.max(1, ...valeurs, prevision.valeur);
      const p = valeurs.map((v, i) => [46 + k * i, 276 - h * v]);
      const proj = [389, 276 - h * prevision.valeur];
      for (const x of [73, 145])
        rond(x, 107, 27, "none", { stroke: mousse, "stroke-width": 4 });
      ligne(
        [
          [73, 107],
          [96, 71],
          [109, 107],
          [73, 107],
        ],
        peche,
        4,
      );
      ligne(
        [
          [96, 71],
          [131, 71],
          [109, 107],
        ],
        peche,
        4,
      );
      trait(145, 107, 124, 54, peche, 4);
      trait(124, 54, 143, 54, creme, 4);
      trait(96, 71, 91, 57, peche, 4);
      trait(80, 57, 99, 57, creme, 5);
      for (const y of [134, 182, 230, 278])
        trait(y === 134 ? 184 : 34, y, 405, y, gris, 1, {
          "stroke-dasharray": "4 6",
        });
      poly([[46, 277], ...p, [p.at(-1)[0], 277]], "#195342");
      ligne(p, mousse, 3.2);
      for (const a of p) rond(...a, 4.5, mousse);
      ligne([p.at(-1), proj], orange, 3, { "stroke-dasharray": "4 5" });
      rond(...proj, 7, orange, { stroke: creme, "stroke-width": 2 });
      mot(proj[0], proj[1] - 19, prevision.valeur, 21, peche);
      mot(43, 311, "Observations", 16, mousse, "start");
      mot(390, 311, "Prévision", 16, peche, "end");
      return resultat(
        nombre(prevision.valeur) + " locations prévues",
        "Méthode · " +
          prevision.methode +
          (prevision.incertain ? " · à vérifier" : " · estimation"),
      );
    }
  }
}
