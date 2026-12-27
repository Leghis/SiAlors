// Projection d'une trace déjà calculée. Les seules données admises sont des
// positions, des observations et la légende de la décision, toujours en texte.
let precedentTrajet,
  numeroTrajet = 0;
function lireTrajet(texte) {
  if (precedentTrajet?.texte === texte) return precedentTrajet;
  const v = texte.trim().split("\n");
  if (v.length < 15 || (v.length - 3) % 6 || v.length > 3 + 6 * 400) return;
  const entier = (i, bas, haut) => {
    if (!/^-?\d{1,6}$/.test(v[i])) return null;
    const x = Number(v[i]);
    return x >= bas && x <= haut ? x : null;
  };
  const feu = entier(0, 1200, 30000),
    chantier = entier(1, 2000, 40000),
    arrivee = entier(2, 3000, 60000);
  if (
    !feu ||
    !chantier ||
    !arrivee ||
    chantier < feu + 1500 ||
    arrivee < chantier + 1500
  )
    return;
  const etats = [];
  for (let i = 3; i < v.length; i += 6) {
    const z = entier(i, 0, 65000),
      x = entier(i + 1, -310, 310),
      vitesse = entier(i + 2, 0, 500),
      autre = entier(i + 3, -80000, 100000);
    const choix = v[i + 5];
    if (
      [z, x, vitesse, autre].includes(null) ||
      !["vrai", "faux"].includes(v[i + 4]) ||
      !choix.trim() ||
      choix.length > 70 ||
      z !== (etats.at(-1)?.z ?? 0) + vitesse
    )
      return;
    etats.push({ z, x, vitesse, autre, rouge: v[i + 4] === "vrai", choix });
  }
  const pres = (distance) => {
    let j = 0;
    for (let i = 1; i < etats.length; i++)
      if (Math.abs(etats[i].z - distance) < Math.abs(etats[j].z - distance))
        j = i;
    return j + 1;
  };
  const voies = etats.findIndex((e) => e.x < 0);
  const attente = etats.filter((e) => e.vitesse === 0 && e.rouge).length / 5;
  const arret = etats.findIndex((e) => e.rouge && !e.vitesse);
  const reperes = [
    arret < 0 ? pres(feu - 650) : arret + 1,
    pres(chantier - 3100),
    voies < 0 ? pres(chantier - 800) : voies + 1,
    pres(chantier - 620),
    pres(chantier + 2000),
    etats.length,
  ];
  precedentTrajet = { texte, etats, feu, chantier, arrivee, attente, reperes };
  return precedentTrajet;
}
const mesureTrajet = (nombre) =>
  nombre.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
export function sceneConduite(texte, etape, petit = false) {
  const circuit = lireTrajet(texte);
  if (!circuit) return;
  const { etats, feu, chantier, arrivee, attente, reperes } = circuit;
  const max = etats.length;
  const moment = Number.isFinite(etape)
    ? Math.max(1, Math.min(etape, max))
    : reperes[1];
  const pos = Math.floor(moment),
    a = etats[pos - 1],
    b = etats[Math.min(max - 1, pos)];
  const interpoler = (cle) => a[cle] + (b[cle] - a[cle]) * (moment - pos);
  const z = interpoler("z") / 100,
    x = interpoler("x") / 100,
    autre = interpoler("autre") / 100;
  const vitesse = Math.round(a.vitesse * 0.18),
    ralentit =
      a.vitesse < (etats[pos - 2]?.vitesse ?? a.vitesse) || a.vitesse === 0;
  const cle = "trajet" + ++numeroTrajet + "-";
  const ns = "http://www.w3.org/2000/svg";
  const arr = (n) => Math.round(n * 10) / 10;
  const svg = document.createElementNS(ns, "svg");
  const noeud = (tag, attr, parent = svg) => {
    const e = document.createElementNS(ns, tag);
    for (const k in attr)
      e.setAttribute(k, typeof attr[k] === "number" ? arr(attr[k]) : attr[k]);
    parent.append(e);
    return e;
  };
  svg.setAttribute("viewBox", "0 0 600 480");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  const defs = noeud("defs", {});
  const nuance = (nom, couleurs, x2 = 0) => {
    const id = cle + nom;
    const g = noeud("linearGradient", { id, x2, y2: 1 }, defs);
    couleurs.forEach((c, i) =>
      noeud("stop", { offset: i / (couleurs.length - 1), "stop-color": c }, g),
    );
    return "url(#" + id + ")";
  };
  const lien = (p, ferme = false) =>
    "M" +
    p.map(([u, v]) => arr(u) + " " + arr(v)).join("L") +
    (ferme ? "Z" : "");
  const forme = (d, fill, props = {}) => noeud("path", { d, fill, ...props });
  const poly = (p, c, props) => forme(lien(p, true), c, props);
  const trait = (p, c, w, props) =>
    forme(lien(p), "none", { stroke: c, "stroke-width": w, ...props });
  const boite = (x, y, width, height, fill, rx = 0, props = {}) =>
    noeud("rect", { x, y, width, height, fill, rx, ...props });
  const rond = (cx, cy, r, fill, props) =>
    noeud("circle", { cx, cy, r, fill, ...props });
  const mot = (x, y, t, size, fill, anchor = "start", weight = 600) => {
    const e = noeud("text", {
      x,
      y,
      fill,
      "font-size": size,
      "font-weight": weight,
      "font-family": "DM, system-ui, sans-serif",
      "text-anchor": anchor,
    });
    e.textContent = t;
  };
  const creme = "#fff9e8",
    menthe = "#a7ffd0",
    nuit = "#07352e",
    or = "#ffc174",
    orange = "#ff6b3e",
    azur = "#88edff";
  const ciel = nuance("ciel", ["#79c8ce", "#ffd5a0", "#ffb475"]);
  const sol = nuance("bitume", ["#617b76", "#31595a", "#1e4245"]);
  const voie = nuance("voie", ["#5bdebe", "#41ceb2", "#37878a"]);
  const carrosserie = nuance("voiture", ["#fffdeb", "#edf4e6", "#9cb8b9"]);
  const vitre = nuance("verre", ["#487578", "#172d38"]);
  const arbres = nuance("arbres", ["#6fa78a", "#255a51"]);
  const halo = nuance("soleil", ["#fffbd4", "#ffcf89"]);
  const h = 123,
    focale = 455,
    hauteur = 5.75,
    recul = 11.45,
    oeil = x * 0.57 - 0.3;
  // La caméra suit la tangente du boulevard. Les bandes, carrosseries et
  // éléments de décor utilisent la même profondeur et la même ligne d'horizon.
  const route = (t) => 4.6 * Math.sin(t / 28) + 1.8 * Math.sin(t / 17);
  const tangente =
    (4.6 / 28) * Math.cos(z / 28) + (1.8 / 17) * Math.cos(z / 17);
  const echelle = (t) => focale / Math.max(3, t - z + recul);
  const proj = (q, t, y = 0) => {
    const k = echelle(t);
    return [
      300 + (q - oeil + route(t) - route(z) - (t - z) * tangente) * k,
      h + (hauteur - y) * k,
    ];
  };
  const loin = z + 119,
    proche = z - 4.5;
  const rail = (q, t1, t2, pas = 5) => {
    const p = [];
    for (let t = t1; t < t2; t += pas) p.push(proj(q, t));
    p.push(proj(q, t2));
    return p;
  };
  const bande = (g, d, t1, t2, c, props) => {
    if (t2 <= proche || t1 >= loin) return;
    const bas = Math.max(proche, t1),
      haut = Math.min(loin, t2);
    poly([...rail(g, bas, haut), ...rail(d, bas, haut).reverse()], c, props);
  };
  // Le littoral et les toits restent loin de la zone des décisions.
  boite(0, 0, 600, 181, ciel);
  rond(183, 79, 50, "#ffe4a3", { opacity: 0.28 });
  rond(183, 79, 34, halo);
  for (const [x, y, w] of [
    [58, 64, 45],
    [139, 84, 66],
    [243, 46, 78],
    [407, 62, 66],
  ]) {
    forme("M" + x + " " + y + "q15 -8 27 -2q8 -6 20 0l" + w + " 2Z", creme, {
      opacity: 0.57,
    });
  }
  forme(
    "M0 85L35 93L70 84L127 112L173 99L217 105L297 65L318 74L340 71L397 103L477 60L600 103V157H0Z",
    "#699f93",
  );
  forme(
    "M0 106L87 119L140 108L165 114L211 95L263 117L343 93L460 118L534 73L600 84V160H0Z",
    "#407d71",
  );
  boite(0, 131, 600, 349, "#51a8a3");
  for (let i = 0; i < 9; i++)
    boite(63 + 18 * (i % 4), 134 + 6 * i, 95 - 5 * i, 1.3, "#ffe6ab", 1, {
      opacity: 0.78,
    });
  poly(
    [
      [35, 146],
      [72, 146],
      [64, 151],
      [43, 151],
    ],
    nuit,
  );
  poly(
    [
      [54, 119],
      [54, 144],
      [36, 144],
    ],
    creme,
  );
  poly(
    [
      [57, 127],
      [69, 144],
      [57, 144],
    ],
    or,
  );
  for (let i = 0; i < 14; i++) {
    const q = 200 + i * 30,
      y = 90 + ((i * 83) % 38);
    boite(q, y, 25, 148 - y, i % 2 ? "#759a82" : "#96a686");
    boite(q, y, 6, 148 - y, "#f6c891");
  }
  boite(0, 145, 600, 336, "#699585");
  bande(-70, -5.7, proche, loin, "#569c99");
  bande(-5.75, 6.25, proche, loin, "#b6bd9b");
  bande(-4.17, 4.17, proche, loin, "#415c58");
  bande(-3.96, 3.96, proche, loin, sol);
  for (const q of [-3.61, 3.61])
    bande(q - 0.065, q + 0.065, proche, loin, creme);
  for (let t = Math.floor(proche / 6) * 6; t < loin; t += 6) {
    if (t + 2.75 < feu / 100 || t > feu / 100 + 7)
      bande(-0.065, 0.065, t, t + 2.75, "#fff5d2");
  }
  if (feu / 100 + 5 > proche) {
    bande(-3.6, 3.6, feu / 100 - 0.44, feu / 100, creme);
    for (let j = -3.5; j < 3.4; j += 0.8)
      bande(j, j + 0.42, feu / 100 + 1.4, feu / 100 + 4.9, "#ffeed0");
  }
  bande(-3.6, 3.6, arrivee / 100 - 0.3, arrivee / 100, menthe);
  bande(-3.6, 3.6, arrivee / 100 + 0.12, arrivee / 100 + 0.23, menthe);
  // Le ruban relie exclusivement les positions à venir de la trace.
  const prevu = etats
    .slice(pos - 1, pos + 44)
    .filter((e) => e.z / 100 <= z + 39 && (!a.rouge || e.rouge));
  const routeFuture = (decalage) =>
    prevu.map((e) => proj(e.x / 100 + decalage, e.z / 100, 0.025));
  if (prevu.length > 1) {
    poly([...routeFuture(-0.87), ...routeFuture(0.87).reverse()], voie, {
      opacity: 0.58,
    });
    for (const sens of [-1, 1]) trait(routeFuture(sens * 0.87), menthe, 1.65);
    if (!petit)
      for (let i = 5; i < prevu.length; i += 5) {
        const p = prevu[i],
          t = p.z / 100,
          q = p.x / 100;
        if (t > z + 3 && prevu[i - 1].z !== p.z)
          trait(
            [proj(q - 0.29, t), proj(q, t + 0.58), proj(q + 0.29, t)],
            menthe,
            1.7,
            { opacity: 0.88 },
          );
      }
  }

  // Dessiner du fond vers le premier plan, y compris quand l'autre
  // véhicule passe du rétroviseur à la voie de gauche.
  const objets = [];
  const placer = (t, fn) => {
    if (t > proche - 1 && t < loin) objets.push([t, fn]);
  };
  for (let i = Math.floor((proche - 2) / 9); i * 9 < loin; i++) {
    const t = i * 9;
    placer(t, () => {
      const k = echelle(t);
      const [u, v] = proj(5.1, t);
      const y = v - k * (4.5 + Math.abs(i % 3) * 0.87);
      const r = k * 0.94;
      if (t > z - 2 && Math.abs(i) % 3 === 1 && t < z + 57) {
        const [a, b] = proj(7, t),
          [a2, b2] = proj(7, t + 8);
        const haut = 8 + 2 * (i % 4);
        poly(
          [[a, b], [a2, b2], proj(7, t + 8, haut), proj(7, t, haut)],
          i % 2 ? "#d29c72" : "#ffe2b2",
        );
        poly(
          [
            [a, b],
            [a + 8 * k, b],
            [a + 8 * k, b - k * haut],
            [a, b - k * haut],
          ],
          "#729486",
        );
        for (let j = 2; j < haut; j += 2.55) {
          poly(
            [
              proj(7, t + 1, j),
              proj(7, t + 6, j),
              proj(7, t + 6, j + 1.2),
              proj(7, t + 1, j + 1.2),
            ],
            "#275358",
          );
          boite(a + 0.67 * k, b - k * (j + 1), 5.86 * k, k, "#345d5d");
        }
      }
      poly(
        [
          [u - r * 0.12, v],
          [u + r * 0.13, v],
          [u + r * 0.09, y],
          [u - r * 0.09, y],
        ],
        "#3e5a4c",
      );
      rond(u, y + r * 0.62, r * 1.42, arbres);
      rond(u - r * 0.35, y, r * 1.08, "#639b72");
      rond(u - r * 0.75, y - r * 0.06, r * 0.64, "#98bc7e");
      if (k > 11) {
        trait(
          [
            [u, v],
            [u, y + r * 1.24],
            [u - r * 0.64, y + r * 0.63],
          ],
          nuit,
          k * 0.079,
        );
        trait(
          [
            [u, y + r * 1.62],
            [u + r * 0.5, y + r],
          ],
          nuit,
          k * 0.065,
        );
      }
    });
    if (i % 2 === 0)
      placer(t + 4, () => {
        const q = -4.53,
          m = t + 4,
          k = echelle(m);
        trait(
          [
            proj(q, m),
            proj(q, m, 4.72),
            proj(q + 0.45, m, 5.04),
            proj(q + 1.13, m, 5.04),
          ],
          nuit,
          0.104 * k,
        );
        trait(
          [proj(q + 0.62, m, 5), proj(q + 1.2, m, 5)],
          "#ffe49a",
          k * 0.089,
        );
      });
    if (t < z + 75)
      placer(t + 3, () => {
        for (const a of [0, 4.5]) {
          const r = t + a;
          trait(
            [proj(-5.29, r), proj(-5.29, r, 1.09)],
            "#244d4f",
            0.105 * echelle(r),
          );
        }
        for (const y of [0.48, 1.08])
          trait(
            [proj(-5.29, t, y), proj(-5.29, t + 9, y)],
            y === 1.08 ? creme : "#326362",
            0.087 * echelle(t),
          );
      });
  }
  const feuZ = feu / 100 + 1.3;
  placer(feuZ, () => {
    const k = echelle(feuZ);
    trait(
      [
        proj(4.13, feuZ),
        proj(4.13, feuZ, 5.89),
        proj(3.93, feuZ, 6.14),
        proj(-1.92, feuZ, 6.14),
      ],
      "#163f3c",
      k * 0.148,
    );
    for (const q of [-1.75, 1.75]) {
      const [u, v] = proj(q, feuZ, 6.25);
      boite(u - 0.36 * k, v, 0.72 * k, 1.62 * k, nuit, 0.17 * k, {
        stroke: "#fce8c0",
        "stroke-width": k * 0.053,
      });
      for (let i = 0; i < 3; i++) {
        const actif = i === (a.rouge ? 0 : 2),
          accent = a.rouge ? "#ff634c" : "#5cffa0",
          y = v + k * (0.34 + 0.47 * i);
        if (actif) rond(u, y, 0.38 * k, accent, { opacity: 0.32 });
        rond(u, y, (actif ? 0.211 : 0.15) * k, actif ? accent : "#385050");
        if (actif) rond(u - 0.046 * k, y - 0.053 * k, k * 0.075, creme);
      }
    }
  });
  const fin = arrivee / 100;
  placer(fin, () => {
    const k = echelle(fin);
    for (const q of [-4.24, 4.24])
      trait([proj(q, fin), proj(q, fin, 5.8)], nuit, k * 0.115);
    const [u, v] = proj(0, fin, 6.6);
    boite(u - 4.46 * k, v, 8.92 * k, 1.35 * k, nuit, k * 0.21);
    mot(u, v + 0.92 * k, "TERMINUS", k * 0.77, creme, "middle", 710);
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 3; i++)
          if ((i + j) % 2 === 0)
            boite(
              u + k * (s * 3.49 + (j - 2) * 0.29),
              v + k * (0.23 + 0.29 * i),
              0.29 * k,
              0.29 * k,
              menthe,
            );
  });
  const travaux = chantier / 100;
  for (let i = 0; i < 6; i++) {
    const t = travaux + i * 1.59;
    placer(t, () => {
      const [u, v] = proj(0.28, t),
        k = echelle(t);
      boite(u - 0.31 * k, v - 0.08 * k, 0.62 * k, 0.12 * k, nuit, 0.03 * k);
      poly(
        [
          [u - 0.23 * k, v - 0.08 * k],
          [u, v - 0.87 * k],
          [u + 0.23 * k, v - 0.08 * k],
        ],
        orange,
      );
      trait(
        [
          [u - 0.108 * k, v - 0.43 * k],
          [u + 0.108 * k, v - 0.43 * k],
        ],
        creme,
        k * 0.108,
      );
    });
  }
  placer(travaux, () => {
    const k = echelle(travaux),
      [u, v] = proj(1.9, travaux);
    for (const s of [-1, 1]) {
      boite(u + k * (s * 0.96 - 0.06), v - k * 1.26, k * 0.12, k * 1.26, nuit);
      rond(u + s * 0.96 * k, v - 1.28 * k, 0.14 * k, or, {
        stroke: nuit,
        "stroke-width": 0.043 * k,
      });
    }
    boite(u - k * 1.24, v - k * 1.1, k * 2.48, k * 0.69, creme, k * 0.04);
    for (let i = 0; i < 4; i++) {
      const q = u - k * 1.24 + i * 0.62 * k;
      poly(
        [
          [q, v - 0.41 * k],
          [q + 0.31 * k, v - 0.41 * k],
          [q + 0.62 * k, v - 1.1 * k],
          [q + 0.31 * k, v - 1.1 * k],
        ],
        orange,
      );
    }
    rond(u, v - k * 1.75, 0.66 * k, "#18688e", {
      stroke: creme,
      "stroke-width": k * 0.058,
    });
    const p = [
      [0.34, -2.02],
      [-0.25, -1.44],
    ];
    trait(
      p.map(([s, w]) => [u + s * k, v + w * k]),
      creme,
      0.11 * k,
    );
    trait(
      [
        [u - 0.3 * k, v - 1.84 * k],
        [u - 0.3 * k, v - 1.38 * k],
        [u + 0.16 * k, v - 1.38 * k],
      ],
      creme,
      0.11 * k,
    );
  });

  // Coque, vitrage, ailes, optiques et roues sont projetés à partir du
  // même empattement. Le lacet suit le déplacement latéral mesuré.
  const voiture = (q, t, style, lacet = 0) => {
    const nous = style === "ivoire",
      fourgon = style === "ocre";
    const k = echelle(t),
      w = fourgon ? 1.02 : 0.968;
    const peinture = nous ? carrosserie : fourgon ? "#ffb853" : "#56c0ed";
    const flanc = nous ? "#91acac" : fourgon ? "#b4642e" : "#28779e";
    const pt = ([a, b, y]) =>
      proj(q + a * w + lacet * b, t + b - lacet * a, y || 0);
    const piece = (v, c, p) => poly(v.map(pt), c, p);
    const bord = (v, c, n) => trait(v.map(pt), c, k * n);
    piece(
      [
        [-1.06, -2.21],
        [0.98, -2.3],
        [1.36, -1.76],
        [1.37, 2.33],
        [-0.9, 2.33],
        [-1.08, 2],
      ],
      "#062125",
      { opacity: 0.57 },
    );
    if (nous) {
      for (const rayon of [1.85, 2.37, 2.89]) {
        const arc = [];
        for (let j = 0; j <= 20; j++) {
          const a = Math.PI * (0.15 + (0.7 * j) / 20);
          arc.push(pt([Math.cos(a) * rayon, 1.72 + Math.sin(a) * rayon, 0.09]));
        }
        trait(arc, menthe, 2, { opacity: 0.92 - (rayon - 1.85) * 0.47 });
      }
    }
    for (const s of [-1, 1]) {
      for (const j of [-1.62, 1.48]) {
        piece(
          [
            [s * 0.68, j - 0.37, 0.03],
            [s * 1.02, j - 0.37, 0.03],
            [s * 1.02, j + 0.38, 0.06],
            [s * 0.94, j + 0.31, 0.72],
            [s * 0.7, j - 0.36, 0.65],
          ],
          "#0c292c",
        );
      }
      piece(
        [
          [s * 0.96, -2, 0.33],
          [s * 0.99, 1.73, 0.28],
          [s * 0.86, 2.09, 0.63],
          [s * 0.91, 1.71, 0.94],
          [s * 0.79, 0.49, 1.38],
          [s * 0.8, -0.83, 1.47],
          [s * 0.94, -2, 1.01],
        ],
        flanc,
      );
      piece(
        [
          [s * 0.985, 1.28, 0.96],
          [s * 1.22, 1.04, 0.92],
          [s * 1.23, 1.06, 1.08],
          [s * 0.86, 1.25, 1.12],
        ],
        nuit,
      );
      piece(
        [
          [s * 0.91, -1.4, 1],
          [s * 0.92, 1.3, 0.99],
          [s * 0.73, 0.46, 1.43],
          [s * 0.7, -0.8, 1.44],
        ],
        vitre,
      );
    }
    piece(
      [
        [-0.94, 1.21, 0.91],
        [-0.92, 1.87, 0.83],
        [-0.669, 2.16, 0.76],
        [0.669, 2.16, 0.76],
        [0.92, 1.87, 0.83],
        [0.94, 1.21, 0.91],
      ],
      peinture,
    );
    piece(
      [
        [-0.93, 1.54, 0.95],
        [-0.72, 0.52, 1.52],
        [0.72, 0.52, 1.52],
        [0.93, 1.54, 0.95],
      ],
      vitre,
    );
    piece(
      [
        [-0.72, 0.58, 1.5],
        [-0.78, -0.91, 1.48],
        [0.78, -0.91, 1.48],
        [0.72, 0.58, 1.5],
      ],
      peinture,
    );
    piece(
      [
        [-0.635, 0.49, 1.52],
        [-0.68, -0.81, 1.51],
        [0.68, -0.81, 1.51],
        [0.635, 0.49, 1.52],
      ],
      vitre,
    );
    piece(
      [
        [-0.62, 0.46, 1.53],
        [0.45, 0.46, 1.53],
        [-0.14, -0.74, 1.53],
        [-0.66, -0.74, 1.53],
      ],
      "#578387",
      { opacity: 0.61 },
    );
    piece(
      [
        [-0.77, -0.86, 1.48],
        [-0.933, -1.91, 1.04],
        [0.933, -1.91, 1.04],
        [0.77, -0.86, 1.48],
      ],
      peinture,
    );
    piece(
      [
        [-0.676, -0.865, 1.49],
        [-0.78, -1.72, 1.1],
        [0.78, -1.72, 1.1],
        [0.676, -0.865, 1.49],
      ],
      "#12353d",
    );
    bord(
      [
        [-0.655, -0.95, 1.49],
        [0.655, -0.95, 1.49],
      ],
      "#729796",
      0.045,
    );
    if (fourgon) {
      piece(
        [
          [-0.96, -1.84, 0.75],
          [-0.94, -1.8, 2.12],
          [0.94, -1.8, 2.12],
          [0.96, -1.84, 0.75],
        ],
        "#ee9733",
      );
      piece(
        [
          [-0.94, -1.8, 2.12],
          [-0.94, 1, 2.12],
          [0.94, 1, 2.12],
          [0.94, -1.8, 2.12],
        ],
        "#ffcf73",
      );
      bord(
        [
          [0, -1.83, 1.98],
          [0, -1.83, 0.91],
        ],
        "#a45c30",
        0.042,
      );
    }
    piece(
      [
        [-0.98, -1.92, 1.04],
        [-1, -2.13, 0.59],
        [-0.89, -2.09, 0.25],
        [0.89, -2.09, 0.25],
        [1, -2.13, 0.59],
        [0.98, -1.92, 1.04],
      ],
      peinture,
    );
    bord(
      [
        [-0.84, -2.1, 0.31],
        [-0.69, -2.15, 0.26],
        [0.69, -2.15, 0.26],
        [0.84, -2.1, 0.31],
      ],
      "#0b3034",
      0.092,
    );
    bord(
      [
        [-0.934, -1.98, 0.91],
        [-0.6, -2.04, 0.85],
        [0.6, -2.04, 0.85],
        [0.934, -1.98, 0.91],
      ],
      "#203e41",
      0.12,
    );
    for (const s of [-1, 1]) {
      const lum = [
        [s * 0.944, -2.04, 0.94],
        [s * 0.75, -2.07, 0.88],
        [s * 0.43, -2.07, 0.88],
      ];
      if (nous && ralentit)
        trait(lum.map(pt), "#ff4e34", k * 0.19, { opacity: 0.35 });
      bord(lum, nous && ralentit ? "#ff4632" : "#dc4631", 0.064);
      if (nous && ralentit) bord(lum, "#ffbd93", 0.026);
    }
    piece(
      [
        [-0.24, -2.15, 0.68],
        [0.24, -2.15, 0.68],
        [0.24, -2.15, 0.51],
        [-0.24, -2.15, 0.51],
      ],
      nuit,
    );
    if (nous) {
      const [u, v] = pt([0, -2.15, 0.523]);
      mot(u, v, "SiAlors", k * 0.113, creme, "middle", 700);
    }
    if (!nous && !fourgon && t > z - 1.6 && t < z + 48) {
      const coins = [
        pt([-1.29, -2.53]),
        pt([1.29, -2.53]),
        pt([1.29, 2.48]),
        pt([-1.29, 2.48]),
      ];
      poly(coins, azur, {
        stroke: azur,
        "stroke-width": 1.4,
        "fill-opacity": 0.06,
      });
    }
  };
  placer(travaux + 4.7, () => voiture(1.84, travaux + 4.7, "ocre"));
  placer(autre, () => voiture(-1.75, autre, "bleu"));
  const avant = etats[Math.max(0, pos - 4)],
    apres = etats[Math.min(max - 1, pos + 2)];
  const lacet = Math.min(
    0.36,
    Math.max(-0.36, (apres.x - avant.x) / Math.max(1, apres.z - avant.z)),
  );
  placer(z, () => voiture(x, z, "ivoire", lacet));
  objets.sort((u, v) => v[0] - u[0]).forEach(([, dessiner]) => dessiner());
  const distance = Math.abs(a.autre - a.z) / 100;
  const feuVisible = z < feu / 100 + 1;
  const travauxVisibles = z < chantier / 100 + 10;
  const objet = feuVisible
    ? a.rouge
      ? "Feu rouge"
      : "Feu vert"
    : travauxVisibles
      ? "Travaux"
      : "Terminus";
  const point = (feuVisible ? feu : travauxVisibles ? chantier : arrivee) / 100;
  const cible = Math.round(Math.max(0, point - z));
  const signal = feuVisible
    ? a.rouge
      ? "#ff8565"
      : "#82f7a5"
    : travauxVisibles
      ? or
      : menthe;
  if (!petit) {
    boite(16, 16, 139, 64, nuit, 17, { opacity: 0.96 });
    mot(81, 61, vitesse, 43, creme, "end", 700);
    mot(90, 59, "km/h", 18, menthe);
    boite(600 - 224, 16, 208, 64, nuit, 17, { opacity: 0.96 });
    rond(400, 48, 8.5, signal);
    mot(418, 55, objet, 19, creme);
    mot(571, 55, point < z ? "ici" : cible + " m", 19, signal, "end");
  }
  const titre = a.choix;
  const repere = feuVisible
    ? objet + " à " + cible + " m"
    : travauxVisibles && distance <= 35
      ? distance < 2.2
        ? "Voiture bleue à votre gauche"
        : "Voiture bleue " +
          mesureTrajet(distance) +
          " m " +
          (a.autre >= a.z ? "devant" : "derrière") +
          " à gauche"
      : point < z
        ? "À hauteur des travaux"
        : objet + " à " + cible + " m";
  const precision =
    pos === max
      ? mesureTrajet(z) + " m parcourus en " + mesureTrajet(max / 5) + " s"
      : vitesse + " km/h · " + repere;
  return {
    svg,
    titre,
    precision,
    max,
    pos,
    unite: "Trajet",
    conduite: {
      reperes,
      attente,
      etats,
      duree: max / 5,
      choix: a.choix,
      rouge: a.rouge,
    },
  };
}
