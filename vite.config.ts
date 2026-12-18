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
  itPath?: string;
  itTitle?: string;
  itDescription?: string;
  esPath?: string;
  esTitle?: string;
  esDescription?: string;
}

const STATIC_PAGES: StaticPage[] = [
  {
    path: '/',
    title: 'Achat & Vente de Cheveux Naturels | Natural Hair Market',
    description: "La 1ère marketplace pour acheter et vendre des cheveux naturels humains en Europe. Trouvez des extensions de haute qualité au meilleur prix.",
    enPath: '/en',
    enTitle: 'Buy & Sell Natural Human Hair in Europe | Natural Hair Market',
    enDescription: 'Buy natural human hair from verified European sellers, or sell your own hair safely. Secure Stripe payments, tracked shipping across Europe.',
    itPath: '/it',
    itTitle: 'Compra e Vendi Capelli Naturali in Europa | Natural Hair Market',
    itDescription: 'Compra capelli umani naturali da venditori europei verificati, o vendi i tuoi capelli in sicurezza. Pagamenti Stripe sicuri, spedizioni tracciate in tutta Europa.',
    esPath: '/es',
    esTitle: 'Compra y Vende Cabello Natural en Europa | Natural Hair Market',
    esDescription: 'Compra cabello humano natural a vendedores europeos verificados, o vende tu propio cabello con seguridad. Pagos Stripe seguros, envíos con seguimiento en toda Europa.',
  },
  {
    path: '/marketplace',
    title: 'Marketplace Cheveux Naturels | Natural Hair Market',
    description: "Parcourez des centaines d'annonces de cheveux naturels humains à vendre en Europe : blonds, bruns, châtains. Achat sécurisé.",
    enPath: '/en/marketplace',
    enTitle: 'Natural Hair for Sale in Europe | Natural Hair Market',
    enDescription: 'Browse hundreds of natural human hair listings in Europe: blonde, brown, dark. Virgin, colored or treated hair from 15 cm. Secure payment.',
    itPath: '/it/marketplace',
    itTitle: 'Capelli Naturali in Vendita in Europa | Natural Hair Market',
    itDescription: 'Sfoglia centinaia di annunci di capelli umani naturali in vendita in Europa: biondi, castani, bruni. Capelli vergini, tinti o trattati da 15 cm. Pagamento sicuro.',
    esPath: '/es/marketplace',
    esTitle: 'Cabello Natural en Venta en Europa | Natural Hair Market',
    esDescription: 'Explora cientos de anuncios de cabello humano natural en venta en Europa: rubio, castaño, moreno. Cabello virgen, teñido o tratado desde 15 cm. Pago seguro.',
  },
  {
    path: '/vendre-mes-cheveux',
    title: 'Vendre mes Cheveux Naturels | Natural Hair Market',
    description: 'Vendez vos cheveux naturels en toute sécurité. Estimez le prix de vos cheveux et publiez votre annonce gratuitement. Longueur minimale 15 cm.',
    enPath: '/en/sell-your-hair',
    enTitle: 'Sell Your Natural Hair | Natural Hair Market',
    enDescription: "Sell your natural hair safely and get paid securely. Estimate your hair's value and list it for free. Minimum length 15 cm.",
    itPath: '/it/vendi-i-tuoi-capelli',
    itTitle: 'Vendi i Tuoi Capelli Naturali | Natural Hair Market',
    itDescription: 'Vendi i tuoi capelli naturali in sicurezza e ricevi il pagamento in modo protetto. Stima il valore dei tuoi capelli e pubblichi l\'annuncio gratis. Lunghezza minima 15 cm.',
    esPath: '/es/vende-tu-cabello',
    esTitle: 'Vende tu Cabello Natural | Natural Hair Market',
    esDescription: 'Vende tu cabello natural con seguridad y recibe el pago de forma protegida. Calcula el valor de tu cabello y publica tu anuncio gratis. Longitud mínima 15 cm.',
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
    itPath: '/it/compra-capelli-europei',
    itTitle: 'Compra Capelli Naturali Europei | Natural Hair Market',
    itDescription: 'Acquista capelli umani naturali europei direttamente da venditori verificati. Capelli vergini, tinti, lisci o ricci. Pagamento sicuro, consegna tracciata in tutta Europa.',
    esPath: '/es/compra-cabello-europeo',
    esTitle: 'Compra Cabello Natural Europeo | Natural Hair Market',
    esDescription: 'Compra cabello humano natural europeo directamente a vendedores verificados. Cabello virgen, teñido, liso o rizado. Pago seguro, entrega con seguimiento en toda Europa.',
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

const IT_SHELL_MAIN = `<main>
          <h1>Compra e vendi <span>capelli naturali</span> in tutta Europa</h1>
          <p class="lead">
            Sei un privato o un salone? Vendi i tuoi capelli naturali al miglior prezzo.
            Sei un parrucchiere, un professionista delle extension o un privato? Trova capelli di alta qualità direttamente dai venditori verificati.
          </p>
          <a class="cta" href="/it/marketplace">Sfoglia gli annunci</a>
          <a class="cta-outline" href="/it/vendi-i-tuoi-capelli">Vendi i tuoi capelli</a>

          <div class="features">
            <div class="feature">
              <h2>Acquisto sicuro</h2>
              <p>Pagamento protetto, rimborso garantito in caso di problemi. Compra con fiducia.</p>
            </div>
            <div class="feature">
              <h2>Capelli 100% naturali</h2>
              <p>Ogni annuncio è verificato dal nostro team. Capelli umani non trattati, da 15 cm.</p>
            </div>
            <div class="feature">
              <h2>Venditori privati e saloni</h2>
              <p>Privati, saloni certificati e professionisti delle extension — un unico posto per trovare ciò che cerchi.</p>
            </div>
            <div class="feature">
              <h2>Consegna in tutta Europa</h2>
              <p>Spedizione tracciata per ogni ordine, firma obbligatoria alla consegna.</p>
            </div>
          </div>
        </main>`;

const IT_SHELL_FOOTER = `<footer>
          <a href="/it/marketplace">Marketplace</a>
          <a href="/it/vendi-i-tuoi-capelli">Vendi i tuoi capelli</a>
          <a href="/it/compra-capelli-europei">Compra capelli europei</a>
          <a href="/faq">FAQ</a>
          <a href="/about">Chi siamo</a>
          <a href="/terms">Termini</a>
          <a href="/privacy">Privacy</a>
        </footer>`;

const ES_SHELL_MAIN = `<main>
          <h1>Compra y vende <span>cabello natural</span> en toda Europa</h1>
          <p class="lead">
            ¿Eres un particular o un salón? Vende tu cabello natural al mejor precio.
            ¿Eres fabricante de pelucas, profesional de extensiones o particular? Encuentra cabello de alta calidad directamente de vendedores verificados.
          </p>
          <a class="cta" href="/es/marketplace">Explorar anuncios</a>
          <a class="cta-outline" href="/es/vende-tu-cabello">Vende tu cabello</a>

          <div class="features">
            <div class="feature">
              <h2>Compra segura</h2>
              <p>Pago protegido, reembolso garantizado si algo sale mal. Compra con confianza.</p>
            </div>
            <div class="feature">
              <h2>Cabello 100% natural</h2>
              <p>Cada anuncio es verificado por nuestro equipo. Cabello humano sin tratar, desde 15 cm.</p>
            </div>
            <div class="feature">
              <h2>Particulares y salones</h2>
              <p>Particulares, salones certificados y profesionales de las extensiones — un solo lugar para encontrar exactamente lo que buscas.</p>
            </div>
            <div class="feature">
              <h2>Entrega en toda Europa</h2>
              <p>Envío con seguimiento en cada pedido, firma obligatoria en la entrega.</p>
            </div>
          </div>
        </main>`;

const ES_SHELL_FOOTER = `<footer>
          <a href="/es/marketplace">Marketplace</a>
          <a href="/es/vende-tu-cabello">Vende tu cabello</a>
          <a href="/es/compra-cabello-europeo">Compra cabello europeo</a>
          <a href="/faq">FAQ</a>
          <a href="/about">Quiénes somos</a>
          <a href="/terms">Términos</a>
          <a href="/privacy">Privacidad</a>
        </footer>`;

function hreflangLinks(frPath: string, paths: { en?: string; it?: string; es?: string }): string {
  let links = `\n    <link rel="alternate" hreflang="fr" href="${BASE_URL}${frPath}" />`;
  if (paths.en) links += `\n    <link rel="alternate" hreflang="en" href="${BASE_URL}${paths.en}" />`;
  if (paths.it) links += `\n    <link rel="alternate" hreflang="it" href="${BASE_URL}${paths.it}" />`;
  if (paths.es) links += `\n    <link rel="alternate" hreflang="es" href="${BASE_URL}${paths.es}" />`;
  links += `\n    <link rel="alternate" hreflang="x-default" href="${BASE_URL}${frPath}" />`;
  return links;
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

        const hasAlternates = page.enPath || page.itPath || page.esPath;

        if (hasAlternates) {
          html = html.replace(/(<link[^>]*id="canonical-url"[^>]*>)/, `$1${hreflangLinks(page.path, { en: page.enPath, it: page.itPath, es: page.esPath })}`);
        }

        writeFileSync(join(dir, 'index.html'), html);
        rendered++;

        const localizedVersions = [
          {
            path: page.enPath,
            title: page.enTitle,
            description: page.enDescription,
            lang: 'en',
            locale: 'en_US',
            shellMain: EN_SHELL_MAIN,
            shellFooter: EN_SHELL_FOOTER,
          },
          {
            path: page.itPath,
            title: page.itTitle,
            description: page.itDescription,
            lang: 'it',
            locale: 'it_IT',
            shellMain: IT_SHELL_MAIN,
            shellFooter: IT_SHELL_FOOTER,
          },
          {
            path: page.esPath,
            title: page.esTitle,
            description: page.esDescription,
            lang: 'es',
            locale: 'es_ES',
            shellMain: ES_SHELL_MAIN,
            shellFooter: ES_SHELL_FOOTER,
          },
        ];

        // Versions anglaise, italienne et espagnole (pages d'acquisition clés uniquement)
        for (const lv of localizedVersions) {
          if (!lv.path || !lv.title || !lv.description) continue;

          const segments = lv.path.split('/').filter(Boolean);
          const lvDir = join(distDir, ...segments);
          mkdirSync(lvDir, { recursive: true });

          const escapedTitle = lv.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const escapedDesc = lv.description.replace(/"/g, '&quot;');

          let lvHtml = baseHtml
            .replace(/<html lang="fr">/, `<html lang="${lv.lang}">`)
            .replace(/<title>[^<]*<\/title>/, `<title>${escapedTitle}</title>`)
            .replace(/(<meta id="meta-description"[^>]*content=")[^"]*(")/,  `$1${escapedDesc}$2`)
            .replace(/(<meta id="og-title"[^>]*content=")[^"]*(")/,  `$1${escapedTitle}$2`)
            .replace(/(<meta id="og-description"[^>]*content=")[^"]*(")/,  `$1${escapedDesc}$2`)
            .replace(/(<meta id="og-url"[^>]*content=")[^"]*(")/,  `$1${BASE_URL}${lv.path}$2`)
            .replace(/<meta property="og:locale" content="fr_FR" \/>/, `<meta property="og:locale" content="${lv.locale}" />`)
            .replace(/(<link[^>]*id="canonical-url"[^>]*href=")[^"]*(")/,  `$1${BASE_URL}${lv.path}$2`)
            .replace(/(<link[^>]*href=")[^"]*("[^>]*id="canonical-url")/,  `$1${BASE_URL}${lv.path}$2`)
            .replace(/(<link[^>]*id="canonical-url"[^>]*>)/, `$1${hreflangLinks(page.path, { en: page.enPath, it: page.itPath, es: page.esPath })}`)
            .replace(/<main>[\s\S]*?<\/main>/, lv.shellMain)
            .replace(/<footer>[\s\S]*?<\/footer>/, lv.shellFooter);

          writeFileSync(join(lvDir, 'index.html'), lvHtml);
          rendered++;
        }
      }

      console.log(`\n✓ Pre-rendered ${rendered} static routes for SEO (FR + EN + IT + ES)\n`);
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
