/**
 * Ce que tu changes en premier quand tu démarres un nouveau projet.
 * La marque reste « atelier vds » partout, seul `product` change :
 * "fléchettes", "repas", "maison"… (laisser vide pour le logo seul).
 */
export const site = {
  brand: "atelier vds",
  product: "planning",
  description:
    "Ton planner complet : agenda, tâches, menus, budget et sport, à partager avec tes proches.",
  /** Adresse publique du site, sans slash final (SEO, manifeste, sitemap). */
  url: "https://planning.ateliervds.fr",
};

export const siteTitle = site.product ? `${site.brand} ${site.product}` : site.brand;
