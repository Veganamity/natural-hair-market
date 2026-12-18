import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = "https://www.naturalhairmarket.com";

const STATIC_PAGES = [
  { loc: "/", priority: "1.0", changefreq: "daily" },
  { loc: "/marketplace", priority: "0.9", changefreq: "hourly" },
  { loc: "/vendre-mes-cheveux", priority: "0.8", changefreq: "monthly" },
  { loc: "/achat-cheveux-naturels-europeens", priority: "0.8", changefreq: "monthly" },
  { loc: "/faq", priority: "0.7", changefreq: "monthly" },
  { loc: "/about", priority: "0.6", changefreq: "monthly" },
  { loc: "/guide-coupe-conservation", priority: "0.7", changefreq: "monthly" },
  { loc: "/safety", priority: "0.6", changefreq: "monthly" },
  { loc: "/seller-rules", priority: "0.6", changefreq: "monthly" },
  { loc: "/buyer-rules", priority: "0.6", changefreq: "monthly" },
  { loc: "/partenaires", priority: "0.5", changefreq: "monthly" },
  { loc: "/terms", priority: "0.4", changefreq: "yearly" },
  { loc: "/sales", priority: "0.4", changefreq: "yearly" },
  { loc: "/refund", priority: "0.5", changefreq: "yearly" },
  { loc: "/privacy", priority: "0.4", changefreq: "yearly" },
  { loc: "/politique-cookies", priority: "0.4", changefreq: "yearly" },
];

// Paires linguistiques FR/EN/IT/ES pour les pages d'acquisition clés
const LANGUAGE_ALTERNATES: Record<string, { en: string; it: string; es: string }> = {
  "/": { en: "/en", it: "/it", es: "/es" },
  "/marketplace": { en: "/en/marketplace", it: "/it/marketplace", es: "/es/marketplace" },
  "/vendre-mes-cheveux": { en: "/en/sell-your-hair", it: "/it/vendi-i-tuoi-capelli", es: "/es/vende-tu-cabello" },
  "/achat-cheveux-naturels-europeens": { en: "/en/buy-european-hair", it: "/it/compra-capelli-europei", es: "/es/compra-cabello-europeo" },
};

function hreflangLinks(frPath: string, paths: { en: string; it: string; es: string }): string {
  return `\n    <xhtml:link rel="alternate" hreflang="fr" href="${escapeXml(SITE_URL + frPath)}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(SITE_URL + paths.en)}"/>\n    <xhtml:link rel="alternate" hreflang="it" href="${escapeXml(SITE_URL + paths.it)}"/>\n    <xhtml:link rel="alternate" hreflang="es" href="${escapeXml(SITE_URL + paths.es)}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(SITE_URL + frPath)}"/>`;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildListingPath(listing: {
  id: string;
  hair_length: string;
  hair_type: string;
  hair_color: string;
}): string {
  const slug = [
    "cheveux",
    `${listing.hair_length}cm`,
    slugify(listing.hair_type),
    slugify(listing.hair_color),
  ].join("-");
  return `/annonce/${slug}-${listing.id}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toW3CDate(dateStr: string): string {
  return new Date(dateStr).toISOString().split("T")[0];
}

Deno.serve(async (_req: Request) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: listings } = await supabase
      .from("listings")
      .select("id, hair_length, hair_type, hair_color, created_at, updated_at")
      .eq("status", "active")
      .order("created_at", { ascending: false });

    const today = new Date().toISOString().split("T")[0];

    const staticUrls = STATIC_PAGES.map(
      (page) => {
        const paths = LANGUAGE_ALTERNATES[page.loc];
        const alternates = paths ? hreflangLinks(page.loc, paths) : "";
        return `
  <url>
    <loc>${escapeXml(SITE_URL + page.loc)}</loc>${alternates}
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
      }
    ).join("");

    const localizedUrls = Object.entries(LANGUAGE_ALTERNATES)
      .flatMap(([frPath, paths]) => [
        { lang: 'en', path: paths.en, frPath },
        { lang: 'it', path: paths.it, frPath },
        { lang: 'es', path: paths.es, frPath },
      ])
      .map(
        ({ path }) => `
  <url>
    <loc>${escapeXml(SITE_URL + path)}</loc>${hreflangLinks(frPath, paths)}
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`
      ).join("");

    const listingUrls = (listings ?? []).map((listing) => {
      const lastmod = listing.updated_at
        ? toW3CDate(listing.updated_at)
        : listing.created_at
        ? toW3CDate(listing.created_at)
        : today;
      const path = buildListingPath(listing);
      return `
  <url>
    <loc>${escapeXml(SITE_URL + path)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    }).join("");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${staticUrls}
${localizedUrls}
${listingUrls}
</urlset>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (err) {
    console.error("Sitemap error:", err);
    return new Response("Internal Server Error", { status: 500 });
  }
});
