import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const BASE_URL = 'https://www.naturalhairmarket.com';

interface StaticPage {
  path: string;
  title: string;
  description: string;
  enPath?: string;
  enTitle?: string;
  enDescription?: string;
}

const STATIC_PAGES: StaticPage[] = [
  {
    path: '/',
    title: 'Achat & Vente de Cheveux Naturels | Natural Hair Market',
    description: "La 1ère marketplace pour acheter et vendre des cheveux naturels humains en Europe. Trouvez des extensions de haute qualité au meilleur prix.",
    enPath: '/en',
    enTitle: 'Buy & Sell Natural Human Hair in Europe | Natural Hair Market',
    enDescription: 'Buy natural human hair from verified European sellers, or sell your own hair safely. Secure Stripe payments, tracked shipping across Europe.',
  },
  {
    path: '/marketplace',
    title: 'Marketplace Cheveux Naturels | Natural Hair Market',
    description: "Parcourez des centaines d'annonces de cheveux naturels humains à vendre en Europe : blonds, bruns, châtains. Achat sécurisé.",
    enPath: '/en/marketplace',
    enTitle: 'Natural Hair for Sale in Europe | Natural Hair Market',
    enDescription: 'Browse hundreds of natural human hair listings in Europe: blonde, brown, dark. Virgin, colored or treated hair from 15 cm. Secure payment.',
  },
  {
    path: '/vendre-mes-cheveux',
    title: 'Vendre mes Cheveux Naturels | Natural Hair Market',
    description: 'Vendez vos cheveux naturels en toute sécurité. Estimez le prix de vos cheveux et publiez votre annonce gratuitement. Longueur minimale 15 cm.',
    enPath: '/en/sell-your-hair',
    enTitle: 'Sell Your Natural Hair | Natural Hair Market',
    enDescription: "Sell your natural hair safely and get paid securely. Estimate your hair's value and list it for free. Minimum length 15 cm.",
  },
  {
    path: '/sell-my-hair',
    title: 'Vendre mes Cheveux Naturels | Natural Hair Market',
    description: 'Vendez vos cheveux naturels en toute sécurité. Estimez le prix de vos cheveux et publiez votre annonce gratuitement. Longueur minimale 15 cm.',
  },
  {
    path: '/achat-cheveux-naturels-europeens',
    title: 'Achats cheveux naturels européens | Natural Hair Market',
    description: 'Achetez des cheveux naturels humains européens directement auprès de vendeurs vérifiés. Cheveux vierges, colorés, lisses ou bouclés. Paiement sécurisé.',
    enPath: '/en/buy-european-hair',
    enTitle: 'Buy European Natural Hair | Natural Hair Market',
    enDescription: 'Buy European natural human hair directly from verified sellers. Virgin, colored, straight or curly hair. Secure payment, tracked delivery across Europe.',
  },
  {
    path: '/faq',
    title: 'FAQ – Questions fréquentes | Natural Hair Market',
    description: "Toutes les réponses à vos questions sur l'achat et la vente de cheveux naturels sur Natural Hair Market.",
  },
  {
    path: '/about',
    title: 'À propos | Natural Hair Market',
    description: 'Découvrez Natural Hair Market, la première marketplace française dédiée à l\'achat et la vente de cheveux naturels humains en Europe.',
  },
  {
    path: '/guide-coupe-conservation',
    title: 'Guide Coupe & Conservation des Cheveux | Natural Hair Market',
    description: 'Comment couper et conserver vos cheveux pour les vendre au meilleur prix. Conseils pratiques pour les vendeurs de cheveux naturels.',
  },
  {
    path: '/safety',
    title: 'Qualité & Sécurité | Natural Hair Market',
    description: 'Comment Natural Hair Market garantit la qualité et la sécurité des transactions de cheveux naturels.',
  },
  {
    path: '/seller-rules',
    title: 'Règles vendeurs | Natural Hair Market',
    description: 'Règles et conseils pour vendre des cheveux naturels sur Natural Hair Market.',
  },
  {
    path: '/buyer-rules',
    title: 'Règles acheteurs | Natural Hair Market',
    description: 'Règles et conseils pour acheter des cheveux naturels sur Natural Hair Market.',
  },
  {
    path: '/partenaires',
    title: 'Nos Partenaires | Natural Hair Market',
    description: 'Découvrez les partenaires de Natural Hair Market : salons certifiés et prestataires de services.',
  },
  {
    path: '/privacy',
    title: 'Politique de confidentialité | Natural Hair Market',
    description: 'Politique de confidentialité et protection des données personnelles de Natural Hair Market.',
  },
  {
    path: '/politique-cookies',
    title: 'Politique de gestion des cookies | Natural Hair Market',
    description: 'Politique de gestion des cookies et consentement RGPD sur Natural Hair Market : finalités, fournisseurs et durées de conservation.',
  },
  {
    path: '/terms',
    title: "Conditions d'utilisation | Natural Hair Market",
    description: "Conditions générales d'utilisation de la marketplace Natural Hair Market.",
  },
  {
    path: '/mentions-legales',
    title: "Conditions d'utilisation | Natural Hair Market",
    description: "Conditions générales d'utilisation de la marketplace Natural Hair Market.",
  },
  {
    path: '/sales',
    title: 'Conditions générales de vente | Natural Hair Market',
    description: 'Conditions générales de vente applicables aux transactions sur Natural Hair Market.',
  },
  {
    path: '/refund',
    title: 'Politique de remboursement | Natural Hair Market',
    description: 'Notre politique de remboursement et de protection des acheteurs sur Natural Hair Market.',
  },
];

// Contenu de la coquille statique (indexé par les moteurs) pour les pages anglaises
const EN_SHELL_MAIN = `<main>
          <h1>Buy &amp; sell <span>natural hair</span> across Europe</h1>
          <p class="lead">
            Are you an individual or a salon? Sell your natural hair at the best price.
            Are you a wig maker, extensions professional or individual? Find high-quality hair direct from verified sellers.
          </p>
          <a class="cta" href="/en/marketplace">Browse listings</a>
          <a class="cta-outline" href="/en/sell-your-hair">Sell your hair</a>

          <div class="features">
            <div class="feature">
              <h2>Secure purchase</h2>
              <p>Protected payment, guaranteed refund if something goes wrong. Buy with confidence.</p>
            </div>
            <div class="feature">
              <h2>100% natural hair</h2>
              <p>Every listing is reviewed by our team. Untreated human hair, all lengths from 15 cm.</p>
            </div>
            <div class="feature">
              <h2>Individual sellers &amp; salons</h2>
              <p>Individuals, certified salons and extension professionals — one place to find exactly what you need.</p>
            </div>
            <div class="feature">
              <h2>Delivery across Europe</h2>
              <p>Tracked shipping with every order, signature required on delivery.</p>
            </div>
          </div>
        </main>`;

const EN_SHELL_FOOTER = `<footer>
          <a href="/en/marketplace">Marketplace</a>
          <a href="/en/sell-your-hair">Sell your hair</a>
          <a href="/en/buy-european-hair">Buy European hair</a>
          <a href="/faq">FAQ</a>
          <a href="/about">About</a>
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
        </footer>`;

function hreflangLinks(frPath: string, enPath: string): string {
  return `\n    <link rel="alternate" hreflang="fr" href="${BASE_URL}${frPath}" />\n    <link rel="alternate" hreflang="en" href="${BASE_URL}${enPath}" />\n    <link rel="alternate" hreflang="x-default" href="${BASE_URL}${frPath}" />`;
}

function prerenderRoutesPlugin(): Plugin {
  return {
    name: 'prerender-routes',
    apply: 'build',
    closeBundle() {
      const distDir = join(process.cwd(), 'dist');
      let baseHtml: string;
      try {
        baseHtml = readFileSync(join(distDir, 'index.html'), 'utf-8');
      } catch {
        console.warn('prerender-routes: dist/index.html not found, skipping.');
        return;
      }

      let rendered = 0;

      for (const page of STATIC_PAGES) {
        const segments = page.path.split('/').filter(Boolean);
        const dir = join(distDir, ...segments);
        mkdirSync(dir, { recursive: true });

        const escapedTitle = page.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const escapedDesc = page.description.replace(/"/g, '&quot;');

        let html = baseHtml
          .replace(/<title>[^<]*<\/title>/, `<title>${escapedTitle}</title>`)
          .replace(/(<meta id="meta-description"[^>]*content=")[^"]*(")/,  `$1${escapedDesc}$2`)
          .replace(/(<meta id="og-title"[^>]*content=")[^"]*(")/,  `$1${escapedTitle}$2`)
          .replace(/(<meta id="og-description"[^>]*content=")[^"]*(")/,  `$1${escapedDesc}$2`)
          .replace(/(<meta id="og-url"[^>]*content=")[^"]*(")/,  `$1${BASE_URL}${page.path}$2`)
          .replace(/(<link[^>]*id="canonical-url"[^>]*href=")[^"]*(")/,  `$1${BASE_URL}${page.path}$2`)
          .replace(/(<link[^>]*href=")[^"]*("[^>]*id="canonical-url")/,  `$1${BASE_URL}${page.path}$2`);

        if (page.enPath && page.enTitle && page.enDescription) {
          html = html.replace(/(<link[^>]*id="canonical-url"[^>]*>)/, `$1${hreflangLinks(page.path, page.enPath)}`);
        }

        writeFileSync(join(dir, 'index.html'), html);
        rendered++;

        // Version anglaise (pages d'acquisition clés uniquement)
        if (page.enPath && page.enTitle && page.enDescription) {
          const enSegments = page.enPath.split('/').filter(Boolean);
          const enDir = join(distDir, ...enSegments);
          mkdirSync(enDir, { recursive: true });

          const enEscapedTitle = page.enTitle.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const enEscapedDesc = page.enDescription.replace(/"/g, '&quot;');

          let enHtml = baseHtml
            .replace(/<html lang="fr">/, '<html lang="en">')
            .replace(/<title>[^<]*<\/title>/, `<title>${enEscapedTitle}</title>`)
            .replace(/(<meta id="meta-description"[^>]*content=")[^"]*(")/,  `$1${enEscapedDesc}$2`)
            .replace(/(<meta id="og-title"[^>]*content=")[^"]*(")/,  `$1${enEscapedTitle}$2`)
            .replace(/(<meta id="og-description"[^>]*content=")[^"]*(")/,  `$1${enEscapedDesc}$2`)
            .replace(/(<meta id="og-url"[^>]*content=")[^"]*(")/,  `$1${BASE_URL}${page.enPath}$2`)
            .replace(/<meta property="og:locale" content="fr_FR" \/>/, '<meta property="og:locale" content="en_US" />')
            .replace(/(<link[^>]*id="canonical-url"[^>]*href=")[^"]*(")/,  `$1${BASE_URL}${page.enPath}$2`)
            .replace(/(<link[^>]*href=")[^"]*("[^>]*id="canonical-url")/,  `$1${BASE_URL}${page.enPath}$2`)
            .replace(/(<link[^>]*id="canonical-url"[^>]*>)/, `$1${hreflangLinks(page.path, page.enPath)}`)
            .replace(/<main>[\s\S]*?<\/main>/, EN_SHELL_MAIN)
            .replace(/<footer>[\s\S]*?<\/footer>/, EN_SHELL_FOOTER);

          writeFileSync(join(enDir, 'index.html'), enHtml);
          rendered++;
        }
      }

      console.log(`\n✓ Pre-rendered ${rendered} static routes for SEO (FR + EN)\n`);
    },
  };
}

export default defineConfig({
  plugins: [react(), prerenderRoutesPlugin()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  server: {
    host: true,
    port: 5173,
    historyApiFallback: true,
  },
});
