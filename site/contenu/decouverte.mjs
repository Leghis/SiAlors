import { e } from "./outils.mjs";
export function scene(id, alt, legende, immediate = false) {
  const h = id === "trajet" ? 760 : 912;
  return `<figure class="scene"><img src="/${id}-1140.webp" srcset="/${id}-560.webp 560w, /${id}-1140.webp 1140w" sizes="(max-width: 820px) 90vw, 43vw" alt="${e(alt)}" width="1140" height="${h}" ${immediate ? 'fetchpriority="high"' : 'loading="lazy"'}><figcaption>${legende}</figcaption></figure>`;
}
