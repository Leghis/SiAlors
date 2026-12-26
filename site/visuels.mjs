import sharp from "sharp";
for (const n of ["verre5", "verre6", "verre7", "ruban"]) {
  const image = sharp("public/" + n + ".png");
  await image
    .webp({ quality: n === "ruban" ? 93 : 88, effort: 5 })
    .toFile("dist/" + n + ".webp");
}
