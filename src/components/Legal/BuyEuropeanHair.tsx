import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Star,
  ArrowRight,
  CheckCircle,
  Globe,
  Users,
  Truck,
  Award,
  ChevronDown,
  ChevronUp,
  Search,
  Lock,
  Heart,
  Scissors,
  MapPin,
  Package,
  CreditCard,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface BuyEuropeanHairProps {
  onGoToMarketplace: () => void;
  onSignUp: () => void;
}

const FAQS_FR = [
  {
    q: 'Les cheveux sont-ils vraiment naturels ?',
    a: "Oui. Chaque annonce précise l'état exact des cheveux : vierges (jamais colorés), colorés ou traités. Les vendeurs sont tenus de décrire fidèlement leur lot et de fournir des photos conformes. Notre équipe modère chaque annonce avant publication. Tout écart signalé dans les 72 heures suivant la réception déclenche une procédure de remboursement.",
  },
  {
    q: 'Puis-je retourner ma commande ?',
    a: "Si les cheveux reçus ne correspondent pas à la description (couleur, longueur, état), ouvrez un litige dans les 72 heures après réception. Notre équipe examine les photos et échanges, puis peut ordonner un remboursement intégral. La traçabilité complète des transactions facilite la résolution rapide de chaque litige.",
  },
  {
    q: 'Quels types de cheveux européens trouve-t-on ?',
    a: "La marketplace propose des cheveux lisses, ondulés, bouclés et crépus. Les teintes naturelles vont du blond platine au châtain foncé, en passant par le roux et le gris argenté. Les longueurs disponibles s'étendent de 30 cm à plus de 80 cm. Tous les lots proviennent de vendeurs identifiés, basés en France ou en Europe.",
  },
  {
    q: 'Comment sont fixés les prix ?',
    a: "Chaque vendeur fixe librement son prix. Il n'y a ni prix imposé, ni intermédiaire. Ce modèle direct permet des prix compétitifs pour l'acheteur et une rémunération juste pour le vendeur. Les prix varient selon la longueur, la texture, la couleur et l'état des cheveux. Comparez plusieurs annonces pour trouver le meilleur rapport qualité-prix.",
  },
];

const FAQS_EN = [
  {
    q: 'Is the hair really natural?',
    a: "Yes. Each listing specifies the exact condition of the hair: virgin (never colored), colored or treated. Sellers are required to faithfully describe their lot and provide accurate photos. Our team moderates each listing before publication. Any discrepancy reported within 72 hours of receipt triggers a refund procedure.",
  },
  {
    q: 'Can I return my order?',
    a: "If the received hair does not match the description (color, length, condition), open a dispute within 72 hours of receipt. Our team examines the photos and exchanges, then may order a full refund. Complete transaction traceability facilitates the rapid resolution of each dispute.",
  },
  {
    q: 'What types of European hair are available?',
    a: "The marketplace offers straight, wavy, curly and kinky hair. Natural shades range from platinum blonde to dark brown, including red and silver gray. Available lengths range from 30 cm to over 80 cm. All lots come from identified sellers based in France or Europe.",
  },
  {
    q: 'How are prices set?',
    a: "Each seller freely sets their price. There is no imposed price and no intermediary. This direct model allows competitive prices for the buyer and fair compensation for the seller. Prices vary depending on length, texture, color and hair condition. Compare multiple listings to find the best value for money.",
  },
];

const FAQS_IT = [
  {
    q: 'I capelli sono davvero naturali?',
    a: "Sì. Ogni annuncio specifica la condizione esatta dei capelli: vergini (mai colorati), colorati o trattati. I venditori sono tenuti a descrivere fedelmente il proprio lotto e a fornire foto conformi. Il nostro team modera ogni annuncio prima della pubblicazione. Qualsiasi discrepanza segnalata entro 72 ore dal ricevimento attiva una procedura di rimborso.",
  },
  {
    q: 'Posso restituire il mio ordine?',
    a: "Se i capelli ricevuti non corrispondono alla descrizione (colore, lunghezza, condizione), apri una contestazione entro 72 ore dal ricevimento. Il nostro team esamina le foto e i messaggi scambiati, quindi può disporre un rimborso completo. La tracciabilità completa delle transazioni facilita la rapida risoluzione di ogni contestazione.",
  },
  {
    q: 'Quali tipi di capelli europei si trovano?',
    a: "Il marketplace offre capelli lisci, ondulati, ricci e crespi. Le tonalità naturali vanno dal biondo platino al castano scuro, passando per il rosso e il grigio argento. Le lunghezze disponibili vanno da 30 cm a oltre 80 cm. Tutti i lotti provengono da venditori identificati, con sede in Francia o in Europa.",
  },
  {
    q: 'Come vengono fissati i prezzi?',
    a: "Ogni venditore fissa liberamente il proprio prezzo. Non ci sono prezzi imposti né intermediari. Questo modello diretto consente prezzi competitivi per l'acquirente e un compenso equo per il venditore. I prezzi variano in base a lunghezza, texture, colore e condizione dei capelli. Confronta più annunci per trovare il miglior rapporto qualità-prezzo.",
  },
];

const GUARANTEES_FR = [
  {
    icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
    bg: 'bg-emerald-50 border-emerald-100',
    title: 'Paiement sécurisé',
    desc: "Chaque transaction est protégée par Stripe. Les fonds sont conservés jusqu'à confirmation de réception conforme.",
  },
  {
    icon: <CheckCircle className="w-6 h-6 text-blue-600" />,
    bg: 'bg-blue-50 border-blue-100',
    title: 'Traçabilité garantie',
    desc: 'Chaque lot est associé à un vendeur identifié. Origine européenne, sourcing direct particulier à particulier, professionnel à professionnel, particulier à professionnel et professionnel à particulier.',
  },
  {
    icon: <Award className="w-6 h-6 text-amber-500" />,
    bg: 'bg-amber-50 border-amber-100',
    title: 'Modération des annonces',
    desc: "Notre équipe valide chaque annonce pour s'assurer que les descriptions et photos sont conformes à la réalité.",
  },
  {
    icon: <Lock className="w-6 h-6 text-teal-600" />,
    bg: 'bg-teal-50 border-teal-100',
    title: 'Programme acheteur',
    desc: 'En cas de non-conformité, ouvrez un litige. Remboursement intégral si les cheveux ne correspondent pas.',
  },
];

const GUARANTEES_EN = [
  {
    icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
    bg: 'bg-emerald-50 border-emerald-100',
    title: 'Secure Payment',
    desc: "Each transaction is protected by Stripe. Funds are held until confirmation of compliant receipt.",
  },
  {
    icon: <CheckCircle className="w-6 h-6 text-blue-600" />,
    bg: 'bg-blue-50 border-blue-100',
    title: 'Guaranteed Traceability',
    desc: 'Each lot is associated with an identified seller. European origin, direct sourcing from individual to individual, professional to professional, individual to professional and professional to individual.',
  },
  {
    icon: <Award className="w-6 h-6 text-amber-500" />,
    bg: 'bg-amber-50 border-amber-100',
    title: 'Listing Moderation',
    desc: "Our team validates each listing to ensure that descriptions and photos match reality.",
  },
  {
    icon: <Lock className="w-6 h-6 text-teal-600" />,
    bg: 'bg-teal-50 border-teal-100',
    title: 'Buyer Protection Program',
    desc: 'In case of non-compliance, open a dispute. Full refund if the hair does not match.',
  },
];

const GUARANTEES_IT = [
  {
    icon: <ShieldCheck className="w-6 h-6 text-emerald-600" />,
    bg: 'bg-emerald-50 border-emerald-100',
    title: 'Pagamento sicuro',
    desc: "Ogni transazione è protetta da Stripe. I fondi vengono trattenuti fino alla conferma della ricezione conforme.",
  },
  {
    icon: <CheckCircle className="w-6 h-6 text-blue-600" />,
    bg: 'bg-blue-50 border-blue-100',
    title: 'Tracciabilità garantita',
    desc: 'Ogni lotto è associato a un venditore identificato. Origine europea, approvvigionamento diretto da privato a privato, da professionista a professionista, da privato a professionista e da professionista a privato.',
  },
  {
    icon: <Award className="w-6 h-6 text-amber-500" />,
    bg: 'bg-amber-50 border-amber-100',
    title: 'Moderazione degli annunci',
    desc: 'Il nostro team convalida ogni annuncio per assicurarsi che descrizioni e foto corrispondano alla realtà.',
  },
  {
    icon: <Lock className="w-6 h-6 text-teal-600" />,
    bg: 'bg-teal-50 border-teal-100',
    title: 'Programma acquirenti',
    desc: 'In caso di non conformità, apri una contestazione. Rimborso completo se i capelli non corrispondono.',
  },
];

export function BuyEuropeanHair({ onGoToMarketplace, onSignUp }: BuyEuropeanHairProps) {
  const { language } = useLanguage();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const FAQS = language === 'fr' ? FAQS_FR : language === 'it' ? FAQS_IT : FAQS_EN;
  const GUARANTEES = language === 'fr' ? GUARANTEES_FR : language === 'it' ? GUARANTEES_IT : GUARANTEES_EN;

  useEffect(() => {
    const prevTitle = document.title;
    const metaDesc = document.getElementById('meta-description') as HTMLMetaElement | null;
    const prevDesc = metaDesc?.content ?? '';
    document.title = language === 'fr'
      ? 'Achats cheveux naturels européens | Natural Hair Market'
      : language === 'it'
      ? 'Compra capelli naturali europei | Natural Hair Market'
      : 'Buy European Natural Hair | Natural Hair Market';
    if (metaDesc) {
      metaDesc.content = language === 'fr'
        ? 'Achetez des cheveux naturels humains européens directement auprès de vendeurs vérifiés. Cheveux vierges, colorés, lisses ou bouclés. Paiement sécurisé, livraison Colissimo ou Mondial Relay.'
        : language === 'it'
        ? 'Acquista capelli naturali umani europei direttamente da venditori verificati. Capelli vergini, tinti, lisci o ricci. Pagamento sicuro, spedizione in tutta Europa.'
        : 'Buy European natural human hair directly from verified sellers. Virgin, colored, straight or curly hair. Secure payment, Colissimo or Mondial Relay shipping.';
    }
    return () => {
      document.title = prevTitle;
      if (metaDesc) metaDesc.content = prevDesc;
    };
  }, [language]);

  const steps = language === 'fr'
    ? [
        {
          num: 1,
          color: 'bg-emerald-600',
          icon: <Search className="w-5 h-5 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          title: 'Parcourez les annonces',
          body: "Filtrez par texture, longueur, couleur et état (vierge, coloré, traité). Consultez les photos, la description et le profil du vendeur. Ajoutez vos favoris pour comparer.",
        },
        {
          num: 2,
          color: 'bg-blue-600',
          icon: <Heart className="w-5 h-5 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
          title: 'Contactez le service client',
          body: "Posez vos questions directement par e-mail. Posez vos questions si besoin. Le service client peut vous répondre avant que vous ne passiez commande.",
        },
        {
          num: 3,
          color: 'bg-amber-500',
          icon: <CreditCard className="w-5 h-5 text-amber-500" />,
          bg: 'bg-amber-50 border-amber-100',
          title: 'Paiement sécurisé',
          body: "Payez en ligne via Stripe. Les fonds sont retenus jusqu'à confirmation de réception conforme. Aucun paiement direct au vendeur. Votre argent est protégé.",
        },
        {
          num: 4,
          color: 'bg-teal-600',
          icon: <Package className="w-5 h-5 text-teal-600" />,
          bg: 'bg-teal-50 border-teal-100',
          title: 'Livraison & confirmation',
          body: "Le vendeur expédie par Colissimo ou Mondial Relay avec signature obligatoire. Vérifiez la conformité à réception. Confirmez pour libérer le paiement. En cas de problème, ouvrez un litige sous 72 h.",
        },
      ]
    : language === 'it'
    ? [
        {
          num: 1,
          color: 'bg-emerald-600',
          icon: <Search className="w-5 h-5 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          title: 'Sfoglia gli annunci',
          body: "Filtra per texture, lunghezza, colore e condizione (vergine, tinto, trattato). Consulta le foto, la descrizione e il profilo del venditore. Aggiungi i preferiti per confrontare.",
        },
        {
          num: 2,
          color: 'bg-blue-600',
          icon: <Heart className="w-5 h-5 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
          title: 'Contatta il servizio clienti',
          body: "Fai le tue domande direttamente via e-mail. Fai domande se necessario. Il servizio clienti può risponderti prima di effettuare l'ordine.",
        },
        {
          num: 3,
          color: 'bg-amber-500',
          icon: <CreditCard className="w-5 h-5 text-amber-500" />,
          bg: 'bg-amber-50 border-amber-100',
          title: 'Pagamento sicuro',
          body: "Paga online tramite Stripe. I fondi vengono trattenuti fino alla conferma della ricezione conforme. Nessun pagamento diretto al venditore. Il tuo denaro è protetto.",
        },
        {
          num: 4,
          color: 'bg-teal-600',
          icon: <Package className="w-5 h-5 text-teal-600" />,
          bg: 'bg-teal-50 border-teal-100',
          title: 'Consegna e conferma',
          body: "Il venditore spedisce tramite Colissimo o Mondial Relay con firma obbligatoria. Verifica la conformità al ricevimento. Conferma per liberare il pagamento. In caso di problema, apri una contestazione entro 72 ore.",
        },
      ]
    : [
        {
          num: 1,
          color: 'bg-emerald-600',
          icon: <Search className="w-5 h-5 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          title: 'Browse listings',
          body: "Filter by texture, length, color and condition (virgin, colored, treated). Review the photos, description and seller profile. Add favorites to compare.",
        },
        {
          num: 2,
          color: 'bg-blue-600',
          icon: <Heart className="w-5 h-5 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
          title: 'Contact customer service',
          body: "Ask your questions directly by email. Ask questions if needed. Customer service can answer you before you place your order.",
        },
        {
          num: 3,
          color: 'bg-amber-500',
          icon: <CreditCard className="w-5 h-5 text-amber-500" />,
          bg: 'bg-amber-50 border-amber-100',
          title: 'Secure payment',
          body: "Pay online via Stripe. Funds are held until confirmation of compliant receipt. No direct payment to the seller. Your money is protected.",
        },
        {
          num: 4,
          color: 'bg-teal-600',
          icon: <Package className="w-5 h-5 text-teal-600" />,
          bg: 'bg-teal-50 border-teal-100',
          title: 'Delivery & confirmation',
          body: "The seller ships via Colissimo or Mondial Relay with mandatory signature. Check compliance upon receipt. Confirm to release payment. In case of a problem, open a dispute within 72 hours.",
        },
      ];

  const whyItems = language === 'fr'
    ? [
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Prix directs entre particuliers — sans intermédiaire' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Cheveux bruts non traités — cuticule intacte' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Choix unique en Europe — centaines d\'annonces' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Transparence totale — origine certifiée, photos réelles' },
      ]
    : language === 'it'
    ? [
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Prezzi diretti tra privati — senza intermediari' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Capelli grezzi non trattati — cuticola intatta' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Selezione unica in Europa — centinaia di annunci' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Trasparenza totale — origine certificata, foto reali' },
      ]
    : [
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Direct prices between individuals — no intermediary' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Raw untreated hair — intact cuticle' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Unique selection in Europe — hundreds of listings' },
        { icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, text: 'Total transparency — certified origin, real photos' },
      ];

  const buyerProfiles = language === 'fr'
    ? [
        {
          icon: <Scissors className="w-7 h-7 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          title: 'Perruquiers & ateliers',
          desc: 'Approvisionnez vos créations avec des cheveux vierges européens. Stocks disponibles en permanence, tous longueurs.',
        },
        {
          icon: <Users className="w-7 h-7 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
          title: 'Salons & extensions',
          desc: 'Achetez des mèches conformes à vos exigences. Traçabilité totale, origine certifiée, livraison sécurisée.',
        },
        {
          icon: <Heart className="w-7 h-7 text-rose-500" />,
          bg: 'bg-rose-50 border-rose-100',
          title: 'Particuliers',
          desc: 'Extensions personnelles de haute qualité ou cheveux pour perruque médicale. Commandez sans minimum.',
        },
      ]
    : language === 'it'
    ? [
        {
          icon: <Scissors className="w-7 h-7 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          title: 'Parrucchieri & laboratori',
          desc: "Rifornisci le tue creazioni con capelli vergini europei. Scorte disponibili tutto l'anno, di tutte le lunghezze.",
        },
        {
          icon: <Users className="w-7 h-7 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
          title: 'Saloni & extension',
          desc: 'Acquista ciocche conformi alle tue esigenze. Tracciabilità totale, origine certificata, consegna sicura.',
        },
        {
          icon: <Heart className="w-7 h-7 text-rose-500" />,
          bg: 'bg-rose-50 border-rose-100',
          title: 'Privati',
          desc: 'Extension personali di alta qualità o capelli per parrucche mediche. Ordina senza minimo.',
        },
      ]
    : [
        {
          icon: <Scissors className="w-7 h-7 text-emerald-600" />,
          bg: 'bg-emerald-50 border-emerald-100',
          title: 'Wig makers & workshops',
          desc: 'Supply your creations with European virgin hair. Stocks available year-round, all lengths.',
        },
        {
          icon: <Users className="w-7 h-7 text-blue-600" />,
          bg: 'bg-blue-50 border-blue-100',
          title: 'Salons & extensions',
          desc: 'Buy strands that meet your standards. Full traceability, certified origin, secure delivery.',
        },
        {
          icon: <Heart className="w-7 h-7 text-rose-500" />,
          bg: 'bg-rose-50 border-rose-100',
          title: 'Individuals',
          desc: 'High-quality personal extensions or hair for medical wigs. Order with no minimum.',
        },
      ];

  const testimonials = language === 'fr'
    ? [
        {
          name: 'Marc D.',
          role: 'Perruquier, Paris',
          text: "La traçabilité est exactement ce que je cherchais. Je connais l'origine de chaque mèche. Mes clientes sont ravies.",
          detail: 'Mèches blondes, 60 cm',
        },
        {
          name: 'Sophie L.',
          role: 'Salon extensions, Lyon',
          text: 'Des cheveux européens de très bonne qualité, conformes aux photos. Livraison rapide avec signature. Je recommande.',
          detail: 'Lot châtain, 45 cm',
        },
        {
          name: 'Isabelle K.',
          role: 'Particulière, Bordeaux',
          text: "J'avais besoin de cheveux pour une perruque médicale. La démarche est simple, rassurante et les cheveux correspondent parfaitement.",
          detail: 'Mèche rousse, 50 cm',
        },
      ]
    : language === 'it'
    ? [
        {
          name: 'Marc D.',
          role: 'Parrucciere, Parigi',
          text: "La tracciabilità è esattamente ciò che cercavo. Conosco l'origine di ogni ciocca. Le mie cliente sono entusiaste.",
          detail: 'Ciocche bionde, 60 cm',
        },
        {
          name: 'Sophie L.',
          role: 'Salone extension, Lione',
          text: 'Capelli europei di ottima qualità, conformi alle foto. Consegna rapida con firma. Lo consiglio.',
          detail: 'Lotto castano, 45 cm',
        },
        {
          name: 'Isabelle K.',
          role: 'Privata, Bordeaux',
          text: "Mi servivano capelli per una parrucca medica. La procedura è semplice, rassicurante e i capelli corrispondono perfettamente.",
          detail: 'Ciocca rossa, 50 cm',
        },
      ]
    : [
        {
          name: 'Marc D.',
          role: 'Wig maker, Paris',
          text: "Traceability is exactly what I was looking for. I know the origin of each strand. My clients are delighted.",
          detail: 'Blonde strands, 60 cm',
        },
        {
          name: 'Sophie L.',
          role: 'Extension salon, Lyon',
          text: 'Very good quality European hair, matching the photos. Fast delivery with signature. I recommend it.',
          detail: 'Chestnut lot, 45 cm',
        },
        {
          name: 'Isabelle K.',
          role: 'Individual, Bordeaux',
          text: "I needed hair for a medical wig. The process is simple, reassuring and the hair matches perfectly.",
          detail: 'Red strand, 50 cm',
        },
      ];

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-12 md:py-16 text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-1.5 text-emerald-700 text-sm font-medium mb-5">
            <Globe className="w-4 h-4" />
            {language === 'fr' ? 'Marketplace cheveux naturels européens' : language === 'it' ? 'Marketplace di capelli naturali europei' : 'European Natural Hair Marketplace'}
          </div>

          {/* H1 imposé — ne pas modifier */}
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4 leading-tight">
            {language === 'fr' ? 'Achetez des cheveux naturels humains en Europe' : language === 'it' ? 'Compra capelli naturali umani in Europa' : 'Buy Natural Human Hair in Europe'}
          </h1>

          <p className="text-gray-600 text-lg max-w-2xl mx-auto leading-relaxed mb-3">
            {language === 'fr' ? (
              <>Prix directs entre particuliers. Cheveux bruts, non traités. Le plus grand choix de{' '}
              <strong>cheveux naturels humains</strong> en Europe.</>
            ) : language === 'it' ? (
              <>Prezzi diretti tra privati. Capelli grezzi, non trattati. La più grande selezione di{' '}
              <strong>capelli naturali umani</strong> in Europa.</>
            ) : (
              <>Direct prices between individuals. Raw, untreated hair. The largest selection of{' '}
              <strong>natural human hair</strong> in Europe.</>
            )}
          </p>
          <p className="text-gray-500 text-base max-w-xl mx-auto leading-relaxed mb-8">
            {language === 'fr'
              ? "Parcourez des centaines d'annonces vérifiées. Achetez en toute confiance grâce au paiement sécurisé Stripe et à notre programme acheteur."
              : language === 'it'
              ? "Sfoglia centinaia di annunci verificati. Acquista con fiducia grazie al pagamento sicuro Stripe e al nostro programma acquirenti."
              : "Browse hundreds of verified listings. Buy with confidence thanks to secure Stripe payment and our buyer protection program."}
          </p>

          {/* [PHOTO : exemple de mèche de cheveux européens de haute qualité] */}
          <div className="w-full max-w-2xl mx-auto rounded-2xl border border-gray-100 mb-8 overflow-hidden shadow-sm">
            <img
              src="/Nano_Banana-2026-06-29-13-46-45.png"
              alt={language === 'fr'
                ? "Large choix de mèches de cheveux naturels humains européens — Natural Hair Market"
                : language === 'it'
                ? "Ampia selezione di ciocche di capelli naturali umani europei — Natural Hair Market"
                : "Large selection of European natural human hair strands — Natural Hair Market"}
              className="w-full h-auto object-cover"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {/* Lien interne 1 */}
            <button
              onClick={onGoToMarketplace}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors shadow-sm text-base"
            >
              <Search className="w-5 h-5" />
              {language === 'fr' ? 'Parcourir les annonces' : language === 'it' ? 'Sfoglia gli annunci' : 'Browse listings'}
            </button>
            {/* Lien interne 2 */}
            <button
              onClick={onSignUp}
              className="inline-flex items-center gap-2 border-2 border-emerald-200 text-emerald-700 font-semibold px-8 py-3.5 rounded-xl hover:bg-emerald-50 transition-colors text-base"
            >
              <ArrowRight className="w-5 h-5" />
              {language === 'fr' ? 'Créer un compte acheteur' : language === 'it' ? 'Crea un account acquirente' : 'Create a buyer account'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 space-y-14">

        {/* SECTION 1 — Types de cheveux */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
            {language === 'fr' ? 'Cheveux européens — tous les types disponibles' : language === 'it' ? 'Capelli europei — tutti i tipi disponibili' : 'European hair — all types available'}
          </h2>

          {/* [PHOTO : collage de différentes textures de cheveux disponibles] */}
          <div className="w-full h-40 bg-gradient-to-r from-amber-50 to-rose-50 rounded-xl border border-gray-100 overflow-hidden mb-5">
            <img
              src="/Nano_Banana-2026-06-29-13-24-29 copy.png"
              alt={language === 'fr'
                ? "Mèches de cheveux européens naturels avec étiquettes d'origine sur une table en bois"
                : language === 'it'
                ? 'Ciocche di capelli europei naturali con etichette di origine su un tavolo di legno'
                : 'Natural European hair strands with origin labels on a wooden table'}
              className="w-full h-full object-cover"
            />
          </div>

          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>Natural Hair Market propose le plus large choix de <strong>cheveux naturels humains</strong> en Europe.{' '}
              Vous y trouvez des <strong>cheveux européens</strong> vierges aux teintes naturelles rares — blond platine, châtain, roux, gris argenté —{' '}
              Chaque annonce précise l'origine, la texture et l'état exact du lot.</>
            ) : language === 'it' ? (
              <>Natural Hair Market propone la più vasta scelta di <strong>capelli naturali umani</strong> in Europa.{' '}
              Trovi <strong>capelli europei</strong> vergini dalle rare tonalità naturali — biondo platino, castano, rosso, grigio argento —{' '}
              Ogni annuncio specifica l'origine, la texture e la condizione esatta del lotto.</>
            ) : (
              <>Natural Hair Market offers the widest selection of <strong>natural human hair</strong> in Europe.{' '}
              You'll find <strong>European virgin hair</strong> in rare natural shades — platinum blonde, chestnut, red, silver gray —{' '}
              Each listing specifies the origin, texture and exact condition of the lot.</>
            )}
          </p>
          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>L'<strong>achat cheveux naturels</strong> n'a jamais été aussi simple.{' '}
              Filtrez par texture pour trouver exactement ce dont vous avez besoin.{' '}
              Les cheveux lisses conviennent aux extensions classiques.{' '}
              Les cheveux ondulés offrent un rendu naturel immédiat.{' '}
              Les cheveux bouclés s'adaptent à toutes les morphologies.{' '}
              Les cheveux crépus sont prisés pour les perruques sur mesure.</>
            ) : language === 'it' ? (
              <>Comprare <strong>capelli naturali</strong> non è mai stato così semplice.{' '}
              Filtra per texture per trovare esattamente ciò di cui hai bisogno.{' '}
              I capelli lisci sono adatti alle extension classiche.{' '}
              I capelli ondulati offrono un effetto naturale immediato.{' '}
              I capelli ricci si adattano a tutte le forme del viso.{' '}
              I capelli crespi sono apprezzati per le parrucche su misura.</>
            ) : (
              <>Buying <strong>natural hair</strong> has never been easier.{' '}
              Filter by texture to find exactly what you need.{' '}
              Straight hair is suitable for classic extensions.{' '}
              Wavy hair offers an immediate natural look.{' '}
              Curly hair adapts to all face shapes.{' '}
              Kinky hair is prized for custom wigs.</>
            )}
          </p>
          <p className="text-gray-600 leading-relaxed mb-5">
            {language === 'fr' ? (
              <>Les longueurs disponibles couvrent tous les besoins : Très courtes (15–30 cm) — courtes (30–40 cm) — moyennes (40–55 cm) — longues (55–70 cm) — très longues (70 cm et plus).{' '}
              Les plus grands lots atteignent 90 cm. Chaque vendeur indique la longueur exacte avec photos à l'appui.</>
            ) : language === 'it' ? (
              <>Le lunghezze disponibili coprono ogni esigenza: Molto corte (15–30 cm) — corte (30–40 cm) — medie (40–55 cm) — lunghe (55–70 cm) — molto lunghe (70 cm e oltre).{' '}
              I lotti più grandi raggiungono i 90 cm. Ogni venditore indica la lunghezza esatta con foto a supporto.</>
            ) : (
              <>Available lengths cover all needs: Very short (15–30 cm) — short (30–40 cm) — medium (40–55 cm) — long (55–70 cm) — very long (70 cm and up).{' '}
              The largest lots reach 90 cm. Each seller indicates the exact length with supporting photos.</>
            )}
          </p>

          <div className="flex flex-wrap gap-2 text-sm font-medium">
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1.5 rounded-lg">
              {language === 'fr' ? 'Cheveux lisses' : language === 'it' ? 'Capelli lisci' : 'Straight hair'}
            </span>
            <span className="text-gray-400 self-center">—</span>
            <span className="bg-blue-50 text-blue-700 border border-blue-100 px-3 py-1.5 rounded-lg">
              {language === 'fr' ? 'Cheveux ondulés' : language === 'it' ? 'Capelli ondulati' : 'Wavy hair'}
            </span>
            <span className="text-gray-400 self-center">—</span>
            <span className="bg-amber-50 text-amber-700 border border-amber-100 px-3 py-1.5 rounded-lg">
              {language === 'fr' ? 'Cheveux bouclés' : language === 'it' ? 'Capelli ricci' : 'Curly hair'}
            </span>
            <span className="text-gray-400 self-center">—</span>
            <span className="bg-rose-50 text-rose-700 border border-rose-100 px-3 py-1.5 rounded-lg">
              {language === 'fr' ? 'Cheveux crépus' : language === 'it' ? 'Capelli crespi' : 'Kinky hair'}
            </span>
          </div>

          {/* Lien interne 3 */}
          <div className="mt-6">
            <button
              onClick={onGoToMarketplace}
              className="inline-flex items-center gap-2 text-emerald-700 font-semibold text-sm hover:underline"
            >
              <Search className="w-4 h-4" />
              {language === 'fr' ? 'Voir toutes les annonces par texture' : language === 'it' ? 'Vedi tutti gli annunci per texture' : 'See all listings by texture'}
            </button>
          </div>
        </section>

        {/* SECTION 2 — Vendeurs vérifiés */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
            {language === 'fr' ? 'Des vendeurs vérifiés, des cheveux 100 % humains' : language === 'it' ? 'Venditori verificati, capelli 100% umani' : 'Verified sellers, 100% human hair'}
          </h2>

          {/* [PHOTO : badge/sceau de vérification ou vendeur en action] */}
          <div className="w-full h-40 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-xl border border-gray-100 overflow-hidden mb-5">
            <img
              src="/Nano_Banana-2026-06-29-14-21-06.png"
              alt={language === 'fr'
                ? 'Vérification humaine, traçabilité et protection acheteur sur Natural Hair Market'
                : language === 'it'
                ? "Verifica umana, tracciabilità e protezione dell'acquirente su Natural Hair Market"
                : 'Human verification, traceability and buyer protection on Natural Hair Market'}
              className="w-full h-full object-cover"
            />
          </div>

          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>Sur cette <strong>marketplace cheveux naturels</strong>, chaque vendeur est identifié et chaque annonce est modérée avant publication.{' '}
              Notre équipe vérifie la cohérence entre les photos et la description.{' '}
              Les annonces non conformes sont retirées immédiatement.{' '}
              Vous achetez en sachant exactement ce que vous recevez.</>
            ) : language === 'it' ? (
              <>Su questo <strong>marketplace di capelli naturali</strong>, ogni venditore è identificato e ogni annuncio è moderato prima della pubblicazione.{' '}
              Il nostro team verifica la coerenza tra le foto e la descrizione.{' '}
              Gli annunci non conformi vengono rimossi immediatamente.{' '}
              Acquisti sapendo esattamente cosa riceverai.</>
            ) : (
              <>On this <strong>natural hair marketplace</strong>, each seller is identified and each listing is moderated before publication.{' '}
              Our team checks the consistency between photos and description.{' '}
              Non-compliant listings are removed immediately.{' '}
              You buy knowing exactly what you'll receive.</>
            )}
          </p>
          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>Les <strong>cheveux naturels humains</strong> proposés proviennent exclusivement de particuliers ayant vendu leurs propres cheveux et de salons de coiffure.{' '}
              Aucun lot importé en masse. Aucune fibre synthétique.{' '}
              Chaque mèche correspond à une personne réelle, localisée en France ou en Europe.{' '}
              La traçabilité est totale et vérifiable.</>
            ) : language === 'it' ? (
              <>I <strong>capelli naturali umani</strong> proposti provengono esclusivamente da privati che hanno venduto i propri capelli e da parrucchieri.{' '}
              Nessun lotto importato in massa. Nessuna fibra sintetica.{' '}
              Ogni ciocca corrisponde a una persona reale, situata in Francia o in Europa.{' '}
              La tracciabilità è totale e verificabile.</>
            ) : (
              <>The <strong>natural human hair</strong> offered comes exclusively from individuals who sold their own hair and from hair salons.{' '}
              No mass-imported lots. No synthetic fibers.{' '}
              Each strand corresponds to a real person, located in France or Europe.{' '}
              Traceability is total and verifiable.</>
            )}
          </p>
          <p className="text-gray-600 leading-relaxed mb-5">
            {language === 'fr' ? (
              <>Notre programme acheteur protège chaque transaction.{' '}
              Si les cheveux reçus ne correspondent pas à l'annonce, ouvrez un litige dans les 72 heures.{' '}
              Notre équipe examine la situation.{' '}
              Le remboursement intégral est déclenché si la non-conformité est confirmée.{' '}
              Vous ne prenez aucun risque.</>
            ) : language === 'it' ? (
              <>Il nostro programma acquirenti protegge ogni transazione.{' '}
              Se i capelli ricevuti non corrispondono all'annuncio, apri una contestazione entro 72 ore.{' '}
              Il nostro team esamina la situazione.{' '}
              Il rimborso completo viene attivato se la non conformità è confermata.{' '}
              Non corri alcun rischio.</>
            ) : (
              <>Our buyer protection program protects every transaction.{' '}
              If the received hair does not match the listing, open a dispute within 72 hours.{' '}
              Our team examines the situation.{' '}
              A full refund is triggered if non-compliance is confirmed.{' '}
              You take no risk.</>
            )}
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            {GUARANTEES.map((g) => (
              <div key={g.title} className={`border rounded-xl p-4 ${g.bg}`}>
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">{g.icon}</div>
                  <div>
                    <p className="font-bold text-gray-900 mb-1 text-sm">{g.title}</p>
                    <p className="text-xs text-gray-600 leading-relaxed">{g.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3 — Comment acheter */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
            {language === 'fr' ? 'Comment acheter en toute sécurité' : language === 'it' ? 'Come acquistare in tutta sicurezza' : 'How to buy safely'}
          </h2>

          {/* [PHOTO : illustration du processus d'achat ou colis Colissimo] */}
          <div className="w-full h-40 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-gray-100 overflow-hidden mb-5">
            <img
              src="https://images.pexels.com/photos/4393668/pexels-photo-4393668.jpeg?auto=compress&cs=tinysrgb&w=800"
              alt={language === 'fr'
                ? "Processus d'achat sécurisé sur Natural Hair Market, livraison Colissimo"
                : language === 'it'
                ? 'Processo di acquisto sicuro su Natural Hair Market, spedizione Colissimo'
                : 'Secure purchase process on Natural Hair Market, Colissimo shipping'}
              className="w-full h-full object-cover"
            />
          </div>

          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>L'<strong>achat cheveux naturels européens</strong> sur Natural Hair Market se déroule en quatre étapes simples.{' '}
              Chaque étape est conçue pour garantir votre sécurité et celle du vendeur.{' '}
              Aucune avance de fonds sans protection. Aucun paiement hors plateforme.</>
            ) : language === 'it' ? (
              <>L'<strong>acquisto di capelli naturali europei</strong> su Natural Hair Market si svolge in quattro semplici passi.{' '}
              Ogni passo è pensato per garantire la tua sicurezza e quella del venditore.{' '}
              Nessun anticipo senza protezione. Nessun pagamento fuori dalla piattaforma.</>
            ) : (
              <>Buying <strong>European natural hair</strong> on Natural Hair Market takes four simple steps.{' '}
              Each step is designed to guarantee your security and the seller's.{' '}
              No upfront funds without protection. No off-platform payments.</>
            )}
          </p>

          <div className="space-y-4 mb-5">
            {steps.map((step) => (
              <div key={step.num} className={`border rounded-xl p-4 ${step.bg} flex gap-4`}>
                <div className="flex-shrink-0">
                  <div className={`w-9 h-9 rounded-full ${step.color} flex items-center justify-center font-bold text-white text-sm`}>
                    {step.num}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {step.icon}
                    <h3 className="font-semibold text-gray-800 text-sm">{step.title}</h3>
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-gray-500 text-sm leading-relaxed mb-2">
            <strong>{language === 'fr' ? 'Modes de livraison disponibles :' : language === 'it' ? 'Metodi di spedizione disponibili :' : 'Available shipping methods:'}</strong>
          </p>
          <p className="text-gray-600 text-sm leading-relaxed mb-5">
            {language === 'fr'
              ? 'Colissimo avec signature — Mondial Relay en point relais — Livraison dans toute l\'Europe'
              : language === 'it'
              ? 'Colissimo con firma — Mondial Relay punto di ritiro — Consegna in tutta Europa'
              : 'Colissimo with signature — Mondial Relay pickup point — Delivery throughout Europe'}
          </p>

          {/* Lien interne 4 */}
          <button
            onClick={onGoToMarketplace}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors text-sm"
          >
            <Search className="w-4 h-4" />
            {language === 'fr' ? 'Commencer mon achat cheveux naturels' : language === 'it' ? 'Inizia il mio acquisto di capelli naturali' : 'Start my natural hair purchase'}
          </button>
        </section>

        {/* SECTION 4 — Pourquoi Natural Hair Market */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
            {language === 'fr' ? 'Pourquoi Natural Hair Market plutôt qu\'une boutique classique' : language === 'it' ? 'Perché Natural Hair Market invece di un negozio tradizionale' : 'Why Natural Hair Market over a traditional shop'}
          </h2>

          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>Les boutiques classiques et les perruqueries vendent des stocks achetés en gros, souvent en Asie.{' '}
              L'origine est opaque. Les prix intègrent de nombreux intermédiaires.{' '}
              La qualité est variable et difficile à vérifier avant l'achat.</>
            ) : language === 'it' ? (
              <>I negozi tradizionali e le parruccherie vendono scorte acquistate all'ingrosso, spesso in Asia.{' '}
              L'origine è opaca. I prezzi includono numerosi intermediari.{' '}
              La qualità è variabile e difficile da verificare prima dell'acquisto.</>
            ) : (
              <>Traditional shops and wig stores sell bulk-purchased stock, often from Asia.{' '}
              The origin is opaque. Prices include numerous intermediaries.{' '}
              Quality is variable and difficult to verify before purchase.</>
            )}
          </p>
          <p className="text-gray-600 leading-relaxed mb-4">
            {language === 'fr' ? (
              <>Natural Hair Market fonctionne différemment.{' '}
              C'est une <strong>marketplace cheveux naturels</strong> en circuit direct.{' '}
              Chaque lot de <strong>cheveux européens</strong> vient d'un vendeur particulier identifié.{' '}
              Vous connaissez l'origine exacte avant d'acheter.{' '}
              Les prix sont fixés librement par le vendeur, sans marge d'intermédiaire.</>
            ) : language === 'it' ? (
              <>Natural Hair Market funziona in modo diverso.{' '}
              È un <strong>marketplace di capelli naturali</strong> a circuito diretto.{' '}
              Ogni lotto di <strong>capelli europei</strong> proviene da un venditore privato identificato.{' '}
              Conosci l'origine esatta prima di acquistare.{' '}
              I prezzi sono fissati liberamente dal venditore, senza margini di intermediari.</>
            ) : (
              <>Natural Hair Market works differently.{' '}
              It's a <strong>natural hair marketplace</strong> with direct sourcing.{' '}
              Each lot of <strong>European hair</strong> comes from an identified individual seller.{' '}
              You know the exact origin before buying.{' '}
              Prices are freely set by the seller, with no intermediary margin.</>
            )}
          </p>
          <p className="text-gray-600 leading-relaxed mb-5">
            {language === 'fr' ? (
              <>Les cheveux proposés sont bruts et non traités.{' '}
              Aucun processus industriel n'a dégradé la cuticule.{' '}
              Vous recevez des cheveux dans leur état d'origine — prêts à colorer, à travailler, à intégrer.{' '}
              Ce niveau de transparence est impossible à trouver dans une boutique classique.</>
            ) : language === 'it' ? (
              <>I capelli proposti sono grezzi e non trattati.{' '}
              Nessun processo industriale ha degradato la cuticola.{' '}
              Ricevi capelli nel loro stato originale — pronti da tingere, lavorare e integrare.{' '}
              Questo livello di trasparenza è impossibile da trovare in un negozio tradizionale.</>
            ) : (
              <>The hair offered is raw and untreated.{' '}
              No industrial process has degraded the cuticle.{' '}
              You receive hair in its original state — ready to color, work with, and integrate.{' '}
              This level of transparency is impossible to find in a traditional shop.</>
            )}
          </p>

          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {whyItems.map((item, i) => (
              <div key={i} className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                <div className="flex-shrink-0 mt-0.5">{item.icon}</div>
                <p className="text-sm text-gray-700 font-medium">{item.text}</p>
              </div>
            ))}
          </div>

          {/* Profils acheteurs */}
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            {buyerProfiles.map((item) => (
              <div key={item.title} className={`border rounded-xl p-4 text-center ${item.bg}`}>
                <div className="flex justify-center mb-3">{item.icon}</div>
                <p className="font-bold text-gray-900 mb-2 text-sm">{item.title}</p>
                <p className="text-xs text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Lien interne 5 */}
          <button
            onClick={onSignUp}
            className="inline-flex items-center gap-2 border-2 border-emerald-200 text-emerald-700 font-semibold px-6 py-2.5 rounded-xl hover:bg-emerald-50 transition-colors text-sm"
          >
            <ArrowRight className="w-4 h-4" />
            {language === 'fr' ? 'Créer mon compte gratuitement' : language === 'it' ? 'Crea il mio account gratis' : 'Create my account for free'}
          </button>
        </section>

        {/* Témoignages */}
        <section>
          <h2 className="text-xl font-bold text-gray-900 text-center mb-5">
            {language === 'fr' ? 'Ils ont acheté sur Natural Hair Market' : language === 'it' ? 'Hanno acquistato su Natural Hair Market' : 'They bought on Natural Hair Market'}
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {testimonials.map((t) => (
              <div key={t.name} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-gray-700 leading-relaxed flex-1">&ldquo;{t.text}&rdquo;</p>
                <div className="border-t border-gray-100 pt-3">
                  <p className="text-sm font-bold text-gray-800">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.role}</p>
                  <p className="text-xs text-emerald-600 font-medium mt-0.5">{t.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Livraison */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-3 mb-4">
            <MapPin className="w-6 h-6 text-emerald-600 flex-shrink-0" />
            <h2 className="text-xl font-bold text-gray-900">
              {language === 'fr' ? 'Disponible partout en France et en Europe' : language === 'it' ? 'Disponibile in tutta la Francia e in Europa' : 'Available throughout France and Europe'}
            </h2>
          </div>
          <p className="text-gray-600 text-sm leading-relaxed mb-3">
            {language === 'fr' ? (
              <>Nos vendeurs sont principalement basés en <strong>France</strong>, en Belgique, en Suisse et dans d'autres pays européens.{' '}
              La livraison vers tous les pays de l'Union Européenne est disponible.{' '}
              Chaque expédition est effectuée avec signature obligatoire.</>
            ) : language === 'it' ? (
              <>I nostri venditori hanno sede principalmente in <strong>Francia</strong>, in Belgio, in Svizzera e in altri paesi europei.{' '}
              La consegna verso tutti i paesi dell'Unione Europea è disponibile.{' '}
              Ogni spedizione viene effettuata con firma obbligatoria.</>
            ) : (
              <>Our sellers are mainly based in <strong>France</strong>, Belgium, Switzerland and other European countries.{' '}
              Delivery to all European Union countries is available.{' '}
              Each shipment is made with mandatory signature.</>
            )}
          </p>
          <p className="text-gray-600 text-sm leading-relaxed mb-4">
            {language === 'fr'
              ? 'Colissimo — Mondial Relay — Livraison internationale Europe'
              : language === 'it'
              ? 'Colissimo — Mondial Relay — Consegna internazionale Europa'
              : 'Colissimo — Mondial Relay — International Europe delivery'}
          </p>
          <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-100 rounded-xl p-4">
            <Truck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <p className="text-sm text-emerald-800 font-medium">
              {language === 'fr'
                ? 'Expédition sécurisée · Signature obligatoire · Suivi en temps réel'
                : language === 'it'
                ? 'Spedizione sicura · Firma obbligatoria · Tracciamento in tempo reale'
                : 'Secure shipping · Mandatory signature · Real-time tracking'}
            </p>
          </div>
        </section>

        {/* SECTION 5 — FAQ avec schema.org */}
        <section itemScope itemType="https://schema.org/FAQPage">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {language === 'fr' ? 'Questions fréquentes' : language === 'it' ? 'Domande frequenti' : 'Frequently Asked Questions'}
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            {language === 'fr' ? (
              <>Tout ce que vous devez savoir avant votre <strong>achat cheveux naturels européens</strong>.</>
            ) : language === 'it' ? (
              <>Tutto ciò che devi sapere prima del tuo <strong>acquisto di capelli naturali europei</strong>.</>
            ) : (
              <>Everything you need to know before your <strong>European natural hair purchase</strong>.</>
            )}
          </p>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100">
            {FAQS.map((faq, i) => (
              <div key={i} itemScope itemProp="mainEntity" itemType="https://schema.org/Question">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-gray-50 transition-colors"
                >
                  <span itemProp="name" className="font-medium text-gray-800 text-sm leading-relaxed">
                    {faq.q}
                  </span>
                  {openFaq === i
                    ? <ChevronUp className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                  }
                </button>
                <div
                  itemScope
                  itemProp="acceptedAnswer"
                  itemType="https://schema.org/Answer"
                  className={openFaq === i ? 'block' : 'hidden'}
                >
                  <div className="px-5 pb-5">
                    <p itemProp="text" className="text-gray-600 text-sm leading-relaxed bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="bg-emerald-600 rounded-2xl p-8 text-center text-white">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-white/20 rounded-2xl mb-4">
            <Search className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-bold mb-3">
            {language === 'fr' ? 'Prêt à acheter des cheveux naturels européens ?' : language === 'it' ? 'Pronto ad acquistare capelli naturali europei?' : 'Ready to buy European natural hair?'}
          </h2>
          <p className="text-emerald-100 mb-6 max-w-md mx-auto leading-relaxed text-sm">
            {language === 'fr'
              ? "Des stocks disponibles en permanence. Des vendeurs vérifiés. Une livraison sécurisée. Rejoignez les acheteurs professionnels et particuliers qui font confiance à Natural Hair Market."
              : language === 'it'
              ? "Scorte disponibili tutto l'anno. Venditori verificati. Consegna sicura. Unisciti agli acquirenti professionisti e privati che si affidano a Natural Hair Market."
              : "Stocks available year-round. Verified sellers. Secure delivery. Join the professional and individual buyers who trust Natural Hair Market."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {/* Lien interne 6 */}
            <button
              onClick={onGoToMarketplace}
              className="inline-flex items-center justify-center gap-2 bg-white text-emerald-700 font-semibold px-7 py-3 rounded-xl hover:bg-emerald-50 transition-colors shadow-sm text-sm"
            >
              <Search className="w-4 h-4" />
              {language === 'fr' ? 'Voir les annonces disponibles' : language === 'it' ? 'Vedi gli annunci disponibili' : 'See available listings'}
            </button>
            {/* Lien interne 7 */}
            <button
              onClick={onSignUp}
              className="inline-flex items-center justify-center gap-2 border-2 border-white/40 text-white font-semibold px-7 py-3 rounded-xl hover:bg-white/10 transition-colors text-sm"
            >
              <ArrowRight className="w-4 h-4" />
              {language === 'fr' ? 'Créer mon compte gratuitement' : language === 'it' ? 'Crea il mio account gratis' : 'Create my account for free'}
            </button>
          </div>
          <p className="text-emerald-200 text-xs mt-4">
            {language === 'fr'
              ? 'Achat cheveux naturels sécurisé · Traçabilité garantie · Livraison Colissimo ou Mondial Relay'
              : language === 'it'
              ? 'Acquisto di capelli naturali sicuro · Tracciabilità garantita · Spedizione Colissimo o Mondial Relay'
              : 'Secure natural hair purchase · Guaranteed traceability · Colissimo or Mondial Relay shipping'}
          </p>
        </section>

      </div>
    </div>
  );
}
